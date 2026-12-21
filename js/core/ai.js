/* ==========================================================================
 *  Компьютерный соперник: альфа-бета с итеративным углублением, таблицей
 *  перестановок, пропуском хода и сокращением поздних ходов; взятия доигрываются.
 *  Повторение позиции — ничья: выигрывая, компьютер не ходит по кругу.
 *  Считает в фоновом потоке (js/core/brain.js); без него — здесь же, отдавая
 *  управление браузеру между корневыми ходами.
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

  /* ---------------------------------------------------------------------- */
  /*  Оценка позиции: материал и таблицы, плавно переходящие из середины     */
  /*  игры в эндшпиль, пешечная структура, проходные, ладьи на открытых      */
  /*  линиях, прикрытие короля, а в выигранном эндшпиле — загон короля.      */
  /* ---------------------------------------------------------------------- */
  // бонусы по рядам, как их видит своя сторона (0 — первый ряд)
  const PAWN_END = [0, 0, 5, 12, 25, 45, 70, 0];
  const PASS_MID = [0, 5, 8, 15, 30, 55, 90, 0];
  const PASS_END = [0, 15, 22, 40, 70, 115, 180, 0];
  const dist = (a, b) => Math.max(Math.abs((a >> 4) - (b >> 4)), Math.abs((a & 7) - (b & 7)));
  const steps = (a, b) => Math.abs((a >> 4) - (b >> 4)) + Math.abs((a & 7) - (b & 7));
  /** Насколько клетка далека от центра: 0 в центре, 6 в углу. */
  const edge = sq => { const r = sq >> 4, f = sq & 7; return Math.max(3 - r, r - 4) + Math.max(3 - f, f - 4); };

  // стоимость фигуры на клетке (со знаком: белые +, чёрные −) в середине игры и в эндшпиле: [фигура << 7 | клетка]
  const MID = new Int16Array(32 * 128), END = new Int16Array(32 * 128);
  for (const c of [WHITE, WHITE ^ 24]) for (let t = PAWN; t <= KING; t++) for (let sq = 0; sq < 120; sq++) {
    if (sq & 0x88) continue;
    const w = c === WHITE, i = pstIndex(sq, w), k = (c | t) << 7 | sq, sg = w ? 1 : -1;
    MID[k] = sg * (VAL[t] + PST[t][i]);
    END[k] = sg * (t === KING ? KING_END[i] : t === PAWN ? 110 + PAWN_END[w ? sq >> 4 : 7 - (sq >> 4)] : VAL[t] + PST[t][i]);
  }

  // рабочие массивы оценки: [белые, чёрные]; оценка зовётся сотни тысяч раз, память не выделяем
  // вертикали: [белые 1..8, чёрные 17..24], по краям пустые — соседей можно смотреть без проверок
  const cnt = new Int8Array(32);     // пешек на вертикали
  const back = new Int8Array(32);    // ряд самой отсталой пешки (своя нумерация рядов); 9 — пешек нет
  const pawns = new Int16Array(64), rooks = new Int16Array(64);
  const npm = [0, 0], num = [0, 0], knights = [0, 0], bishops = [0, 0], bishopSq = [0, 0];

  /** Оценка позиции с точки зрения стороны, чей ход, в сантипешках. */
  function evaluate(pos) {
    const b = pos.board;
    let mg = 0, eg = 0, np = 0, nr = 0;
    for (let i = 0; i < 26; i++) { cnt[i] = 0; back[i] = 9; }
    for (let c = 0; c < 2; c++) npm[c] = num[c] = knights[c] = bishops[c] = 0;
    for (let row = 0; row < 128; row += 16) for (let sq = row, e = row + 8; sq < e; sq++) {
      const p = b[sq];
      if (!p) continue;
      const t = p & 7, c = p & WHITE ? 0 : 1, i = p << 7 | sq;
      mg += MID[i]; eg += END[i];
      if (t === PAWN) {
        const f = (c << 4) + (sq & 7) + 1, r = c ? 7 - (sq >> 4) : sq >> 4;
        cnt[f]++; if (r < back[f]) back[f] = r;
        num[c]++; pawns[np++] = sq;
      } else if (t !== KING) {
        npm[c] += VAL[t];
        if (t === ROOK) rooks[nr++] = sq;
        else if (t === KNIGHT) knights[c]++;
        else if (t === BISHOP) { bishops[c]++; bishopSq[c] = sq; }
      }
    }
    if (bishops[0] >= 2) { mg += 30; eg += 45; }
    if (bishops[1] >= 2) { mg -= 30; eg -= 45; }

    for (let k = 0; k < np; k++) {
      const sq = pawns[k], c = b[sq] & WHITE ? 0 : 1, o = c ^ 1, sg = c ? -1 : 1;
      const f = sq & 7, r = c ? 7 - (sq >> 4) : sq >> 4, g = (c << 4) + f + 1, h = (o << 4) + f + 1;
      if (cnt[g] > 1 && back[g] !== r) { mg -= sg * 8; eg -= sg * 20; }        // сдвоенная
      if (!cnt[g - 1] && !cnt[g + 1]) { mg -= sg * 12; eg -= sg * 14; }        // изолированная
      // проходная: впереди на своей и соседних вертикалях нет чужих пешек (чужой ряд back — это наш 7 − back)
      if (7 - back[h] > r || 7 - back[h - 1] > r || 7 - back[h + 1] > r) continue;
      const stop = sq + (c ? -16 : 16), goal = (c ? 0 : 112) + f, foe = pos.kings[o], own = pos.kings[c];
      mg += sg * PASS_MID[r];
      eg += sg * (PASS_END[r] + (dist(foe, stop) * 5 - dist(own, stop) * 3) * Math.max(1, r - 1));
      // правило квадрата: у соперника только король и пешки, и король не успевает за пешкой
      if (!npm[o]) {
        const way = Math.min(5, 7 - r), late = pos.turn === (c ? 16 : WHITE) ? 0 : 1;
        if (dist(foe, goal) - late > way && !(dist(own, goal) + dist(own, sq) === 7 - r && (own & 7) === f)) eg += sg * (350 + r * 20);
      }
    }

    for (let k = 0; k < nr; k++) {
      const sq = rooks[k], c = b[sq] & WHITE ? 0 : 1, sg = c ? -1 : 1, f = sq & 7;
      if (cnt[(c << 4) + f + 1]) continue;
      const open = !cnt[(c ^ 1) * 16 + f + 1];
      mg += sg * (open ? 22 : 12); eg += sg * (open ? 12 : 8);
    }

    // прикрытие короля: пешки перед ним, пока на доске есть кому нападать
    for (let c = 0; c < 2; c++) {
      if (npm[c ^ 1] < 1400) continue;
      const k = pos.kings[c], f = k & 7, r = c ? 7 - (k >> 4) : k >> 4;
      if (r > 2) continue;
      let s = 0;
      for (let g = Math.max(0, f - 1); g <= Math.min(7, f + 1); g++) {
        const i = (c << 4) + g + 1, d = back[i] - r;
        s += !cnt[i] ? -14 : d === 1 ? 10 : d === 2 ? 5 : -4;
      }
      mg += c ? -s : s;
    }

    const w = Math.max(0, Math.min(1, (npm[0] + npm[1] - 800) / 4600));   // 1 — середина игры, 0 — эндшпиль
    let score = mg * w + eg * (1 - w);

    const c = score > 0 ? 0 : 1, o = c ^ 1;   // c — сильнейшая сторона
    if (!num[c]) {
      // без пешек легкой фигуры или двух коней для мата не хватает: почти ничья
      const edgeOf = npm[c] - npm[o];
      if (edgeOf <= 330 || (npm[c] === 640 && knights[c] === 2)) score /= 8;
    }
    if (!num[o] && !npm[o] && npm[c] >= 500) {
      // голый король: гнать его к краю и подводить своего
      const foe = pos.kings[o], own = pos.kings[c];
      let mop = edge(foe) * 14 + (14 - steps(foe, own)) * 6;
      // слон и конь матуют только в углу цвета слона
      if (npm[c] === 650 && knights[c] === 1 && !num[c]) {
        const dark = ((bishopSq[c] >> 4) + bishopSq[c]) % 2 === 0;
        mop += (7 - Math.min(dist(foe, dark ? 0 : 7), dist(foe, dark ? 119 : 112))) * 25;
      }
      score += c ? -mop : mop;
    }
    score = Math.trunc(score);   // не round: он округляет плюс и минус по-разному
    return (pos.turn === WHITE ? score : -score) + TEMPO;
  }
  const TEMPO = 8;   // право хода чего-то стоит

  /* ---------------------------------------------------------------------- */
  /*  Ключи позиций (Зобрист) и таблица перестановок.                        */
  /* ---------------------------------------------------------------------- */
  const FL = LC.FLAGS;
  let seed = 0x2545f491;
  const rnd32 = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed | 0; };
  const table = n => { const a = [new Int32Array(n), new Int32Array(n)]; for (let i = 0; i < n; i++) { a[0][i] = rnd32(); a[1][i] = rnd32(); } return a; };
  const Z = table(32 * 128), ZC = table(16), ZE = table(8), ZT = table(1);

  const TT_BITS = 18, TT_SIZE = 1 << TT_BITS;
  const EXACT = 1, LOWER = 2, UPPER = 3;
  class Table {
    constructor() {
      this.key = new Int32Array(TT_SIZE); this.score = new Int32Array(TT_SIZE);
      this.move = new Int32Array(TT_SIZE); this.depth = new Int8Array(TT_SIZE); this.flag = new Uint8Array(TT_SIZE);
      this.busy = false;
    }
  }
  let shared = null;
  /** Таблица на время поиска: общая, а если ею занят другой поиск в этом же потоке — своя. */
  function takeTable() {
    if (!shared) shared = new Table();
    const t = shared.busy ? new Table() : shared;
    t.flag.fill(0); t.busy = true;
    return t;
  }

  const code = m => m.from | m.to << 7 | m.promo << 14;
  const MAX_PLY = 80;

  class Search {
    constructor(pos, opts) {
      this.pos = pos.clone();
      this.timeMs = opts.timeMs || 1000;
      this.maxDepth = opts.depth || 3;
      this.nodes = 0;
      this.killers = [];
      this.history = new Int32Array(128 * 128);
      this.aborted = false;
      this.tt = takeTable();
      // ключи позиций партии и текущего варианта — для повторений
      const past = opts.past || [];
      this.k1 = new Int32Array(past.length + 256); this.k2 = new Int32Array(past.length + 256);
      this.n = 0;
      for (const fen of past) { this.hash(new LC.Position(fen)); this.n++; }
      this.hash(this.pos);
    }

    done() { this.tt.busy = false; }

    /** Ключ позиции с нуля — в ячейку this.n. */
    hash(pos) {
      let a = 0, c = 0;
      for (let sq = 0; sq < 120; sq++) {
        if (sq & 0x88) { sq += 7; continue; }
        const p = pos.board[sq];
        if (p) { a ^= Z[0][p << 7 | sq]; c ^= Z[1][p << 7 | sq]; }
      }
      a ^= ZC[0][pos.castling]; c ^= ZC[1][pos.castling];
      if (pos.turn !== WHITE) { a ^= ZT[0][0]; c ^= ZT[1][0]; }
      if (pos.ep >= 0 && pos.epCapturable()) { a ^= ZE[0][pos.ep & 7]; c ^= ZE[1][pos.ep & 7]; }
      this.k1[this.n] = a; this.k2[this.n] = c;
    }

    make(m) {
      const pos = this.pos, us = pos.turn, piece = pos.board[m.from];
      let a = this.k1[this.n] ^ ZC[0][pos.castling] ^ ZT[0][0], c = this.k2[this.n] ^ ZC[1][pos.castling] ^ ZT[1][0];
      const x = i => { a ^= Z[0][i]; c ^= Z[1][i]; };
      if (pos.ep >= 0 && pos.epCapturable()) { a ^= ZE[0][pos.ep & 7]; c ^= ZE[1][pos.ep & 7]; }
      x(piece << 7 | m.from);
      x((m.promo ? us | m.promo : piece) << 7 | m.to);
      if (m.captured) x(m.captured << 7 | (m.flags & FL.EP ? m.to + (us === WHITE ? -16 : 16) : m.to));
      if (m.flags & FL.KCASTLE) { x((us | ROOK) << 7 | (m.to + 1)); x((us | ROOK) << 7 | (m.to - 1)); }
      if (m.flags & FL.QCASTLE) { x((us | ROOK) << 7 | (m.to - 2)); x((us | ROOK) << 7 | (m.to + 1)); }
      pos.make(m);
      a ^= ZC[0][pos.castling]; c ^= ZC[1][pos.castling];
      if (pos.ep >= 0 && pos.epCapturable()) { a ^= ZE[0][pos.ep & 7]; c ^= ZE[1][pos.ep & 7]; }
      this.n++; this.k1[this.n] = a; this.k2[this.n] = c;
    }
    unmake() { this.n--; this.pos.unmake(); }

    /** Позиция уже была в партии или в этом варианте: дальше ходить по кругу — ничья. */
    repeated() {
      const n = this.n, a = this.k1[n], c = this.k2[n], end = Math.max(0, n - this.pos.half);
      for (let i = n - 4; i >= end; i -= 2) if (this.k1[i] === a && this.k2[i] === c) return true;
      return false;
    }

    order(moves, ply, best) {
      const k = this.killers[ply] || [];
      for (const m of moves) {
        let s = 0;
        if (best && code(m) === best) s = 1e7;
        else if (m.captured) s = 1e6 + VAL[m.captured & 7] * 10 - VAL[m.piece & 7] / 10;
        else if (m.promo) s = m.promo === QUEEN ? 9e5 : -1;
        else if (k[0] && k[0].from === m.from && k[0].to === m.to) s = 8e5;
        else if (k[1] && k[1].from === m.from && k[1].to === m.to) s = 7e5;
        else s = Math.min(6e5, this.history[m.from * 128 + m.to]);
        m._s = s;
      }
      moves.sort((a, c) => c._s - a._s);
      return moves;
    }

    checkTime() {
      if ((++this.nodes & 2047) === 0 && performance.now() > this.deadline) this.aborted = true;
      if (this.aborted) throw ABORT;
    }

    /** Доигрывание взятий, чтобы не оценивать позицию посреди размена. */
    quiesce(alpha, beta, ply) {
      this.checkTime();
      const pos = this.pos;
      const stand = evaluate(pos);
      let best = stand;
      if (stand >= beta || ply > MAX_PLY) return stand;
      if (stand > alpha) alpha = stand;
      const moves = this.order(pos.genMoves([], true), MAX_PLY + 1, 0);
      const ki = pos.turn === WHITE ? 0 : 1;
      for (const m of moves) {
        if (m.promo && m.promo !== QUEEN) continue;
        if (m.captured && stand + VAL[m.captured & 7] + 200 < alpha && !m.promo) continue; // отсечение по дельте
        pos.make(m);
        if (pos.attacked(pos.kings[ki], pos.turn)) { pos.unmake(); continue; }
        const sc = -this.quiesce(-beta, -alpha, ply + 1);
        pos.unmake();
        if (sc > best) best = sc;
        if (sc >= beta) return sc;
        if (sc > alpha) alpha = sc;
      }
      return best;
    }

    negamax(depth, alpha, beta, ply, canNull) {
      const pos = this.pos;
      if (pos.half >= 100 || this.repeated()) return 0;
      const inCheck = pos.inCheck();
      if (inCheck) depth++;
      if (depth <= 0) return this.quiesce(alpha, beta, ply);
      this.checkTime();
      if (ply >= MAX_PLY) return evaluate(pos);
      // мат короче уже найденного здесь не поставить
      alpha = Math.max(alpha, -MATE + ply); beta = Math.min(beta, MATE - ply - 1);
      if (alpha >= beta) return alpha;

      // эту позицию уже считали (в неё пришли другим порядком ходов)
      const tt = this.tt, slot = this.k1[this.n] & (TT_SIZE - 1), key = this.k2[this.n];
      let hashMove = 0;
      if (tt.flag[slot] && tt.key[slot] === key) {
        hashMove = tt.move[slot];
        if (tt.depth[slot] >= depth) {
          let sc = tt.score[slot];
          if (sc > MATE - 200) sc -= ply; else if (sc < -MATE + 200) sc += ply;   // мат — от этой позиции
          const f = tt.flag[slot];
          if (f === EXACT || (f === LOWER && sc >= beta) || (f === UPPER && sc <= alpha)) return sc;
        }
      }

      const pv = beta - alpha > 1;
      if (!inCheck && !pv && Math.abs(beta) < MATE - 200) {
        const ev = evaluate(pos);
        const pieces = npm[pos.turn === WHITE ? 0 : 1];   // без фигур возможен цугцванг: пропуск хода обманет
        if (pieces && depth <= 3 && ev - 120 * depth >= beta) return ev;
        // пропуск хода: если и так всё хорошо, позиция слишком хороша — соперник её не допустит
        if (pieces && canNull && depth >= 3 && ev >= beta) {
          const ep = pos.ep, half = pos.half;
          let a = this.k1[this.n] ^ ZT[0][0], c = this.k2[this.n] ^ ZT[1][0];
          if (ep >= 0 && pos.epCapturable()) { a ^= ZE[0][ep & 7]; c ^= ZE[1][ep & 7]; }
          pos.turn ^= 24; pos.ep = -1; pos.half = 0;
          this.n++; this.k1[this.n] = a; this.k2[this.n] = c;
          let sc;
          try { sc = -this.negamax(depth - 3 - (depth > 6 ? 1 : 0), -beta, -beta + 1, ply + 1, false); }
          finally { this.n--; pos.turn ^= 24; pos.ep = ep; pos.half = half; }
          if (sc >= beta) return sc > MATE - 200 ? beta : sc;
        }
      }

      const moves = this.order(pos.genMoves([], false), ply, hashMove);
      const ki = pos.turn === WHITE ? 0 : 1, alpha0 = alpha;
      let legal = 0, best = -MATE * 2, bestMove = 0;
      for (const m of moves) {
        this.make(m);
        if (pos.attacked(pos.kings[ki], pos.turn)) { this.unmake(); continue; }
        legal++;
        const quiet = !m.captured && !m.promo;
        let sc;
        if (legal === 1) sc = -this.negamax(depth - 1, -beta, -alpha, ply + 1, true);
        else {
          // поздние тихие ходы — мельче и с узким окном; если ход вдруг хорош, пересчитать как следует
          let cut = 0;
          if (quiet && !inCheck && depth >= 3 && legal > 4 && m._s < 7e5) cut = legal > 14 && depth > 5 ? 2 : 1;
          sc = -this.negamax(depth - 1 - cut, -alpha - 1, -alpha, ply + 1, true);
          if (cut && sc > alpha) sc = -this.negamax(depth - 1, -alpha - 1, -alpha, ply + 1, true);
          if (sc > alpha && sc < beta) sc = -this.negamax(depth - 1, -beta, -alpha, ply + 1, true);
        }
        this.unmake();
        if (sc > best) { best = sc; if (sc > alpha0) bestMove = code(m); }
        if (sc >= beta) {
          if (quiet) {
            const k = this.killers[ply] || (this.killers[ply] = []);
            if (!k[0] || k[0].from !== m.from || k[0].to !== m.to) { k[1] = k[0]; k[0] = m; }
            this.history[m.from * 128 + m.to] += depth * depth;
          }
          break;
        }
        if (sc > alpha) alpha = sc;
      }
      if (!legal) return inCheck ? -MATE + ply : 0;
      let keep = best;
      if (keep > MATE - 200) keep += ply; else if (keep < -MATE + 200) keep -= ply;
      tt.key[slot] = key; tt.score[slot] = keep; tt.depth[slot] = depth; tt.move[slot] = bestMove || hashMove;
      tt.flag[slot] = best >= beta ? LOWER : best > alpha0 ? EXACT : UPPER;
      return best;
    }
  }
  const ABORT = { abort: true };

  const tick = () => new Promise(r => setTimeout(r, 0));

  /** Ход без раздумий: единственный возможный или из дебютной книги; null — надо считать. */
  function instant(pos, legal, opts) {
    if (legal.length === 1) return legal[0];
    const san = opts.book ? opts.book(pos) : null;
    return san ? pos.moveFromSan(san, legal) : null;
  }

  /**
   * Найти ход. opts: { depth, timeMs, noise (сантипешки случайности), endgame — на сколько полуходов
   * глубже считать в эндшпиле, book (fn pos => SAN|null),
   * past — FEN прежних позиций партии по порядку (чтобы видеть повторения) }.
   * Возвращает объект хода из pos.legalMoves().
   */
  async function think(pos, opts) {
    opts = opts || {};
    const legal = pos.legalMoves();
    if (!legal.length) return null;
    const now = instant(pos, legal, opts);
    if (now) return now;
    // в эндшпиле фигур мало, а считать нужно дальше: иначе лишнюю пешку или ладью не реализовать
    evaluate(pos);
    if (opts.endgame && npm[0] + npm[1] <= 2000) opts = Object.assign({}, opts, { depth: opts.depth + opts.endgame });
    return (await rootSearch(pos, legal, opts)).best.m;
  }

  /** Прежние позиции партии после последнего взятия или хода пешкой: только они и могут повториться. */
  function past(game) {
    const out = [];
    for (let i = Math.max(0, game.ply - game.pos.half); i < game.ply; i++) out.push(game.fenAt(i));
    return out;
  }

  /**
   * Оценить позицию: { cp, mate, depth, best, cancelled }.
   * cp — сантипешки с точки зрения белых (+ — лучше белым); mate — мат в N ходов
   * (+ — ставят белые, − — чёрные, 0 — мата не видно); best — лучший ход (uci).
   * opts: { timeMs, depth, cancel: () => bool — прервать, если позиция уже не нужна }.
   */
  async function analyse(pos, opts) {
    opts = Object.assign({ timeMs: 700, depth: 12, yieldMs: 25 }, opts, { noise: 0, book: null });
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
    s.order(rootMoves.map(r => r.m), 0, 0);
    rootMoves.sort((a, b) => b.m._s - a.m._s);
    let best = rootMoves[0], done = 0, cancelled = false, lastYield = start;

    for (let depth = 1; depth <= s.maxDepth; depth++) {
      let alpha = -MATE * 2, iterBest = null;
      try {
        for (const r of rootMoves) {
          s.make(r.m);
          // без случайности остальным ходам хватает узкого окна: лучше ли они первого
          let sc = noise || !iterBest ? 0 : -s.negamax(depth - 1, -alpha - 1, -alpha, 1, true);
          if (noise || !iterBest || sc > alpha) sc = -s.negamax(depth - 1, -MATE * 2, -alpha + Math.abs(noise) * 2 + 1, 1, true);
          s.unmake();
          r.score = sc;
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
        if (e !== ABORT) { s.done(); throw e; }
        // первым считался прежний лучший ход: если его успели, итог глубже и ему можно верить
        if (iterBest && !cancelled) best = iterBest;
        break;
      }
      best = iterBest || best; done = depth;
      rootMoves.sort((a, b) => (b.score + b.noise) - (a.score + a.noise));
      if (Math.abs(best.score) > MATE - 100) break;
      if (performance.now() - start > s.timeMs * 0.45) break;
    }
    s.done();
    return { best, depth: done, cancelled };
  }

  /** Уровни сложности. «Мастер» считает, пока есть время, остальные — на заданную глубину. */
  const LEVELS = [
    { name: 'Новичок', depth: 1, endgame: 0, timeMs: 300, noise: 180, bookChance: 0.5 },
    { name: 'Любитель', depth: 2, endgame: 0, timeMs: 500, noise: 70, bookChance: 0.8 },
    { name: 'Клубный', depth: 3, endgame: 2, timeMs: 1000, noise: 25, bookChance: 1 },
    { name: 'Сильный', depth: 5, endgame: 3, timeMs: 1500, noise: 8, bookChance: 1 },
    { name: 'Мастер', depth: 40, endgame: 0, timeMs: 2500, noise: 0, bookChance: 1 }
  ];

  LC.AI = { think, instant, past, analyse, evaluate, LEVELS, MATE };
})(typeof window !== 'undefined' ? window : globalThis);
