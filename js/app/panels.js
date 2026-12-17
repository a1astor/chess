/* ==========================================================================
 *  Боковые панели: новая партия, база партий, дебюты, наборы фигур, настройки.
 * ========================================================================== */
(function (root) {
  'use strict';
  const LC = root.LC;
  const { $, $$, el, toast, modal, confirmBox, pieceIcon, download, readFile, sleep, esc, recordFromGame } = LC.UI;

  const TYPE_NAMES = { p: 'Пешка', n: 'Конь', b: 'Слон', r: 'Ладья', q: 'Ферзь', k: 'Король' };

  function switchTab(name) {
    $$('.tabs [data-tab]').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
    $$('.tab-panel').forEach(p => p.classList.toggle('active', p.id === 'tab-' + name));
  }

  /* =========================== Новая партия =========================== */
  const NewGame = {
    init(app) {
      this.app = app;
      const lvl = $('#ngLevel');
      LC.AI.LEVELS.forEach((l, i) => lvl.appendChild(el('option', { value: i }, `${i + 1}. ${l.name}`)));
      lvl.value = LC.Settings.get('aiLevel');
      const sync = () => $('#ngAiRow').classList.toggle('hidden', $('#ngMode').value !== 'ai');
      $('#ngMode').addEventListener('change', sync);
      sync();
      $('#btnNewGame').addEventListener('click', () => {
        const level = +lvl.value;
        LC.Settings.set('aiLevel', level);
        app.newGame({ vs: $('#ngMode').value, color: $('#ngColor').value, level });
        switchTab('game');
      });
      $('#btnAddLine').addEventListener('click', () => Openings.addFromGame());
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
          await this.importText(LC.SAMPLE_PGN, 'классика', true);
          return;
        }
      } catch (e) { console.error(e); toast('База недоступна: ' + e.message, 'err'); }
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
      $('#dbCount').textContent = `Партий в базе: ${this.all.length}` + (list.length !== this.all.length ? `, найдено: ${list.length}` : '');
      const box = $('#dbList');
      box.innerHTML = '';
      if (!list.length) { box.appendChild(el('div', { class: 'empty' }, this.all.length ? 'Ничего не найдено' : 'База пуста. Сыграйте партию или импортируйте PGN.')); return; }
      list.slice(0, this.limit).forEach(g => {
        const resCls = g.result === '1-0' ? 'w' : g.result === '0-1' ? 'b' : g.result === '1/2-1/2' ? 'd' : '';
        const row = el('div', { class: 'db-row', onclick: () => this.open(g.id) },
          el('div', { class: 'db-main' },
            el('div', { class: 'db-players' }, g.white, el('span', { class: 'vs' }, ' — '), g.black),
            el('div', { class: 'db-meta' }, [g.event, (g.date || '').replace(/\.\?\?/g, ''), g.opening, g.plies ? Math.ceil(g.plies / 2) + ' ход.' : ''].filter(x => x && x !== '?').join(' · '))),
          el('span', { class: 'res ' + resCls }, g.result),
          el('button', { class: 'icon-btn small', title: 'Удалить', onclick: e => { e.stopPropagation(); this.remove(g); } }, '🗑'));
        if (g.source === 'played') row.classList.add('mine');
        box.appendChild(row);
      });
      if (list.length > this.limit) box.appendChild(el('button', { class: 'btn wide', onclick: () => { this.limit += 200; this.render(); } }, `Показать ещё (${list.length - this.limit})`));
    },

    async open(id) {
      const rec = this.all.find(g => g.id === id);
      if (!rec) return;
      const raw = LC.PGN.parse(rec.pgn)[0];
      if (!raw) { toast('Не удалось прочитать партию', 'err'); return; }
      const g = LC.PGN.toGame(raw);
      if (g.error) toast(g.error, 'warn', 4000);
      this.app.loadGame(g, { id });
      switchTab('game');
    },

    async remove(g) {
      if (!await confirmBox('Удалить партию?', `${g.white} — ${g.black} (${g.result})`, 'Удалить')) return;
      await LC.GameStore.remove(g.id);
      if (this.app.dbId === g.id) { this.app.dbId = null; this.app.saved = false; this.app.refresh(); }
      this.load();
    },

    async importText(text, name, silent) {
      const raws = LC.PGN.parse(text);
      if (!raws.length) { toast('В файле нет партий', 'warn'); return; }
      const recs = [];
      let bad = 0;
      const prog = !silent && raws.length > 50 ? el('div', { class: 'toast show' }) : null;
      if (prog) $('#toasts').appendChild(prog);
      for (let i = 0; i < raws.length; i++) {
        const g = LC.PGN.toGame(raws[i]);
        if (g.error && g.ply === 0) { bad++; continue; }
        recs.push(recordFromGame(g, silent ? 'sample' : 'import'));
        if (prog && i % 40 === 0) { prog.textContent = `Импорт: ${i} / ${raws.length}`; await sleep(0); }
      }
      if (prog) prog.remove();
      try {
        for (let i = 0; i < recs.length; i += 500) await LC.GameStore.addMany(recs.slice(i, i + 500));
      } catch (e) { toast('Ошибка записи: ' + e.message, 'err'); }
      if (!silent) toast(`Импортировано партий: ${recs.length}` + (bad ? `, пропущено с ошибками: ${bad}` : '') + (name ? ` (${name})` : ''), 'ok', 4000);
      this.all = await LC.GameStore.all();
      this.render();
    },

    async paste() {
      const ta = el('textarea', { class: 'code', rows: 12, placeholder: '[Event "..."]\n\n1. e4 e5 2. Nf3 ...' });
      const r = await modal({ title: 'Вставить PGN', body: ta, actions: [{ label: 'Отмена', value: null }, { label: 'Добавить в базу', value: 'add', primary: true }, { label: 'Открыть без сохранения', value: 'open' }] });
      if (!r || !ta.value.trim()) return;
      if (r === 'add') return this.importText(ta.value, '');
      const raw = LC.PGN.parse(ta.value)[0];
      if (!raw) return toast('Партия не распознана', 'err');
      const g = LC.PGN.toGame(raw);
      if (g.error) toast(g.error, 'warn', 4000);
      this.app.loadGame(g, {});
      switchTab('game');
    },

    exportList() {
      const list = this.filtered();
      if (!list.length) return toast('Нечего экспортировать', 'warn');
      download('baza-partiy.pgn', list.map(g => g.pgn.trim()).join('\n\n') + '\n', 'application/x-chess-pgn');
    },

    async clear() {
      if (!await confirmBox('Очистить базу?', `Будут удалены все партии (${this.all.length}). Сначала можно сделать экспорт.`, 'Удалить всё')) return;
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
      if (!fams.length) box.appendChild(el('div', { class: 'empty' }, side === 'u' ? 'Ваш репертуар пока пуст. Сыграйте ходы на доске и нажмите «В репертуар» на вкладке «Партия».' : 'Ничего не найдено'));
      fams.forEach(f => box.appendChild(this.card(f)));
    },

    card(f) {
      const pr = LC.Trainer.progress(f);
      const isOpen = this.open.has(f.id);
      const head = el('div', { class: 'op-head', onclick: () => { isOpen ? this.open.delete(f.id) : this.open.add(f.id); this.render(); } },
        el('div', { class: 'op-title' }, f.name, el('span', { class: 'side-badge ' + f.side }, f.side === 'w' ? 'белыми' : 'чёрными')),
        el('div', { class: 'op-sub' }, `${f.eco || ''} · линий: ${pr.total} · освоено: ${pr.mastered}`),
        el('div', { class: 'progress' }, el('div', { style: { width: (pr.total ? pr.mastered / pr.total * 100 : 0) + '%' } })));
      const card = el('div', { class: 'card op-card' + (isOpen ? ' open' : '') }, head);
      if (!isOpen) return card;
      if (f.idea) card.appendChild(el('p', { class: 'op-idea' }, f.idea));
      const lines = el('div', { class: 'op-lines' });
      f.lines.forEach(l => {
        const st = pr.stats[l.name] || { box: 0 };
        const dots = el('span', { class: 'boxdots', title: `Уровень освоения: ${st.box} из 5` });
        for (let i = 0; i < 5; i++) dots.appendChild(el('i', { class: i < st.box ? 'on' : '' }));
        lines.appendChild(el('div', { class: 'op-line' },
          el('div', { class: 'op-line-head' }, el('b', null, l.name), dots),
          el('div', { class: 'op-moves' }, LC.PGN.movetext(l.sans)),
          l.error ? el('div', { class: 'err' }, 'Ошибка в линии: ' + l.error) : null,
          el('div', { class: 'btn-row' },
            el('button', { class: 'btn small', onclick: () => { this.app.studyLine(f.id, l.idx); switchTab('game'); } }, '📖 Изучить'),
            el('button', { class: 'btn small', onclick: () => this.app.startTraining(f.id, f.side, l.idx) }, '🎯 Тренировать'),
            f.user ? el('button', { class: 'btn small danger', onclick: () => this.removeUserLine(f, l) }, 'Удалить') : null)));
      });
      card.appendChild(lines);
      const other = f.side === 'w' ? 'b' : 'w';
      card.appendChild(el('div', { class: 'btn-row' },
        el('button', { class: 'btn primary', onclick: () => this.app.startTraining(f.id, f.side) }, `🎯 Все линии (${f.side === 'w' ? 'белыми' : 'чёрными'})`),
        el('button', { class: 'btn', onclick: () => this.app.startTraining(f.id, other) }, `за ${other === 'w' ? 'белых' : 'чёрных'}`)));
      return card;
    },

    renderTrain() {
      const app = this.app, box = $('#trainPanel');
      if (app.mode !== 'train' || !app.trainer) { box.classList.add('hidden'); return; }
      box.classList.remove('hidden');
      const tr = app.trainer;
      box.innerHTML = '';
      box.appendChild(el('div', { class: 'train-head' }, '🎯 ' + tr.family.name, el('span', { class: 'side-badge ' + tr.color }, tr.color === 'w' ? 'вы белыми' : 'вы чёрными')));
      box.appendChild(el('div', { class: 'train-msg' + (tr.done ? ' done' : '') }, app.trainMsg));
      box.appendChild(el('div', { class: 'op-moves' }, LC.PGN.movetext(app.game.sans()) || '—'));
      if (tr.done && app.trainResult && app.trainResult.line && app.trainResult.line.note) box.appendChild(el('p', { class: 'op-idea' }, app.trainResult.line.note));
      box.appendChild(el('div', { class: 'muted small' }, `Линий в тренировке: ${tr.lines.length}. Ошибок: ${tr.mistakes}, подсказок: ${tr.hints}.`));
      const row = el('div', { class: 'btn-row' });
      if (!tr.done) row.appendChild(el('button', { class: 'btn', onclick: () => app.trainHint() }, '💡 Подсказка'));
      row.appendChild(el('button', { class: 'btn' + (tr.done ? ' primary' : ''), onclick: () => app.restartTraining() }, tr.done ? '▶ Следующая линия' : '↻ Заново'));
      row.appendChild(el('button', { class: 'btn', onclick: () => { app.newGame({ vs: 'human' }); this.render(); } }, 'Завершить'));
      box.appendChild(row);
      if (tr.done) this.render();
    },

    async addFromGame() {
      const app = this.app;
      const g = app.game;
      const n = app.ply;
      if (!n) return toast('Сначала сделайте ходы на доске', 'warn');
      if (g.startFen !== LC.START_FEN) return toast('Линия должна начинаться с начальной позиции', 'warn');
      const sans = g.sans().slice(0, n);
      const fams = LC.Book.userFamilies();
      const famSel = el('select', null, el('option', { value: '' }, '— новый раздел —'), fams.map(f => el('option', { value: f.id }, f.name)));
      const famName = el('input', { placeholder: 'Например: Мои дебюты за белых', value: '' });
      const name = el('input', { placeholder: 'Название линии', value: (LC.Book.nameAt(g, n) || { name: 'Моя линия' }).name.split(': ').pop() });
      const side = el('select', null, el('option', { value: 'w' }, 'Я играю белыми'), el('option', { value: 'b' }, 'Я играю чёрными'));
      side.value = app.view.flipped ? 'b' : 'w';
      const famRow = el('label', { class: 'lbl' }, 'Название нового раздела', famName);
      famSel.addEventListener('change', () => famRow.classList.toggle('hidden', !!famSel.value));
      const body = el('div', null,
        el('div', { class: 'op-moves' }, LC.PGN.movetext(sans)),
        el('label', { class: 'lbl' }, 'Название линии', name),
        el('label', { class: 'lbl' }, 'Раздел репертуара', famSel), famRow,
        el('label', { class: 'lbl' }, 'Сторона', side));
      const ok = await modal({ title: 'Добавить в мой репертуар', body, actions: [{ label: 'Отмена', value: false }, { label: 'Добавить', value: true, primary: true }] });
      if (!ok) return;
      let fam = fams.find(f => f.id === famSel.value);
      if (!fam) {
        fam = { id: 'u' + Date.now(), name: famName.value.trim() || 'Мой репертуар', eco: 'свой', side: side.value, idea: 'Ваши собственные линии.', lines: [] };
        fams.push(fam);
      }
      fam.lines.push({ name: name.value.trim() || 'Линия ' + (fam.lines.length + 1), moves: sans.join(' ') });
      LC.Book.saveUserFamilies(fams);
      toast('Линия добавлена в репертуар', 'ok');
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
      const ta = el('textarea', { class: 'code', rows: 10, placeholder: 'Вставьте PGN: каждая партия станет линией (берутся первые 30 полуходов)' });
      const file = el('input', { type: 'file', accept: '.pgn,.txt' });
      file.addEventListener('change', async () => { if (file.files[0]) ta.value = await readFile(file.files[0]); });
      const famName = el('input', { value: 'Импортированный репертуар' });
      const side = el('select', null, el('option', { value: 'w' }, 'за белых'), el('option', { value: 'b' }, 'за чёрных'));
      const body = el('div', null, el('label', { class: 'lbl' }, 'Файл PGN', file), ta,
        el('label', { class: 'lbl' }, 'Название раздела', famName), el('label', { class: 'lbl' }, 'Сторона', side));
      const ok = await modal({ title: 'Импорт PGN в репертуар', body, actions: [{ label: 'Отмена', value: false }, { label: 'Импортировать', value: true, primary: true }] });
      if (!ok || !ta.value.trim()) return;
      const raws = LC.PGN.parse(ta.value);
      const fam = { id: 'u' + Date.now(), name: famName.value.trim() || 'Репертуар', eco: 'свой', side: side.value, idea: 'Импортированные линии.', lines: [] };
      raws.forEach((r, i) => {
        const g = LC.PGN.toGame(r);
        if (g.startFen !== LC.START_FEN || !g.ply) return;
        const h = r.headers;
        const nm = h.Opening || h.Variation || (h.White && h.Black && h.White !== '?' ? h.White + ' — ' + h.Black : 'Линия ' + (i + 1));
        fam.lines.push({ name: nm + (fam.lines.some(l => l.name === nm) ? ' (' + (i + 1) + ')' : ''), moves: g.sans().slice(0, 30).join(' ') });
      });
      if (!fam.lines.length) return toast('Линии не найдены', 'warn');
      const fams = LC.Book.userFamilies();
      fams.push(fam);
      LC.Book.saveUserFamilies(fams);
      toast(`Добавлено линий: ${fam.lines.length}`, 'ok');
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
      ['p', 'n', 'b', 'r', 'q', 'k'].forEach(t => vs.appendChild(el('option', { value: t }, TYPE_NAMES[t])));
      vs.value = 'n';
      $('#demoAll').addEventListener('click', async () => {
        for (const t of ['p', 'n', 'b', 'r', 'q', 'k']) { await app.demoCapture(t, vs.value, $('#demoColor').value); await sleep(150); }
      });
      $('#setFile').addEventListener('change', async e => {
        const f = e.target.files[0]; e.target.value = '';
        if (f) this.loadUserSet(f.name, await readFile(f), true);
      });
      LC.Sets.onChange(() => this.render());
      this.render();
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
        LC.Sets.TYPES.forEach(t => {
          const own = s.captures && s.captures[t];
          anims.push(el('span', { class: 'anim-chip' + (own ? ' own' : ''), title: own ? 'Своя анимация' : 'Унаследована' }, TYPE_NAMES[t]));
        });
        box.appendChild(el('div', { class: 'card set-card' + (s.id === cur.id ? ' active' : ''), onclick: () => { LC.Settings.set('pieceSet', s.id); this.app.applySettings(); } },
          this.preview(s),
          el('div', { class: 'set-name' }, s.name, s.extends ? el('span', { class: 'muted small' }, ' ← ' + (LC.Sets.get(s.extends) || { name: s.extends }).name) : null),
          s.description ? el('div', { class: 'muted small' }, s.description) : null,
          el('div', { class: 'anim-chips' }, anims),
          s.user ? el('button', { class: 'btn small danger', onclick: e => { e.stopPropagation(); this.removeUserSet(s); } }, 'Удалить набор') : null));
      });
      const btns = $('#demoBtns');
      btns.innerHTML = '';
      ['p', 'n', 'b', 'r', 'q', 'k'].forEach(t => btns.appendChild(el('button', {
        class: 'demo-btn', title: TYPE_NAMES[t] + ' бьёт', onclick: () => this.app.demoCapture(t, $('#demoVictim').value, $('#demoColor').value)
      }, pieceIcon(t, $('#demoColor').value || 'w', 34), el('span', null, TYPE_NAMES[t]))));
      $('#demoColor').onchange = () => this.render();
    },

    loadUserSet(name, code, persist) {
      try {
        const ids = LC.Sets.loadFromCode(code, name);
        ids.forEach(id => { const s = LC.Sets.get(id); if (s) s.user = name; });
        if (persist) {
          const list = LC.KV.get('userSets', []).filter(x => x.name !== name);
          list.push({ name, code });
          if (!LC.KV.set('userSets', list)) toast('Набор загружен, но не сохранён (мало места)', 'warn');
          toast(ids.length ? `Загружен набор: ${ids.map(id => LC.Sets.get(id).name).join(', ')}` : 'Файл выполнен, но новых наборов не зарегистрировано', ids.length ? 'ok' : 'warn', 4000);
          if (ids[0]) { LC.Settings.set('pieceSet', ids[0]); this.app.applySettings(); }
        }
        this.render();
      } catch (e) {
        console.error(e);
        toast(`Ошибка в наборе «${name}»: ${e.message}`, 'err', 6000);
      }
    },

    removeUserSet(s) {
      LC.KV.set('userSets', LC.KV.get('userSets', []).filter(x => x.name !== s.user));
      LC.Sets.unregister(s.id);
      LC.Settings.set('pieceSet', LC.Sets.current().id);
      this.app.applySettings();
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
      const theme = el('select', { onchange: e => set('theme', e.target.value) }, Object.entries(LC.THEMES).map(([id, t]) => el('option', { value: id }, t.name)));
      theme.value = S.get('theme');
      const speed = el('input', { type: 'range', min: 0.4, max: 2.5, step: 0.1, value: S.get('animSpeed') });
      const speedLbl = el('span', { class: 'muted' }, '×' + S.get('animSpeed'));
      speed.addEventListener('input', () => { speedLbl.textContent = '×' + speed.value; S.set('animSpeed', +speed.value); });
      const vol = el('input', { type: 'range', min: 0, max: 1, step: 0.05, value: S.get('volume') });
      vol.addEventListener('input', () => { S.set('volume', +vol.value); LC.Sound.setVolume(+vol.value); });
      vol.addEventListener('change', () => LC.Sound.play('capture'));
      const name = el('input', { value: S.get('playerName'), onchange: e => S.set('playerName', e.target.value.trim() || 'Игрок') });

      box.append(
        el('div', { class: 'card' }, el('h4', null, 'Доска'),
          el('label', { class: 'lbl' }, 'Тема доски', theme),
          check('board3d', 'Объёмная доска (2.5D): перспектива, фигуры стоят на доске'),
          check('useSetTheme', 'Использовать тему набора фигур (если есть)'),
          check('coords', 'Показывать координаты'),
          check('showTargets', 'Показывать возможные ходы'),
          check('autoQueen', 'Автоматически превращать пешку в ферзя')),
        el('div', { class: 'card' }, el('h4', null, 'Анимации'),
          check('animCaptures', 'Анимации взятия'),
          check('animCinema', 'Режиссура боя: камера, затемнение, стоп-кадр удара'),
          check('animMoves', 'Анимация обычных ходов'),
          check('animReplay', 'Анимации при просмотре партий'),
          el('label', { class: 'lbl' }, el('span', null, 'Скорость анимаций ', speedLbl), speed),
          el('p', { class: 'muted small' }, 'Щелчок по доске или пробел во время анимации — ускорить.')),
        el('div', { class: 'card' }, el('h4', null, 'Звук'),
          check('sound', 'Звуковые эффекты'),
          el('label', { class: 'lbl' }, 'Громкость', vol)),
        el('div', { class: 'card' }, el('h4', null, 'Игрок'),
          el('label', { class: 'lbl' }, 'Ваше имя (для базы партий)', name)),
        el('div', { class: 'card' }, el('h4', null, 'Данные'),
          el('div', { class: 'btn-row' },
            el('button', { class: 'btn', onclick: () => this.exportAll() }, 'Резервная копия'),
            el('label', { class: 'btn' }, 'Восстановить', el('input', { type: 'file', accept: '.json', hidden: true, onchange: e => this.importAll(e) })),
            el('button', { class: 'btn danger', onclick: () => this.resetTraining() }, 'Сбросить прогресс дебютов')),
          el('p', { class: 'muted small' }, 'Данные хранятся в этом браузере. Резервная копия включает базу партий, репертуар, прогресс и свои наборы.'))
      );
    },

    async exportAll() {
      const data = { version: 1, games: await LC.GameStore.all(), kv: {} };
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k.startsWith('livingchess.')) data.kv[k] = localStorage.getItem(k);
      }
      download('zhivye-shakhmaty-backup.json', JSON.stringify(data), 'application/json');
    },

    async importAll(e) {
      const f = e.target.files[0]; e.target.value = '';
      if (!f) return;
      try {
        const data = JSON.parse(await readFile(f));
        if (!await confirmBox('Восстановить из копии?', 'Текущая база партий и настройки будут заменены.', 'Восстановить')) return;
        Object.entries(data.kv || {}).forEach(([k, v]) => localStorage.setItem(k, v));
        await LC.GameStore.clear();
        await LC.GameStore.addMany(data.games || []);
        toast('Данные восстановлены, перезагрузка…', 'ok');
        setTimeout(() => location.reload(), 800);
      } catch (err) { toast('Ошибка: ' + err.message, 'err'); }
    },

    async resetTraining() {
      if (!await confirmBox('Сбросить прогресс?', 'Статистика тренировок всех дебютов будет обнулена.', 'Сбросить')) return;
      LC.Book.families.forEach(f => LC.KV.remove('train.' + f.id));
      Openings.render();
      toast('Прогресс сброшен', 'ok');
    }
  };

  function initTabs() {
    $$('.tabs [data-tab]').forEach(b => b.addEventListener('click', () => switchTab(b.dataset.tab)));
  }

  LC.Panels = {
    newGame: NewGame, db: DB, openings: Openings, sets: Sets, settings: Settings, switchTab,
    init(app) {
      initTabs();
      NewGame.init(app);
      DB.init(app);
      Openings.init(app);
      Sets.init(app);
      Settings.init(app);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
