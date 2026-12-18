/* ==========================================================================
 *  Живые шахматы — движок правил (ходы, шах/мат, FEN, SAN).
 *  Доска в формате 0x88: индекс = ряд*16 + вертикаль; a1 = 0, h1 = 7, a8 = 112.
 *  Фигура кодируется числом: цвет (8 — белые, 16 — чёрные) | тип (1..6).
 * ========================================================================== */
(function (root) {
  'use strict';

  const PAWN = 1, KNIGHT = 2, BISHOP = 3, ROOK = 4, QUEEN = 5, KING = 6;
  const WHITE = 8, BLACK = 16;
  const F = { CAPTURE: 1, EP: 2, KCASTLE: 4, QCASTLE: 8, PROMO: 16, BIG: 32 };
  const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  const N_OFF = [33, 31, 18, 14, -33, -31, -18, -14];
  const B_OFF = [17, 15, -17, -15];
  const R_OFF = [16, 1, -16, -1];
  const K_OFF = [17, 16, 15, 1, -17, -16, -15, -1];
  const TYPE_CH = ' pnbrqk';
  const CH_TYPE = { p: PAWN, n: KNIGHT, b: BISHOP, r: ROOK, q: QUEEN, k: KING };

  // Маски прав рокировки: биты 1=K, 2=Q (белые), 4=k, 8=q (чёрные)
  const CMASK = new Uint8Array(128).fill(15);
  CMASK[0] = 13; CMASK[7] = 14; CMASK[4] = 12;
  CMASK[112] = 7; CMASK[119] = 11; CMASK[116] = 3;

  function sqName(sq) { return String.fromCharCode(97 + (sq & 7)) + ((sq >> 4) + 1); }
  function sqIndex(name) {
    if (typeof name === 'number') return name;
    if (!name || name.length < 2) return -1;
    const f = name.charCodeAt(0) - 97, r = name.charCodeAt(1) - 49;
    return (f < 0 || f > 7 || r < 0 || r > 7) ? -1 : r * 16 + f;
  }
  function mk(from, to, piece, captured, flags, promo) {
    return { from, to, piece, captured: captured || 0, flags: flags || 0, promo: promo || 0 };
  }
  function pieceInfo(p) {
    if (!p) return null;
    return { type: TYPE_CH[p & 7], color: (p & WHITE) ? 'w' : 'b' };
  }
  function uci(m) { return sqName(m.from) + sqName(m.to) + (m.promo ? TYPE_CH[m.promo] : ''); }

  class Position {
    constructor(fen) {
      this.board = new Int8Array(128);
      this.kings = [-1, -1];
      this.hist = [];
      this.load(fen || START_FEN);
    }

    clone() {
      const p = Object.create(Position.prototype);
      p.board = new Int8Array(this.board);
      p.kings = this.kings.slice();
      p.hist = [];
      p.turn = this.turn; p.castling = this.castling; p.ep = this.ep;
      p.half = this.half; p.full = this.full;
      return p;
    }

    load(fen) {
      const parts = String(fen).trim().split(/\s+/);
      const b = this.board; b.fill(0);
      this.kings = [-1, -1];
      let r = 7, f = 0;
      for (const ch of parts[0]) {
        if (ch === '/') { r--; f = 0; continue; }
        if (ch >= '1' && ch <= '8') { f += +ch; continue; }
        const t = CH_TYPE[ch.toLowerCase()];
        if (!t || r < 0 || f > 7) throw new Error('Неверный FEN: ' + fen);
        const c = ch === ch.toUpperCase() ? WHITE : BLACK;
        const sq = r * 16 + f;
        b[sq] = c | t;
        if (t === KING) this.kings[c === WHITE ? 0 : 1] = sq;
        f++;
      }
      if (this.kings[0] < 0 || this.kings[1] < 0) throw new Error('В позиции нет короля: ' + fen);
      this.turn = parts[1] === 'b' ? BLACK : WHITE;
      const cs = parts[2] || '-';
      let c = 0;
      if (cs.includes('K') && b[4] === (WHITE | KING) && b[7] === (WHITE | ROOK)) c |= 1;
      if (cs.includes('Q') && b[4] === (WHITE | KING) && b[0] === (WHITE | ROOK)) c |= 2;
      if (cs.includes('k') && b[116] === (BLACK | KING) && b[119] === (BLACK | ROOK)) c |= 4;
      if (cs.includes('q') && b[116] === (BLACK | KING) && b[112] === (BLACK | ROOK)) c |= 8;
      this.castling = c;
      this.ep = parts[3] && parts[3] !== '-' ? sqIndex(parts[3]) : -1;
      this.half = parseInt(parts[4], 10) || 0;
      this.full = parseInt(parts[5], 10) || 1;
      this.hist = [];
      return this;
    }

    fen() {
      let s = '';
      for (let r = 7; r >= 0; r--) {
        let empty = 0;
        for (let f = 0; f < 8; f++) {
          const p = this.board[r * 16 + f];
          if (!p) { empty++; continue; }
          if (empty) { s += empty; empty = 0; }
          const ch = TYPE_CH[p & 7];
          s += (p & WHITE) ? ch.toUpperCase() : ch;
        }
        if (empty) s += empty;
        if (r) s += '/';
      }
      let cs = '';
      if (this.castling & 1) cs += 'K';
      if (this.castling & 2) cs += 'Q';
      if (this.castling & 4) cs += 'k';
      if (this.castling & 8) cs += 'q';
      return s + ' ' + (this.turn === WHITE ? 'w' : 'b') + ' ' + (cs || '-') + ' ' +
        (this.ep >= 0 ? sqName(this.ep) : '-') + ' ' + this.half + ' ' + this.full;
    }

    /** Ключ позиции без счётчиков — для повторений и дебютной книги. */
    key() {
      const parts = this.fen().split(' ');
      const ep = (this.ep >= 0 && this.epCapturable()) ? parts[3] : '-';
      return parts[0] + ' ' + parts[1] + ' ' + parts[2] + ' ' + ep;
    }

    epCapturable() {
      const pawn = this.turn | PAWN, dir = this.turn === WHITE ? -16 : 16;
      const a = this.ep + dir - 1, c = this.ep + dir + 1;
      return (!(a & 0x88) && this.board[a] === pawn) || (!(c & 0x88) && this.board[c] === pawn);
    }

    get(sq) { const i = sqIndex(sq); return i < 0 ? 0 : this.board[i]; }
    pieceAt(sq) { return pieceInfo(this.get(sq)); }
    turnColor() { return this.turn === WHITE ? 'w' : 'b'; }

    /** Атакована ли клетка sq фигурами цвета by. */
    attacked(sq, by) {
      const b = this.board;
      let t;
      if (by === WHITE) {
        t = sq - 15; if (!(t & 0x88) && b[t] === (WHITE | PAWN)) return true;
        t = sq - 17; if (!(t & 0x88) && b[t] === (WHITE | PAWN)) return true;
      } else {
        t = sq + 15; if (!(t & 0x88) && b[t] === (BLACK | PAWN)) return true;
        t = sq + 17; if (!(t & 0x88) && b[t] === (BLACK | PAWN)) return true;
      }
      const kn = by | KNIGHT, kg = by | KING;
      for (let i = 0; i < 8; i++) {
        t = sq + N_OFF[i]; if (!(t & 0x88) && b[t] === kn) return true;
        t = sq + K_OFF[i]; if (!(t & 0x88) && b[t] === kg) return true;
      }
      const bi = by | BISHOP, ro = by | ROOK, qu = by | QUEEN;
      for (let i = 0; i < 4; i++) {
        let d = B_OFF[i]; t = sq + d;
        while (!(t & 0x88)) { const p = b[t]; if (p) { if (p === bi || p === qu) return true; break; } t += d; }
        d = R_OFF[i]; t = sq + d;
        while (!(t & 0x88)) { const p = b[t]; if (p) { if (p === ro || p === qu) return true; break; } t += d; }
      }
      return false;
    }

    /** Клетки фигур цвета by, которые бьют клетку sq (например, кто шахует короля). */
    attackers(sq, by) {
      const b = this.board, out = [];
      let t;
      const pw = by | PAWN;
      for (const d of by === WHITE ? [-15, -17] : [15, 17]) { t = sq + d; if (!(t & 0x88) && b[t] === pw) out.push(t); }
      const kn = by | KNIGHT, kg = by | KING;
      for (let i = 0; i < 8; i++) {
        t = sq + N_OFF[i]; if (!(t & 0x88) && b[t] === kn) out.push(t);
        t = sq + K_OFF[i]; if (!(t & 0x88) && b[t] === kg) out.push(t);
      }
      const bi = by | BISHOP, ro = by | ROOK, qu = by | QUEEN;
      for (let i = 0; i < 4; i++) {
        let d = B_OFF[i]; t = sq + d;
        while (!(t & 0x88)) { const p = b[t]; if (p) { if (p === bi || p === qu) out.push(t); break; } t += d; }
        d = R_OFF[i]; t = sq + d;
        while (!(t & 0x88)) { const p = b[t]; if (p) { if (p === ro || p === qu) out.push(t); break; } t += d; }
      }
      return out;
    }
    /** Клетки фигур, которые шахуют короля стороны, чья очередь. */
    checkers() { return this.attackers(this.kings[this.turn === WHITE ? 0 : 1], this.turn ^ 24); }

    inCheck(color) {
      const c = color || this.turn;
      return this.attacked(this.kings[c === WHITE ? 0 : 1], c ^ 24);
    }

    /** Псевдолегальные ходы (без проверки на оставленный под шахом король). */
    genMoves(list, capturesOnly) {
      const b = this.board, us = this.turn, them = us ^ 24;
      for (let sq = 0; sq < 120; sq++) {
        if (sq & 0x88) { sq += 7; continue; }
        const p = b[sq];
        if (!p || !(p & us)) continue;
        const t = p & 7;
        if (t === PAWN) {
          const dir = us === WHITE ? 16 : -16;
          const startRank = us === WHITE ? 1 : 6, lastRank = us === WHITE ? 7 : 0;
          const to = sq + dir;
          if (!(to & 0x88) && !b[to]) {
            if ((to >> 4) === lastRank) this._promo(list, sq, to, p, 0, 0);
            else if (!capturesOnly) {
              list.push(mk(sq, to, p));
              const to2 = to + dir;
              if ((sq >> 4) === startRank && !b[to2]) list.push(mk(sq, to2, p, 0, F.BIG));
            }
          }
          for (let k = -1; k <= 1; k += 2) {
            const c = to + k;
            if (c & 0x88) continue;
            if (b[c] && (b[c] & them)) {
              if ((c >> 4) === lastRank) this._promo(list, sq, c, p, b[c], F.CAPTURE);
              else list.push(mk(sq, c, p, b[c], F.CAPTURE));
            } else if (c === this.ep) {
              list.push(mk(sq, c, p, them | PAWN, F.CAPTURE | F.EP));
            }
          }
        } else if (t === KNIGHT || t === KING) {
          const offs = t === KNIGHT ? N_OFF : K_OFF;
          for (let i = 0; i < 8; i++) {
            const to = sq + offs[i];
            if (to & 0x88) continue;
            const q = b[to];
            if (!q) { if (!capturesOnly) list.push(mk(sq, to, p)); }
            else if (q & them) list.push(mk(sq, to, p, q, F.CAPTURE));
          }
          if (t === KING && !capturesOnly && this.castling) this._castles(list, sq, p);
        } else {
          const offs = t === BISHOP ? B_OFF : t === ROOK ? R_OFF : K_OFF;
          for (let i = 0; i < offs.length; i++) {
            const d = offs[i];
            let to = sq + d;
            while (!(to & 0x88)) {
              const q = b[to];
              if (!q) { if (!capturesOnly) list.push(mk(sq, to, p)); }
              else { if (q & them) list.push(mk(sq, to, p, q, F.CAPTURE)); break; }
              to += d;
            }
          }
        }
      }
      return list;
    }

    _promo(list, from, to, p, cap, flags) {
      for (const pr of [QUEEN, KNIGHT, ROOK, BISHOP]) list.push(mk(from, to, p, cap, flags | F.PROMO, pr));
    }

    _castles(list, sq, p) {
      const b = this.board, us = this.turn, them = us ^ 24;
      const base = us === WHITE ? 0 : 112;
      if (sq !== base + 4) return;
      const kBit = us === WHITE ? 1 : 4, qBit = us === WHITE ? 2 : 8;
      if ((this.castling & kBit) && !b[base + 5] && !b[base + 6] && b[base + 7] === (us | ROOK) &&
        !this.attacked(base + 4, them) && !this.attacked(base + 5, them) && !this.attacked(base + 6, them)) {
        list.push(mk(sq, base + 6, p, 0, F.KCASTLE));
      }
      if ((this.castling & qBit) && !b[base + 3] && !b[base + 2] && !b[base + 1] && b[base] === (us | ROOK) &&
        !this.attacked(base + 4, them) && !this.attacked(base + 3, them) && !this.attacked(base + 2, them)) {
        list.push(mk(sq, base + 2, p, 0, F.QCASTLE));
      }
    }

    make(m) {
      const b = this.board, us = this.turn;
      this.hist.push({ m, castling: this.castling, ep: this.ep, half: this.half });
      const piece = b[m.from];
      b[m.to] = m.promo ? (us | m.promo) : piece;
      b[m.from] = 0;
      if (m.flags & F.EP) b[m.to + (us === WHITE ? -16 : 16)] = 0;
      if (m.flags & F.KCASTLE) { b[m.to - 1] = b[m.to + 1]; b[m.to + 1] = 0; }
      if (m.flags & F.QCASTLE) { b[m.to + 1] = b[m.to - 2]; b[m.to - 2] = 0; }
      if ((piece & 7) === KING) this.kings[us === WHITE ? 0 : 1] = m.to;
      this.castling &= CMASK[m.from] & CMASK[m.to];
      this.ep = (m.flags & F.BIG) ? (m.from + m.to) >> 1 : -1;
      this.half = ((piece & 7) === PAWN || m.captured) ? 0 : this.half + 1;
      if (us === BLACK) this.full++;
      this.turn = us ^ 24;
    }

    unmake() {
      const h = this.hist.pop();
      if (!h) return;
      const m = h.m, b = this.board;
      this.turn ^= 24;
      const us = this.turn;
      if (us === BLACK) this.full--;
      const piece = m.promo ? (us | PAWN) : b[m.to];
      b[m.from] = piece;
      if (m.flags & F.EP) { b[m.to] = 0; b[m.to + (us === WHITE ? -16 : 16)] = m.captured; }
      else b[m.to] = m.captured;
      if (m.flags & F.KCASTLE) { b[m.to + 1] = b[m.to - 1]; b[m.to - 1] = 0; }
      if (m.flags & F.QCASTLE) { b[m.to - 2] = b[m.to + 1]; b[m.to + 1] = 0; }
      if ((piece & 7) === KING) this.kings[us === WHITE ? 0 : 1] = m.from;
      this.castling = h.castling; this.ep = h.ep; this.half = h.half;
    }

    legalMoves() {
      const ps = this.genMoves([], false), out = [], us = this.turn, ki = us === WHITE ? 0 : 1;
      for (let i = 0; i < ps.length; i++) {
        this.make(ps[i]);
        if (!this.attacked(this.kings[ki], this.turn)) out.push(ps[i]);
        this.unmake();
      }
      return out;
    }

    /** Ходы фигуры на клетке sq, даже если сейчас очередь соперника: тогда ход как будто передан ей
     *  (взятие на проходе остаётся только у той стороны, чья очередь). */
    movesOf(sq) {
      const p = this.board[sq];
      if (!p) return [];
      let pos = this;
      if (!(p & this.turn)) { pos = this.clone(); pos.turn ^= 24; pos.ep = -1; }
      return pos.legalMoves().filter(m => m.from === sq);
    }

    hasLegalMove() {
      const ps = this.genMoves([], false), ki = this.turn === WHITE ? 0 : 1;
      for (let i = 0; i < ps.length; i++) {
        this.make(ps[i]);
        const ok = !this.attacked(this.kings[ki], this.turn);
        this.unmake();
        if (ok) return true;
      }
      return false;
    }

    isCheckmate() { return this.inCheck() && !this.hasLegalMove(); }
    isStalemate() { return !this.inCheck() && !this.hasLegalMove(); }

    isInsufficient() {
      const minors = [];
      for (let sq = 0; sq < 120; sq++) {
        if (sq & 0x88) { sq += 7; continue; }
        const p = this.board[sq];
        if (!p) continue;
        const t = p & 7;
        if (t === KING) continue;
        if (t === PAWN || t === ROOK || t === QUEEN) return false;
        minors.push({ t, shade: ((sq >> 4) + (sq & 7)) & 1 });
      }
      if (minors.length <= 1) return true;
      if (minors.every(x => x.t === BISHOP)) return minors.every(x => x.shade === minors[0].shade);
      return false;
    }

    /** Ход в стандартной алгебраической нотации (SAN). */
    san(m, legal) {
      legal = legal || this.legalMoves();
      let s;
      if (m.flags & F.KCASTLE) s = 'O-O';
      else if (m.flags & F.QCASTLE) s = 'O-O-O';
      else {
        const t = m.piece & 7;
        if (t === PAWN) {
          s = (m.flags & F.CAPTURE) ? sqName(m.from)[0] + 'x' + sqName(m.to) : sqName(m.to);
          if (m.promo) s += '=' + TYPE_CH[m.promo].toUpperCase();
        } else {
          s = TYPE_CH[t].toUpperCase();
          const amb = legal.filter(o => o.piece === m.piece && o.to === m.to && o.from !== m.from);
          if (amb.length) {
            const sameFile = amb.some(o => (o.from & 7) === (m.from & 7));
            const sameRank = amb.some(o => (o.from >> 4) === (m.from >> 4));
            if (!sameFile) s += sqName(m.from)[0];
            else if (!sameRank) s += sqName(m.from)[1];
            else s += sqName(m.from);
          }
          if (m.flags & F.CAPTURE) s += 'x';
          s += sqName(m.to);
        }
      }
      this.make(m);
      if (this.inCheck()) s += this.hasLegalMove() ? '+' : '#';
      this.unmake();
      return s;
    }

    /** Найти легальный ход по SAN (терпимо к вариантам записи) или UCI. */
    moveFromSan(text, legal) {
      legal = legal || this.legalMoves();
      let s = String(text).trim().replace(/[!?+#]+/g, '').replace(/e\.?p\.?$/i, '');
      if (/^[0oO]-[0oO]-[0oO]$/.test(s)) return legal.find(m => m.flags & F.QCASTLE) || null;
      if (/^[0oO]-[0oO]$/.test(s)) return legal.find(m => m.flags & F.KCASTLE) || null;
      const m = /^([NBRQK])?([a-h])?([1-8])?[x:-]?([a-h][1-8])(?:=?([NBRQnbrq]))?$/.exec(s);
      if (!m) return this.moveFromUci(s, legal);
      const type = m[1] ? CH_TYPE[m[1].toLowerCase()] : PAWN;
      const to = sqIndex(m[4]);
      const ff = m[2] ? m[2].charCodeAt(0) - 97 : -1;
      const fr = m[3] ? +m[3] - 1 : -1;
      const promo = m[5] ? CH_TYPE[m[5].toLowerCase()] : 0;
      const c = legal.filter(mv => (mv.piece & 7) === type && mv.to === to &&
        (ff < 0 || (mv.from & 7) === ff) && (fr < 0 || (mv.from >> 4) === fr) &&
        (promo ? mv.promo === promo : (!mv.promo || mv.promo === QUEEN)));
      if (c.length === 1) return c[0];
      if (!c.length && !m[1]) return this.moveFromUci(s, legal);
      return null;
    }

    moveFromUci(s, legal) {
      const m = /^([a-h][1-8])-?([a-h][1-8])([nbrqNBRQ])?$/.exec(String(s).trim());
      if (!m) return null;
      return this.findMove(m[1], m[2], m[3] ? m[3].toLowerCase() : '', legal);
    }

    findMove(from, to, promo, legal) {
      legal = legal || this.legalMoves();
      const f = sqIndex(from), t = sqIndex(to);
      const pr = promo ? (typeof promo === 'number' ? promo : CH_TYPE[promo]) : 0;
      return legal.find(m => m.from === f && m.to === t && (!m.promo || m.promo === (pr || QUEEN))) || null;
    }
  }

  /* ---------------------------------------------------------------------- */
  /*  Партия: история ходов, статус, повторения.                             */
  /* ---------------------------------------------------------------------- */
  class Game {
    constructor(fen) { this.reset(fen); }

    reset(fen) {
      this.startFen = fen || START_FEN;
      this.pos = new Position(this.startFen);
      this.startFen = this.pos.fen();
      this.startKey = this.pos.key();
      this.history = [];          // { move, san, fen, key, comment }
      this.headers = {};
      this.startComment = '';
      this.forced = null;         // { result, reason } — сдача/ничья по соглашению
    }

    get ply() { return this.history.length; }
    fenAt(ply) { return ply <= 0 ? this.startFen : this.history[Math.min(ply, this.history.length) - 1].fen; }
    keyAt(ply) { return ply <= 0 ? this.startKey : this.history[Math.min(ply, this.history.length) - 1].key; }
    positionAt(ply) { return new Position(this.fenAt(ply)); }
    sans() { return this.history.map(h => h.san); }

    /** Сыграть ход: объект хода, SAN/UCI-строка или {from, to, promo}. */
    move(input) {
      const pos = this.pos, legal = pos.legalMoves();
      let m = null;
      if (typeof input === 'string') m = pos.moveFromSan(input, legal);
      else if (input && input.piece !== undefined) {
        m = legal.find(x => x.from === input.from && x.to === input.to && x.promo === input.promo) || null;
      } else if (input) m = pos.findMove(input.from, input.to, input.promo, legal);
      if (!m) return null;
      const san = pos.san(m, legal);
      pos.make(m);
      pos.hist.length = 0;
      const entry = { move: m, san, fen: pos.fen(), key: pos.key(), comment: '' };
      this.history.push(entry);
      this.forced = null;
      return entry;
    }

    truncate(ply) {
      if (ply >= this.history.length) return;
      this.history.length = Math.max(0, ply);
      this.pos = new Position(this.fenAt(this.history.length));
      this.forced = null;
    }

    undo() { if (this.history.length) this.truncate(this.history.length - 1); }

    /** Статус позиции после ply полуходов. */
    status(ply) {
      if (ply === undefined || ply > this.ply) ply = this.ply;
      const pos = ply === this.ply ? this.pos : this.positionAt(ply);
      const check = pos.inCheck();
      const res = { over: false, result: '*', reason: '', check, turn: pos.turnColor() };
      if (ply === this.ply && this.forced) return Object.assign(res, { over: true }, this.forced);
      if (!pos.hasLegalMove()) {
        res.over = true;
        if (check) { res.result = pos.turn === WHITE ? '0-1' : '1-0'; res.reason = 'checkmate'; }
        else { res.result = '1/2-1/2'; res.reason = 'stalemate'; }
        return res;
      }
      if (pos.isInsufficient()) return Object.assign(res, { over: true, result: '1/2-1/2', reason: 'material' });
      if (pos.half >= 100) return Object.assign(res, { over: true, result: '1/2-1/2', reason: 'fifty' });
      const key = this.keyAt(ply);
      let n = 0;
      for (let i = 0; i <= ply; i++) if (this.keyAt(i) === key) n++;
      if (n >= 3) return Object.assign(res, { over: true, result: '1/2-1/2', reason: 'repetition' });
      return res;
    }

    setResult(result, reason) { this.forced = { result, reason }; }
  }

  const REASONS = {
    checkmate: 'мат', stalemate: 'пат', material: 'недостаточно материала',
    fifty: 'правило 50 ходов', repetition: 'троекратное повторение',
    resign: 'сдача', agreement: 'ничья по соглашению', timeout: 'время',
    timeoutMaterial: 'время истекло, но у соперника не хватает фигур для мата'
  };

  /* ---------------------------------------------------------------------- */
  /*  Ходы заранее (премувы): пока ходит соперник, ход назначается по        */
  /*  геометрии фигуры, а проверяется на законность, когда наступит очередь. */
  /* ---------------------------------------------------------------------- */
  const Premove = {
    /** Клетки, куда фигуре на sq можно назначить ход заранее. До премува соперник сделает один ход,
     *  поэтому свои фигуры не уйдут с дороги (луч на них останавливается, но саму клетку можно занять —
     *  если соперник возьмёт там фигуру, её отыграют), а чужие могут уйти (луч идёт сквозь них).
     *  castling — права на рокировку в настоящей позиции. */
    targets(board, sq, castling) {
      const p = board[sq];
      if (!p) return [];
      const t = p & 7, us = p & 24, out = [];
      const own = s => board[s] && (board[s] & us);
      const add = s => { if (!(s & 0x88)) out.push(s); };
      if (t === PAWN) {
        const dir = us === WHITE ? 16 : -16, start = us === WHITE ? 1 : 6;
        const one = sq + dir;
        if (!(one & 0x88) && !own(one)) {
          out.push(one);
          if ((sq >> 4) === start && !own(one + dir)) out.push(one + dir);
        }
        add(one - 1); add(one + 1);
      } else if (t === KNIGHT || t === KING) {
        for (const o of t === KNIGHT ? N_OFF : K_OFF) add(sq + o);
        const base = us === WHITE ? 0 : 112;
        if (t === KING && sq === base + 4) {
          const free = (a, b) => { for (let s = a; s <= b; s++) if (own(s)) return false; return true; };
          if ((castling & (us === WHITE ? 1 : 4)) && board[base + 7] === (us | ROOK) && free(base + 5, base + 6)) out.push(base + 6);
          if ((castling & (us === WHITE ? 2 : 8)) && board[base] === (us | ROOK) && free(base + 1, base + 3)) out.push(base + 2);
        }
      } else {
        for (const d of t === BISHOP ? B_OFF : t === ROOK ? R_OFF : K_OFF) {
          for (let s = sq + d; !(s & 0x88); s += d) { out.push(s); if (own(s)) break; }
        }
      }
      return out;
    },
    /** Доска после хода заранее, как её показывать: фигура переставлена, ладья при рокировке тоже. */
    apply(board, pm) {
      const b = new Int8Array(board), p = b[pm.from];
      if (!p) return b;
      b[pm.from] = 0;
      b[pm.to] = pm.promo ? (p & 24) | pm.promo : p;
      if ((p & 7) === KING && Math.abs(pm.to - pm.from) === 2) {
        const base = pm.from & 0x70, short = pm.to > pm.from;
        const rf = base + (short ? 7 : 0), rt = base + (short ? 5 : 3);
        if (b[rf] === ((p & 24) | ROOK)) { b[rt] = b[rf]; b[rf] = 0; }
      }
      return b;
    },
    /** Превращение при ходе заранее — всегда в ферзя. */
    promo(board, from, to) {
      const p = board[from];
      return p && (p & 7) === PAWN && ((to >> 4) === 7 || (to >> 4) === 0) ? QUEEN : 0;
    }
  };

  root.LC = root.LC || {};
  Object.assign(root.LC, {
    PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING, WHITE, BLACK, FLAGS: F, START_FEN,
    TYPE_CH, CH_TYPE, REASONS,
    sqName, sqIndex, pieceInfo, uci,
    Position, Game, Premove
  });
})(typeof window !== 'undefined' ? window : globalThis);
