/* ==========================================================================
 *  Разбор партии: оценка каждой позиции движком, потеря на каждом ходу,
 *  пометки («неточность», «ошибка», «зевок») и точность игроков.
 *  Считает в нескольких фоновых потоках (js/core/evalworker.js), без них — здесь же.
 * ========================================================================== */
(function (root) {
  'use strict';
  const LC = root.LC;
  const WORKER_URL = 'js/core/evalworker.js';
  const VERSION = 1;

  // сколько процентов шансов на победу теряет ход
  const LOSS = { inaccuracy: 7, mistake: 12, blunder: 20 };
  const GLYPH = { inaccuracy: '?!', mistake: '?', blunder: '??' };
  // сначала вся партия быстро, потом подозрительные места — внимательнее
  const FAST = { timeMs: 220, depth: 12 }, DEEP = { timeMs: 900, depth: 16 };
  const LOCAL = { timeMs: 120, depth: 5, yieldMs: 8 };

  /** Шансы белых на победу в процентах: e — { cp, mate } или итог { end: 100 | 50 | 0 }. */
  function chance(e) {
    if (e.end !== undefined) return e.end;
    if (e.mate) return e.mate > 0 ? 100 : 0;
    return 100 / (1 + Math.exp(-0.00368208 * e.cp));
  }

  /** Точность одного хода по потере шансов, 0..100. */
  const accuracy = loss => Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * loss) - 3.1669));

  /**
   * Разобрать партию по готовым оценкам. evals[i] — оценка позиции после i полуходов,
   * isBook(i) — ход i (с единицы) из дебютной книги.
   * → { moves: [{ ply, side, loss, mark, best, missedMate, book }], sides: { w, b: { accuracy, inaccuracy, mistake, blunder } } }
   */
  function judge(game, evals, isBook) {
    const moves = [], sides = {};
    for (const c of ['w', 'b']) sides[c] = { accuracy: null, inaccuracy: 0, mistake: 0, blunder: 0, sum: 0, n: 0 };
    const start = new LC.Position(game.startFen).turnColor();
    game.history.forEach((h, i) => {
      const side = (i % 2 === 0) === (start === 'w') ? 'w' : 'b', sg = side === 'w' ? 1 : -1;
      const a = evals[i], b = evals[i + 1], book = !!(isBook && isBook(i + 1));
      const same = a.best === LC.uci(h.move);
      // ход движка потерь не даёт: разница оценок до и после него — только глубина счёта
      let loss = same ? 0 : Math.max(0, (chance(a) - chance(b)) * sg);
      // книжный ход (гамбит) не ошибка, пока это не явный зевок: в книге есть и линии-ловушки
      if (book && loss < LOSS.blunder) loss = 0;
      let mark = loss >= LOSS.blunder ? 'blunder' : loss >= LOSS.mistake ? 'mistake' : loss >= LOSS.inaccuracy ? 'inaccuracy' : '';
      // упущен близкий мат, пусть позиция и осталась выигранной
      const missedMate = !same && !book && a.mate * sg > 0 && a.mate * sg <= 5 && !(b.mate * sg > 0) && b.end === undefined ? Math.abs(a.mate) : 0;
      if (missedMate && !mark) mark = 'inaccuracy';
      const s = sides[side];
      if (mark) s[mark]++;
      s.sum += accuracy(loss); s.n++;
      moves.push({ ply: i + 1, side, loss, mark, best: same ? '' : a.best, missedMate, book });
    });
    for (const c of ['w', 'b']) { const s = sides[c]; s.accuracy = s.n ? Math.round(s.sum / s.n) : null; delete s.sum; delete s.n; }
    return { moves, sides };
  }

  /** Итог законченной партии как оценка последней позиции; null — на доске ещё есть что считать. */
  function ending(game) {
    const pos = game.positionAt(game.ply);
    if (!pos.hasLegalMove()) return { end: pos.inCheck() ? (pos.turnColor() === 'w' ? 0 : 100) : 50, best: '' };
    return pos.isInsufficient() ? { end: 50, best: '' } : null;
  }

  const signature = game => game.startFen + '|' + game.history.map(h => LC.uci(h.move)).join(' ');

  /** Оценка для записи в базу и обратно: [cp, mate, best, depth] или [итог]. */
  const dump = evals => ({ v: VERSION, evals: evals.map(e => (e.end !== undefined ? [e.end] : [e.cp, e.mate, e.best, e.depth])) });
  function load(rec, game) {
    if (!rec || rec.v !== VERSION || !Array.isArray(rec.evals) || rec.evals.length !== game.ply + 1) return null;
    const out = [];
    for (const r of rec.evals) {
      if (!Array.isArray(r) || !Number.isFinite(r[0])) return null;
      if (r.length === 1) out.push({ end: r[0], best: '' });
      else if (Number.isFinite(r[1]) && /^([a-h][1-8]){2}[nbrq]?$/.test(r[2])) out.push({ cp: r[0], mate: r[1], best: r[2], depth: +r[3] || 0 });
      else return null;
    }
    return out;
  }

  /** Поток, который оценивает позиции по одной. */
  class Lane {
    constructor() {
      try {
        this.w = new Worker(WORKER_URL);
        this.w.onmessage = e => this.finish(e.data.error ? null : e.data);
        this.w.onerror = e => { e.preventDefault(); this.close(); this.finish(null); };
      } catch (e) { this.w = null; }
    }
    finish(r) { const f = this.wait; this.wait = null; if (f) f(r); }
    close() { if (this.w) { this.w.terminate(); this.w = null; } }
    async eval(fen, how, cancelled) {
      if (this.w) {
        const r = await new Promise(res => { this.wait = res; this.w.postMessage(Object.assign({ fen }, how)); });
        if (r || cancelled()) return r;
      }
      return LC.AI.analyse(new LC.Position(fen), Object.assign({ cancel: cancelled }, LOCAL));   // поток не заработал
    }
  }

  /**
   * Оценить все позиции партии. onStep(доля 0..1, evals) — после каждой позиции; signal.cancelled = true — бросить.
   * Массив оценок или null, если разбор отменили.
   */
  async function run(game, isBook, onStep, signal) {
    const n = game.ply, evals = new Array(n + 1).fill(null);
    const fens = []; for (let i = 0; i <= n; i++) fens.push(game.fenAt(i));
    const last = ending(game);
    if (last) evals[n] = last;
    const cores = root.navigator && root.navigator.hardwareConcurrency || 2;
    const lanes = []; for (let i = 0; i < Math.max(1, Math.min(3, Math.floor(cores / 3))); i++) lanes.push(new Lane());
    const cancelled = () => !!signal.cancelled;
    signal.stop = () => { signal.cancelled = true; lanes.forEach(l => { l.close(); l.finish(null); }); };
    const pass = async (plies, how, from, to) => {
      let next = 0, done = 0;
      await Promise.all(lanes.map(async lane => {
        while (next < plies.length && !cancelled()) {
          const i = plies[next++], r = await lane.eval(fens[i], how, cancelled);
          if (cancelled() || !r) return;
          if (!evals[i] || r.depth >= evals[i].depth) evals[i] = { cp: r.cp, mate: r.mate, best: r.best, depth: r.depth };
          onStep(from + (to - from) * ++done / plies.length, evals);
        }
      }));
    };
    try {
      await pass(fens.map((_, i) => i).filter(i => !evals[i]), FAST, 0, 0.6);
      if (cancelled()) return null;
      const again = new Set();
      judge(game, evals, isBook).moves.forEach(m => {
        if (m.loss >= LOSS.inaccuracy * 0.6 || m.missedMate) { again.add(m.ply - 1); if (evals[m.ply].end === undefined) again.add(m.ply); }
      });
      await pass([...again], DEEP, 0.6, 1);
      return cancelled() ? null : evals;
    } finally { lanes.forEach(l => l.close()); }
  }

  LC.Review = { chance, accuracy, judge, run, dump, load, signature, GLYPH, LOSS };
})(typeof window !== 'undefined' ? window : globalThis);
