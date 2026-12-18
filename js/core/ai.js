/* ==========================================================================
 *  Компьютерный соперник: альфа-бета с итеративным углублением,
 *  форсированным вариантом (взятия), MVV-LVA и ходами-убийцами.
 *  Поиск отдаёт управление браузеру между корневыми ходами — интерфейс не зависает.
 * ========================================================================== */
(function (root) {
  'use strict';
  const LC = root.LC;
  const { PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING, WHITE } = LC;

  const VAL = [0, 100, 320, 330, 500, 900, 0];
  const MATE = 100000;

  // Таблицы позиционных бонусов (с точки зрения белых, первая строка — 8-й ряд).
  const PST = {
    [PAWN]: [
      0, 0, 0, 0, 0, 0, 0, 0,
      50, 50, 50, 50, 50, 50, 50, 50,
      10, 10, 20, 30, 30, 20, 10, 10,
      5, 5, 10, 25, 25, 10, 5, 5,
      0, 0, 0, 20, 20, 0, 0, 0,
      5, -5, -10, 0, 0, -10, -5, 5,
      5, 10, 10, -20, -20, 10, 10, 5,
      0, 0, 0, 0, 0, 0, 0, 0],
    [KNIGHT]: [
      -50, -40, -30, -30, -30, -30, -40, -50,
      -40, -20, 0, 0, 0, 0, -20, -40,
      -30, 0, 10, 15, 15, 10, 0, -30,
      -30, 5, 15, 20, 20, 15, 5, -30,
      -30, 0, 15, 20, 20, 15, 0, -30,
      -30, 5, 10, 15, 15, 10, 5, -30,
      -40, -20, 0, 5, 5, 0, -20, -40,
      -50, -40, -30, -30, -30, -30, -40, -50],
    [BISHOP]: [
      -20, -10, -10, -10, -10, -10, -10, -20,
      -10, 0, 0, 0, 0, 0, 0, -10,
      -10, 0, 5, 10, 10, 5, 0, -10,
      -10, 5, 5, 10, 10, 5, 5, -10,
      -10, 0, 10, 10, 10, 10, 0, -10,
      -10, 10, 10, 10, 10, 10, 10, -10,
      -10, 5, 0, 0, 0, 0, 5, -10,
      -20, -10, -10, -10, -10, -10, -10, -20],
    [ROOK]: [
      0, 0, 0, 0, 0, 0, 0, 0,
      5, 10, 10, 10, 10, 10, 10, 5,
      -5, 0, 0, 0, 0, 0, 0, -5,
      -5, 0, 0, 0, 0, 0, 0, -5,
      -5, 0, 0, 0, 0, 0, 0, -5,
      -5, 0, 0, 0, 0, 0, 0, -5,
      -5, 0, 0, 0, 0, 0, 0, -5,
      0, 0, 0, 5, 5, 0, 0, 0],
    [QUEEN]: [
      -20, -10, -10, -5, -5, -10, -10, -20,
      -10, 0, 0, 0, 0, 0, 0, -10,
      -10, 0, 5, 5, 5, 5, 0, -10,
      -5, 0, 5, 5, 5, 5, 0, -5,
      0, 0, 5, 5, 5, 5, 0, -5,
      -10, 5, 5, 5, 5, 5, 0, -10,
      -10, 0, 5, 0, 0, 0, 0, -10,
      -20, -10, -10, -5, -5, -10, -10, -20],
    [KING]: [
      -30, -40, -40, -50, -50, -40, -40, -30,
      -30, -40, -40, -50, -50, -40, -40, -30,
      -30, -40, -40, -50, -50, -40, -40, -30,
      -30, -40, -40, -50, -50, -40, -40, -30,
      -20, -30, -30, -40, -40, -30, -30, -20,
      -10, -20, -20, -20, -20, -20, -20, -10,
      20, 20, 0, 0, 0, 0, 20, 20,
      20, 30, 10, 0, 0, 10, 30, 20]
  };
  const KING_END = [
    -50, -40, -30, -20, -20, -30, -40, -50,
    -30, -20, -10, 0, 0, -10, -20, -30,
    -30, -10, 20, 30, 30, 20, -10, -30,
    -30, -10, 30, 40, 40, 30, -10, -30,
    -30, -10, 30, 40, 40, 30, -10, -30,
    -30, -10, 20, 30, 30, 20, -10, -30,
    -30, -30, 0, 0, 0, 0, -30, -30,
    -50, -30, -30, -30, -30, -30, -30, -50];

  function pstIndex(sq, white) {
    const r = sq >> 4, f = sq & 7;
    return white ? (7 - r) * 8 + f : r * 8 + f;
  }

  /** Оценка позиции с точки зрения стороны, чей ход. */
  function evaluate(pos) {
    const b = pos.board;
    let score = 0, phase = 0;
    let wb = 0, bb = 0;
    for (let sq = 0; sq < 120; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      const p = b[sq];
      if (!p) continue;
      const t = p & 7;
      if (t !== PAWN && t !== KING) phase += VAL[t];
      if (t === BISHOP) { if (p & WHITE) wb++; else bb++; }
    }
    const endgame = phase <= 2600;
    for (let sq = 0; sq < 120; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      const p = b[sq];
      if (!p) continue;
      const t = p & 7, white = !!(p & WHITE);
      const tbl = (t === KING && endgame) ? KING_END : PST[t];
      const v = VAL[t] + tbl[pstIndex(sq, white)];
      score += white ? v : -v;
    }
    if (wb >= 2) score += 30;
    if (bb >= 2) score -= 30;
    return pos.turn === WHITE ? score : -score;
  }

  class Search {
    constructor(pos, opts) {
      this.pos = pos.clone();
      this.timeMs = opts.timeMs || 1000;
      this.maxDepth = opts.depth || 3;
      this.nodes = 0;
      this.killers = [];
      this.history = new Int32Array(128 * 128);
      this.aborted = false;
    }

    order(moves, ply, pv) {
      const k = this.killers[ply] || [];
      for (const m of moves) {
        let s = 0;
        if (pv && m.from === pv.from && m.to === pv.to && m.promo === pv.promo) s = 1e7;
        else if (m.captured) s = 1e6 + VAL[m.captured & 7] * 10 - VAL[m.piece & 7] / 10;
        else if (m.promo) s = 9e5;
        else if (k[0] && k[0].from === m.from && k[0].to === m.to) s = 8e5;
        else if (k[1] && k[1].from === m.from && k[1].to === m.to) s = 7e5;
        else s = this.history[m.from * 128 + m.to];
        m._s = s;
      }
      moves.sort((a, c) => c._s - a._s);
      return moves;
    }

    checkTime() {
      if ((++this.nodes & 2047) === 0 && performance.now() > this.deadline) this.aborted = true;
      if (this.aborted) throw ABORT;
    }

    quiesce(alpha, beta, ply) {
      this.checkTime();
      const pos = this.pos;
      const stand = evaluate(pos);
      if (stand >= beta) return beta;
      if (stand > alpha) alpha = stand;
      if (ply > 24) return alpha;
      const moves = this.order(pos.genMoves([], true), ply, null);
      const ki = pos.turn === WHITE ? 0 : 1;
      for (const m of moves) {
        if (m.captured && stand + VAL[m.captured & 7] + 200 < alpha && !m.promo) continue; // отсечение по дельте
        pos.make(m);
        if (pos.attacked(pos.kings[ki], pos.turn)) { pos.unmake(); continue; }
        const sc = -this.quiesce(-beta, -alpha, ply + 1);
        pos.unmake();
        if (sc >= beta) return beta;
        if (sc > alpha) alpha = sc;
      }
      return alpha;
    }

    negamax(depth, alpha, beta, ply) {
      const pos = this.pos;
      const inCheck = pos.inCheck();
      if (inCheck) depth++;
      if (depth <= 0) return this.quiesce(alpha, beta, ply);
      this.checkTime();
      if (pos.half >= 100) return 0;
      const moves = this.order(pos.genMoves([], false), ply, null);
      const ki = pos.turn === WHITE ? 0 : 1;
      let legal = 0;
      for (const m of moves) {
        pos.make(m);
        if (pos.attacked(pos.kings[ki], pos.turn)) { pos.unmake(); continue; }
        legal++;
        const sc = -this.negamax(depth - 1, -beta, -alpha, ply + 1);
        pos.unmake();
        if (sc >= beta) {
          if (!m.captured) {
            const k = this.killers[ply] || (this.killers[ply] = []);
            if (!k[0] || k[0].from !== m.from || k[0].to !== m.to) { k[1] = k[0]; k[0] = m; }
            this.history[m.from * 128 + m.to] += depth * depth;
          }
          return beta;
        }
        if (sc > alpha) alpha = sc;
      }
      if (!legal) return inCheck ? -MATE + ply : 0;
      return alpha;
    }
  }
  const ABORT = { abort: true };

  const tick = () => new Promise(r => setTimeout(r, 0));

  /**
   * Найти ход. opts: { depth, timeMs, noise (сантипешки случайности), book (fn pos => SAN|null) }
   * Возвращает объект хода из pos.legalMoves().
   */
  async function think(pos, opts) {
    opts = opts || {};
    const legal = pos.legalMoves();
    if (!legal.length) return null;
    if (legal.length === 1) return legal[0];
    if (opts.book) {
      const san = opts.book(pos);
      if (san) { const m = pos.moveFromSan(san, legal); if (m) return m; }
    }
    return (await rootSearch(pos, legal, opts)).best.m;
  }

  /**
   * Оценить позицию: { cp, mate, depth, best, cancelled }.
   * cp — сантипешки с точки зрения белых (+ — лучше белым); mate — мат в N ходов
   * (+ — ставят белые, − — чёрные, 0 — мата не видно); best — лучший ход (uci).
   * opts: { timeMs, depth, cancel: () => bool — прервать, если позиция уже не нужна }.
   */
  async function analyse(pos, opts) {
    opts = Object.assign({ timeMs: 700, depth: 8, yieldMs: 25 }, opts, { noise: 0, book: null });
    const legal = pos.legalMoves();
    const white = pos.turn === WHITE ? 1 : -1;
    // мат или пат уже на доске: оценивать нечего, исход скажет Game.status
    if (!legal.length) return { cp: 0, mate: 0, depth: 0, best: '', over: true };
    const r = await rootSearch(pos, legal, opts);
    const sc = r.best.score, mating = Math.abs(sc) > MATE - 100;
    return {
      cp: mating ? 0 : sc * white,
      mate: mating ? Math.sign(sc) * white * Math.ceil((MATE - Math.abs(sc)) / 2) : 0,
      depth: r.depth, best: LC.uci(r.best.m), cancelled: r.cancelled
    };
  }

  /** Поиск с итеративным углублением по корневым ходам: { best: {m, score}, depth, cancelled }. */
  async function rootSearch(pos, legal, opts) {
    const s = new Search(pos, opts);
    const start = performance.now();
    s.deadline = start + s.timeMs;
    const noise = opts.noise || 0;
    let rootMoves = legal.map(m => ({ m, score: 0, noise: noise ? (Math.random() * 2 - 1) * noise : 0 }));
    s.order(rootMoves.map(r => r.m), 0, null);
    rootMoves.sort((a, b) => b.m._s - a.m._s);
    let best = rootMoves[0], done = 0, cancelled = false, lastYield = start;

    for (let depth = 1; depth <= s.maxDepth; depth++) {
      let alpha = -MATE * 2, iterBest = null;
      try {
        for (const r of rootMoves) {
          s.pos.make(r.m);
          r.score = -s.negamax(depth - 1, -MATE * 2, -alpha + Math.abs(noise) * 2 + 1, 1);
          s.pos.unmake();
          const eff = r.score + r.noise;
          if (!iterBest || eff > iterBest.score + iterBest.noise) iterBest = r;
          if (eff > alpha) alpha = eff;
          // отдать управление: соперник — после каждого корневого хода (интерфейс в том же потоке),
          // анализ в фоне — раз в yieldMs: таймер в браузере не бывает короче 4 мс, а ходов десятки
          if (!opts.yieldMs || performance.now() - lastYield > opts.yieldMs) { await tick(); lastYield = performance.now(); }
          if (opts.cancel && opts.cancel()) { cancelled = true; throw ABORT; }
          if (performance.now() > s.deadline && depth > 1) { s.aborted = true; throw ABORT; }
        }
      } catch (e) {
        if (e !== ABORT) throw e;
        s.pos = pos.clone();
        break;
      }
      best = iterBest || best; done = depth;
      rootMoves.sort((a, b) => (b.score + b.noise) - (a.score + a.noise));
      if (Math.abs(best.score) > MATE - 100) break;
      if (performance.now() - start > s.timeMs * 0.45) break;
    }
    return { best, depth: done, cancelled };
  }

  /** Уровни сложности. */
  const LEVELS = [
    { name: 'Новичок', depth: 1, timeMs: 300, noise: 180, bookChance: 0.5 },
    { name: 'Любитель', depth: 2, timeMs: 500, noise: 70, bookChance: 0.8 },
    { name: 'Клубный', depth: 3, timeMs: 1000, noise: 25, bookChance: 1 },
    { name: 'Сильный', depth: 4, timeMs: 1800, noise: 8, bookChance: 1 },
    { name: 'Мастер', depth: 6, timeMs: 3500, noise: 0, bookChance: 1 }
  ];

  LC.AI = { think, analyse, evaluate, LEVELS, MATE };
})(typeof window !== 'undefined' ? window : globalThis);
