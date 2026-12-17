/* ==========================================================================
 *  Фракция «Эльфы» — лесное королевство (зелень, золото, лунное серебро).
 *    Пешка  — лучница: два выстрела из лука
 *    Конь   — всадник на белом олене: разбег и бросок рогами
 *    Слон   — друид: лозы обвивают жертву и утаскивают под землю
 *    Ладья  — древень: тяжёлые шаги и удар ветвью сверху
 *    Ферзь  — жрица луны: ночь, полумесяц и звездопад
 *    Король — лесной король: брошенная глефа-бумеранг
 * ========================================================================== */
(function (root) {
  'use strict';
  const LC = root.LC, K = LC.Fantasy;
  const { sh, paint, stroke, glow, limb, part: P, W, PI, OUT, LW, at } = K;

  const GREEN = '#3f8a4a', GREEN_D = '#2c6338', LEAF = '#6dbb4f', LEAF_L = '#9ad86a', CLOAK = '#2f5e3e', GOLD = '#e0bc58';
  const SILVER = '#dfe6ea', SKIN = '#f3d6bc', HAIR = '#f1dc96', HAIR_S = '#e8edf3', BARK = '#7a5a3a', BARK_D = '#5a4029';
  const LEATHER = '#8a5d36', BOOT = '#5a3f28', MOON = '#bcd8ff', WHITE = '#f4f1e8', VIOLET = '#7a6ad0', MOSS = '#5f7a3a';
  const STAG = '#efe7d6', ANTLER = '#e3c46a';
  const BOW = { wood: '#9a6a34', trim: GOLD, grip: GREEN_D };
  const GLAIVE = { blade: '#e6edf3', hub: GOLD, grip: GREEN_D };
  K.mat([GOLD, SILVER, '#e6edf3'], 'metal'); K.mat([GREEN, GREEN_D, CLOAK, WHITE], 'cloth'); K.mat([LEATHER, BOOT], 'leather');
  K.mat(SKIN, 'skin'); K.mat([HAIR, HAIR_S], 'hair'); K.mat([BARK, BARK_D], 'wood');
  const ANTLER_D = K.tone(ANTLER, -0.2);
  K.mat([ANTLER, ANTLER_D, '#d9dde6'], 'metal'); K.mat([MOSS, K.tone(MOSS, -0.25), MOON, VIOLET], 'cloth'); K.mat('#7a9a3e', 'fur');

  /* ------------------------------ Рисунки ------------------------------ */
  /** Лист: основание (x,y), направление ang, длина len, полуширина w. */
  function leaf(q, x, y, len, ang, w) {
    const cx = Math.cos(ang), cy = Math.sin(ang), nx = -cy, ny = cx;
    const mx = x + cx * len * 0.5, my = y + cy * len * 0.5;
    q.moveTo(x, y);
    q.quadraticCurveTo(mx + nx * w * 2, my + ny * w * 2, x + cx * len, y + cy * len);
    q.quadraticCurveTo(mx - nx * w * 2, my - ny * w * 2, x, y);
    q.closePath();
  }
  /** Полумесяц, открытый вправо (до поворота). */
  function crescent(q, x, y, R) {
    const d = R * 0.5, r = R * 0.86;
    const ix = (R * R - r * r + d * d) / (2 * d), iy = Math.sqrt(Math.max(0, R * R - ix * ix));
    const phi = Math.atan2(iy, ix), psi = Math.atan2(iy, ix - d);
    q.moveTo(x + ix, y - iy);
    q.arc(x, y, R, -phi, phi, true);
    q.arc(x + d, y, r, psi, -psi, false);
    q.closePath();
  }
  /** Группа кругов одним силуэтом (без внутренних контуров) — крона, облако. */
  function blob(c, col, circles, mat) {
    const b = q => circles.forEach(([x, y, r]) => sh.circle(q, x, y, r));
    stroke(c, OUT, K.olw(c, LW) * 2, b);
    paint(c, col, b, { line: false, mat });
  }
  function elfHair(c, x, y, r, col, len) {
    paint(c, col, q => {
      q.moveTo(x - r * 1.05, y - r * 0.3);
      q.quadraticCurveTo(x - r * 1.4, y + r * len * 0.6, x - r * 1.1, y + r * len);
      q.lineTo(x + r * 1.1, y + r * len);
      q.quadraticCurveTo(x + r * 1.4, y + r * len * 0.6, x + r * 1.05, y - r * 0.3); q.closePath();
    });
  }
  function elfHead(c, x, y, r, o) {
    o = o || {};
    const hair = o.hair || HAIR;
    paint(c, SKIN, q => {
      sh.poly(q, [x - r * 0.8, y - r * 0.05, x - r * 2.05, y - r * 0.85, x - r * 0.78, y + r * 0.38]);
      sh.poly(q, [x + r * 0.8, y - r * 0.05, x + r * 2.05, y - r * 0.85, x + r * 0.78, y + r * 0.38]);
    }, { lw: 0.013 });
    paint(c, SKIN, q => {
      q.moveTo(x - r, y - r * 0.15); q.quadraticCurveTo(x - r, y - r * 1.05, x, y - r * 1.05);
      q.quadraticCurveTo(x + r, y - r * 1.05, x + r, y - r * 0.15);
      q.quadraticCurveTo(x + r * 0.85, y + r * 0.7, x, y + r * 1.02);
      q.quadraticCurveTo(x - r * 0.85, y + r * 0.7, x - r, y - r * 0.15); q.closePath();
    });
    // уши: тень внутри
    c.fillStyle = 'rgba(170,90,70,0.35)';
    c.beginPath();
    sh.poly(c, [x - r * 0.86, y + r * 0.02, x - r * 1.75, y - r * 0.68, x - r * 0.84, y + r * 0.26]);
    sh.poly(c, [x + r * 0.86, y + r * 0.02, x + r * 1.75, y - r * 0.68, x + r * 0.84, y + r * 0.26]);
    c.fill();
    // румянец, нос, губы
    for (const sg of [-1, 1]) K.glow(c, x + sg * r * 0.52, y + r * 0.42, r * 0.28, '#f08a80', 0.32);
    stroke(c, 'rgba(160,90,70,0.6)', r * 0.06, q => { q.moveTo(x - r * 0.02, y + r * 0.3); q.quadraticCurveTo(x - r * 0.1, y + r * 0.44, x + r * 0.02, y + r * 0.47); });
    paint(c, '#d77a78', q => { q.moveTo(x - r * 0.16, y + r * 0.66); q.quadraticCurveTo(x, y + r * 0.6, x + r * 0.16, y + r * 0.66); q.quadraticCurveTo(x, y + r * 0.78, x - r * 0.16, y + r * 0.66); q.closePath(); }, { lw: r * 0.04, line: 'rgba(110,40,40,0.7)', bevel: r * 0.05 });
    // миндалевидные глаза: веко с ресницами, радужка, блик; тонкие брови
    const k = K.vis(c, 50, 90), ey = y + r * 0.1, eg = r * 0.4, eyeCol = o.eye || '#2f7a4a';
    for (const sg of [-1, 1]) {
      const ex = x + sg * eg, xi = ex - sg * r * 0.2, xo = ex + sg * r * 0.22;
      const lid = q => { q.moveTo(xi, ey + r * 0.02); q.quadraticCurveTo(ex, ey - r * 0.2, xo, ey - r * 0.04); };
      c.save();
      c.fillStyle = '#fbf6ee';
      c.beginPath(); lid(c); c.quadraticCurveTo(ex, ey + r * 0.15, xi, ey + r * 0.02); c.fill(); c.clip();
      c.fillStyle = eyeCol; c.beginPath(); sh.circle(c, ex - r * 0.04, ey - r * 0.01, r * 0.11); c.fill();
      c.fillStyle = OUT; c.beginPath(); sh.circle(c, ex - r * 0.05, ey - r * 0.01, r * 0.05); c.fill();
      if (k) { c.fillStyle = `rgba(255,255,255,${0.9 * k})`; c.beginPath(); sh.circle(c, ex - r * 0.09, ey - r * 0.05, r * 0.035); c.fill(); }
      c.restore();
      stroke(c, OUT, r * 0.07, q => { lid(q); q.lineTo(xo + sg * r * 0.08, ey - r * 0.11); });
      stroke(c, K.rgba(K.tone(hair, -0.45), 0.9), r * 0.05, q => { q.moveTo(ex - sg * r * 0.16, ey - r * 0.26); q.quadraticCurveTo(ex, ey - r * 0.36, ex + sg * r * 0.24, ey - r * 0.28); });
    }
    paint(c, hair, q => {
      q.moveTo(x - r * 1.08, y + r * 0.25);
      q.quadraticCurveTo(x - r * 1.2, y - r * 1.25, x, y - r * 1.18);
      q.quadraticCurveTo(x + r * 1.2, y - r * 1.25, x + r * 1.08, y + r * 0.25);
      q.quadraticCurveTo(x + r * 0.85, y - r * 0.45, x + r * 0.15, y - r * 0.62);
      q.lineTo(x, y - r * 0.42); q.lineTo(x - r * 0.15, y - r * 0.62);
      q.quadraticCurveTo(x - r * 0.85, y - r * 0.45, x - r * 1.08, y + r * 0.25); q.closePath();
    });
    if (o.band) {
      stroke(c, OUT, r * 0.24 + K.olw(c, 0.012), q => { q.moveTo(x - r * 1.04, y - r * 0.42); q.quadraticCurveTo(x, y - r * 0.98, x + r * 1.04, y - r * 0.42); });
      stroke(c, o.band, r * 0.24, q => { q.moveTo(x - r * 1.04, y - r * 0.42); q.quadraticCurveTo(x, y - r * 0.98, x + r * 1.04, y - r * 0.42); });
      paint(c, GOLD, q => leaf(q, x, y - r * 0.6, r * 0.42, -PI / 2, r * 0.09), { lw: r * 0.07, tex: false, bevel: r * 0.06 });
    }
  }

  /** Наруч вдоль руки (x0,y0)→(x1,y1) на участке t0..t1, с золотыми ободками. */
  function bracer(c, x0, y0, x1, y1, t0, t1, w, col, ring) {
    const p = t => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t];
    const a = p(t0), b = p(t1), l = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / l * w * 0.5, ny = (x1 - x0) / l * w * 0.5;
    limb(c, col || LEATHER, w, [a[0], a[1], b[0], b[1]]);
    for (const t of [t0 + 0.05, t1 - 0.05]) { const m = p(t); stroke(c, ring || GOLD, 0.006, q => sh.line(q, [m[0] - nx, m[1] - ny, m[0] + nx, m[1] + ny])); }
  }

  // лук держат за рукоять: H — кисть, лук смещён так, что рукоять в кисти
  const ARCH_H = [-0.22, 0.0], GRIP = 0.049, ARROW_L = 0.28;
  function archer(c, o) {
    at('head');
    elfHair(c, 0, -0.16, 0.074, HAIR, 2.2);
    at('body');
    // колчан: стрелы с зелёным и белым оперением, кожа со строчкой, золотые обручи и лист
    c.save(); c.translate(0.1, -0.03); c.rotate(0.3);
    [[-0.022, '#f2ecd8'], [0, LEAF], [0.022, '#f2ecd8']].forEach(([x, col]) => {
      paint(c, col, q => sh.poly(q, [x - 0.013, -0.1, x, -0.168, x + 0.013, -0.1]), { lw: 0.008 });
      stroke(c, K.rgba(K.tone(col, -0.6), 0.8), 0.004, q => sh.line(q, [x, -0.104, x, -0.158]));
    });
    paint(c, LEATHER, q => sh.rrect(q, -0.038, -0.11, 0.038, 0.13, 0.016), { lw: 0.014 });
    paint(c, GOLD, q => { sh.rect(q, -0.04, -0.09, 0.04, -0.074); sh.rect(q, -0.04, 0.094, 0.04, 0.11); }, { lw: 0.008, tex: false });
    paint(c, GOLD, q => leaf(q, 0, 0.05, 0.075, -PI / 2, 0.014), { lw: 0.008, tex: false });
    c.restore();
    P.legs(c, '#6b5a3c', BOOT, { w: 0.05, gap: 0.018, extra: (q, x0, x1) => paint(q, K.tone(BOOT, 0.18), r => sh.rrect(r, x0 - 0.014, 0.262, x1 + 0.014, 0.286, 0.01), { lw: 0.009, mat: 'leather' }) });
    at('body');
    // юбка туники с вышитой золотой лозой по подолу
    paint(c, GREEN, q => sh.skirt(q, 0.095, 0.125, 0.08, 0.235));
    stroke(c, GOLD, 0.005, q => { q.moveTo(-0.12, 0.219); q.quadraticCurveTo(0, 0.25, 0.12, 0.219); });
    for (let i = 0; i < 6; i++) {
      const t = 0.09 + i * 0.164, lx = -0.12 * (1 - t) * (1 - t) + 0.12 * t * t, ly = 0.219 * ((1 - t) * (1 - t) + t * t) + 0.5 * t * (1 - t);
      paint(c, GOLD, q => leaf(q, lx, ly, 0.024, -PI / 2 + (i % 2 ? 0.7 : -0.7), 0.0065), { lw: 0.004, tex: false, bevel: 0.004 });
    }
    paint(c, GREEN, q => sh.torso(q, 0.115, 0.09, -0.07, 0.11));
    paint(c, GOLD, q => leaf(q, 0, 0.05, 0.08, -PI / 2, 0.016), { lw: 0.01, tex: false });
    // перевязь колчана, пояс
    paint(c, LEATHER, q => sh.poly(q, [0.1, -0.07, 0.125, -0.05, -0.08, 0.1, -0.1, 0.08]), { lw: 0.012 });
    for (const t of [0.3, 0.65]) K.rivet(c, 0.112 - 0.2 * t, -0.06 + 0.15 * t, 0.007, GOLD);
    P.belt(c, LEATHER, 0.1, 0.095, GOLD);
    // накидка с краем из листьев и застёжкой
    paint(c, CLOAK, q => {
      q.moveTo(-0.13, -0.02); q.quadraticCurveTo(-0.13, -0.095, 0, -0.095); q.quadraticCurveTo(0.13, -0.095, 0.13, -0.02);
      q.quadraticCurveTo(0.13, 0.015, 0.116, 0.038); q.quadraticCurveTo(0.1, 0.026, 0.094, 0.01);
      q.quadraticCurveTo(0.084, 0.03, 0.072, 0.044); q.quadraticCurveTo(0.058, 0.028, 0.052, 0.008);
      q.quadraticCurveTo(0.044, 0.022, 0.03, 0.03); q.lineTo(0, -0.022); q.lineTo(-0.03, 0.03);
      q.quadraticCurveTo(-0.044, 0.022, -0.052, 0.008); q.quadraticCurveTo(-0.058, 0.028, -0.072, 0.044);
      q.quadraticCurveTo(-0.084, 0.03, -0.094, 0.01); q.quadraticCurveTo(-0.1, 0.026, -0.116, 0.038);
      q.quadraticCurveTo(-0.13, 0.015, -0.13, -0.02); q.closePath();
    });
    const vk = K.vis(c, 70, 130);
    if (vk) stroke(c, `rgba(190,235,170,${0.4 * vk})`, 0.004, q => { for (const [tx, ty] of [[0.116, 0.038], [0.072, 0.044], [0.03, 0.03], [-0.03, 0.03], [-0.072, 0.044], [-0.116, 0.038]]) sh.line(q, [tx * 0.9, ty - 0.035, tx, ty - 0.004]); });
    paint(c, GOLD, q => sh.circle(q, -0.064, -0.048, 0.016), { lw: 0.008 });
    paint(c, LEAF, q => sh.circle(q, -0.064, -0.048, 0.007), { lw: 0.004, mat: 'metal', tex: false, bevel: 0.004 });
    at('handF', 'weapon');
    if (!o.bare) { c.save(); c.translate(ARCH_H[0] + GRIP, ARCH_H[1]); W.bow(c, 0.46, 0, BOW); c.restore(); }
    at('armF');
    P.arm(c, GREEN_D, -0.11, -0.045, ARCH_H[0], ARCH_H[1], 0.045);
    bracer(c, -0.11, -0.045, ARCH_H[0], ARCH_H[1], 0.5, 0.9, 0.054);
    P.hand(c, SKIN, ARCH_H[0], ARCH_H[1], 0.028);
    at('armB');
    P.arm(c, GREEN_D, 0.11, -0.045, 0.15, 0.07, 0.045);
    bracer(c, 0.11, -0.045, 0.15, 0.07, 0.5, 0.9, 0.054);
    P.hand(c, SKIN, 0.155, 0.08, 0.028);
    at('head');
    elfHead(c, 0, -0.16, 0.074, { band: GREEN_D });
  }

  function stagRider(c, o) {
    // всадник (за шеей оленя)
    at('body');
    paint(c, CLOAK, q => sh.torso(q, 0.1, 0.08, -0.19, 0.08, 0.14));
    stroke(c, OUT, 0.014, q => sh.line(q, [0.1, -0.19, 0.14, -0.14, 0.18, -0.19]));
    stroke(c, GOLD, 0.007, q => sh.line(q, [0.1, -0.19, 0.14, -0.14, 0.18, -0.19]));
    paint(c, GOLD, q => leaf(q, 0.14, -0.08, 0.07, -PI / 2, 0.014), { lw: 0.01 });
    at('armF');
    P.arm(c, GREEN_D, 0.21, -0.15, 0.27, 0.02, 0.045);
    bracer(c, 0.21, -0.15, 0.27, 0.02, 0.5, 0.9, 0.054);
    paint(c, GOLD, q => leaf(q, 0.185, -0.185, 0.075, 0.45, 0.019), { lw: 0.009 });
    P.hand(c, SKIN, 0.27, 0.02, 0.028);
    at('head');
    elfHead(c, 0.145, -0.265, 0.062, { band: GREEN_D });
    // олень
    at('mount');
    paint(c, STAG, q => sh.ell(q, 0.13, 0.18, 0.2, 0.11));
    [['m1', -0.11], ['m2', -0.045], ['m3', 0.19], ['m4', 0.25]].forEach(([b, x]) => {
      at(b);
      paint(c, STAG, q => sh.rrect(q, x, 0.2, x + 0.034, 0.33, 0.014));
      paint(c, '#3a2e24', q => sh.rrect(q, x - 0.004, 0.315, x + 0.038, 0.345, 0.008), { lw: 0.01 });
    });
    // попона: бахрома из листьев, золотой узор и герб
    at('mount');
    paint(c, LEAF, q => { for (let x = 0.05; x < 0.285; x += 0.033) leaf(q, x, 0.238 + 0.02 * (1 - Math.pow((x - 0.16) / 0.13, 2)), 0.038, PI / 2 + (x - 0.16) * 0.8, 0.009); }, { lw: 0.008 });
    const cloth = q => { q.moveTo(0.0, 0.1); q.quadraticCurveTo(0.15, 0.05, 0.3, 0.12); q.lineTo(0.29, 0.24); q.quadraticCurveTo(0.15, 0.27, 0.03, 0.24); q.closePath(); };
    paint(c, GREEN, cloth);
    const pk = K.vis(c, 55, 100);
    if (pk) {
      c.save(); c.beginPath(); cloth(c); c.clip(); c.globalAlpha = pk; c.fillStyle = 'rgba(240,210,110,0.7)'; c.beginPath();
      for (let r = 0, y = 0.11; y < 0.24; y += 0.05, r++) for (let x = 0.02 + (r % 2) * 0.03; x < 0.3; x += 0.06) { if (Math.hypot(x - 0.15, y - 0.165) < 0.055) continue; leaf(c, x, y + 0.012, 0.024, -PI / 2, 0.006); }
      c.fill(); c.restore();
    }
    stroke(c, GOLD, 0.012, q => { q.moveTo(0.03, 0.225); q.quadraticCurveTo(0.15, 0.255, 0.28, 0.225); });
    paint(c, GOLD, q => sh.circle(q, 0.15, 0.165, 0.036), { lw: 0.01 });
    paint(c, LEAF, q => leaf(q, 0.15, 0.192, 0.055, -PI / 2, 0.013), { lw: 0.007 });
    // рога (дальний — темнее, за головой)
    at('mhead');
    limb(c, ANTLER_D, 0.017, [-0.13, -0.19, -0.11, -0.29, -0.05, -0.35, 0.02, -0.38]);
    limb(c, ANTLER_D, 0.013, [-0.11, -0.28, -0.14, -0.36]);
    limb(c, ANTLER_D, 0.013, [-0.06, -0.345, -0.06, -0.42]);
    const neck = q => {
      q.moveTo(0.1, 0.25);
      q.bezierCurveTo(0.1, 0.05, 0.02, -0.08, -0.08, -0.16);
      q.quadraticCurveTo(-0.14, -0.2, -0.2, -0.18);
      q.lineTo(-0.31, -0.11);
      q.quadraticCurveTo(-0.345, -0.09, -0.32, -0.065);
      q.lineTo(-0.22, -0.05);
      q.quadraticCurveTo(-0.16, -0.04, -0.12, 0.0);
      q.bezierCurveTo(-0.13, 0.08, -0.15, 0.18, -0.12, 0.28);
      q.closePath();
    };
    paint(c, STAG, neck);
    const mk = K.vis(c, 50, 95);
    if (mk) stroke(c, `rgba(150,130,100,${0.4 * mk})`, 0.006, q => { q.moveTo(-0.03, -0.06); q.quadraticCurveTo(0.0, 0.05, 0.0, 0.16); q.moveTo(-0.17, -0.08); q.quadraticCurveTo(-0.14, -0.06, -0.13, -0.03); });
    paint(c, '#fbf8f0', q => sh.poly(q, [-0.12, 0.0, -0.165, 0.08, -0.12, 0.07, -0.15, 0.15, -0.09, 0.13, -0.1, 0.22, -0.04, 0.12]), { lw: 0.011 });
    paint(c, '#e7dcc6', q => sh.poly(q, [-0.1, -0.17, -0.02, -0.225, -0.085, -0.145]), { lw: 0.011 });
    c.fillStyle = 'rgba(215,140,130,0.5)'; c.beginPath(); sh.poly(c, [-0.088, -0.17, -0.035, -0.208, -0.08, -0.155]); c.fill();
    // золотое ожерелье с листом
    c.save(); c.beginPath(); neck(c); c.clip();
    stroke(c, OUT, 0.026, q => { q.moveTo(-0.14, -0.015); q.quadraticCurveTo(-0.04, 0.05, 0.07, -0.01); });
    stroke(c, GOLD, 0.016, q => { q.moveTo(-0.14, -0.015); q.quadraticCurveTo(-0.04, 0.05, 0.07, -0.01); });
    stroke(c, 'rgba(255,250,220,0.7)', 0.005, q => { q.moveTo(-0.14, -0.02); q.quadraticCurveTo(-0.04, 0.044, 0.07, -0.015); });
    c.restore();
    paint(c, GOLD, q => leaf(q, -0.055, 0.03, 0.05, PI / 2, 0.012), { lw: 0.008 });
    paint(c, '#5fe08a', q => sh.circle(q, -0.055, 0.052, 0.008), { lw: 0.005, mat: 'metal', tex: false, bevel: 0.004 });
    limb(c, ANTLER, 0.019, [-0.17, -0.19, -0.2, -0.28, -0.17, -0.37, -0.1, -0.43]);
    limb(c, ANTLER, 0.014, [-0.195, -0.265, -0.26, -0.31]);
    limb(c, ANTLER, 0.014, [-0.18, -0.34, -0.235, -0.415]);
    limb(c, ANTLER, 0.014, [-0.13, -0.405, -0.125, -0.47]);
    // нос, рот, глаз с бликом и слёзной полоской
    paint(c, '#2a1e18', q => { q.moveTo(-0.312, -0.106); q.quadraticCurveTo(-0.35, -0.1, -0.345, -0.08); q.quadraticCurveTo(-0.34, -0.062, -0.318, -0.066); q.closePath(); }, { lw: 0.006 });
    c.fillStyle = 'rgba(255,255,255,0.5)'; c.beginPath(); sh.ell(c, -0.335, -0.094, 0.006, 0.003); c.fill();
    stroke(c, 'rgba(60,45,35,0.6)', 0.005, q => { q.moveTo(-0.318, -0.066); q.quadraticCurveTo(-0.29, -0.056, -0.262, -0.058); });
    stroke(c, 'rgba(80,60,45,0.45)', 0.006, q => sh.line(q, [-0.222, -0.126, -0.25, -0.108]));
    c.fillStyle = OUT; c.beginPath(); sh.ell(c, -0.205, -0.135, 0.017, 0.012, -0.3); c.fill();
    c.fillStyle = '#5a3a24'; c.beginPath(); sh.ell(c, -0.207, -0.135, 0.011, 0.008, -0.3); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); sh.circle(c, -0.212, -0.14, 0.0045); c.fill();
    stroke(c, 'rgba(60,45,35,0.7)', 0.005, q => { q.moveTo(-0.226, -0.14); q.quadraticCurveTo(-0.206, -0.158, -0.185, -0.142); });
    // копьё с золотым кольцом и лентой — перед оленем
    at('handF', 'weapon');
    c.save(); c.translate(0.27, 0.05); W.spear(c, 0.52, { wood: BARK, blade: SILVER });
    paint(c, GOLD, q => sh.rect(q, -0.014, -0.42, 0.014, -0.404), { lw: 0.007, tex: false });
    paint(c, GREEN, q => { q.moveTo(0.012, -0.41); q.quadraticCurveTo(0.05, -0.4, 0.075, -0.37); q.lineTo(0.058, -0.372); q.lineTo(0.066, -0.352); q.quadraticCurveTo(0.04, -0.38, 0.012, -0.396); q.closePath(); }, { lw: 0.007 });
    c.restore();
    at('handF');
    P.hand(c, SKIN, 0.27, 0.02, 0.028);
    at('body');
    P.hand(c, SKIN, 0.05, -0.04, 0.024);
    stroke(c, OUT, 0.01, q => sh.line(q, [0.05, -0.04, -0.13, -0.07]));
    stroke(c, GOLD, 0.005, q => sh.line(q, [0.05, -0.04, -0.13, -0.07]));
  }

  function druid(c, o) {
    const MOSS_D = K.tone(MOSS, -0.25);
    at('head');
    elfHair(c, 0, -0.16, 0.074, HAIR_S, 2.8);
    // посох, обвитый лозой, с листьями и светом
    at('handF', 'weapon');
    c.save(); c.translate(-0.2, 0.33); W.staff(c, 0.62, { wood: BARK, bend: -0.03 }); c.restore();
    stroke(c, OUT, 0.011, q => { q.moveTo(-0.2, 0.2); for (let y = 0.2; y > -0.25; y -= 0.03) q.quadraticCurveTo(-0.2 + (y * 100 % 6 < 3 ? 0.022 : -0.022), y - 0.015, -0.2 - 0.006 * Math.sin(y * 40), y - 0.03); });
    stroke(c, GREEN_D, 0.006, q => { q.moveTo(-0.2, 0.2); for (let y = 0.2; y > -0.25; y -= 0.03) q.quadraticCurveTo(-0.2 + (y * 100 % 6 < 3 ? 0.022 : -0.022), y - 0.015, -0.2 - 0.006 * Math.sin(y * 40), y - 0.03); });
    paint(c, LEAF, q => { for (const [y, sg] of [[0.12, 1], [0.0, -1], [-0.12, 1]]) leaf(q, -0.2 + sg * 0.012, y, 0.04, sg > 0 ? -0.5 : PI + 0.5, 0.01); }, { lw: 0.007 });
    glow(c, -0.2, -0.31, 0.1, '#b8ff7a', 0.9);
    paint(c, LEAF, q => { for (let i = 0; i < 6; i++) leaf(q, -0.2, -0.29, 0.07, -PI / 2 + (i - 2.5) * 0.55, 0.014); }, { lw: 0.009 });
    paint(c, '#e8ffb0', q => sh.circle(q, -0.2, -0.3, 0.022), { lw: 0.01 });
    at('body');
    const robe = q => sh.robe(q, 0.12, 0.24, -0.07, 0.35);
    paint(c, MOSS, robe);
    // вышитая лоза по бокам и листья над подолом
    const vk = K.vis(c, 55, 100);
    c.save(); c.beginPath(); robe(c); c.clip();
    if (vk) {
      c.globalAlpha = vk;
      for (const sg of [-1, 1]) {
        stroke(c, K.rgba(LEAF_L, 0.6), 0.005, q => { q.moveTo(sg * 0.1, -0.03); q.bezierCurveTo(sg * 0.16, 0.06, sg * 0.1, 0.14, sg * 0.17, 0.24); });
        paint(c, LEAF_L, q => { for (const [x, y, a] of [[0.125, 0.03, -0.3], [0.13, 0.11, 0.4], [0.145, 0.19, -0.2]]) leaf(q, sg * x, y, 0.028, sg > 0 ? a : PI - a, 0.007); }, { line: false, tex: false, bevel: false });
      }
      c.globalAlpha = 1;
    }
    paint(c, LEAF, q => { for (let x = -0.24; x <= 0.25; x += 0.034) { const y = 0.345 + 0.025 * (1 - (x / 0.24) * (x / 0.24)); leaf(q, x, y - 0.055, 0.055, PI / 2 + x * 0.6, 0.012); } }, { lw: 0.008 });
    c.restore();
    c.beginPath(); robe(c); c.strokeStyle = OUT; c.lineWidth = K.olw(c, LW); c.stroke();
    paint(c, MOSS_D, q => sh.poly(q, [-0.04, -0.06, 0.04, -0.06, 0.075, 0.34, -0.075, 0.34]), { lw: 0.014 });
    paint(c, LEAF, q => { for (let y = 0.06; y < 0.32; y += 0.075) leaf(q, 0, y, 0.05, -PI / 2, 0.012); }, { lw: 0.008 });
    // серп на бедре, пояс-лоза с листьями
    limb(c, BARK_D, 0.012, [-0.09, 0.085, -0.095, 0.19]);
    paint(c, GOLD, q => { q.moveTo(-0.084, 0.125); q.quadraticCurveTo(-0.1, 0.06, -0.162, 0.075); q.quadraticCurveTo(-0.11, 0.083, -0.098, 0.13); q.closePath(); }, { lw: 0.008 });
    stroke(c, OUT, 0.022, q => { q.moveTo(-0.11, 0.06); q.quadraticCurveTo(0, 0.09, 0.11, 0.06); });
    stroke(c, BARK, 0.014, q => { q.moveTo(-0.11, 0.06); q.quadraticCurveTo(0, 0.09, 0.11, 0.06); });
    stroke(c, K.rgba(K.tone(BARK, -0.6), 0.8), 0.004, q => { for (let x = -0.1; x < 0.11; x += 0.02) { const y = 0.06 + 0.03 * (1 - (x / 0.11) * (x / 0.11)) / 2 * 2 * 0.5 + 0.0075; sh.line(q, [x - 0.006, y - 0.007, x + 0.004, y + 0.006]); } });
    paint(c, LEAF_L, q => { for (const x of [-0.05, 0.03, 0.07]) leaf(q, x, 0.08, 0.032, PI / 2 + x * 3, 0.009); }, { lw: 0.007 });
    at('armF');
    P.arm(c, MOSS, -0.11, -0.04, -0.2, 0.04, 0.05);
    P.cuff(c, MOSS, -0.155, 0.0, -0.19, 0.031, 0.05, 0.075, LEAF);
    P.hand(c, SKIN, -0.2, 0.045, 0.028);
    at('armB');
    P.arm(c, MOSS, 0.11, -0.04, 0.16, 0.08, 0.05);
    P.cuff(c, MOSS, 0.135, 0.02, 0.154, 0.066, 0.05, 0.075, LEAF);
    P.hand(c, SKIN, 0.162, 0.088, 0.028);
    // лиственная накидка с прожилками
    at('body');
    const mant = [];
    for (let i = 0; i < 9; i++) mant.push([-0.11 + i * 0.0275, -0.075 + Math.abs(i - 4) * 0.006, PI / 2 + (i - 4) * 0.18]);
    paint(c, LEAF, q => { for (const [x, y, a] of mant) leaf(q, x, y, 0.07, a, 0.016); }, { lw: 0.009 });
    const lk = K.vis(c, 60, 110);
    if (lk) stroke(c, `rgba(40,90,30,${0.55 * lk})`, 0.0035, q => { for (const [x, y, a] of mant) sh.line(q, [x, y, x + Math.cos(a) * 0.055, y + Math.sin(a) * 0.055]); });
    at('head');
    elfHead(c, 0, -0.16, 0.074, { hair: HAIR_S, eye: '#3f9a5a' });
    limb(c, BARK, 0.014, [-0.045, -0.225, -0.08, -0.3, -0.07, -0.35]);
    limb(c, BARK, 0.011, [-0.075, -0.29, -0.12, -0.32]);
    limb(c, BARK, 0.014, [0.045, -0.225, 0.08, -0.3, 0.07, -0.35]);
    limb(c, BARK, 0.011, [0.075, -0.29, 0.12, -0.32]);
    paint(c, LEAF_L, q => { [-0.06, -0.02, 0.02, 0.06].forEach((x, i) => leaf(q, x, -0.225 - Math.abs(x) * 0.2, 0.045, -PI / 2 + (i - 1.5) * 0.45, 0.011)); }, { lw: 0.008 });
    // цветы в венке
    for (const [x, y] of [[-0.085, -0.245], [0.088, -0.25], [0.0, -0.262]]) {
      paint(c, '#ffd6e8', q => { for (let k = 0; k < 5; k++) { const an = k * PI * 0.4 - PI / 2; sh.circle(q, x + Math.cos(an) * 0.009, y + Math.sin(an) * 0.009, 0.0075); } }, { lw: 0.005, tex: false, bevel: 0.004 });
      paint(c, '#f5d74a', q => sh.circle(q, x, y, 0.005), { lw: 0.003, tex: false, bevel: false });
    }
  }

  // древень: левая ветвь — «оружие» (рисует анимация, если bare)
  const TR_SH = [-0.12, -0.07], TR_REST = -2.5, TR_LEN = 0.22;
  function branchArm(c, len) {
    limb(c, BARK, 0.05, [0, 0, 0.014, -len * 0.5, 0, -len]);
    limb(c, BARK, 0.02, [0, -len, -0.045, -len - 0.065]);
    limb(c, BARK, 0.02, [0, -len, 0.0, -len - 0.08]);
    limb(c, BARK, 0.02, [0, -len, 0.045, -len - 0.06]);
    paint(c, LEAF, q => leaf(q, 0.012, -len * 0.55, 0.07, -0.3, 0.016), { lw: 0.009 });
    paint(c, LEAF, q => leaf(q, -0.012, -len * 0.3, 0.055, PI + 0.4, 0.013), { lw: 0.008 });
  }
  function treant(c, o) {
    const MOSS_G = '#7a9a3e';
    paint(c, BARK, q => {
      q.moveTo(-0.11, 0.18); q.quadraticCurveTo(-0.14, 0.3, -0.23, 0.335); q.lineTo(-0.12, 0.345); q.lineTo(-0.07, 0.3);
      q.lineTo(-0.03, 0.345); q.lineTo(0.02, 0.3); q.lineTo(0.08, 0.345); q.lineTo(0.22, 0.335);
      q.quadraticCurveTo(0.14, 0.3, 0.11, 0.18); q.closePath();
    });
    const trunk = q => { q.moveTo(-0.13, 0.25); q.quadraticCurveTo(-0.09, 0.05, -0.15, -0.16); q.lineTo(0.15, -0.16); q.quadraticCurveTo(0.09, 0.05, 0.13, 0.25); q.closePath(); };
    at('body');
    paint(c, BARK, trunk);
    c.save(); c.beginPath(); trunk(c); c.clip();
    stroke(c, 'rgba(40,26,14,0.55)', 0.011, q => {
      q.moveTo(-0.1, 0.24); q.quadraticCurveTo(-0.07, 0.1, -0.1, -0.1);
      q.moveTo(0.1, 0.24); q.quadraticCurveTo(0.07, 0.12, 0.11, -0.1);
      q.moveTo(-0.03, 0.25); q.lineTo(-0.04, 0.16); q.moveTo(0.04, 0.25); q.lineTo(0.05, 0.17);
    });
    // морщины коры вокруг глаз и рта
    stroke(c, 'rgba(40,26,14,0.45)', 0.007, q => {
      q.moveTo(-0.1, 0.035); q.quadraticCurveTo(-0.05, 0.05, -0.03, 0.03); q.moveTo(0.1, 0.035); q.quadraticCurveTo(0.05, 0.05, 0.03, 0.03);
      q.moveTo(-0.055, 0.11); q.quadraticCurveTo(0, 0.13, 0.055, 0.11); q.moveTo(-0.06, -0.1); q.quadraticCurveTo(0, -0.115, 0.06, -0.1);
    });
    // мох у основания
    paint(c, MOSS_G, q => { q.moveTo(-0.15, 0.26); q.quadraticCurveTo(-0.12, 0.2, -0.07, 0.215); q.quadraticCurveTo(-0.04, 0.19, 0.0, 0.225); q.quadraticCurveTo(0.05, 0.2, 0.08, 0.23); q.quadraticCurveTo(0.12, 0.21, 0.15, 0.26); q.closePath(); }, { lw: 0.008 });
    c.restore();
    c.beginPath(); trunk(c); c.strokeStyle = OUT; c.lineWidth = K.olw(c, LW); c.stroke();
    // грибы
    for (const [x, y, r] of [[-0.118, 0.12, 0.024], [-0.124, 0.155, 0.017]]) {
      paint(c, '#efe4cc', q => sh.rect(q, x + 0.002, y, x + 0.012, y + 0.02), { lw: 0.006, tex: false });
      paint(c, '#c8402a', q => { q.moveTo(x - r * 0.2, y + 0.004); q.quadraticCurveTo(x + r * 0.4, y - r * 1.1, x + r * 1.3, y + 0.004); q.closePath(); }, { lw: 0.007 });
      c.fillStyle = '#fff4e0'; c.beginPath(); sh.circle(c, x + r * 0.35, y - r * 0.35, r * 0.12); sh.circle(c, x + r * 0.8, y - r * 0.2, r * 0.1); c.fill();
    }
    paint(c, LEAF, q => { sh.ell(q, 0.09, 0.15, 0.03, 0.018); sh.ell(q, -0.09, 0.2, 0.025, 0.014); }, { lw: 0.009 });
    // плющ, обвивающий ствол
    const ivy = q => { q.moveTo(0.13, 0.245); q.bezierCurveTo(0.07, 0.2, 0.13, 0.15, 0.095, 0.1); q.bezierCurveTo(0.075, 0.05, 0.13, 0.0, 0.1, -0.06); q.quadraticCurveTo(0.085, -0.1, 0.12, -0.14); };
    stroke(c, OUT, 0.012, ivy);
    stroke(c, GREEN_D, 0.007, ivy);
    paint(c, LEAF, q => { for (const [x, y, a] of [[0.1, 0.205, PI + 0.5], [0.112, 0.13, -0.4], [0.096, 0.06, PI + 0.3], [0.112, -0.02, -0.5], [0.098, -0.09, PI + 0.6]]) leaf(q, x, y, 0.035, a, 0.011); }, { lw: 0.007 });
    at('armB');
    limb(c, BARK, 0.045, [0.12, -0.06, 0.21, -0.13, 0.25, -0.25]);
    limb(c, BARK, 0.018, [0.21, -0.13, 0.28, -0.15]);
    limb(c, BARK, 0.012, [0.235, -0.2, 0.27, -0.23]);
    paint(c, LEAF, q => { leaf(q, 0.25, -0.25, 0.08, -1.2, 0.018); leaf(q, 0.28, -0.15, 0.07, -0.3, 0.016); leaf(q, 0.27, -0.23, 0.05, -0.4, 0.012); }, { lw: 0.009 });
    at('armF', 'weapon');
    if (!o.bare) { c.save(); c.translate(TR_SH[0], TR_SH[1]); c.rotate(TR_REST); branchArm(c, TR_LEN); c.restore(); }
    at('head');
    blob(c, GREEN, [[-0.15, -0.22, 0.12], [0, -0.3, 0.15], [0.15, -0.23, 0.12], [-0.08, -0.37, 0.1], [0.09, -0.38, 0.1], [0, -0.17, 0.11]], 'leaves');
    paint(c, LEAF, q => { sh.circle(q, -0.12, -0.3, 0.06); sh.circle(q, -0.02, -0.4, 0.055); sh.circle(q, 0.08, -0.32, 0.05); }, { line: false, mat: 'leaves' });
    paint(c, LEAF_L, q => { sh.circle(q, -0.13, -0.32, 0.028); sh.circle(q, -0.03, -0.42, 0.025); }, { line: false, bevel: false });
    paint(c, '#ffd6e8', q => { [[-0.17, -0.2], [0.13, -0.28], [0.02, -0.25], [0.16, -0.17]].forEach(([x, y]) => sh.circle(q, x, y, 0.014)); }, { lw: 0.008 });
    c.fillStyle = '#f5d74a'; c.beginPath(); [[-0.17, -0.2], [0.13, -0.28], [0.02, -0.25], [0.16, -0.17]].forEach(([x, y]) => sh.circle(c, x, y, 0.005)); c.fill();
    at('body');
    stroke(c, 'rgba(30,18,8,0.9)', 0.018, q => { sh.line(q, [-0.08, -0.06, -0.02, -0.03]); sh.line(q, [0.08, -0.06, 0.02, -0.03]); });
    P.glowEyes(c, 0, 0.0, 0.048, 0.016, '#d8ff6a');
    paint(c, '#1e140c', q => sh.ell(q, 0, 0.085, 0.035, 0.022), { lw: 0.01 });
    // моховая борода
    paint(c, MOSS_G, q => { q.moveTo(-0.04, 0.1); q.quadraticCurveTo(0, 0.115, 0.04, 0.1); for (const [x, y] of [[0.035, 0.14], [0.02, 0.125], [0.008, 0.16], [-0.006, 0.13], [-0.02, 0.155], [-0.03, 0.125]]) q.lineTo(x, y); q.closePath(); }, { lw: 0.007, mat: 'hair' });
  }

  const PR_TOP = [-0.2, -0.33];
  function priestess(c, o) {
    at('head');
    elfHair(c, 0, -0.16, 0.074, HAIR_S, 3.2);
    at('handF', 'weapon');
    c.save(); c.translate(-0.2, 0.33); W.staff(c, 0.6, { wood: '#d9dde6', w: 0.022 }); c.restore();
    stroke(c, OUT, 0.012, q => { for (const yy of [-0.2, -0.185]) sh.line(q, [-0.212, yy, -0.188, yy]); });
    stroke(c, '#bcd8ff', 0.006, q => { for (const yy of [-0.2, -0.185]) sh.line(q, [-0.212, yy, -0.188, yy]); });
    glow(c, PR_TOP[0], PR_TOP[1], 0.13, MOON, 0.85);
    c.save(); c.translate(PR_TOP[0], PR_TOP[1]); c.rotate(-0.5);
    paint(c, '#f4f8ff', q => crescent(q, 0, 0, 0.065), { lw: 0.012 });
    c.restore();
    stroke(c, '#e6edf3', 0.004, q => sh.line(q, [-0.172, -0.288, -0.168, -0.24]));
    paint(c, '#ffffff', q => { for (let k = 0; k < 8; k++) { const r = k % 2 ? 0.005 : 0.014, an = k * PI / 4 - PI / 2; k ? q.lineTo(-0.168 + Math.cos(an) * r, -0.228 + Math.sin(an) * r) : q.moveTo(-0.168 + Math.cos(an) * r, -0.228 + Math.sin(an) * r); } q.closePath(); }, { lw: 0.005 });
    at('body');
    const robe = q => sh.robe(q, 0.12, 0.25, -0.07, 0.35);
    paint(c, WHITE, robe);
    K.hem(c, robe, SILVER, 0.013, { clip: q => sh.rect(q, -0.4, 0.29, 0.4, 0.5) });
    // серебряные звёзды по мантии
    const sk = K.vis(c, 50, 95);
    if (sk) {
      c.save(); c.globalAlpha = sk; c.fillStyle = '#9fb4e0'; c.beginPath();
      for (const [x, y, r] of [[-0.13, 0.08, 0.011], [-0.17, 0.2, 0.009], [-0.19, 0.29, 0.011], [0.13, 0.12, 0.01], [0.17, 0.23, 0.012], [0.115, 0.28, 0.008]]) {
        for (let i = 0; i < 8; i++) { const an = i * PI / 4 - PI / 2, rr = i % 2 ? r * 0.35 : r; i ? c.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr) : c.moveTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); }
        c.closePath();
      }
      c.fill(); c.restore();
    }
    paint(c, MOON, q => sh.poly(q, [-0.03, -0.06, 0.03, -0.06, 0.08, 0.345, -0.08, 0.345]), { lw: 0.014 });
    paint(c, SILVER, q => { for (const y of [0.14, 0.22, 0.3]) { q.save(); q.translate(0, y); q.rotate(-PI / 2); crescent(q, 0, 0, 0.018); q.restore(); } }, { lw: 0.006, tex: false });
    paint(c, VIOLET, q => sh.poly(q, [-0.11, 0.05, 0.11, 0.05, 0.1, 0.09, -0.1, 0.09]), { lw: 0.012 });
    paint(c, SILVER, q => sh.circle(q, 0, 0.07, 0.022), { lw: 0.01 });
    paint(c, MOON, q => sh.circle(q, 0, 0.07, 0.011), { lw: 0.005, mat: 'metal', tex: false, bevel: 0.005 });
    at('armF');
    P.arm(c, WHITE, -0.11, -0.04, -0.2, 0.04, 0.05);
    P.cuff(c, WHITE, -0.155, 0.0, -0.19, 0.031, 0.05, 0.078, SILVER);
    P.hand(c, SKIN, -0.2, 0.045, 0.028);
    at('armB');
    P.arm(c, WHITE, 0.11, -0.04, 0.18, -0.09, 0.05);
    P.cuff(c, WHITE, 0.145, -0.065, 0.172, -0.084, 0.05, 0.078, SILVER);
    P.hand(c, SKIN, 0.185, -0.1, 0.028);
    glow(c, 0.19, -0.16, 0.07, MOON, 0.95);
    paint(c, '#ffffff', q => { for (let k = 0; k < 8; k++) { const r = k % 2 ? 0.01 : 0.028, an = k * PI / 4 - PI / 2; k ? q.lineTo(0.19 + Math.cos(an) * r, -0.16 + Math.sin(an) * r) : q.moveTo(0.19 + Math.cos(an) * r, -0.16 + Math.sin(an) * r); } q.closePath(); }, { lw: 0.007 });
    at('body');
    const cape = q => { q.moveTo(-0.12, -0.02); q.quadraticCurveTo(-0.12, -0.095, 0, -0.095); q.quadraticCurveTo(0.12, -0.095, 0.12, -0.02); q.quadraticCurveTo(0, -0.05, -0.12, -0.02); q.closePath(); };
    paint(c, MOON, cape, { lw: 0.014 });
    K.hem(c, cape, SILVER, 0.007, { lw: 0.014 });
    c.save(); c.translate(0, -0.045); c.rotate(-PI / 2); paint(c, SILVER, q => crescent(q, 0, 0, 0.016), { lw: 0.006 }); c.restore();
    at('head');
    elfHead(c, 0, -0.16, 0.074, { hair: HAIR_S, eye: '#5a7ad0' });
    // венец: цепочка по лбу с лунным камнем
    stroke(c, '#c9d4e0', 0.004, q => { q.moveTo(-0.07, -0.2); q.quadraticCurveTo(0, -0.17, 0.07, -0.2); });
    paint(c, MOON, q => { q.moveTo(0, -0.192); q.quadraticCurveTo(0.009, -0.182, 0, -0.17); q.quadraticCurveTo(-0.009, -0.182, 0, -0.192); q.closePath(); }, { lw: 0.004, mat: 'metal', tex: false, bevel: 0.003 });
    c.save(); c.translate(0, -0.235); c.rotate(-PI / 2);
    paint(c, SILVER, q => crescent(q, 0, 0, 0.034), { lw: 0.01 });
    c.restore();
    glow(c, 0, -0.24, 0.04, MOON, 0.7);
  }

  const KG = [-0.235, 0.055];
  function forestKing(c, o) {
    at('head');
    elfHair(c, 0, -0.165, 0.078, HAIR, 2.6);
    at('body');
    const cloak = q => sh.robe(q, 0.17, 0.27, -0.085, 0.35);
    paint(c, CLOAK, cloak);
    const pk = K.vis(c, 55, 100);
    if (pk) {
      c.save(); c.beginPath(); cloak(c); c.clip(); c.globalAlpha = pk; c.fillStyle = 'rgba(240,210,110,0.65)'; c.beginPath();
      for (let r = 0, y = 0.0; y < 0.34; y += 0.06, r++) for (let x = -0.28 + (r % 2) * 0.035; x < 0.3; x += 0.07) leaf(c, x, y + 0.013, 0.026, -PI / 2, 0.0065);
      c.fill(); c.restore();
    }
    K.hem(c, cloak, GOLD, 0.014, { clip: q => sh.rect(q, -0.4, 0.0, 0.4, 0.5) });
    P.legs(c, GREEN_D, BOOT, { w: 0.06, extra: (q, x0, x1) => paint(q, GOLD, r => sh.rrect(r, x0 - 0.012, 0.262, x1 + 0.012, 0.282, 0.008), { lw: 0.008, tex: false }) });
    at('body');
    const skirt = q => sh.skirt(q, 0.12, 0.16, 0.1, 0.27);
    paint(c, GREEN, skirt);
    K.hem(c, skirt, GOLD, 0.011, { clip: q => sh.rect(q, -0.3, 0.23, 0.3, 0.4) });
    // золотая кираса с гравировкой лозы
    paint(c, GOLD, q => sh.torso(q, 0.15, 0.12, -0.085, 0.13));
    stroke(c, K.rgba(K.tone(GOLD, -0.55), 0.7), 0.006, q => {
      for (const sg of [-1, 1]) { q.moveTo(sg * 0.125, -0.06); q.bezierCurveTo(sg * 0.09, -0.02, sg * 0.125, 0.04, sg * 0.09, 0.11); q.moveTo(sg * 0.112, -0.02); q.quadraticCurveTo(sg * 0.1, -0.005, sg * 0.085, -0.012); q.moveTo(sg * 0.108, 0.05); q.quadraticCurveTo(sg * 0.122, 0.065, sg * 0.132, 0.058); }
    });
    const tab = q => sh.poly(q, [-0.07, -0.07, 0.07, -0.07, 0.06, 0.12, -0.06, 0.12]);
    paint(c, GREEN, tab, { lw: 0.013 });
    K.hem(c, tab, GOLD, 0.007, { lw: 0.013 });
    paint(c, GOLD, q => { leaf(q, 0, 0.09, 0.15, -PI / 2, 0.025); }, { lw: 0.011 });
    stroke(c, K.rgba(K.tone(GOLD, -0.55), 0.7), 0.004, q => { sh.line(q, [0, 0.085, 0, -0.045]); for (const y of [0.05, 0.0]) { sh.line(q, [0, y, -0.02, y - 0.02]); sh.line(q, [0, y, 0.02, y - 0.02]); } });
    P.belt(c, BARK_D, 0.125, 0.12, GOLD);
    for (const x of [-0.09, -0.055, 0.055, 0.09]) K.rivet(c, x, 0.125, 0.007, GOLD);
    at('armF');
    P.arm(c, GREEN, -0.15, -0.05, KG[0], KG[1], 0.055);
    bracer(c, -0.15, -0.05, KG[0], KG[1], 0.5, 0.9, 0.064, GOLD, GREEN_D);
    P.hand(c, SKIN, KG[0], KG[1], 0.03);
    at('handF', 'weapon');
    if (!o.bare) { c.save(); c.translate(KG[0], KG[1]); c.rotate(0.3); W.glaive(c, 0.135, GLAIVE); c.restore(); }
    at('armB');
    P.arm(c, GREEN, 0.15, -0.05, 0.19, 0.1, 0.055);
    bracer(c, 0.15, -0.05, 0.19, 0.1, 0.5, 0.9, 0.064, GOLD, GREEN_D);
    P.hand(c, SKIN, 0.19, 0.105, 0.03);
    at('body');
    // наплечники-листья с прожилками и изумрудами
    paint(c, GOLD, q => { leaf(q, -0.11, -0.07, 0.11, PI + 0.5, 0.03); leaf(q, 0.11, -0.07, 0.11, -0.5, 0.03); }, { lw: 0.012 });
    stroke(c, K.rgba(K.tone(GOLD, -0.55), 0.75), 0.005, q => { for (const sg of [-1, 1]) { const a = sg > 0 ? -0.5 : PI + 0.5; sh.line(q, [sg * 0.11, -0.07, sg * 0.11 + Math.cos(a) * 0.09, -0.07 + Math.sin(a) * 0.09]); } });
    for (const sg of [-1, 1]) paint(c, '#5fe08a', q => sh.circle(q, sg * 0.115, -0.072, 0.01), { lw: 0.005, mat: 'metal', tex: false, bevel: 0.005 });
    at('head');
    elfHead(c, 0, -0.165, 0.078, { hair: HAIR, eye: '#2f8a5a' });
    [-1, 1].forEach(sg => {
      limb(c, GOLD, 0.016, [sg * 0.045, -0.235, sg * 0.08, -0.3, sg * 0.07, -0.37]);
      limb(c, GOLD, 0.012, [sg * 0.08, -0.29, sg * 0.13, -0.33]);
      limb(c, GOLD, 0.012, [sg * 0.076, -0.33, sg * 0.04, -0.39]);
      paint(c, LEAF, q => { leaf(q, sg * 0.06, -0.235, 0.045, sg > 0 ? -0.2 : PI + 0.2, 0.011); leaf(q, sg * 0.055, -0.24, 0.04, sg > 0 ? -0.9 : PI + 0.9, 0.01); }, { lw: 0.007 });
    });
    stroke(c, OUT, 0.028, q => { q.moveTo(-0.075, -0.215); q.quadraticCurveTo(0, -0.255, 0.075, -0.215); });
    stroke(c, GOLD, 0.02, q => { q.moveTo(-0.075, -0.215); q.quadraticCurveTo(0, -0.255, 0.075, -0.215); });
    stroke(c, 'rgba(255,250,220,0.7)', 0.005, q => { q.moveTo(-0.07, -0.222); q.quadraticCurveTo(0, -0.26, 0.07, -0.222); });
    paint(c, '#5fe08a', q => sh.poly(q, [0, -0.262, 0.016, -0.24, 0, -0.218, -0.016, -0.24]), { lw: 0.009, mat: 'metal', tex: false });
    for (const sg of [-1, 1]) paint(c, '#5fe08a', q => sh.circle(q, sg * 0.045, -0.226, 0.007), { lw: 0.005, mat: 'metal', tex: false, bevel: 0.004 });
  }

  /* ------------------------- Анимации взятия ------------------------- */

  // ЛУЧНИЦА: два выстрела; жертва со стрелами медленно падает.
  async function archerCapture(a) {
    const s = a.attacker, v = a.victim, u = a.unit, S = a.size;
    let rb = 0, pull = 0, nocked = false;
    // кукла: лук рисуется на кисти (тетива натягивается), рука с луком смотрит на цель, вторая тянет тетиву
    const pp = s.puppet && s.puppet.has('handF') ? s.puppet : null;
    if (pp) pp.hide('weapon'); else s.image = K.bare(a, s);
    const off = K.attach(a, s, c => {
      let fr = 0;
      if (pp) { const m = pp.mat('handF'); fr = Math.atan2(m[1], m[0]); }
      c.save(); c.translate(ARCH_H[0], ARCH_H[1]); c.rotate(rb - fr);
      c.save(); c.translate(GRIP, 0); W.bow(c, 0.46, pull, BOW); c.restore();
      if (nocked) { c.save(); c.translate(GRIP + 0.03 + pull - ARROW_L, 0); c.rotate(PI); W.arrow(c, ARROW_L); c.restore(); }
      c.restore();
      P.hand(c, SKIN, ARCH_H[0], ARCH_H[1], 0.028);
    }, { bone: 'handF' });
    const hand = () => pp ? pp.point('handF', ARCH_H[0], ARCH_H[1]) : ARCH_H;
    // вторая рука — к тетиве
    const draw = () => {
      if (!pp) return;
      const h = hand(), k = GRIP + 0.03 + pull;
      pp.set('armB', { r: pp.aimAt('armB', [0.155, 0.08], h[0] + Math.cos(rb) * k, h[1] + Math.sin(rb) * k) });
    };
    const stuck = [];
    const offS = K.attach(a, v, c => { for (const st of stuck) { c.save(); c.translate(st.x, st.y); c.rotate(st.ang); W.arrow(c, 0.2, { head: false }); c.restore(); } });
    await K.face(a, s, v.x);
    const target = () => ({ x: v.x + a.rand(-0.06, 0.06) * S, y: v.y - S * a.rand(0.05, 0.16) });
    const aimAt = tg => { const p = K.world(a, s, ARCH_H[0], ARCH_H[1]); return K.aim(s, tg.x - p.x, tg.y - p.y, 0.85) + PI / 2; };
    a.tremble(v, 1500, 0.6);
    for (let shot = 0; shot < 2; shot++) {
      // стрела из колчана
      a.sound('click');
      await a.wait(140);
      nocked = true;
      const tg = target();
      const rb1 = aimAt(tg), rb0 = rb;
      const ar0 = pp ? pp.p.armF.r : 0, b0 = pp ? pp.p.body.r : 0;
      await a.tween(shot ? 220 : 340, e => {
        rb = a.lerp(rb0, rb1, e); pull = 0.12 * e;
        if (pp) { pp.set('armF', { r: a.lerp(ar0, rb1 * 0.9, e) }); pp.set('body', { r: a.lerp(b0, 0.06, e) }); pp.set('head', { r: a.lerp(0, rb1 * 0.3, e) }); draw(); }
      }, 'outQuad');
      await a.wait(shot ? 60 : 160);
      // выстрел
      const tx = GRIP + 0.03 + pull - ARROW_L, h0 = hand();
      const p = K.world(a, s, h0[0] + Math.cos(rb) * tx, h0[1] + Math.sin(rb) * tx);
      nocked = false;
      a.sound('arrow');
      if (pp) pp.hit(0, 0.4);
      a.tween(160, (e, t) => { pull = 0.12 * (1 - t) * Math.cos(t * 18) * (1 - t); draw(); });
      const ang = Math.atan2(tg.y - p.y, tg.x - p.x), dist = Math.hypot(tg.x - p.x, tg.y - p.y);
      let ax = p.x, ay = p.y;
      const offF = a.layer(ctx => { ctx.translate(ax, ay); ctx.rotate(ang); ctx.scale(S, S); W.arrow(ctx, ARROW_L); });
      await a.tween(Math.max(90, dist / S * 75), e => {
        ax = a.lerp(p.x, tg.x, e); ay = a.lerp(p.y, tg.y, e);
        if (Math.random() < 0.7) a.emit({ x: ax - Math.cos(ang) * S * 0.2, y: ay - Math.sin(ang) * S * 0.2, size: 1.4 * u, color: 'rgba(255,255,255,0.7)', shape: 'glow', life: 200 });
      }, 'linear');
      offF();
      const lp = K.local(a, v, tg.x + Math.cos(ang) * S * 0.05, tg.y + Math.sin(ang) * S * 0.05);
      const la = v.sx < 0 ? PI - ang : ang;
      stuck.push({ x: lp.x, y: lp.y, ang: la - v.rot });
      a.sound('hit');
      a.impact(tg.x, tg.y, { power: shot ? 1 : 0.5, dir: ang, shake: 3, lines: !!shot });
      v.tint = '#ffffff'; v.tintAmount = 0.7;
      a.tween(180, e => { v.tintAmount = 0.7 * (1 - e); v.ox = Math.cos(ang) * 4 * u * Math.sin(PI * e); });
      a.burst(tg.x, tg.y, { count: 6, colors: ['#f2ecd8', LEAF], shape: 'square', speed: 110, size: 2, life: 420, gravity: 420 });
      await a.wait(shot ? 120 : 200);
    }
    const rbE = rb;
    a.tween(260, e => { rb = rbE * (1 - e); });
    K.pose(a, s, { armF: { r: 0 }, armB: { r: 0 }, body: { r: 0 }, head: { r: 0 } }, 300, 'inOutQuad');
    a.decal('arrows', a.victimAt.x, a.victimAt.y, { n: 2, color: '#f2ecd8', r: 0.3 });
    await K.knockBack(a, v, K.dirSign(a, s, v.x), { dist: 0.18, ms: 900 });
    offS(); off(); s.image = null;
    if (pp) pp.show('weapon');
    await K.finish(a, { hop: 3 });
  }

  // ВСАДНИК НА ОЛЕНЕ: бьёт копытом, разбег — и бросок рогами в воздух.
  async function stagCapture(a) {
    const s = a.attacker, v = a.victim, u = a.unit, S = a.size;
    const st = K.stand(a, 0.4), dir = st.dir;
    await K.faceDir(a, s, dir);
    s.pivotY = 0.4;
    const pp = s.puppet;
    // встаёт на дыбы и бьёт передними копытами
    for (let i = 0; i < 2; i++) {
      a.sound('thud');
      K.dust(a, s.x + dir * S * 0.2, s.y + S * 0.33, { count: 4, speed: 50 });
      await a.tween(170, (e, t) => {
        const k = Math.sin(PI * t);
        s.rot = -dir * 0.06 * k;
        if (pp) { pp.set('mount', { r: 0.22 * k }); pp.set('m1', { r: 0.8 * k }); pp.set('m2', { r: 0.5 * k }); pp.set('mhead', { r: 0.2 * k }); pp.set('body', { r: -0.15 * k }); }
      });
    }
    a.sound('whoosh');
    // рога вниз, всадник пригибается с копьём наперевес
    K.pose(a, s, { mhead: { r: -0.35 }, mount: { r: -0.06 }, body: { r: -0.2 }, head: { r: -0.1 }, armF: { r: 1.4 }, handF: { r: -2.6 } }, 180, 'outQuad');
    await a.tween(180, e => { s.rot = dir * 0.08 * e; });
    const x0 = s.x, y0 = s.y, d = Math.hypot(st.x - x0, st.y - y0);
    a.tremble(v, 700, 1.2);
    const trail = a.layer(() => { if (Math.random() < 0.5) K.dust(a, s.x - dir * S * 0.15, s.y + S * 0.33, { count: 1, speed: 30, size: 6 }); });
    await a.tween(Math.max(260, d / S * 170), (e, t) => {
      s.x = a.lerp(x0, st.x, e); s.y = a.lerp(y0, st.y, e);
      s.z = Math.abs(Math.sin(t * PI * Math.max(2, Math.round(d / S * 2)))) * 5 * u;
    }, 'inQuad');
    trail(); s.z = 0;
    a.sound('hit'); a.sound('thud');
    a.impact(v.x, v.y - S * 0.05, { power: 1.6, shake: 7 });
    a.decal('leaves', a.victimAt.x, a.victimAt.y, { colors: [LEAF, LEAF_L, GOLD, '#ffffff'] });
    a.flash('#ffffff', 80, 0.2);
    K.leaves(a, v.x, v.y - S * 0.05, { count: 18, colors: [LEAF, LEAF_L, GOLD, '#ffffff'] });
    // рога вверх — жертва взлетает
    const toss = K.launch(a, v, { dx: dir * 0.55, dy: -0.15, h: 1.5, spin: dir * 9, ms: 950 });
    const lv = a.layer(() => { if (v.visible && Math.random() < 0.4) a.emit({ x: v.x, y: v.y - v.z, vx: a.rand(-30, 30) * u, vy: a.rand(10, 40) * u, size: 3 * u, color: a.pick([LEAF, LEAF_L, GOLD]), shape: 'shard', life: 700, gravity: 80 * u, vr: 6 }); });
    K.pose(a, s, { mhead: { r: 0.55 }, mount: { r: 0.18 }, m1: { r: 0.6 }, m3: { r: -0.3 }, body: { r: 0.12 }, head: { r: 0.15 }, armF: { r: 2.3 }, handF: { r: -2.1 } }, 200, 'outBack')
      .then(() => K.pose(a, s, { mhead: { r: 0 }, mount: { r: 0 }, m1: { r: 0 }, m3: { r: 0 }, body: { r: 0 }, head: { r: 0 } }, 320, 'inOutQuad'))
      .then(() => K.pose(a, s, { armF: { r: 0 }, handF: { r: 0 } }, 300, 'inOutQuad'));
    await a.tween(200, e => { s.rot = dir * a.lerp(0.08, -0.12, e); s.ox = dir * 6 * u * e; }, 'outQuad');
    await a.tween(300, e => { s.rot = dir * a.lerp(-0.12, 0, e); s.ox = dir * 6 * u * (1 - e); }, 'inOutQuad');
    await toss;
    lv();
    a.sound('spark');
    a.burst(v.x, v.y - v.z, { count: 14, colors: ['#ffffff', LEAF_L, GOLD], shape: 'star', blend: 'lighter', speed: 120, size: 3, life: 600, spin: 6 });
    s.pivotY = 0;
    await K.finish(a, { hop: 4 });
  }

  // ДРУИД: лозы вырастают из земли, обвивают жертву и утаскивают её вниз; на месте — цветы.
  async function druidCapture(a) {
    const s = a.attacker, v = a.victim, u = a.unit, S = a.size;
    await K.face(a, s, v.x);
    let gl = 0;
    const offG = K.attach(a, s, c => glow(c, -0.2, -0.3, 0.16 + 0.02 * Math.sin(a.scene.time / 60), '#b8ff7a', gl), { bone: 'handF' });
    a.sound('magic');
    // посох вверх, ладонь к земле — зовёт корни
    K.pose(a, s, { armF: { r: 1.1 }, handF: { r: -1.0 }, armB: { r: 0.9 }, head: { r: 0.12 } }, 420, 'outBack');
    await a.tween(420, e => {
      gl = e; s.z = 4 * u * e;
      const p = K.world(a, s, -0.2, -0.3, 'handF');
      if (Math.random() < 0.6) a.emit({ x: p.x + a.rand(-6, 6) * u, y: p.y + a.rand(-6, 6) * u, vy: -a.rand(20, 50) * u, size: a.rand(2, 3) * u, color: a.pick([LEAF_L, '#e8ffb0']), shape: 'glow', blend: 'lighter', life: 500 });
    });
    const gy = v.y + S * 0.34;
    let grow = 0, sink = 0, hole = 0;
    const vines = [];
    for (let i = 0; i < 6; i++) vines.push({ ph: i * PI / 3 + a.rand(-0.3, 0.3), h: a.rand(0.55, 0.85), turns: a.rand(3.2, 4.4), w: a.rand(0.85, 1.15) });
    const offHole = a.layer(ctx => {
      if (hole <= 0) return;
      ctx.fillStyle = 'rgba(30,20,10,0.85)';
      ctx.beginPath(); ctx.ellipse(v.x, gy, S * 0.33 * hole, S * 0.085 * hole, 0, 0, PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(90,64,34,0.9)'; ctx.lineWidth = 2 * u;
      ctx.stroke();
    }, 'under');
    const offV = a.layer(ctx => {
      if (grow <= 0) return;
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, S * 8, gy); ctx.clip();
      for (const vn of vines) {
        const n = 26, pts = [];
        for (let k = 0; k <= n * grow; k++) {
          const t = k / n;
          const an = vn.ph + t * vn.turns;
          const r = S * 0.27 * (1 - 0.4 * t) * vn.w;
          pts.push([v.x + Math.cos(an) * r, gy + sink - t * vn.h * S + Math.sin(an) * r * 0.22, Math.sin(an)]);
        }
        if (pts.length < 2) continue;
        const line = (col, w) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); };
        line(OUT, 5 * u); line('#3d7a2c', 3.2 * u); line('rgba(160,220,110,0.8)', 1.1 * u);
        for (let k = 3; k < pts.length; k += 4) {
          const p = pts[k];
          ctx.save(); ctx.translate(p[0], p[1]); ctx.scale(S, S);
          paint(ctx, LEAF, q => leaf(q, 0, 0, 0.06, -PI / 2 + (k % 8 ? 0.9 : -0.9), 0.014), { lw: 0.008, bevel: false });
          ctx.restore();
        }
      }
      ctx.restore();
    });
    a.sound('crumble');
    // удар посохом оземь
    K.pose(a, s, { armF: { r: 0.25 }, handF: { r: -0.25 }, body: { r: -0.1 }, head: { r: -0.08 } }, 120, 'inQuad');
    K.dust(a, v.x, gy, { count: 10, speed: 70 });
    a.tremble(v, 1600, 1);
    await a.tween(700, e => { grow = e; hole = e * 0.9; }, 'outQuad');
    v.tint = '#3d7a2c';
    await a.tween(250, e => { v.tintAmount = 0.35 * e; });
    // утаскивают под землю
    a.sound('growl');
    // тянет обеими руками вниз
    K.pose(a, s, { armB: { r: 1.6 }, armF: { r: 0.9 }, handF: { r: -0.9 }, body: { r: -0.12 } }, 300, 'outQuad');
    a.impact(v.x, v.y, { power: 0.8, dir: PI / 2, lines: false, shake: 3 });
    v.clip = (ctx, S2) => ctx.rect(-S2, -S2 * 2, S2 * 2, S2 * 2.34 - sink);
    await a.tween(750, e => { sink = e * S * 0.9; v.oy = sink; hole = 0.9 + 0.1 * Math.sin(PI * e); }, 'inQuad');
    v.visible = false;
    offV(); offG();
    a.decal('leaves', a.victimAt.x, a.victimAt.y, { n: 16, colors: ['#ffd6e8', '#ffffff', '#ffe27a', '#c9b8ff', LEAF, LEAF_L] });
    K.dust(a, v.x, gy, { count: 8, speed: 40 });
    // цветы
    const flowers = [];
    for (let i = 0; i < 5; i++) flowers.push({ x: v.x + (i - 2) * S * 0.12 + a.rand(-4, 4) * u, y: gy + a.rand(-0.03, 0.03) * S, col: a.pick(['#ffd6e8', '#ffffff', '#ffe27a', '#c9b8ff']), k: 0 });
    let fA = 1;
    const offF = a.layer(ctx => {
      ctx.globalAlpha = fA;
      for (const f of flowers) {
        if (f.k <= 0) continue;
        ctx.save(); ctx.translate(f.x, f.y); ctx.scale(S * f.k * 1.7, S * f.k * 1.7);
        stroke(ctx, '#3d7a2c', 0.012, q => sh.line(q, [0, 0, 0, -0.08]));
        paint(ctx, f.col, q => { for (let p = 0; p < 5; p++) sh.circle(q, Math.cos(p * 1.257) * 0.022, -0.09 + Math.sin(p * 1.257) * 0.022, 0.017); }, { lw: 0.007, bevel: false });
        paint(ctx, '#ffcc33', q => sh.circle(q, 0, -0.09, 0.012), { lw: 0.006, bevel: false });
        ctx.restore();
      }
    });
    a.sound('spark');
    K.pose(a, s, { armF: { r: 0 }, handF: { r: 0 }, armB: { r: 0 }, body: { r: 0 }, head: { r: 0 } }, 400, 'inOutQuad');
    a.tween(400, e => { hole = 1 - e; }).then(offHole);
    for (const f of flowers) { a.tween(260, e => { f.k = e; }, 'outBack'); await a.wait(70); }
    a.burst(v.x, gy - S * 0.08, { count: 10, colors: ['#ffffff', '#ffd6e8', LEAF_L], shape: 'glow', blend: 'lighter', speed: 60, size: 3, life: 700, gravity: -30 });
    s.z = 0;
    const fade = a.wait(500).then(() => a.tween(500, e => { fA = 1 - e; })).then(offF);
    await K.finish(a, { hop: 3 });
    await fade;
  }

  // ДРЕВЕНЬ: тяжёлые шаги, ветвь поднимается и прихлопывает жертву.
  async function treantCapture(a) {
    const s = a.attacker, v = a.victim, u = a.unit, S = a.size;
    let ang = TR_REST, len = TR_LEN;
    // кукла: ветвь на плече armF (растёт — потому рисуется отдельно), плечо поворачивается
    const pp = s.puppet && s.puppet.has('armF') ? s.puppet : null;
    let off;
    if (pp) {
      pp.hide('weapon');
      off = K.attach(a, s, c => { c.save(); c.translate(TR_SH[0], TR_SH[1]); c.rotate(TR_REST); branchArm(c, len); c.restore(); }, { bone: 'armF' });
    } else {
      s.image = K.bare(a, s);
      off = K.attach(a, s, c => { c.save(); c.translate(TR_SH[0], TR_SH[1]); c.rotate(ang); branchArm(c, len); c.restore(); });
    }
    const setA = x => { ang = x; if (pp) pp.set('armF', { r: x - TR_REST }); };
    const st = K.stand(a, 0.55), dir = st.dir;
    await K.faceDir(a, s, dir);
    // тяжёлая поступь
    const x0 = s.x, y0 = s.y, d = Math.hypot(st.x - x0, st.y - y0);
    const steps = Math.min(5, Math.max(1, Math.round(d / (S * 0.6))));
    for (let i = 0; i < steps; i++) {
      const xa = a.lerp(x0, st.x, i / steps), ya = a.lerp(y0, st.y, i / steps);
      const xb = a.lerp(x0, st.x, (i + 1) / steps), yb = a.lerp(y0, st.y, (i + 1) / steps);
      await a.tween(240, (e, t) => { s.x = a.lerp(xa, xb, e); s.y = a.lerp(ya, yb, e); s.z = Math.sin(PI * t) * 7 * u; s.rot = Math.sin(PI * t) * 0.06 * (i % 2 ? 1 : -1); }, 'inOutSine');
      s.z = 0; s.rot = 0;
      if (pp) pp.hit(PI / 2, 0.8);
      a.sound('thud'); a.shake(3, 150);
      K.dust(a, s.x, s.y + S * 0.33, { count: 5, speed: 50 });
      K.leaves(a, s.x, s.y - S * 0.3, { count: 3, speed: 60, gravity: 90 });
    }
    // замах
    a.sound('growl');
    a.tremble(v, 700, 1.2);
    s.pivotY = 0.4;
    K.pose(a, s, { body: { r: 0.1 }, head: { r: 0.25 }, armB: { r: -0.5 } }, 480, 'inOutQuad');
    await a.tween(480, e => { setA(a.lerp(TR_REST, 0.35, e)); len = a.lerp(TR_LEN, 0.4, e); s.rot = -dir * 0.04 * e; }, 'inOutQuad');
    await a.wait(90);
    // удар
    a.sound('whoosh');
    K.pose(a, s, { body: { r: -0.16 }, head: { r: -0.2 }, armB: { r: 0.3 } }, 150, 'inQuad');
    await a.tween(150, e => { setA(a.lerp(0.35, -1.92, e)); s.rot = dir * 0.06 * e; }, 'inQuad');
    a.sound('crunch'); a.sound('thud');
    a.impact(v.x, v.y - S * 0.1, { power: 2, dir: PI / 2, shake: 10 });
    a.decal('crack', a.victimAt.x, a.victimAt.y, { r: 0.5 });
    a.decal('leaves', a.victimAt.x, a.victimAt.y, { n: 8 });
    a.flash('#ffffff', 80, 0.2);
    K.dust(a, v.x, v.y + S * 0.3, { count: 16, speed: 120, size: 10 });
    K.leaves(a, v.x - dir * S * 0.05, v.y - S * 0.1, { count: 22, speed: 220 });
    a.ring(v.x, v.y + S * 0.33, { flat: true, to: 60, color: 'rgba(120,90,50,0.8)', width: 5, ms: 450, layer: 'under' });
    v.pivotY = 0.4;
    const vs = Math.sign(v.sx) || 1;
    await a.tween(110, e => { v.sy = a.lerp(1, 0.28, e); v.sx = vs * a.lerp(1, 1.35, e); });
    await a.wait(260);
    const gone = a.tween(420, e => { v.alpha = 1 - e; v.sy = 0.28 * (1 - e * 0.5); });
    a.burst(v.x, v.y + S * 0.3, { count: 10, colors: [a.sideColor(v.color), '#8a6f4e'], shape: 'square', speed: 90, size: 2.5, life: 700, gravity: 500, floor: v.y + S * 0.36 });
    K.pose(a, s, { body: { r: 0 }, head: { r: 0 }, armB: { r: 0 } }, 420, 'inOutQuad');
    await a.tween(420, e => { setA(a.lerp(-1.92, TR_REST, e)); len = a.lerp(0.4, TR_LEN, e); s.rot = dir * 0.06 * (1 - e); }, 'inOutQuad');
    await gone;
    s.pivotY = 0;
    off(); s.image = null;
    if (pp) pp.show('weapon');
    const trail = a.layer(() => { if (Math.random() < 0.3) K.dust(a, s.x, s.y + S * 0.33, { count: 1, speed: 25, size: 6 }); });
    await K.finish(a, { hop: 6, waddle: 0.08, speed: 0.75 });
    trail();
  }

  // ЖРИЦА ЛУНЫ: наступает ночь, встаёт полумесяц, звёзды падают на жертву — она рассыпается звёздной пылью.
  async function priestessCapture(a) {
    const s = a.attacker, v = a.victim, u = a.unit, S = a.size;
    await K.face(a, s, v.x);
    let gl = 0, night = 0, moon = 0, beam = 0;
    const offG = K.attach(a, s, c => glow(c, PR_TOP[0], PR_TOP[1], 0.18 + 0.03 * Math.sin(a.scene.time / 70), MOON, gl), { bone: 'handF' });
    const mx = Math.min(S * 7.4, Math.max(S * 0.6, v.x + (v.x < S * 4 ? 1 : -1) * S * 0.9)), my = Math.max(S * 0.55, v.y - S * 2.2);
    const offN = a.layer(ctx => {
      if (night <= 0) return;
      ctx.fillStyle = `rgba(8,14,40,${0.6 * night})`;
      ctx.fillRect(-S, -S, S * 10, S * 10);
      if (beam > 0) {
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createLinearGradient(mx, my, v.x, v.y);
        g.addColorStop(0, `rgba(190,215,255,${0.35 * beam})`); g.addColorStop(1, `rgba(190,215,255,${0.12 * beam})`);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(mx - S * 0.12, my); ctx.lineTo(mx + S * 0.12, my); ctx.lineTo(v.x + S * 0.38, v.y + S * 0.35); ctx.lineTo(v.x - S * 0.38, v.y + S * 0.35); ctx.closePath(); ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
      }
      if (moon > 0) {
        glow(ctx, mx, my, S * 0.75 * moon, MOON, 0.6 * moon);
        ctx.save(); ctx.translate(mx, my); ctx.rotate(-0.4); ctx.scale(S * moon, S * moon);
        paint(ctx, '#f6f9ff', q => crescent(q, 0, 0, 0.26), { lw: 0.02 });
        ctx.restore();
      }
    });
    a.sound('magic');
    // посох и ладонь — к небу, лицо к луне
    K.pose(a, s, { armF: { r: 1.2 }, handF: { r: -1.1 }, armB: { r: -1.5 }, head: { r: 0.25 }, body: { r: 0.06 } }, 500, 'inOutQuad');
    await a.tween(500, e => { gl = e; night = e; s.z = 5 * u * e; });
    a.sound('bell');
    await a.tween(450, e => { moon = e; }, 'outBack');
    a.tremble(v, 1500, 0.8);
    v.tint = '#bcd8ff';
    for (let i = 0; i < 6; i++) {
      const sx0 = mx + a.rand(-0.4, 0.4) * S, sy0 = my + a.rand(-0.2, 0.2) * S;
      const tx = v.x + a.rand(-0.15, 0.15) * S, ty = v.y - a.rand(0.0, 0.25) * S;
      let px = sx0, py = sy0;
      const offStar = a.layer(ctx => {
        ctx.globalCompositeOperation = 'lighter';
        glow(ctx, px, py, 9 * u, MOON, 1);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        for (let k = 0; k < 8; k++) { const r = k % 2 ? 1.8 * u : 5 * u, an = k * PI / 4 + a.scene.time / 90; ctx.lineTo(px + Math.cos(an) * r, py + Math.sin(an) * r); }
        ctx.closePath(); ctx.fill();
      });
      a.sound('spark');
      // каждая звезда — взмах посоха
      K.pose(a, s, { armF: { r: 1.5 - (i % 2) * 0.5 }, handF: { r: -1.2 + (i % 2) * 0.3 } }, 120, 'outQuad');
      a.tween(260, e => {
        px = a.lerp(sx0, tx, e); py = a.lerp(sy0, ty, e);
        a.emit({ x: px, y: py, size: 2 * u, grow: -0.6, color: a.pick(['#ffffff', MOON, '#e8f0ff']), shape: 'glow', blend: 'lighter', life: 380 });
      }, 'inQuad').then(() => {
        offStar();
        a.burst(tx, ty, { count: 8, colors: ['#ffffff', MOON], shape: 'star', blend: 'lighter', speed: 130, size: 3, life: 500, spin: 8 });
        v.tintAmount = Math.min(0.8, v.tintAmount + 0.14);
        beam = Math.min(1, beam + 0.2);
      });
      await a.wait(140);
    }
    await a.wait(260);
    a.sound('magic');
    a.flash('#dfe9ff', 160, 0.3);
    a.impact(v.x, v.y - S * 0.1, { power: 1.1, dir: PI / 2, color: MOON });
    a.decal('stars', a.victimAt.x, a.victimAt.y, { color: MOON });
    const dis = a.dissolve(v, { colors: ['#ffffff', '#dfe9ff', MOON, '#9fb8ff'], shape: 'star', blend: 'lighter', sweep: 'up', sweepMs: 520, speed: 55, spread: 1.2, gravity: -40, life: 1100, step: 4 });
    K.pose(a, s, { armF: { r: 0 }, handF: { r: 0 }, armB: { r: 0 }, head: { r: 0 }, body: { r: 0 } }, 600, 'inOutQuad');
    await a.wait(300);
    a.tween(600, e => { night = 1 - e; moon = 1 - e; beam = 1 - e; gl = 1 - e; s.z = 5 * u * (1 - e); }).then(() => { offN(); offG(); });
    await K.finish(a, { hop: 2 });
    await dis;
  }

  // ЛЕСНОЙ КОРОЛЬ: бросает глефу — та рассекает жертву и по дуге возвращается в руку.
  async function kingCapture(a) {
    const s = a.attacker, v = a.victim, u = a.unit, S = a.size;
    let held = true, hx = KG[0], hy = KG[1], spinL = 0.3;
    // кукла: глефа — слой 'weapon' на кисти; рука замахивается, бросает и ловит
    const pp = s.puppet && s.puppet.has('handF') ? s.puppet : null;
    let off = () => {};
    if (!pp) {
      s.image = K.bare(a, s);
      off = K.attach(a, s, c => {
        P.hand(c, SKIN, KG[0], KG[1], 0.03);
        if (held) { c.save(); c.translate(hx, hy); c.rotate(spinL); W.glaive(c, 0.135, GLAIVE); c.restore(); }
      });
    }
    const handPt = () => pp ? K.world(a, s, KG[0], KG[1], 'handF') : K.world(a, s, -0.25, -0.05);
    await K.face(a, s, v.x);
    a.sound('whoosh');
    K.pose(a, s, { armF: { r: -1.3 }, handF: { r: -1.6 }, body: { r: 0.12 }, head: { r: -0.05 }, armB: { r: 0.6 } }, 380, 'outQuad');
    await a.tween(380, (e, t) => { hx = a.lerp(KG[0], 0.05, e); hy = a.lerp(KG[1], -0.12, e); spinL = 0.3 - e * 2; }, 'outQuad');
    await a.wait(80);
    // бросок: рука выстреливает вперёд
    await K.pose(a, s, { armF: { r: 1.7 }, handF: { r: 0.2 }, body: { r: -0.14 }, head: { r: 0.02 }, armB: { r: -0.5 } }, 90, 'inQuad');
    const p0 = handPt();
    if (pp) pp.hide('weapon');
    held = false;
    a.sound('slash');
    const pv = { x: v.x, y: v.y - S * 0.1 };
    const dx = pv.x - p0.x, dy = pv.y - p0.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
    let pe = { x: pv.x + ux * S * 0.55, y: pv.y + uy * S * 0.55 };
    pe.x = Math.max(S * 0.3, Math.min(S * 7.7, pe.x)); pe.y = Math.max(S * 0.3, Math.min(S * 7.7, pe.y));
    let gx = p0.x, gy = p0.y, spin = 0, blur = 0;
    const offGl = a.layer(ctx => {
      ctx.save(); ctx.translate(gx, gy);
      if (blur > 0) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = `rgba(230,240,255,${0.35 * blur})`; ctx.lineWidth = 3 * u;
        ctx.beginPath(); ctx.arc(0, 0, S * 0.13, 0, PI * 2); ctx.stroke();
        ctx.globalCompositeOperation = 'source-over';
      }
      ctx.rotate(spin); ctx.scale(S, S); W.glaive(ctx, 0.135, GLAIVE);
      ctx.restore();
    });
    // туда: прямо сквозь жертву
    let cut = null;
    const T1 = Math.max(260, (L + S * 0.55) / S * 120);
    a.tremble(v, T1, 1);
    await a.tween(T1, e => {
      gx = a.lerp(p0.x, pe.x, e); gy = a.lerp(p0.y, pe.y, e);
      spin += 0.55; blur = 1;
      if (!cut && Math.hypot(gx - p0.x, gy - p0.y) >= L) {
        a.sound('slash'); a.sound('clang');
        a.impact(pv.x, pv.y, { power: 1.4, dir: Math.atan2(uy, ux), shake: 5, slow: 240 });
        a.decal('slash', a.victimAt.x, a.victimAt.y, { n: 1, r: 0.5, angle: Math.atan2(uy, ux) });
        a.sparks(pv.x, pv.y, { count: 16, angle: Math.atan2(uy, ux), spread: 1.4, colors: ['#ffffff', '#dff7e6', GOLD] });
        cut = a.slice(v, Math.atan2(uy, ux) + 0.15, { separation: 120, slide: 60 });
      }
    }, 'linear');
    if (!cut) cut = a.slice(v, Math.atan2(uy, ux), { separation: 120 });
    // обратно по дуге — в руку
    const ctl = { x: (pe.x + p0.x) / 2 + nx * S * 1.1, y: (pe.y + p0.y) / 2 + ny * S * 1.1 };
    a.sound('whoosh');
    K.pose(a, s, { armF: { r: 1.2 }, handF: { r: -0.4 }, body: { r: 0 }, armB: { r: 0 } }, 300, 'inOutQuad');
    await a.tween(Math.max(320, L / S * 170), e => {
      const q = handPt();
      const t = e, it = 1 - t;
      gx = it * it * pe.x + 2 * it * t * ctl.x + t * t * q.x;
      gy = it * it * pe.y + 2 * it * t * ctl.y + t * t * q.y;
      spin += 0.5;
      if (Math.random() < 0.5) a.emit({ x: gx, y: gy, size: 2 * u, color: a.pick([LEAF_L, '#ffffff']), shape: 'glow', blend: 'lighter', life: 300 });
    }, 'inOutSine');
    offGl();
    held = true; hx = KG[0]; hy = KG[1];
    if (pp) { pp.show('weapon'); pp.hit(0, 0.7); }
    a.sound('clang');
    const cp = handPt();
    a.burst(cp.x, cp.y, { count: 8, colors: ['#ffffff', GOLD], shape: 'star', blend: 'lighter', speed: 90, size: 2.5, life: 400 });
    K.pose(a, s, { armF: { r: 0 }, handF: { r: 0 }, head: { r: 0 } }, 320, 'outBack');
    await a.tween(200, (e, t) => { s.ox = -K.dirSign(a, s, v.x) * 4 * u * Math.sin(PI * t); spinL = 0.3 - 2 * (1 - e); });
    off(); s.image = null;
    await K.finish(a, { hop: 3 });
    await cut;
  }

  K.faction({
    id: 'elves',
    name: 'Эльфы',
    trim: '#3fae6a',
    units: {
      p: {
        name: 'Лучница', scale: 0.9, draw: archer,
        rig: { bones: { legF: [-0.043, 0.17], legB: [0.043, 0.17], body: [0, 0.15], head: [0, -0.085], armF: [-0.11, -0.045], handF: [ARCH_H[0], ARCH_H[1]], armB: [0.11, -0.045], handB: [0.155, 0.08] } }
      },
      n: {
        name: 'Всадник на олене', draw: stagRider,
        rig: { bones: { mount: [0.13, 0.18], m1: [-0.093, 0.2], m2: [-0.028, 0.2], m3: [0.207, 0.2], m4: [0.267, 0.2], mhead: [0.07, 0.17], body: [0.14, 0.08], head: [0.145, -0.21], armF: [0.21, -0.15], handF: [0.27, 0.05] } }
      },
      b: {
        name: 'Друид', draw: druid,
        rig: { bones: { body: [0, 0.34], head: [0, -0.085], armF: [-0.11, -0.04], handF: [-0.2, 0.045], armB: [0.11, -0.04] } }
      },
      r: {
        name: 'Древень', draw: treant,
        rig: { gait: 'heavy', stride: 0.5, jiggle: { head: 0.7 }, bones: { body: [0, 0.25], armF: [TR_SH[0], TR_SH[1]], armB: [0.12, -0.06], head: [0, -0.16] } }
      },
      q: {
        name: 'Жрица луны', draw: priestess,
        rig: { bones: { body: [0, 0.34], head: [0, -0.085], armF: [-0.11, -0.04], handF: [-0.2, 0.045], armB: [0.11, -0.04], handB: [0.185, -0.1] } }
      },
      k: {
        name: 'Лесной король', draw: forestKing,
        rig: { grip: 0.3, bones: { legF: [-0.052, 0.17], legB: [0.052, 0.17], body: [0, 0.15], head: [0, -0.085], armF: [-0.15, -0.05], handF: [KG[0], KG[1]], armB: [0.15, -0.05] } }
      }
    },
    captures: { p: archerCapture, n: stagCapture, b: druidCapture, r: treantCapture, q: priestessCapture, k: kingCapture }
  });
})(typeof window !== 'undefined' ? window : globalThis);
