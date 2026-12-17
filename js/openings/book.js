/* ==========================================================================
 *  Дебютная книга: определение названия дебюта, книжные ходы для ИИ,
 *  дерево ходов семейства и тренажёр с интервальным повторением.
 * ========================================================================== */
(function (root) {
  'use strict';
  const LC = root.LC;

  function parseLine(str) {
    const bar = str.indexOf('|');
    const clean = str.replace('|', ' ').trim().split(/\s+/).filter(Boolean);
    const defPly = bar < 0 ? clean.length : str.slice(0, bar).trim().split(/\s+/).filter(Boolean).length;
    return { sans: clean, defPly };
  }

  /** Проигрывает SAN-ходы, возвращает ключи позиций и нормализованные SAN. */
  function replay(sans) {
    const pos = new LC.Position();
    const keys = [pos.key()];
    const norm = [];
    for (const s of sans) {
      const legal = pos.legalMoves();
      const m = pos.moveFromSan(s, legal);
      if (!m) return { keys, norm, error: s };
      norm.push(pos.san(m, legal));
      pos.make(m);
      keys.push(pos.key());
    }
    return { keys, norm };
  }

  const Book = {
    families: [],
    named: new Map(),
    tree: new Map(),
    errors: [],

    userFamilies() { return LC.KV ? LC.KV.get('repertoire', []) : []; },
    saveUserFamilies(list) { LC.KV.set('repertoire', list); this.build(); },

    build() {
      this.named = new Map();
      this.tree = new Map();
      this.errors = [];
      const D = LC.OpeningData;
      // перевод названий, идей и пояснений на язык интерфейса (свои линии не переводятся)
      const TR = (LC.OpeningI18n && LC.I18N && LC.OpeningI18n[LC.I18N.lang]) || null;
      for (const [moves, name] of D.NAMES) {
        const r = replay(moves.split(' '));
        if (r.error) { this.errors.push(moves); continue; }
        this.named.set(r.keys[r.keys.length - 1], { name: (TR && TR.names[name]) || name, family: null });
      }
      const user = this.userFamilies().map(f => Object.assign({ user: true }, f));
      this.families = D.FAMILIES.concat(user).map(f => this._prepFamily(f, !f.user && TR ? TR.families[f.id] : null));
      for (const f of this.families) {
        for (const l of f.lines) {
          if (l.error) continue;
          const full = l.defPly >= l.sans.length;
          this.named.set(l.keys[l.defPly], { name: f.name + ': ' + l.name, family: f.id, line: l, eco: f.eco });
          if (!full && !this.named.has(l.keys[l.sans.length])) {
            this.named.set(l.keys[l.sans.length], { name: f.name + ': ' + l.name, family: f.id, line: l, eco: f.eco });
          }
          if (f.user) continue; // пользовательские линии не попадают в книгу ИИ
          for (let i = 0; i < l.sans.length; i++) {
            let mm = this.tree.get(l.keys[i]);
            if (!mm) this.tree.set(l.keys[i], mm = new Map());
            mm.set(l.sans[i], (mm.get(l.sans[i]) || 0) + 1);
          }
        }
      }
      if (this.errors.length) console.warn('Ошибки в дебютных линиях:', this.errors);
      return this;
    },

    /** tr — перевод семейства: [название, идея, [[название линии, пояснение], ...]]. */
    _prepFamily(f, tr) {
      const fam = Object.assign({}, f);
      if (tr) { fam.name = tr[0]; fam.idea = tr[1]; }
      fam.lines = (f.lines || []).map((l, idx) => {
        const p = parseLine(l.moves);
        const r = replay(p.sans);
        // key — исходное название линии: по нему хранится прогресс тренировок на любом языке
        const line = Object.assign({}, l, { key: l.name, idx, sans: r.norm, defPly: Math.min(p.defPly, r.norm.length), keys: r.keys });
        const lt = tr && tr[2] && tr[2][idx];
        if (lt) { line.name = lt[0]; line.note = lt[1] || l.note; }
        if (r.error) { line.error = r.error; this.errors.push(f.name + ' / ' + l.name + ': ' + r.error); }
        return line;
      }).filter(l => l.sans.length);
      return fam;
    },

    family(id) { return this.families.find(f => f.id === id) || null; },

    /** Название дебюта для партии на полуходе ply. */
    nameAt(game, ply) {
      let found = null;
      const n = Math.min(ply === undefined ? game.ply : ply, game.ply, 40);
      if (game.startFen !== LC.START_FEN) return null;
      for (let i = 1; i <= n; i++) {
        const x = this.named.get(game.keyAt(i));
        if (x) found = x;
      }
      return found;
    },

    /** Книжные ходы в позиции: [{san, weight}]. */
    moves(pos) {
      const mm = this.tree.get(pos.key());
      if (!mm) return [];
      return Array.from(mm.entries()).map(([san, weight]) => ({ san, weight }));
    },

    randomMove(pos) {
      const list = this.moves(pos);
      if (!list.length) return null;
      let total = list.reduce((s, x) => s + x.weight, 0), r = Math.random() * total;
      for (const x of list) { r -= x.weight; if (r <= 0) return x.san; }
      return list[0].san;
    }
  };

  /* ------------------------------------------------------------------
   *  Тренажёр: пользователь играет за color, программа — за соперника
   *  по линиям семейства. Статистика линий — «коробки» Лейтнера 0..5.
   * ------------------------------------------------------------------ */
  class Trainer {
    constructor(family, color, onlyLine) {
      this.family = family;
      this.color = color;
      this.lines = family.lines.filter(l => !l.error && (onlyLine === undefined || onlyLine === null || l.idx === onlyLine));
      this.statsKey = 'train.' + family.id;
      this.stats = LC.KV.get(this.statsKey, {});
      this.reset();
    }

    reset() {
      this.mistakes = 0;
      this.hints = 0;
      this.target = this.pickLine([]);
      this.done = false;
    }

    stat(line) { return this.stats[line.key] || { box: 0, ok: 0, fail: 0, last: 0 }; }

    /** Подменить семейство и линии на пересобранные (после смены языка). */
    relink(family) {
      if (!family) return;
      const swap = l => (l && family.lines.find(x => x.idx === l.idx)) || l;
      this.family = family;
      this.lines = this.lines.map(swap);
      this.target = swap(this.target);
    }

    consistent(path) {
      return this.lines.filter(l => l.sans.length > path.length && path.every((s, i) => l.sans[i] === s));
    }

    pickLine(path) {
      const c = this.consistent(path);
      if (!c.length) return null;
      const minBox = Math.min(...c.map(l => this.stat(l).box));
      const pool = c.filter(l => this.stat(l).box <= minBox + 1);
      pool.sort((a, b) => (this.stat(a).box - this.stat(b).box) || (this.stat(a).last - this.stat(b).last));
      const best = pool.filter(l => this.stat(l).box === this.stat(pool[0]).box);
      return best[Math.floor(Math.random() * best.length)];
    }

    /** Допустимые книжные ответы в позиции после path. */
    expected(path) {
      const set = new Set();
      this.consistent(path).forEach(l => set.add(l.sans[path.length]));
      return Array.from(set);
    }

    userTurn(path) {
      const white = path.length % 2 === 0;
      return (white ? 'w' : 'b') === this.color;
    }

    /** Проверить ход пользователя. */
    check(path, san) {
      const exp = this.expected(path);
      const ok = exp.includes(san);
      if (ok) {
        const next = path.concat(san);
        if (!this.target || this.target.sans[path.length] !== san) this.target = this.pickLine(next) || this.target;
      } else this.mistakes++;
      return { ok, expected: exp };
    }

    /** Ход соперника по целевой линии. */
    opponentMove(path) {
      if (!this.target || this.target.sans.length <= path.length || !path.every((s, i) => this.target.sans[i] === s)) {
        this.target = this.pickLine(path);
      }
      return this.target ? this.target.sans[path.length] : null;
    }

    hint(path) {
      this.hints++;
      if (this.target && this.target.sans.length > path.length) return this.target.sans[path.length];
      return this.expected(path)[0] || null;
    }

    isComplete(path) {
      return !this.consistent(path).length;
    }

    /** Завершить линию; возвращает итог. */
    complete(path) {
      const line = this.lines.find(l => l.sans.length === path.length && path.every((s, i) => l.sans[i] === s)) || this.target;
      const clean = this.mistakes === 0 && this.hints === 0;
      if (line) {
        const st = this.stat(line);
        st.box = clean ? Math.min(5, st.box + 1) : Math.max(0, Math.min(st.box - 1, 1));
        if (clean) st.ok++; else st.fail++;
        st.last = Date.now();
        this.stats[line.key] = st;
        LC.KV.set(this.statsKey, this.stats);
      }
      this.done = true;
      return { line, clean, mistakes: this.mistakes, hints: this.hints };
    }

    static progress(family) {
      const stats = LC.KV.get('train.' + family.id, {});
      const lines = family.lines.filter(l => !l.error);
      const mastered = lines.filter(l => (stats[l.key] || {}).box >= 3).length;
      const seen = lines.filter(l => stats[l.key]).length;
      return { total: lines.length, mastered, seen, stats };
    }
  }

  LC.Book = Book;
  LC.Trainer = Trainer;
  LC.parseLine = parseLine;
})(typeof window !== 'undefined' ? window : globalThis);
