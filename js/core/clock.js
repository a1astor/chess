/* ==========================================================================
 *  Живые шахматы — контроль времени: пресеты, разбор и запись,
 *  шахматные часы с добавлением (Фишер) и откатом при отмене хода.
 *  Конструктор, parse и make работают в секундах, всё остальное — в мс.
 * ========================================================================== */
(function (root) {
  'use strict';
  const LC = root.LC = root.LC || {};

  /** Пресеты в порядке показа: 'минуты+секунды добавления'. */
  const TimeControls = ['none', '1+0', '2+1', '3+0', '3+2', '5+0', '5+3', '10+0', '10+5', '15+10', '30+0', '60+0', 'custom'];

  const other = c => (c === 'w' ? 'b' : 'w');
  const pad2 = n => (n < 10 ? '0' : '') + n;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  /** Число из ввода; пустое, null и мусор — значение по умолчанию. */
  const num = (v, d) => { const n = parseFloat(v); return Number.isFinite(n) ? n : d; };

  const TimeControl = {
    /** '5+3' -> { base: 300, inc: 3 }; 'none', 'custom' и мусор -> null. */
    parse(id) {
      const m = /^\s*(\d+(?:\.\d+)?)\s*\+\s*(\d+)\s*$/.exec(String(id == null ? '' : id));
      if (!m) return null;
      const base = Math.round(+m[1] * 60);
      return base > 0 ? { base, inc: +m[2] } : null;
    },

    /** Свой контроль: минуты 1..180, добавление 0..60 секунд. */
    make(min, inc) {
      return {
        base: clamp(Math.round(num(min, 10)), 1, 180) * 60,
        inc: clamp(Math.round(num(inc, 0)), 0, 60)
      };
    },

    /** Подпись: '5 + 3'; неполные минуты — '0:30 + 0'. */
    label(tc) {
      if (!tc) return '';
      const base = tc.base;
      const main = base % 60 === 0 ? String(base / 60) : Math.floor(base / 60) + ':' + pad2(base % 60);
      return main + ' + ' + tc.inc;
    },

    /** Категория по ожидаемой длительности партии (40 ходов). */
    category(tc) {
      if (!tc) return null;
      const d = tc.base + 40 * tc.inc;
      return d < 180 ? 'bullet' : d < 480 ? 'blitz' : d < 1500 ? 'rapid' : 'classical';
    },

    /** Тег PGN TimeControl: '300+3'; без часов — '-'. */
    pgnTag(tc) {
      return tc ? tc.base + '+' + tc.inc : '-';
    },

    /** Разбор тега PGN: '300+3', '600'; '-', '?' и прочее -> null. */
    fromPgnTag(str) {
      const m = /^\s*(\d+)(?:\s*\+\s*(\d+))?\s*$/.exec(String(str == null ? '' : str));
      if (!m) return null;
      const base = +m[1];
      return base > 0 ? { base, inc: m[2] ? +m[2] : 0 } : null;
    },

    /** Время на табло: 'Ч:ММ:СС', 'М:СС', меньше 10 секунд — 'М:СС.д'. */
    format(ms) {
      ms = +ms;
      if (!(ms > 0)) return '0:00.0';
      if (ms >= 3600000) {
        const s = Math.floor(ms / 1000);
        return Math.floor(s / 3600) + ':' + pad2(Math.floor(s / 60) % 60) + ':' + pad2(s % 60);
      }
      if (ms >= 10000) {
        const s = Math.floor(ms / 1000);
        return Math.floor(s / 60) + ':' + pad2(s % 60);
      }
      const t = Math.floor(ms / 100);
      return '0:0' + Math.floor(t / 10) + '.' + (t % 10);
    },

    /** Может ли сторона в принципе поставить мат: голый король, король+конь, король+слон — нет. */
    canMate(pos, color) {
      const b = pos.board;
      let minors = 0;
      for (let sq = 0; sq < 128; sq++) {
        if (sq & 0x88) { sq += 7; continue; }
        const info = LC.pieceInfo(b[sq]);
        if (!info || info.color !== color || info.type === 'k') continue;
        if (info.type === 'p' || info.type === 'r' || info.type === 'q') return true;
        if (++minors >= 2) return true;
      }
      return false;
    },

    /** Сколько мс может думать компьютер, чтобы не просрочить время. */
    thinkBudget(remainingMs, incMs, levelMs) {
      const rem = Math.max(0, +remainingMs || 0), inc = Math.max(0, +incMs || 0);
      let t = rem / 30 + inc * 0.8;
      if (levelMs != null && Number.isFinite(+levelMs)) t = Math.min(t, +levelMs);
      if (rem < 10000) t = Math.min(t, rem * 0.5);
      return Math.round(Math.max(50, t));
    }
  };

  /** Источник времени по умолчанию (мс). */
  function defaultNow() {
    if (typeof performance !== 'undefined' && performance && typeof performance.now === 'function') {
      return () => performance.now();
    }
    return () => Date.now();
  }

  /* ---------------------------------------------------------------------- */
  /*  Шахматные часы. Ход стороны (press) останавливает её часы и            */
  /*  добавляет инкремент; часы соперника запускает run() — после анимации.  */
  /* ---------------------------------------------------------------------- */
  class Clock {
    constructor(tc, now, firstTurn) {
      this.base = Math.round(((tc && tc.base) || 0) * 1000);
      this.inc = Math.round(((tc && tc.inc) || 0) * 1000);
      this.now = typeof now === 'function' ? now : defaultNow();
      this.firstTurn = firstTurn === 'b' ? 'b' : 'w';
      this.turn = this.firstTurn;
      this.running = false;
      this.started = false;
      this.left = { w: this.base, b: this.base };   // остаток на момент последней остановки
      this.since = 0;                                // когда пошли текущие часы
      this.history = [{ w: this.base, b: this.base }];
    }

    /** Остаток с учётом идущего сейчас отрезка, не меньше нуля. */
    remaining(color) {
      let ms = this.left[color];
      if (this.running && color === this.turn) ms -= Math.max(0, this.now() - this.since);
      return Math.max(0, ms);
    }

    /** Сторона, у которой упал флажок, или null. */
    flagged() {
      if (this.remaining(this.turn) <= 0) return this.turn;
      const o = other(this.turn);
      return this.remaining(o) <= 0 ? o : null;
    }

    /** Запустить часы стороны turn (только после первого хода и пока флажок не упал). */
    run() {
      if (!this.started || this.running || this.flagged()) return;
      this.since = this.now();
      this.running = true;
    }

    /** Остановить идущие часы, списав прошедшее время. */
    pause() {
      if (!this.running) return;
      this.left[this.turn] = this.remaining(this.turn);
      this.running = false;
    }

    /** Сторона color сделала ход: остановить часы, добавить инкремент, очередь — сопернику. */
    press(color) {
      color = color === 'b' ? 'b' : color === 'w' ? 'w' : this.turn;
      this.pause();
      if (this.left[color] > 0) this.left[color] += this.inc;
      this.turn = other(color);
      this.started = true;
      this.running = false;
      this.history.push(this.snapshot());
    }

    /** Откат к полуходу ply: время из истории, история обрезается. */
    rewind(ply, turn) {
      ply = clamp(Math.floor(+ply) || 0, 0, this.history.length - 1);
      const h = this.history[ply];
      this.left = { w: h.w, b: h.b };
      this.history.length = ply + 1;
      this.turn = turn === 'w' || turn === 'b' ? turn : (ply % 2 === 0 ? this.firstTurn : other(this.firstTurn));
      this.started = ply > 0;
      this.running = false;
    }

    /** Состояние часов для записи (идущий отрезок уже списан) и часы из записи; null — запись испорчена. */
    dump() {
      return {
        base: this.base, inc: this.inc, firstTurn: this.firstTurn, turn: this.turn, started: this.started,
        left: this.snapshot(), history: this.history.map(h => [Math.round(h.w), Math.round(h.b)])
      };
    }
    static load(d, now) {
      const ms = v => Number.isFinite(v) && v >= 0;
      if (!d || !ms(d.base) || !ms(d.inc) || !d.left || !ms(d.left.w) || !ms(d.left.b)) return null;
      if (!Array.isArray(d.history) || !d.history.length || !d.history.every(h => Array.isArray(h) && ms(h[0]) && ms(h[1]))) return null;
      const c = new Clock({ base: d.base / 1000, inc: d.inc / 1000 }, now, d.firstTurn);
      c.turn = d.turn === 'b' ? 'b' : 'w';
      c.started = !!d.started;
      c.left = { w: d.left.w, b: d.left.b };
      c.history = d.history.map(h => ({ w: h[0], b: h[1] }));
      return c;
    }

    /** Текущие остатки обеих сторон, мс. */
    snapshot() {
      return { w: this.remaining('w'), b: this.remaining('b') };
    }
  }

  Object.assign(LC, { TimeControls, TimeControl, Clock });
})(typeof window !== 'undefined' ? window : globalThis);
