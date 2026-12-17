/* ==========================================================================
 *  Фракция «Люди» — рыцарское королевство (сталь, синий, золото).
 *    Пешка  — пехотинец: удар щитом и мечом
 *    Конь   — рыцарь: таран копьём на скаку
 *    Слон   — жрец: столп небесного света
 *    Ладья  — сторожевая башня: залп стрел
 *    Ферзь  — чародейка: превращает жертву в лягушку
 *    Король — король: прыжок и удар боевым молотом
 * ========================================================================== */
(function (root) {
  'use strict';
  const LC = root.LC, K = LC.Fantasy;
  const { sh, paint, stroke, glow, part: P, W, PI, OUT, at } = K;

  const STEEL = '#c3cbd5', GAUNT = '#9aa3ae', BLUE = '#2f62c0', GOLD = '#e2b240', SKIN = '#f1c6a0';
  const LEATHER = '#7a5230', BOOT = '#5e4330', WHITE = '#f3efe4', BEARD = '#8a5a2b', HORSE = '#ebe6dc';
  const LANCE = { pennant: BLUE, stripe: 'rgba(47,98,192,0.85)' };
  K.mat([STEEL, GAUNT, GOLD], 'metal'); K.mat([BLUE, WHITE], 'cloth'); K.mat([LEATHER, BOOT], 'leather');
  K.mat(SKIN, 'skin'); K.mat(BEARD, 'hair');
  const MANE = '#c9b99c';
  K.mat(['#2a4fa8', '#2b4c9a', '#4f7fdc'], 'cloth'); K.mat('#f6f2ea', 'fur'); K.mat(['#eeeae2', '#f2cf63', MANE], 'hair');
  K.mat('#6e3b22', 'leather'); K.mat(['#d3cab8', '#bdb3a0'], 'stone'); K.mat('#6b4a2b', 'wood'); K.mat('#c9ced6', 'metal');

  /* ------------------------------ Рисунки ------------------------------ */
  /** Черты лица: брови, глаза с бликом, румянец; o.brow — наклон бровей (>0 — хмурые). */
  function face(c, x, y, r, o) {
    o = o || {};
    const k = K.vis(c, 50, 90);
    for (const sg of [-1, 1]) K.glow(c, x + sg * r * 0.55, y + r * 0.42, r * 0.3, '#e8806a', 0.3);
    const ey = y + r * 0.2, gap = r * 0.37, er = r * 0.135;
    P.eyes(c, x, ey, gap, er, o.eye);
    if (k) {
      c.fillStyle = `rgba(255,255,255,${0.9 * k})`;
      c.beginPath(); sh.circle(c, x - gap - er * 0.3, ey - er * 0.35, er * 0.36); sh.circle(c, x + gap - er * 0.3, ey - er * 0.35, er * 0.36); c.fill();
    }
    if (o.lash) stroke(c, OUT, r * 0.05, q => { for (const sg of [-1, 1]) sh.line(q, [x + sg * (gap + er * 0.8), ey - er * 0.5, x + sg * (gap + er * 1.7), ey - er * 1.3]); });
    const by = ey - r * 0.2, bw = r * 0.2, tilt = (o.brow === undefined ? 0.4 : o.brow) * r * 0.1;
    stroke(c, o.browCol || '#5a3a20', r * 0.1, q => {
      sh.line(q, [x - gap - bw, by - tilt, x - gap + bw, by + tilt]);
      sh.line(q, [x + gap + bw, by - tilt, x + gap - bw, by + tilt]);
    });
  }

  /** Усы: два завитка от центра (x, y), k — размер. */
  function mustache(q, x, y, k) {
    q.moveTo(x, y - 0.007 * k);
    q.bezierCurveTo(x - 0.025 * k, y - 0.018 * k, x - 0.06 * k, y - 0.006 * k, x - 0.062 * k, y + 0.022 * k);
    q.quadraticCurveTo(x - 0.045 * k, y + 0.01 * k, x, y + 0.012 * k);
    q.quadraticCurveTo(x + 0.045 * k, y + 0.01 * k, x + 0.062 * k, y + 0.022 * k);
    q.bezierCurveTo(x + 0.06 * k, y - 0.006 * k, x + 0.025 * k, y - 0.018 * k, x, y - 0.007 * k);
    q.closePath();
  }

  function footman(c, o) {
    P.legs(c, STEEL, BOOT);
    at('body');
    // юбка сюрко с золотой каймой
    paint(c, BLUE, q => sh.skirt(q, 0.115, 0.15, 0.1, 0.27));
    paint(c, GOLD, q => { q.moveTo(-0.147, 0.252); q.quadraticCurveTo(0, 0.282, 0.147, 0.252); q.lineTo(0.15, 0.27); q.quadraticCurveTo(0, 0.3, -0.15, 0.27); q.closePath(); }, { lw: 0.008, tex: false });
    // кольчуга и сюрко
    paint(c, STEEL, q => sh.torso(q, 0.15, 0.115, -0.075, 0.13), { mat: 'mail' });
    paint(c, BLUE, q => sh.poly(q, [-0.07, -0.06, 0.07, -0.06, 0.062, 0.25, -0.062, 0.25]));
    stroke(c, 'rgba(20,14,8,0.55)', 0.011, q => sh.poly(q, [-0.056, -0.048, 0.056, -0.048, 0.05, 0.237, -0.05, 0.237]));
    stroke(c, GOLD, 0.006, q => sh.poly(q, [-0.056, -0.048, 0.056, -0.048, 0.05, 0.237, -0.05, 0.237]));
    paint(c, GOLD, q => { sh.rect(q, -0.013, -0.03, 0.013, 0.09); sh.rect(q, -0.042, 0.005, 0.042, 0.03); }, { lw: 0.011, tex: false });
    // пояс с бляхами и кошель
    P.belt(c, LEATHER, 0.12, 0.118, GOLD);
    for (const x of [-0.092, -0.052, 0.052, 0.092]) K.rivet(c, x, 0.12, 0.0075, GOLD);
    paint(c, LEATHER, q => sh.rrect(q, -0.118, 0.13, -0.07, 0.192, 0.012), { lw: 0.012 });
    paint(c, LEATHER, q => { q.moveTo(-0.121, 0.128); q.lineTo(-0.067, 0.128); q.lineTo(-0.071, 0.157); q.quadraticCurveTo(-0.094, 0.168, -0.117, 0.157); q.closePath(); }, { lw: 0.01, mat: 'leather' });
    K.rivet(c, -0.094, 0.154, 0.0065, GOLD);
    at('handF', 'weapon');
    if (!o.bare) { c.save(); c.translate(-0.2, 0.07); c.rotate(-0.12); W.sword(c, 0.36); c.restore(); }
    at('armF');
    P.arm(c, STEEL, -0.15, -0.03, -0.2, 0.065, 0.055);
    K.limb(c, GAUNT, 0.064, [-0.178, 0.024, -0.194, 0.054]);
    P.hand(c, SKIN, -0.2, 0.07);
    at('body');
    P.pauldron(c, STEEL, -0.15, -0.05, 0.065);
    P.pauldron(c, STEEL, 0.15, -0.05, 0.065);
    at('head');
    P.head(c, SKIN, 0, -0.155, 0.083);
    face(c, 0, -0.155, 0.083, { brow: 0.6 });
    // нос под наносником, усы, рот
    stroke(c, 'rgba(150,70,50,0.55)', 0.006, q => { q.moveTo(-0.012, -0.106); q.quadraticCurveTo(0, -0.099, 0.012, -0.106); });
    paint(c, BEARD, q => {
      q.moveTo(0, -0.1); q.quadraticCurveTo(-0.026, -0.105, -0.046, -0.087); q.quadraticCurveTo(-0.022, -0.089, 0, -0.091);
      q.quadraticCurveTo(0.022, -0.089, 0.046, -0.087); q.quadraticCurveTo(0.026, -0.105, 0, -0.1); q.closePath();
    }, { lw: 0.007 });
    stroke(c, 'rgba(90,30,20,0.8)', 0.005, q => sh.line(q, [-0.011, -0.08, 0.011, -0.08]));
    // плюмаж за шлемом
    paint(c, BLUE, q => {
      q.moveTo(-0.012, -0.262); q.bezierCurveTo(-0.03, -0.345, 0.08, -0.365, 0.145, -0.31);
      q.bezierCurveTo(0.115, -0.313, 0.103, -0.3, 0.128, -0.276); q.bezierCurveTo(0.09, -0.292, 0.06, -0.276, 0.035, -0.256); q.closePath();
    }, { lw: 0.013, mat: 'hair' });
    // шлем: купол с нащёчниками, гребень, обод с заклёпками, наносник
    paint(c, STEEL, q => {
      q.moveTo(-0.1, -0.1); q.lineTo(-0.1, -0.17); q.arc(0, -0.17, 0.1, PI, 0); q.lineTo(0.1, -0.1);
      q.lineTo(0.066, -0.1); q.lineTo(0.066, -0.163); q.lineTo(-0.066, -0.163); q.lineTo(-0.066, -0.1); q.closePath();
    });
    stroke(c, 'rgba(10,14,22,0.5)', 0.012, q => sh.line(q, [0.004, -0.266, 0.004, -0.19]));
    stroke(c, 'rgba(255,255,255,0.8)', 0.006, q => sh.line(q, [-0.004, -0.264, -0.004, -0.19]));
    paint(c, STEEL, q => sh.rrect(q, -0.106, -0.188, 0.106, -0.163, 0.008), { lw: 0.011, tex: false });
    for (const x of [-0.085, -0.045, 0.045, 0.085]) K.rivet(c, x, -0.1755, 0.0065);
    for (const x of [-0.083, 0.083]) K.rivet(c, x, -0.128, 0.0065);
    paint(c, STEEL, q => sh.rect(q, -0.012, -0.172, 0.012, -0.11), { lw: 0.011, tex: false });
    at('armB', 'shield');
    // щит: стальная окантовка с заклёпками, крашеное поле, крест с умбоном
    paint(c, STEEL, q => sh.kite(q, 0.17, 0.0, 0.12, 0.28));
    paint(c, BLUE, q => sh.kite(q, 0.17, 0.016, 0.104, 0.248), { lw: 0.009, mat: 'plain' });
    const sk = K.vis(c, 90, 160);
    if (sk) stroke(c, `rgba(225,235,255,${0.45 * sk})`, 0.004, q => { sh.line(q, [0.11, 0.05, 0.135, 0.035]); sh.line(q, [0.205, 0.16, 0.228, 0.13]); sh.line(q, [0.12, 0.13, 0.13, 0.152]); });
    for (const [x, y] of [[0.072, 0.0135], [0.268, 0.0135], [0.058, 0.06], [0.282, 0.06], [0.097, 0.196], [0.243, 0.196]]) K.rivet(c, x, y, 0.0068);
    paint(c, GOLD, q => { sh.rect(q, 0.157, 0.03, 0.183, 0.2); sh.rect(q, 0.105, 0.072, 0.235, 0.098); }, { lw: 0.011, tex: false });
    paint(c, GOLD, q => sh.circle(q, 0.17, 0.085, 0.024), { lw: 0.011 });
    K.rivet(c, 0.17, 0.085, 0.009, GOLD);
  }

  function knight(c, o) {
    // всадник — за конём
    at('body');
    paint(c, BLUE, q => { q.moveTo(0.07, -0.13); q.quadraticCurveTo(0.03, 0.04, 0.05, 0.12); q.lineTo(0.31, 0.12); q.quadraticCurveTo(0.31, 0.0, 0.24, -0.13); q.closePath(); });
    paint(c, STEEL, q => sh.torso(q, 0.095, 0.075, -0.2, 0.08, 0.14));
    const tab = q => sh.poly(q, [0.105, -0.19, 0.175, -0.19, 0.17, 0.08, 0.11, 0.08]);
    paint(c, BLUE, tab);
    K.hem(c, tab, GOLD, 0.008);
    paint(c, GOLD, q => { sh.rect(q, 0.134, -0.17, 0.146, -0.06); sh.rect(q, 0.115, -0.14, 0.165, -0.128); }, { lw: 0.009, tex: false });
    P.pauldron(c, STEEL, 0.065, -0.205, 0.05);
    at('head');
    paint(c, BLUE, q => { q.moveTo(0.14, -0.35); q.quadraticCurveTo(0.2, -0.44, 0.31, -0.42); q.quadraticCurveTo(0.27, -0.39, 0.26, -0.35); q.quadraticCurveTo(0.22, -0.36, 0.2, -0.335); q.closePath(); }, { lw: 0.015, mat: 'hair' });
    // топфхельм: гребень, смотровая щель, крестовая накладка, дыхательные отверстия
    paint(c, STEEL, q => sh.rrect(q, 0.075, -0.365, 0.205, -0.2, 0.05));
    stroke(c, 'rgba(10,14,22,0.45)', 0.01, q => sh.line(q, [0.145, -0.36, 0.145, -0.21]));
    stroke(c, 'rgba(255,255,255,0.75)', 0.005, q => sh.line(q, [0.136, -0.358, 0.136, -0.215]));
    paint(c, GOLD, q => { sh.rect(q, 0.078, -0.312, 0.202, -0.298); sh.rect(q, 0.133, -0.282, 0.147, -0.205); }, { lw: 0.009, tex: false });
    c.fillStyle = OUT; c.beginPath(); sh.rrect(c, 0.086, -0.297, 0.194, -0.283, 0.005); c.fill();
    stroke(c, 'rgba(255,255,255,0.55)', 0.004, q => sh.line(q, [0.09, -0.28, 0.19, -0.28]));
    const hk = K.vis(c, 60, 110);
    if (hk) { c.fillStyle = `rgba(16,20,28,${0.85 * hk})`; c.beginPath(); for (const [x, y] of [[0.1, -0.262], [0.115, -0.262], [0.1, -0.245], [0.115, -0.245], [0.1, -0.228], [0.115, -0.228]]) sh.circle(c, x, y, 0.004); c.fill(); }
    for (const x of [0.093, 0.187]) K.rivet(c, x, -0.305, 0.005, GOLD);
    // конь
    at('mount');
    paint(c, HORSE, q => sh.ell(q, 0.12, 0.2, 0.2, 0.12));
    [['m1', -0.13], ['m2', -0.045], ['m3', 0.21]].forEach(([b, x]) => {
      at(b);
      paint(c, HORSE, q => sh.rrect(q, x, 0.22, x + 0.055, 0.34, 0.02));
      paint(c, '#4a3a2e', q => sh.rect(q, x - 0.005, 0.315, x + 0.06, 0.348), { lw: 0.012 });
      // щётки над копытом
      paint(c, MANE, q => {
        q.moveTo(x - 0.004, 0.296);
        for (let i = 0; i <= 6; i++) q.lineTo(x - 0.002 + i * 0.0105, i % 2 ? 0.316 : 0.327);
        q.lineTo(x + 0.059, 0.296); q.quadraticCurveTo(x + 0.0275, 0.282, x - 0.004, 0.296); q.closePath();
      }, { lw: 0.008 });
    });
    at('mhead');
    const neck = q => {
      q.moveTo(0.12, 0.3);
      q.bezierCurveTo(0.16, 0.06, 0.09, -0.17, -0.04, -0.25);
      q.lineTo(-0.02, -0.35); q.lineTo(-0.09, -0.265);
      q.bezierCurveTo(-0.17, -0.24, -0.26, -0.12, -0.31, -0.03);
      q.quadraticCurveTo(-0.335, 0.035, -0.27, 0.05);
      q.bezierCurveTo(-0.21, 0.065, -0.15, 0.025, -0.09, 0.035);
      q.bezierCurveTo(-0.15, 0.13, -0.18, 0.22, -0.17, 0.3);
      q.closePath();
    };
    paint(c, HORSE, neck);
    // скула, мышцы шеи, ухо
    const mk = K.vis(c, 50, 95);
    if (mk) stroke(c, `rgba(90,70,50,${0.35 * mk})`, 0.007, q => {
      q.moveTo(-0.13, -0.11); q.quadraticCurveTo(-0.05, -0.06, -0.085, 0.02);
      q.moveTo(-0.02, -0.11); q.quadraticCurveTo(0.03, -0.02, 0.03, 0.1);
      q.moveTo(-0.035, -0.3); q.lineTo(-0.045, -0.26);
    });
    // грива: пряди вдоль холки
    paint(c, MANE, q => {
      q.moveTo(-0.05, -0.262);
      q.bezierCurveTo(0.03, -0.235, 0.1, -0.13, 0.128, -0.03);
      q.quadraticCurveTo(0.145, 0.03, 0.148, 0.085);
      for (const [x, y] of [[0.118, 0.06], [0.124, 0.03], [0.1, 0.0], [0.106, -0.028], [0.08, -0.06], [0.085, -0.09], [0.055, -0.115], [0.057, -0.146], [0.025, -0.165], [0.022, -0.192], [-0.01, -0.2], [-0.014, -0.226], [-0.04, -0.232]]) q.lineTo(x, y);
      q.closePath();
    }, { lw: 0.012 });
    // шанфрон: ребро, кант, заклёпки
    const chan = q => sh.poly(q, [-0.1, -0.24, -0.17, -0.21, -0.285, -0.06, -0.26, -0.03, -0.2, -0.08, -0.125, -0.17]);
    paint(c, STEEL, chan, { lw: 0.015 });
    K.hem(c, chan, GOLD, 0.007, { lw: 0.015 });
    stroke(c, 'rgba(10,14,22,0.4)', 0.008, q => sh.line(q, [-0.118, -0.212, -0.258, -0.06]));
    stroke(c, 'rgba(255,255,255,0.7)', 0.004, q => sh.line(q, [-0.126, -0.218, -0.266, -0.066]));
    for (const [x, y] of [[-0.145, -0.19], [-0.19, -0.135], [-0.232, -0.088]]) K.rivet(c, x, y, 0.0065, GOLD);
    K.limb(c, LEATHER, 0.009, [-0.045, -0.235, -0.115, 0.035]);
    // глаз с веком и бликом, ноздря, рот
    c.fillStyle = OUT; c.beginPath(); sh.ell(c, -0.095, -0.165, 0.018, 0.013, -0.4); c.fill();
    c.fillStyle = '#5a3a24'; c.beginPath(); sh.ell(c, -0.097, -0.164, 0.011, 0.008, -0.4); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); sh.circle(c, -0.101, -0.169, 0.0045); c.fill();
    stroke(c, 'rgba(60,45,35,0.7)', 0.006, q => { q.moveTo(-0.116, -0.168); q.quadraticCurveTo(-0.098, -0.188, -0.075, -0.172); });
    paint(c, '#3a2a24', q => { q.moveTo(-0.303, -0.004); q.quadraticCurveTo(-0.284, -0.01, -0.28, 0.01); q.quadraticCurveTo(-0.29, 0.02, -0.303, 0.012); q.closePath(); }, { lw: 0.005 });
    stroke(c, 'rgba(60,45,35,0.7)', 0.006, q => { q.moveTo(-0.318, 0.03); q.quadraticCurveTo(-0.29, 0.038, -0.258, 0.034); });
    // уздечка и поводья с кольцом удил
    K.limb(c, LEATHER, 0.011, [-0.255, 0.02, -0.1, -0.03, 0.06, -0.05]);
    for (const [x, y] of [[-0.058, -0.185], [-0.088, -0.07]]) K.rivet(c, x, y, 0.006, GOLD);
    stroke(c, OUT, 0.014, q => sh.circle(q, -0.255, 0.02, 0.014));
    stroke(c, GOLD, 0.007, q => sh.circle(q, -0.255, 0.02, 0.014));
    // попона: узор, кайма, герб
    at('mount');
    const hem = q => { q.lineTo(0.33, 0.29); q.quadraticCurveTo(0.27, 0.31, 0.22, 0.28); q.quadraticCurveTo(0.12, 0.31, 0.05, 0.28); q.quadraticCurveTo(-0.05, 0.31, -0.12, 0.28); q.quadraticCurveTo(-0.17, 0.3, -0.19, 0.27); };
    const cap = q => { q.moveTo(-0.17, 0.13); q.lineTo(0.03, 0.07); q.quadraticCurveTo(0.2, 0.04, 0.32, 0.1); hem(q); q.closePath(); };
    paint(c, BLUE, cap);
    const pk = K.vis(c, 55, 100);
    if (pk) {
      c.save(); c.beginPath(); cap(c); c.clip(); c.globalAlpha = pk;
      c.fillStyle = 'rgba(240,200,90,0.75)'; c.beginPath();
      for (let r = 0, y = 0.105; y < 0.28; y += 0.055, r++) for (let x = -0.16 + (r % 2) * 0.035; x < 0.33; x += 0.07) {
        if (Math.hypot(x - 0.16, y - 0.17) < 0.07) continue;
        c.moveTo(x, y - 0.011); c.lineTo(x + 0.007, y); c.lineTo(x, y + 0.011); c.lineTo(x - 0.007, y); c.closePath();
      }
      c.fill(); c.restore();
    }
    stroke(c, GOLD, 0.012, q => { q.moveTo(0.32, 0.27); q.quadraticCurveTo(0.27, 0.29, 0.22, 0.26); q.quadraticCurveTo(0.12, 0.29, 0.05, 0.26); q.quadraticCurveTo(-0.05, 0.29, -0.12, 0.26); q.quadraticCurveTo(-0.16, 0.28, -0.175, 0.255); });
    paint(c, GOLD, q => sh.circle(q, 0.16, 0.17, 0.045), { lw: 0.012 });
    paint(c, BLUE, q => sh.circle(q, 0.16, 0.17, 0.032), { lw: 0.008, mat: 'plain' });
    paint(c, GOLD, q => { sh.rect(q, 0.154, 0.145, 0.166, 0.195); sh.rect(q, 0.135, 0.164, 0.185, 0.176); }, { lw: 0.007, tex: false });
    // копьё — перед конём: опущенное, оно идёт вдоль его головы
    at('handF', 'weapon');
    if (!o.bare) { c.save(); c.translate(0.27, 0.04); W.lance(c, 0.5, LANCE); c.restore(); }
    at('body');
    P.hand(c, GAUNT, 0.06, -0.05, 0.028);
    at('handF');
    P.hand(c, GAUNT, 0.27, 0.03, 0.032);
  }

  function priest(c, o) {
    at('handF', 'weapon');
    c.save(); c.translate(-0.205, 0.33); W.staff(c, 0.63, { wood: '#8a6236' }); c.restore();
    const x = -0.205, y = -0.33;
    paint(c, GOLD, q => { sh.rect(q, x - 0.018, -0.285, x + 0.018, -0.27); sh.rect(q, x - 0.016, -0.255, x + 0.016, -0.244); }, { lw: 0.008, tex: false });
    glow(c, x, y, 0.11, '#ffe08a', 0.75);
    paint(c, GOLD, q => {
      for (let i = 0; i < 8; i++) {
        const an = i * PI / 4;
        q.moveTo(x + Math.cos(an - 0.32) * 0.034, y + Math.sin(an - 0.32) * 0.034);
        q.lineTo(x + Math.cos(an) * 0.075, y + Math.sin(an) * 0.075);
        q.lineTo(x + Math.cos(an + 0.32) * 0.034, y + Math.sin(an + 0.32) * 0.034);
        q.closePath();
      }
    }, { lw: 0.01 });
    paint(c, GOLD, q => sh.circle(q, x, y, 0.038), { lw: 0.012 });
    stroke(c, 'rgba(120,70,10,0.55)', 0.005, q => sh.circle(q, x, y, 0.027));
    paint(c, '#fff4c8', q => sh.circle(q, x, y, 0.016), { lw: 0.007 });
    at('body');
    const robe = q => sh.robe(q, 0.13, 0.25, -0.075, 0.35);
    paint(c, WHITE, robe);
    K.hem(c, robe, GOLD, 0.014, { clip: q => sh.rect(q, -0.4, 0.29, 0.4, 0.5) });
    // епитрахиль с крестом
    paint(c, BLUE, q => sh.poly(q, [-0.05, -0.07, 0.05, -0.07, 0.065, 0.345, -0.065, 0.345]));
    stroke(c, GOLD, 0.012, q => { sh.line(q, [-0.05, -0.06, -0.064, 0.335]); sh.line(q, [0.05, -0.06, 0.064, 0.335]); });
    paint(c, GOLD, q => { sh.rect(q, -0.01, 0.2, 0.01, 0.29); sh.rect(q, -0.034, 0.225, 0.034, 0.243); }, { lw: 0.009, tex: false });
    paint(c, '#c0303a', q => sh.circle(q, 0, 0.234, 0.008), { lw: 0.005, mat: 'metal', tex: false, bevel: 0.004 });
    // пояс-верёвка с узлом и кистями
    K.limb(c, '#e0cf9a', 0.013, [-0.15, 0.082, 0, 0.1, 0.15, 0.082]);
    K.limb(c, '#e0cf9a', 0.009, [-0.075, 0.095, -0.08, 0.16, -0.075, 0.2]);
    K.limb(c, '#e0cf9a', 0.009, [-0.075, 0.095, -0.105, 0.15, -0.11, 0.19]);
    paint(c, GOLD, q => { sh.rrect(q, -0.086, 0.195, -0.064, 0.228, 0.006); sh.rrect(q, -0.121, 0.185, -0.099, 0.218, 0.006); }, { lw: 0.008, tex: false });
    paint(c, '#e0cf9a', q => sh.circle(q, -0.075, 0.095, 0.014), { lw: 0.009 });
    at('armF');
    P.arm(c, WHITE, -0.12, -0.04, -0.2, 0.06, 0.06);
    P.cuff(c, WHITE, -0.164, 0.015, -0.198, 0.058, 0.06, 0.082, GOLD);
    P.hand(c, SKIN, -0.205, 0.065);
    at('armB');
    P.arm(c, WHITE, 0.12, -0.04, 0.1, 0.09, 0.06);
    P.cuff(c, WHITE, 0.111, 0.025, 0.102, 0.075, 0.06, 0.08, GOLD);
    // книга: обрез страниц, кожаный переплёт, уголки и застёжка
    paint(c, '#f1e8cf', q => sh.rrect(q, 0.036, 0.066, 0.157, 0.168, 0.008), { lw: 0.012, tex: false });
    stroke(c, 'rgba(120,100,70,0.5)', 0.003, q => { sh.line(q, [0.06, 0.163, 0.152, 0.163]); sh.line(q, [0.152, 0.08, 0.152, 0.158]); });
    const book = q => sh.rrect(q, 0.03, 0.06, 0.15, 0.16, 0.012);
    paint(c, '#6e3b22', book, { lw: 0.014 });
    paint(c, GOLD, q => {
      for (const [cx, cy, sx, sy] of [[0.034, 0.064, 1, 1], [0.146, 0.064, -1, 1], [0.034, 0.156, 1, -1], [0.146, 0.156, -1, -1]]) sh.poly(q, [cx, cy, cx + sx * 0.028, cy, cx, cy + sy * 0.028]);
    }, { lw: 0.007, tex: false });
    paint(c, GOLD, q => { sh.rect(q, 0.082, 0.075, 0.098, 0.145); sh.rect(q, 0.06, 0.095, 0.12, 0.111); }, { lw: 0.008 });
    paint(c, GOLD, q => sh.rrect(q, 0.14, 0.098, 0.162, 0.122, 0.004), { lw: 0.007, tex: false });
    P.hand(c, SKIN, 0.1, 0.125, 0.028);
    at('head');
    // ленты митры за головой
    paint(c, WHITE, q => { sh.poly(q, [-0.055, -0.2, -0.035, -0.2, -0.062, -0.06, -0.09, -0.07]); sh.poly(q, [0.055, -0.2, 0.035, -0.2, 0.062, -0.06, 0.09, -0.07]); }, { lw: 0.01 });
    paint(c, GOLD, q => { sh.poly(q, [-0.065, -0.083, -0.091, -0.092, -0.09, -0.07, -0.062, -0.06]); sh.poly(q, [0.065, -0.083, 0.091, -0.092, 0.09, -0.07, 0.062, -0.06]); }, { lw: 0.008, tex: false });
    P.head(c, SKIN, 0, -0.14, 0.08);
    face(c, 0, -0.168, 0.08, { brow: 0.1, browCol: '#a9a294' });
    paint(c, SKIN, q => sh.ell(q, 0, -0.127, 0.012, 0.015), { lw: 0.006 });
    paint(c, '#eeeae2', q => { q.moveTo(-0.072, -0.13); q.quadraticCurveTo(-0.075, -0.02, 0, 0.0); q.quadraticCurveTo(0.075, -0.02, 0.072, -0.13); q.quadraticCurveTo(0, -0.085, -0.072, -0.13); q.closePath(); }, { lw: 0.016 });
    paint(c, '#eeeae2', q => mustache(q, 0, -0.112, 0.8), { lw: 0.008 });
    // митра: золотой кант, крест с камнем
    const mitre = q => { q.moveTo(-0.08, -0.19); q.quadraticCurveTo(-0.095, -0.33, 0, -0.41); q.quadraticCurveTo(0.095, -0.33, 0.08, -0.19); q.closePath(); };
    paint(c, WHITE, mitre);
    K.hem(c, mitre, GOLD, 0.01);
    paint(c, GOLD, q => sh.rect(q, -0.083, -0.215, 0.083, -0.188), { lw: 0.012 });
    for (const xx of [-0.05, 0, 0.05]) paint(c, xx ? '#2f62c0' : '#c0303a', q => sh.circle(q, xx, -0.2015, 0.0075), { lw: 0.005, mat: 'metal', tex: false, bevel: 0.004 });
    paint(c, GOLD, q => { sh.rect(q, -0.012, -0.36, 0.012, -0.24); sh.rect(q, -0.04, -0.322, 0.04, -0.298); }, { lw: 0.01 });
    paint(c, '#c0303a', q => sh.circle(q, 0, -0.31, 0.009), { lw: 0.005, mat: 'metal', tex: false, bevel: 0.004 });
  }

  function tower(c, o) {
    const ST = '#d3cab8', ST_D = '#bdb3a0';
    const body = q => { q.moveTo(-0.19, 0.335); q.lineTo(-0.155, -0.12); q.lineTo(0.155, -0.12); q.lineTo(0.19, 0.335); q.quadraticCurveTo(0, 0.37, -0.19, 0.335); q.closePath(); };
    at('body');
    paint(c, ST, body);
    K.masonry(c, body, [-0.12, -0.04, 0.04, 0.12, 0.2, 0.28, 0.36], 0.1, ST);
    c.beginPath(); body(c); c.strokeStyle = OUT; c.lineWidth = K.olw(c, K.LW); c.stroke();
    // бойницы
    for (const [x, y] of [[-0.115, 0.0], [0.115, 0.16]]) {
      paint(c, ST_D, q => sh.rrect(q, x - 0.02, y - 0.05, x + 0.02, y + 0.05, 0.012), { lw: 0.009 });
      c.fillStyle = '#1e1712'; c.beginPath(); sh.rrect(c, x - 0.008, y - 0.038, x + 0.008, y + 0.038, 0.006); c.fill();
    }
    // арка двери из клинчатых камней
    const arch = q => { q.moveTo(-0.085, 0.346); q.lineTo(-0.085, 0.245); q.arc(0, 0.245, 0.085, PI, 0); q.lineTo(0.085, 0.346); q.lineTo(0.06, 0.346); q.lineTo(0.06, 0.245); q.arc(0, 0.245, 0.06, 0, PI, true); q.lineTo(-0.06, 0.346); q.closePath(); };
    paint(c, ST_D, arch, { lw: 0.012 });
    stroke(c, 'rgba(70,55,40,0.55)', 0.006, q => { for (let i = 1; i < 6; i++) { const an = PI + i * PI / 6; q.moveTo(Math.cos(an) * 0.06, 0.245 + Math.sin(an) * 0.06); q.lineTo(Math.cos(an) * 0.085, 0.245 + Math.sin(an) * 0.085); } sh.line(q, [-0.085, 0.29, -0.06, 0.29]); sh.line(q, [0.06, 0.29, 0.085, 0.29]); });
    // дверь: доски, оковка, кольцо
    const door = q => { q.moveTo(-0.06, 0.345); q.lineTo(-0.06, 0.245); q.arc(0, 0.245, 0.06, PI, 0); q.lineTo(0.06, 0.345); q.closePath(); };
    paint(c, '#6b4a2b', door, { lw: 0.012 });
    c.save(); c.beginPath(); door(c); c.clip();
    stroke(c, 'rgba(23,17,12,0.55)', 0.006, q => { sh.line(q, [-0.02, 0.18, -0.02, 0.35]); sh.line(q, [0.02, 0.18, 0.02, 0.35]); });
    for (const yy of [0.235, 0.315]) {
      paint(c, '#4a4a52', q => sh.rect(q, -0.07, yy - 0.008, 0.07, yy + 0.008), { lw: 0.006, mat: 'metal', tex: false, bevel: 0.004 });
      for (const xx of [-0.04, 0, 0.04]) K.rivet(c, xx, yy, 0.0055, '#6a6a72');
    }
    c.restore();
    stroke(c, OUT, 0.011, q => sh.circle(q, 0.032, 0.278, 0.013));
    stroke(c, '#8a8a92', 0.005, q => sh.circle(q, 0.032, 0.278, 0.013));
    // знамя с золотым кантом на перекладине
    const ban = q => sh.poly(q, [-0.065, -0.1, 0.065, -0.1, 0.065, 0.12, 0, 0.08, -0.065, 0.12]);
    paint(c, BLUE, ban);
    K.hem(c, ban, GOLD, 0.008);
    paint(c, GOLD, q => { sh.rect(q, -0.011, -0.065, 0.011, 0.06); sh.rect(q, -0.04, -0.035, 0.04, -0.015); }, { lw: 0.01 });
    paint(c, '#c0303a', q => sh.circle(q, 0, -0.025, 0.008), { lw: 0.005, mat: 'metal', tex: false, bevel: 0.004 });
    paint(c, '#8a6236', q => sh.rrect(q, -0.08, -0.108, 0.08, -0.094, 0.006), { lw: 0.009 });
    for (const xx of [-0.083, 0.083]) paint(c, GOLD, q => sh.circle(q, xx, -0.101, 0.01), { lw: 0.007 });
    // машикули под галереей
    for (const xx of [-0.13, -0.065, 0, 0.065, 0.13]) paint(c, ST_D, q => { q.moveTo(xx - 0.02, -0.113); q.lineTo(xx + 0.02, -0.113); q.lineTo(xx + 0.012, -0.088); q.quadraticCurveTo(xx, -0.082, xx - 0.012, -0.088); q.closePath(); }, { lw: 0.009 });
    const par = q => sh.rect(q, -0.205, -0.205, 0.205, -0.112);
    paint(c, ST_D, par);
    K.masonry(c, par, [-0.205, -0.158, -0.112], 0.07, ST_D);
    c.beginPath(); par(c); c.strokeStyle = OUT; c.lineWidth = K.olw(c, K.LW); c.stroke();
    [-0.14, -0.05, 0.05, 0.14].forEach(x => {
      c.fillStyle = '#2a2018'; c.beginPath(); sh.rrect(c, x - 0.02, -0.185, x + 0.02, -0.132, 0.01); c.fill();
      c.fillStyle = 'rgba(255,214,120,0.35)'; c.beginPath(); sh.rrect(c, x - 0.012, -0.152, x + 0.012, -0.136, 0.005); c.fill();
    });
    at('roof');
    // черепичная крыша, золотой карниз, шпиль с флажком
    const roof = q => { q.moveTo(-0.25, -0.19); q.lineTo(0, -0.44); q.lineTo(0.25, -0.19); q.quadraticCurveTo(0, -0.165, -0.25, -0.19); q.closePath(); };
    paint(c, BLUE, roof, { mat: 'plain', tex: false });
    const tk = K.vis(c, 35, 70);
    if (tk) {
      c.save(); c.beginPath(); roof(c); c.clip(); c.globalAlpha = tk;
      const s = 0.042, tiles = (q, dx, dy) => {
        for (let r = 0, y = -0.205; y > -0.43; y -= 0.032, r++) for (let x = -0.3 + (r % 2) * s / 2; x < 0.3; x += s) { q.moveTo(x + dx, y + dy); q.arc(x + s / 2 + dx, y + dy, s / 2, PI, 0, true); }
      };
      stroke(c, 'rgba(10,22,60,0.5)', 0.006, q => tiles(q, 0, 0));
      stroke(c, 'rgba(200,220,255,0.35)', 0.004, q => tiles(q, 0, -0.006));
      c.restore();
    }
    stroke(c, OUT, 0.026, q => { q.moveTo(-0.25, -0.19); q.quadraticCurveTo(0, -0.165, 0.25, -0.19); });
    stroke(c, GOLD, 0.014, q => { q.moveTo(-0.245, -0.19); q.quadraticCurveTo(0, -0.165, 0.245, -0.19); });
    K.limb(c, GOLD, 0.008, [0, -0.43, 0, -0.495]);
    paint(c, BLUE, q => { q.moveTo(0.004, -0.497); q.quadraticCurveTo(0.04, -0.507, 0.075, -0.492); q.lineTo(0.056, -0.482); q.lineTo(0.075, -0.471); q.quadraticCurveTo(0.04, -0.477, 0.004, -0.468); q.closePath(); }, { lw: 0.008 });
    paint(c, GOLD, q => sh.circle(q, 0, -0.448, 0.02), { lw: 0.012 });
  }

  function sorceress(c, o) {
    const ROBE = '#4f7fdc', HAIR = '#f2cf63', COLLAR = '#2b4c9a', CRYST = '#8fe8ff';
    at('handB', 'weapon');
    c.save(); c.translate(0.2, 0.33); W.staff(c, 0.6, { wood: '#c9ced6', w: 0.022 }); c.restore();
    stroke(c, OUT, 0.012, q => { for (let yy = -0.2; yy < -0.11; yy += 0.022) sh.line(q, [0.188, yy + 0.008, 0.212, yy]); });
    stroke(c, GOLD, 0.006, q => { for (let yy = -0.2; yy < -0.11; yy += 0.022) sh.line(q, [0.188, yy + 0.008, 0.212, yy]); });
    glow(c, 0.2, -0.29, 0.1, '#7fe3ff', 0.8);
    // кристалл с гранями в золотых когтях
    paint(c, CRYST, q => sh.poly(q, [0.2, -0.37, 0.236, -0.295, 0.2, -0.235, 0.164, -0.295]), { lw: 0.012 });
    c.fillStyle = 'rgba(255,255,255,0.5)'; c.beginPath(); sh.poly(c, [0.2, -0.365, 0.168, -0.295, 0.2, -0.295]); c.fill();
    c.fillStyle = 'rgba(0,70,110,0.28)'; c.beginPath(); sh.poly(c, [0.2, -0.295, 0.232, -0.295, 0.2, -0.24]); c.fill();
    stroke(c, 'rgba(255,255,255,0.75)', 0.004, q => { sh.line(q, [0.2, -0.365, 0.2, -0.24]); sh.line(q, [0.168, -0.295, 0.232, -0.295]); });
    paint(c, GOLD, q => {
      q.moveTo(0.2, -0.215); q.quadraticCurveTo(0.166, -0.235, 0.17, -0.278); q.quadraticCurveTo(0.182, -0.25, 0.2, -0.243);
      q.quadraticCurveTo(0.218, -0.25, 0.23, -0.278); q.quadraticCurveTo(0.234, -0.235, 0.2, -0.215); q.closePath();
    }, { lw: 0.008 });
    at('head');
    paint(c, HAIR, q => {
      q.moveTo(-0.09, -0.2); q.quadraticCurveTo(-0.17, -0.02, -0.13, 0.07);
      q.quadraticCurveTo(-0.11, 0.1, -0.085, 0.075); q.quadraticCurveTo(-0.06, 0.1, -0.03, 0.08); q.quadraticCurveTo(0, 0.1, 0.03, 0.08);
      q.quadraticCurveTo(0.06, 0.1, 0.085, 0.075); q.quadraticCurveTo(0.11, 0.1, 0.13, 0.07);
      q.quadraticCurveTo(0.17, -0.02, 0.09, -0.2); q.closePath();
    });
    at('body');
    const col = q => { sh.poly(q, [-0.05, -0.075, -0.175, -0.25, -0.15, -0.055]); sh.poly(q, [0.05, -0.075, 0.175, -0.25, 0.15, -0.055]); };
    paint(c, COLLAR, col, { lw: 0.016 });
    K.hem(c, col, GOLD, 0.007, { lw: 0.016 });
    const robe = q => sh.robe(q, 0.12, 0.26, -0.075, 0.35);
    paint(c, ROBE, robe);
    K.hem(c, robe, GOLD, 0.014, { clip: q => sh.rect(q, -0.4, 0.29, 0.4, 0.5) });
    // звёзды, вышитые на мантии
    const sk = K.vis(c, 50, 95);
    if (sk) {
      c.save(); c.globalAlpha = sk; c.fillStyle = '#f3d77a'; c.beginPath();
      for (const [x, y, r] of [[-0.135, 0.06, 0.013], [-0.17, 0.17, 0.011], [-0.2, 0.28, 0.013], [0.13, 0.1, 0.012], [0.175, 0.21, 0.013], [0.12, 0.27, 0.01], [-0.12, 0.24, 0.009]]) {
        for (let i = 0; i < 8; i++) { const an = i * PI / 4 - PI / 2, rr = i % 2 ? r * 0.35 : r; i ? c.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr) : c.moveTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); }
        c.closePath();
      }
      c.fill(); c.restore();
    }
    paint(c, WHITE, q => sh.poly(q, [-0.035, -0.06, 0.035, -0.06, 0.09, 0.345, -0.09, 0.345]), { lw: 0.016 });
    stroke(c, GOLD, 0.011, q => { sh.line(q, [-0.035, -0.055, -0.088, 0.335]); sh.line(q, [0.035, -0.055, 0.088, 0.335]); });
    paint(c, GOLD, q => { for (let yy = 0.12; yy < 0.32; yy += 0.05) sh.poly(q, [0, yy - 0.015, 0.011, yy, 0, yy + 0.015, -0.011, yy]); }, { lw: 0.006, tex: false });
    // пояс с камнем и подвесками
    K.limb(c, GOLD, 0.006, [-0.02, 0.075, -0.026, 0.15]);
    K.limb(c, GOLD, 0.006, [0.02, 0.075, 0.03, 0.135]);
    for (const [x, y] of [[-0.026, 0.16], [0.03, 0.145]]) paint(c, '#58c8ff', q => sh.poly(q, [x, y - 0.012, x + 0.008, y, x, y + 0.014, x - 0.008, y]), { lw: 0.006, mat: 'metal', tex: false, bevel: 0.004 });
    paint(c, GOLD, q => sh.rect(q, -0.1, 0.045, 0.1, 0.075), { lw: 0.014 });
    paint(c, '#58c8ff', q => sh.circle(q, 0, 0.06, 0.02), { lw: 0.01, mat: 'metal', tex: false, bevel: 0.008 });
    at('armF');
    P.arm(c, ROBE, -0.11, -0.04, -0.2, -0.13, 0.05);
    P.cuff(c, ROBE, -0.151, -0.081, -0.188, -0.118, 0.05, 0.085, GOLD);
    P.hand(c, SKIN, -0.205, -0.145, 0.028);
    glow(c, -0.21, -0.2, 0.085, '#c8a0ff', 0.9);
    paint(c, '#f2e8ff', q => sh.circle(q, -0.21, -0.2, 0.022), { line: false });
    at('armB');
    P.arm(c, ROBE, 0.11, -0.04, 0.2, 0.06, 0.05);
    P.cuff(c, ROBE, 0.15, 0.005, 0.187, 0.046, 0.05, 0.085, GOLD);
    P.hand(c, SKIN, 0.2, 0.065);
    at('head');
    P.head(c, SKIN, 0, -0.165, 0.074);
    // пряди вдоль лица до плеч
    paint(c, HAIR, q => {
      for (const sg of [-1, 1]) {
        q.moveTo(sg * 0.066, -0.2); q.quadraticCurveTo(sg * 0.108, -0.12, sg * 0.09, -0.02);
        q.quadraticCurveTo(sg * 0.082, 0.005, sg * 0.064, -0.015); q.quadraticCurveTo(sg * 0.074, -0.1, sg * 0.052, -0.16); q.closePath();
      }
    }, { lw: 0.012 });
    face(c, 0, -0.1748, 0.074, { brow: 0.2, browCol: '#a07a22', eye: '#1f2c58', lash: true });
    stroke(c, 'rgba(170,90,70,0.5)', 0.005, q => { q.moveTo(-0.008, -0.138); q.quadraticCurveTo(0, -0.133, 0.008, -0.138); });
    c.fillStyle = '#c4505a'; c.beginPath(); sh.ell(c, 0, -0.123, 0.014, 0.007); c.fill();
    c.fillStyle = 'rgba(255,220,220,0.7)'; c.beginPath(); sh.ell(c, -0.004, -0.126, 0.005, 0.002); c.fill();
    paint(c, HAIR, q => { q.moveTo(-0.08, -0.155); q.quadraticCurveTo(-0.085, -0.25, 0, -0.248); q.quadraticCurveTo(0.085, -0.25, 0.08, -0.155); q.quadraticCurveTo(0.045, -0.215, 0, -0.205); q.quadraticCurveTo(-0.045, -0.215, -0.08, -0.155); q.closePath(); }, { lw: 0.016 });
    P.crown(c, GOLD, -0.258, 0.07, 0.1, 5, '#58c8ff');
  }

  function king(c, o) {
    const CAPE = '#2a4fa8', ERMINE = '#f6f2ea';
    const cape = q => sh.robe(q, 0.17, 0.29, -0.085, 0.35);
    at('body');
    paint(c, CAPE, cape);
    const pk = K.vis(c, 55, 100);
    if (pk) {
      c.save(); c.beginPath(); cape(c); c.clip(); c.globalAlpha = pk; c.fillStyle = 'rgba(240,200,90,0.7)'; c.beginPath();
      for (let r = 0, y = 0.0; y < 0.34; y += 0.06, r++) for (let x = -0.3 + (r % 2) * 0.035; x < 0.31; x += 0.07) { c.moveTo(x, y - 0.012); c.lineTo(x + 0.008, y); c.lineTo(x, y + 0.012); c.lineTo(x - 0.008, y); c.closePath(); }
      c.fill(); c.restore();
    }
    K.hem(c, cape, GOLD, 0.015, { clip: q => sh.rect(q, -0.4, 0.0, 0.4, 0.5) });
    P.legs(c, STEEL, BOOT, {
      extra: (q, x0, x1) => { const xm = (x0 + x1) / 2; paint(q, STEEL, r => sh.ell(r, xm, 0.235, 0.036, 0.026), { lw: 0.011 }); K.rivet(q, xm, 0.235, 0.007, GOLD); }
    });
    at('body');
    paint(c, STEEL, q => sh.skirt(q, 0.12, 0.15, 0.12, 0.29), { mat: 'mail' });
    const skirt = q => sh.skirt(q, 0.125, 0.16, 0.1, 0.27);
    paint(c, BLUE, skirt);
    K.hem(c, skirt, GOLD, 0.012, { clip: q => sh.rect(q, -0.3, 0.22, 0.3, 0.4) });
    paint(c, STEEL, q => sh.torso(q, 0.165, 0.125, -0.085, 0.14));
    // кираса: рёбра и золотая гравировка
    stroke(c, 'rgba(10,14,22,0.45)', 0.01, q => sh.line(q, [0.005, -0.01, 0.005, 0.115]));
    stroke(c, 'rgba(255,255,255,0.75)', 0.005, q => sh.line(q, [-0.004, -0.01, -0.004, 0.115]));
    stroke(c, GOLD, 0.008, q => {
      q.moveTo(-0.13, 0.0); q.quadraticCurveTo(-0.07, 0.03, -0.085, 0.11); q.moveTo(0.13, 0.0); q.quadraticCurveTo(0.07, 0.03, 0.085, 0.11);
      q.moveTo(-0.1, 0.03); q.quadraticCurveTo(-0.12, 0.07, -0.1, 0.1); q.moveTo(0.1, 0.03); q.quadraticCurveTo(0.12, 0.07, 0.1, 0.1);
    });
    P.belt(c, LEATHER, 0.13, 0.125, GOLD);
    for (const x of [-0.1, -0.065, 0.065, 0.1]) K.rivet(c, x, 0.13, 0.0075, GOLD);
    at('handF', 'weapon');
    if (!o.bare) { c.save(); c.translate(-0.225, 0.1); c.rotate(-0.12); W.hammer(c, 0.42); c.restore(); }
    at('armF');
    P.arm(c, STEEL, -0.16, -0.04, -0.225, 0.095, 0.06);
    K.limb(c, GAUNT, 0.066, [-0.198, 0.037, -0.219, 0.081]);
    K.limb(c, GOLD, 0.011, [-0.226, 0.021, -0.166, 0.05]);
    P.hand(c, GAUNT, -0.225, 0.1, 0.034);
    at('armB');
    P.arm(c, STEEL, 0.16, -0.04, 0.19, 0.11, 0.06);
    K.limb(c, GAUNT, 0.066, [0.178, 0.045, 0.187, 0.094]);
    K.limb(c, GOLD, 0.011, [0.146, 0.049, 0.205, 0.037]);
    P.hand(c, GAUNT, 0.19, 0.115, 0.034);
    at('body');
    // горностаевый воротник и цепь с медальоном
    paint(c, ERMINE, q => { q.moveTo(-0.21, -0.05); q.quadraticCurveTo(0, -0.16, 0.21, -0.05); q.quadraticCurveTo(0.12, 0.005, 0, 0.0); q.quadraticCurveTo(-0.12, 0.005, -0.21, -0.05); q.closePath(); });
    const ek = K.vis(c, 60, 110);
    c.fillStyle = OUT;
    [[-0.14, -0.05], [-0.07, -0.03], [0.07, -0.03], [0.14, -0.05], [0, -0.02]].forEach(([x, y]) => {
      c.beginPath(); sh.ell(c, x, y, 0.007, 0.012); c.fill();
      if (ek) { c.globalAlpha = ek; c.beginPath(); sh.circle(c, x - 0.007, y - 0.018, 0.0035); sh.circle(c, x, y - 0.02, 0.0035); sh.circle(c, x + 0.007, y - 0.018, 0.0035); c.fill(); c.globalAlpha = 1; }
    });
    paint(c, GOLD, q => { for (let i = 0; i <= 10; i++) { const t = i / 10, x = -0.11 + 0.22 * t, y = 0.0 + 0.05 * (1 - Math.pow(2 * t - 1, 2)); sh.circle(q, x, y, 0.0075); } }, { lw: 0.006, tex: false });
    paint(c, GOLD, q => sh.circle(q, 0, 0.07, 0.022), { lw: 0.011 });
    paint(c, '#c0303a', q => sh.circle(q, 0, 0.07, 0.011), { lw: 0.006, mat: 'metal', tex: false, bevel: 0.005 });
    for (const x of [-0.17, 0.17]) {
      P.pauldron(c, STEEL, x, -0.08, 0.072);
      stroke(c, GOLD, 0.008, q => q.arc(x, -0.08 + 0.072 * 0.35, 0.072 * 0.8, PI * 1.08, PI * 1.92));
    }
    at('head');
    P.head(c, SKIN, 0, -0.17, 0.088);
    paint(c, BEARD, q => { for (const sg of [-1, 1]) { q.moveTo(sg * 0.09, -0.228); q.quadraticCurveTo(sg * 0.106, -0.18, sg * 0.088, -0.145); q.lineTo(sg * 0.07, -0.165); q.quadraticCurveTo(sg * 0.074, -0.2, sg * 0.064, -0.228); q.closePath(); } }, { lw: 0.012 });
    face(c, 0, -0.2025, 0.088, { brow: 0.5, browCol: '#6a4020' });
    paint(c, SKIN, q => sh.ell(q, 0, -0.157, 0.014, 0.017), { lw: 0.006 });
    paint(c, BEARD, q => { q.moveTo(-0.086, -0.165); q.quadraticCurveTo(-0.09, -0.06, 0, -0.035); q.quadraticCurveTo(0.09, -0.06, 0.086, -0.165); q.quadraticCurveTo(0.05, -0.115, 0, -0.125); q.quadraticCurveTo(-0.05, -0.115, -0.086, -0.165); q.closePath(); }, { lw: 0.016 });
    paint(c, BEARD, q => mustache(q, 0, -0.134, 1), { lw: 0.008 });
    // корона на бархатной шапке, камни на ободе
    paint(c, '#a01e2e', q => { q.moveTo(-0.078, -0.24); q.quadraticCurveTo(-0.085, -0.35, 0, -0.352); q.quadraticCurveTo(0.085, -0.35, 0.078, -0.24); q.closePath(); }, { lw: 0.012, mat: 'cloth' });
    P.crown(c, GOLD, -0.258, 0.09, 0.11, 5, '#d8303a');
    for (const x of [-0.055, 0.055]) paint(c, '#2f8ad8', q => sh.circle(q, x, -0.246, 0.01), { lw: 0.006, mat: 'metal', tex: false, bevel: 0.005 });
  }

  /** Лягушка (результат заклинания чародейки). */
  function drawFrog(c, blink, crowned) {
    c.lineJoin = 'round'; c.lineCap = 'round';
    c.fillStyle = 'rgba(0,0,0,0.22)'; c.beginPath(); sh.ell(c, 0, 0.36, 0.24, 0.05); c.fill();
    const G1 = '#62b23c', G2 = '#4f9a2f';
    paint(c, G2, q => { sh.ell(q, -0.17, 0.3, 0.1, 0.055); sh.ell(q, 0.17, 0.3, 0.1, 0.055); });
    paint(c, G1, q => sh.ell(q, 0, 0.22, 0.2, 0.135));
    paint(c, '#e2eea8', q => sh.ell(q, 0, 0.255, 0.11, 0.075), { line: false });
    paint(c, G2, q => { sh.ell(q, -0.09, 0.335, 0.05, 0.022); sh.ell(q, 0.09, 0.335, 0.05, 0.022); }, { lw: 0.014 });
    paint(c, G1, q => sh.ell(q, 0, 0.09, 0.17, 0.1));
    paint(c, G1, q => { sh.circle(q, -0.095, 0.005, 0.055); sh.circle(q, 0.095, 0.005, 0.055); });
    if (blink) stroke(c, OUT, 0.014, q => { sh.line(q, [-0.13, 0.008, -0.06, 0.008]); sh.line(q, [0.06, 0.008, 0.13, 0.008]); });
    else {
      paint(c, '#ffffff', q => { sh.circle(q, -0.095, 0.0, 0.035); sh.circle(q, 0.095, 0.0, 0.035); }, { lw: 0.01 });
      c.fillStyle = OUT; c.beginPath(); sh.circle(c, -0.088, 0.006, 0.017); sh.circle(c, 0.088, 0.006, 0.017); c.fill();
    }
    stroke(c, OUT, 0.013, q => { q.moveTo(-0.11, 0.115); q.quadraticCurveTo(0, 0.16, 0.11, 0.115); });
    c.fillStyle = 'rgba(255,120,150,0.45)'; c.beginPath(); sh.circle(c, -0.125, 0.1, 0.02); sh.circle(c, 0.125, 0.1, 0.02); c.fill();
    if (crowned) P.crown(c, GOLD, -0.05, 0.05, 0.06, 3, '#d8303a');
  }

  /* ------------------------- Анимации взятия ------------------------- */

  // ПЕХОТИНЕЦ: удар щитом, затем мечом; жертва падает навзничь.
  async function footmanCapture(a) {
    const s = a.attacker, v = a.victim, u = a.unit, S = a.size;
    const w = K.wield(a, s, { rest: -0.12, draw: (c, ang) => { c.save(); c.translate(-0.2, 0.07); c.rotate(ang); W.sword(c, 0.36); c.restore(); P.hand(c, SKIN, -0.2, 0.07); } });
    const st = K.stand(a, 0.56), dir = st.dir;
    await a.all(K.walk(a, s, st.x, st.y), K.faceDir(a, s, dir));
    a.tremble(v, 300, 1.2);
    // щит вперёд, плечо и корпус — следом
    K.pose(a, s, { armB: { r: 0.45, x: -0.12 }, body: { r: -0.12 }, head: { r: -0.08 }, legF: { r: 0.2 }, legB: { r: -0.15 } }, 130, 'inQuad');
    await a.tween(130, e => { s.ox = dir * 6 * u * e; }, 'inQuad');
    a.sound('clang');
    K.hit(a, v.x - dir * S * 0.2, v.y - S * 0.05, dir, { count: 8, shake: 2, flash: false });
    v.tint = '#ffffff'; v.tintAmount = 0.6;
    const vx0 = v.x;
    K.pose(a, s, { armB: { r: -0.2, x: 0 }, body: { r: 0.1 }, head: { r: 0.14 }, legF: { r: 0 }, legB: { r: 0 } }, 300, 'outQuad');
    await a.tween(170, (e, t) => { s.ox = dir * 6 * u * (1 - e); v.x = vx0 + dir * 5 * u * Math.sin(PI * t); v.tintAmount = 0.6 * (1 - t); }, 'outQuad');
    // замах из-за головы — и рубящий удар сверху
    await a.tween(230, e => { w.set(a.lerp(-0.12, 1.05, e), a.lerp(0, 2.55, e)); }, 'outQuad');
    a.sound('whoosh');
    K.pose(a, s, { body: { r: -0.22 }, head: { r: -0.12 }, armB: { r: 0.35 }, legF: { r: 0.3 }, legB: { r: -0.25 } }, 110, 'inQuad');
    await a.tween(110, e => { w.set(a.lerp(1.05, -2.05, e), a.lerp(2.55, 0.85, e)); }, 'inQuad');
    a.sound('slash'); a.sound('hit');
    v.tint = '#ffffff'; v.tintAmount = 0.8;
    K.hit(a, v.x - dir * S * 0.12, v.y - S * 0.05, dir, { power: 1.2 });
    a.decal('slash', a.victimAt.x, a.victimAt.y, { n: 2, r: 0.36, angle: dir * 0.35 });
    const fall = K.knockBack(a, v, dir, { dist: 0.32 });
    await a.wait(90);
    K.pose(a, s, { body: { r: 0 }, head: { r: 0 }, armB: { r: 0 }, legF: { r: 0 }, legB: { r: 0 } }, 320, 'inOutQuad');
    await a.tween(300, e => { w.set(a.lerp(-2.05, -0.12, e), a.lerp(0.85, 0, e)); }, 'inOutQuad');
    await fall;
    w.off();
    await K.finish(a);
  }

  // РЫЦАРЬ: опускает копьё и таранит жертву на скаку.
  async function knightCapture(a) {
    const s = a.attacker, v = a.victim, u = a.unit, S = a.size;
    const w = K.wield(a, s, { rest: 0, draw: (c, ang) => { c.save(); c.translate(0.27, 0.04); c.rotate(ang); W.lance(c, 0.5, LANCE); c.restore(); P.hand(c, GAUNT, 0.27, 0.03, 0.032); } });
    const d = a.dirTo(s, v);
    const dir = d.x >= 0 ? 1 : -1;
    s.pivotY = 0.4;
    a.sound('whoosh');
    await K.faceDir(a, s, dir, 120);
    // копьё наперевес — почти горизонтально (доска видна сверху: «вверх по доске» — это вдаль, а не в небо)
    const low = K.aim(s, d.x, d.y * 0.35, 0.22);
    // конь встаёт на дыбы, всадник опускает копьё и пригибается
    K.pose(a, s, { mount: { r: 0.22 }, mhead: { r: 0.25 }, m1: { r: 0.7 }, m2: { r: 0.45 }, body: { r: -0.1 } }, 300, 'inOutQuad')
      .then(() => K.pose(a, s, { mount: { r: 0 }, mhead: { r: -0.15 }, m1: { r: 0 }, m2: { r: 0 }, body: { r: -0.14 }, head: { r: -0.08 } }, 200, 'inQuad'));
    await a.tween(300, e => { s.rot = -dir * 0.08 * Math.sin(PI * e); const k = a.ease.inOutQuad(e); w.set(low * k, -0.3 * k); });
    const x0 = s.x, y0 = s.y;
    const total = Math.hypot(a.to.x - x0, a.to.y - y0) || 1;
    const vd = Math.hypot(v.x - x0, v.y - y0);
    const hitAt = Math.max(0.05, (vd - S * 0.42) / total);
    const steps = Math.max(2, Math.round(total / (S * 0.45)));
    let struck = false, flight = null;
    await a.tween(Math.max(420, total / S * 200), (e, t) => {
      s.x = x0 + (a.to.x - x0) * e; s.y = y0 + (a.to.y - y0) * e;
      s.z = Math.abs(Math.sin(PI * t * steps)) * 6 * u;
      s.rot = dir * 0.05 * Math.sin(PI * t * steps * 2);
      if (Math.random() < 0.3) K.dust(a, s.x - d.x * S * 0.3, s.y + S * 0.33, { count: 1, speed: 20, size: 5 });
      if (!struck && e >= hitAt) {
        struck = true;
        K.pose(a, s, { body: { r: -0.26 }, armF: { r: -0.1 } }, 70, 'outQuad');
        a.sound('hit'); a.sound('clang');
        K.hit(a, v.x - d.x * S * 0.15, v.y - S * 0.08, dir, { shake: 7, count: 22, power: 1.7 });
        a.decal('slash', a.victimAt.x, a.victimAt.y, { n: 3, r: 0.42, angle: Math.atan2(d.y, d.x) });
        v.tint = '#ffffff'; v.tintAmount = 0.7;
        flight = K.launch(a, v, { dx: d.x * 1.5, dy: d.y * 1.5, h: 1.1, spin: dir * 9, ms: 760 })
          .then(() => { K.dust(a, v.x, v.y + S * 0.3, { count: 10 }); a.sound('thud'); });
      }
    }, 'inQuad');
    s.z = 0;
    K.dust(a, s.x, s.y + S * 0.33, { count: 10, speed: 60 });
    // осаживает коня: тот приседает на задние ноги и вскидывает голову
    K.pose(a, s, { mount: { r: 0.16 }, mhead: { r: 0.3 }, m1: { r: 0.5 }, m3: { r: -0.4 }, body: { r: 0.06 }, head: { r: 0.06 } }, 200, 'outQuad')
      .then(() => K.pose(a, s, { mount: { r: 0 }, mhead: { r: 0 }, m1: { r: 0 }, m3: { r: 0 }, body: { r: 0 }, head: { r: 0 } }, 260, 'inOutQuad'));
    await a.tween(320, e => { s.rot = -dir * 0.1 * Math.sin(PI * e); w.set(low * (1 - e), -0.3 * (1 - e)); }, 'outQuad');
    s.rot = 0; s.pivotY = 0;
    if (flight) await flight;
    w.off();
    await K.unface(a, s, 200);
  }

  // ЖРЕЦ: печать на земле и столп небесного света; жертва растворяется в сиянии.
  async function priestCapture(a) {
    const s = a.attacker, v = a.victim, u = a.unit, S = a.size;
    let gl = 0, seal = 0, spin = 0;
    const offG = K.attach(a, s, c => glow(c, -0.205, -0.33, 0.17 + 0.02 * Math.sin(a.scene.time / 70), '#ffe08a', gl), { bone: 'handF' });
    a.sound('bell');
    // воздевает посох и раскрывает книгу к небу
    K.pose(a, s, { armF: { r: 1.15 }, handF: { r: -1.05 }, armB: { r: -0.9 }, head: { r: 0.16 }, body: { r: 0.04 } }, 420, 'outBack');
    await a.tween(420, e => { gl = e; s.z = e * 5 * u; }, 'outQuad');
    const offSeal = a.layer(ctx => {
      if (seal <= 0) return;
      spin += 0.02;
      ctx.translate(v.x, v.y + S * 0.33); ctx.scale(1, 0.36);
      ctx.globalAlpha = seal;
      ctx.shadowColor = '#ffd76a'; ctx.shadowBlur = 10 * u;
      ctx.strokeStyle = 'rgba(255,224,130,0.95)'; ctx.lineWidth = 2.5 * u;
      const R = S * 0.46;
      ctx.beginPath(); ctx.arc(0, 0, R, 0, PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, R * 0.8, 0, PI * 2); ctx.stroke();
      ctx.rotate(spin);
      for (const off0 of [0, PI / 4]) {
        ctx.beginPath();
        for (let i = 0; i <= 4; i++) { const an = off0 + i * PI / 2; const px = Math.cos(an) * R * 0.8, py = Math.sin(an) * R * 0.8; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
        ctx.stroke();
      }
    }, 'under');
    await a.tween(280, e => { seal = e; });
    a.sound('zap'); a.sound('magic');
    a.tremble(v, 800, 1.2);
    v.tint = '#fff1b8';
    const top = -S;
    await a.effect(820, (ctx, t) => {
      const grow = Math.min(1, t * 5);
      const bottom = a.lerp(top, v.y + S * 0.35, a.ease.outQuad(grow));
      const w = S * 0.3 * (t < 0.75 ? 1 : 1 - (t - 0.75) / 0.25) * (0.92 + 0.08 * Math.sin(t * 70));
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createLinearGradient(v.x - w, 0, v.x + w, 0);
      g.addColorStop(0, 'rgba(255,220,120,0)'); g.addColorStop(0.3, 'rgba(255,220,120,0.5)');
      g.addColorStop(0.5, 'rgba(255,255,235,0.95)'); g.addColorStop(0.7, 'rgba(255,220,120,0.5)'); g.addColorStop(1, 'rgba(255,220,120,0)');
      ctx.fillStyle = g;
      ctx.fillRect(v.x - w, top, w * 2, bottom - top);
      glow(ctx, v.x, bottom - S * 0.08, S * 0.45 * grow, '#ffe9a0', 0.7);
      v.tintAmount = Math.min(0.9, t * 1.6);
      v.z = a.ease.outQuad(t) * S * 0.12;
      if (Math.random() < 0.7) a.emit({ x: v.x + a.rand(-0.25, 0.25) * S, y: v.y + S * 0.3, vy: -a.rand(60, 140) * u, size: a.rand(1.5, 2.5) * u, color: '#fff3c0', shape: 'glow', blend: 'lighter', life: 600 });
    });
    a.flash('#fff6d0', 200, 0.45);
    K.pose(a, s, { armF: { r: 0 }, handF: { r: 0 }, armB: { r: 0 }, head: { r: 0 }, body: { r: 0 } }, 420, 'inOutQuad');
    a.impact(v.x, v.y - S * 0.1, { power: 1.2, dir: PI / 2, color: '#fff3c0' });
    a.decal('rune', a.victimAt.x, a.victimAt.y, { color: '#ffd76a' });
    a.sound('shatter');
    const dis = a.dissolve(v, { colors: ['#fff6cf', '#ffe08a', '#ffffff'], shape: 'glow', blend: 'lighter', speed: 100, gravity: -110, life: 1000, sweep: 'up', sweepMs: 320, step: 3.6 });
    a.tween(420, e => { seal = 1 - e; gl = 1 - e; });
    await a.wait(200);
    await K.finish(a, { hop: 2 });
    offSeal(); offG();
    await dis;
  }

  // СТОРОЖЕВАЯ БАШНЯ: залп стрел с галереи; жертва падает, утыканная стрелами.
  async function towerCapture(a) {
    const s = a.attacker, v = a.victim, S = a.size;
    const arrows = [], stuck = [];
    const offA = a.layer(ctx => {
      for (const ar of arrows) {
        if (!ar.on) continue;
        ctx.save(); ctx.translate(ar.x, ar.y); ctx.rotate(ar.ang); ctx.scale(S, S); W.arrow(ctx, 0.24); ctx.restore();
      }
    });
    const offS = K.attach(a, v, c => {
      for (const st of stuck) { c.save(); c.translate(st.x, st.y); c.rotate(st.ang); W.arrow(c, 0.2, { head: false }); c.restore(); }
    });
    a.sound('click');
    a.tremble(v, 1100, 0.8);
    const jobs = [];
    for (let i = 0; i < 5; i++) {
      const p0 = K.world(a, s, a.rand(-0.14, 0.14), -0.16, 'roof');
      if (s.puppet) { s.puppet.kick('roof', a.rand(-0.004, 0.004)); s.puppet.hit(PI / 2, 0.35); }
      const tx = v.x + a.rand(-0.1, 0.1) * S, ty = v.y + a.rand(-0.2, 0.08) * S;
      const dd = Math.hypot(tx - p0.x, ty - p0.y);
      const h = S * 0.9 + dd * 0.3;
      const ar = { x: p0.x, y: p0.y, ang: -PI / 2, on: true };
      arrows.push(ar);
      a.sound('arrow');
      jobs.push(a.tween(420 + dd / S * 90, (e, t) => {
        const px = a.lerp(p0.x, tx, t), py = a.lerp(p0.y, ty, t) - Math.sin(PI * t) * h;
        if (t > 0) ar.ang = Math.atan2(py - ar.y, px - ar.x);
        ar.x = px; ar.y = py;
      }, 'linear').then(() => {
        ar.on = false;
        const lp = K.local(a, v, tx + Math.cos(ar.ang) * S * 0.04, ty + Math.sin(ar.ang) * S * 0.04);
        stuck.push({ x: lp.x, y: lp.y, ang: ar.ang - v.rot });
        a.sound('hit');
        v.tint = '#ffffff'; v.tintAmount = 0.6;
        a.tween(160, e => { v.tintAmount = 0.6 * (1 - e); });
        a.burst(tx, ty, { count: 5, colors: ['#9a6c3c', '#e9e4d8'], shape: 'square', speed: 90, size: 2, life: 400, gravity: 400 });
        a.impact(tx, ty, { power: 0.4, lines: false, dir: ar.ang });
      }));
      await a.wait(120);
    }
    await a.all(jobs);
    a.decal('arrows', a.victimAt.x, a.victimAt.y, { n: 5, color: '#e9e4d8' });
    await a.wait(150);
    await K.knockBack(a, v, K.dirSign(a, s, v.x), { dist: 0.25, ms: 700 });
    offS(); offA();
    a.sound('thud');
    const trail = a.layer(() => { if (Math.random() < 0.35) K.dust(a, s.x, s.y + S * 0.33, { count: 1, speed: 25, size: 6 }); });
    await K.walk(a, s, a.to.x, a.to.y, { hop: 0, waddle: 0.035, speed: 0.8 });
    trail();
  }

  // ЧАРОДЕЙКА: поток искр, вихрь звёзд — и жертва превращается в лягушку.
  async function sorceressCapture(a) {
    const s = a.attacker, v = a.victim, u = a.unit, S = a.size;
    const dir = K.dirSign(a, s, v.x);
    await K.faceDir(a, s, dir);
    a.sound('magic');
    // вскидывает руку со сферой в сторону жертвы, посох — назад
    const pp = s.puppet;
    if (pp) {
      const tl = K.local(a, s, v.x, v.y - S * 0.1);
      const aim = pp.aimAt('armF', [-0.21, -0.2], tl.x, tl.y);
      await pp.to({ armF: { r: aim }, armB: { r: -0.35 }, body: { r: -0.08 }, head: { r: -0.06 } }, 240, 'outBack');
    }
    const p0 = K.world(a, s, -0.21, -0.2, 'armF');
    const vx = v.x, vy = v.y - S * 0.1;
    const nl = Math.hypot(vx - p0.x, vy - p0.y) || 1;
    const nx = -(vy - p0.y) / nl, ny = (vx - p0.x) / nl;
    await a.tween(560, e => {
      for (let k = 0; k < 3; k++) {
        const tt = Math.max(0, e - k * 0.04);
        const w = Math.sin(tt * PI * 3 + k * 2) * S * 0.18 * Math.sin(PI * tt);
        a.emit({
          x: a.lerp(p0.x, vx, tt) + nx * w, y: a.lerp(p0.y, vy, tt) + ny * w,
          vx: a.rand(-20, 20) * u, vy: a.rand(-20, 20) * u, size: a.rand(2, 3.5) * u,
          color: a.pick(['#ff8ad8', '#9fe8ff', '#ffffff', '#c58cff']), shape: k ? 'glow' : 'star', blend: 'lighter', life: 450, rot: Math.random() * 6, vr: 6
        });
      }
    }, 'inOutSine');
    a.sound('spark');
    K.pose(a, s, { armF: { r: 0.9 }, handF: { r: -0.6 }, armB: { r: -0.2 }, body: { r: 0.05 }, head: { r: 0.12 } }, 500, 'inOutQuad');
    const vs = Math.sign(v.sx) || 1;
    v.tint = '#ff8ad8';
    let ringA = 0;
    const offRing = a.layer(ctx => {
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 8; i++) {
        const an = a.scene.time / 160 + i * PI / 4;
        const x = v.x + Math.cos(an) * S * 0.38, y = v.y - S * 0.05 + Math.sin(an) * S * 0.14;
        glow(ctx, x, y, 10 * u, i % 2 ? '#ff8ad8' : '#9fe8ff', ringA);
        ctx.globalAlpha = ringA; ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(x, y, 2 * u, 0, PI * 2); ctx.fill();
      }
    });
    await a.tween(700, (e, t) => {
      ringA = Math.min(1, t * 3);
      v.sx = vs * Math.cos(t * t * PI * 10);
      v.tintAmount = 0.75 * t;
      v.z = Math.sin(PI * t) * S * 0.1;
    }, 'linear');
    a.sound('puff'); a.sound('magic');
    a.impact(v.x, v.y - S * 0.1, { power: 1, dir: null, target: null, color: '#ffd6f2' });
    a.decal('stars', a.victimAt.x, a.victimAt.y, { color: '#ff9ce0' });
    a.smoke(v.x, v.y - S * 0.05, { count: 18, speed: 110, size: 12, life: 900, gravity: -20, colors: ['rgba(255,210,240,0.75)', 'rgba(255,255,255,0.8)', 'rgba(200,170,255,0.7)'] });
    a.burst(v.x, v.y - S * 0.1, { count: 14, colors: ['#ff8ad8', '#9fe8ff', '#ffffff'], shape: 'star', blend: 'lighter', speed: 200, size: 4, life: 700, spin: 8 });
    offRing();
    const crowned = v.type === 'q' || v.type === 'k';
    v.visible = false;
    const frog = a.addSprite({ x: v.x, y: v.y, layer: 1, scale: 0.2, blink: false, draw: (ctx, S2, f) => { ctx.scale(S2, S2); drawFrog(ctx, f.blink, crowned); } });
    await a.animate(frog, { scale: 1 }, 280, 'outBack');
    frog.blink = true; await a.wait(130); frog.blink = false;
    a.sound('croak');
    a.emit({ x: frog.x, y: frog.y - S * 0.25, vy: -28 * u, shape: 'text', text: LC.t ? LC.t('fx.croak') : 'Ква!', size: 12 * u, color: '#ffffff', life: 900, fadeStart: 0.6 });
    K.pose(a, s, { armF: { r: 0 }, handF: { r: 0 }, armB: { r: 0 }, body: { r: 0 }, head: { r: -0.1 } }, 300, 'inOutQuad');
    await a.wait(300);
    // упрыгивает прочь от чародейки (вдоль края — если впереди край доски)
    let hx = frog.x >= s.x ? 1 : -1, hy = 0;
    if (frog.x + hx * S * 1.3 > S * 8 || frog.x + hx * S * 1.3 < 0) { hx = 0; hy = frog.y > S * 4 ? -1 : 1; }
    const hops = (async () => {
      for (let i = 0; i < 3; i++) {
        frog.sy = 0.8; await a.wait(60); frog.sy = 1.1;
        await a.moveTo(frog, frog.x + hx * S * 0.42 + a.rand(-0.05, 0.05) * S, frog.y + hy * S * 0.42 + a.rand(-0.05, 0.05) * S, 260, 'linear', { arc: S * 0.28 });
        frog.sy = 1;
        if (i === 2) await a.animate(frog, { alpha: 0 }, 220);
      }
      a.removeSprite(frog);
    })();
    await K.finish(a, { hop: 2 });
    await hops;
  }

  // КОРОЛЬ: прыжок с молотом над головой; удар сминает и раскалывает жертву.
  async function kingCapture(a) {
    const s = a.attacker, v = a.victim, S = a.size;
    const w = K.wield(a, s, { rest: -0.12, draw: (c, ang) => { c.save(); c.translate(-0.225, 0.1); c.rotate(ang); W.hammer(c, 0.42); c.restore(); P.hand(c, GAUNT, -0.225, 0.1, 0.034); } });
    const st = K.stand(a, 0.5), dir = st.dir;
    await K.faceDir(a, s, dir);
    s.pivotY = 0.4;
    // присед: молот назад, свободная рука — для равновесия
    K.pose(a, s, { body: { r: -0.12 }, armB: { r: -0.6 }, legF: { r: 0.25 }, legB: { r: -0.2 } }, 220, 'outQuad');
    await a.all(a.animate(s, { sy: 0.86 }, 220, 'outQuad'), a.tween(220, e => { w.set(a.lerp(-0.12, 0.55, e), a.lerp(0, -0.5, e)); }));
    K.pose(a, s, { body: { r: 0.12 }, head: { r: 0.12 }, armB: { r: -1.1 }, legF: { r: 0 }, legB: { r: 0 } }, 300, 'outQuad');
    a.sound('whoosh');
    const x0 = s.x, y0 = s.y;
    const dist = Math.hypot(st.x - x0, st.y - y0);
    const peak = Math.min(S * 0.8 + dist * 0.2, Math.max(S * 0.4, Math.min(y0, st.y) - S * 0.2));
    let slam = false;
    await a.tween(Math.max(440, 300 + dist / S * 90), (e, t) => {
      s.x = a.lerp(x0, st.x, e); s.y = a.lerp(y0, st.y, e);
      s.z = Math.sin(PI * t) * peak;
      s.sy = t < 0.2 ? a.lerp(0.86, 1.1, t / 0.2) : a.lerp(1.1, 1, (t - 0.2) / 0.8);
      if (t < 0.72) { const k = a.ease.outQuad(t / 0.72); w.set(a.lerp(0.55, 2.6, k), a.lerp(-0.5, 2.75, k)); }
      else { const k = a.ease.inQuad((t - 0.72) / 0.28); w.set(a.lerp(2.6, -1.05, k), a.lerp(2.75, 1.0, k)); }
      if (t > 0.72 && !slam) { slam = true; K.pose(a, s, { body: { r: -0.26 }, head: { r: -0.14 }, armB: { r: 0.4 } }, 120, 'inQuad'); }
    }, 'inOutSine');
    s.z = 0;
    a.sound('boom'); a.sound('clang');
    a.impact(v.x, v.y - S * 0.1, { power: 2, shake: 11, dir: PI / 2 });
    a.decal('crack', a.victimAt.x, a.victimAt.y, { r: 0.52 });
    a.flash('#fff3c4', 160, 0.4);
    const gy = v.y + S * 0.33;
    a.ring(v.x, gy, { flat: true, to: 72, color: 'rgba(255,214,110,0.95)', width: 6, ms: 520, layer: 'under' });
    a.ring(v.x, gy, { flat: true, to: 46, color: 'rgba(255,255,255,0.9)', width: 4, ms: 360, layer: 'under' });
    a.burst(v.x, v.y - S * 0.15, { count: 20, colors: ['#fff6d0', '#ffd76a', '#ffffff'], shape: 'star', blend: 'lighter', speed: 260, size: 4, life: 700, spin: 6 });
    a.burst(v.x, gy, { count: 14, colors: ['#8a7a66', '#6b5d4d', '#a39480'], shape: 'square', speed: 230, size: 4, life: 900, gravity: 900, angle: -PI / 2, spread: 2.2, floor: gy + S * 0.05, spin: 8 });
    const vy0 = v.y, vs = Math.sign(v.sx) || 1;
    await a.all(
      a.tween(110, e => { v.sy = a.lerp(1, 0.42, e); v.sx = vs * a.lerp(1, 1.3, e); v.y = vy0 + S * 0.4 * (1 - v.sy); w.set(a.lerp(-1.05, -1.35, e), a.lerp(1.0, 0.8, e)); }, 'outQuad'),
      a.animate(s, { sy: 0.9 }, 110)
    );
    a.sound('shatter');
    const shp = a.shatter(v, { grid: 4, force: 280, upward: 260, from: { x: v.x, y: v.y + S * 0.1 } });
    await a.animate(s, { sy: 1 }, 160, 'outBack');
    await a.wait(150);
    K.pose(a, s, { body: { r: 0 }, head: { r: 0 }, armB: { r: 0 } }, 300, 'inOutQuad');
    await a.tween(300, e => { w.set(a.lerp(-1.35, -0.12, e), a.lerp(0.8, 0, e)); }, 'inOutQuad');
    s.pivotY = 0;
    w.off();
    await K.finish(a);
    await shp;
  }

  K.faction({
    id: 'humans',
    name: 'Люди',
    trim: BLUE,
    units: {
      p: {
        name: 'Пехотинец', scale: 0.88, draw: footman,
        rig: { grip: -0.12, bones: { legF: [-0.052, 0.17], legB: [0.052, 0.17], body: [0, 0.15], head: [0, -0.08], armF: [-0.15, -0.03], handF: [-0.2, 0.07], armB: [0.15, -0.04] } }
      },
      n: {
        name: 'Рыцарь', draw: knight,
        rig: { bones: { mount: [0.12, 0.2], m1: [-0.1025, 0.22], m2: [-0.0175, 0.22], m3: [0.2375, 0.22], mhead: [0.09, 0.19], body: [0.15, 0.08], head: [0.14, -0.2], armF: [0.2, -0.15], handF: [0.27, 0.04] } }
      },
      b: {
        name: 'Жрец', draw: priest,
        rig: { bones: { body: [0, 0.34], head: [0, -0.08], armF: [-0.12, -0.04], handF: [-0.205, 0.065], armB: [0.12, -0.04] } }
      },
      r: {
        name: 'Башня', draw: tower,
        rig: { gait: 'heavy', jiggle: { roof: 1 }, bones: { body: [0, 0.34], roof: [0, -0.19] } }
      },
      q: {
        name: 'Чародейка', draw: sorceress,
        rig: { bones: { body: [0, 0.34], head: [0, -0.09], armF: [-0.11, -0.04], handF: [-0.205, -0.145], armB: [0.11, -0.04], handB: [0.2, 0.065] } }
      },
      k: {
        name: 'Король', draw: king,
        rig: { grip: -0.12, bones: { legF: [-0.052, 0.17], legB: [0.052, 0.17], body: [0, 0.15], head: [0, -0.085], armF: [-0.16, -0.04], handF: [-0.225, 0.1], armB: [0.16, -0.04] } }
      }
    },
    captures: { p: footmanCapture, n: knightCapture, b: priestCapture, r: towerCapture, q: sorceressCapture, k: kingCapture }
  });
  K.drawFrog = drawFrog;
})(typeof window !== 'undefined' ? window : globalThis);
