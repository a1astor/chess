/* ==========================================================================
 *  Незаконченная партия переживает перезагрузку страницы и закрытие вкладки.
 *  Пишется после каждого хода: в sessionStorage — партия этой вкладки, в localStorage —
 *  последняя партия вообще (её подхватит новая вкладка). Партию по сети хранит LC.Online.
 * ========================================================================== */
(function (root) {
  'use strict';
  const LC = root.LC;
  const KEY = 'livingchess.game', VERSION = 1;
  const KINDS = ['ai', 'two', 'from'];
  const WHO = ['human', 'ai'];
  const tab = Math.random().toString(36).slice(2);   // чья запись в localStorage: этой вкладки или другой

  const store = name => { try { return root[name] || null; } catch (e) { return null; } };
  const read = name => { try { return JSON.parse(store(name).getItem(KEY)); } catch (e) { return null; } };
  const write = (name, rec) => { try { store(name).setItem(KEY, JSON.stringify(rec)); } catch (e) { /* хранилище закрыто или полно */ } };
  const drop = name => { try { store(name).removeItem(KEY); } catch (e) { /* */ } };

  /** Партия → запись. s: { id, game, kind, players, level, flipped, clock }. */
  function pack(s) {
    return {
      v: VERSION, id: s.id, tab, kind: s.kind, fen: s.game.startFen,
      moves: s.game.history.map(h => LC.uci(h.move)),
      players: { w: s.players.w, b: s.players.b }, level: s.level, flipped: !!s.flipped,
      headers: Object.assign({}, s.game.headers), clock: s.clock ? s.clock.dump() : null
    };
  }

  /** Запись → { id, game, kind, players, level, flipped, clock } или null, если она испорчена или играть уже нечего. */
  function unpack(r) {
    try {
      if (!r || r.v !== VERSION || !KINDS.includes(r.kind) || !Array.isArray(r.moves) || !r.moves.length) return null;
      if (!r.players || !WHO.includes(r.players.w) || !WHO.includes(r.players.b)) return null;
      const game = new LC.Game(r.fen);
      for (const u of r.moves) { const m = game.pos.moveFromUci(String(u)); if (!m || !game.move(m)) return null; }
      if (game.status().over) return null;
      for (const k in r.headers || {}) if (typeof r.headers[k] === 'string') game.headers[k] = r.headers[k];
      const level = Math.max(0, Math.min(LC.AI.LEVELS.length - 1, Math.floor(+r.level) || 0));
      const clock = r.clock ? LC.Clock.load(r.clock) : null;
      if (r.clock && (!clock || clock.flagged())) return null;
      return { id: String(r.id || ''), game, kind: r.kind, players: { w: r.players.w, b: r.players.b }, level, flipped: !!r.flipped, clock };
    } catch (e) { return null; }
  }

  let last = '';   // что записано в прошлый раз: партия и число ходов

  const Resume = {
    pack, unpack,
    newId: () => Math.random().toString(36).slice(2),

    /** Записать партию. Вкладка, которая только открыла чужую партию и не сделала хода, общую запись не трогает:
     *  в той вкладке партия могла уйти вперёд. */
    save(s) {
      const rec = pack(s), sig = rec.id + ':' + rec.moves.join(' ');
      write('sessionStorage', rec);
      const shared = read('localStorage');
      if (sig !== last || (shared && shared.tab === tab)) write('localStorage', rec);
      last = sig;
    },
    /** Незаконченная партия этой вкладки, а если её нет — последняя вообще. */
    load() {
      const s = unpack(read('sessionStorage')) || unpack(read('localStorage'));
      if (s) last = s.id + ':' + s.game.history.map(h => LC.uci(h.move)).join(' ');
      return s;
    },
    /** Партия закончилась или брошена. Общую запись — только если в ней эта же партия. */
    clear(id) {
      drop('sessionStorage');
      const shared = read('localStorage');
      if (shared && shared.id === id) drop('localStorage');
      last = '';
    }
  };

  LC.Resume = Resume;
})(typeof window !== 'undefined' ? window : globalThis);
