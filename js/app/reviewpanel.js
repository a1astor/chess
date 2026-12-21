/* ==========================================================================
 *  Разбор партии на вкладке «Партия»: график шансов белых по ходам, точность,
 *  пометки ?! ? ?? в списке ходов и стрелка лучшего хода на доске.
 *  Считает LC.Review (js/core/review.js). Готовый разбор лежит в app.review
 *  и записывается в базу вместе с партией.
 * ========================================================================== */
(function (root) {
  'use strict';
  const LC = root.LC;
  const { $, $$, el, toast } = LC.UI;
  const R = LC.Review;
  const t = (k, p) => LC.t(k, p);
  const MARKS = ['inaccuracy', 'mistake', 'blunder'];
  const MINUS = '\u2212', SVG = 'http://www.w3.org/2000/svg';

  /** Оценка словом: «+1.3», «−M3», «1-0». */
  function evalText(e) {
    if (e.end !== undefined) return e.end === 100 ? '1-0' : e.end === 0 ? '0-1' : '½';
    const v = e.mate || e.cp, sign = v > 0 ? '+' : v < 0 ? MINUS : '';
    return sign + (e.mate ? 'M' + Math.abs(e.mate) : (Math.abs(e.cp) / 100).toFixed(1));
  }

  const Panel = {
    job: null,     // идёт разбор: { signal, share }
    made: null,    // разобранный app.review: { rec, game, evals, moves, sides }
    shown: '',     // что построено в блоке: 'job' | 'result' | ''

    init(app) {
      this.app = app;
      this.box = $('#reviewBox');
      $('#btnReview').addEventListener('click', () => this.start());
      app.onRefresh(() => this.render());
      if (LC.I18N) LC.I18N.onChange(() => { this.shown = ''; this.render(); });
      this.render();
    },

    /** Разбирать можно законченную или открытую на просмотр партию, но не идущую и не дебютную линию. */
    allowed() {
      const a = this.app;
      return !!a && a.game.ply >= 2 && ((a.mode === 'view' && !a.study) || (a.mode === 'play' && a.ended));
    },

    result() {
      const a = this.app;
      if (!a.review) return this.made = null;
      if (this.made && this.made.rec === a.review && this.made.game === a.game) return this.made;
      const evals = R.load(a.review, a.game);
      if (!evals) { a.review = null; return this.made = null; }   // запись не от этой партии
      this.shown = '';
      // шкала у доски показывает те же числа, что и разбор
      if (a.evalBar) evals.forEach((e, i) => { if (e.end === undefined) a.evalBar.remember(a.game.fenAt(i), e); });
      return this.made = Object.assign({ rec: a.review, game: a.game, evals }, R.judge(a.game, evals, this.isBook()));
    },

    isBook() {
      const g = this.app.game;
      return ply => LC.Book.moves(g.positionAt(ply - 1)).some(m => m.san === g.history[ply - 1].san);
    },

    async start() {
      if (this.job || !this.allowed()) return;
      const a = this.app, game = a.game, job = this.job = { signal: {}, share: 0 };
      this.render();
      let evals = null;
      try {
        evals = await R.run(game, this.isBook(), share => { job.share = share; if (this.job === job) this.progress(); }, job.signal);
      } catch (e) { console.error(e); if (this.job === job) toast(t('rv.fail'), 'err'); }
      if (this.job !== job) return;   // отменили или открыли другую партию
      this.job = null;
      if (evals && evals.every(Boolean) && a.game === game) {
        a.review = R.dump(evals);
        this.store(a.dbId, a.review);
      }
      a.refresh();
      this.arrow();
    },

    /** Бросить разбор (новая партия, отмена хода, кнопка «Отмена»). */
    cancel() {
      const job = this.job;
      if (!job) return;
      this.job = null;
      job.signal.cancelled = true;
      if (job.signal.stop) job.signal.stop();
    },

    /** Дописать разбор к партии, которая уже лежит в базе. */
    async store(id, review) {
      if (!id) return;
      try {
        const rec = await LC.GameStore.get(id);
        if (!rec) return;
        rec.review = review;
        await LC.GameStore.put(rec);
        const row = LC.Panels && LC.Panels.db && LC.Panels.db.all.find(g => g.id === id);
        if (row) row.review = review;
      } catch (e) { console.warn('Разбор не записан в базу:', e); }
    },

    /** Стрелка лучшего хода для показанного полухода: только там, где есть пометка. */
    arrows(ply) {
      const res = this.allowed() && !this.job && this.result(), m = res && res.moves[ply - 1];
      if (!m || !m.mark || !m.best) return [];
      return [{ from: LC.sqIndex(m.best.slice(0, 2)), to: LC.sqIndex(m.best.slice(2, 4)) }];
    },
    arrow() {
      const a = this.app;
      if (a.busy) return;
      a.view.arrows = this.arrows(a.ply);
      a.view.requestRender();
    },

    san(ply, uci) {
      const pos = new LC.Position(this.app.game.fenAt(ply - 1)), legal = pos.legalMoves();
      const m = legal.find(x => LC.uci(x) === uci);
      return m ? pos.san(m, legal) : '';
    },

    /** «12… Qh4» */
    moveName(ply) {
      const g = this.app.game, s = new LC.Position(g.startFen);
      const half = (s.turn === LC.WHITE ? 0 : 1) + ply - 1;
      return (s.full + (half >> 1)) + (half % 2 ? '… ' : '. ') + g.history[ply - 1].san;
    },

    /* --------------------------- Отображение --------------------------- */
    render() {
      const can = this.allowed(), res = can && !this.job ? this.result() : null;
      $('#btnReview').classList.toggle('hidden', !can || !!res || !!this.job);
      const want = can && this.job ? 'job' : res ? 'result' : '';
      this.box.classList.toggle('hidden', !want);
      if (want !== this.shown) {
        this.box.textContent = '';
        this.shown = want;
        if (want === 'job') this.buildJob();
        if (want === 'result') this.buildResult(res);
      }
      if (want === 'job') this.progress();
      if (want === 'result') { this.markMoves(res); this.showPly(res); }
    },

    buildJob() {
      this.bar = el('div', { class: 'rv-bar-fill' });
      this.barText = el('span', {});
      this.box.append(
        el('div', { class: 'rv-job' }, this.barText,
          el('button', { class: 'btn small', onclick: () => { this.cancel(); this.render(); } }, t('ui.cancel'))),
        el('div', { class: 'rv-bar' }, this.bar));
    },
    progress() {
      if (this.shown !== 'job' || !this.job) return;
      const p = Math.round(this.job.share * 100);
      this.bar.style.width = p + '%';
      this.barText.textContent = t('rv.progress', { p });
    },

    buildResult(res) {
      const n = res.game.ply, x = i => i / n * 100, y = i => 100 - R.chance(res.evals[i]);
      const line = res.evals.map((e, i) => (i ? 'L' : 'M') + x(i).toFixed(2) + ' ' + y(i).toFixed(2)).join('');
      const svg = document.createElementNS(SVG, 'svg');
      svg.setAttribute('viewBox', '0 0 100 100');
      svg.setAttribute('preserveAspectRatio', 'none');
      svg.setAttribute('aria-hidden', 'true');
      for (const [cls, d] of [['rv-area', line + 'L100 100L0 100Z'], ['rv-mid', 'M0 50H100'], ['rv-line', line]]) {
        const p = document.createElementNS(SVG, 'path');
        p.setAttribute('class', cls); p.setAttribute('d', d);
        svg.appendChild(p);
      }
      this.cursor = el('div', { class: 'rv-cursor' });
      this.hair = el('div', { class: 'rv-hair hidden' });
      this.tip = el('div', { class: 'rv-tip hidden' });
      const chart = this.chart = el('div', { class: 'rv-chart', tabindex: '0', role: 'slider', 'aria-label': t('rv.chart'), 'aria-valuemin': '0', 'aria-valuemax': String(n) });
      chart.append(svg, this.cursor, this.hair);
      // на графике — только ошибки и зевки, неточности видны в списке ходов
      res.moves.filter(m => m.mark === 'mistake' || m.mark === 'blunder').forEach(m => {
        const dot = el('span', { class: 'rv-dot ' + m.mark });
        dot.style.left = x(m.ply) + '%'; dot.style.top = y(m.ply) + '%';
        chart.appendChild(dot);
      });
      chart.appendChild(this.tip);
      const at = e => {
        const r = chart.getBoundingClientRect();
        return Math.max(0, Math.min(n, Math.round((e.clientX - r.left) / r.width * n)));
      };
      const hover = on => { this.hair.classList.toggle('hidden', !on); this.tip.classList.toggle('hidden', !on); };
      chart.addEventListener('pointermove', e => {
        const i = at(e), m = res.moves[i - 1];
        this.hair.style.left = this.tip.style.left = x(i) + '%';
        this.tip.classList.toggle('left', x(i) > 50);
        this.tip.textContent = '';
        this.tip.append(el('b', {}, evalText(res.evals[i])), ' ' + (m ? this.moveName(i) + (m.mark ? R.GLYPH[m.mark] : '') : t('start.pos')));
        hover(true);
      });
      chart.addEventListener('pointerleave', () => hover(false));
      chart.addEventListener('pointercancel', () => hover(false));
      chart.addEventListener('click', e => this.go(at(e)));

      const h = res.game.headers;
      const row = c => {
        const s = res.sides[c], name = (c === 'w' ? h.White : h.Black) || '?';
        return el('div', { class: 'rv-side' },
          el('span', { class: 'rv-color ' + c, title: t(c === 'w' ? 'color.w' : 'color.b') }),
          el('span', { class: 'rv-name', title: name }, name),
          el('span', { class: 'rv-acc', title: t('rv.accuracy') }, s.accuracy === null ? '—' : s.accuracy + '%'),
          MARKS.map(k => {
            const label = t('rv.' + k) + ': ' + s[k];
            const b = el('button', { class: 'rv-chip ' + k, title: s[k] ? label + '. ' + t('rv.next') : label, 'aria-label': label, onclick: () => this.next(c, k) },
              el('span', { class: 'rv-key ' + k }), R.GLYPH[k] + ' ' + s[k]);
            b.disabled = !s[k];
            return b;
          }));
      };
      this.note = el('div', { class: 'rv-note' });
      this.box.append(
        el('div', { class: 'rv-head' }, t('rv.chart')), chart,
        el('div', { class: 'rv-head right' }, t('rv.accuracy')), row('w'), row('b'), this.note);
    },

    go(ply) { this.app.stopAutoplay(); this.app.goto(ply, false); },

    /** К следующей такой пометке этого игрока, по кругу. */
    next(side, mark) {
      const list = this.result().moves.filter(m => m.side === side && m.mark === mark).map(m => m.ply);
      if (list.length) this.go(list.find(p => p > this.app.ply) || list[0]);
    },

    markMoves(res) {
      $$('#moveList .mv[data-ply]').forEach(cell => {
        const m = res.moves[cell.dataset.ply - 1];
        if (!m || !m.mark || $('.nag', cell)) return;   // смена языка размечает список повторно
        cell.appendChild(el('span', { class: 'nag ' + m.mark }, R.GLYPH[m.mark]));
        cell.title = t('rv.' + m.mark);
      });
    },

    /** Курсор на графике и слова о показанном ходе. */
    showPly(res) {
      const ply = this.app.ply, m = res.moves[ply - 1], note = this.note;
      this.cursor.style.left = ply / res.game.ply * 100 + '%';
      note.textContent = '';
      if (!m) note.append(t('rv.tip'));
      else {
        const best = m.best ? this.san(ply, m.best) : '';
        const delta = evalText(res.evals[ply - 1]) + ' → ' + evalText(res.evals[ply]);
        if (m.mark) note.append(el('span', { class: 'rv-key ' + m.mark }));
        note.append(el('b', {}, this.moveName(ply) + (m.mark ? R.GLYPH[m.mark] : '')), ' ',
          m.missedMate ? t('rv.missed', { n: m.missedMate })
            : m.mark ? t('rv.' + m.mark) : m.book ? t('rv.book') : !best ? t('rv.best') : t('rv.good'),
          m.mark && best ? '. ' + t('rv.better', { san: best }) : !m.book && best ? '. ' + t('rv.engine', { san: best }) : '',
          el('span', { class: 'rv-delta' }, delta));
      }
      this.chart.setAttribute('aria-valuenow', String(ply));
      this.chart.setAttribute('aria-valuetext', note.textContent);
    }
  };

  LC.ReviewPanel = Panel;
})(typeof window !== 'undefined' ? window : globalThis);
