/* ==========================================================================
 *  Контроллер: партия, режимы (игра / просмотр / тренировка), ИИ, навигация.
 * ========================================================================== */
(function (root) {
  'use strict';
  const LC = root.LC;
  const { $, $$, el, toast, modal, pieceIcon, sleep, today, recordFromGame } = LC.UI;

  const t = LC.t;
  const resultText = r => t('result.' + r);
  const reasonText = r => (r ? t('reason.' + r) : '');
  /** Имя игрока из настроек; старое значение по умолчанию («Игрок») — на языке интерфейса. */
  const playerName = S => { const n = S.get('playerName'); return !n || n === 'Игрок' ? t('player') : n; };
  const START_COUNT = { p: 8, n: 2, b: 2, r: 2, q: 1 };
  const VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9 };
  /** Темп анимации (настройка animPace) → множитель скорости сцен; Infinity — ходы и взятия без анимации. */
  const PACE_SPEED = { normal: 1, fast: 2, instant: Infinity };
  /** Пауза автопросмотра между ходами, мс. */
  const AUTOPLAY_PAUSE = { normal: 650, fast: 350, instant: 150 };
  /** Скорость, с которой доигрывается уже идущая сцена при переходе на «мгновенно». */
  const FLUSH_SPEED = 200;
  /** Сцены не медленнее этого ускорил сам игрок (fastForward в board.js даёт ×8) — их темп не трогаем. */
  const FF_SPEED = 8;
  const hasPace = p => Object.prototype.hasOwnProperty.call(PACE_SPEED, p);

  class App {
    constructor() {
      this.S = LC.Settings;
      this.view = new LC.BoardView($('#board'));
      this.weather = LC.Weather ? new LC.Weather(this.view) : null;   // снегопад над доской (тема набора)
      this.evalBar = new LC.EvalBar($('#evalBar'), $('.board-area'));
      this.lastDiff = null;         // перевес по материалу в прошлой отрисовке: плашка подпрыгивает, когда он меняется
      this.bumpAt = -1e9;           // когда подпрыгнула (полосы перерисовываются часто — прыжок доигрывается)
      this.game = new LC.Game();
      this.ply = 0;
      this.mode = 'play';           // play | view | train
      this.players = { w: 'human', b: 'ai' };
      this.level = this.S.get('aiLevel');
      this.token = 0;
      this.busy = false;
      this.thinking = false;
      this.autoplayOn = false;
      this.trainer = null;
      this.trainMsg = '';
      this.relabelFn = null;        // заголовки, которые пишет сама программа (переводятся при смене языка)
      this.kind = null;             // своя партия, которую можно продолжить после перезагрузки: ai | two | from — с позиции; null — не такая
      this.gameId = '';             // её номер для LC.Resume
      this.trainResult = null;
      this.study = null;
      this.dbId = null;
      this.saved = false;
      this.ended = false;
      this.listeners = [];
      this.premoves = [];           // ходы, назначенные заранее, пока думает компьютер: [{ from, to, promo }]
      this.demoing = false;
      this.clock = null;            // шахматные часы партии с контролем времени (LC.Clock) или null
      this.clockTimer = 0;          // тикер табло и флажка; один, пока есть часы
      this.promoCancel = null;      // закрыть открытый выбор превращения
      this.online = null;           // партия с другом по ссылке (LC.Online), пока она идёт
      this.view.handlers = {
        canSelect: sq => this.canSelect(sq),
        targets: sq => this.targetsFor(sq),
        move: (f, t) => this.onUserMove(f, t),
        canPremove: sq => this.canPremove(sq),
        premoveTargets: sq => this.premoveTargetsFor(sq),
        premove: (f, t) => this.addPremove(f, t),
        peek: sq => this.peek(sq),
        cancel: () => this.clearPremoves()
      };
      this.applySettings();
      this.bindUI();
    }

    onRefresh(fn) { this.listeners.push(fn); }

    /** Множитель скорости анимации по настройке animPace: normal — 1, fast — 2,
     *  instant — Infinity (ходы ставятся сразу, без анимации; проверять через isFinite). */
    paceSpeed() { const p = this.S.get('animPace'); return hasPace(p) ? PACE_SPEED[p] : 1; }

    /** Сменить темп анимации ('normal' | 'fast' | 'instant'). Идущая анимация подстраивается сразу:
     *  «мгновенно» её доигрывает, «быстро» и «нормально» меняют её скорость, но ускоренную игроком не замедляют. */
    setPace(pace) {
      if (!hasPace(pace)) return;
      const was = this.paceSpeed(), now = PACE_SPEED[pace];
      this.S.set('animPace', pace);
      for (const sc of this.view.scenes) {
        if (sc.finished) continue;
        if (!isFinite(now)) sc.speed = Math.max(sc.speed, FLUSH_SPEED);
        else if (sc.speed < FF_SPEED) sc.speed *= now / (isFinite(was) ? was : 1);   // при «мгновенно» играло только демо, ×1
      }
      this.refresh();
    }

    applySettings() {
      const S = this.S, v = this.view;
      v.themeId = S.get('theme');
      v.useSetTheme = S.get('useSetTheme');
      if (this.weather) { this.weather.enabled = S.get('weather') !== false; this.weather.update(); }
      v.coords = S.get('coords');
      v.showTargets = S.get('showTargets');
      if (!S.get('premoves')) this.clearPremoves();
      v.cinema = S.get('animCinema');
      v.setTilt(S.get('board3d'));
      v.setRenderer(S.get('renderer'));
      v.setLight(S.get('light'));
      LC.Sound.enabled = S.get('sound');
      LC.Sound.setVolume(S.get('volume'));
      LC.Sets.use(S.get('pieceSet'));
      $('#btnSound').textContent = S.get('sound') ? '🔊' : '🔇';
      v.requestRender();
      this.refresh();
    }

    /* ------------------------------ Режимы ------------------------------ */
    stopAll() {
      this.token++;
      LC.Brain.cancel();
      LC.ReviewPanel.cancel();
      this.review = null;   // разбор относится к прежней партии
      this.pauseClock();
      if (this.promoCancel) this.promoCancel();
      this.thinking = false;
      this.view.clearScenes();
      this.busy = false;
      this.stopAutoplay();
      this.hideBanner();
      this.view.arrows = [];
      this.view.marks.clear();
      this.view.fallen = -1;
      this.clearPremoves();
    }

    newGame(opts) {
      opts = opts || {};
      if (this.online) this.online.leave();
      this.stopAll();
      const vs = opts.vs || 'ai';
      let color = opts.color || 'w';
      if (color === 'r') color = Math.random() < 0.5 ? 'w' : 'b';
      this.level = opts.level === undefined ? this.level : opts.level;
      this.mode = 'play';
      this.trainer = null; this.study = null; this.trainResult = null;
      this.dbId = null; this.saved = false; this.ended = false;
      this.game.reset(opts.fen);
      const tc = opts.tc && opts.tc.base > 0 ? opts.tc : null;   // контроль времени { base, inc } в секундах или без часов
      this.setClock(tc, this.game.pos.turnColor());
      this.players = vs !== 'ai' ? { w: 'human', b: 'human' } : color === 'w' ? { w: 'human', b: 'ai' } : { w: 'ai', b: 'human' };
      LC.Resume.clear(this.gameId);   // прежнюю партию бросили
      this.kind = vs === 'ai' ? 'ai' : 'two'; this.gameId = LC.Resume.newId();
      this.relabelFn = this.labels(this.kind, this.players, this.level);
      this.game.headers = Object.assign({ Date: today() }, this.relabelFn(), tc ? { TimeControl: LC.TimeControl.pgnTag(tc) } : null);
      this.view.flipped = vs === 'ai' && color === 'b';
      this.ply = 0;
      this.showPly();
      this.refresh();
      this.maybeAI();
    }

    /** Заголовки партии с компьютером или вдвоём: функция, чтобы переводить их при смене языка. */
    labels(kind, players, level) {
      return () => {
        if (kind !== 'ai') return { Event: t('hdr.twoPlayers'), Site: t('app.title'), White: t('color.w'), Black: t('color.b') };
        const name = playerName(this.S), aiName = t('computer', { level: t('level.' + level) });
        return { Event: t('hdr.vsAi'), Site: t('app.title'), White: players.w === 'ai' ? aiName : name, Black: players.b === 'ai' ? aiName : name };
      };
    }

    /** Записать незаконченную партию (или стереть запись, когда она закончилась). Зовётся при каждом обновлении экрана. */
    keepGame() {
      if (this.mode !== 'play' || !this.kind || this.online) return;
      if (!this.game.ply || this.ended || this.game.status().over) return LC.Resume.clear(this.gameId);
      LC.Resume.save({
        id: this.gameId, game: this.game, kind: this.kind, players: this.players,
        level: this.level, flipped: this.view.flipped, clock: this.clock
      });
    }

    /** При запуске: продолжить партию, прерванную перезагрузкой или закрытием вкладки. true — продолжили. */
    resumeGame() {
      const r = LC.Resume.load();
      if (!r) return false;
      this.stopAll();
      this.mode = 'play';
      this.trainer = null; this.study = null; this.trainResult = null;
      this.dbId = null; this.saved = false; this.ended = false;
      this.game = r.game; this.level = r.level; this.players = r.players;
      this.kind = r.kind; this.gameId = r.id;
      this.setClock(null);
      if (r.clock) this.setClock(null, null, r.clock);
      this.relabelFn = r.kind === 'from' ? null : this.labels(r.kind, r.players, r.level);
      if (this.relabelFn) Object.assign(this.game.headers, this.relabelFn());
      this.view.flipped = r.flipped;
      this.ply = this.game.ply;
      this.showPly();
      this.refresh();
      toast(t('toast.resumed'), 'ok');
      this.maybeAI();
      return true;
    }

    loadGame(game, meta) {
      if (this.online) this.online.leave();
      this.stopAll();
      meta = meta || {};
      this.mode = 'view';
      this.setClock(null);
      this.trainer = null; this.trainResult = null;
      this.study = meta.study || null;
      this.relabelFn = null;
      this.game = game;
      this.dbId = meta.id || null;
      this.saved = !!meta.id;
      this.review = meta.review || null;
      this.ended = false;
      this.players = { w: 'human', b: 'human' };
      this.view.flipped = !!meta.flipped;
      this.ply = meta.ply === 'end' ? game.ply : 0;
      this.showPly();
      this.refresh();
    }

    playFromHere(vs, color) {
      if (this.mode !== 'view' && this.mode !== 'train') return;
      this.stopAll();
      const g = this.game;
      g.truncate(this.ply);
      g.forced = null;
      this.mode = 'play';
      this.setClock(null);   // продолжение с позиции — без часов
      this.study = null; this.trainer = null; this.trainResult = null;
      this.dbId = null; this.saved = false; this.ended = false;
      const turn = g.pos.turnColor();
      if (vs === 'ai') {
        const human = color || turn;
        this.players = human === 'w' ? { w: 'human', b: 'ai' } : { w: 'ai', b: 'human' };
        this.view.flipped = human === 'b';
      } else this.players = { w: 'human', b: 'human' };
      this.relabelFn = null;
      g.headers = Object.assign({}, g.headers, { Event: t('hdr.continued', { event: g.headers.Event || t('hdr.game') }), Date: today(), Result: '*' });
      delete g.headers.TimeControl;   // продолжение идёт без часов
      this.kind = 'from'; this.gameId = LC.Resume.newId();
      this.refresh();
      this.maybeAI();
    }

    /** Партия с другом по сети (её ведёт LC.Online). spec: { color — мой цвет или null, пока он неизвестен,
     *  names() → { White, Black }, moves — ходы UCI, end — { result, reason } сдачи или ничьей по согласию }. */
    startOnline(spec) {
      this.stopAll();
      this.mode = 'play';
      this.setClock(null);   // по сети — без часов
      this.kind = null;      // её хранит LC.Online
      this.trainer = null; this.study = null; this.trainResult = null;
      this.dbId = null;
      this.game.reset();
      for (const u of spec.moves || []) { const m = this.game.pos.moveFromUci(u); if (!m || !this.game.move(m)) break; }
      if (spec.end) this.game.setResult(spec.end.result, spec.end.reason);
      const c = spec.color;
      this.players = c === 'w' ? { w: 'human', b: 'remote' } : c === 'b' ? { w: 'remote', b: 'human' } : { w: 'remote', b: 'remote' };
      const labels = () => Object.assign({ Event: t('hdr.online'), Site: t('app.title') }, spec.names());
      this.game.headers = Object.assign({ Date: today() }, labels());
      this.relabelFn = labels;
      this.view.flipped = c === 'b';
      this.ply = this.game.ply;
      this.ended = this.game.status().over;
      this.saved = this.ended;   // законченную партию, восстановленную после перезагрузки, второй раз в базу не пишем
      this.view.clearDecals();
      this.showPly();
      this.refresh();
      this.maybeAI();
    }

    /** Партия закончилась не ходом на доске: сдача или ничья по согласию (в игре по сети — и у друга). */
    finish(result, reason) {
      if (this.mode !== 'play' || this.ended) return;
      this.stopAll();
      this.game.setResult(result, reason);
      this.ply = this.game.ply;
      this.showPly();
      this.onGameOver(this.game.status());
      if (document.hidden) this.markTitle();
    }

    /* ------------------------------ Ходы ------------------------------ */
    isLive() { return this.ply === this.game.ply; }

    canSelect(sq) {
      if (this.busy || this.thinking || this.mode === 'view' || !this.isLive() || this.ended) return false;
      const pos = this.game.pos, p = pos.board[sq];
      if (!p) return false;
      const color = (p & LC.WHITE) ? 'w' : 'b';
      if (color !== pos.turnColor()) return false;
      if (this.mode === 'train') return this.trainer && !this.trainer.done && color === this.trainer.color;
      return this.players[color] === 'human';
    }

    targetsFor(sq) {
      const seen = new Map();
      for (const m of this.game.pos.legalMoves()) if (m.from === sq && !seen.has(m.to)) seen.set(m.to, { to: m.to, capture: !!m.captured });
      return Array.from(seen.values());
    }

    /* -------------------------- Ходы заранее -------------------------- */
    /** Цвет, за который сейчас можно назначить ход заранее: в игре с компьютером, пока ходить по-настоящему нельзя
     *  (компьютер думает или идёт анимация). */
    premoveSide() {
      if (this.mode !== 'play' || this.ended || this.demoing || !this.isLive() || !this.S.get('premoves')) return null;
      if (this.players.w === this.players.b) return null;
      const human = this.players.w === 'human' ? 'w' : 'b';
      if (this.game.pos.turnColor() === human && !this.busy && !this.thinking) return null;
      return human;
    }

    canPremove(sq) {
      const side = this.premoveSide();
      if (!side || this.premoves.length >= 12) return false;
      const info = LC.pieceInfo(this.view.display()[sq]);
      return !!info && info.color === side;
    }

    premoveTargetsFor(sq) {
      const b = this.view.display(), pawn = (b[sq] & 7) === LC.PAWN;
      return LC.Premove.targets(b, sq, this.game.pos.castling)
        .map(to => ({ to, capture: !!b[to] || (pawn && (to - sq) % 16 !== 0) }));
    }

    addPremove(from, to) {
      const b = this.view.display();
      if (!b[from]) return;
      this.premoves.push({ from, to, promo: LC.Premove.promo(b, from, to) });
      this.syncPremoves();
      LC.Sound.play('click');
      this.maybePremove();
    }

    clearPremoves() {
      if (!this.premoves.length) return;
      this.premoves = [];
      this.syncPremoves();
    }

    syncPremoves() {
      this.view.premoves = this.premoves.slice();
      this.view.requestRender();
      this.renderStatus();
    }

    /** Очередь дошла до игрока: первый ход заранее играется, если он законен, иначе вся очередь сбрасывается. */
    maybePremove() {
      if (!this.premoves.length || this.busy || this.thinking || this.demoing) return false;
      if (this.mode !== 'play' || this.ended || !this.isLive() || this.players.w === this.players.b) return false;
      const human = this.players.w === 'human' ? 'w' : 'b';
      if (this.game.pos.turnColor() !== human) return false;
      const pm = this.premoves.shift();
      const m = this.game.pos.legalMoves().find(x => x.from === pm.from && x.to === pm.to && (!x.promo || x.promo === (pm.promo || LC.QUEEN)));
      if (!m) { this.premoves = []; this.syncPremoves(); this.reselect(); return false; }
      this.syncPremoves();
      this.playMove(m);
      return true;
    }

    /** Фигура, выбранная для хода заранее, когда настала очередь игрока, становится обычным выбором. */
    reselect() {
      const v = this.view;
      if (v.selected < 0 || v.tmode !== 'pre') return;
      if (this.canSelect(v.selected)) { v.tmode = 'move'; v.targets = this.targetsFor(v.selected); v.requestRender(); }
      else v.clearSelection();
    }

    /** Подсказка: куда может пойти фигура, которой сейчас ходить нельзя, — своя (для справки) или соперника. */
    peek(sq) {
      if (this.busy) return null;
      const pos = this.game.positionAt(this.ply), p = pos.board[sq];
      if (!p || (this.premoves.length && this.view.display()[sq] !== p)) return null;
      const own = LC.pieceInfo(p).color === this.myColor(pos);
      if (!this.S.get(own ? 'showTargets' : 'enemyMoves')) return null;
      const seen = new Map();
      for (const m of pos.movesOf(sq)) if (!seen.has(m.to)) seen.set(m.to, { to: m.to, capture: !!m.captured });
      return { mode: own ? 'own' : 'foe', targets: Array.from(seen.values()) };
    }

    /** «Свой» цвет: за кого играет человек; в просмотре и игре вдвоём — та сторона, чья очередь. */
    myColor(pos) {
      if (this.mode === 'train' && this.trainer) return this.trainer.color;
      if (this.mode === 'play' && this.players.w !== this.players.b) return this.players.w === 'human' ? 'w' : 'b';
      return pos.turnColor();
    }

    async onUserMove(from, to) {
      const legal = this.game.pos.legalMoves().filter(m => m.from === from && m.to === to);
      if (!legal.length) return;
      let m = legal[0];
      if (legal.length > 1) {
        const color = (m.piece & LC.WHITE) ? 'w' : 'b', tok = this.token;
        const t = this.S.get('autoQueen') ? LC.QUEEN : await this.askPromotion(to, color);
        if (!t || tok !== this.token) return;   // пока выбирали фигуру, партия могла закончиться (флажок, сдача)
        m = legal.find(x => x.promo === t) || m;
      }
      if (this.mode === 'train') return this.trainUserMove(m);
      await this.playMove(m);
    }

    askPromotion(sq, color) {
      return new Promise(resolve => {
        const box = $('#promo');
        box.innerHTML = '';
        const c = this.view.center(sq);
        const S = this.view.sq;
        box.style.left = Math.max(0, Math.min(this.view.size - S * 4.2, c.x - S * 2.1)) + 'px';
        box.style.top = Math.max(0, Math.min(this.view.size - S * 1.2, c.y - S * 0.6)) + 'px';
        const done = t => { box.classList.add('hidden'); document.removeEventListener('keydown', onKey); this.promoCancel = null; resolve(t); };
        this.promoCancel = () => done(null);
        const onKey = e => { if (e.key === 'Escape') done(null); };
        [['q', LC.QUEEN], ['r', LC.ROOK], ['b', LC.BISHOP], ['n', LC.KNIGHT]].forEach(([t, code]) => {
          box.appendChild(el('button', { class: 'promo-btn', title: LC.t('piece.' + t), onclick: () => done(code) }, pieceIcon(t, color, Math.round(S * 0.8))));
        });
        box.appendChild(el('button', { class: 'promo-x', title: LC.t('ui.cancel'), onclick: () => done(null) }, '×'));
        box.classList.remove('hidden');
        document.addEventListener('keydown', onKey);
      });
    }

    async playMove(m, opts) {
      opts = opts || {};
      const clock = this.mode === 'play' && !this.ended ? this.clock : null;
      if (clock && clock.flagged()) { this.flagFall(clock.flagged()); return null; }   // время вышло раньше хода
      const tok = this.token, mover = this.game.pos.turnColor();
      const before = new Int8Array(this.game.pos.board);
      const entry = this.game.move(m);
      if (!entry) return null;
      if (clock) clock.press(mover);   // часы соперника пойдут, когда закончится анимация (maybeAI)
      if (this.online) this.online.onLocalMove(mover, entry);   // свой ход — другу, сразу, до анимации
      this.ply = this.game.ply;
      this.saved = false;
      this.refresh();
      if (document.hidden) this.markTitle();   // ход пришёл в свёрнутую вкладку — видно по её заголовку
      await this.animateEntry(before, entry, opts);
      if (tok !== this.token) return entry;
      this.afterMove();
      return entry;
    }

    /** Сыграть ход на доске. false — пока шла анимация, партию сменили: доска уже чужая, её не трогаем. */
    async animateEntry(before, entry, opts) {
      opts = opts || {};
      const v = this.view, S = this.S, tok = this.token;
      if (v.tmode !== 'pre') v.clearSelection();   // фигуру, выбранную для хода заранее, не сбрасываем
      v.arrows = []; v.marks.clear(); v.fallen = -1; v.checkSq = -1;
      v.lastMove = { from: entry.move.from, to: entry.move.to };
      const capture = !!entry.move.captured;
      const pace = this.paceSpeed();   // «мгновенно» (Infinity) — как выключенная анимация: только звук
      const anim = !opts.instant && isFinite(pace) && (S.get('animMoves') || (capture && S.get('animCaptures')));
      if (anim) {
        this.busy = true;
        v.setBoard(before);
        // свёрнутая вкладка: анимация подождёт возвращения, а звук — сразу, чтобы ход было слышно
        if (document.hidden) LC.Sound.play(capture ? 'capture' : 'move');
        await LC.Anim.playMove(v, entry.move, { captures: S.get('animCaptures'), speed: pace * (opts.speed || 1) });
        // новую партию начали посреди анимации: старая доигрывает уже после сброса сцен (по таймеру)
        if (tok !== this.token) return false;
        this.busy = false;
      } else {
        LC.Sound.play(capture ? 'capture' : 'move');
      }
      const pos = new LC.Position(entry.fen);
      v.setBoard(pos);
      if (pos.inCheck()) {
        v.checkSq = pos.kings[pos.turn === LC.WHITE ? 0 : 1];
        if (pos.hasLegalMove()) LC.Sound.play('check');
      }
      v.requestRender();
      return true;
    }

    /** Заголовок свёрнутой вкладки: «Ваш ход» или итог партии. Вернулись на вкладку — прежний заголовок. */
    markTitle() {
      const st = this.game.status(), turn = this.game.pos.turnColor();
      let note = '';
      if (st.over) note = t('result.' + st.result);
      else if (this.mode === 'play' && this.players.w !== this.players.b && this.players[turn] === 'human') note = t('title.yourMove');
      if (note) document.title = '● ' + note + ' — ' + t('app.title');
    }

    afterMove() {
      this.refresh();
      if (this.mode !== 'play') return;
      const st = this.game.status();
      if (st.over) return this.onGameOver(st);
      this.maybeAI();
    }

    maybeAI() {
      if (this.mode !== 'play' || this.ended) return;
      this.runClock();   // очередь перешла — часы идут, даже если игрок смотрит прежние ходы
      if (!this.isLive()) return;
      const turn = this.game.pos.turnColor(), who = this.players[turn];
      if (who === 'ai') this.aiMove();
      else if (who === 'remote') { if (this.online) this.online.pump(); }   // ход друга по сети
      else if (!this.maybePremove()) this.reselect();
    }

    async aiMove() {
      const tok = this.token, ai = this.game.pos.turnColor();
      this.thinking = true;
      this.refresh();
      LC.Brain.warm();
      await sleep(this.clock && this.clock.remaining(ai) < 10000 ? 30 : 220);   // в цейтноте не медлит
      if (tok !== this.token) return;
      const lvl = LC.AI.LEVELS[this.level] || LC.AI.LEVELS[2];
      const clock = this.clock;   // токен тот же — значит, и часы те же
      const timeMs = clock ? LC.TimeControl.thinkBudget(clock.remaining(ai), clock.inc, lvl.timeMs) : lvl.timeMs;
      let m = null;
      try {
        m = await LC.Brain.think(this.game.pos, {
          depth: lvl.depth, endgame: lvl.endgame, timeMs, noise: lvl.noise, past: LC.AI.past(this.game),
          book: pos => (Math.random() < lvl.bookChance ? LC.Book.randomMove(pos) : null)
        });
      } catch (e) { console.error(e); }
      if (tok !== this.token) return;
      this.thinking = false;
      if (!m) { this.refresh(); return; }
      if (!this.isLive()) { this.ply = this.game.ply; this.showPly(); }
      await this.playMove(m);
    }

    /* ------------------------------ Часы ------------------------------ */
    /** Поставить часы новой партии (tc — { base, inc } в секундах), готовые часы (ready) или убрать их (null). Тикер — всегда один. */
    setClock(tc, firstTurn, ready) {
      this.clock = ready || (tc ? new LC.Clock(tc, undefined, firstTurn) : null);
      if (this.clock && !this.clockTimer) this.clockTimer = setInterval(() => this.tickClock(), 100);
      if (!this.clock && this.clockTimer) { clearInterval(this.clockTimer); this.clockTimer = 0; }
    }

    /** Пустить часы стороны, чья очередь, — только когда она может ходить: идёт партия, нет анимации и демо, вкладка видна. */
    runClock() {
      const c = this.clock;
      if (!c || this.mode !== 'play' || this.ended || this.busy || this.demoing || document.hidden) return;
      c.run();
      this.updateClocks();
    }

    pauseClock() {
      if (!this.clock) return;
      this.clock.pause();
      this.updateClocks();
    }

    /** Раз в 100 мс: флажок, табло; часы, которые ещё не пустили, пускаются, как только сторона может ходить. */
    tickClock() {
      const c = this.clock;
      if (!c) return;
      if (this.mode === 'play' && !this.ended) {
        const loser = c.flagged();
        if (loser) return this.flagFall(loser);
        if (!c.running) this.runClock();
      }
      this.updateClocks();
    }

    /** Флажок упал: проигрыш по времени, а если у соперника не хватает фигур для мата — ничья. */
    flagFall(loser) {
      if (this.mode !== 'play' || this.ended || !this.clock) return;
      const winner = loser === 'w' ? 'b' : 'w';
      this.stopAll();
      if (LC.TimeControl.canMate(this.game.pos, winner)) this.game.setResult(winner === 'w' ? '1-0' : '0-1', 'timeout');
      else this.game.setResult('1/2-1/2', 'timeoutMaterial');
      this.ply = this.game.ply;
      this.showPly();
      this.onGameOver(this.game.status());
    }

    /** Классы табло стороны color: её часы идут, мало времени, флажок упал. */
    clockClass(color, rem) {
      const c = this.clock;
      return 'pclock' + (c.running && c.turn === color ? ' active' : '') + (rem > 0 && rem < 10000 ? ' low' : '') + (rem <= 0 ? ' flag' : '');
    }

    /** Обновить табло на месте, не перестраивая полоски игроков. */
    updateClocks() {
      if (!this.clock) return;
      $$('.player-bar .pclock').forEach(e => {
        const rem = this.clock.remaining(e.dataset.color);
        const text = LC.TimeControl.format(rem), cls = this.clockClass(e.dataset.color, rem);
        if (e.textContent !== text) e.textContent = text;
        if (e.className !== cls) e.className = cls;
      });
    }

    /* ---------------------------- Навигация ---------------------------- */
    showPly() {
      const v = this.view, g = this.game;
      const pos = g.positionAt(this.ply);
      v.setBoard(pos);
      v.clearSelection();
      v.arrows = LC.ReviewPanel.arrows(this.ply); v.marks.clear();
      v.lastMove = this.ply > 0 ? { from: g.history[this.ply - 1].move.from, to: g.history[this.ply - 1].move.to } : null;
      v.checkSq = pos.inCheck() ? pos.kings[pos.turn === LC.WHITE ? 0 : 1] : -1;
      v.fallen = -1;
      if (this.ply === g.ply && this.ply > 0) {
        const st = g.status();
        if (st.over && st.reason === 'checkmate') {
          v.fallen = v.checkSq;
          v.fallenSide = LC.Anim.fallSide(v.checkSq, pos.checkers(), pos.turnColor());
        }
      }
      v.requestRender();
    }

    async goto(ply, animate) {
      if (this.busy) { this.view.fastForward(); return; }
      ply = Math.max(0, Math.min(this.game.ply, ply));
      if (ply === this.ply) return;
      if (this.mode === 'train' && this.trainer && !this.trainer.done) return;
      if (ply !== this.game.ply) this.clearPremoves();
      const prev = this.ply;
      this.ply = ply;
      if (ply === prev + 1 && animate !== false && this.S.get('animReplay')) {
        const before = new Int8Array(this.game.positionAt(prev).board);
        this.view.arrows = [];
        this.refresh();
        if (!await this.animateEntry(before, this.game.history[ply - 1])) return;
        if (this.ply === this.game.ply) this.showPly();
        else LC.ReviewPanel.arrow();
      } else {
        this.view.clearDecals();
        this.showPly();
      }
      this.refresh();
    }

    toggleAutoplay() {
      if (this.autoplayOn) return this.stopAutoplay();
      if (this.ply >= this.game.ply) this.goto(0, false);
      this.autoplayOn = true;
      this.refresh();
      const tok = this.token;
      (async () => {
        await sleep(400);
        while (this.autoplayOn && tok === this.token && this.ply < this.game.ply) {
          await this.goto(this.ply + 1, true);
          await sleep(AUTOPLAY_PAUSE[this.S.get('animPace')] || 650);
        }
        this.autoplayOn = false;
        this.refresh();
      })();
    }
    stopAutoplay() { this.autoplayOn = false; this.refresh && $('#btnAutoplay') && ($('#btnAutoplay').textContent = t('nav.auto')); }

    undo() {
      if (this.mode !== 'play' || !this.game.ply || this.online) return;
      const vsAI = this.players.w !== this.players.b;
      this.stopAll();
      let n = 1;
      if (vsAI) {
        const human = this.players.w === 'human' ? 'w' : 'b';
        const turn = this.game.pos.turnColor();
        n = turn === human ? 2 : 1;
        if (this.ended && turn !== human) n = 1;
      }
      this.game.truncate(Math.max(0, this.game.ply - n));
      if (this.clock) this.clock.rewind(this.game.ply, this.game.pos.turnColor());   // время — как было до отменённых ходов
      this.ply = this.game.ply;
      this.ended = false;
      this.showPly();
      this.refresh();
      this.maybeAI();
    }

    resign() {
      if (this.mode !== 'play' || this.ended || !this.game.ply) return;
      const vsAI = this.players.w !== this.players.b;
      const loser = vsAI ? (this.players.w === 'human' ? 'w' : 'b') : this.game.pos.turnColor();
      this.stopAll();
      this.game.setResult(loser === 'w' ? '0-1' : '1-0', 'resign');
      this.ply = this.game.ply;
      this.showPly();
      this.onGameOver(this.game.status());
      if (this.online) this.online.onLocalEnd();
    }

    offerDraw() {
      if (this.mode !== 'play' || this.ended || !this.game.ply) return;
      if (this.online) { this.online.offerDraw(); return; }   // по сети ничью принимает друг
      const vsAI = this.players.w !== this.players.b;
      if (vsAI) {
        const ai = this.players.w === 'ai' ? 'w' : 'b';
        const pos = this.game.pos;
        let ev = LC.AI.evaluate(pos);
        if (pos.turnColor() !== ai) ev = -ev;
        if (ev > 30) { toast(t('toast.drawDeclined'), 'warn'); return; }
      }
      this.stopAll();
      this.game.setResult('1/2-1/2', 'agreement');
      this.onGameOver(this.game.status());
    }

    async hint() {
      if (this.mode === 'train') return this.trainHint();
      if (this.mode !== 'play' || !this.isLive() || this.ended || this.busy || this.thinking || this.online) return;
      const turn = this.game.pos.turnColor();
      if (this.players[turn] !== 'human') return;
      const tok = this.token, ply = this.game.ply;
      toast(t('toast.searching'));
      const m = await LC.Brain.think(this.game.pos, { depth: 40, timeMs: 1200, past: LC.AI.past(this.game), book: pos => LC.Book.randomMove(pos) });
      if (tok !== this.token || !m || this.game.ply !== ply) return;   // пока искали, ход уже сделали
      this.view.arrows = [{ from: m.from, to: m.to }];
      this.view.requestRender();
    }

    onGameOver(st) {
      this.ended = true;
      this.pauseClock();
      this.thinking = false;
      this.clearPremoves();
      if (this.view.tmode === 'pre') this.view.clearSelection();
      this.refresh();
      const v = this.view, tok = this.token;
      let dying = null;   // анимация гибели короля; баннер и музыка ждут её
      if (st.reason === 'checkmate') {
        const pos = this.game.pos;
        const ksq = pos.kings[pos.turn === LC.WHITE ? 0 : 1], checkers = pos.checkers();
        v.fallenSide = LC.Anim.fallSide(ksq, checkers, pos.turnColor());
        const pace = this.paceSpeed();
        if (!isFinite(pace)) { v.fallen = ksq; v.requestRender(); }   // «мгновенно»: король сразу лежит
        else {
          this.busy = true;
          dying = LC.Anim.playMate(v, ksq, { checkers, speed: pace }).then(() => {
            if (tok !== this.token) return;   // за это время началась другая партия или ход отменён
            v.fallen = ksq; this.busy = false; v.requestRender();
          });
        }
      }
      const vsAI = this.players.w !== this.players.b;
      let snd = 'win';
      if (vsAI && st.result !== '1/2-1/2') {
        const human = this.players.w === 'human' ? 'w' : 'b';
        const humanWon = (st.result === '1-0') === (human === 'w');
        snd = humanWon ? 'win' : 'lose';
      } else if (st.result === '1/2-1/2') snd = 'success';
      if (dying) dying.then(() => { if (tok === this.token) LC.Sound.play(snd); });
      else setTimeout(() => LC.Sound.play(snd), 300);
      this.showBanner(st, dying);
      if (this.mode === 'play' && this.game.ply > 0 && !this.saved) this.saveToDB(true);
    }

    /** Итог партии. dying — анимация гибели короля: баннер появится, когда она закончится. */
    showBanner(st, dying) {
      const b = $('#banner'), cap = x => x.charAt(0).toUpperCase() + x.slice(1);
      b.innerHTML = '';
      const title = st.reason === 'checkmate' ? t('banner.mate', { result: resultText(st.result) }) : resultText(st.result);
      b.appendChild(el('div', { class: 'banner-title' }, title));
      b.appendChild(el('div', { class: 'banner-sub' }, st.reason === 'checkmate' ? t('banner.kingDown') : cap(reasonText(st.reason))));
      const again = this.online && this.mode === 'play'
        ? el('button', { class: 'btn primary', onclick: () => { this.hideBanner(); if (this.online) this.online.rematch(); } }, t('online.rematch'))
        : el('button', { class: 'btn primary', onclick: () => { this.hideBanner(); $('#btnNewGame').click(); } }, t('ng.new'));
      b.appendChild(el('div', { class: 'btn-row center' },
        again,
        this.game.ply >= 2 ? el('button', { class: 'btn', onclick: () => { this.hideBanner(); LC.ReviewPanel.start(); } }, t('btn.review')) : null,
        el('button', { class: 'btn', onclick: () => this.hideBanner() }, t('ui.close'))));
      const tok = this.token, show = () => { if (tok === this.token) b.classList.remove('hidden'); };
      if (dying) dying.then(() => setTimeout(show, 250));
      else setTimeout(show, 200);
    }
    hideBanner() { $('#banner').classList.add('hidden'); }

    async saveToDB(auto) {
      const rec = recordFromGame(this.game, this.mode === 'play' ? 'played' : 'import');
      if (this.review) rec.review = this.review;
      try {
        if (this.dbId) { rec.id = this.dbId; await LC.GameStore.put(rec); }
        else this.dbId = await LC.GameStore.add(rec);
        this.saved = true;
        toast(t(auto ? 'toast.savedAuto' : 'toast.saved'), 'ok');
        if (LC.Panels && LC.Panels.db) LC.Panels.db.load();
      } catch (e) {
        toast(t('toast.saveFail', { msg: e.message }), 'err');
      }
      this.refresh();
    }

    /* ---------------------------- Тренировка ---------------------------- */
    startTraining(familyId, color, lineIdx) {
      const fam = LC.Book.family(familyId);
      if (!fam) return;
      if (this.online) this.online.leave();
      this.stopAll();
      this.mode = 'train';
      this.study = null;
      this.setClock(null);
      this.trainer = new LC.Trainer(fam, color, lineIdx);
      this.trainSpec = { familyId, color, lineIdx };
      this.trainResult = null;
      this.dbId = null; this.saved = true; this.ended = false;
      this.game.reset();
      const labels = () => ({
        Event: t('train.event', { name: (LC.Book.family(familyId) || fam).name }),
        White: t(color === 'w' ? 'train.you' : 'train.theory'), Black: t(color === 'b' ? 'train.you' : 'train.theory')
      });
      this.game.headers = labels();
      this.relabelFn = labels;
      this.players = { w: color === 'w' ? 'human' : 'book', b: color === 'b' ? 'human' : 'book' };
      this.view.flipped = color === 'b';
      this.ply = 0;
      this.showPly();
      if (!this.trainer.lines.length) { this.trainMsg = () => t('train.noLines'); this.refresh(); return; }
      this.trainMsg = () => t(color === 'w' ? 'train.yourMove' : 'train.oppStarts');
      this.refresh();
      this.trainStep();
    }

    restartTraining() { const s = this.trainSpec; if (s) this.startTraining(s.familyId, s.color, s.lineIdx); }

    async trainStep() {
      const tr = this.trainer, tok = this.token;
      if (!tr) return;
      const path = this.game.sans();
      if (tr.isComplete(path)) return this.trainComplete();
      if (!tr.userTurn(path)) {
        const san = tr.opponentMove(path);
        if (!san) return this.trainComplete();
        this.trainMsg = () => t('train.oppMove');
        this.refresh();
        await sleep(300);
        if (tok !== this.token) return;
        const m = this.game.pos.moveFromSan(san);
        if (!m) return this.trainComplete();
        await this.playMove(m, { speed: 1.4 });
        if (tok !== this.token) return;
        return this.trainStep();
      }
      const n = tr.expected(path).length;
      this.trainMsg = () => (n > 1 ? t('train.yourMoveN', { n }) : t('train.yourMove'));
      this.refresh();
    }

    async trainUserMove(m) {
      const tr = this.trainer;
      if (!tr || tr.done) return;
      const path = this.game.sans();
      const san = this.game.pos.san(m, this.game.pos.legalMoves());
      const res = tr.check(path, san);
      if (!res.ok) {
        LC.Sound.play('error');
        const v = this.view;
        v.marks.set(m.from, 'bad'); v.marks.set(m.to, 'bad');
        v.requestRender();
        setTimeout(() => { v.marks.delete(m.from); v.marks.delete(m.to); v.requestRender(); }, 650);
        const mistakes = tr.mistakes;
        this.trainMsg = () => t('train.wrong', { san, n: mistakes }) + (mistakes >= 2 ? t('train.seeArrow') : '');
        if (tr.mistakes >= 2) this.showTrainArrow(tr.target && tr.target.sans[path.length] || res.expected[0]);
        this.refresh();
        return;
      }
      this.view.arrows = [];
      await this.playMove(m);
      this.trainStep();
    }

    trainHint() {
      const tr = this.trainer;
      if (!tr || tr.done) return;
      const path = this.game.sans();
      if (!tr.userTurn(path)) return;
      const san = tr.hint(path);
      this.showTrainArrow(san);
      this.trainMsg = () => t('train.hint', { san });
      this.refresh();
    }

    showTrainArrow(san) {
      const m = san && this.game.pos.moveFromSan(san);
      if (!m) return;
      this.view.arrows = [{ from: m.from, to: m.to }];
      this.view.requestRender();
    }

    trainComplete() {
      const tr = this.trainer;
      if (!tr || tr.done) return;
      const res = tr.complete(this.game.sans());
      this.trainResult = res;
      LC.Sound.play(res.clean ? 'success' : 'click');
      this.trainMsg = () => {
        const line = res.line && (tr.lines.find(l => l.idx === res.line.idx) || res.line);
        const name = line ? LC.I18N.quote(line.name) : '';
        return (res.clean ? t('train.clean', { name }) : t('train.done', { name, m: res.mistakes, h: res.hints })).replace(/\s{2,}/g, ' ');
      };
      if (res.line && res.line.note && this.game.ply) this.game.history[this.game.ply - 1].comment = res.line.note;
      this.refresh();
    }

    studyLine(familyId, idx) {
      const fam = LC.Book.family(familyId);
      const line = fam && fam.lines.find(l => l.idx === idx);
      if (!line) return;
      const g = new LC.Game();
      line.sans.forEach(s => g.move(s));
      // подписи партии-урока; при смене языка пишутся заново
      const labels = () => {
        const f = LC.Book.family(familyId) || fam, l = f.lines.find(x => x.idx === idx) || line;
        g.startComment = f.idea || '';
        g.history.forEach(e => { e.comment = ''; });
        if (l.defPly > 0 && l.defPly < l.sans.length) g.history[l.defPly - 1].comment = t('study.position', { name: LC.I18N.quote(l.name) });
        if (g.ply) g.history[g.ply - 1].comment = (g.history[g.ply - 1].comment ? g.history[g.ply - 1].comment + ' ' : '') + (l.note || '');
        return { Event: f.name + ': ' + l.name, White: '', Black: '' };
      };
      g.headers = labels();
      this.loadGame(g, { study: { fam, line }, flipped: fam.side === 'b' });
      this.relabelFn = labels;
    }

    /* ------------------------------ Демо ------------------------------ */
    async demoCapture(at, vt, color) {
      if (this.busy || this.thinking) return;
      color = color || 'w';
      this.stopAutoplay();
      const v = this.view;
      const saved = { board: new Int8Array(v.board), lm: v.lastMove, chk: v.checkSq, fallen: v.fallen, arrows: v.arrows };
      const pairs = { p: ['e4', 'd5'], n: ['f3', 'e5'], b: ['b3', 'f7'], r: ['a5', 'e5'], q: ['d1', 'h5'], k: ['e4', 'f5'] };
      let [f, t] = pairs[at];
      const W = color === 'w';
      if (!W) { f = f[0] + (9 - +f[1]); t = t[0] + (9 - +t[1]); }
      const from = LC.sqIndex(f), to = LC.sqIndex(t);
      const b = new Int8Array(128);
      b[from] = (W ? LC.WHITE : LC.BLACK) | LC.CH_TYPE[at];
      b[to] = (W ? LC.BLACK : LC.WHITE) | LC.CH_TYPE[vt];
      this.busy = true;
      this.demoing = true;
      this.pauseClock();   // пока идёт демо, часы стоят
      this.clearPremoves();
      v.clearSelection();
      v.lastMove = null; v.checkSq = -1; v.fallen = -1; v.arrows = []; v.marks.clear();
      v.setBoard(b);
      await sleep(250);
      // демо показывает взятие и при «мгновенно» — тогда с обычной скоростью
      const pace = this.paceSpeed();
      await LC.Anim.playMove(v, { from, to, piece: b[from], captured: b[to], flags: LC.FLAGS.CAPTURE, promo: 0 }, { captures: true, speed: isFinite(pace) ? pace : 1 });
      await sleep(500);
      v.setBoard(saved.board);
      v.clearDecals();
      v.lastMove = saved.lm; v.checkSq = saved.chk; v.fallen = saved.fallen; v.arrows = saved.arrows;
      this.busy = false;
      this.demoing = false;
      this.runClock();
      v.requestRender();
    }

    /** Демо гибели короля: ладья ставит мат по последней горизонтали. color — кто ставит мат. */
    async demoMate(color) {
      if (this.busy || this.thinking) return;
      color = color || 'w';
      this.stopAutoplay();
      const v = this.view, tok = this.token;
      const saved = { board: new Int8Array(v.board), lm: v.lastMove, chk: v.checkSq, fallen: v.fallen, side: v.fallenSide, arrows: v.arrows };
      const W = color === 'w', T = LC.CH_TYPE;
      const sq = n => LC.sqIndex(W ? n : n[0] + (9 - +n[1]));
      const us = W ? LC.WHITE : LC.BLACK, them = W ? LC.BLACK : LC.WHITE;
      const b = new Int8Array(128);
      b[sq('g8')] = them | T.k; b[sq('f7')] = them | T.p; b[sq('g7')] = them | T.p; b[sq('h7')] = them | T.p;
      b[sq('g1')] = us | T.k; b[sq('f2')] = us | T.p; b[sq('g2')] = us | T.p; b[sq('h2')] = us | T.p;
      const from = sq('a1'), to = sq('a8'), ksq = sq('g8');
      b[from] = us | T.r;
      this.busy = true;
      this.demoing = true;
      this.pauseClock();
      this.clearPremoves();
      v.clearSelection();
      v.lastMove = null; v.checkSq = -1; v.fallen = -1; v.arrows = []; v.marks.clear();
      v.setBoard(b);
      // демо прерывается, если за это время началась другая партия (stopAll меняет token)
      try {
        await sleep(250);
        // как и демо взятий, показывается и при «мгновенно» — тогда с обычной скоростью
        const pace = this.paceSpeed(), speed = isFinite(pace) ? pace : 1;
        await LC.Anim.playMove(v, { from, to, piece: b[from], captured: 0, flags: 0, promo: 0 }, { speed });
        if (tok !== this.token) return;
        b[to] = b[from]; b[from] = 0;
        v.setBoard(b);
        v.lastMove = { from, to }; v.checkSq = ksq;
        await LC.Anim.playMate(v, ksq, { checkers: [to], speed });
        if (tok !== this.token) return;
        v.fallen = ksq; v.fallenSide = LC.Anim.fallSide(ksq, [to], W ? 'b' : 'w');
        v.requestRender();
        await sleep(1600);
        if (tok !== this.token) return;
        v.setBoard(saved.board);
        v.clearDecals();
        v.lastMove = saved.lm; v.checkSq = saved.chk; v.fallen = saved.fallen; v.fallenSide = saved.side; v.arrows = saved.arrows;
        this.busy = false;
        this.runClock();
        v.requestRender();
      } finally { this.demoing = false; }
    }

    /* --------------------------- Отображение --------------------------- */
    refresh() {
      if (!this.view) return;
      this.renderMoves();
      this.renderStatus();
      this.renderBars();
      this.renderButtons();
      this.keepGame();
      this.listeners.forEach(fn => { try { fn(this); } catch (e) { console.error(e); } });
    }

    renderMoves() {
      const box = $('#moveList');
      if (!box) return;
      box.innerHTML = '';
      const g = this.game;
      const start = new LC.Position(g.startFen);
      let num = start.full, white = start.turn === LC.WHITE;
      if (!white && g.history.length) { box.appendChild(el('div', { class: 'mv-num' }, num + '.')); box.appendChild(el('div', { class: 'mv empty' }, '…')); }
      g.history.forEach((e, i) => {
        if (white) box.appendChild(el('div', { class: 'mv-num' }, num + '.'));
        const cell = el('div', { class: 'mv' + (i + 1 === this.ply ? ' active' : '') + (e.comment ? ' has-comment' : ''), 'data-ply': i + 1, onclick: () => this.goto(i + 1, false) }, e.san);
        box.appendChild(cell);
        if (!white) num++;
        white = !white;
      });
      const st = g.status();
      if (st.over && g.ply) box.appendChild(el('div', { class: 'mv-result' }, st.result));
      if (!g.ply) box.appendChild(el('div', { class: 'mv-empty' }, t('moves.none')));
      const act = $('.mv.active', box);
      if (act) {
        const top = act.offsetTop;   // список сам себе точка отсчёта (position: relative)
        if (top < box.scrollTop || top > box.scrollTop + box.clientHeight - 30) box.scrollTop = top - box.clientHeight / 2;
      } else if (this.ply === g.ply) box.scrollTop = box.scrollHeight;

      const com = $('#moveComment');
      const text = this.ply === 0 ? g.startComment : (g.history[this.ply - 1] && g.history[this.ply - 1].comment);
      com.textContent = text || '';
      com.classList.toggle('hidden', !text);
    }

    renderStatus() {
      const g = this.game, line = $('#statusLine'), head = $('#gameHead');
      let text = '';
      const st = g.status(this.ply);
      if (this.thinking) text = t('status.thinking');
      else if (this.mode === 'train') text = this.trainText();
      else if (st.over && this.ply === g.ply) text = resultText(st.result) + (st.reason ? ' — ' + reasonText(st.reason) : '');
      else {
        text = t(st.turn === 'w' ? 'status.white' : 'status.black') + (st.check ? t('status.check') : '');
        if (!this.isLive()) text = t('status.view', { ply: this.ply, total: g.ply }) + text;
      }
      if (this.online && this.mode === 'play') { const note = this.online.note(); if (note) text += ' · ' + note; }
      if (this.premoves.length) {
        text += ' · ' + t('status.premove', { moves: this.premoves.map(pm => LC.sqName(pm.from) + '–' + LC.sqName(pm.to)).join(', ') });
      }
      line.textContent = text;
      line.className = 'statusline' + (st.check && !st.over ? ' check' : '') + (this.thinking ? ' thinking' : '');

      const op = LC.Book.nameAt(g, this.ply);
      const h = g.headers;
      head.innerHTML = '';
      const modeName = t({ play: this.online ? 'mode.online' : this.players.w !== this.players.b ? 'mode.ai' : 'mode.human', view: this.study ? 'mode.study' : 'mode.view', train: 'mode.train' }[this.mode]);
      head.appendChild(el('div', { class: 'gh-mode' }, modeName));
      if (h.Event && this.mode !== 'play') head.appendChild(el('div', { class: 'gh-title' }, h.Event));
      if (this.mode === 'view' && !this.study) {
        const meta = [h.Site, h.Date && h.Date.replace(/\.\?\?/g, '')].filter(x => x && x !== '?').join(' · ');
        head.appendChild(el('div', { class: 'gh-players' }, `${h.White || '?'} — ${h.Black || '?'}`, el('span', { class: 'badge' }, LC.PGN.resultOf(g))));
        if (meta) head.appendChild(el('div', { class: 'muted small' }, meta));
      }
      if (this.mode !== 'train' || (this.trainer && this.trainer.done)) {
        head.appendChild(el('div', { class: 'gh-opening' }, op ? '📖 ' + op.name : (g.ply ? '' : t('start.pos'))));
      }
    }

    renderBars() {
      const g = this.game;
      const pos = g.positionAt(this.ply);
      const counts = { w: { p: 0, n: 0, b: 0, r: 0, q: 0 }, b: { p: 0, n: 0, b: 0, r: 0, q: 0 } };
      for (let sq = 0; sq < 120; sq++) {
        if (sq & 0x88) { sq += 7; continue; }
        const info = LC.pieceInfo(pos.board[sq]);
        if (info && info.type !== 'k') counts[info.color][info.type]++;
      }
      const mat = c => Object.keys(VALUES).reduce((s, t) => s + VALUES[t] * counts[c][t], 0);
      const diff = mat('w') - mat('b');
      const standard = g.startFen === LC.START_FEN;
      const clock = this.mode === 'play' ? this.clock : null;
      const st = g.status(this.ply);
      if (this.lastDiff !== null && this.lastDiff !== diff) this.bumpAt = performance.now();
      const since = performance.now() - this.bumpAt, bump = since < 550;
      const fill = (bar, color) => {
        const name = color === 'w' ? (g.headers.White || t('color.w')) : (g.headers.Black || t('color.b'));
        bar.innerHTML = '';
        bar.appendChild(el('span', { class: 'pdot ' + color }));
        bar.appendChild(el('span', { class: 'pname' }, name || t(color === 'w' ? 'color.w' : 'color.b')));
        // перевес по материалу: плашка цвета лидера сразу за именем
        const d = color === 'w' ? diff : -diff;
        if (d > 0) bar.appendChild(el('span', { class: 'pdiff ' + color + (bump ? ' bump' : ''), style: bump ? { animationDelay: -since + 'ms' } : null, title: t('bar.diff', { n: d }) }, '+' + d));
        // взятые у соперника фигуры: по значку на тип, «×3», если их несколько
        const caps = el('span', { class: 'pcaps' });
        if (standard) {
          const opp = color === 'w' ? 'b' : 'w';
          ['q', 'r', 'b', 'n', 'p'].forEach(type => {
            const lost = Math.max(0, START_COUNT[type] - counts[opp][type]);
            if (!lost) return;
            const grp = el('span', { class: 'pcap' }, pieceIcon(type, opp, 18));
            if (lost > 1) grp.appendChild(el('span', { class: 'pcnt' }, '×' + lost));
            caps.appendChild(grp);
          });
        }
        bar.appendChild(caps);
        const turn = pos.turnColor() === color && !st.over;
        bar.classList.toggle('turn', turn);
        if (this.thinking && turn) bar.appendChild(el('span', { class: 'pthink' }, t('bar.thinking')));
        if (clock) {   // табло — последним: margin-left:auto прижимает его вправо
          const rem = clock.remaining(color);
          bar.appendChild(el('span', { class: this.clockClass(color, rem), 'data-color': color, title: t('clock.title') }, LC.TimeControl.format(rem)));
        }
      };
      const topColor = this.view.flipped ? 'w' : 'b';
      fill($('#barTop'), topColor);
      fill($('#barBottom'), topColor === 'w' ? 'b' : 'w');
      this.lastDiff = diff;
      // шкала: в партии по сети — только материал, без подсказок движка
      this.evalBar.update({ mode: this.S.get('evalBar'), pos, status: st, diff, flipped: this.view.flipped, noEngine: !!this.online && !st.over });
    }

    renderButtons() {
      const play = this.mode === 'play', view = this.mode === 'view', train = this.mode === 'train';
      const show = (id, on) => { const e = $(id); if (e) e.classList.toggle('hidden', !on); };
      const net = play && !!this.online;   // по сети нет отмены хода и подсказки
      show('#btnUndo', play && !net); show('#btnResign', play); show('#btnDraw', play);
      show('#btnHint', (play && !net) || train);
      show('#btnPlayFrom', view || (train && this.trainer && this.trainer.done));
      show('#btnSave', play || (view && !this.study));
      const dis = (id, d) => { const e = $(id); if (e) e.disabled = d; };
      dis('#btnUndo', !this.game.ply || this.busy);
      dis('#btnResign', this.ended || !this.game.ply);
      dis('#btnDraw', this.ended || !this.game.ply || (net && this.online.drawSent));
      dis('#btnSave', this.saved && !!this.dbId);
      $('#btnAutoplay').textContent = t(this.autoplayOn ? 'nav.pause' : 'nav.auto');
    }

    /** Текст тренажёра: строка или функция (чтобы он переводился при смене языка). */
    trainText() { const m = this.trainMsg; return typeof m === 'function' ? m() : (m || ''); }

    /** Смена языка: книга дебютов уже пересобрана; обновить свои подписи и перерисовать. */
    relabel() {
      if (this.trainer) this.trainer.relink(LC.Book.family(this.trainer.family.id));
      if (this.study) {
        const f = LC.Book.family(this.study.fam.id);
        if (f) this.study = { fam: f, line: f.lines.find(l => l.idx === this.study.line.idx) || this.study.line };
      }
      if (this.relabelFn) Object.assign(this.game.headers, this.relabelFn());
      this.refresh();
      if (!$('#banner').classList.contains('hidden') && this.ended) this.showBanner(this.game.status());
    }

    /* ------------------------------ Кнопки ------------------------------ */
    bindUI() {
      $$('.navbar [data-nav]').forEach(b => b.addEventListener('click', () => {
        const a = b.dataset.nav;
        if (a !== 'play') this.stopAutoplay();
        if (a === 'start') this.goto(0, false);
        if (a === 'prev') this.goto(this.ply - 1, false);
        if (a === 'next') this.goto(this.ply + 1, true);
        if (a === 'end') this.goto(this.game.ply, false);
        if (a === 'play') this.toggleAutoplay();
      }));
      document.addEventListener('keydown', e => {
        if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || !$('#modal').classList.contains('hidden')) return;
        if (e.key === 'ArrowLeft') { this.stopAutoplay(); this.goto(this.ply - 1, false); }
        else if (e.key === 'ArrowRight') { this.stopAutoplay(); this.goto(this.ply + 1, true); }
        else if (e.key === 'Home') this.goto(0, false);
        else if (e.key === 'End') this.goto(this.game.ply, false);
        else if (e.key === 'f' || e.key === 'а') this.flip();
        else if (e.key === ' ' && this.view.isAnimating()) { e.preventDefault(); this.view.fastForward(); }
        else if (e.key === 'Escape' && (this.premoves.length || this.view.selected >= 0)) { this.clearPremoves(); this.view.clearSelection(); }
        else return;
        e.preventDefault();
      });
      $('#btnFlip').addEventListener('click', () => this.flip());
      $('#btnSound').addEventListener('click', () => {
        this.S.set('sound', !this.S.get('sound'));
        this.applySettings();
        if (LC.Panels) LC.Panels.settings.render();
      });
      $('#btnUndo').addEventListener('click', () => this.undo());
      $('#btnResign').addEventListener('click', async () => {
        if (await LC.UI.confirmBox(t('resign.title'), t('resign.text'), t('resign.ok'))) this.resign();
      });
      $('#btnDraw').addEventListener('click', () => this.offerDraw());
      $('#btnHint').addEventListener('click', () => this.hint());
      $('#btnSave').addEventListener('click', () => this.saveToDB(false));
      $('#btnCopyPgn').addEventListener('click', () => this.showPGN());
      $('#btnPlayFrom').addEventListener('click', () => this.askPlayFrom());
      document.addEventListener('pointerdown', () => LC.Sound.unlock(), { once: true });
      // свёрнутая вкладка — часы стоят; вернулись — идут (если не идёт анимация: тогда их пустит конец хода)
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) { this.pauseClock(); this.keepGame(); return; }
        document.title = t('app.title');
        this.runClock();
      });
    }

    flip() {
      this.view.flipped = !this.view.flipped;
      this.view.requestRender();
      this.renderBars();
      this.keepGame();
    }

    async showPGN() {
      const pgn = LC.PGN.write(this.game);
      const fen = this.game.fenAt(this.ply);
      const body = el('div', null,
        el('label', { class: 'lbl' }, t('pgn.game')),
        el('textarea', { class: 'code', rows: 10, readonly: true }, pgn),
        el('label', { class: 'lbl' }, t('pgn.fen')),
        el('input', { class: 'code', value: fen, readonly: true }));
      const r = await modal({ title: t('pgn.title'), body, actions: [{ label: t('pgn.copy'), value: 'pgn' }, { label: t('pgn.download'), value: 'file' }, { label: t('ui.close'), value: null, primary: true }] });
      if (r === 'pgn') { try { await navigator.clipboard.writeText(pgn); toast(t('pgn.copied'), 'ok'); } catch (e) { toast(t('pgn.copyFail'), 'err'); } }
      if (r === 'file') LC.UI.download(t('file.game'), pgn, 'application/x-chess-pgn');
    }

    async askPlayFrom() {
      const turn = this.game.positionAt(this.ply).turnColor();
      const r = await modal({
        title: t('playFrom.title'),
        body: el('p', null, t('playFrom.text')),
        actions: [
          { label: t('mode.ai'), value: 'ai', primary: true },
          { label: t('mode.human'), value: 'human' },
          { label: t('ui.cancel'), value: null }
        ]
      });
      if (!r) return;
      if (this.mode === 'view') this.game = LC.PGN.toGame(LC.PGN.parse(LC.PGN.write(this.game))[0]);
      this.playFromHere(r, turn);
    }
  }

  LC.App = App;
})(typeof window !== 'undefined' ? window : globalThis);
