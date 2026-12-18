/* ==========================================================================
 *  Партия с другом по ссылке: связывает сетевой сеанс (LC.Net) с контроллером.
 *  Хозяин создаёт комнату и отправляет ссылку, гость её открывает.
 *  Хозяин решает, кто каким цветом играет, и начинает новые партии (реванш);
 *  ход записывает та сторона, чья очередь. После каждого (пере)подключения
 *  стороны обмениваются состоянием партии и догоняют друг друга.
 *  Состояние хранится в sessionStorage: у каждой вкладки своё, переживает перезагрузку.
 * ========================================================================== */
(function (root) {
  'use strict';
  const LC = root.LC;
  const { $, el, toast, modal } = LC.UI;
  const t = LC.t;

  const STORE = 'livingchess.online';
  const UCI = /^[a-h][1-8][a-h][1-8][nbrq]?$/;
  const GID = /^[A-Za-z0-9_-]{6,24}$/;
  const RESULTS = ['1-0', '0-1', '1/2-1/2'], END_REASONS = ['resign', 'agreement'];
  const MAX_MOVES = 1200;

  const other = c => (c === 'w' ? 'b' : 'w');
  const newGid = () => LC.Net.newRoom().room;
  /** Имя, которое видит друг: своё из настроек или пусто (тогда у него — «Друг»). */
  const ownName = () => { const n = String(LC.Settings.get('playerName') || '').trim(); return !n || n === 'Игрок' ? '' : n.slice(0, 24); };

  /* ---- проверка того, что пришло по сети: данные чужие ---- */
  const cleanMoves = a => (Array.isArray(a) && a.length <= MAX_MOVES && a.every(x => typeof x === 'string' && UCI.test(x)) ? a.slice() : null);
  const cleanEnd = e => (e && RESULTS.includes(e.result) && END_REASONS.includes(e.reason) ? { result: e.result, reason: e.reason } : null);
  const cleanName = n => (typeof n === 'string' ? n.replace(/\s+/g, ' ').trim().slice(0, 24) : '');
  const isPrefix = (a, b) => a.length <= b.length && a.every((x, i) => x === b[i]);

  function load() {
    try {
      const s = JSON.parse(root.sessionStorage.getItem(STORE));
      if (!s || !LC.Net.parse('#play=' + s.room + '.' + s.key)) return null;
      if (s.role !== 'host' && s.role !== 'guest') return null;
      return {
        role: s.role, room: s.room, key: s.key,
        gid: GID.test(s.gid || '') ? s.gid : null,
        hostColor: s.hostColor === 'w' || s.hostColor === 'b' ? s.hostColor : null,
        moves: cleanMoves(s.moves) || [], end: cleanEnd(s.end), peer: cleanName(s.peer)
      };
    } catch (e) { return null; }
  }

  let current = null, appRef = null;

  class Online {
    constructor(app, st) {
      this.app = app;
      this.st = st;                 // { role, room, key, gid, hostColor, moves, end, peer }
      this.peerName = st.peer || '';
      this.inbox = [];              // ходы друга, которые ещё не сыграны на доске: [{ n, uci }]
      this.drawSent = false;        // наше предложение ничьей ждёт ответа
      this.drawOffered = false;     // в этой партии мы предлагали ничью (на ответ «да» соглашаемся)
      this.rematchSent = false;
      this.asking = false;          // открыт вопрос другу (ничья, реванш)
      this.left = false;            // друг вышел из игры
      this.sess = new LC.Net.Session({ role: st.role, room: st.room, key: st.key });
      this.sess.on('status', () => { if (this.sess.status === 'connected') this.left = false; this.update(); });
      this.sess.on('open', () => this.sendHello());
      this.sess.on('message', m => this.onMessage(m));
      this.pumpTimer = setInterval(() => { if (this.inbox.length) this.pump(); }, 250);
      this.names = () => this.labels();
    }

    get active() { return current === this && this.app.online === this; }
    get link() { return LC.Net.link({ room: this.st.room, key: this.st.key }); }
    /** Мой цвет (у гостя до первого ответа хозяина — null). */
    myColor() { const h = this.st.hostColor; return !h ? null : this.st.role === 'host' ? h : other(h); }
    friendName() { return this.peerName || t('online.friend'); }
    labels() {
      const c = this.myColor(), me = ownName() || t('online.you'), fr = this.friendName();
      if (!c) return { White: t('color.w'), Black: t('color.b') };
      return c === 'w' ? { White: me, Black: fr } : { White: fr, Black: me };
    }
    moves() { return this.app.game.history.map(h => LC.uci(h.move)); }
    end() { const f = this.app.game.forced; return f && END_REASONS.includes(f.reason) ? { result: f.result, reason: f.reason } : null; }
    status() { return this.left ? 'left' : this.sess.status === 'idle' ? 'connecting' : this.sess.status; }

    /* ------------------------------ Жизнь ------------------------------ */
    begin() {
      const app = this.app;
      if (current && current !== this) current.leave(true);
      current = this;
      app.online = this;
      this.setup(this.st.moves, this.st.end);
      this.sess.start().catch(e => { console.error(e); toast(t('online.unsupported'), 'err'); });
      this.save();
      renderBox();
    }

    /** Поставить партию на доску заново (без анимаций). */
    setup(moves, end) {
      this.inbox = [];
      this.app.startOnline({ color: this.myColor(), names: this.names, moves: moves || [], end: end || null });
    }

    save() {
      if (!this.active) return;
      const s = this.st;
      try {
        root.sessionStorage.setItem(STORE, JSON.stringify({
          role: s.role, room: s.room, key: s.key, gid: s.gid, hostColor: s.hostColor,
          moves: this.moves(), end: this.end(), peer: this.peerName
        }));
      } catch (e) { /* нет хранилища — после перезагрузки партию пришлёт друг */ }
    }

    /** Выйти из игры по сети: сказать другу, закрыть соединение, забыть комнату. */
    leave(quiet) {
      if (this.closed) return;
      this.closed = true;
      this.sess.send({ t: 'bye' });
      setTimeout(() => this.sess.close(), 300);   // «пока» успевает уйти
      clearInterval(this.pumpTimer);
      if (this.app.online === this) this.app.online = null;
      if (current === this) {
        current = null;
        try { root.sessionStorage.removeItem(STORE); } catch (e) { /* */ }
        if (LC.Net.parse(root.location.hash)) root.history.replaceState(null, '', root.location.pathname + root.location.search);
      }
      if (!quiet) toast(t('online.left'));
      renderBox();
      this.app.refresh();
    }

    update() { renderBox(); if (this.active) this.app.renderStatus(); }

    /** Короткая пометка для строки состояния под доской, когда с другом нет связи. */
    note() { const s = this.status(); return s === 'connected' ? '' : t('online.st.' + s); }

    /* ------------------------------ Отправка ------------------------------ */
    send(msg) { return this.sess.send(Object.assign({ gid: this.st.gid }, msg)); }

    sendHello() {
      const msg = { t: 'hello', v: 1, name: ownName(), moves: this.moves(), end: this.end() };
      if (this.st.role === 'host') msg.hostColor = this.st.hostColor;
      this.send(msg);
    }

    /** Контроллер сыграл ход (свой или друга); свой отправляем. */
    onLocalMove(mover, entry) {
      if (!this.active) return;
      if (this.app.players[mover] === 'human') this.send({ t: 'move', n: this.app.game.ply - 1, uci: LC.uci(entry.move) });
      this.save();
    }

    /** Мы сдались. */
    onLocalEnd() {
      const end = this.end();
      if (end) this.send({ t: 'end', end });
      this.save();
    }

    offerDraw() {
      if (this.app.ended) return;
      if (!this.sess.connected) { toast(t('online.noLink'), 'warn'); return; }
      if (this.drawSent) { toast(t('online.drawWait')); return; }
      this.drawSent = this.drawOffered = true;
      this.send({ t: 'draw' });
      toast(t('online.drawSent'));
      this.app.refresh();
    }

    rematch() {
      if (!this.app.ended) return;
      if (!this.sess.connected) { toast(t('online.noLink'), 'warn'); return; }
      if (this.rematchSent) { toast(t('online.rematchWait')); return; }
      this.rematchSent = true;
      this.send({ t: 'rematch' });
      toast(t('online.rematchSent'));
    }

    /** Хозяин: новая партия с теми же людьми, цвета меняются. */
    newRound() {
      this.st.gid = newGid();
      this.st.hostColor = other(this.st.hostColor);
      this.resetOffers();
      this.setup([], null);
      this.sendHello();
      this.save();
      toast(t(this.myColor() === 'w' ? 'online.asW' : 'online.asB'), 'ok');
    }

    resetOffers() { this.drawSent = this.drawOffered = this.rematchSent = false; }

    /* ------------------------------ Приём ------------------------------ */
    onMessage(m) {
      if (!m || typeof m !== 'object' || !this.active) return;
      if (m.t === 'bye') { this.left = true; toast(t('online.peerLeft'), 'warn'); this.update(); return; }
      if (m.t === 'hello') return this.onHello(m);
      if (m.gid !== this.st.gid) return;   // о другой (прошлой) партии
      switch (m.t) {
        case 'need': return this.sendHello();
        case 'move': return this.onMove(m);
        case 'end': return this.onEnd(cleanEnd(m.end));
        case 'draw': return this.onDraw();
        case 'drawYes': if (this.drawOffered && !this.app.ended) { this.drawSent = false; this.app.finish('1/2-1/2', 'agreement'); this.save(); } return;
        case 'drawNo': if (this.drawSent) { this.drawSent = false; toast(t('online.drawNo')); this.app.refresh(); } return;
        case 'rematch': return this.onRematch();
        case 'rematchYes': if (this.st.role === 'host' && this.rematchSent && this.app.ended) this.newRound(); return;
        case 'rematchNo': if (this.rematchSent) { this.rematchSent = false; toast(t('online.rematchNo')); } return;
      }
    }

    onHello(m) {
      const name = cleanName(m.name), renamed = name !== this.peerName;
      this.peerName = name;
      this.left = false;
      const moves = cleanMoves(m.moves), end = cleanEnd(m.end);
      if (!moves) return;
      if (this.st.role === 'guest' && GID.test(m.gid || '') && m.gid !== this.st.gid && (m.hostColor === 'w' || m.hostColor === 'b')) {
        // партия хозяина, которой у нас ещё нет: первое подключение или реванш
        this.st.gid = m.gid;
        this.st.hostColor = m.hostColor;
        this.resetOffers();
        this.setup(moves, end);
        this.save();
        if (!moves.length) toast(t(this.myColor() === 'w' ? 'online.asW' : 'online.asB'), 'ok');
        this.update();
        return;
      }
      if (m.gid === this.st.gid) this.merge(moves, end);
      if (renamed) this.app.relabel();
      this.save();
      this.update();
    }

    /** Свести свою партию с партией друга: догнать его ходы, принять сдачу или ничью. */
    merge(theirs, end) {
      const app = this.app, cur = this.moves().concat(this.inbox.map(x => x.uci));
      const behind = theirs.length > cur.length && isPrefix(cur, theirs);
      if (!behind && !isPrefix(theirs, cur)) {   // партии разошлись — верна партия хозяина
        if (this.st.role === 'guest') this.setup(theirs, end);
        return;
      }
      if (behind) {
        const extra = theirs.slice(cur.length);
        if (extra.length > 1 || end || app.ended) { this.setup(theirs, end); return; }
        this.inbox.push({ n: cur.length, uci: extra[0] });
        this.pump();
        return;
      }
      if (end && !app.ended) this.onEnd(end);
    }

    onMove(m) {
      if (typeof m.uci !== 'string' || !UCI.test(m.uci) || !Number.isInteger(m.n)) return;
      const expect = this.app.game.ply + this.inbox.length;
      if (m.n < expect) return;                                  // этот ход уже есть
      if (m.n > expect) { this.send({ t: 'need' }); return; }    // что-то пропустили — пусть пришлёт партию
      this.inbox.push({ n: m.n, uci: m.uci });
      this.drawSent = false;                                     // ход друга — ответ «нет» на нашу ничью
      this.pump();
    }

    /** Сыграть ход друга, когда доска свободна (не идёт анимация). */
    pump() {
      const app = this.app;
      if (!this.active || app.mode !== 'play') return;
      while (this.inbox.length && !app.busy && !app.ended) {
        const it = this.inbox[0], pos = app.game.pos;
        if (it.n < app.game.ply) { this.inbox.shift(); continue; }
        if (it.n > app.game.ply || app.players[pos.turnColor()] !== 'remote') { this.inbox = []; this.send({ t: 'need' }); return; }
        this.inbox.shift();
        const mv = pos.moveFromUci(it.uci);
        if (!mv) { this.send({ t: 'need' }); return; }
        if (!app.isLive()) { app.stopAutoplay(); app.ply = app.game.ply; app.showPly(); }
        app.playMove(mv);
        return;   // следующий — когда закончится анимация (maybeAI → pump)
      }
    }

    onEnd(end) {
      const app = this.app;
      if (!end || app.ended) return;
      app.finish(end.result, end.reason);
      if (end.reason === 'resign') toast(t('online.peerResigned'), 'ok');
      this.save();
    }

    async onDraw() {
      const app = this.app, gid = this.st.gid;
      if (app.ended) return;
      if (this.drawSent) { app.finish('1/2-1/2', 'agreement'); this.send({ t: 'drawYes' }); this.save(); return; }   // предложили оба
      if (this.asking) return;
      const ok = await this.ask(t('online.drawTitle'), t('online.drawText', { name: this.friendName() }));
      if (!this.active || gid !== this.st.gid) return;
      if (ok && !app.ended) { app.finish('1/2-1/2', 'agreement'); this.send({ t: 'drawYes' }); this.save(); }
      else if (!ok) this.send({ t: 'drawNo' });
    }

    async onRematch() {
      const gid = this.st.gid;
      if (!this.app.ended) return;
      if (this.rematchSent) { this.acceptRematch(); return; }   // предложили оба
      if (this.asking) return;
      const ok = await this.ask(t('online.rematchTitle'), t('online.rematchText', { name: this.friendName() }));
      if (!this.active || gid !== this.st.gid) return;
      if (ok) this.acceptRematch(); else this.send({ t: 'rematchNo' });
    }

    acceptRematch() {
      if (this.st.role === 'host') this.newRound();
      else this.send({ t: 'rematchYes' });
    }

    async ask(title, text) {
      this.asking = true;
      LC.Sound.play('click');
      try {
        return !!(await modal({ title, body: el('p', null, text), actions: [{ label: t('online.decline'), value: false }, { label: t('online.accept'), value: true, primary: true }] }));
      } finally { this.asking = false; }
    }

    /* ------------------------------ Ссылка ------------------------------ */
    async copyLink() {
      try { await root.navigator.clipboard.writeText(this.link); toast(t('online.copied'), 'ok'); return; } catch (e) { /* ниже — по-старому */ }
      const inp = $('#onlineLink');
      if (inp) { inp.select(); try { if (document.execCommand('copy')) { toast(t('online.copied'), 'ok'); return; } } catch (e) { /* */ } }
      toast(t('online.copyFail'), 'warn');
    }

    shareLink() {
      root.navigator.share({ title: t('app.title'), text: t('online.shareText'), url: this.link }).catch(() => {});
    }

    /** Окно с приглашением сразу после создания партии. */
    async invite() {
      const share = !!root.navigator.share;
      const body = el('div', null,
        el('p', null, t('online.inviteText')),
        el('input', { class: 'code', readonly: true, value: this.link, onfocus: e => e.target.select() }),
        el('p', { class: 'muted small' }, t('online.privacy')));
      const actions = [{ label: t('ui.close'), value: null }];
      if (share) actions.push({ label: t('online.share'), value: 'share' });
      actions.push({ label: t('online.copy'), value: 'copy', primary: true });
      const r = await modal({ title: t('online.inviteTitle'), body, actions });
      if (r === 'copy') this.copyLink();
      if (r === 'share') this.shareLink();
    }
  }

  /* --------------------------- Карточка в панели --------------------------- */
  function renderBox() {
    const box = $('#onlineBox');
    if (!box) return;
    const o = current;
    box.classList.toggle('hidden', !o);
    if (!o) { box.innerHTML = ''; box.dataset.sig = ''; return; }
    const st = o.status(), sig = [LC.I18N.lang, st, o.st.role, o.st.room, o.peerName].join('|');
    if (box.dataset.sig === sig) return;
    box.dataset.sig = sig;
    box.innerHTML = '';
    box.appendChild(el('div', { class: 'online-head' },
      el('span', { class: 'net-dot ' + st }),
      el('b', null, t('online.title')),
      el('span', { class: 'muted' }, t('online.st.' + st))));
    if (o.st.role === 'host') {
      box.appendChild(el('label', { class: 'lbl' }, t('online.link')));
      const row = el('div', { class: 'online-link' },
        el('input', { class: 'code', id: 'onlineLink', readonly: true, value: o.link, onfocus: e => e.target.select() }),
        el('button', { class: 'btn small', onclick: () => o.copyLink() }, t('online.copy')));
      if (root.navigator.share) row.appendChild(el('button', { class: 'btn small', onclick: () => o.shareLink() }, t('online.share')));
      box.appendChild(row);
    }
    box.appendChild(el('p', { class: 'muted small' }, t('online.privacy')));
    box.appendChild(el('button', { class: 'btn small danger', onclick: () => confirmLeave().then(ok => ok && o.leave()) }, t('online.leave')));
  }

  /** Спросить, выйти ли из идущей партии по сети (законченную покидаем без вопросов). */
  async function confirmLeave() {
    if (!current || (current.app.ended && current.app.online === current)) return true;
    return !!(await LC.UI.confirmBox(t('online.leaveTitle'), t('online.leaveText'), t('online.leaveOk')));
  }

  function join(app, r) {
    if (!LC.Net.supported()) { toast(t('online.unsupported'), 'err'); return false; }
    const saved = load();
    const st = saved && saved.room === r.room && saved.key === r.key ? saved
      : { role: 'guest', room: r.room, key: r.key, gid: null, hostColor: null, moves: [], end: null, peer: '' };
    new Online(app, st).begin();
    return true;
  }

  LC.Online = {
    get current() { return current; },
    confirmLeave,
    /** Создать партию и пригласить друга. color: 'w' | 'b' | 'r'. */
    host(app, color) {
      if (!LC.Net.supported()) { toast(t('online.unsupported'), 'err'); return null; }
      if (color === 'r') color = Math.random() < 0.5 ? 'w' : 'b';
      const r = LC.Net.newRoom();
      const o = new Online(app, { role: 'host', room: r.room, key: r.key, gid: newGid(), hostColor: color === 'b' ? 'b' : 'w', moves: [], end: null, peer: '' });
      o.begin();
      o.invite();
      return o;
    },
    /** При запуске: открыта ссылка-приглашение или вкладку перезагрузили посреди партии. true — партия по сети начата. */
    resume(app) {
      appRef = app;
      const r = LC.Net.parse(root.location.hash);
      if (r) return join(app, r);
      const saved = load();
      if (saved && LC.Net.supported()) { new Online(app, saved).begin(); return true; }
      return false;
    }
  };

  // ссылку вставили в адресную строку уже открытой игры
  root.addEventListener('hashchange', () => {
    const r = LC.Net.parse(root.location.hash);
    if (!r || !appRef || (current && current.st.room === r.room)) return;
    join(appRef, r);
  });
  if (LC.I18N) LC.I18N.onChange(() => renderBox());
})(typeof window !== 'undefined' ? window : globalThis);
