/* ==========================================================================
 *  PGN: разбор (много партий, комментарии, варианты пропускаются) и запись.
 * ========================================================================== */
(function (root) {
  'use strict';
  const LC = root.LC;

  const RESULT_RE = /^(1-0|0-1|1\/2-1\/2|\*)$/;
  // тексты ошибок — на языке интерфейса, если модуль переводов загружен
  const msg = (key, v, ru) => (LC.t ? LC.t(key, v) : ru);

  /** Разбирает текст PGN в массив «сырых» партий { headers, moves[], comments[], result }. */
  function parse(text) {
    const games = [];
    const n = text.length;
    let cur = blank(), inMoves = false, depth = 0, i = 0;

    function blank() { return { headers: {}, moves: [], comments: [], result: '*' }; }
    function flush() {
      if (cur.moves.length || Object.keys(cur.headers).length) {
        if (cur.result === '*' && cur.headers.Result) cur.result = cur.headers.Result;
        games.push(cur);
      }
      cur = blank(); inMoves = false; depth = 0;
    }

    while (i < n) {
      const c = text[i];
      if (c === '[' && depth === 0) {
        if (inMoves) flush();
        const end = text.indexOf(']', i);
        const line = text.slice(i + 1, end < 0 ? n : end);
        const m = /^\s*([A-Za-z0-9_]+)\s+"((?:[^"\\]|\\.)*)"/.exec(line);
        if (m) cur.headers[m[1]] = m[2].replace(/\\(["\\])/g, '$1');
        i = end < 0 ? n : end + 1;
        continue;
      }
      if (c === '{') {
        const end = text.indexOf('}', i);
        const com = text.slice(i + 1, end < 0 ? n : end).replace(/\s+/g, ' ').trim();
        if (depth === 0 && com) {
          const k = cur.moves.length;
          cur.comments[k] = cur.comments[k] ? cur.comments[k] + ' ' + com : com;
        }
        i = end < 0 ? n : end + 1;
        continue;
      }
      if (c === ';') { const e = text.indexOf('\n', i); i = e < 0 ? n : e + 1; continue; }
      if (c === '%' && (i === 0 || text[i - 1] === '\n')) { const e = text.indexOf('\n', i); i = e < 0 ? n : e + 1; continue; }
      if (c === '(') { depth++; i++; continue; }
      if (c === ')') { depth = Math.max(0, depth - 1); i++; continue; }
      if (c <= ' ') { i++; continue; }

      let j = i;
      while (j < n && !/[\s{}()\[\];]/.test(text[j])) j++;
      const tok = text.slice(i, j);
      i = j;
      if (depth > 0) continue;
      if (RESULT_RE.test(tok)) { cur.result = tok; flush(); continue; }
      if (/^\$\d+$/.test(tok)) continue;
      const t = tok.replace(/^\d+\.+/, '');
      inMoves = true;
      if (!t || /^\d+\.*$/.test(t)) continue;
      cur.moves.push(t);
    }
    flush();
    return games;
  }

  /** Превращает «сырую» партию в объект LC.Game (с проверкой ходов). */
  function toGame(raw) {
    const fen = raw.headers.FEN || undefined;
    let g;
    try { g = new LC.Game(fen); } catch (e) { g = new LC.Game(); g.error = msg('pgn.badFen', null, 'Неверный FEN в заголовке'); }
    g.headers = Object.assign({}, raw.headers);
    g.startComment = raw.comments[0] || '';
    for (let k = 0; k < raw.moves.length; k++) {
      const e = g.move(raw.moves[k]);
      if (!e) { g.error = msg('pgn.badMove', { san: raw.moves[k], n: k + 1 }, `Недопустимый ход «${raw.moves[k]}» (полуход ${k + 1})`); break; }
      if (raw.comments[k + 1]) e.comment = raw.comments[k + 1];
    }
    const st = g.status();
    if (!st.over && raw.result && raw.result !== '*') g.setResult(raw.result, 'recorded');
    return g;
  }

  function resultOf(game) {
    const st = game.status();
    return st.over ? st.result : (game.headers.Result || '*');
  }

  function esc(v) { return String(v).replace(/\\/g, '\\\\').replace(/"/g, '\\"'); }

  /** Запись партии в PGN. */
  function write(game) {
    const result = resultOf(game);
    const h = Object.assign({
      Event: '?', Site: '?', Date: '????.??.??', Round: '?', White: '?', Black: '?'
    }, game.headers, { Result: result });
    if (game.startFen !== LC.START_FEN) { h.SetUp = '1'; h.FEN = game.startFen; }
    else { delete h.SetUp; delete h.FEN; }
    const order = ['Event', 'Site', 'Date', 'Round', 'White', 'Black', 'Result'];
    const keys = order.concat(Object.keys(h).filter(k => !order.includes(k)));
    let out = keys.filter(k => h[k] !== undefined && h[k] !== '').map(k => `[${k} "${esc(h[k])}"]`).join('\n') + '\n\n';

    const start = new LC.Position(game.startFen);
    let num = start.full, white = start.turn === LC.WHITE;
    const toks = [];
    if (game.startComment) toks.push('{' + game.startComment + '}');
    game.history.forEach((e, idx) => {
      if (white) toks.push(num + '.');
      else if (idx === 0) toks.push(num + '...');
      toks.push(e.san);
      if (e.comment) toks.push('{' + e.comment.replace(/}/g, ')') + '}');
      if (!white) num++;
      white = !white;
    });
    toks.push(result);
    let line = '';
    const lines = [];
    for (const t of toks) {
      if (line && line.length + 1 + t.length > 79) { lines.push(line); line = t; }
      else line = line ? line + ' ' + t : t;
    }
    if (line) lines.push(line);
    return out + lines.join('\n') + '\n';
  }

  /** Короткая запись ходов: «1. e4 e5 2. Nf3». */
  function movetext(sans, startFull, blackFirst) {
    let num = startFull || 1, white = !blackFirst, s = '';
    sans.forEach((m, i) => {
      if (white) s += (s ? ' ' : '') + num + '. ' + m;
      else s += (i === 0 ? num + '... ' : ' ') + m;
      if (!white) num++;
      white = !white;
    });
    return s;
  }

  LC.PGN = { parse, toGame, write, resultOf, movetext };
})(typeof window !== 'undefined' ? window : globalThis);
