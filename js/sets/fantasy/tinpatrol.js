/* ==========================================================================
 *  «Заводные жестянки», белые — «Звёздный патруль»:
 *  серебристая жесть, синие и красные детали, жёлтые звёзды.
 *    Пешка  — заводной солдатик: из груди на пружине вылетает боксёрская перчатка
 *    Конь   — попрыгун на пружине: прыгает жертве на голову и сплющивает её в блин
 *    Слон   — лучемётчик: кольца из лучемёта уменьшают жертву до крошки
 *    Ладья  — жестяной танк: стреляет пробкой на верёвочке
 *    Ферзь  — робот-ракета: взлетает и пикирует на жертву — «Бабах!»
 *    Король — робот-командир: радар, лучи из глаз — жертва разваливается на винтики
 * ========================================================================== */
(function (root) {
  'use strict';
  const LC = root.LC, K = LC.Fantasy, T = K.Tin;
  const { sh, paint, stroke, glow, PI, OUT, at } = K;
  const { SILVER, SEAM, BLUE, RED, YEL, LAMP, GOLD, DARK, CREAM, GLASS, ROD } = T.C;
  const { drawCoil, star, windKey, bellows, claw, antenna, wheel, band, pop, screws, faceDown, springBurst } = T;
  const CORK = '#c8955a';
  K.mat(CORK, 'wood');

  /* ------------------------------ Детали ------------------------------ */
  /** Круглый глаз-лампа с бликом; зрачок смотрит вперёд (влево). */
  function eye(c, x, y, r, col, gl) {
    glow(c, x, y, r * 2.2, gl || '#ffd84a', 0.5);
    paint(c, col || YEL, q => sh.circle(q, x, y, r), { lw: 0.01, bevel: r * 0.25 });
    c.fillStyle = OUT; c.beginPath(); sh.circle(c, x - r * 0.36, y + r * 0.05, r * 0.44); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); sh.circle(c, x - r * 0.15, y - r * 0.3, r * 0.2); c.fill();
  }
  /** Ряд лампочек: красная, жёлтая, зелёная. */
  function lamps(c, x0, y, dx, r) {
    [RED, YEL, LAMP].forEach((col, i) => {
      glow(c, x0 + i * dx, y, r * 2.1, col, 0.45);
      paint(c, col, q => sh.circle(q, x0 + i * dx, y, r), { lw: 0.009, bevel: r * 0.33 });
    });
  }
  /** Наплечник-диск с заклёпкой. */
  function shoulder(c, x, y, r, col) {
    paint(c, col || RED, q => sh.circle(q, x, y, r), { lw: 0.012 });
    K.rivet(c, x, y, r * 0.32);
  }
  /** Стеклянный колпак: прозрачная заливка, контур и блики. */
  function bubble(c, x, y, r) {
    c.fillStyle = 'rgba(205,232,255,0.24)';
    c.beginPath(); sh.circle(c, x, y, r); c.fill();
    c.lineWidth = K.olw(c, K.LW); c.strokeStyle = OUT; c.stroke();
    stroke(c, 'rgba(255,255,255,0.85)', r * 0.12, q => q.arc(x, y, r * 0.76, PI * 1.08, PI * 1.42));
    c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); sh.circle(c, x - r * 0.25, y - r * 0.72, r * 0.07); c.fill();
  }

  function boxLeg(c, x0, x1, top, wide) {
    top = top || 0.18;
    paint(c, SILVER, q => sh.rrect(q, x0, top, x1, 0.31, 0.012));
    stroke(c, 'rgba(20,24,40,0.45)', 0.006, q => sh.line(q, [x0 + 0.004, (top + 0.31) / 2, x1 - 0.004, (top + 0.31) / 2]));
    paint(c, BLUE, q => sh.rrect(q, x0 - (wide || 0.03), 0.294, x1 + 0.01, 0.348, 0.018));
  }
  /** Панель на груди солдатика: лампочки, циферблат, звезда патруля, решётка динамика. */
  function chestPanel(c) {
    const pan = q => sh.rrect(q, -0.088, -0.048, 0.088, 0.128, 0.02);
    paint(c, BLUE, pan, { lw: 0.013 });
    K.hem(c, pan, SEAM, 0.006);
    lamps(c, -0.05, -0.016, 0.05, 0.015);
    dial(c, -0.036, 0.058, 0.033);
    paint(c, YEL, q => star(q, 0.04, 0.057, 0.031, 0.013, 5), { lw: 0.01 });
    stroke(c, 'rgba(10,16,34,0.75)', 0.008, q => { for (const x of [-0.05, -0.025, 0, 0.025, 0.05]) sh.line(q, [x, 0.1, x, 0.114]); });
  }
  /** Циферблат со стрелкой. */
  function dial(c, x, y, r) {
    paint(c, CREAM, q => sh.circle(q, x, y, r), { lw: 0.011, tex: false });
    stroke(c, 'rgba(30,30,40,0.7)', r * 0.12, q => {
      for (let i = 0; i < 7; i++) { const an = PI * (0.9 + i / 6 * 1.2); sh.line(q, [x + Math.cos(an) * r * 0.7, y + Math.sin(an) * r * 0.7, x + Math.cos(an) * r * 0.9, y + Math.sin(an) * r * 0.9]); }
    });
    stroke(c, RED, r * 0.18, q => sh.line(q, [x, y, x + r * 0.42, y - r * 0.66]));
    K.rivet(c, x, y, r * 0.18, DARK);
  }
  function patrolHead(c) {
    for (const sg of [-1, 1]) paint(c, RED, q => sh.rrect(q, sg * 0.098 - 0.017, -0.19, sg * 0.098 + 0.017, -0.14, 0.008), { lw: 0.011 });
    const hd = q => sh.rrect(q, -0.095, -0.25, 0.095, -0.085, 0.032);
    paint(c, SILVER, hd);
    K.hem(c, hd, SEAM, 0.007);
    paint(c, GLASS, q => sh.rrect(q, -0.076, -0.222, 0.076, -0.148, 0.024), { lw: 0.012 });
    for (const x of [-0.036, 0.036]) eye(c, x, -0.185, 0.024);
    grille(c, -0.048, -0.137, 0.048, -0.104);
    for (const x of [-0.06, 0, 0.06]) K.rivet(c, x, -0.236, 0.0065);
  }
  /** Рот-решётка. */
  function grille(c, x0, y0, x1, y1) {
    paint(c, RED, q => sh.rrect(q, x0, y0, x1, y1, 0.008), { lw: 0.011 });
    const n = Math.max(3, Math.round((x1 - x0) / 0.02));
    stroke(c, 'rgba(30,8,8,0.75)', 0.007, q => { for (let i = 1; i < n; i++) { const x = x0 + (x1 - x0) * i / n; sh.line(q, [x, y0 + 0.006, x, y1 - 0.006]); } });
  }
  /** Боксёрская перчатка кулаком к −x; (x, y) — центр кулака. */
  function boxingGlove(c, x, y, k) {
    paint(c, CREAM, q => sh.rrect(q, x + 0.034 * k, y - 0.03 * k, x + 0.062 * k, y + 0.03 * k, 0.008 * k), { lw: 0.011 });
    paint(c, RED, q => {
      q.moveTo(x + 0.038 * k, y - 0.043 * k);
      q.bezierCurveTo(x - 0.01 * k, y - 0.062 * k, x - 0.052 * k, y - 0.046 * k, x - 0.054 * k, y - 0.004 * k);
      q.bezierCurveTo(x - 0.056 * k, y + 0.04 * k, x - 0.012 * k, y + 0.056 * k, x + 0.038 * k, y + 0.043 * k);
      q.closePath();
    }, { lw: 0.013 });
    paint(c, RED, q => sh.ell(q, x + 0.004 * k, y + 0.032 * k, 0.024 * k, 0.014 * k, -0.25), { lw: 0.01 });
    stroke(c, 'rgba(70,8,8,0.5)', 0.005, q => { q.moveTo(x - 0.03 * k, y - 0.036 * k); q.quadraticCurveTo(x - 0.018 * k, y - 0.004 * k, x - 0.034 * k, y + 0.024 * k); });
  }

  /* ------------------------------- Юниты ------------------------------- */
  // Пешка — заводной солдатик
  function trooper(c, o) {
    at('legF'); boxLeg(c, -0.078, -0.022);
    at('legB'); boxLeg(c, 0.022, 0.078);
    at('key', 'key'); windKey(c, 0.13, -0.005, 1.05, GOLD);
    at('armB');
    bellows(c, SILVER, 0.118, -0.03, 0.15, 0.084, 0.045, 4);
    claw(c, 0.152, 0.1, -0.15, DARK, RED);
    at('body');
    paint(c, DARK, q => sh.rrect(q, -0.032, -0.105, 0.032, -0.06, 0.008), { lw: 0.012 });
    const box = q => sh.rrect(q, -0.125, -0.075, 0.125, 0.205, 0.034);
    paint(c, SILVER, box);
    K.hem(c, box, SEAM, 0.009);
    for (const y of [-0.02, 0.1]) for (const sg of [-1, 1]) paint(c, SEAM, q => sh.rect(q, sg * 0.124 - 0.007, y, sg * 0.124 + 0.007, y + 0.022), { lw: 0.008, tex: false });
    paint(c, RED, q => sh.rect(q, -0.127, 0.148, 0.127, 0.184), { lw: 0.012 });
    for (const x of [-0.1, -0.035, 0.035, 0.1]) K.rivet(c, x, 0.166, 0.0075);
    shoulder(c, 0.121, -0.035, 0.028);
    at('body', 'hatch');
    chestPanel(c);
    at('armF');
    bellows(c, SILVER, -0.118, -0.03, -0.152, 0.084, 0.045, 4);
    shoulder(c, -0.121, -0.035, 0.028);
    at('handF');
    claw(c, -0.155, 0.1, 0.15, DARK, RED);
    at('head');
    patrolHead(c);
    at('ant');
    antenna(c, 0.03, -0.248, 0.047, -0.335, RED, '#ff6a5a');
  }

  // Конь — попрыгун на пружине
  function pogo(c, o) {
    at('spring');
    paint(c, RED, q => sh.rrect(q, -0.068, 0.3, 0.068, 0.346, 0.02), { lw: 0.012 });
    paint(c, SILVER, q => sh.rrect(q, -0.042, 0.286, 0.042, 0.308, 0.008), { lw: 0.01 });
    drawCoil(c, 0, 0.29, 0, 0.13, 5, 0.05, 0.018);
    at('key', 'key'); windKey(c, 0.112, 0.012, 1.0, GOLD);
    at('armB');
    bellows(c, SILVER, 0.105, -0.01, 0.168, 0.045, 0.04, 3);
    claw(c, 0.174, 0.058, -0.55, DARK, RED);
    at('body');
    paint(c, DARK, q => sh.rrect(q, -0.046, 0.098, 0.046, 0.15, 0.012), { lw: 0.012 });
    const ball = q => sh.ell(q, 0, 0.02, 0.124, 0.112);
    paint(c, SILVER, ball);
    K.hem(c, ball, SEAM, 0.008);
    paint(c, BLUE, q => band(q, 0, 0.02, 0.124, 0.112, 0.036, 0.086), { lw: 0.011 });
    for (const x of [-0.08, -0.027, 0.027, 0.08]) K.rivet(c, x, 0.061, 0.0065);
    lamps(c, -0.045, -0.03, 0.045, 0.014);
    paint(c, YEL, q => star(q, 0, 0.112, 0.016, 0.007, 5), { lw: 0.008 });
    shoulder(c, 0.105, -0.01, 0.022);
    at('armF');
    bellows(c, SILVER, -0.105, -0.01, -0.168, 0.045, 0.04, 3);
    shoulder(c, -0.105, -0.01, 0.022);
    at('handF');
    claw(c, -0.174, 0.058, 0.55, DARK, RED);
    at('head');
    paint(c, DARK, q => sh.rrect(q, -0.026, -0.105, 0.026, -0.07, 0.008), { lw: 0.011 });
    for (const sg of [-1, 1]) paint(c, RED, q => sh.circle(q, sg * 0.083, -0.16, 0.021), { lw: 0.011 });
    const hd = q => sh.rrect(q, -0.082, -0.235, 0.082, -0.088, 0.05);
    paint(c, SILVER, hd);
    K.hem(c, hd, SEAM, 0.007);
    paint(c, GLASS, q => sh.rrect(q, -0.066, -0.192, 0.066, -0.134, 0.028), { lw: 0.011 });
    for (const x of [-0.03, 0.03]) eye(c, x, -0.163, 0.021);
    grille(c, -0.034, -0.124, 0.034, -0.1);
    at('ant');
    drawCoil(c, 0, -0.232, 0, -0.302, 3, 0.012, 0.008);
    glow(c, 0, -0.315, 0.045, '#ffe066', 0.55);
    paint(c, YEL, q => sh.circle(q, 0, -0.315, 0.018), { lw: 0.01, bevel: 0.005 });
  }

  // Слон — лучемётчик
  function rayGun(c) {
    paint(c, DARK, q => sh.rrect(q, -0.178, 0.044, -0.156, 0.098, 0.007), { lw: 0.01 });
    paint(c, YEL, q => sh.poly(q, [-0.17, 0.012, -0.142, -0.012, -0.152, 0.03]), { lw: 0.009 });
    paint(c, SILVER, q => sh.rect(q, -0.292, 0.027, -0.218, 0.043), { lw: 0.01 });
    paint(c, RED, q => sh.ell(q, -0.19, 0.035, 0.043, 0.03), { lw: 0.012 });
    paint(c, GLASS, q => sh.circle(q, -0.186, 0.03, 0.012), { lw: 0.008 });
    c.fillStyle = 'rgba(255,255,255,0.8)'; c.beginPath(); sh.circle(c, -0.19, 0.026, 0.004); c.fill();
    for (const [x, r] of [[-0.238, 0.026], [-0.258, 0.021], [-0.276, 0.016]]) paint(c, YEL, q => sh.ell(q, x, 0.035, 0.0065, r), { lw: 0.009 });
    glow(c, -0.3, 0.035, 0.032, '#7dff8a', 0.6);
    paint(c, LAMP, q => sh.circle(q, -0.3, 0.035, 0.012), { lw: 0.009, bevel: 0.004 });
  }
  function gunner(c, o) {
    at('legF'); boxLeg(c, -0.066, -0.018, 0.17, 0.026);
    at('legB'); boxLeg(c, 0.018, 0.066, 0.17, 0.026);
    at('key', 'key'); windKey(c, 0.13, 0.03, 1.0, GOLD);
    at('armB');
    bellows(c, SILVER, 0.098, -0.035, 0.128, 0.078, 0.04, 4);
    claw(c, 0.13, 0.094, -0.15, DARK, RED);
    at('body');
    paint(c, RED, q => sh.rrect(q, 0.07, -0.055, 0.135, 0.13, 0.03), { lw: 0.012 });
    stroke(c, 'rgba(255,230,220,0.6)', 0.007, q => sh.line(q, [0.084, -0.03, 0.084, 0.1]));
    const torso = q => sh.rrect(q, -0.104, -0.07, 0.104, 0.185, 0.03);
    paint(c, SILVER, torso);
    K.hem(c, torso, SEAM, 0.008);
    paint(c, RED, q => sh.poly(q, [-0.088, -0.048, -0.052, -0.048, 0, 0.004, 0.052, -0.048, 0.088, -0.048, 0, 0.05]), { lw: 0.011 });
    paint(c, YEL, q => sh.poly(q, [-0.008, 0.052, 0.018, 0.052, 0.004, 0.074, 0.02, 0.074, -0.014, 0.11, -0.002, 0.084, -0.018, 0.084]), { lw: 0.008 });
    paint(c, BLUE, q => sh.rect(q, -0.106, 0.122, 0.106, 0.156), { lw: 0.011 });
    paint(c, GOLD, q => sh.rrect(q, -0.022, 0.118, 0.022, 0.16, 0.008), { lw: 0.009 });
    paint(c, GOLD, q => sh.rrect(q, -0.072, -0.088, 0.072, -0.062, 0.01), { lw: 0.011 });
    shoulder(c, 0.1, -0.035, 0.024);
    at('armF');
    bellows(c, SILVER, -0.1, -0.035, -0.158, 0.06, 0.04, 4);
    shoulder(c, -0.1, -0.035, 0.024);
    at('handF', 'weapon');
    if (!o.bare) rayGun(c);
    at('handF');
    claw(c, -0.164, 0.066, 0.55, DARK, RED);
    at('head');
    const hd = q => sh.rrect(q, -0.058, -0.205, 0.058, -0.092, 0.024);
    paint(c, SILVER, hd);
    K.hem(c, hd, SEAM, 0.006);
    paint(c, GLASS, q => sh.rrect(q, -0.05, -0.172, 0.05, -0.142, 0.014), { lw: 0.01 });
    glow(c, -0.01, -0.157, 0.06, '#6ff0ff', 0.6);
    stroke(c, '#9ff6ff', 0.01, q => sh.line(q, [-0.038, -0.157, 0.026, -0.157]));
    stroke(c, 'rgba(20,24,40,0.6)', 0.006, q => { for (const x of [-0.024, -0.008, 0.008, 0.024]) sh.line(q, [x, -0.128, x, -0.108]); });
    bubble(c, 0, -0.152, 0.1);
    at('ant');
    antenna(c, 0.0, -0.252, 0.016, -0.31, RED, '#ff6a5a');
  }

  // Ладья — жестяной танк
  function tank(c, o) {
    at('root');
    const tr = q => sh.rrect(q, -0.255, 0.215, 0.24, 0.336, 0.06);
    paint(c, '#2b2a31', tr, { lw: 0.013 });
    stroke(c, 'rgba(255,255,255,0.16)', 0.007, q => { for (let x = -0.2; x < 0.2; x += 0.036) { sh.line(q, [x, 0.219, x + 0.01, 0.229]); sh.line(q, [x, 0.332, x + 0.01, 0.322]); } });
    [-0.19, -0.065, 0.06, 0.178].forEach((x, i) => { at('w' + (i + 1)); wheel(c, x, 0.276, 0.043, BLUE); });
    at('key', 'key'); windKey(c, 0.228, 0.165, 1.0, GOLD);
    at('body');
    paint(c, BLUE, q => sh.poly(q, [-0.272, 0.226, -0.216, 0.126, 0.205, 0.126, 0.25, 0.226]), { lw: 0.013 });
    paint(c, SILVER, q => sh.rrect(q, -0.228, 0.108, 0.218, 0.14, 0.012), { lw: 0.012 });
    paint(c, DARK, q => sh.rrect(q, 0.19, 0.072, 0.214, 0.112, 0.006), { lw: 0.009 });
    paint(c, YEL, q => star(q, 0.015, 0.18, 0.033, 0.014, 5), { lw: 0.01 });
    for (const x of [-0.18, -0.1, 0.11, 0.19]) K.rivet(c, x, 0.183, 0.007);
    glow(c, -0.236, 0.165, 0.05, '#ffe066', 0.5);
    paint(c, YEL, q => sh.circle(q, -0.236, 0.165, 0.016), { lw: 0.009, bevel: 0.005 });
    at('barrel');
    paint(c, SILVER, q => sh.rect(q, -0.335, 0.036, -0.08, 0.064), { lw: 0.012 });
    stroke(c, 'rgba(255,255,255,0.6)', 0.006, q => sh.line(q, [-0.33, 0.043, -0.1, 0.043]));
    paint(c, RED, q => sh.rrect(q, -0.348, 0.026, -0.318, 0.074, 0.008), { lw: 0.011 });
    at('barrel', 'cork');
    paint(c, CORK, q => sh.poly(q, [-0.372, 0.034, -0.346, 0.03, -0.346, 0.07, -0.372, 0.066]), { lw: 0.01 });
    at('pilot');
    const ph = q => sh.rrect(q, -0.042, -0.125, 0.042, -0.03, 0.02);
    paint(c, SILVER, ph);
    paint(c, GLASS, q => sh.rrect(q, -0.034, -0.103, 0.034, -0.068, 0.012), { lw: 0.009 });
    for (const x of [-0.016, 0.016]) eye(c, x, -0.086, 0.011);
    at('ant');
    antenna(c, 0.018, -0.122, 0.034, -0.185, RED, '#ff6a5a');
    at('turret');
    const tu = q => {
      q.moveTo(-0.13, 0.112); q.lineTo(-0.122, 0.03); q.quadraticCurveTo(-0.112, -0.03, -0.045, -0.034);
      q.lineTo(0.06, -0.034); q.quadraticCurveTo(0.13, -0.03, 0.136, 0.03); q.lineTo(0.142, 0.112); q.closePath();
    };
    paint(c, SILVER, tu);
    K.hem(c, tu, SEAM, 0.008);
    paint(c, RED, q => sh.rect(q, -0.128, 0.064, 0.14, 0.09), { lw: 0.011 });
    for (const x of [-0.09, 0.0, 0.09]) K.rivet(c, x, 0.077, 0.006);
    paint(c, DARK, q => sh.ell(q, 0.0, -0.034, 0.052, 0.012), { lw: 0.01 });
    paint(c, GLASS, q => sh.rrect(q, -0.1, 0.0, -0.06, 0.04, 0.01), { lw: 0.009 });
  }

  // Ферзь — робот-ракета
  function fin(c, sg) {
    paint(c, RED, q => { q.moveTo(sg * 0.062, 0.118); q.quadraticCurveTo(sg * 0.172, 0.2, sg * 0.166, 0.335); q.lineTo(sg * 0.062, 0.292); q.closePath(); }, { lw: 0.012 });
  }
  function rocketBot(c, o) {
    at('key', 'key'); windKey(c, 0.086, 0.06, 1.0, GOLD);
    at('armB');
    bellows(c, SILVER, 0.085, -0.005, 0.135, 0.095, 0.04, 4);
    claw(c, 0.138, 0.108, -0.3, DARK, RED);
    at('body');
    fin(c, 1);
    paint(c, DARK, q => sh.poly(q, [-0.046, 0.276, 0.046, 0.276, 0.062, 0.334, -0.062, 0.334]), { lw: 0.012 });
    const tube = q => sh.rrect(q, -0.092, -0.13, 0.092, 0.288, 0.046);
    paint(c, SILVER, tube);
    K.hem(c, tube, SEAM, 0.008);
    for (const [y0, y1] of [[-0.09, -0.064], [0.198, 0.232]]) {
      paint(c, BLUE, q => sh.rect(q, -0.093, y0, 0.093, y1), { lw: 0.011 });
      for (const x of [-0.06, 0, 0.06]) K.rivet(c, x, (y0 + y1) / 2, 0.006);
    }
    paint(c, GOLD, q => sh.circle(q, 0, 0.065, 0.05), { lw: 0.012 });
    paint(c, GLASS, q => sh.circle(q, 0, 0.065, 0.037), { lw: 0.01 });
    paint(c, YEL, q => star(q, 0, 0.068, 0.026, 0.011, 5), { lw: 0.008 });
    stroke(c, 'rgba(255,255,255,0.6)', 0.006, q => q.arc(0, 0.065, 0.028, PI * 1.1, PI * 1.45));
    for (let i = 0; i < 6; i++) { const an = i * PI / 3; K.rivet(c, Math.cos(an) * 0.044, 0.065 + Math.sin(an) * 0.044, 0.005, DARK); }
    lamps(c, -0.03, -0.03, 0.03, 0.011);
    fin(c, -1);
    paint(c, RED, q => sh.poly(q, [-0.013, 0.205, 0.013, 0.205, 0.02, 0.336, -0.02, 0.336]), { lw: 0.011 });
    shoulder(c, 0.088, -0.005, 0.022, BLUE);
    at('armF');
    bellows(c, SILVER, -0.085, -0.005, -0.135, 0.095, 0.04, 4);
    shoulder(c, -0.088, -0.005, 0.022, BLUE);
    at('handF');
    claw(c, -0.138, 0.108, 0.3, DARK, RED);
    at('head');
    paint(c, SILVER, q => sh.rrect(q, -0.098, -0.128, 0.098, -0.1, 0.01), { lw: 0.011 });
    const cone = q => { q.moveTo(-0.092, -0.118); q.bezierCurveTo(-0.09, -0.24, -0.032, -0.33, 0, -0.372); q.bezierCurveTo(0.032, -0.33, 0.09, -0.24, 0.092, -0.118); q.closePath(); };
    paint(c, RED, cone);
    stroke(c, 'rgba(255,220,210,0.55)', 0.008, q => { q.moveTo(-0.06, -0.14); q.bezierCurveTo(-0.058, -0.23, -0.025, -0.3, -0.006, -0.34); });
    for (const x of [-0.032, 0.03]) eye(c, x, -0.18, 0.021);
    grille(c, -0.036, -0.148, 0.032, -0.127);
    glow(c, 0, -0.376, 0.04, '#ffe066', 0.5);
    paint(c, YEL, q => sh.circle(q, 0, -0.376, 0.014), { lw: 0.009, bevel: 0.004 });
  }

  // Король — робот-командир
  function commander(c, o) {
    at('legF'); boxLeg(c, -0.105, -0.032, 0.19, 0.03);
    at('legB'); boxLeg(c, 0.032, 0.105, 0.19, 0.03);
    at('key', 'key'); windKey(c, 0.15, 0.0, 1.15, GOLD);
    at('armB');
    bellows(c, SILVER, 0.145, -0.045, 0.182, 0.088, 0.05, 4);
    claw(c, 0.186, 0.104, -0.2, DARK, RED);
    at('body');
    paint(c, DARK, q => sh.rrect(q, -0.04, -0.112, 0.04, -0.07, 0.008), { lw: 0.012 });
    const torso = q => sh.rrect(q, -0.152, -0.092, 0.152, 0.215, 0.04);
    paint(c, SILVER, torso);
    K.hem(c, torso, SEAM, 0.01);
    const pan = q => sh.rrect(q, -0.118, -0.062, 0.118, 0.124, 0.022);
    paint(c, BLUE, pan, { lw: 0.012 });
    K.hem(c, pan, SEAM, 0.006);
    paint(c, RED, q => sh.poly(q, [-0.084, -0.05, -0.046, -0.05, -0.052, -0.014, -0.078, -0.014]), { lw: 0.009 });
    paint(c, GOLD, q => star(q, -0.065, 0.012, 0.032, 0.014, 5), { lw: 0.01 });
    dial(c, 0.052, 0.012, 0.042);
    lamps(c, -0.06, 0.088, 0.06, 0.013);
    paint(c, RED, q => sh.rect(q, -0.154, 0.15, 0.154, 0.19), { lw: 0.012 });
    paint(c, GOLD, q => sh.rrect(q, -0.03, 0.144, 0.03, 0.196, 0.01), { lw: 0.01 });
    paint(c, RED, q => star(q, 0, 0.17, 0.016, 0.007, 5), { lw: 0.007 });
    epaulette(c, 0.145);
    at('armF');
    bellows(c, SILVER, -0.145, -0.045, -0.186, 0.088, 0.05, 4);
    epaulette(c, -0.145);
    at('handF');
    claw(c, -0.19, 0.104, 0.2, DARK, RED);
    at('head');
    for (const sg of [-1, 1]) paint(c, RED, q => sh.circle(q, sg * 0.108, -0.18, 0.024), { lw: 0.011 });
    const hd = q => sh.rrect(q, -0.105, -0.27, 0.105, -0.095, 0.03);
    paint(c, SILVER, hd);
    K.hem(c, hd, SEAM, 0.008);
    paint(c, GLASS, q => sh.rrect(q, -0.086, -0.235, 0.086, -0.16, 0.026), { lw: 0.012 });
    for (const x of [-0.04, 0.04]) eye(c, x, -0.198, 0.025);
    grille(c, -0.056, -0.146, 0.056, -0.11);
    paint(c, BLUE, q => { q.moveTo(-0.112, -0.258); q.lineTo(-0.104, -0.31); q.quadraticCurveTo(0, -0.34, 0.104, -0.31); q.lineTo(0.112, -0.258); q.closePath(); }, { lw: 0.012 });
    paint(c, DARK, q => sh.rect(q, -0.114, -0.276, 0.114, -0.252), { lw: 0.011 });
    paint(c, DARK, q => sh.poly(q, [-0.112, -0.264, -0.168, -0.246, -0.152, -0.236, -0.1, -0.246]), { lw: 0.01 });
    paint(c, GOLD, q => star(q, -0.025, -0.298, 0.024, 0.01, 5), { lw: 0.009 });
    at('dish');
    K.limb(c, ROD, 0.012, [0.06, -0.31, 0.06, -0.36]);
    paint(c, SILVER, q => sh.ell(q, 0.06, -0.372, 0.058, 0.021), { lw: 0.011 });
    paint(c, '#9aa4b2', q => sh.ell(q, 0.06, -0.377, 0.042, 0.012), { lw: 0.008, tex: false });
    K.limb(c, ROD, 0.007, [0.06, -0.377, 0.06, -0.402]);
    glow(c, 0.06, -0.406, 0.03, '#ff6a5a', 0.6);
    paint(c, RED, q => sh.circle(q, 0.06, -0.406, 0.011), { lw: 0.008 });
  }
  function epaulette(c, x) {
    stroke(c, GOLD, 0.008, q => { for (let i = -2; i <= 2; i++) sh.line(q, [x + i * 0.014, -0.06, x + i * 0.016, -0.036]); });
    paint(c, GOLD, q => sh.ell(q, x, -0.068, 0.045, 0.02), { lw: 0.011 });
    K.rivet(c, x, -0.068, 0.007, RED);
  }

  /* --------------------------- Анимации взятия --------------------------- */
  /** Жертву на миг выбеливает от удара. */
  function flashHit(a, v, k) {
    v.tint = '#ffffff'; v.tintAmount = k || 0.7;
    a.tween(220, e => { v.tintAmount = (k || 0.7) * (1 - e); });
  }

  // ЗАВОДНОЙ СОЛДАТИК: подзавод, люк на груди — и боксёрская перчатка на пружине.
  async function trooperCapture(a) {
    const s = a.attacker, v = a.victim, S = a.size, pp = s.puppet;
    const st = K.stand(a, 0.7), dir = st.dir;
    await a.all(K.walk(a, s, st.x, st.y, { waddle: 0.09 }), K.faceDir(a, s, dir));
    // подзавод: ключ крутится, корпус дрожит
    a.sound('windup');
    a.tremble(s, 420, 0.6);
    await a.tween(420, (e, t) => { if (pp) pp.set('key', { sy: Math.cos(t * PI * 7) }); }, 'linear');
    if (pp) pp.set('key', { sy: 1 });
    // люк распахивается, перчатка летит до жертвы
    const reach = K.local(a, s, v.x - dir * S * 0.07, v.y);
    const X1 = Math.min(-0.25, reach.x), Y = 0.04;
    let open = 0, L = 0;
    if (pp) pp.hide('hatch');
    const off = K.attach(a, s, c => {
      // проём и распахнутая дверца на петле слева
      paint(c, '#141826', q => sh.rrect(q, -0.088, -0.048, 0.088, 0.128, 0.02), { lw: 0.013, tex: false });
      const k = Math.cos(open * PI * 0.82);
      c.save(); c.translate(-0.088, 0); c.scale(k, 1); c.translate(0.088, 0);
      if (k >= 0) chestPanel(c); else paint(c, SILVER, q => sh.rrect(q, -0.088, -0.048, 0.088, 0.128, 0.02), { lw: 0.013 });
      c.restore();
      if (L > 0.02) {
        const gx = a.lerp(-0.02, X1, L);
        drawCoil(c, 0.0, Y, gx + 0.07, Y, 6, 0.026, 0.012);
        boxingGlove(c, gx, Y, 1.4);
      }
    }, { bone: 'body' });
    a.sound('click');
    await a.tween(110, e => { open = e; }, 'outQuad');
    a.sound('boing');
    await a.tween(150, e => { L = e; }, 'inQuad');
    // удар
    a.sound('hit'); a.sound('clang');
    K.hit(a, v.x - dir * S * 0.14, v.y - S * 0.02, dir, { count: 10, power: 1.1, shake: 3 });
    flashHit(a, v);
    // пружина дрожит и уползает обратно, люк захлопывается
    const back = (async () => {
      await a.tween(280, (e, t) => { L = 1 - 0.12 * Math.sin(t * PI * 3) * (1 - t); }, 'linear');
      await a.tween(200, e => { L = 1 - e; }, 'inQuad');
      await a.tween(110, e => { open = 1 - e; }, 'inQuad');
      a.sound('click');
      off();
      if (pp) pp.show('hatch');
    })();
    const vp = v.puppet;
    if (vp && vp.has('head')) {
      // у жертвы на пружине выскакивает голова
      const hb = vp.R.bones.find(b => b.name === 'head');
      const neck = vp.has('body') ? 'body' : 'root';
      const offS = K.attach(a, v, c => {
        const [nx, ny] = vp.point(neck, hb.x, hb.y), [tx, ty] = vp.point('head', hb.x, hb.y);
        if (Math.hypot(tx - nx, ty - ny) > 0.01) drawCoil(c, nx, ny, tx, ty, 4, 0.03, 0.012);
      }, { layer: 'under' });
      await a.wait(60);
      a.sound('boing');
      const hp = K.world(a, v, hb.x, hb.y - 0.36, 'head');
      pop(a, hp.x, hp.y, 'fx.boing', 'Бзынь!');
      K.pose(a, s, { armF: { r: 1.5 }, armB: { r: -1.4 }, head: { r: 0.12 } }, 220, 'outBack');
      await vp.to({ head: { y: -0.17, r: 0 } }, 150, 'outBack');
      await a.tween(900, (e, t) => {
        const d = 1 - t;
        vp.set('head', { y: -0.17 + 0.035 * Math.sin(t * 26) * d, r: 0.45 * Math.sin(t * 17) * d });
      }, 'linear');
      K.pose(a, s, { armF: { r: 0 }, armB: { r: 0 }, head: { r: 0 } }, 300, 'inOutQuad');
      await faceDown(a, v, -dir);
      await a.wait(220);
      await a.animate(v, { alpha: 0 }, 300);
      offS();
    } else {
      await K.knockBack(a, v, dir, { dist: 0.3 });
    }
    await back;
    await K.finish(a);
  }

  // ПОПРЫГУН: сжимает пружину, прыгает с сальто жертве на голову — та сплющивается в блин.
  async function pogoCapture(a) {
    const s = a.attacker, v = a.victim, S = a.size, pp = s.puppet;
    const dir = K.dirSign(a, s, v.x);
    await K.faceDir(a, s, dir, 140);
    // k > 0 — пружина сжата, k < 0 — растянута
    const coil = k => { if (pp) { pp.set('spring', { sy: 1 - 0.4 * k }); pp.set('body', { y: 0.078 * k }); } };
    a.sound('windup');
    await a.tween(260, e => coil(e), 'outQuad');
    // прыжок с сальто
    a.sound('boing');
    const x0 = s.x, y0 = s.y, zEnd = S * 0.6, H = S * 0.85;
    s.layer = 2;
    await a.tween(560, (e, t) => {
      s.x = a.lerp(x0, v.x, t); s.y = a.lerp(y0, v.y, t);
      s.z = zEnd * t + 4 * H * t * (1 - t);
      s.rot = dir * PI * 2 * a.ease.inOutQuad(Math.min(1, t * 1.15));
      coil(t < 0.2 ? 1 - t / 0.2 * 1.6 : t < 0.8 ? -0.6 : -0.6 + (t - 0.8) / 0.2 * 0.6);
    }, 'linear');
    s.rot = 0;
    // приземление на голову: жертва сплющивается
    a.sound('splat'); a.sound('crush');
    K.hit(a, v.x, v.y - S * 0.15, dir, { count: 8, power: 1.3, shake: 6, flash: false });
    flashHit(a, v, 0.5);
    const p0 = K.world(a, v, 0, -0.32);
    pop(a, p0.x, p0.y - S * 0.1, 'fx.splat', 'Шмяк!');
    v.pivotY = 0.38;
    const vsx = v.sx;
    await a.tween(170, e => {
      v.sy = 1 - 0.72 * e; v.sx = vsx * (1 + 0.45 * e);
      s.z = a.lerp(zEnd, S * 0.19, e);
      coil(e);
    }, 'outQuad');
    screws(a, v.x, v.y + S * 0.2, 8);
    K.dust(a, v.x, v.y + S * 0.33, { count: 8 });
    await a.wait(140);
    // отскок на клетку хода; блин тает
    a.sound('boing');
    a.wait(120).then(() => a.animate(v, { alpha: 0 }, 320));
    const x1 = s.x, y1 = s.y, z1 = s.z;
    await a.tween(480, (e, t) => {
      s.x = a.lerp(x1, a.to.x, t); s.y = a.lerp(y1, a.to.y, t);
      s.z = a.lerp(z1, 0, t) + 4 * S * 0.5 * t * (1 - t);
      coil(t < 0.25 ? 1 - t / 0.25 * 1.5 : t < 0.8 ? -0.5 : -0.5 + (t - 0.8) / 0.2 * 1.2);
    }, 'linear');
    s.z = 0; s.layer = 1;
    a.sound('thud');
    K.dust(a, s.x, s.y + S * 0.33, { count: 7 });
    await a.tween(560, (e, t) => coil(0.7 * Math.cos(t * PI * 4.5) * (1 - t)), 'linear');
    coil(0);
    await K.finish(a);
  }

  // ЛУЧЕМЁТЧИК: три кольца из лучемёта — и жертва уменьшается до крошки.
  async function gunnerCapture(a) {
    const s = a.attacker, v = a.victim, S = a.size, u = a.unit, pp = s.puppet;
    const st = K.stand(a, 1.05), dir = st.dir;
    await a.all(K.walk(a, s, st.x, st.y), K.faceDir(a, s, dir));
    const TIP = [-0.314, 0.035];
    const hasGun = pp && pp.has('handF');
    if (hasGun) {
      const tl = K.local(a, s, v.x, v.y - S * 0.06);
      const ang = Math.max(-1.2, Math.min(1.2, pp.aimAt('armF', TIP, tl.x, tl.y)));
      await pp.to({ armF: { r: ang }, head: { r: -0.05 }, body: { r: -0.04 } }, 260, 'outBack');
    }
    const tipW = () => hasGun ? K.world(a, s, TIP[0], TIP[1], 'handF') : K.world(a, s, -0.2, 0.0);
    // заряд: свечение на кончике
    let ch = 0;
    const offC = a.layer(ctx => { if (ch <= 0.01) return; const p = tipW(); glow(ctx, p.x, p.y, S * 0.13 * ch, '#8dff9a', 0.9 * ch); });
    a.sound('spark');
    await a.tween(280, e => { ch = e; });
    // три кольца
    a.sound('pew');
    const p0 = tipW();
    pop(a, p0.x, p0.y - S * 0.28, 'fx.pew', 'Пиу-пиу!', '#c4ff9e');
    const rings = [], tx = v.x, ty = v.y - S * 0.05;
    const offR = a.layer(ctx => {
      ctx.globalCompositeOperation = 'lighter';
      for (const r of rings) {
        if (r.t <= 0 || r.t >= 1) continue;
        const x = a.lerp(r.x0, tx, r.t), y = a.lerp(r.y0, ty, r.t);
        ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(ty - r.y0, tx - r.x0));
        const ry = S * (0.07 + 0.11 * r.t), rx = ry * 0.4;
        ctx.globalAlpha = 0.95;
        glow(ctx, 0, 0, ry * 1.1, r.col, 0.35);
        ctx.strokeStyle = r.col; ctx.lineWidth = 4.4 * u;
        ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, PI * 2); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6 * u; ctx.stroke();
        ctx.restore();
      }
    });
    const jobs = [];
    for (let i = 0; i < 3; i++) {
      const p = tipW(), r = { x0: p.x, y0: p.y, t: 0, col: ['#7dff8a', '#6fe6ff', '#ffe066'][i] };
      rings.push(r);
      jobs.push(a.tween(250, e => { r.t = e; }, 'linear').then(() => {
        r.t = 2;
        a.sound('zap');
        v.tint = '#c8ffb8'; v.tintAmount = 0.75;
        a.tween(140, e => { v.tintAmount = 0.75 - 0.35 * e; });
        a.sparks(tx, ty, { count: 6, colors: ['#ffffff', r.col], speed: 200 });
      }));
      a.tween(120, (e, t) => { s.ox = -dir * S * 0.03 * Math.sin(PI * t); });
      ch = 0.6;
      a.tween(120, e => { ch = 0.6 + 0.4 * e; });
      await a.wait(130);
    }
    await a.all(jobs);
    offR();
    s.ox = 0;
    // жертва уменьшается, дрожа, — и исчезает с хлопком
    a.sound('magic');
    a.tremble(v, 760, 1);
    const sc0 = v.scale;
    await a.tween(760, (e, t) => {
      v.scale = sc0 * (1 - 0.86 * e);
      v.oy = S * 0.38 * (1 - v.scale / sc0);
      v.tintAmount = 0.45 + 0.3 * Math.sin(t * 34);
    }, 'inQuad');
    const tp = { x: v.x, y: v.y + S * 0.3 };
    a.sound('cork'); a.sound('spark');
    a.sparks(tp.x, tp.y, { count: 12, colors: ['#ffffff', '#b6ff9a', '#ffe066'], speed: 220 });
    a.smoke(tp.x, tp.y, { count: 5, size: 5, speed: 30 });
    v.visible = false;
    // сдувает дымок с лучемёта
    a.tween(260, e => { ch = 0.6 * (1 - e); }).then(offC);
    const pt = tipW();
    a.smoke(pt.x, pt.y, { count: 4, size: 4, speed: 18, gravity: -40 });
    if (pp) await pp.to({ armF: { r: 0 }, head: { r: 0 }, body: { r: 0 } }, 300, 'inOutQuad');
    await K.finish(a);
  }

  // ЖЕСТЯНОЙ ТАНК: башня наводится, выстрел пробкой на верёвочке — «Пок!»
  async function tankCapture(a) {
    const s = a.attacker, v = a.victim, S = a.size, u = a.unit, pp = s.puppet;
    const st = K.stand(a, 1.15), dir = st.dir;
    let dusty = true;
    const trail = a.layer(() => { if (dusty && Math.random() < 0.3) K.dust(a, s.x - dir * S * 0.22, s.y + S * 0.33, { count: 1, speed: 20, size: 5 }); });
    await a.all(K.walk(a, s, st.x, st.y, { hop: 0, waddle: 0.02, speed: 0.8 }), K.faceDir(a, s, dir));
    dusty = false;
    const MZ = [-0.36, 0.05];
    if (pp) {
      const tl = K.local(a, s, v.x, v.y - S * 0.08);
      const ang = Math.max(-0.5, Math.min(0.35, pp.aimAt('barrel', MZ, tl.x, tl.y)));
      await pp.to({ barrel: { r: ang }, pilot: { y: 0.03 } }, 280, 'outBack');
    }
    a.sound('windup');
    a.tremble(s, 320, 0.5);
    await a.wait(320);
    const muzzle = () => pp ? K.world(a, s, MZ[0], MZ[1], 'barrel') : K.world(a, s, -0.36, 0.05);
    const m0 = muzzle();
    if (pp) pp.hide('cork');
    a.sound('cork');
    pop(a, m0.x, m0.y - S * 0.26, 'fx.pop', 'Пок!');
    a.smoke(m0.x, m0.y, { count: 6, size: 6, speed: 40 });
    a.tween(200, (e, t) => { s.ox = -dir * S * 0.07 * Math.sin(PI * t); }, 'outQuad');
    if (pp) pp.to({ body: { r: 0.06 } }, 90).then(() => pp.to({ body: { r: 0 } }, 220, 'outBack'));
    // пробка летит на верёвочке
    const ck = { x: m0.x, y: m0.y, rot: Math.atan2(0, dir), slack: 0, on: true };
    const offK = a.layer(ctx => {
      if (!ck.on) return;
      const m = muzzle();
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.quadraticCurveTo((m.x + ck.x) / 2, (m.y + ck.y) / 2 + S * 0.16 * ck.slack, ck.x, ck.y);
      ctx.strokeStyle = '#3a3020'; ctx.lineWidth = 2.4 * u; ctx.stroke();
      ctx.strokeStyle = '#f4f0e6'; ctx.lineWidth = 1.2 * u; ctx.stroke();
      ctx.translate(ck.x, ck.y); ctx.rotate(ck.rot); ctx.scale(S, S); ctx.lineJoin = 'round';
      paint(ctx, CORK, q => sh.poly(q, [0.04, -0.03, 0, -0.036, 0, 0.036, 0.04, 0.03]), { lw: 0.012 });
    });
    const hx = v.x - dir * S * 0.12, hy = v.y - S * 0.06;
    await a.tween(200, (e, t) => {
      ck.x = a.lerp(m0.x, hx, e); ck.y = a.lerp(m0.y, hy, e) - Math.sin(PI * t) * S * 0.05;
      ck.rot = Math.atan2(hy - m0.y, (hx - m0.x) || dir);
    }, 'linear');
    a.sound('hit'); a.sound('clang');
    K.hit(a, hx, hy, dir, { count: 12, power: 1.3, shake: 5 });
    flashHit(a, v);
    if (pp) pp.to({ pilot: { y: -0.025 } }, 160, 'outBack');
    const kb = K.knockBack(a, v, dir, { dist: 0.38 });
    // пробка возвращается
    const c1 = { x: ck.x, y: ck.y };
    await a.tween(380, (e, t) => {
      const m = muzzle();
      ck.x = a.lerp(c1.x, m.x, e); ck.y = a.lerp(c1.y, m.y, e) - Math.sin(PI * t) * S * 0.12;
      ck.slack = Math.sin(PI * t);
      ck.rot += 0.35;
    }, 'inOutQuad');
    ck.on = false; offK();
    if (pp) pp.show('cork');
    a.sound('click');
    await kb;
    if (pp) await pp.to({ barrel: { r: 0 }, pilot: { y: 0 } }, 260, 'inOutQuad');
    dusty = true;
    await K.finish(a, { hop: 0, waddle: 0.02 });
    trail();
  }

  // РОБОТ-РАКЕТА: взлёт, разворот в воздухе и пике на жертву — «Бабах!»
  async function rocketCapture(a) {
    const s = a.attacker, v = a.victim, S = a.size, u = a.unit, pp = s.puppet;
    const dir = K.dirSign(a, s, v.x);
    let fire = 0, smoky = false;
    const offF = K.attach(a, s, c => {
      if (fire <= 0.02) return;
      const f = fire * (0.85 + 0.15 * Math.sin(a.scene.time / 23)), L = 0.24 * f;
      c.globalCompositeOperation = 'lighter';
      glow(c, 0, 0.36 + L * 0.3, 0.12 * f, '#ff9a3a', 0.6);
      c.fillStyle = 'rgba(255,130,40,0.9)';
      c.beginPath(); c.moveTo(-0.052, 0.33); c.quadraticCurveTo(-0.05, 0.33 + L * 0.55, 0, 0.33 + L); c.quadraticCurveTo(0.05, 0.33 + L * 0.55, 0.052, 0.33); c.fill();
      c.fillStyle = 'rgba(255,245,190,0.95)';
      c.beginPath(); c.moveTo(-0.028, 0.33); c.quadraticCurveTo(-0.026, 0.33 + L * 0.4, 0, 0.33 + L * 0.66); c.quadraticCurveTo(0.026, 0.33 + L * 0.4, 0.028, 0.33); c.fill();
    }, { bone: 'body', layer: 'under' });
    const offT = a.layer(() => {
      if (!smoky || Math.random() > 0.55) return;
      const p = K.world(a, s, 0, 0.4, 'body');
      a.smoke(p.x, p.y, { count: 1, size: 7, speed: 15, gravity: -10, life: 900 });
    });
    // зажигание
    a.sound('rocket');
    K.pose(a, s, { armF: { r: -0.35 }, armB: { r: 0.35 } }, 300);
    a.smoke(s.x, s.y + S * 0.33, { count: 10, speed: 60 });
    a.tremble(s, 380, 0.8);
    await a.tween(380, e => { fire = 0.6 * e; });
    // взлёт: подставка остаётся на клетке
    const pad = T.leavePad(a, s);
    smoky = true;
    s.layer = 2; s.pivotY = 0;
    await a.tween(440, e => { s.z = S * 1.5 * e; fire = 0.6 + 0.4 * e; }, 'inQuad');
    // разворот и пике
    const x0 = s.x, y0 = s.y;
    await a.tween(320, e => {
      s.x = a.lerp(x0, (x0 + v.x) / 2, e); s.y = a.lerp(y0, (y0 + v.y) / 2, e);
      s.z = S * (1.5 + 0.3 * Math.sin(PI / 2 * e));
      s.rot = dir * PI * 0.62 * e;
    }, 'outQuad');
    const x1 = s.x, y1 = s.y, z1 = s.z;
    await a.tween(240, e => {
      s.x = a.lerp(x1, v.x, e); s.y = a.lerp(y1, v.y, e);
      s.z = a.lerp(z1, S * 0.25, e);
      s.rot = dir * PI * (0.62 + 0.33 * e);
    }, 'inQuad');
    // взрыв
    a.sound('boom'); a.sound('clang');
    K.hit(a, v.x, v.y - S * 0.05, dir, { count: 24, power: 2, shake: 9 });
    a.burst(v.x, v.y - S * 0.05, { count: 28, colors: [RED, BLUE, YEL, SILVER, '#ffffff'], shape: 'square', speed: 300, size: 3.2, life: 1100, gravity: 700, spin: 10, floor: v.y + S * 0.34 });
    a.smoke(v.x, v.y, { count: 14, size: 12, speed: 70 });
    a.ring(v.x, v.y + S * 0.1, { color: '#ffd27a', to: 60, width: 5, flat: true });
    a.decal('scorch', a.victimAt.x, a.victimAt.y, { r: 0.4 });
    pop(a, v.x, v.y - S * 0.55, 'fx.boom', 'Бабах!', '#ffb13a');
    springBurst(a, v.x, v.y - S * 0.1, 5);
    const fly = K.launch(a, v, { dx: dir * 1.3, dy: -0.25, h: 1.3, spin: dir * 10, ms: 820 });
    // ракета отскакивает и выравнивается над клеткой хода
    const x2 = s.x, y2 = s.y, z2 = s.z, r2 = s.rot;
    await a.tween(460, e => {
      s.x = a.lerp(x2, a.to.x, e); s.y = a.lerp(y2, a.to.y, e);
      s.z = a.lerp(z2, S * 0.9, e);
      s.rot = a.lerp(r2, 0, e);
    }, 'outQuad');
    // посадка
    await a.tween(420, e => { s.z = S * 0.9 * (1 - e); fire = 1 - 0.6 * e; pad.set(1 - e); }, 'outQuad');
    s.z = 0; s.layer = 1;
    smoky = false;
    a.sound('thud');
    K.dust(a, s.x, s.y + S * 0.33, { count: 12, speed: 70 });
    pad.done();
    await a.tween(240, e => { fire = 0.4 * (1 - e); });
    offF(); offT();
    K.pose(a, s, { armF: { r: 0 }, armB: { r: 0 } }, 260);
    await fly;
    await K.finish(a);
  }

  // РОБОТ-КОМАНДИР: радар нащупывает цель, лучи из глаз — жертва разваливается на пружинки и винтики.
  async function commanderCapture(a) {
    const s = a.attacker, v = a.victim, S = a.size, u = a.unit, pp = s.puppet;
    const st = K.stand(a, 1.3), dir = st.dir;
    await a.all(K.walk(a, s, st.x, st.y, { waddle: 0.05 }), K.faceDir(a, s, dir));
    // радар крутится, волны бегут к жертве
    a.sound('beep');
    const dp = K.world(a, s, 0.06, -0.4, 'dish');
    pop(a, dp.x, dp.y - S * 0.12, 'fx.beep', 'Бип-бип!', '#ffe066');
    let radar = 1;
    const offW = a.layer(ctx => {
      if (radar <= 0.01) return;
      const p = pp ? K.world(a, s, 0.06, -0.38, 'dish') : K.world(a, s, 0.06, -0.38);
      const tx = v.x, ty = v.y - S * 0.1, d = Math.hypot(tx - p.x, ty - p.y);
      ctx.translate(p.x, p.y); ctx.rotate(Math.atan2(ty - p.y, tx - p.x));
      ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const f = (a.scene.time / 600 + i / 3) % 1, r = S * (0.06 + 0.1 * f);
        ctx.globalAlpha = radar * Math.sin(PI * f) * 0.9;
        ctx.strokeStyle = '#9dffb0'; ctx.lineWidth = 2.4 * u;
        ctx.beginPath(); ctx.arc(f * d - r, 0, r, -0.7, 0.7); ctx.stroke();
      }
    });
    await a.tween(700, (e, t) => { if (pp) pp.set('dish', { sx: Math.cos(t * PI * 9) }); }, 'linear');
    a.sound('beep');
    // показывает рукой, глаза наливаются красным
    let eyes = 0;
    const EY = [[-0.04, -0.198], [0.04, -0.198]];
    const eyeW = i => pp ? K.world(a, s, EY[i][0], EY[i][1], 'head') : K.world(a, s, EY[i][0], EY[i][1]);
    const offE = K.attach(a, s, c => { if (eyes > 0.01) for (const [x, y] of EY) glow(c, x, y, 0.05 + 0.02 * eyes, '#ff3a2a', eyes); }, { bone: 'head' });
    K.pose(a, s, { armF: { r: 1.25 }, handF: { r: 0.3 }, head: { r: -0.06 }, body: { r: -0.04 } }, 280, 'outBack');
    await a.tween(300, e => { eyes = e; radar = 1 - e; });
    offW();
    // лучи из глаз
    a.sound('laser'); a.sound('sizzle');
    let beam = 0;
    const tx = v.x, ty = v.y - S * 0.08;
    const offB = a.layer(ctx => {
      if (beam <= 0.01) return;
      ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      for (let i = 0; i < 2; i++) {
        const p = eyeW(i), jx = a.rand(-1, 1) * u, jy = a.rand(-1, 1) * u;
        for (const [lw, col] of [[7, 'rgba(255,60,40,0.35)'], [3.2, '#ff4a2a'], [1.2, '#fff0d8']]) {
          ctx.strokeStyle = col; ctx.lineWidth = lw * u * beam;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(tx + jx + (i - 0.5) * S * 0.05, ty + jy); ctx.stroke();
        }
      }
    });
    v.tint = '#ff5a2a';
    a.tremble(v, 820, 1.3);
    await a.tween(820, (e, t) => {
      beam = Math.min(1, t * 6);
      v.tintAmount = 0.65 * e;
      if (Math.random() < 0.35) a.sparks(tx, ty, { count: 2, speed: 160 });
      if (Math.random() < 0.18) a.smoke(v.x + a.rand(-0.15, 0.15) * S, v.y - a.rand(0, 0.25) * S, { count: 1, size: 6, speed: 25, colors: ['rgba(240,240,240,0.6)'] });
    }, 'inQuad');
    // разваливается на части
    a.sound('crush'); a.sound('rattle'); a.sound('boom');
    K.hit(a, tx, ty, dir, { count: 16, power: 1.5, shake: 6 });
    springBurst(a, v.x, v.y - S * 0.12, 7);
    await a.tween(160, e => { beam = 1 - e; eyes = 1 - e; });
    offB(); offE();
    if (v.puppet) {
      v.puppet.scatter(dir, 1.3);
      a.tween(260, e => { v.tintAmount = 0.65 * (1 - e); });
      await a.wait(420);
      await a.animate(v, { alpha: 0 }, 300);
    } else {
      await a.shatter(v, { grid: 4, force: 260 });
    }
    // отдаёт честь
    await K.pose(a, s, { armF: { r: 2.5 }, handF: { r: -0.6 }, head: { r: 0.05 }, body: { r: 0 } }, 220, 'outBack');
    await a.wait(260);
    K.pose(a, s, { armF: { r: 0 }, handF: { r: 0 }, head: { r: 0 } }, 280, 'inOutQuad');
    await K.finish(a);
  }

  /* ------------------------------ Фракция ------------------------------ */
  K.faction({
    id: 'tinpatrol', name: 'Звёздный патруль', trim: BLUE, keyCol: GOLD,
    units: {
      p: {
        name: 'Заводной солдатик', scale: 0.93, draw: trooper,
        rig: { jiggle: { ant: 1.6 }, spin: { key: 'flip' }, bones: { legF: [-0.05, 0.18], legB: [0.05, 0.18], body: [0, 0.18], head: [0, -0.08], ant: [0.03, -0.248, 'head'], armF: [-0.121, -0.035], handF: [-0.155, 0.095], armB: [0.121, -0.035], key: [0.192, -0.005, 'body'] } }
      },
      n: {
        name: 'Попрыгун на пружине', draw: pogo,
        rig: { gait: 'glide', jiggle: { ant: 2.2 }, spin: { key: 'flip' }, bones: { spring: [0, 0.33], body: [0, 0.135], head: [0, -0.085], ant: [0, -0.232, 'head'], armF: [-0.105, -0.01], handF: [-0.172, 0.05], armB: [0.105, -0.01], key: [0.17, 0.012, 'body'] } }
      },
      b: {
        name: 'Лучемётчик', draw: gunner,
        rig: { jiggle: { ant: 1.6 }, spin: { key: 'flip' }, bones: { legF: [-0.042, 0.17], legB: [0.042, 0.17], body: [0, 0.17], head: [0, -0.07], ant: [0.0, -0.252, 'head'], armF: [-0.1, -0.035], handF: [-0.16, 0.062], armB: [0.1, -0.035], key: [0.19, 0.03, 'body'] } }
      },
      r: {
        name: 'Жестяной танк', draw: tank,
        rig: {
          gait: 'heavy', stride: 0.5, jiggle: { ant: 2 }, spin: { key: 'flip', w1: 'roll', w2: 'roll', w3: 'roll', w4: 'roll' },
          bones: { w1: [-0.19, 0.276], w2: [-0.065, 0.276], w3: [0.06, 0.276], w4: [0.178, 0.276], body: [0, 0.3], turret: [0, 0.11, 'body'], barrel: [-0.1, 0.05, 'turret'], pilot: [0, -0.034, 'turret'], ant: [0.018, -0.122, 'pilot'], key: [0.288, 0.165, 'body'] }
        }
      },
      q: {
        name: 'Робот-ракета', draw: rocketBot,
        rig: { gait: 'glide', spin: { key: 'flip' }, bones: { body: [0, 0.3], head: [0, -0.115], armF: [-0.088, -0.005], handF: [-0.135, 0.095], armB: [0.088, -0.005], key: [0.145, 0.06, 'body'] } }
      },
      k: {
        name: 'Робот-командир', draw: commander,
        rig: { spin: { key: 'flip', dish: 'turn' }, bones: { legF: [-0.068, 0.2], legB: [0.068, 0.2], body: [0, 0.2], head: [0, -0.095], dish: [0.06, -0.36, 'head'], armF: [-0.145, -0.045], handF: [-0.186, 0.098], armB: [0.145, -0.045], key: [0.22, 0.0, 'body'] } }
      }
    },
    captures: { p: trooperCapture, n: pogoCapture, b: gunnerCapture, r: tankCapture, q: rocketCapture, k: commanderCapture }
  });
})(typeof window !== 'undefined' ? window : globalThis);
