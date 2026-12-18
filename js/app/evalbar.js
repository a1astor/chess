/* ==========================================================================
 *  Шкала перевеса рядом с доской.
 *  Белая часть растёт снизу (у перевёрнутой доски — сверху), число стоит у того,
 *  кто лучше. Оценка — по движку в фоновом потоке (js/core/evalworker.js) или по материалу.
 *  Без Web Worker (страница открыта как файл) движок думает коротко в основном потоке.
 * ========================================================================== */
(function (root) {
  'use strict';
  const LC = root.LC;
  const { el } = LC.UI;
  const t = (k, p) => LC.t(k, p);

  const WORKER_URL = 'js/core/evalworker.js';
  const THINK = { timeMs: 700, depth: 8 };     // фоновый анализ: на ход меньше секунды
  const LOCAL = { timeMs: 250, depth: 5, yieldMs: 8 };   // без потока: коротко, чтобы не мешать анимации
  const CACHE = 400;

  /** Доля белых на шкале по оценке в сантипешках (как вероятность выигрыша). */
  const share = cp => 1 / (1 + Math.exp(-0.00368208 * cp));
  const MINUS = '\u2212';
  const signed = (v, text) => (v > 0 ? '+' : v < 0 ? MINUS : '') + text;

  class EvalBar {
    /** node — контейнер шкалы, area — блок доски (ему ставится класс has-eval). */
    constructor(node, area) {
      this.node = node; this.area = area;
      this.fill = el('div', { class: 'ev-fill' });
      this.label = el('span', { class: 'ev-label' });
      node.append(this.fill, this.label);
      this.cache = new Map();   // fen → результат анализа
      this.want = null;         // fen, оценку которого ждёт шкала
      this.w = null;            // Web Worker; false — не заработал
      this.localBusy = false;
      this.last = null;         // последнее, что нарисовано: { frac, text }
    }

    /**
     * Показать позицию. o: { mode: 'engine'|'material'|'off', pos, status, diff (материал, + у белых),
     * flipped, noEngine (идёт партия по сети — без подсказок движка) }.
     */
    update(o) {
      const on = o.mode === 'engine' || o.mode === 'material';
      this.node.classList.toggle('hidden', !on);
      this.area.classList.toggle('has-eval', on);
      if (!on) { this.want = null; return; }
      this.node.classList.toggle('flip', !!o.flipped);
      this.flipped = !!o.flipped;
      const st = o.status;
      if (st && st.over) {
        this.want = null;
        if (st.result === '1-0') return this.paint(1, '1-0', t('eval.won.w'), true);
        if (st.result === '0-1') return this.paint(0, '0-1', t('eval.won.b'), true);
        return this.paint(0.5, '½', t('eval.draw'), true);
      }
      if (o.mode === 'material' || o.noEngine) {
        this.want = null;
        const d = o.diff;
        return this.paint(share(d * 100), signed(d, String(Math.abs(d))), t('eval.material', { v: signed(d, String(Math.abs(d))) }), true);
      }
      const fen = o.pos.fen();
      const hit = this.cache.get(fen);
      if (hit) { this.want = fen; return this.show(hit); }
      this.node.classList.add('pending');
      if (this.want === fen) return;   // уже считается
      this.want = fen;
      this.request(fen);
    }

    /** Результат движка → шкала. */
    show(r) {
      if (r.mate) {
        const n = Math.abs(r.mate);
        return this.paint(r.mate > 0 ? 1 : 0, 'M' + n, t(r.mate > 0 ? 'eval.mate.w' : 'eval.mate.b', { n }), true);
      }
      const p = Math.abs(r.cp) / 100;
      const text = signed(r.cp, p < 10 ? p.toFixed(1) : String(Math.round(p)));
      this.paint(share(r.cp), text, t('eval.engine', { v: text, d: r.depth }), true);
    }

    paint(frac, text, title, ready) {
      const whiteLeads = frac >= 0.5;
      // белые снизу, у перевёрнутой доски — сверху; число — у того, кто лучше
      const atTop = whiteLeads === this.flipped;
      this.fill.style.height = (frac * 100).toFixed(1) + '%';
      this.label.textContent = text;
      this.label.classList.toggle('on-w', whiteLeads);
      this.label.classList.toggle('top', atTop);
      this.node.title = title;
      this.node.setAttribute('aria-label', title);
      if (ready) this.node.classList.remove('pending');
      this.last = { frac, text };
    }

    remember(fen, r) {
      this.cache.set(fen, r);
      if (this.cache.size > CACHE) this.cache.delete(this.cache.keys().next().value);
      if (fen === this.want) this.show(r);
    }

    request(fen) {
      const w = this.worker();
      if (w) { w.postMessage(Object.assign({ fen }, THINK)); return; }
      this.runLocal();
    }

    worker() {
      if (this.w === null) {
        try {
          this.w = new Worker(WORKER_URL);
          this.w.onmessage = e => { const r = e.data; if (!r.error) this.remember(r.fen, r); };
          // скрипт не загрузился (страница открыта как файл и т. п.) — считать в основном потоке
          this.w.onerror = e => { e.preventDefault(); this.w.terminate(); this.w = false; this.runLocal(); };
        } catch (e) { this.w = false; }
      }
      return this.w || null;
    }

    /** Анализ в основном потоке: по одной позиции, ненужная бросается. */
    async runLocal() {
      if (this.localBusy) return;
      this.localBusy = true;
      try {
        while (this.want && !this.cache.has(this.want)) {
          const fen = this.want;
          const r = await LC.AI.analyse(new LC.Position(fen), Object.assign({ cancel: () => this.want !== fen }, LOCAL));
          if (!r.cancelled) this.remember(fen, r);
        }
      } finally { this.localBusy = false; }
    }
  }

  LC.EvalBar = EvalBar;
})(typeof window !== 'undefined' ? window : globalThis);
