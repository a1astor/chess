/* ==========================================================================
 *  Боковые панели: новая партия, база партий, дебюты, наборы фигур, настройки.
 * ========================================================================== */
(function (root) {
  'use strict';
  const LC = root.LC;
  const { $, $$, el, toast, modal, confirmBox, pieceIcon, download, readFile, sleep, esc, recordFromGame } = LC.UI;

  const t = LC.t, I18N = LC.I18N;
  const typeName = type => t('piece.' + type);
  const sideName = c => t(c === 'w' ? 'side.w' : 'side.b');
  /** Название и описание набора на языке интерфейса (свои наборы — как в файле). */
  const setName = s => I18N.tx('set.' + s.id + '.name', s.name);
  const setDesc = s => (s.describe ? s.describe() : I18N.tx('set.' + s.id + '.desc', s.description));

  function switchTab(name) {
    $$('.tabs [data-tab]').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
    $$('.tab-panel').forEach(p => p.classList.toggle('active', p.id === 'tab-' + name));
  }

  /* =========================== Новая партия =========================== */
  const NewGame = {
    init(app) {
      this.app = app;
      const lvl = $('#ngLevel');
      this.renderLevels();
      lvl.value = LC.Settings.get('aiLevel');
      // контроль времени: пресет или «своё» (минуты + добавка)
      const time = $('#ngTime'), tMin = $('#ngTimeMin'), tInc = $('#ngTimeInc'), mode = $('#ngMode');
      // цвет — против компьютера и по ссылке; уровень — только против компьютера; по ссылке — без часов
      const sync = () => {
        const m = mode.value;
        $('#ngAiRow').classList.toggle('hidden', m === 'human');
        $('#ngLevelLbl').classList.toggle('hidden', m !== 'ai');
        $('#ngTimeRow').classList.toggle('hidden', m === 'online');
        $('#ngCustomRow').classList.toggle('hidden', m === 'online' || time.value !== 'custom');
      };
      mode.addEventListener('change', sync);
      this.renderTimes();
      const tcId = LC.Settings.get('timeControl');
      time.value = LC.TimeControls.includes(tcId) ? tcId : 'none';
      const cust = Object.assign({ min: 10, inc: 5 }, LC.Settings.get('tcCustom'));
      tMin.value = cust.min;
      tInc.value = cust.inc;
      time.addEventListener('change', sync);
      sync();
      $('#btnNewGame').addEventListener('click', async () => {
        if (!(await LC.Online.confirmLeave())) return;   // идёт партия по сети — сначала спросить
        if (mode.value === 'online') {
          if (LC.Online.host(app, $('#ngColor').value)) switchTab('game');
          return;
        }
        const level = +lvl.value;
        LC.Settings.set('aiLevel', level);
        const id = time.value;
        LC.Settings.set('timeControl', id);
        let tc = LC.TimeControl.parse(id);   // 'none' — без часов (null)
        if (id === 'custom') {
          // пустые минуты — прежнее значение, пустая добавка — 0; границы проверяет make()
          tc = LC.TimeControl.make(Math.round(+tMin.value) || cust.min, Math.round(+tInc.value) || 0);
          cust.min = tc.base / 60; cust.inc = tc.inc;
          tMin.value = cust.min; tInc.value = cust.inc;
          LC.Settings.set('tcCustom', { min: cust.min, inc: cust.inc });
        }
        app.newGame({ vs: $('#ngMode').value, color: $('#ngColor').value, level, tc });
        switchTab('game');
      });
      $('#btnAddLine').addEventListener('click', () => Openings.addFromGame());
    },
    renderLevels() {
      const lvl = $('#ngLevel'), v = lvl.value;
      lvl.innerHTML = '';
      LC.AI.LEVELS.forEach((l, i) => lvl.appendChild(el('option', { value: i }, `${i + 1}. ${t('level.' + i)}`)));
      if (v !== '') lvl.value = v;
    },
    /** Список контролей времени: «5 + 3 · Блиц», «Без часов», «Своё…». */
    renderTimes() {
      const sel = $('#ngTime'), v = sel.value;
      sel.innerHTML = '';
      LC.TimeControls.forEach(id => {
        const tc = LC.TimeControl.parse(id);   // у 'none' и 'custom' — null
        sel.appendChild(el('option', { value: id }, tc ? `${LC.TimeControl.label(tc)} · ${t('tc.' + LC.TimeControl.category(tc))}` : t('tc.' + id)));
      });
      if (v !== '') sel.value = v;
    }
  };

  /* ============================ База партий ============================ */
  const DB = {
    all: [],
    limit: 100,
    init(app) {
      this.app = app;
      $('#dbSearch').addEventListener('input', () => { this.limit = 100; this.render(); });
      $('#dbResult').addEventListener('change', () => { this.limit = 100; this.render(); });
      $('#dbImport').addEventListener('change', async e => { const files = Array.from(e.target.files); e.target.value = ''; for (const f of files) await this.importText(await readFile(f), f.name); });
      $('#dbPaste').addEventListener('click', () => this.paste());
      $('#dbExport').addEventListener('click', () => this.exportList());
      $('#dbClear').addEventListener('click', () => this.clear());
      this.load();
    },

    async load() {
      try {
        this.all = await LC.GameStore.all();
        if (!this.all.length && !LC.KV.get('seeded', false)) {
          LC.KV.set('seeded', true);
          await this.importText(LC.samplePgn ? LC.samplePgn(I18N.lang) : LC.SAMPLE_PGN, t('db.samples'), true);
          return;
        }
      } catch (e) { console.error(e); toast(t('db.unavailable', { msg: e.message }), 'err'); }
      this.render();
    },

    filtered() {
      const q = $('#dbSearch').value.trim().toLowerCase();
      const res = $('#dbResult').value;
      return this.all.filter(g => (!res || g.result === res) &&
        (!q || [g.white, g.black, g.event, g.site, g.opening, g.eco, g.date].join(' ').toLowerCase().includes(q)))
        .sort((a, b) => b.added - a.added || b.id - a.id);
    },

    render() {
      const list = this.filtered();
      $('#dbCount').textContent = t('db.count', { n: this.all.length }) + (list.length !== this.all.length ? t('db.found', { n: list.length }) : '');
      const box = $('#dbList');
      box.innerHTML = '';
      if (!list.length) { box.appendChild(el('div', { class: 'empty' }, t(this.all.length ? 'db.none' : 'db.empty'))); return; }
      list.slice(0, this.limit).forEach(g => {
        const resCls = g.result === '1-0' ? 'w' : g.result === '0-1' ? 'b' : g.result === '1/2-1/2' ? 'd' : '';
        const row = el('div', { class: 'db-row', onclick: () => this.open(g.id) },
          el('div', { class: 'db-main' },
            el('div', { class: 'db-players' }, g.white, el('span', { class: 'vs' }, ' — '), g.black),
            el('div', { class: 'db-meta' }, [g.event, (g.date || '').replace(/\.\?\?/g, ''), g.opening, g.plies ? t('db.moves', { n: Math.ceil(g.plies / 2) }) : ''].filter(x => x && x !== '?').join(' · '))),
          el('span', { class: 'res ' + resCls }, g.result),
          el('button', { class: 'icon-btn small', title: t('ui.delete'), onclick: e => { e.stopPropagation(); this.remove(g); } }, '🗑'));
        if (g.source === 'played') row.classList.add('mine');
        box.appendChild(row);
      });
      if (list.length > this.limit) box.appendChild(el('button', { class: 'btn wide', onclick: () => { this.limit += 200; this.render(); } }, t('db.more', { n: list.length - this.limit })));
    },

    async open(id) {
      const rec = this.all.find(g => g.id === id);
      if (!rec) return;
      const raw = LC.PGN.parse(rec.pgn)[0];
      if (!raw) { toast(t('db.readFail'), 'err'); return; }
      const g = LC.PGN.toGame(raw);
      if (g.error) toast(g.error, 'warn', 4000);
      this.app.loadGame(g, { id, review: rec.review });
      switchTab('game');
    },

    async remove(g) {
      if (!await confirmBox(t('db.delTitle'), `${g.white} — ${g.black} (${g.result})`, t('ui.delete'))) return;
      await LC.GameStore.remove(g.id);
      if (this.app.dbId === g.id) { this.app.dbId = null; this.app.saved = false; this.app.refresh(); }
      this.load();
    },

    async importText(text, name, silent) {
      const raws = LC.PGN.parse(text);
      if (!raws.length) { toast(t('db.noGames'), 'warn'); return; }
      const recs = [];
      let bad = 0;
      const prog = !silent && raws.length > 50 ? el('div', { class: 'toast show' }) : null;
      if (prog) $('#toasts').appendChild(prog);
      for (let i = 0; i < raws.length; i++) {
        const g = LC.PGN.toGame(raws[i]);
        if (g.error && g.ply === 0) { bad++; continue; }
        recs.push(recordFromGame(g, silent ? 'sample' : 'import'));
        if (prog && i % 40 === 0) { prog.textContent = t('db.progress', { i, n: raws.length }); await sleep(0); }
      }
      if (prog) prog.remove();
      try {
        for (let i = 0; i < recs.length; i += 500) await LC.GameStore.addMany(recs.slice(i, i + 500));
      } catch (e) { toast(t('db.writeErr', { msg: e.message }), 'err'); }
      if (!silent) toast(t('db.imported', { n: recs.length }) + (bad ? t('db.skipped', { n: bad }) : '') + (name ? ` (${name})` : ''), 'ok', 4000);
      this.all = await LC.GameStore.all();
      this.render();
    },

    async paste() {
      const ta = el('textarea', { class: 'code', rows: 12, placeholder: '[Event "..."]\n\n1. e4 e5 2. Nf3 ...' });
      const r = await modal({ title: t('db.paste'), body: ta, actions: [{ label: t('ui.cancel'), value: null }, { label: t('db.addToDb'), value: 'add', primary: true }, { label: t('db.openNoSave'), value: 'open' }] });
      if (!r || !ta.value.trim()) return;
      if (r === 'add') return this.importText(ta.value, '');
      const raw = LC.PGN.parse(ta.value)[0];
      if (!raw) return toast(t('db.notRecognized'), 'err');
      const g = LC.PGN.toGame(raw);
      if (g.error) toast(g.error, 'warn', 4000);
      this.app.loadGame(g, {});
      switchTab('game');
    },

    exportList() {
      const list = this.filtered();
      if (!list.length) return toast(t('db.nothingExport'), 'warn');
      download(t('file.db'), list.map(g => g.pgn.trim()).join('\n\n') + '\n', 'application/x-chess-pgn');
    },

    async clear() {
      if (!await confirmBox(t('db.clearTitle'), t('db.clearText', { n: this.all.length }), t('db.clearOk'))) return;
      await LC.GameStore.clear();
      this.load();
    }
  };

  /* ============================== Дебюты ============================== */
  const Openings = {
    open: new Set(),
    init(app) {
      this.app = app;
      $('#opSearch').addEventListener('input', () => this.render());
      $('#opSide').addEventListener('change', () => this.render());
      $('#btnImportRep').addEventListener('click', () => this.importRepertoire());
      app.onRefresh(() => this.renderTrain());
      this.render();
    },

    render() {
      const q = $('#opSearch').value.trim().toLowerCase();
      const side = $('#opSide').value;
      const box = $('#opList');
      box.innerHTML = '';
      const fams = LC.Book.families.filter(f =>
        (!side || (side === 'u' ? f.user : (f.side === side && !f.user))) &&
        (!q || (f.name + ' ' + f.eco + ' ' + f.lines.map(l => l.name).join(' ')).toLowerCase().includes(q)));
      if (!fams.length) box.appendChild(el('div', { class: 'empty' }, t(side === 'u' ? 'op.emptyMine' : 'db.none')));
      fams.forEach(f => box.appendChild(this.card(f)));
    },

    card(f) {
      const pr = LC.Trainer.progress(f);
      const isOpen = this.open.has(f.id);
      const head = el('div', { class: 'op-head', onclick: () => { isOpen ? this.open.delete(f.id) : this.open.add(f.id); this.render(); } },
        el('div', { class: 'op-title' }, f.name, el('span', { class: 'side-badge ' + f.side }, sideName(f.side))),
        el('div', { class: 'op-sub' }, t('op.sub', { eco: f.user && (!f.eco || f.eco === 'свой') ? t('rep.own') : (f.eco || ''), n: pr.total, m: pr.mastered })),
        el('div', { class: 'progress' }, el('div', { style: { width: (pr.total ? pr.mastered / pr.total * 100 : 0) + '%' } })));
      const card = el('div', { class: 'card op-card' + (isOpen ? ' open' : '') }, head);
      if (!isOpen) return card;
      if (f.idea) card.appendChild(el('p', { class: 'op-idea' }, f.idea));
      const lines = el('div', { class: 'op-lines' });
      f.lines.forEach(l => {
        const st = pr.stats[l.key] || { box: 0 };
        const dots = el('span', { class: 'boxdots', title: t('op.level', { n: st.box }) });
        for (let i = 0; i < 5; i++) dots.appendChild(el('i', { class: i < st.box ? 'on' : '' }));
        lines.appendChild(el('div', { class: 'op-line' },
          el('div', { class: 'op-line-head' }, el('b', null, l.name), dots),
          el('div', { class: 'op-moves' }, LC.PGN.movetext(l.sans)),
          l.error ? el('div', { class: 'err' }, t('op.lineErr', { err: l.error })) : null,
          el('div', { class: 'btn-row' },
            el('button', { class: 'btn small', onclick: () => { this.app.studyLine(f.id, l.idx); switchTab('game'); } }, t('op.study')),
            el('button', { class: 'btn small', onclick: () => this.app.startTraining(f.id, f.side, l.idx) }, t('op.train')),
            f.user ? el('button', { class: 'btn small danger', onclick: () => this.removeUserLine(f, l) }, t('ui.delete')) : null)));
      });
      card.appendChild(lines);
      const other = f.side === 'w' ? 'b' : 'w';
      card.appendChild(el('div', { class: 'btn-row' },
        el('button', { class: 'btn primary', onclick: () => this.app.startTraining(f.id, f.side) }, t('op.allLines', { side: sideName(f.side) })),
        el('button', { class: 'btn', onclick: () => this.app.startTraining(f.id, other) }, t(other === 'w' ? 'side.forW' : 'side.forB'))));
      return card;
    },

    renderTrain() {
      const app = this.app, box = $('#trainPanel');
      if (app.mode !== 'train' || !app.trainer) { box.classList.add('hidden'); return; }
      box.classList.remove('hidden');
      const tr = app.trainer;
      box.innerHTML = '';
      box.appendChild(el('div', { class: 'train-head' }, '🎯 ' + tr.family.name, el('span', { class: 'side-badge ' + tr.color }, t(tr.color === 'w' ? 'train.youW' : 'train.youB'))));
      box.appendChild(el('div', { class: 'train-msg' + (tr.done ? ' done' : '') }, app.trainText()));
      box.appendChild(el('div', { class: 'op-moves' }, LC.PGN.movetext(app.game.sans()) || '—'));
      const done = tr.done && app.trainResult && app.trainResult.line;
      const doneLine = done && (tr.lines.find(l => l.idx === done.idx) || done);
      if (doneLine && doneLine.note) box.appendChild(el('p', { class: 'op-idea' }, doneLine.note));
      box.appendChild(el('div', { class: 'muted small' }, t('train.stats', { n: tr.lines.length, m: tr.mistakes, h: tr.hints })));
      const row = el('div', { class: 'btn-row' });
      if (!tr.done) row.appendChild(el('button', { class: 'btn', onclick: () => app.trainHint() }, t('btn.hint')));
      row.appendChild(el('button', { class: 'btn' + (tr.done ? ' primary' : ''), onclick: () => app.restartTraining() }, t(tr.done ? 'train.next' : 'train.again')));
      row.appendChild(el('button', { class: 'btn', onclick: () => { if (!app.resumeGame()) app.newGame({ vs: 'human' }); this.render(); } }, t('train.finish')));
      box.appendChild(row);
      if (tr.done) this.render();
    },

    async addFromGame() {
      const app = this.app;
      const g = app.game;
      const n = app.ply;
      if (!n) return toast(t('rep.needMoves'), 'warn');
      if (g.startFen !== LC.START_FEN) return toast(t('rep.needStart'), 'warn');
      const sans = g.sans().slice(0, n);
      const fams = LC.Book.userFamilies();
      const famSel = el('select', null, el('option', { value: '' }, t('rep.newSection')), fams.map(f => el('option', { value: f.id }, f.name)));
      const famName = el('input', { placeholder: t('rep.examplePh'), value: '' });
      const name = el('input', { placeholder: t('rep.lineName'), value: (LC.Book.nameAt(g, n) || { name: t('rep.myLine') }).name.split(': ').pop() });
      const side = el('select', null, el('option', { value: 'w' }, t('rep.iPlayW')), el('option', { value: 'b' }, t('rep.iPlayB')));
      side.value = app.view.flipped ? 'b' : 'w';
      const famRow = el('label', { class: 'lbl' }, t('rep.newName'), famName);
      famSel.addEventListener('change', () => famRow.classList.toggle('hidden', !!famSel.value));
      const body = el('div', null,
        el('div', { class: 'op-moves' }, LC.PGN.movetext(sans)),
        el('label', { class: 'lbl' }, t('rep.lineName'), name),
        el('label', { class: 'lbl' }, t('rep.section'), famSel), famRow,
        el('label', { class: 'lbl' }, t('rep.side'), side));
      const ok = await modal({ title: t('rep.addTitle'), body, actions: [{ label: t('ui.cancel'), value: false }, { label: t('rep.add'), value: true, primary: true }] });
      if (!ok) return;
      let fam = fams.find(f => f.id === famSel.value);
      if (!fam) {
        fam = { id: 'u' + Date.now(), name: famName.value.trim() || t('op.mine'), eco: '', side: side.value, idea: t('rep.ownIdea'), lines: [] };
        fams.push(fam);
      }
      fam.lines.push({ name: name.value.trim() || t('rep.lineN', { n: fam.lines.length + 1 }), moves: sans.join(' ') });
      LC.Book.saveUserFamilies(fams);
      toast(t('rep.added'), 'ok');
      $('#opSide').value = 'u';
      this.open.add(fam.id);
      this.render();
      switchTab('openings');
    },

    removeUserLine(f, l) {
      const fams = LC.Book.userFamilies();
      const fam = fams.find(x => x.id === f.id);
      if (!fam) return;
      fam.lines.splice(l.idx, 1);
      LC.Book.saveUserFamilies(fams.filter(x => x.lines.length));
      this.render();
    },

    async importRepertoire() {
      const ta = el('textarea', { class: 'code', rows: 10, placeholder: t('rep.importPh') });
      const file = el('input', { type: 'file', accept: '.pgn,.txt' });
      file.addEventListener('change', async () => { if (file.files[0]) ta.value = await readFile(file.files[0]); });
      const famName = el('input', { value: t('rep.imported') });
      const side = el('select', null, el('option', { value: 'w' }, t('side.forW')), el('option', { value: 'b' }, t('side.forB')));
      const body = el('div', null, el('label', { class: 'lbl' }, t('rep.file'), file), ta,
        el('label', { class: 'lbl' }, t('rep.sectionName'), famName), el('label', { class: 'lbl' }, t('rep.side'), side));
      const ok = await modal({ title: t('op.importRep'), body, actions: [{ label: t('ui.cancel'), value: false }, { label: t('rep.importOk'), value: true, primary: true }] });
      if (!ok || !ta.value.trim()) return;
      const raws = LC.PGN.parse(ta.value);
      const fam = { id: 'u' + Date.now(), name: famName.value.trim() || t('rep.repertoire'), eco: '', side: side.value, idea: t('rep.importedIdea'), lines: [] };
      raws.forEach((r, i) => {
        const g = LC.PGN.toGame(r);
        if (g.startFen !== LC.START_FEN || !g.ply) return;
        const h = r.headers;
        const nm = h.Opening || h.Variation || (h.White && h.Black && h.White !== '?' ? h.White + ' — ' + h.Black : t('rep.lineN', { n: i + 1 }));
        fam.lines.push({ name: nm + (fam.lines.some(l => l.name === nm) ? ' (' + (i + 1) + ')' : ''), moves: g.sans().slice(0, 30).join(' ') });
      });
      if (!fam.lines.length) return toast(t('rep.noLines'), 'warn');
      const fams = LC.Book.userFamilies();
      fams.push(fam);
      LC.Book.saveUserFamilies(fams);
      toast(t('rep.addedN', { n: fam.lines.length }), 'ok');
      $('#opSide').value = 'u';
      this.open.add(fam.id);
      this.render();
    }
  };

  /* ============================ Наборы фигур ============================ */
  const Sets = {
    init(app) {
      this.app = app;
      const vs = $('#demoVictim');
      this.renderVictims();
      vs.value = 'n';
      $('#demoAll').addEventListener('click', async () => {
        for (const t of ['p', 'n', 'b', 'r', 'q', 'k']) { await app.demoCapture(t, vs.value, $('#demoColor').value); await sleep(150); }
      });
      // гибель короля: мат ставят фигуры выбранного цвета
      $('#demoMate').addEventListener('click', () => app.demoMate($('#demoColor').value));
      $('#setFile').addEventListener('change', async e => {
        const f = e.target.files[0]; e.target.value = '';
        if (f) this.loadUserSet(f.name, await readFile(f), true);
      });
      LC.Sets.onChange(() => this.render());
      this.render();
    },

    renderVictims() {
      const vs = $('#demoVictim'), v = vs.value;
      vs.innerHTML = '';
      LC.Sets.TYPES.forEach(type => vs.appendChild(el('option', { value: type }, typeName(type))));
      if (v) vs.value = v;
    },

    preview(set) {
      const c = document.createElement('canvas');
      const dpr = root.devicePixelRatio || 1;
      const W = 216, H = 72;
      c.width = W * dpr; c.height = H * dpr;
      c.style.width = W + 'px'; c.style.height = H + 'px';
      const g = c.getContext('2d');
      g.scale(dpr, dpr);
      const th = Object.assign({}, LC.THEMES[LC.Settings.get('theme')] || LC.THEMES.wood, LC.Settings.get('useSetTheme') ? LC.Sets.boardTheme(set) || {} : {});
      const st = LC.Settings.get('useSetTheme') ? LC.Sets.boardTheme(set) : null;
      const kind = st ? (st.texture || 'plain') : th.texture;
      for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) {
        const light = (i + j) % 2 === 0;
        if (LC.BoardTex) LC.BoardTex.paintSquare(g, i * 36, j * 36, 36, light ? th.light : th.dark, kind, light, 101 + i * 2 + j);
        else { g.fillStyle = light ? th.light : th.dark; g.fillRect(i * 36, j * 36, 36, 36); }
        const t = ['k', 'q', 'r', 'b', 'n', 'p'][i];
        g.drawImage(LC.Sets.image(set, j ? 'w' : 'b', t, 36 * dpr), i * 36, j * 36, 36, 36);
      }
      return c;
    },

    render() {
      const box = $('#setList');
      box.innerHTML = '';
      const cur = LC.Sets.current();
      LC.Sets.list().forEach(s => {
        const anims = [];
        // значки «своя / унаследована» — только у наборов с анимациями взятия по фигурам (у «Классики» их нет)
        const animated = LC.Sets.chain(s).some(x => LC.Sets.TYPES.some(type => x.captures && x.captures[type]));
        if (animated) LC.Sets.TYPES.forEach(type => {
          const own = s.captures && s.captures[type];
          anims.push(el('span', { class: 'anim-chip' + (own ? ' own' : ''), title: t(own ? 'sets.own' : 'sets.inherited') }, typeName(type)));
        });
        box.appendChild(el('div', { class: 'card set-card' + (s.id === cur.id ? ' active' : ''), onclick: () => { LC.Settings.set('pieceSet', s.id); this.app.applySettings(); } },
          this.preview(s),
          el('div', { class: 'set-name' }, setName(s), s.extends ? el('span', { class: 'muted small' }, ' ← ' + setName(LC.Sets.get(s.extends) || { id: s.extends, name: s.extends })) : null),
          setDesc(s) ? el('div', { class: 'muted small' }, setDesc(s)) : null,
          anims.length ? el('div', { class: 'anim-chips' }, anims) : null,
          s.user ? el('button', { class: 'btn small danger', onclick: e => { e.stopPropagation(); this.removeUserSet(s); } }, t('sets.remove')) : null));
      });
      const btns = $('#demoBtns');
      btns.innerHTML = '';
      LC.Sets.TYPES.forEach(type => btns.appendChild(el('button', {
        class: 'demo-btn', title: t('sets.captures', { piece: typeName(type) }), onclick: () => this.app.demoCapture(type, $('#demoVictim').value, $('#demoColor').value)
      }, pieceIcon(type, $('#demoColor').value || 'w', 34), el('span', null, typeName(type)))));
      $('#demoColor').onchange = () => this.render();
    },

    loadUserSet(name, code, persist) {
      try {
        const ids = LC.Sets.loadFromCode(code, name);
        ids.forEach(id => { const s = LC.Sets.get(id); if (s) s.user = name; });
        if (persist) {
          const list = LC.KV.get('userSets', []).filter(x => x.name !== name);
          list.push({ name, code });
          if (!LC.KV.set('userSets', list)) toast(t('sets.notSaved'), 'warn');
          toast(ids.length ? t('sets.loaded', { names: ids.map(id => setName(LC.Sets.get(id))).join(', ') }) : t('sets.noneRegistered'), ids.length ? 'ok' : 'warn', 4000);
          if (ids[0]) { LC.Settings.set('pieceSet', ids[0]); this.app.applySettings(); }
        }
        this.render();
      } catch (e) {
        console.error(e);
        toast(t('sets.error', { name, msg: e.message }), 'err', 6000);
      }
    },

    removeUserSet(s) {
      LC.KV.set('userSets', LC.KV.get('userSets', []).filter(x => x.name !== s.user));
      LC.Sets.unregister(s.id);
      LC.Settings.set('pieceSet', LC.Sets.current().id);
      this.app.applySettings();
    }
  };

  /* ========================= Скорость анимаций ========================= */
  /** Варианты везде в одном порядке: нормально, быстро, мгновенно. */
  const PACES = ['normal', 'fast', 'instant'];
  const PACE_ICON = { normal: '1×', fast: '2×', instant: '⚡' };
  const Pace = {
    /** Кнопка у доски (#btnPace) перебирает варианты по кругу. */
    init(app) {
      this.app = app;
      const btn = $('#btnPace');
      // у кнопки нет data-nav, поэтому обработчик навигации в controller.js её не трогает
      if (btn) btn.addEventListener('click', () => app.setPace(PACES[(PACES.indexOf(this.current()) + 1) % PACES.length]));
      app.onRefresh(() => this.sync());
      this.sync();
    },
    /** Текущий вариант из настроек (незнакомое значение считаем обычным). */
    current() {
      const p = LC.Settings.get('animPace');
      return PACES.includes(p) ? p : 'normal';
    },
    /** Подсветить выбранный вариант в настройках и подписать кнопку у доски. */
    sync() {
      const cur = this.current();
      $$('#settingsBox [data-pace]').forEach(b => {
        const on = b.dataset.pace === cur;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      const btn = $('#btnPace');
      if (!btn) return;
      const label = t('nav.pace', { pace: t('pace.' + cur).toLowerCase() });
      btn.textContent = PACE_ICON[cur];
      btn.title = label;
      btn.setAttribute('aria-label', label);
      btn.classList.toggle('alt', cur !== 'normal');
    }
  };

  /* ============================= Настройки ============================= */
  const Settings = {
    init(app) { this.app = app; this.render(); },
    render() {
      const S = LC.Settings, app = this.app;
      const box = $('#settingsBox');
      box.innerHTML = '';
      const set = (k, v) => { S.set(k, v); app.applySettings(); if (k === 'theme' || k === 'useSetTheme') Sets.render(); };
      const check = (k, label) => el('label', { class: 'check' }, el('input', { type: 'checkbox', checked: S.get(k), onchange: e => set(k, e.target.checked) }), label);
      const theme = el('select', { onchange: e => set('theme', e.target.value) }, Object.entries(LC.THEMES).map(([id, th]) => el('option', { value: id }, I18N.tx('theme.' + id, th.name))));
      theme.value = S.get('theme');
      // отрисовка: WebGL (свет и эффекты) или Canvas 2D; если WebGL не заработал — пояснение под списком
      const render = el('select', { onchange: e => { set('renderer', e.target.value); Settings.render(); } },
        ['webgl', 'canvas'].map(id => el('option', { value: id }, t('st.render.' + id))));
      render.value = S.get('renderer');
      const glNote = S.get('renderer') === 'webgl' && app.view.renderer !== 'webgl' ? el('p', { class: 'muted small' }, t('st.render.fail')) : null;
      // освещение — только на видеокарте
      let light = null;
      if (app.view.renderer === 'webgl') {
        const sel = el('select', { onchange: e => set('light', e.target.value) },
          ['auto', 'day', 'dusk', 'night'].map(id => el('option', { value: id }, t('st.light.' + id))));
        sel.value = S.get('light') || 'auto';
        light = el('label', { class: 'lbl' }, t('st.light'), sel);
      }
      // шкала перевеса у доски
      const evalSel = el('select', { onchange: e => set('evalBar', e.target.value) },
        ['engine', 'material', 'off'].map(id => el('option', { value: id }, t('st.eval.' + id))));
      evalSel.value = S.get('evalBar') || 'engine';
      // скорость анимаций: три кнопки, выбранная подсвечена (состояние ставит Pace.sync)
      const pace = el('div', { class: 'seg', role: 'group', 'aria-label': t('st.pace') },
        PACES.map(p => el('button', { type: 'button', class: 'seg-btn', 'data-pace': p, onclick: () => app.setPace(p) }, t('pace.' + p))));
      const vol = el('input', { type: 'range', min: 0, max: 1, step: 0.05, value: S.get('volume') });
      vol.addEventListener('input', () => { S.set('volume', +vol.value); LC.Sound.setVolume(+vol.value); });
      vol.addEventListener('change', () => LC.Sound.play('capture'));
      const nm = S.get('playerName');
      const name = el('input', { value: nm === 'Игрок' ? '' : (nm || ''), placeholder: t('player'), onchange: e => S.set('playerName', e.target.value.trim()) });
      const lang = el('select', { onchange: e => I18N.set(e.target.value) }, Object.entries(I18N.LANGS).map(([id, n]) => el('option', { value: id }, n)));
      lang.value = I18N.lang;

      box.append(
        el('div', { class: 'card' }, el('h4', null, t('st.lang')),
          el('label', { class: 'lbl' }, lang)),
        el('div', { class: 'card' }, el('h4', null, t('st.board')),
          el('label', { class: 'lbl' }, t('st.theme'), theme),
          el('label', { class: 'lbl' }, t('st.render'), render),
          glNote,
          light,
          el('label', { class: 'lbl' }, t('st.eval'), evalSel),
          check('board3d', t('st.board3d')),
          check('useSetTheme', t('st.useSetTheme')),
          check('weather', t('st.weather')),
          check('coords', t('st.coords')),
          check('showTargets', t('st.targets')),
          check('enemyMoves', t('st.enemyMoves')),
          check('premoves', t('st.premoves')),
          check('autoQueen', t('st.autoQueen')),
          el('p', { class: 'muted small' }, t('st.movesHelp'))),
        el('div', { class: 'card' }, el('h4', null, t('st.anims')),
          check('animCaptures', t('st.animCaptures')),
          check('animCinema', t('st.animCinema')),
          check('animMoves', t('st.animMoves')),
          check('animReplay', t('st.animReplay')),
          // div, а не label: label передал бы щелчок по подписи первой кнопке
          el('div', { class: 'lbl' }, t('st.pace'), pace),
          el('p', { class: 'muted small' }, t('st.speedHelp'))),
        el('div', { class: 'card' }, el('h4', null, t('st.sound')),
          check('sound', t('st.sfx')),
          el('label', { class: 'lbl' }, t('st.volume'), vol)),
        el('div', { class: 'card' }, el('h4', null, t('st.player')),
          el('label', { class: 'lbl' }, t('st.name'), name)),
        el('div', { class: 'card' }, el('h4', null, t('st.data')),
          el('div', { class: 'btn-row' },
            el('button', { class: 'btn', onclick: () => this.exportAll() }, t('st.backup')),
            el('label', { class: 'btn' }, t('st.restore'), el('input', { type: 'file', accept: '.json', hidden: true, onchange: e => this.importAll(e) })),
            el('button', { class: 'btn danger', onclick: () => this.resetTraining() }, t('st.resetTraining'))),
          el('p', { class: 'muted small' }, t('st.dataHelp')))
      );
      Pace.sync();
    },

    async exportAll() {
      const data = { version: 1, games: await LC.GameStore.all(), kv: {} };
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k.startsWith('livingchess.')) data.kv[k] = localStorage.getItem(k);
      }
      download(t('file.backup'), JSON.stringify(data), 'application/json');
    },

    async importAll(e) {
      const f = e.target.files[0]; e.target.value = '';
      if (!f) return;
      try {
        const data = JSON.parse(await readFile(f));
        if (!await confirmBox(t('restore.title'), t('restore.text'), t('st.restore'))) return;
        Object.entries(data.kv || {}).forEach(([k, v]) => localStorage.setItem(k, v));
        await LC.GameStore.clear();
        await LC.GameStore.addMany(data.games || []);
        toast(t('restore.done'), 'ok');
        setTimeout(() => location.reload(), 800);
      } catch (err) { toast(t('ui.error', { msg: err.message }), 'err'); }
    },

    async resetTraining() {
      if (!await confirmBox(t('reset.title'), t('reset.text'), t('reset.ok'))) return;
      LC.Book.families.forEach(f => LC.KV.remove('train.' + f.id));
      Openings.render();
      toast(t('reset.done'), 'ok');
    }
  };

  function initTabs() {
    $$('.tabs [data-tab]').forEach(b => b.addEventListener('click', () => switchTab(b.dataset.tab)));
  }

  /** Переключатель языка в шапке и перерисовка всего, что собрано из кода. */
  function initLang(app) {
    const sel = $('#langSel');
    if (sel) {
      Object.keys(I18N.LANGS).forEach(id => sel.appendChild(el('option', { value: id, title: I18N.LANGS[id] }, id.toUpperCase())));
      sel.value = I18N.lang;
      sel.addEventListener('change', () => I18N.set(sel.value));
    }
    I18N.onChange(lang => {
      if (sel) sel.value = lang;
      LC.Book.build();
      NewGame.renderLevels();
      NewGame.renderTimes();
      Sets.renderVictims();
      DB.render();
      Openings.render();
      Sets.render();
      Settings.render();
      Pace.sync();
      app.relabel();
    });
  }

  LC.Panels = {
    newGame: NewGame, db: DB, openings: Openings, sets: Sets, settings: Settings, pace: Pace, switchTab,
    init(app) {
      LC.I18N.apply(document);
      initTabs();
      initLang(app);
      NewGame.init(app);
      DB.init(app);
      Openings.init(app);
      Sets.init(app);
      Settings.init(app);
      Pace.init(app);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
