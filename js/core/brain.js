/* ==========================================================================
 *  Мозг компьютера-соперника: поиск хода в фоновом потоке (js/core/evalworker.js),
 *  чтобы интерфейс не замирал, пока он думает. Свой поток, отдельный от шкалы перевеса.
 *  Поток не заработал (страница открыта как файл) — ход ищется здесь же, но не так глубоко.
 * ========================================================================== */
(function (root) {
  'use strict';
  const LC = root.LC;
  const WORKER_URL = 'js/core/evalworker.js';
  const LOCAL_DEPTH = 6;   // в потоке интерфейса глубже нельзя: один корневой ход считается без передышки

  const Brain = {
    w: null,        // Web Worker; null — ещё не запущен, false — не заработал
    job: null,      // ход, который ищется сейчас: { id, pos, opts, resolve }
    seq: 0,

    /** Запустить поток заранее, чтобы первый ход не ждал его загрузки. */
    warm() {
      if (this.w !== null) return this.w;
      try {
        const w = this.w = new Worker(WORKER_URL);
        w.onmessage = e => {
          const j = this.job, r = e.data;
          if (!j || r.id !== j.id) return;
          if (r.error) { console.error(r.error); return this.local(j); }
          this.job = null;
          j.resolve(j.pos.moveFromUci(r.best));
        };
        w.onerror = e => {
          e.preventDefault();
          w.terminate();
          if (this.w === w) this.w = false;
          if (this.job) this.local(this.job);
        };
      } catch (e) { this.w = false; }
      return this.w;
    },

    /** Найти ход; opts — как у LC.AI.think. Объект хода или null: ходов нет или поиск отменён. */
    async think(pos, opts) {
      this.cancel();
      pos = pos.clone();   // пока идёт поиск, позиция партии может измениться
      const legal = pos.legalMoves();
      if (!legal.length) return null;
      const now = LC.AI.instant(pos, legal, opts);
      if (now) return now;
      return new Promise(resolve => {
        const j = this.job = { id: ++this.seq, pos, opts, resolve }, w = this.warm();
        if (!w) return this.local(j);
        w.postMessage({
          id: j.id, think: true, fen: pos.fen(), past: opts.past || [],
          depth: opts.depth, endgame: opts.endgame || 0, timeMs: opts.timeMs, noise: opts.noise || 0
        });
      });
    },

    /** Бросить поиск: ход больше не нужен (новая партия, отмена хода). Поток посреди счёта не слышит
     *  сообщений, поэтому его закрываем; к следующему ходу откроется новый. */
    cancel() {
      const j = this.job;
      if (!j) return;
      this.job = null;
      if (this.w) { this.w.terminate(); this.w = null; }
      j.resolve(null);
    },

    async local(j) {
      let m = null;
      try { m = await LC.AI.think(j.pos, Object.assign({}, j.opts, { book: null, depth: Math.min(j.opts.depth, LOCAL_DEPTH) })); }
      catch (e) { console.error(e); }
      if (this.job !== j) return;   // отменили
      this.job = null;
      j.resolve(m);
    }
  };

  LC.Brain = Brain;
})(typeof window !== 'undefined' ? window : globalThis);
