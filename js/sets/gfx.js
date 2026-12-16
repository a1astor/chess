/* ==========================================================================
 *  Общие графические приёмы для наборов фигур (LC.Gfx).
 *
 *    LC.Gfx.bevel(ctx, build, fill, o)
 *      Объём у залитого контура: светлая кромка со стороны света
 *      (сверху-слева на экране) и тень с противоположной стороны.
 *      build(ctx) добавляет контур в путь (как для fill), fill — та же
 *      заливка, что у контура (цвет или градиент): ею восстанавливается
 *      середина. Направление света не зависит от поворота и зеркала.
 *      o: { d — ширина кромки в локальных единицах (0.022),
 *           light, dark — цвета кромок, rule — 'nonzero' | 'evenodd' }
 * ========================================================================== */
(function (root) {
  'use strict';
  const LC = root.LC;

  const LIGHT = 'rgba(255,250,235,0.34)';
  const DARK = 'rgba(10,6,2,0.30)';

  /** Сдвиг (в локальных единицах), который на экране смотрит вниз-вправо. */
  function lightShift(c, d) {
    const m = c.getTransform();
    const det = m.a * m.d - m.b * m.c;
    if (!det) return null;
    const s = Math.sqrt(Math.abs(det)) * d;
    const wx = s * 0.62, wy = s * 0.78;
    return [(m.d * wx - m.c * wy) / det, (-m.b * wx + m.a * wy) / det];
  }

  function shifted(c, build, h, k) {
    c.beginPath();
    c.save(); c.translate(h[0] * k, h[1] * k); build(c); c.restore();
  }

  function bevel(c, build, fill, o) {
    o = o || {};
    const h = lightShift(c, o.d || 0.022);
    if (!h) return;
    const rule = o.rule || 'nonzero';
    c.save();
    c.beginPath(); build(c); c.clip(rule);
    // 1) вся фигура светлее
    c.fillStyle = o.light || LIGHT;
    c.beginPath(); build(c); c.fill(rule);
    // 2) всё, кроме кромки со стороны света, — обратно и темнее
    shifted(c, build, h, 1); c.clip(rule);
    c.fillStyle = fill; c.beginPath(); build(c); c.fill(rule);
    c.fillStyle = o.dark || DARK; c.beginPath(); build(c); c.fill(rule);
    // 3) середина — исходная заливка
    shifted(c, build, h, -1); c.clip(rule);
    c.fillStyle = fill; c.beginPath(); build(c); c.fill(rule);
    c.restore();
  }

  /** Мягкая тень-пятно под фигурой (эллипс с размытым краем). */
  function softShadow(c, x, y, rx, ry, alpha) {
    c.save();
    c.translate(x, y); c.scale(rx, ry);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, `rgba(0,0,0,${alpha})`);
    g.addColorStop(0.55, `rgba(0,0,0,${alpha * 0.6})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.beginPath(); c.arc(0, 0, 1, 0, Math.PI * 2); c.fill();
    c.restore();
  }

  LC.Gfx = { bevel, softShadow, lightShift, LIGHT, DARK };
})(typeof window !== 'undefined' ? window : globalThis);
