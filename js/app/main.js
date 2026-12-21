/* Точка входа: загрузка пользовательских наборов, книги дебютов и интерфейса. */
(function (root) {
  'use strict';
  const LC = root.LC;

  function boot() {
    LC.Book.build();
    // наборы, загруженные пользователем через интерфейс
    LC.KV.get('userSets', []).forEach(s => {
      try {
        const ids = LC.Sets.loadFromCode(s.code, s.name);
        ids.forEach(id => { const set = LC.Sets.get(id); if (set) set.user = s.name; });
      } catch (e) { console.error('Набор «' + s.name + '» не загружен:', e); }
    });
    if (!LC.Sets.get(LC.Settings.get('pieceSet'))) LC.Settings.set('pieceSet', 'classic');

    const app = new LC.App();
    LC.app = app;
    LC.Panels.init(app);
    LC.ReviewPanel.init(app);
    const S = LC.Settings;
    // контроль времени — как выбран в панели «Новая партия» (часы пойдут только после первого хода)
    const tcId = S.get('timeControl'), cust = S.get('tcCustom') || {};
    const tc = tcId === 'custom' ? LC.TimeControl.make(cust.min, cust.inc) : LC.TimeControl.parse(tcId);
    // открыта ссылка-приглашение или вкладку перезагрузили посреди партии по сети; потом — своя незаконченная партия
    if (!LC.Online.resume(app) && !app.resumeGame()) app.newGame({ vs: 'ai', color: 'w', level: S.get('aiLevel'), tc });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(typeof window !== 'undefined' ? window : globalThis);
