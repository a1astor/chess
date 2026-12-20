/* ==========================================================================
 *  «Снеговики против пряничных человечков», белые — «Снеговики».
 *  Снег с синей тенью, угольки, морковки, ветки-руки, лёд.
 *    Пешка  — снежок: бросает снежок — от пряника откалывается кусок
 *    Конь   — снеговик на санках с конской головой: таранит, жертва улетает
 *    Слон   — снеговик с метлой (вязаная митра): выметает жертву с доски
 *    Ладья  — ледяная крепость с лицом: залп сосулек, жертва замерзает и разбивается
 *    Ферзь  — Снежная королева: ледяной луч, жертва вмерзает в глыбу, глыба раскалывается
 *    Король — Дед-Снеговик (ведро-корона): вьюга поднимает жертву и уносит
 *  Мат: Дед-Снеговик тает в лужицу — в ней остаются морковка и ведро-корона.
 * ========================================================================== */
(function (root) {
  'use strict';
  const LC = root.LC, K = LC.Fantasy, W = K.Winter;
  const { sh, paint, stroke, glow, PI, at, tone, rgba } = K;
  const { C, ball, coal, snowFace, carrot, twig, flake, icicles, drop, star, horseHead, bucketCrown } = W;

  /* ------------------------------ Детали ------------------------------ */
  /** Вязаная шапка с помпоном: y — низ отворота, w — полуширина, h — высота. */
  function knitCap(c, x, y, w, h, col) {
    const dome = q => { q.moveTo(x - w * 0.92, y - 0.02); q.quadraticCurveTo(x - w, y - h, x, y - h); q.quadraticCurveTo(x + w, y - h, x + w * 0.92, y - 0.02); q.closePath(); };
    paint(c, col, dome);
    c.save(); c.beginPath(); dome(c); c.clip();
    stroke(c, rgba(tone(col, -0.6), 0.45), 0.005, q => { for (let i = -2; i <= 2; i++) { q.moveTo(x + i * w * 0.32, y - 0.02); q.quadraticCurveTo(x + i * w * 0.36, y - h * 0.6, x + i * w * 0.16, y - h * 0.95); } });
    c.restore();
    paint(c, C.WOOL, q => sh.rrect(q, x - w, y - 0.04, x + w, y + 0.004, 0.018), { lw: 0.012 });
    stroke(c, rgba(tone(C.WOOL, -0.45), 0.5), 0.004, q => { for (let i = -4; i <= 4; i++) { q.moveTo(x + i * w * 0.2, y - 0.034); q.lineTo(x + i * w * 0.2, y - 0.002); } });
    paint(c, C.WOOL, q => sh.circle(q, x + w * 0.12, y - h - 0.016, Math.max(0.026, w * 0.27)), { mat: 'fur' });
  }
  /** Шарф на шее: узел (x0..x1, y) и концы вниз-вправо. */
  function scarfWrap(c, x0, x1, y, col) {
    paint(c, col, q => sh.rrect(q, x0, y - 0.022, x1, y + 0.022, 0.02), { lw: 0.012 });
    stroke(c, C.WOOL, 0.008, q => { for (let x = x0 + 0.03; x < x1 - 0.01; x += 0.045) { q.moveTo(x, y - 0.018); q.lineTo(x, y + 0.018); } });
  }
  function scarfTail(c, x, y, len, col) {
    const tail = q => { q.moveTo(x - 0.018, y); q.quadraticCurveTo(x + len * 0.35, y + len * 0.4, x + len * 0.45, y + len); q.lineTo(x + len * 0.45 + 0.04, y + len - 0.01); q.quadraticCurveTo(x + len * 0.4 + 0.03, y + len * 0.35, x + 0.03, y - 0.006); q.closePath(); };
    paint(c, col, tail, { lw: 0.011 });
    stroke(c, C.WOOL, 0.008, q => { q.moveTo(x + len * 0.3, y + len * 0.55); q.lineTo(x + len * 0.3 + 0.035, y + len * 0.52); });
    stroke(c, C.WOOL, 0.005, q => { for (let i = 0; i < 4; i++) { const bx = x + len * 0.45 + 0.008 + i * 0.01; q.moveTo(bx, y + len - 0.004); q.lineTo(bx + 0.002, y + len + 0.022); } });
  }
  /** Метла (рукоять в руке в (gx, gy), прутья внизу у земли). */
  function broom(c, gx, gy) {
    K.limb(c, C.HANDLE, 0.017, [gx, gy + 0.2, gx, gy - 0.29]);
    const bush = q => { q.moveTo(gx - 0.022, gy + 0.19); q.lineTo(gx + 0.022, gy + 0.19); q.quadraticCurveTo(gx + 0.06, gy + 0.25, gx + 0.065, gy + 0.305); q.lineTo(gx - 0.065, gy + 0.305); q.quadraticCurveTo(gx - 0.06, gy + 0.25, gx - 0.022, gy + 0.19); q.closePath(); };
    paint(c, C.STRAW, bush, { lw: 0.012 });
    stroke(c, rgba(tone(C.STRAW, -0.5), 0.6), 0.004, q => { for (let i = -4; i <= 4; i++) { q.moveTo(gx + i * 0.004, gy + 0.2); q.lineTo(gx + i * 0.014, gy + 0.3); } });
    paint(c, C.SCARF, q => sh.rrect(q, gx - 0.026, gy + 0.19, gx + 0.026, gy + 0.21, 0.006), { lw: 0.009 });
  }
  /** Ледяная палочка Снежной королевы (рука в (gx, gy)). */
  function wand(c, gx, gy) {
    K.limb(c, C.ICED, 0.012, [gx, gy + 0.05, gx, gy - 0.17]);
    glow(c, gx, gy - 0.21, 0.07, '#bfe8ff', 0.8);
    flake(c, gx, gy - 0.21, 0.045, C.ICEL, 0.009);
    paint(c, C.ICEL, q => sh.circle(q, gx, gy - 0.21, 0.013), { lw: 0.006, tex: false });
  }
  /** Посох Деда-Снеговика: золотой, на нём ледяная звезда (рука в (gx, gy)). */
  function staff(c, gx, gy) {
    K.limb(c, C.GOLD, 0.018, [gx, gy + 0.28, gx, gy - 0.3]);
    glow(c, gx, gy - 0.35, 0.09, '#cfeeff', 0.75);
    paint(c, C.ICEL, q => star(q, gx, gy - 0.35, 0.06, 0.026, 6), { lw: 0.011 });
    paint(c, C.ICE, q => sh.circle(q, gx, gy - 0.35, 0.016), { lw: 0.007, tex: false });
  }

  /* ------------------------------- Юниты ------------------------------- */
  // Пешка — снежок
  function snowkid(c, o) {
    at('armB'); twig(c, 0.14, 0.11, 0.285, 0.035);
    at('body');
    ball(c, 0, 0.145, 0.18);
    snowFace(c, -0.035, 0.12, 0.15);
    at('body', 'nose'); carrot(c, -0.06, 0.125, 0.1, 0.021, 0.08);
    at('hat', 'hat'); knitCap(c, 0, 0.012, 0.135, 0.12, C.SCARF);
    at('armF'); twig(c, -0.14, 0.11, -0.28, 0.04);
    at('handF', 'weapon');
    if (!o.bare) ball(c, -0.3, 0.025, 0.045, { lw: 0.012 });
  }

  // Конь — снеговик на санках, на носу саней — конская голова
  function sleigh(c) {
    at('mount');
    const run = q => { q.moveTo(0.27, 0.3); q.lineTo(-0.2, 0.31); q.quadraticCurveTo(-0.33, 0.31, -0.31, 0.22); q.quadraticCurveTo(-0.3, 0.18, -0.26, 0.2); };
    stroke(c, K.OUT, 0.032, run);
    stroke(c, C.RUNNER, 0.018, run);
    stroke(c, 'rgba(255,255,255,0.7)', 0.005, q => { q.moveTo(0.25, 0.296); q.lineTo(-0.19, 0.305); });
    for (const x of [-0.12, 0.17]) K.limb(c, C.RUNNER, 0.014, [x, 0.3, x, 0.25]);
    const back = q => { q.moveTo(0.14, 0.26); q.lineTo(0.14, 0.03); q.quadraticCurveTo(0.15, -0.05, 0.22, -0.05); q.quadraticCurveTo(0.28, -0.04, 0.27, 0.03); q.lineTo(0.26, 0.26); q.closePath(); };
    paint(c, C.SLED, back);
    K.hem(c, back, C.GOLD, 0.008);
    at('armB'); twig(c, 0.12, 0.04, 0.22, -0.07);
    at('body'); ball(c, 0.03, 0.08, 0.125);
    at('head');
    ball(c, 0.02, -0.115, 0.09);
    snowFace(c, -0.005, -0.12, 0.082);
    knitCap(c, 0.02, -0.168, 0.085, 0.085, C.KNIT);
    at('head', 'nose'); carrot(c, -0.025, -0.115, 0.075, 0.016, 0.06);
    at('scarf'); scarfTail(c, 0.07, -0.035, 0.11, C.SCARF);
    at('body'); scarfWrap(c, -0.06, 0.1, -0.035, C.SCARF);
    at('mount', 'front');
    const box = q => { q.moveTo(-0.2, 0.275); q.lineTo(0.275, 0.275); q.lineTo(0.28, 0.13); q.lineTo(-0.1, 0.13); q.quadraticCurveTo(-0.19, 0.13, -0.22, 0.2); q.closePath(); };
    paint(c, C.SLED, box);
    K.hem(c, box, C.GOLD, 0.009);
    stroke(c, C.GOLD, 0.008, q => { for (const x of [0.03, 0.17]) { q.moveTo(x - 0.035, 0.2); q.quadraticCurveTo(x, 0.16, x + 0.035, 0.2); q.quadraticCurveTo(x, 0.24, x - 0.012, 0.205); } });
    at('mhead');
    horseHead(c, -0.165, 0.195, 1.2, { body: C.GOLD, mane: C.SLED, bridle: C.KNIT, eye: C.WOOL });
    at('armF'); twig(c, -0.06, 0.03, -0.17, -0.085);
  }

  // Слон — снеговик с метлой, в вязаной митре
  function sweeper(c, o) {
    at('armB'); twig(c, 0.085, -0.03, 0.215, -0.1);
    at('body');
    ball(c, 0, 0.205, 0.135);
    ball(c, 0, -0.005, 0.1);
    for (const y of [-0.03, 0.03]) coal(c, -0.03, y, 0.011);
    coal(c, -0.04, 0.17, 0.012);
    at('head');
    ball(c, 0, -0.17, 0.078);
    snowFace(c, -0.015, -0.175, 0.072);
    at('head', 'nose'); carrot(c, -0.035, -0.167, 0.07, 0.015, 0.05);
    at('hat', 'hat'); K.part.mitre(c, C.KNIT, 0, -0.226, 0.07, 0.16, { trim: C.WOOL, band: C.WOOL, ball: C.WOOL, slit: C.WOOL });
    at('armF'); twig(c, -0.085, -0.02, -0.22, 0.03);
    at('handF', 'weapon');
    if (!o.bare) broom(c, -0.235, 0.03);
  }

  // Ладья — ледяная крепость с лицом
  function fortress(c) {
    at('body');
    const wall = q => sh.rect(q, -0.19, -0.115, 0.19, 0.335);
    paint(c, C.ICE, wall);
    K.masonry(c, wall, [-0.115, -0.035, 0.05, 0.14, 0.23, 0.335], 0.13, C.ICE, { w: 0.006 });
    paint(c, C.SNOW, q => { q.moveTo(-0.215, 0.335); q.quadraticCurveTo(-0.21, 0.28, -0.14, 0.29); q.quadraticCurveTo(-0.1, 0.27, -0.07, 0.3); q.lineTo(0.07, 0.3); q.quadraticCurveTo(0.12, 0.26, 0.16, 0.29); q.quadraticCurveTo(0.21, 0.28, 0.215, 0.335); q.closePath(); });
    const door = q => { q.moveTo(-0.062, 0.33); q.lineTo(-0.062, 0.25); q.arc(0, 0.25, 0.062, PI, 0); q.lineTo(0.062, 0.33); q.closePath(); };
    paint(c, C.DOOR, door);
    stroke(c, 'rgba(10,25,50,0.45)', 0.005, q => { for (const x of [-0.02, 0.02]) { q.moveTo(x, 0.2); q.lineTo(x, 0.33); } });
    drop(c, 0.038, 0.285, 0.009, C.GOLD);
    coal(c, -0.095, 0.035, 0.017);
    coal(c, 0.035, 0.035, 0.017);
    for (let i = 0; i < 5; i++) { const d = i - 2; coal(c, -0.03 + d * 0.028, 0.15 - d * d * 0.006, 0.009); }
    at('body', 'nose'); carrot(c, -0.03, 0.09, 0.1, 0.022, 0.12);
    at('head');
    paint(c, C.ICEL, q => sh.rrect(q, -0.215, -0.15, 0.215, -0.1, 0.012));
    K.part.merlons(c, C.ICE, -0.215, 0.215, -0.15, 0.085, 4, { mat: 'ice' });
    const mw = 0.43 / 7;
    paint(c, C.SNOW, q => { for (let i = 0; i < 4; i++) { const x = -0.215 + (2 * i + 0.5) * mw; q.moveTo(x - mw * 0.62, -0.232); q.quadraticCurveTo(x - mw * 0.5, -0.262, x, -0.258); q.quadraticCurveTo(x + mw * 0.6, -0.262, x + mw * 0.62, -0.232); q.quadraticCurveTo(x, -0.222, x - mw * 0.62, -0.232); q.closePath(); } }, { lw: 0.01 });
    icicles(c, -0.2, 0.2, -0.1, 7, 0.055);
    at('flag');
    K.limb(c, C.HANDLE, 0.012, [0, -0.15, 0, -0.42]);
    const pen = q => { q.moveTo(0.006, -0.42); q.quadraticCurveTo(0.08, -0.41, 0.13, -0.39); q.quadraticCurveTo(0.08, -0.37, 0.006, -0.36); q.closePath(); };
    paint(c, C.KNIT, pen, { lw: 0.011 });
    flake(c, 0.05, -0.39, 0.017, C.WOOL, 0.005);
  }

  // Ферзь — Снежная королева
  function snowQueen(c, o) {
    at('body');
    paint(c, C.CAPE, q => { q.moveTo(-0.07, -0.1); q.quadraticCurveTo(-0.2, 0.1, -0.25, 0.33); q.quadraticCurveTo(0, 0.36, 0.25, 0.33); q.quadraticCurveTo(0.2, 0.1, 0.07, -0.1); q.closePath(); });
    // ледяной воротник за головой
    paint(c, C.ICEL, q => sh.poly(q, [-0.09, -0.09, -0.135, -0.24, -0.07, -0.19, -0.045, -0.29, 0, -0.205, 0.045, -0.29, 0.07, -0.19, 0.135, -0.24, 0.09, -0.09]), { lw: 0.011 });
    at('armB'); twig(c, 0.06, -0.05, 0.19, 0.03);
    at('body');
    const gown = q => sh.robe(q, 0.07, 0.19, -0.085, 0.335);
    paint(c, C.SNOW, gown);
    K.hem(c, gown, C.ICE, 0.014, { clip: q => sh.rect(q, -0.3, 0.27, 0.3, 0.4) });
    paint(c, C.ICE, q => sh.poly(q, [-0.07, -0.08, 0.07, -0.08, 0, 0.06]), { lw: 0.01 });
    flake(c, -0.085, 0.13, 0.032, C.ICE, 0.008);
    flake(c, 0.075, 0.2, 0.026, C.ICE, 0.007);
    flake(c, -0.02, 0.25, 0.02, C.ICE, 0.006);
    at('head');
    ball(c, 0, -0.165, 0.08);
    snowFace(c, -0.015, -0.17, 0.072, { lashes: true, blush: true, teeth: 3 });
    at('head', 'nose'); carrot(c, -0.035, -0.162, 0.05, 0.012, 0.05);
    at('hat', 'hat'); K.part.crown(c, C.ICE, -0.262, 0.07, 0.07, 5, C.ICED);
    at('armF'); twig(c, -0.065, -0.05, -0.19, 0.03);
    at('handF', 'weapon');
    if (!o.bare) wand(c, -0.2, 0.03);
  }

  // Король — Дед-Снеговик в шубе, на голове ведро-корона
  function grandpa(c, o) {
    at('armB'); twig(c, 0.11, -0.03, 0.245, -0.1);
    at('body');
    const coat = q => sh.robe(q, 0.1, 0.22, -0.09, 0.335);
    paint(c, C.COAT, coat);
    K.hem(c, coat, C.FUR, 0.02, { clip: q => sh.rect(q, -0.3, 0.29, 0.3, 0.4), mat: 'fur' });
    ball(c, 0, 0.12, 0.07, { lw: 0.012 });
    paint(c, C.SNOW, q => sh.ell(q, 0, 0.13, 0.065, 0.17));
    for (const y of [0.03, 0.11, 0.19]) coal(c, -0.012, y, 0.012);
    for (const sg of [-1, 1]) paint(c, C.FUR, q => { q.moveTo(sg * 0.055, -0.07); q.quadraticCurveTo(sg * 0.085, 0.12, sg * 0.07, 0.3); q.lineTo(sg * 0.105, 0.3); q.quadraticCurveTo(sg * 0.12, 0.12, sg * 0.09, -0.08); q.closePath(); }, { mat: 'fur', lw: 0.012 });
    at('head');
    ball(c, 0, -0.15, 0.105);
    paint(c, C.FUR, q => { q.moveTo(-0.098, -0.13); q.quadraticCurveTo(-0.115, -0.03, -0.035, 0.012); q.quadraticCurveTo(-0.005, 0.03, 0.025, 0.01); q.quadraticCurveTo(0.1, -0.03, 0.09, -0.13); q.quadraticCurveTo(0, -0.085, -0.098, -0.13); q.closePath(); }, { mat: 'fur' });
    coal(c, -0.07, -0.175, 0.013);
    coal(c, 0.0, -0.175, 0.013);
    stroke(c, C.COAL, 0.008, q => { q.moveTo(-0.09, -0.2); q.quadraticCurveTo(-0.07, -0.21, -0.05, -0.2); q.moveTo(-0.018, -0.2); q.quadraticCurveTo(0.0, -0.21, 0.02, -0.2); });
    paint(c, C.FUR, q => { for (const sg of [-1, 1]) { const x = -0.03 + sg * 0.035; q.moveTo(-0.03, -0.13); q.quadraticCurveTo(x, -0.14, x + sg * 0.03, -0.112); q.quadraticCurveTo(x, -0.11, -0.03, -0.118); q.closePath(); } }, { mat: 'fur', lw: 0.01 });
    at('head', 'nose'); carrot(c, -0.03, -0.145, 0.095, 0.02, 0.06);
    at('hat', 'hat'); c.save(); c.translate(0, -0.235); bucketCrown(c, 0.085, 0.095); c.restore();
    at('armF'); twig(c, -0.11, -0.03, -0.25, 0.04);
    at('handF', 'weapon');
    if (!o.bare) staff(c, -0.26, 0.04);
  }

  // После мата — лужица, натёкшая через край подставки: в ней морковка, угольки, ветки, шуба и ведро-корона
  const MELT = { hat: [0.085, 0.262, 1.25], nose: [-0.045, 0.325, -0.3], k: 1.2 };
  const bucket = c => bucketCrown(c, 0.085, 0.095);
  const bigCarrot = c => carrot(c, 0, 0, 0.1, 0.021, 0);
  /** Контур лужицы, g — насколько она натекла (0…1). */
  const pool = (q, g) => {
    const X = x => x * g, Y = y => 0.345 + (y - 0.345) * g;
    q.moveTo(X(-0.31), Y(0.35)); q.bezierCurveTo(X(-0.315), Y(0.3), X(-0.2), Y(0.3), X(-0.12), Y(0.292)); q.bezierCurveTo(X(0), Y(0.28), X(0.12), Y(0.3), X(0.2), Y(0.295));
    q.bezierCurveTo(X(0.33), Y(0.3), X(0.34), Y(0.36), X(0.26), Y(0.385)); q.bezierCurveTo(X(0.2), Y(0.4), X(0.17), Y(0.425), X(0.09), Y(0.412)); q.bezierCurveTo(X(0), Y(0.4), X(-0.06), Y(0.435), X(-0.15), Y(0.415)); q.bezierCurveTo(X(-0.21), Y(0.4), X(-0.3), Y(0.4), X(-0.31), Y(0.35)); q.closePath();
  };
  function puddleKing(c) {
    const water = q => pool(q, 1);
    paint(c, C.WATER, water, { lw: 0.011, tex: false, bevel: 0.012, flat: true });
    c.save(); c.beginPath(); water(c); c.clip();
    paint(c, C.ICEL, q => sh.ell(q, -0.02, 0.345, 0.2, 0.034), { line: false, tex: false, bevel: false, flat: true });
    stroke(c, 'rgba(255,255,255,0.9)', 0.009, q => { q.moveTo(-0.26, 0.335); q.quadraticCurveTo(-0.2, 0.312, -0.1, 0.308); q.moveTo(0.17, 0.39); q.quadraticCurveTo(0.24, 0.378, 0.28, 0.355); q.moveTo(-0.16, 0.4); q.lineTo(-0.11, 0.405); });
    c.restore();
    // островки нерастаявшего снега
    paint(c, C.SNOW, q => { q.moveTo(-0.235, 0.35); q.quadraticCurveTo(-0.23, 0.3, -0.18, 0.302); q.quadraticCurveTo(-0.14, 0.29, -0.125, 0.335); q.quadraticCurveTo(-0.12, 0.358, -0.18, 0.36); q.quadraticCurveTo(-0.23, 0.365, -0.235, 0.35); q.closePath(); }, { lw: 0.011, tex: false, flat: true });
    paint(c, C.SNOW, q => sh.ell(q, 0.225, 0.345, 0.034, 0.02), { lw: 0.011, tex: false, flat: true });
    const heap = q => { q.moveTo(-0.09, 0.365); q.quadraticCurveTo(-0.1, 0.3, -0.03, 0.305); q.quadraticCurveTo(0.02, 0.265, 0.09, 0.285); q.quadraticCurveTo(0.18, 0.3, 0.165, 0.362); q.quadraticCurveTo(0.04, 0.385, -0.09, 0.365); q.closePath(); };
    paint(c, C.COAT, heap, { lw: 0.012, tex: false, flat: true });
    K.hem(c, heap, C.FUR, 0.016, { clip: q => sh.rect(q, -0.2, 0.345, 0.25, 0.4), mat: 'fur' });
    twig(c, -0.215, 0.385, -0.29, 0.325, 0.014);
    twig(c, 0.19, 0.395, 0.28, 0.375, 0.014);
    coal(c, -0.15, 0.375, 0.014);
    coal(c, 0.15, 0.4, 0.013);
    coal(c, -0.01, 0.4, 0.012);
    for (const [k, fn] of [['nose', bigCarrot], ['hat', bucket]]) { const m = MELT[k]; c.save(); c.translate(m[0], m[1]); c.rotate(m[2]); c.scale(MELT.k, MELT.k); fn(c); c.restore(); }
  }

  /* ----------------------------- Анимации ----------------------------- */
  const dirOf = (a, s, tx) => K.dirSign(a, s, tx);

  // СНЕЖОК: бросает снежок — от пряника откалывается кусок, жертва падает.
  async function snowkidCapture(a) {
    const s = a.attacker, v = a.victim, S = a.size, pp = s.puppet;
    const st = K.stand(a, 1.15), dir = st.dir;
    await a.all(K.walk(a, s, st.x, st.y), K.faceDir(a, s, dir));
    if (pp) await pp.to({ armF: { r: 1.4 }, body: { r: 0.14 }, hat: { r: 0.25 } }, 300, 'outQuad');
    else await a.tween(250, e => { s.rot = -dir * 0.12 * e; });
    const from = K.world(a, s, -0.3, 0.025, pp ? 'handF' : null);
    if (pp) { pp.hide('weapon'); pp.to({ armF: { r: -1.3 }, body: { r: -0.12 }, hat: { r: -0.2 } }, 150, 'outQuad'); } else s.rot = dir * 0.1;
    a.sound('snowthrow');
    const to = K.world(a, v, 0, -0.12);
    await W.fly(a, from, to, { h: 0.32, ms: 380, spin: 10, draw: W.snowball(a, 0.05) });
    a.sound('snowhit');
    W.snowBurst(a, to.x, to.y, { angle: dir > 0 ? 0 : PI, spread: 2.6 });
    if (W.isCookie(a, v)) W.bite(a, v, -dir);
    else { a.impact(to.x, to.y, { power: 0.9 }); W.pop(a, v.x, v.y - S * 0.45, 'fx.splat', 'Шмяк!', null, { at: v }); }
    if (pp) pp.to({ armF: { r: 0 }, body: { r: 0 }, hat: { r: 0 } }, 300); else s.rot = 0;
    await a.wait(220);
    await W.topple(a, v, dir, { dist: 0.25 });
    if (pp) pp.show('weapon');
    await K.finish(a);
  }

  // САНКИ: звон бубенцов, разгон, таран — жертва улетает; санки тормозят юзом.
  async function sleighCapture(a) {
    const s = a.attacker, v = a.victim, S = a.size, u = a.unit;
    const dir = dirOf(a, s, v.x);
    await K.faceDir(a, s, dir);
    a.sound('jingle');
    const x0 = s.x;
    await a.tween(240, e => { s.x = x0 - dir * S * 0.1 * e; }, 'outQuad');
    let spray = true;
    (async () => { while (spray) { W.snowDust(a, s.x - dir * S * 0.28, s.y + S * 0.32, { count: 2, speed: 60, size: 6 }); await a.wait(45); } })();
    const tx = v.x - dir * S * 0.32, ty = v.y;
    await a.moveTo(s, tx, ty, Math.min(560, 170 + Math.hypot(tx - s.x, ty - s.y) / S * 95), 'inQuad', { hop: 1.5 * u, steps: 3 });
    a.sound('hit'); a.sound('jingle');
    K.hit(a, v.x - dir * S * 0.12, v.y, dir, { power: 1.3, shake: 5, colors: ['#ffffff', '#dff0ff', '#bfe2f4'] });
    W.snowBurst(a, v.x, v.y + S * 0.1, { count: 20 });
    if (W.isCookie(a, v)) W.crumbs(a, v.x, v.y, { count: 10 });
    const launched = K.launch(a, v, { dx: dir * 1.7, dy: -0.4, h: 1.2, spin: dir * PI * 3, ms: 850 });
    await a.moveTo(s, a.to.x + dir * S * 0.14, a.to.y, 300, 'outQuad');
    spray = false;
    W.snowDust(a, s.x + dir * S * 0.22, s.y + S * 0.32, { count: 10, speed: 80 });
    await a.all(launched, a.moveTo(s, a.to.x, a.to.y, 220, 'inOutQuad'));
    await K.unface(a, s, 200);
  }
  /** Ход коня: звенят бубенцы. */
  async function sleighMove(a) {
    a.sound('jingle');
    if (K.puppets) K.puppet(a, a.attacker);
    try { await LC.Sets.moveFor(LC.Sets.get('classic'))(a); } finally { K.unpuppet(a.attacker); }
  }

  // МЕТЛА: два взмаха — жертву выметает с доски, она катится, вращаясь.
  async function sweeperCapture(a) {
    const s = a.attacker, v = a.victim, S = a.size;
    const st = K.stand(a, 0.62), dir = st.dir;
    await a.all(K.walk(a, s, st.x, st.y), K.faceDir(a, s, dir));
    const w = K.wield(a, s, { rest: 0, draw: (c, ang) => { c.save(); c.translate(-0.235, 0.03); c.rotate(ang); broom(c, 0, 0); c.restore(); } });
    for (let i = 0; i < 2; i++) {
      await a.tween(170, e => w.set(-0.65 * e, 0.25 * e), 'outQuad');
      a.sound('sweep');
      await a.tween(210, e => w.set(a.lerp(-0.65, 0.95, e), a.lerp(0.25, -0.35, e)), 'inOutQuad');
      W.snowDust(a, v.x - dir * S * 0.2, v.y + S * 0.3, { count: 9, speed: 80, angle: dir > 0 ? 0 : PI, spread: 1.2 });
      if (i === 0) { a.impact(v.x, v.y + S * 0.2, { power: 0.6 }); await a.tween(120, (e, t) => { v.rot = dir * 0.2 * Math.sin(PI * t); }); }
    }
    a.sound('whoosh');
    if (W.isCookie(a, v)) W.crumbs(a, v.x, v.y + S * 0.1, { count: 8, speed: 100 });
    if (v.puppet) v.puppet.flail = 1;
    const x0 = v.x, resting = a.wait(430).then(() => w.rest(280));
    await a.tween(750, (e, t) => {
      v.x = x0 + dir * S * 1.7 * e;
      v.rot = dir * PI * 3.2 * e;
      v.alpha = t > 0.55 ? 1 - (t - 0.55) / 0.45 : 1;
      if (Math.random() < 0.5) W.snowDust(a, v.x, v.y + S * 0.3, { count: 1, size: 5, speed: 20 });
    }, 'outQuad');
    await resting; w.off();
    await K.finish(a);
  }

  // КРЕПОСТЬ: залп из трёх сосулек — жертва замерзает и разлетается осколками.
  async function fortressCapture(a) {
    const s = a.attacker, v = a.victim, S = a.size, pp = s.puppet;
    const dir = dirOf(a, s, v.x);
    if (Math.hypot(v.x - s.x, v.y - s.y) > S * 2.6) {
      const st = K.stand(a, 2.2);
      await K.walk(a, s, st.x, st.y, { hop: 1.5, waddle: 0.05, speed: 0.75 });
    }
    await K.faceDir(a, s, dir);
    const stuck = [];
    const offStuck = W.unitLayer(a, v, ctx => {
      for (const p of stuck) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.ang); paint(ctx, C.ICE, q => { q.moveTo(-0.17, -0.036); q.lineTo(0.02, 0); q.lineTo(-0.17, 0.036); q.closePath(); }, { lw: 0.011 }); ctx.restore(); }
    });
    // сосульки летят в бок жертвы, обращённый к крепости (в рисунке жертвы — с учётом её поворота)
    const mv = v.sx < 0 ? -1 : 1, sideU = -dir * mv;
    const flights = [];
    for (let i = 0; i < 3; i++) {
      if (pp) pp.to({ head: { y: 0.025, sy: 0.92 } }, 90, 'outQuad').then(() => pp.to({ head: { y: 0, sy: 1 } }, 240, 'outBack'));
      a.sound('snowthrow');
      const from = K.world(a, s, -0.15 + i * 0.1, -0.2, pp ? 'head' : null);
      const to = K.world(a, v, sideU * (0.02 + 0.035 * i), -0.2 + i * 0.1);
      const h = 0.55 * S, ang = Math.atan2(to.y - from.y + 4 * h, to.x - from.x);
      flights.push(W.fly(a, from, to, { h: 0.55, ms: 420, draw: ctx => { ctx.scale(S, S); paint(ctx, C.ICE, q => { q.moveTo(-0.19, -0.04); q.lineTo(0.02, 0); q.lineTo(-0.19, 0.04); q.closePath(); }, { lw: 0.011 }); } }).then(() => {
        a.sound('icicle');
        W.iceShards(a, to.x, to.y, { count: 5, speed: 110 });
        a.impact(to.x, to.y, { power: 0.5, lines: false });
        const loc = K.local(a, v, to.x, to.y);
        stuck.push({ x: loc.x, y: loc.y, ang: mv < 0 ? PI - ang : ang });
      }));
      await a.wait(170);
    }
    await a.all(flights);
    // жертва замерзает и раскалывается
    v.tint = '#bfe2f4';
    a.sound('freeze');
    await a.tween(500, e => { v.tintAmount = 0.6 * e; if (Math.random() < 0.4) a.emit({ x: v.x + a.rand(-0.22, 0.22) * S, y: v.y + a.rand(-0.3, 0.3) * S, size: a.rand(1.5, 2.5) * a.unit, color: '#ffffff', shape: 'star', blend: 'lighter', life: 500 }); });
    a.sound('icecrack');
    await a.tween(160, (e, t) => { v.ox = Math.sin(t * 40) * 1.5 * a.unit; });
    v.ox = 0;
    offStuck();
    a.sound('shatter');
    W.iceShards(a, v.x, v.y - S * 0.05, { count: 18, speed: 240 });
    if (W.isCookie(a, v)) W.crumbs(a, v.x, v.y, { count: 14, speed: 200 });
    a.impact(v.x, v.y, { power: 1, target: null });
    await a.shatter(v, { grid: 4, force: 280, edge: '#e2f3fb' });
    await K.finish(a, { hop: 1.5, waddle: 0.05, speed: 0.75 });
  }

  // СНЕЖНАЯ КОРОЛЕВА: ледяной луч — жертва вмерзает в глыбу, глыба трескается и рассыпается.
  async function queenCapture(a) {
    const s = a.attacker, v = a.victim, S = a.size, u = a.unit, pp = s.puppet;
    const st = K.stand(a, 1.3), dir = st.dir;
    await a.all(K.walk(a, s, st.x, st.y), K.faceDir(a, s, dir));
    const GRIP = [-0.2, 0.03], LEN = 0.24;
    const w = K.wield(a, s, { rest: 0, draw: (c, ang) => { c.save(); c.translate(GRIP[0], GRIP[1]); c.rotate(ang); wand(c, 0, 0); c.restore(); } });
    const target = { x: v.x, y: v.y - S * 0.15 };
    const ang = K.aim(s, target.x - s.x, target.y - (s.y - S * 0.2), 1.1);
    await a.tween(240, e => w.set(-0.6 * e, 0.5 * e), 'outQuad');
    await a.tween(200, e => w.set(a.lerp(-0.6, ang, e), a.lerp(0.5, 0.15, e)), 'outBack');
    const tipW = () => {
      if (w.pp) return K.world(a, s, GRIP[0], GRIP[1] - LEN, 'handF');
      const t = K.tip(GRIP[0], GRIP[1], w.ang, LEN);
      return K.world(a, s, t[0], t[1]);
    };
    let beam = 0, charge = 0;
    const offB = a.layer(ctx => {
      const p = tipW();
      if (charge > 0.01) K.glow(ctx, p.x, p.y, S * 0.18 * charge, '#bfe8ff', charge);
      if (beam <= 0.01) return;
      const d = Math.hypot(target.x - p.x, target.y - p.y), an = Math.atan2(target.y - p.y, target.x - p.x);
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(an);
      ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      for (const [lw, col] of [[11, 'rgba(120,200,255,0.25)'], [5, 'rgba(170,225,255,0.8)'], [2, '#ffffff']]) {
        ctx.strokeStyle = col; ctx.lineWidth = lw * u * beam;
        ctx.beginPath(); ctx.moveTo(0, 0);
        for (let i = 1; i <= 16; i++) { const f = i / 16; ctx.lineTo(f * d * beam, Math.sin(f * 20 + a.scene.time / 35) * S * 0.012 * Math.sin(PI * f)); }
        ctx.stroke();
      }
      ctx.restore();
    });
    a.sound('freeze');
    await a.tween(250, e => { charge = e; });
    a.sound('zap');
    await a.tween(220, e => { beam = e; });
    // глыба льда нарастает снизу вверх
    let ice = 0, cracks = 0;
    const R = Math.random() * 1000;
    const offIce = W.unitLayer(a, v, ctx => {
      if (ice <= 0) return;
      const top = 0.36 - 0.78 * ice;
      const blk = q => sh.rrect(q, -0.26, top, 0.26, 0.36, 0.05);
      ctx.save();
      // прозрачный лёд: заливка и обводка прямо по холсту — жертва видна внутри
      const lg = ctx.createLinearGradient(-0.26, top, 0.26, 0.36);
      lg.addColorStop(0, 'rgba(236,249,255,0.62)'); lg.addColorStop(0.45, 'rgba(160,212,240,0.4)'); lg.addColorStop(1, 'rgba(96,164,214,0.58)');
      ctx.fillStyle = lg; ctx.beginPath(); blk(ctx); ctx.fill();
      stroke(ctx, 'rgba(38,84,124,0.85)', 0.014, blk);
      stroke(ctx, 'rgba(255,255,255,0.85)', 0.012, q => { q.moveTo(-0.2, top + 0.05); q.lineTo(-0.2, Math.min(0.3, top + 0.3)); q.moveTo(-0.16, top + 0.04); q.lineTo(-0.08, top + 0.04); });
      if (cracks > 0) {
        const r = K.rng(R);
        stroke(ctx, '#ffffff', 0.008, q => {
          for (let i = 0; i < 4; i++) {
            let x = (r() - 0.5) * 0.3, y = top + 0.05 + r() * 0.2;
            q.moveTo(x, y);
            for (let j = 0; j < 4 * cracks; j++) { x += (r() - 0.5) * 0.12; y += 0.06 + r() * 0.04; q.lineTo(x, Math.min(0.35, y)); }
          }
        });
      }
      ctx.restore();
    }, { flat: true });
    v.tint = '#bfe2f4';
    await a.tween(650, (e, t) => { ice = e; v.tintAmount = 0.45 * e; if (Math.random() < 0.5) a.emit({ x: v.x + a.rand(-0.25, 0.25) * S, y: v.y + S * 0.3 - e * S * 0.7, size: a.rand(1.5, 2.6) * u, color: '#ffffff', shape: 'star', blend: 'lighter', life: 450 }); }, 'outQuad');
    a.tween(200, e => { beam = 1 - e; charge = 1 - e; }).then(offB);
    a.sound('icecrack');
    await a.tween(420, e => { cracks = e; });
    offIce();
    a.sound('shatter'); a.sound('icicle');
    W.iceShards(a, v.x, v.y - S * 0.1, { count: 24, speed: 270 });
    if (W.isCookie(a, v)) W.crumbs(a, v.x, v.y, { count: 12, speed: 180 });
    a.impact(v.x, v.y - S * 0.1, { power: 1.1, target: null });
    a.decal('ice', a.victimAt.x, a.victimAt.y, { r: 0.4 });
    const sh_ = a.shatter(v, { grid: 4, force: 300, edge: '#e2f3fb' });
    await w.rest(240); w.off();
    await a.all(sh_, K.finish(a));
  }

  // ДЕД-СНЕГОВИК: поднимает посох — вьюга закручивается вокруг жертвы, поднимает её и уносит.
  async function grandpaCapture(a) {
    const s = a.attacker, v = a.victim, S = a.size, u = a.unit;
    const st = K.stand(a, 1.25), dir = st.dir;
    await a.all(K.walk(a, s, st.x, st.y, { speed: 0.8 }), K.faceDir(a, s, dir));
    const GRIP = [-0.26, 0.04];
    const w = K.wield(a, s, { rest: 0, draw: (c, ang) => { c.save(); c.translate(GRIP[0], GRIP[1]); c.rotate(ang); staff(c, 0, 0); c.restore(); } });
    await a.tween(320, e => w.set(-0.3 * e, 0.7 * e), 'outBack');
    a.sound('blizzard'); a.sound('sparkle');
    const sw = { k: 0 }, vx = v.x;
    const flakes = Array.from({ length: 30 }, () => ({ a0: a.rand(0, PI * 2), r: a.rand(0.16, 0.42), h: a.rand(-0.15, 1.05), sp: a.rand(3, 5.5), sz: a.rand(0.7, 1.5) }));
    const offW = a.layer(ctx => {
      if (sw.k <= 0.01) return;
      const t = a.scene.time / 1000, cx = v.x, cy = v.y - v.z;
      ctx.save();
      ctx.globalAlpha = Math.min(1, sw.k);
      ctx.strokeStyle = 'rgba(235,246,255,0.55)'; ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const y = cy + S * 0.3 - i * S * 0.28, r = S * (0.3 + 0.08 * i) * sw.k, a0 = t * (5 + i) + i * 2;
        ctx.lineWidth = (3.2 - i * 0.6) * u;
        ctx.beginPath(); ctx.ellipse(cx, y, r, r * 0.3, 0, a0, a0 + PI * 1.2); ctx.stroke();
      }
      for (const f of flakes) {
        const an = f.a0 + t * f.sp, x = cx + Math.cos(an) * f.r * S * sw.k, y = cy + S * 0.3 - f.h * S * 0.75 + Math.sin(an) * f.r * S * 0.28;
        ctx.fillStyle = 'rgba(40,80,130,0.3)'; ctx.beginPath(); ctx.arc(x + u * 0.6, y + u * 0.7, f.sz * 2 * u, 0, PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, f.sz * 2 * u, 0, PI * 2); ctx.fill();
      }
      ctx.restore();
    }, 'over', v);
    await a.tween(520, e => { sw.k = e; });
    a.sound('whoosh');
    if (v.puppet) { v.puppet.drop(['weapon', 'shield'], dir); v.puppet.flail = 1; }
    if (W.isCookie(a, v)) W.crumbs(a, v.x, v.y, { count: 8, speed: 120 });
    await a.tween(700, (e, t) => { v.z = S * 0.85 * e; v.rot = Math.sin(t * PI * 6) * 0.45 * e; v.x = vx + Math.sin(t * PI * 4) * S * 0.07; }, 'inOutSine');
    a.flash('#ffffff', 140, 0.22);
    W.snowBurst(a, v.x, v.y - v.z, { count: 14, gravity: 120 });
    const r0 = v.rot;
    await a.tween(480, e => { v.x = vx + dir * S * 2.4 * e; v.z = S * (0.85 + 0.6 * e); v.rot = r0 + dir * 5 * e; v.alpha = 1 - e; sw.k = 1 - e; }, 'inQuad');
    offW();
    await w.rest(220); w.off();
    await K.finish(a, { speed: 0.8 });
  }

  /* ------------------------------ Мат ------------------------------ */
  // Дед-Снеговик тает: тёплый воздух от пряников, снеговик оседает в лужицу, ведро-корона и морковка падают в неё.
  async function snowMelt(a) {
    const S = a.size, u = a.unit, k = a.victim, pp = k.puppet, fac = a.vfac;
    const fig = fac.units.k.scale || 1, mir = k.sx < 0 ? -1 : 1;
    const vd = await W.verdict(a, k, {
      glow: '#ffb347', ring: '#ff8a3a',
      particle: c => a.emit({ x: c.x + a.rand(-0.15, 0.15) * S, y: c.y - S * 0.1 + a.rand(-0.1, 0.1) * S, vx: (k.x - c.x) * a.rand(1.1, 1.5), vy: (k.y - S * 0.15 - c.y) * a.rand(1.1, 1.5), size: a.rand(1.5, 3) * u, color: a.pick(['#ffb347', '#ff8a3a', '#ffd27a']), shape: 'glow', blend: 'lighter', life: 700, fadeStart: 0.3 }),
      pose: pp ? pp.to({ head: { r: 0.12 }, armF: { r: 0.4 }, armB: { r: 0.5 } }, 520, 'outQuad') : null
    });
    vd.fade();
    a.focus([k], { zoom: 1.8, margin: { t: 2.2, b: 0.9, l: 1.4, r: 1.4 } });
    // картинка «после мата» — та же, что потом лежит на доске
    const fin = a.addSprite({ type: k.type, color: k.color, x: k.x, y: k.y, layer: 1 });
    Object.assign(fin, { image: a.view.fallenPiece ? a.view.fallenPiece('k', k.color) : null, alpha: 0, shadow: false });
    // подставка остаётся, на ней растёт лужица; ведро и морковка падают в неё
    const ptOf = (bone, x, y) => { const p = pp ? pp.point(bone, x, y) : [x, y]; return [p[0] * mir, p[1]]; };
    const angOf = bone => { if (!pp) return 0; const m = pp.mat(bone); return Math.atan2(m[1], m[0]) * mir; };
    const items = [
      { name: 'hat', from: ptOf('hat', 0, -0.235), r0: angOf('hat'), to: MELT.hat, t0: 0.22, dur: 0.42, draw: bucket, sound: 'icicle' },
      { name: 'nose', from: ptOf('head', -0.03, -0.145), r0: 0.06, to: MELT.nose, t0: 0.4, dur: 0.38, draw: bigCarrot, sound: 'plop' }
    ];
    let prog = 0, fade = 1, wet = 0;
    let offPad = () => {};
    if (pp) { pp.hide('stand'); offPad = W.unitLayer(a, fin, ctx => K.base(ctx, k.color, fac.trim), { layer: 'under', flat: true }); }
    const offPool = W.unitLayer(a, fin, ctx => {
      if (wet <= 0) return;
      ctx.globalAlpha = fade;
      paint(ctx, C.WATER, q => pool(q, wet), { lw: 0.011, tex: false, bevel: 0.012, flat: true });
    }, { layer: 'under', flat: true, fig });
    const offObj = W.unitLayer(a, fin, ctx => {
      ctx.globalAlpha = fade;
      for (const it of items) {
        if (!it.out) continue;
        const t = Math.min(1, (prog - it.t0) / it.dur), e = a.ease.inQuad(t);
        const x = a.lerp(it.from[0], it.to[0], t), y = a.lerp(it.from[1], it.to[1], e) - Math.sin(PI * t) * 0.08;
        ctx.save(); ctx.translate(x, y); ctx.rotate(a.lerp(it.r0, it.to[2], t)); const z = a.lerp(1, MELT.k, t); ctx.scale(z, z); it.draw(ctx); ctx.restore();
      }
    }, { flat: true, fig });
    k.pivotY = 0.35;
    k.tint = '#cfe6f5';
    const sx0 = k.sx;
    if (pp) pp.to({ head: { r: 0.6 }, armF: { r: -1.1 }, armB: { r: 1.1 }, body: { r: 0.05 }, hat: { r: 0.3 } }, 1400, 'inOutSine');
    a.sound('melt');
    await a.tween(1900, (e, t) => {
      prog = t;
      const m = a.ease.inOutSine(t);
      k.sy = 1 - 0.9 * m; k.sx = sx0 * (1 + 0.35 * m);
      k.tintAmount = 0.5 * m;
      wet = Math.min(1, t * 1.5);
      for (const it of items) {
        if (!it.out && t >= it.t0) { it.out = true; if (pp) pp.hide(it.name); }
        if (it.out && !it.landed && t >= it.t0 + it.dur) {
          it.landed = true;
          const p = a.lift(fin, fin.x + it.to[0] * fig * S, fin.y + ((it.to[1] - 0.35) * fig + 0.35) * S);
          a.sound(it.sound);
          a.burst(p.x, p.y, { count: 8, colors: ['#ffffff', C.ICEL, C.WATER], speed: 90, size: 2, life: 450, gravity: 400, angle: -PI / 2, spread: 2 });
        }
      }
      if (Math.random() < 0.35) a.smoke(k.x + a.rand(-0.15, 0.15) * S, k.y - S * 0.3 * (1 - m), { count: 1, size: 7, speed: 22, colors: ['rgba(240,248,255,0.55)'] });
      if (Math.random() < 0.4) a.emit({ x: k.x + a.rand(-0.2, 0.2) * S, y: k.y + S * 0.05, vy: a.rand(20, 70) * u, gravity: 500 * u, size: a.rand(1.4, 2.4) * u, color: a.pick([C.ICE, C.ICEL, '#ffffff']), life: 500, floor: k.y + S * 0.35 });
    }, 'linear');
    a.sound('drip');
    if (pp) pp.life = 0;
    await a.tween(450, e => { fin.alpha = e; k.alpha = 1 - e; fade = 1 - e; });
    offObj(); offPool(); offPad();
    k.visible = false;
    a.unfocus();
    await a.wait(300);
  }

  /* ------------------------------ Фракция ------------------------------ */
  K.faction({
    id: 'snowmen', name: 'Снеговики', trim: '#5f9fd6', snowy: true, mate: snowMelt,
    fallen: { lie: false, draw: puddleKing },
    units: {
      p: {
        name: 'Снежок', scale: 0.92, draw: snowkid, face: 0.11,
        rig: { gait: 'glide', jiggle: { hat: 1.4 }, bones: { body: [0, 0.32], hat: [0, 0.0, 'body'], armF: [-0.14, 0.11], handF: [-0.28, 0.04], armB: [0.14, 0.11] } }
      },
      n: {
        name: 'Снеговик на санках', draw: sleigh, face: -0.12,
        rig: { gait: 'gallop', stride: 0.4, jiggle: { scarf: 2.2 }, bones: { mount: [0, 0.3], mhead: [-0.165, 0.195, 'mount'], body: [0.03, 0.2], head: [0.02, -0.04], scarf: [0.07, -0.035, 'body'], armF: [-0.06, 0.03], handF: [-0.17, -0.085], armB: [0.12, 0.04] } }
      },
      b: {
        name: 'Снеговик с метлой', draw: sweeper, face: -0.17,
        rig: { gait: 'glide', jiggle: { hat: 0.9 }, bones: { body: [0, 0.33], head: [0, -0.1], hat: [0, -0.23, 'head'], armF: [-0.085, -0.02], handF: [-0.225, 0.03], armB: [0.085, -0.03] } }
      },
      r: {
        name: 'Ледяная крепость', draw: fortress, face: 0.05,
        rig: { gait: 'heavy', stride: 0.42, jiggle: { flag: 2 }, bones: { body: [0, 0.33], head: [0, -0.1], flag: [0, -0.15, 'head'] } }
      },
      q: {
        name: 'Снежная королева', draw: snowQueen, face: -0.165,
        rig: { gait: 'glide', jiggle: { hat: 0.5 }, bones: { body: [0, 0.33], head: [0, -0.09], hat: [0, -0.23, 'head'], armF: [-0.065, -0.05], handF: [-0.19, 0.03], armB: [0.06, -0.05] } }
      },
      k: {
        name: 'Дед-Снеговик', draw: grandpa, face: -0.16,
        rig: { gait: 'glide', jiggle: { hat: 0.5 }, bones: { body: [0, 0.33], head: [0, -0.07], hat: [0, -0.235, 'head'], armF: [-0.11, -0.03], handF: [-0.25, 0.04], armB: [0.11, -0.03] } }
      }
    },
    captures: { p: snowkidCapture, n: sleighCapture, b: sweeperCapture, r: fortressCapture, q: queenCapture, k: grandpaCapture },
    move: { n: sleighMove }
  });
})(typeof window !== 'undefined' ? window : globalThis);
