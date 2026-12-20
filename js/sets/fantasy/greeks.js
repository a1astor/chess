/* ==========================================================================
 *  Фракция «Греция» — мрамор, лазурь, бронза и золото (LC.Fantasy.Myth — общие детали).
 *    Пешка  — гоплит: рядом встают призрачные бойцы фаланги, и все бьют копьями разом
 *    Конь   — Пегас: взмывает в небо и падает на жертву копытами
 *    Слон   — оракул: из чаши выползает дымный Пифон и проглатывает жертву
 *    Ладья  — храм: с неба рушится мраморная колонна
 *    Ферзь  — Афина: сова слепит жертву, щит с Горгоной обращает её в камень, копьё разбивает
 *    Король — Зевс: грозовая туча и молния; при мате он каменеет и остаётся статуей
 * ========================================================================== */
(function (root) {
  'use strict';
  const LC = root.LC, K = LC.Fantasy, M = K.Myth;
  const { sh, paint, stroke, glow, part: P, PI, OUT, at, tone, rgba } = K;
  const C = M.C;

  /* ------------------------------ Рисунки ------------------------------ */
  /** Гребень шлема из конского волоса: дуга над куполом от лба (слева) к затылку (справа). */
  function crest(c, x, y, k) {
    const b = q => {
      q.moveTo(x - 0.085 * k, y + 0.012 * k); q.bezierCurveTo(x - 0.09 * k, y - 0.13 * k, x + 0.06 * k, y - 0.165 * k, x + 0.135 * k, y - 0.06 * k);
      q.bezierCurveTo(x + 0.175 * k, y - 0.005 * k, x + 0.165 * k, y + 0.07 * k, x + 0.15 * k, y + 0.125 * k); q.quadraticCurveTo(x + 0.125 * k, y + 0.09 * k, x + 0.1 * k, y + 0.095 * k);
      q.bezierCurveTo(x + 0.11 * k, y + 0.02 * k, x + 0.06 * k, y - 0.045 * k, x - 0.005 * k, y - 0.035 * k); q.quadraticCurveTo(x - 0.06 * k, y - 0.03 * k, x - 0.085 * k, y + 0.012 * k); q.closePath();
    };
    paint(c, C.RED, b, { lw: 0.014, mat: 'hair' });
    c.save(); c.beginPath(); b(c); c.clip();
    stroke(c, 'rgba(70,10,8,0.5)', 0.006, q => { for (let i = 0; i < 8; i++) { const a = -2.75 + i * 0.4; q.moveTo(x + 0.02 * k + Math.cos(a) * 0.05 * k, y + 0.05 * k + Math.sin(a) * 0.07 * k); q.lineTo(x + 0.02 * k + Math.cos(a) * 0.19 * k, y + 0.05 * k + Math.sin(a) * 0.23 * k); } });
    c.restore();
  }

  function hoplite(c, o) {
    P.legs(c, C.SKIN, C.SANDAL, {
      extra(g, x0, x1) {
        const m = (x0 + x1) / 2;
        paint(g, C.BRONZE, q => { q.moveTo(x0 - 0.005, 0.212); q.quadraticCurveTo(m, 0.182, x1 + 0.005, 0.212); q.lineTo(x1, 0.3); q.quadraticCurveTo(m, 0.314, x0, 0.3); q.closePath(); }, { lw: 0.011 });
        stroke(g, 'rgba(255,240,205,0.75)', 0.005, q => sh.line(q, [m - 0.006, 0.212, m - 0.006, 0.292]));
      }
    });
    at('body');
    paint(c, C.RED, q => sh.skirt(q, 0.118, 0.158, 0.09, 0.258));
    // птеруги — кожаные полосы с бронзовыми бляхами
    for (const i of [-2, 2, -1, 1, 0]) {
      const x0 = i * 0.043, x1 = i * 0.054;
      paint(c, C.STRAP, q => sh.poly(q, [x0 - 0.019, 0.1, x0 + 0.019, 0.1, x1 + 0.021, 0.212, x1 - 0.021, 0.212]), { lw: 0.01 });
      K.rivet(c, x1, 0.196, 0.009, C.GOLD);
    }
    // панцирь с рельефом мышц
    const cu = q => sh.torso(q, 0.15, 0.115, -0.078, 0.125);
    paint(c, C.BRONZE, cu);
    c.save(); c.beginPath(); cu(c); c.clip();
    const mus = q => { q.moveTo(-0.105, -0.01); q.quadraticCurveTo(-0.055, 0.035, 0, 0.004); q.quadraticCurveTo(0.055, 0.035, 0.105, -0.01); q.moveTo(0, -0.055); q.lineTo(0, 0.1); q.moveTo(-0.055, 0.062); q.quadraticCurveTo(0, 0.075, 0.055, 0.062); };
    stroke(c, 'rgba(84,46,10,0.55)', 0.009, mus);
    c.translate(-0.003, 0.007); stroke(c, 'rgba(255,238,196,0.65)', 0.005, mus);
    c.restore();
    P.belt(c, C.RED, 0.112, 0.12, C.GOLD);
    at('handF', 'weapon');
    if (!o.bare) { c.save(); c.translate(-0.2, 0.07); c.rotate(-0.06); M.spear(c, 0.52, 0.24); c.restore(); }
    at('armF');
    P.arm(c, C.SKIN, -0.15, -0.03, -0.2, 0.065, 0.052);
    K.limb(c, C.BRONZE, 0.058, [-0.184, 0.034, -0.194, 0.052]);
    P.hand(c, C.SKIN, -0.2, 0.07);
    at('body');
    P.pauldron(c, C.BRONZE, -0.148, -0.05, 0.058);
    P.pauldron(c, C.BRONZE, 0.148, -0.05, 0.058);
    at('head');
    P.head(c, C.SKIN, 0, -0.155, 0.083);
    M.face(c, 0, -0.158, 0.083, { brow: 0.9 });
    stroke(c, 'rgba(120,50,36,0.85)', 0.007, q => { q.moveTo(-0.02, -0.093); q.quadraticCurveTo(0, -0.098, 0.02, -0.093); });
    crest(c, 0, -0.262, 1);
    // коринфский шлем: купол, нащёчники и наносник
    const helm = q => {
      q.moveTo(-0.096, -0.066); q.quadraticCurveTo(-0.11, -0.12, -0.103, -0.17); q.arc(0, -0.17, 0.103, PI, 0); q.quadraticCurveTo(0.11, -0.12, 0.096, -0.066);
      q.quadraticCurveTo(0.06, -0.068, 0.04, -0.084); q.quadraticCurveTo(0.044, -0.112, 0.067, -0.122); q.quadraticCurveTo(0.078, -0.165, 0.04, -0.168); q.lineTo(0.013, -0.163); q.lineTo(0.01, -0.108);
      q.lineTo(-0.01, -0.108); q.lineTo(-0.013, -0.163); q.lineTo(-0.04, -0.168); q.quadraticCurveTo(-0.078, -0.165, -0.067, -0.122); q.quadraticCurveTo(-0.044, -0.112, -0.04, -0.084); q.quadraticCurveTo(-0.06, -0.068, -0.096, -0.066); q.closePath();
    };
    paint(c, C.BRONZE, helm);
    stroke(c, 'rgba(84,46,10,0.6)', 0.008, q => { q.moveTo(-0.09, -0.188); q.quadraticCurveTo(0, -0.222, 0.09, -0.188); });
    stroke(c, 'rgba(255,240,205,0.8)', 0.005, q => { q.moveTo(-0.09, -0.195); q.quadraticCurveTo(0, -0.229, 0.09, -0.195); });
    at('armB', 'shield');
    M.hoplon(c, 0.165, 0.075, 0.128, C.BLUE, g => {
      paint(g, C.ROBE, q => sh.poly(q, [0, -0.068, 0.062, 0.062, 0.034, 0.062, 0, -0.014, -0.034, 0.062, -0.062, 0.062]), { lw: 0.01, tex: false });
    });
  }

  /* Пегас */
  function pegasus(c) {
    at('wingB');
    c.save(); c.translate(0.02, 0.07); c.rotate(-0.28); M.wing(c, 0.4, { col: C.WINGD, cover: '#cfdceb', n: 6 }); c.restore();
    at('tail');
    paint(c, C.MANE, q => { q.moveTo(0.285, 0.13); q.bezierCurveTo(0.39, 0.08, 0.44, 0.17, 0.41, 0.31); q.quadraticCurveTo(0.385, 0.26, 0.37, 0.3); q.quadraticCurveTo(0.36, 0.24, 0.335, 0.27); q.quadraticCurveTo(0.33, 0.2, 0.28, 0.2); q.closePath(); }, { lw: 0.013 });
    at('mount');
    paint(c, C.HORSE, q => sh.ell(q, 0.11, 0.175, 0.2, 0.105));
    [['m1', -0.13], ['m2', -0.045], ['m3', 0.205]].forEach(([b, x]) => {
      at(b);
      paint(c, C.HORSE, q => sh.rrect(q, x, 0.19, x + 0.055, 0.335, 0.02));
      paint(c, C.GOLD, q => sh.rrect(q, x - 0.005, 0.312, x + 0.06, 0.347, 0.008), { lw: 0.011 });
      // крылышко у копыта
      paint(c, C.WING, q => { q.moveTo(x + 0.042, 0.322); q.quadraticCurveTo(x + 0.08, 0.31, x + 0.092, 0.276); q.quadraticCurveTo(x + 0.062, 0.28, x + 0.044, 0.296); q.closePath(); }, { lw: 0.008, tex: false });
    });
    at('mhead');
    const neck = q => {
      q.moveTo(0.1, 0.245); q.bezierCurveTo(0.17, 0.06, 0.09, -0.17, -0.04, -0.25); q.lineTo(-0.09, -0.265);
      q.bezierCurveTo(-0.17, -0.24, -0.26, -0.12, -0.31, -0.03); q.quadraticCurveTo(-0.335, 0.035, -0.27, 0.05);
      q.bezierCurveTo(-0.21, 0.065, -0.15, 0.025, -0.09, 0.035); q.bezierCurveTo(-0.14, 0.1, -0.185, 0.15, -0.165, 0.215); q.quadraticCurveTo(-0.14, 0.28, -0.03, 0.282); q.quadraticCurveTo(0.06, 0.28, 0.1, 0.245); q.closePath();
    };
    paint(c, C.HORSE, neck);
    const mk = K.vis(c, 50, 95);
    if (mk) stroke(c, `rgba(110,120,145,${0.4 * mk})`, 0.007, q => { q.moveTo(-0.13, -0.11); q.quadraticCurveTo(-0.05, -0.06, -0.085, 0.02); });
    // грива волнами, развевается назад
    paint(c, C.MANE, q => {
      q.moveTo(-0.075, -0.255); q.bezierCurveTo(-0.02, -0.33, 0.06, -0.27, 0.08, -0.2); q.quadraticCurveTo(0.12, -0.22, 0.15, -0.18); q.quadraticCurveTo(0.12, -0.17, 0.125, -0.13);
      q.quadraticCurveTo(0.17, -0.13, 0.19, -0.08); q.quadraticCurveTo(0.15, -0.08, 0.145, -0.04); q.quadraticCurveTo(0.18, -0.02, 0.18, 0.04); q.quadraticCurveTo(0.14, 0.02, 0.12, 0.06);
      q.bezierCurveTo(0.1, -0.06, 0.06, -0.17, -0.04, -0.225); q.quadraticCurveTo(-0.07, -0.2, -0.1, -0.2); q.quadraticCurveTo(-0.07, -0.225, -0.075, -0.255); q.closePath();
    }, { lw: 0.013 });
    stroke(c, 'rgba(90,115,150,0.55)', 0.006, q => { q.moveTo(-0.04, -0.262); q.bezierCurveTo(0.03, -0.24, 0.08, -0.15, 0.105, -0.06); q.moveTo(0.05, -0.225); q.quadraticCurveTo(0.1, -0.16, 0.115, -0.1); });
    // ухо
    paint(c, C.HORSE, q => { q.moveTo(-0.098, -0.25); q.quadraticCurveTo(-0.09, -0.32, -0.04, -0.37); q.quadraticCurveTo(-0.012, -0.31, -0.028, -0.236); q.quadraticCurveTo(-0.06, -0.225, -0.098, -0.25); q.closePath(); }, { lw: 0.014 });
    paint(c, '#e8b7b0', q => { q.moveTo(-0.074, -0.256); q.quadraticCurveTo(-0.07, -0.305, -0.045, -0.336); q.quadraticCurveTo(-0.034, -0.3, -0.045, -0.25); q.closePath(); }, { line: false, tex: false, mat: 'skin' });
    // глаз, ноздря, рот
    c.fillStyle = OUT; c.beginPath(); sh.ell(c, -0.095, -0.165, 0.02, 0.0155, -0.4); c.fill();
    c.fillStyle = '#3c78c8'; c.beginPath(); sh.ell(c, -0.097, -0.164, 0.013, 0.01, -0.4); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.95)'; c.beginPath(); sh.circle(c, -0.102, -0.17, 0.0055); c.fill();
    stroke(c, 'rgba(60,60,80,0.7)', 0.006, q => { q.moveTo(-0.118, -0.168); q.quadraticCurveTo(-0.098, -0.192, -0.073, -0.174); });
    paint(c, '#6a6f80', q => { q.moveTo(-0.303, -0.004); q.quadraticCurveTo(-0.284, -0.01, -0.28, 0.01); q.quadraticCurveTo(-0.29, 0.02, -0.303, 0.012); q.closePath(); }, { lw: 0.005 });
    stroke(c, 'rgba(80,80,100,0.7)', 0.006, q => { q.moveTo(-0.318, 0.03); q.quadraticCurveTo(-0.29, 0.038, -0.258, 0.034); });
    // золотая уздечка
    const bri = q => { q.moveTo(-0.05, -0.245); q.quadraticCurveTo(-0.11, -0.12, -0.105, 0.028); q.moveTo(-0.256, -0.1); q.quadraticCurveTo(-0.2, -0.05, -0.112, -0.05); q.moveTo(-0.2, -0.165); q.quadraticCurveTo(-0.14, -0.14, -0.088, -0.135); };
    stroke(c, OUT, 0.026, bri); stroke(c, C.GOLD, 0.014, bri);
    K.rivet(c, -0.112, -0.05, 0.013, C.GOLD);
    // нагрудник с лазуритом
    const col = q => { q.moveTo(-0.163, 0.145); q.quadraticCurveTo(-0.04, 0.23, 0.128, 0.14); };
    stroke(c, OUT, 0.04, col); stroke(c, C.GOLD, 0.025, col);
    stroke(c, 'rgba(255,246,214,0.75)', 0.006, q => { q.moveTo(-0.158, 0.14); q.quadraticCurveTo(-0.04, 0.223, 0.12, 0.135); });
    paint(c, C.BLUE, q => sh.circle(q, -0.035, 0.192, 0.026), { lw: 0.012, mat: 'varnish' });
    at('wing');
    c.save(); c.translate(0.085, 0.1); M.wing(c, 0.45); c.restore();
  }

  function oracle(c, o) {
    at('body');
    // покрывало за плечами
    paint(c, C.SKY, q => { q.moveTo(-0.06, -0.16); q.bezierCurveTo(-0.17, -0.08, -0.19, 0.1, -0.235, 0.27); q.quadraticCurveTo(0, 0.33, 0.235, 0.27); q.bezierCurveTo(0.19, 0.1, 0.17, -0.08, 0.06, -0.16); q.closePath(); });
    const robe = q => sh.robe(q, 0.125, 0.225, -0.075, 0.35);
    paint(c, C.ROBE, robe);
    M.folds(c, robe, [[-0.07, 0.1, -0.15, 0.34], [-0.03, 0.12, -0.06, 0.35], [0.03, 0.12, 0.05, 0.35], [0.07, 0.1, 0.14, 0.34]]);
    K.hem(c, robe, C.BLUE, 0.032, { clip: q => sh.rect(q, -0.4, 0.28, 0.4, 0.5) });
    M.meander(c, -0.19, 0.19, 0.318, 0.018, 13, '#f4e6b8', 0.022);
    // пояс из шнура и вырез
    K.limb(c, C.GOLD, 0.013, [-0.128, 0.083, 0, 0.1, 0.128, 0.083]);
    K.limb(c, C.GOLD, 0.009, [0.02, 0.1, 0.034, 0.17]); K.limb(c, C.GOLD, 0.009, [0.02, 0.1, 0.012, 0.185]);
    paint(c, C.SKIN, q => { q.moveTo(-0.05, -0.085); q.lineTo(0.05, -0.085); q.lineTo(0, -0.015); q.closePath(); }, { lw: 0.01 });
    for (const x of [-0.1, 0.1]) K.rivet(c, x, -0.048, 0.014, C.GOLD);
    at('armB');
    P.arm(c, C.ROBE, 0.12, -0.035, 0.185, 0.06, 0.058);
    P.cuff(c, C.ROBE, 0.15, 0.005, 0.182, 0.05, 0.058, 0.078, C.BLUE);
    M.laurel(c, [[0.195, 0.035], [0.21, -0.02], [0.22, -0.075], [0.222, -0.13], [0.215, -0.18]], 0.026);
    P.hand(c, C.SKIN, 0.19, 0.065, 0.028);
    at('handF', 'weapon');
    if (!o.bare) {
      // дым: клубы и струйка из чаши
      for (const [x, y, r, al] of [[-0.21, -0.06, 0.045, 0.5], [-0.165, -0.13, 0.052, 0.42], [-0.22, -0.2, 0.058, 0.34], [-0.17, -0.28, 0.05, 0.24], [-0.225, -0.34, 0.04, 0.16]]) K.blush(c, x, y, r * 1.5, '#9a5fd0', al * 1.3);
      stroke(c, 'rgba(150,90,205,0.75)', 0.014, q => { q.moveTo(-0.195, 0.02); q.bezierCurveTo(-0.24, -0.05, -0.14, -0.09, -0.19, -0.16); q.bezierCurveTo(-0.23, -0.22, -0.15, -0.26, -0.195, -0.33); });
      stroke(c, 'rgba(214,176,244,0.8)', 0.006, q => { q.moveTo(-0.185, 0.02); q.bezierCurveTo(-0.22, -0.05, -0.125, -0.1, -0.175, -0.17); });
    }
    paint(c, C.BRONZE, q => { q.moveTo(-0.262, 0.018); q.quadraticCurveTo(-0.258, 0.085, -0.19, 0.088); q.quadraticCurveTo(-0.122, 0.085, -0.118, 0.018); q.quadraticCurveTo(-0.19, 0.04, -0.262, 0.018); q.closePath(); }, { lw: 0.014 });
    paint(c, C.BRONZE, q => sh.poly(q, [-0.215, 0.083, -0.165, 0.083, -0.155, 0.11, -0.225, 0.11]), { lw: 0.011, tex: false });
    glow(c, -0.19, 0.018, 0.07, '#b878ee', 0.6);
    paint(c, '#7a3fb0', q => sh.ell(q, -0.19, 0.018, 0.068, 0.015), { lw: 0.01, emit: true, tex: false });
    at('armF');
    P.arm(c, C.ROBE, -0.12, -0.035, -0.17, 0.085, 0.058);
    P.cuff(c, C.ROBE, -0.14, 0.015, -0.166, 0.075, 0.058, 0.078, C.BLUE);
    at('handF');
    P.hand(c, C.SKIN, -0.178, 0.1, 0.028);
    at('head');
    // волосы из-под покрывала
    paint(c, C.BROWN, q => { for (const sg of [-1, 1]) { q.moveTo(sg * 0.05, -0.2); q.bezierCurveTo(sg * 0.12, -0.16, sg * 0.09, -0.08, sg * 0.1, -0.015); q.quadraticCurveTo(sg * 0.065, -0.02, sg * 0.055, -0.08); q.closePath(); } }, { lw: 0.012 });
    P.head(c, C.SKIN, 0, -0.14, 0.08);
    M.face(c, 0, -0.155, 0.08, { glow: '#7fdcff', brow: -0.2, browCol: '#6c4b2b', mouth: 'rgba(150,60,50,0.85)' });
    P.mitre(c, C.SKY, 0, -0.19, 0.08, 0.215, { trim: C.ROBE, band: C.GOLD, ball: C.GOLD });
    glow(c, 0, -0.203, 0.045, '#7fdcff', 0.7);
    paint(c, '#c9f1ff', q => sh.circle(q, 0, -0.203, 0.012), { lw: 0.007, tex: false, emit: true });
  }

  function temple(c) {
    at('body');
    // ступени
    paint(c, C.MARBLE, q => sh.rrect(q, -0.285, 0.302, 0.285, 0.352, 0.006));
    paint(c, C.MARBLE, q => sh.rrect(q, -0.25, 0.262, 0.25, 0.304, 0.006), { lw: 0.016 });
    stroke(c, 'rgba(120,108,88,0.5)', 0.005, q => { for (const x of [-0.17, -0.04, 0.1, 0.2]) sh.line(q, [x, 0.308, x, 0.346]); for (const x of [-0.1, 0.03, 0.15]) sh.line(q, [x, 0.268, x, 0.298]); });
    // глубина храма и алтарь с огнём
    paint(c, '#2c3a58', q => sh.rect(q, -0.208, -0.05, 0.208, 0.264), { lw: 0.012, tex: false, bevel: false });
    glow(c, 0, 0.12, 0.13, '#ffb347', 0.75);
    paint(c, C.MARBD, q => sh.poly(q, [-0.026, 0.262, 0.026, 0.262, 0.02, 0.18, -0.02, 0.18]), { lw: 0.009 });
    paint(c, C.GOLD, q => { q.moveTo(-0.034, 0.16); q.lineTo(0.034, 0.16); q.quadraticCurveTo(0.028, 0.186, 0, 0.186); q.quadraticCurveTo(-0.028, 0.186, -0.034, 0.16); q.closePath(); }, { lw: 0.009, tex: false });
    paint(c, '#ff9a2e', q => { q.moveTo(-0.022, 0.16); q.quadraticCurveTo(-0.03, 0.125, -0.006, 0.085); q.quadraticCurveTo(0.002, 0.115, 0.012, 0.105); q.quadraticCurveTo(0.03, 0.135, 0.02, 0.16); q.closePath(); }, { lw: 0.007, emit: true, tex: false });
    paint(c, '#fff0a8', q => { q.moveTo(-0.01, 0.16); q.quadraticCurveTo(-0.012, 0.14, 0.001, 0.12); q.quadraticCurveTo(0.014, 0.14, 0.01, 0.16); q.closePath(); }, { line: false, emit: true, tex: false });
    for (const x of [-0.178, -0.072, 0.072, 0.178]) M.column(c, x, -0.03, 0.262, 0.03);
    at('roof');
    // крепостной верх: стена за фронтоном и зубцы — по ним узнаётся ладья
    const wall = q => sh.rect(q, -0.225, -0.258, 0.225, -0.085);
    paint(c, C.MARBD, wall, { lw: 0.015 });
    K.masonry(c, wall, [-0.258, -0.205, -0.15, -0.09], 0.09, C.MARBD, { vary: 0.35 });
    c.beginPath(); wall(c); c.strokeStyle = OUT; c.lineWidth = K.olw(c, 0.015); c.stroke();
    P.merlons(c, C.MARBLE, -0.24, 0.24, -0.256, 0.07, 4, { lw: 0.014 });
    paint(c, C.GOLD, q => sh.rect(q, -0.236, -0.262, 0.236, -0.247), { lw: 0.009, tex: false });
    // фронтон: мраморный треугольник, лазурное поле, солнце
    paint(c, C.MARBLE, q => sh.poly(q, [-0.275, -0.088, 0, -0.232, 0.275, -0.088]), { lw: 0.015 });
    paint(c, C.BLUE, q => sh.poly(q, [-0.18, -0.102, 0, -0.197, 0.18, -0.102]), { lw: 0.01, mat: 'varnish' });
    paint(c, C.GOLD, q => { for (let i = 0; i < 9; i++) { const a = PI + i * PI / 8; q.moveTo(Math.cos(a - 0.14) * 0.026, -0.112 + Math.sin(a - 0.14) * 0.026); q.lineTo(Math.cos(a) * 0.056, -0.112 + Math.sin(a) * 0.056); q.lineTo(Math.cos(a + 0.14) * 0.026, -0.112 + Math.sin(a + 0.14) * 0.026); q.closePath(); } q.moveTo(0.028, -0.108); q.arc(0, -0.108, 0.028, 0, PI, true); q.closePath(); }, { lw: 0.007, tex: false });
    // антаблемент с метопами
    paint(c, C.MARBLE, q => sh.rect(q, -0.265, -0.09, 0.265, -0.032), { lw: 0.015 });
    paint(c, C.BLUE, q => { for (let i = 0; i < 8; i++) { const x = -0.23 + i * 0.0657; sh.rect(q, x - 0.017, -0.08, x + 0.017, -0.045); } }, { lw: 0.006, tex: false, mat: 'varnish' });
    paint(c, C.GOLD, q => { for (let i = 0; i < 8; i++) sh.circle(q, -0.23 + i * 0.0657, -0.0625, 0.0075); }, { lw: 0.004, tex: false });
    // акротерий — золотая пальметта
    paint(c, C.GOLD, q => { for (const a of [-1.25, -0.63, 0, 0.63, 1.25]) sh.ell(q, Math.sin(a) * 0.034, -0.27 - Math.cos(a) * 0.04, 0.034, 0.0125, a - PI / 2); }, { lw: 0.009, tex: false });
    paint(c, C.GOLD, q => sh.circle(q, 0, -0.266, 0.016), { lw: 0.009, tex: false });
  }

  /** Сова: середина в (0, 0), высота ~0.15; fl — взмах крыльев (0 — сложены). */
  function owl(c, fl) {
    if (fl) {
      for (const sg of [-1, 1]) { c.save(); c.scale(sg, 1); c.translate(0.03, -0.015); c.rotate(-0.1 - 0.75 * fl); M.wing(c, 0.15, { n: 5, a0: -0.75, a1: 0.55, col: C.OWL, cover: C.OWLL }); c.restore(); }
    }
    paint(c, C.OWL, q => sh.ell(q, 0, 0.012, 0.046, 0.062), { lw: 0.011 });
    paint(c, C.OWLL, q => sh.ell(q, 0, 0.024, 0.028, 0.042), { line: false });
    stroke(c, 'rgba(90,84,96,0.8)', 0.005, q => { for (const [x, y] of [[-0.012, 0.01], [0.012, 0.01], [0, 0.026], [-0.013, 0.042], [0.013, 0.042]]) { q.moveTo(x - 0.007, y); q.lineTo(x, y + 0.007); q.lineTo(x + 0.007, y); } });
    if (!fl) paint(c, tone(C.OWL, -0.2), q => { for (const sg of [-1, 1]) { q.moveTo(sg * 0.03, -0.02); q.quadraticCurveTo(sg * 0.06, 0.02, sg * 0.032, 0.07); q.quadraticCurveTo(sg * 0.026, 0.02, sg * 0.03, -0.02); q.closePath(); } }, { lw: 0.008, mat: 'fur' });
    paint(c, C.OWL, q => { q.moveTo(-0.046, -0.085); q.lineTo(-0.022, -0.074); q.lineTo(0.022, -0.074); q.lineTo(0.046, -0.085); q.quadraticCurveTo(0.055, -0.04, 0.03, -0.018); q.lineTo(-0.03, -0.018); q.quadraticCurveTo(-0.055, -0.04, -0.046, -0.085); q.closePath(); }, { lw: 0.01 });
    paint(c, '#ffd24b', q => { sh.circle(q, -0.019, -0.048, 0.0165); sh.circle(q, 0.019, -0.048, 0.0165); }, { lw: 0.007, tex: false, emit: true });
    c.fillStyle = OUT; c.beginPath(); sh.circle(c, -0.019, -0.048, 0.008); sh.circle(c, 0.019, -0.048, 0.008); c.fill();
    paint(c, '#e0953a', q => sh.poly(q, [-0.008, -0.038, 0.008, -0.038, 0, -0.02]), { lw: 0.005, tex: false });
  }
  /** Голова Горгоны на щите. */
  function gorgon(c, r) {
    paint(c, C.GOLD, q => { for (let i = 0; i < 10; i++) { const a = -PI / 2 + (i - 4.5) * 0.52; q.moveTo(Math.cos(a - 0.2) * r * 0.5, Math.sin(a - 0.2) * r * 0.5); q.quadraticCurveTo(Math.cos(a - 0.35) * r * 0.95, Math.sin(a - 0.35) * r * 0.95, Math.cos(a) * r * 1.08, Math.sin(a) * r * 1.08); q.quadraticCurveTo(Math.cos(a + 0.05) * r * 0.8, Math.sin(a + 0.05) * r * 0.8, Math.cos(a + 0.2) * r * 0.5, Math.sin(a + 0.2) * r * 0.5); q.closePath(); } }, { lw: 0.007, tex: false });
    paint(c, C.GOLD, q => sh.circle(q, 0, 0, r * 0.62), { lw: 0.009 });
    c.fillStyle = OUT; c.beginPath(); sh.ell(c, -r * 0.22, -r * 0.08, r * 0.12, r * 0.09); sh.ell(c, r * 0.22, -r * 0.08, r * 0.12, r * 0.09); c.fill();
    c.beginPath(); c.moveTo(-r * 0.28, r * 0.2); c.quadraticCurveTo(0, r * 0.5, r * 0.28, r * 0.2); c.quadraticCurveTo(0, r * 0.28, -r * 0.28, r * 0.2); c.fill();
  }

  function athena(c, o) {
    at('body');
    const robe = q => sh.robe(q, 0.125, 0.235, -0.075, 0.35);
    paint(c, C.ROBE, robe);
    M.folds(c, robe, [[-0.075, 0.12, -0.16, 0.34], [-0.035, 0.13, -0.08, 0.35], [0, 0.13, 0.0, 0.35], [0.035, 0.13, 0.08, 0.35], [0.075, 0.12, 0.16, 0.34]]);
    K.hem(c, robe, C.BLUE, 0.03, { clip: q => sh.rect(q, -0.4, 0.28, 0.4, 0.5) });
    M.meander(c, -0.2, 0.2, 0.32, 0.017, 14, '#f4e6b8', 0.022);
    // напуск хитона под поясом и эгида — золотая чешуя
    paint(c, C.ROBE, q => { q.moveTo(-0.122, 0.07); q.lineTo(0.122, 0.07); q.quadraticCurveTo(0.15, 0.12, 0.145, 0.15); q.quadraticCurveTo(0.07, 0.18, 0, 0.155); q.quadraticCurveTo(-0.07, 0.18, -0.145, 0.15); q.quadraticCurveTo(-0.15, 0.12, -0.122, 0.07); q.closePath(); }, { lw: 0.013 });
    const aeg = q => { q.moveTo(-0.14, -0.055); q.quadraticCurveTo(0, -0.1, 0.14, -0.055); q.quadraticCurveTo(0.125, 0.0, 0.09, 0.03); q.quadraticCurveTo(0, 0.085, -0.09, 0.03); q.quadraticCurveTo(-0.125, 0.0, -0.14, -0.055); q.closePath(); };
    paint(c, C.GOLD, aeg, { lw: 0.014 });
    const ak = K.vis(c, 60, 100);
    if (ak) { c.save(); c.beginPath(); aeg(c); c.clip(); stroke(c, `rgba(110,64,8,${0.6 * ak})`, 0.005, q => { for (let r = 0; r < 6; r++) for (let x = -0.15 + (r % 2) * 0.0125; x < 0.16; x += 0.025) { q.moveTo(x - 0.0125, -0.07 + r * 0.025); q.quadraticCurveTo(x, -0.04 + r * 0.025, x + 0.0125, -0.07 + r * 0.025); } }); c.restore(); }
    P.belt(c, C.BLUE, 0.085, 0.122, C.GOLD);
    at('handF', 'weapon');
    if (!o.bare) { c.save(); c.translate(-0.205, 0.06); M.spear(c, 0.52, 0.27, C.GOLD); c.restore(); }
    at('armF');
    P.arm(c, C.SKIN, -0.125, -0.035, -0.2, 0.055, 0.044);
    K.limb(c, C.GOLD, 0.05, [-0.172, 0.022, -0.182, 0.034]);
    P.hand(c, C.SKIN, -0.205, 0.06, 0.027);
    at('body');
    P.pauldron(c, C.GOLD, -0.126, -0.052, 0.045);
    P.pauldron(c, C.GOLD, 0.126, -0.052, 0.045);
    at('head');
    paint(c, C.BROWN, q => { q.moveTo(-0.08, -0.2); q.bezierCurveTo(-0.14, -0.12, -0.1, -0.04, -0.125, 0.03); q.quadraticCurveTo(-0.08, 0.03, -0.055, -0.04); q.lineTo(0.055, -0.04); q.quadraticCurveTo(0.08, 0.03, 0.125, 0.03); q.bezierCurveTo(0.1, -0.04, 0.14, -0.12, 0.08, -0.2); q.closePath(); }, { lw: 0.014 });
    P.head(c, C.SKIN, 0, -0.145, 0.08);
    M.face(c, 0, -0.152, 0.08, { lash: true, brow: 0.2, browCol: '#54381f', mouth: 'rgba(176,44,52,0.95)', eye: '#24405e' });
    paint(c, C.BROWN, q => { for (const sg of [-1, 1]) { q.moveTo(sg * 0.012, -0.212); q.bezierCurveTo(sg * 0.07, -0.21, sg * 0.084, -0.17, sg * 0.084, -0.1); q.quadraticCurveTo(sg * 0.068, -0.14, sg * 0.06, -0.168); q.quadraticCurveTo(sg * 0.03, -0.185, sg * 0.012, -0.212); q.closePath(); } }, { lw: 0.01 });
    crest(c, 0.004, -0.275, 0.95);
    paint(c, C.BRONZE, q => { q.moveTo(-0.092, -0.192); q.bezierCurveTo(-0.092, -0.3, 0.092, -0.3, 0.092, -0.192); q.quadraticCurveTo(0, -0.232, -0.092, -0.192); q.closePath(); }, { lw: 0.014 });
    // корона с шариками на зубцах — знак ферзя
    c.save(); c.translate(0, 0.008); P.crown(c, C.GOLD, -0.24, 0.094, 0.078, 5, '#3c78c8'); c.restore();
    at('armB', 'shield');
    M.hoplon(c, 0.17, 0.115, 0.108, C.BLUE, g => gorgon(g, 0.062));
    at('owl', 'owl');
    c.save(); c.translate(0.178, -0.07); c.scale(0.92, 0.92); owl(c, 0); c.restore();
  }

  /* Зевс: stone — каменная статуя (король после мата) */
  function zeusPal(stone) {
    const s = C.STONE, d = C.STONED;
    return stone ? { skin: s, robe: s, blue: d, gold: d, hair: tone(s, 0.18), laurel: d, cap: d, gem: d, bolt: d } :
      { skin: C.SKIN, robe: C.ROBE, blue: C.BLUE, gold: C.GOLD, hair: C.WHITEH, laurel: '#e3b848', cap: '#2f63a9', gem: '#5fb4ff', bolt: null };
  }
  const RUBBLE = [[-0.24, 0.335, 0.034], [-0.175, 0.352, 0.022], [0.215, 0.34, 0.036], [0.15, 0.356, 0.02], [0.262, 0.352, 0.02]];
  function zeus(c, o) {
    const st = !!o.stone, p = zeusPal(st), opt = e => Object.assign(st ? { mat: 'stone' } : {}, e);
    at('handB');
    // скипетр с орлом
    K.limb(c, p.gold, 0.02, [0.215, 0.335, 0.215, -0.2]);
    paint(c, p.gold, q => sh.circle(q, 0.215, -0.215, 0.022), opt({ lw: 0.011, tex: false }));
    paint(c, p.gold, q => {
      q.moveTo(0.215, -0.232); q.quadraticCurveTo(0.17, -0.24, 0.15, -0.3); q.quadraticCurveTo(0.19, -0.285, 0.2, -0.27); q.quadraticCurveTo(0.198, -0.3, 0.206, -0.318); q.lineTo(0.196, -0.318); q.lineTo(0.212, -0.332);
      q.quadraticCurveTo(0.234, -0.328, 0.23, -0.27); q.quadraticCurveTo(0.24, -0.285, 0.28, -0.3); q.quadraticCurveTo(0.26, -0.24, 0.215, -0.232); q.closePath();
    }, opt({ lw: 0.01, tex: false }));
    at('body');
    const robe = q => sh.robe(q, 0.145, 0.24, -0.08, 0.35);
    paint(c, p.robe, robe, opt());
    M.folds(c, robe, [[-0.08, 0.12, -0.16, 0.34], [-0.03, 0.13, -0.07, 0.35], [0.03, 0.14, 0.05, 0.35], [0.08, 0.14, 0.15, 0.34]], st ? 'rgba(70,66,58,0.5)' : undefined);
    K.hem(c, robe, p.gold, 0.026, { mat: st ? 'stone' : undefined, clip: q => sh.rect(q, -0.4, 0.28, 0.4, 0.5) });
    // грудь открыта справа от плаща
    const chest = q => { q.moveTo(-0.148, -0.045); q.quadraticCurveTo(-0.06, -0.1, 0.06, -0.09); q.quadraticCurveTo(-0.02, 0.02, -0.12, 0.085); q.quadraticCurveTo(-0.14, 0.02, -0.148, -0.045); q.closePath(); };
    paint(c, p.skin, chest, opt({ lw: 0.013 }));
    c.save(); c.beginPath(); chest(c); c.clip();
    stroke(c, st ? 'rgba(70,66,58,0.55)' : 'rgba(150,84,50,0.5)', 0.008, q => { q.moveTo(-0.14, 0.012); q.quadraticCurveTo(-0.09, 0.04, -0.035, 0.0); q.moveTo(-0.11, 0.062); q.quadraticCurveTo(-0.08, 0.068, -0.05, 0.052); });
    c.restore();
    // гиматий через плечо
    const sash = q => { q.moveTo(0.05, -0.098); q.quadraticCurveTo(0.14, -0.09, 0.158, -0.03); q.quadraticCurveTo(0.1, 0.1, -0.02, 0.16); q.quadraticCurveTo(-0.09, 0.185, -0.158, 0.17); q.quadraticCurveTo(-0.15, 0.12, -0.125, 0.085); q.quadraticCurveTo(-0.03, 0.04, 0.05, -0.098); q.closePath(); };
    paint(c, p.blue, sash, opt({ lw: 0.015 }));
    M.folds(c, sash, [[0.09, -0.08, -0.13, 0.12], [0.125, -0.06, -0.12, 0.15]], st ? 'rgba(60,58,52,0.5)' : 'rgba(10,26,60,0.5)');
    K.hem(c, sash, p.gold, 0.009, { lw: 0.015, mat: st ? 'stone' : undefined });
    paint(c, p.gold, q => sh.circle(q, 0.1, -0.055, 0.024), opt({ lw: 0.011 }));
    at('armB');
    P.arm(c, p.robe, 0.135, -0.035, 0.195, 0.05, 0.06);
    P.cuff(c, p.robe, 0.165, 0.005, 0.195, 0.045, 0.062, 0.076, p.gold);
    P.hand(c, p.skin, 0.212, 0.06, 0.031);
    if (!st) {
      at('cloud');
      M.cloud(c, -0.17, 0.335, 0.1); M.cloud(c, 0.14, 0.342, 0.095); M.cloud(c, -0.01, 0.362, 0.07);
    } else {
      paint(c, C.STONED, q => { for (const [x, y, r] of RUBBLE) sh.poly(q, [x - r, y + r * 0.4, x - r * 0.5, y - r * 0.7, x + r * 0.4, y - r * 0.6, x + r, y + r * 0.3, x + r * 0.3, y + r * 0.55]); }, { lw: 0.011 });
    }
    at('handF', 'weapon');
    if (!o.bare) {
      c.save(); c.translate(-0.235, -0.085); c.rotate(0.16);
      M.thunder(c, 0.36, { col: p.bolt, broken: st, mat: st ? 'stone' : undefined });
      c.restore();
    }
    at('armF');
    K.limb(c, p.skin, 0.054, [-0.14, -0.035, -0.2, 0.02, -0.235, -0.075]);
    K.limb(c, p.gold, 0.06, [-0.222, -0.035, -0.228, -0.05]);
    at('handF');
    P.hand(c, p.skin, -0.236, -0.085, 0.033);
    at('head');
    // седая грива
    M.blot(c, p.hair, [[-0.085, -0.17, 0.045], [-0.098, -0.115, 0.04], [-0.085, -0.065, 0.035], [0.085, -0.17, 0.045], [0.098, -0.115, 0.04], [0.085, -0.065, 0.035], [0, -0.19, 0.08]], { lw: 0.014, bevel: 0.02, tex: !st, mat: st ? 'stone' : undefined });
    P.head(c, p.skin, 0, -0.155, 0.085);
    M.face(c, 0, -0.176, 0.085, { brow: 1.1, browCol: st ? '#8d897e' : '#cfcac0', stone: st, eye: '#1d4a86' });
    paint(c, p.skin, q => sh.ell(q, 0, -0.142, 0.013, 0.017), opt({ lw: 0.006 }));
    // борода волнами
    paint(c, p.hair, q => {
      q.moveTo(-0.088, -0.168); q.bezierCurveTo(-0.112, -0.1, -0.1, -0.05, -0.07, -0.035); q.quadraticCurveTo(-0.07, 0.0, -0.036, 0.004); q.quadraticCurveTo(-0.018, 0.032, 0, 0.034); q.quadraticCurveTo(0.018, 0.032, 0.036, 0.004);
      q.quadraticCurveTo(0.07, 0.0, 0.07, -0.035); q.bezierCurveTo(0.1, -0.05, 0.112, -0.1, 0.088, -0.168); q.quadraticCurveTo(0.055, -0.115, 0, -0.12); q.quadraticCurveTo(-0.055, -0.115, -0.088, -0.168); q.closePath();
    }, opt({ lw: 0.015 }));
    stroke(c, st ? 'rgba(80,76,68,0.5)' : 'rgba(130,136,155,0.55)', 0.006, q => { for (const x of [-0.055, -0.028, 0, 0.028, 0.055]) { q.moveTo(x, -0.09); q.bezierCurveTo(x * 1.25 - 0.012, -0.06, x * 0.9 + 0.012, -0.03, x * 0.75, 0.0 + (0.055 - Math.abs(x)) * 0.35); } });
    paint(c, p.hair, q => M.mustache(q, 0, -0.118, 1.05), opt({ lw: 0.008 }));
    // лавровый венок и корона с крестом
    paint(c, p.laurel, q => { for (const sg of [-1, 1]) for (let i = 0; i < 5; i++) { const t = i / 4, x = sg * (0.094 - t * 0.072), y = -0.19 - t * 0.05; sh.ell(q, x, y, 0.024, 0.011, sg * (-1.25 + t * 1.05)); } }, opt({ lw: 0.008, tex: false }));
    P.kingCrown(c, p.gold, 0, -0.246, 0.083, 0.082, { cap: p.cap, capMat: st ? 'stone' : 'cloth', gem: p.gem, cross: 0.1, crossGem: p.gem });
    if (st) {
      // трещины и пыль времени
      at('body');
      const cr = q => { sh.line(q, [0.06, 0.02, 0.035, 0.07, 0.06, 0.12, 0.03, 0.18, 0.045, 0.23]); sh.line(q, [0.06, 0.12, 0.1, 0.15]); sh.line(q, [-0.06, 0.2, -0.085, 0.25, -0.06, 0.31]); sh.line(q, [0.045, -0.2, 0.03, -0.165, 0.05, -0.13]); sh.line(q, [-0.18, 0.0, -0.17, 0.02, -0.185, 0.035]); };
      stroke(c, 'rgba(40,36,30,0.85)', 0.008, cr);
      c.save(); c.translate(0.004, 0.005); stroke(c, 'rgba(255,255,250,0.6)', 0.004, cr); c.restore();
    }
  }

  /* ------------------------- Анимации взятия ------------------------- */

  // ГОПЛИТ: рядом встают двое призрачных бойцов, фаланга марширует и бьёт разом.
  async function hopliteCapture(a) {
    const s = a.attacker, v = a.victim, u = a.unit, S = a.size;
    const st = K.stand(a, 0.62), dir = st.dir;
    await a.all(K.walk(a, s, st.x, st.y), K.faceDir(a, s, dir));
    // строй: тени встают из света позади, чуть выше и чуть ниже
    a.sound('march'); a.sound('magic');
    const gh = [];
    for (const [dx, dy] of [[-0.34, -0.3], [-0.3, 0.3]]) {
      const x = st.x + dir * dx * S, y = Math.max(S * 0.4, Math.min(S * 7.6, st.y + dy * S));
      const g = a.addSprite({ type: s.type, color: s.color, x, y, layer: dy > 0 ? 3 : 1 });
      Object.assign(g, { sx: s.sx, alpha: 0, tint: '#8fc4ff', tintAmount: 0.6, glow: '#9fd0ff', glowSize: 9 * u, shadow: false, trail: false });
      K.puppet(a, g);
      gh.push(g);
      a.ring(x, y + S * 0.33, { to: 30, color: '#a9d6ff', flat: true, layer: 'under' });
    }
    const all = [s].concat(gh), ws = all.map(q => K.wield(a, q, { rest: -0.06, draw: (c, ang) => { c.save(); c.translate(-0.2, 0.07); c.rotate(ang); M.spear(c, 0.52, 0.24); c.restore(); P.hand(c, C.SKIN, -0.2, 0.07); } }));
    a.tremble(v, 620, 1.3);
    await a.tween(300, e => { gh.forEach((g, i) => { g.alpha = 0.72 * e; }); ws.forEach(w => w.set(a.lerp(-0.06, -PI / 2, e), a.lerp(0, 0.35, e))); }, 'inOutQuad');
    // щиты сомкнуты, копья наперевес — назад и общий выпад
    for (const q of all) K.pose(a, q, { body: { r: 0.1 }, armB: { r: 0.5, x: -0.1 }, legF: { r: -0.15 }, legB: { r: 0.2 } }, 200, 'outQuad');
    await a.tween(200, e => { all.forEach(q => { q.ox = -dir * S * 0.12 * e; }); ws.forEach(w => w.set(-PI / 2, a.lerp(0.35, -0.5, e))); }, 'outQuad');
    a.sound('whoosh');
    for (const q of all) K.pose(a, q, { body: { r: -0.2 }, legF: { r: 0.4 }, legB: { r: -0.35 } }, 90, 'inQuad');
    await a.tween(95, e => { all.forEach(q => { q.ox = a.lerp(-dir * S * 0.12, dir * S * 0.17, e); }); ws.forEach(w => w.set(-PI / 2, a.lerp(-0.5, 0.6, e))); }, 'inQuad');
    a.sound('hit'); a.sound('clang');
    K.hit(a, v.x - dir * S * 0.1, v.y - S * 0.05, dir, { power: 1.4, shake: 7, count: 22 });
    a.decal('slash', a.victimAt.x, a.victimAt.y, { n: 3, r: 0.4, angle: dir * 0.1 });
    v.tint = '#ffffff'; v.tintAmount = 0.7;
    const fall = K.knockBack(a, v, dir, { dist: 0.42 });
    await a.wait(200);
    for (const q of all) K.pose(a, q, { body: { r: 0 }, armB: { r: 0, x: 0 }, legF: { r: 0 }, legB: { r: 0 } }, 300, 'inOutQuad');
    for (const g of gh) a.burst(g.x, g.y - S * 0.05, { count: 10, colors: ['#cfe6ff', '#8fc4ff', '#ffffff'], shape: 'glow', blend: 'lighter', speed: 70, size: 2.4, life: 700, gravity: -60 });
    await a.tween(300, e => { all.forEach(q => { q.ox = dir * S * 0.17 * (1 - e); }); gh.forEach(g => { g.alpha = 0.72 * (1 - e); }); ws.forEach(w => w.set(a.lerp(-PI / 2, -0.06, e), 0.6 * (1 - e))); }, 'inOutQuad');
    gh.forEach(g => { K.unpuppet(g); a.removeSprite(g); });
    await fall;
    ws[0].off();
    await K.finish(a);
  }

  /** Взмахи крыльев Пегаса: n взмахов за ms; возвращает обещание. */
  function flap(a, s, n, ms) {
    const pp = s.puppet, S = a.size;
    let last = -1;
    return a.tween(ms, (e, t) => {
      const f = Math.sin(t * n * PI * 2 - PI / 2) * 0.5 + 0.5, k = Math.floor(t * n);
      if (k !== last && k < n) { last = k; a.sound('wingbeat'); if (Math.random() < 0.6) { const p = K.world(a, s, 0.25, -0.1); M.plumes(a, p.x, p.y, { count: 1, speed: 40 }); } }
      if (pp) { pp.p.wing.r = a.lerp(-0.15, 0.95, f); pp.p.wing.sy = a.lerp(1.08, 0.75, f); pp.p.wingB.r = a.lerp(-0.1, 0.8, f); pp.p.wingB.sy = a.lerp(1.05, 0.75, f); }
    }, 'linear').then(() => { if (pp) return pp.to({ wing: { r: 0, sy: 1 }, wingB: { r: 0, sy: 1 } }, 200, 'outQuad'); });
  }

  // ПЕГАС: взмывает, разворачивается в вышине и падает на жертву копытами.
  async function pegasusCapture(a) {
    const s = a.attacker, v = a.victim, u = a.unit, S = a.size;
    const dir = K.dirSign(a, s, v.x);
    await K.faceDir(a, s, dir);
    s.pivotY = 0.4;
    a.sound('neigh');
    // дыбом
    K.pose(a, s, { mount: { r: 0.3 }, mhead: { r: 0.22 }, m1: { r: 0.9 }, m2: { r: 0.6 }, tail: { r: 0.4 } }, 300, 'outBack');
    await flap(a, s, 1, 320);
    const x0 = s.x, y0 = s.y, hx = v.x - dir * S * 0.22, hy = v.y - S * 0.02;
    // высота — насколько хватает места над доской
    const top = Math.min(S * 1.15, Math.max(S * 0.55, Math.min(y0, hy) + S * 0.35));
    const d = Math.hypot(hx - x0, hy - y0) / S, up = 430 + d * 100;
    K.dust(a, s.x, s.y + S * 0.33, { count: 9, speed: 70, colors: ['rgba(240,240,236,0.6)', 'rgba(205,212,225,0.5)'] });
    K.pose(a, s, { mount: { r: 0.12 }, mhead: { r: -0.1 }, m1: { r: 0.8 }, m2: { r: 0.45 }, m3: { r: -0.7 } }, 300, 'inOutQuad');
    a.all(flap(a, s, Math.max(2, Math.round(up / 230)), up));
    await a.tween(up, (e, t) => { s.x = a.lerp(x0, hx, e); s.y = a.lerp(y0, hy, e); s.z = top * a.ease.outQuad(t); s.rot = -dir * 0.1 * Math.sin(PI * t); }, 'inOutSine');
    // замер в вышине — и вниз, крылья сложены
    a.tremble(v, 360, 1.6);
    K.pose(a, s, { mount: { r: -0.28 }, mhead: { r: -0.1 }, m1: { r: 0.35 }, m2: { r: 0.15 }, m3: { r: -0.9 }, wing: { r: -0.35, sy: 1.15 }, wingB: { r: -0.25, sy: 1.1 } }, 180, 'outQuad');
    await a.tween(190, e => { s.z = top + S * 0.08 * Math.sin(PI * e); });
    a.sound('whoosh');
    K.pose(a, s, { wing: { r: 1.1, sy: 0.7 }, wingB: { r: 0.9, sy: 0.7 } }, 110, 'inQuad');
    await a.tween(150, e => { s.z = a.lerp(top, S * 0.3, e); s.rot = -dir * 0.16 * e; s.x = a.lerp(hx, v.x - dir * S * 0.14, e); }, 'inQuad');
    a.sound('boom'); a.sound('hit');
    a.impact(v.x, v.y - S * 0.1, { power: 1.9, dir: PI / 2, shake: 9 });
    a.decal('crack', a.victimAt.x, a.victimAt.y, { r: 0.46 });
    const gy = v.y + S * 0.33;
    a.ring(v.x, gy, { flat: true, to: 66, color: 'rgba(255,255,255,0.95)', width: 6, ms: 480, layer: 'under' });
    a.burst(v.x, v.y - S * 0.15, { count: 16, colors: ['#fff6d0', '#ffd76a', '#ffffff'], shape: 'star', blend: 'lighter', speed: 250, size: 3.6, life: 650, spin: 6 });
    M.plumes(a, v.x, v.y - S * 0.2, { count: 10 });
    if (v.puppet) v.puppet.drop(['weapon', 'shield'], dir);
    const vs = Math.sign(v.sx) || 1, vy0 = v.y;
    await a.tween(120, e => { v.sy = a.lerp(1, 0.38, e); v.sx = vs * a.lerp(1, 1.35, e); v.y = vy0 + S * 0.4 * (1 - v.sy); s.z = S * a.lerp(0.3, 0.16, e); }, 'outQuad');
    a.sound('shatter');
    const shp = a.shatter(v, { grid: 4, force: 270, upward: 230, from: { x: v.x, y: v.y + S * 0.1 } });
    // отскок на клетку, крылья гасят падение
    K.pose(a, s, { mount: { r: 0.1 }, mhead: { r: 0.15 }, m1: { r: 0.3 }, m2: { r: 0 }, m3: { r: 0 } }, 220, 'outQuad');
    const x1 = s.x, y1 = s.y, r1 = s.rot;
    a.all(flap(a, s, 1, 340));
    await a.tween(360, (e, t) => { s.x = a.lerp(x1, a.to.x, e); s.y = a.lerp(y1, a.to.y, e); s.z = S * 0.16 * (1 - t) + Math.sin(PI * t) * S * 0.22; s.rot = r1 * (1 - e); }, 'inOutSine');
    s.z = 0; s.rot = 0; s.pivotY = 0;
    K.dust(a, s.x, s.y + S * 0.33, { count: 6 });
    K.pose(a, s, { mount: { r: 0 }, mhead: { r: 0 }, m1: { r: 0 }, tail: { r: 0 } }, 260, 'inOutQuad');
    await a.all(K.unface(a, s, 240), shp);
  }

  /** Обычный ход Пегаса — перелёт. */
  async function pegasusMove(a) {
    const s = a.attacker, S = a.size;
    if (K.puppets) K.puppet(a, s);
    const d = Math.hypot(a.to.x - s.x, a.to.y - s.y) / S, ms = Math.min(640, 400 + d * 60), x0 = s.x, y0 = s.y;
    const h = Math.min(S * 0.62, Math.max(S * 0.35, Math.min(y0, a.to.y) + S * 0.1));
    a.sound('move');
    K.pose(a, s, { mount: { r: 0.14 }, m1: { r: 0.7 }, m2: { r: 0.4 }, m3: { r: -0.6 } }, ms * 0.4, 'outQuad');
    a.all(flap(a, s, 2, ms));
    await a.tween(ms, (e, t) => { s.x = a.lerp(x0, a.to.x, e); s.y = a.lerp(y0, a.to.y, e); s.z = Math.sin(PI * t) * h; }, 'inOutQuad');
    s.z = 0;
    await K.pose(a, s, { mount: { r: 0 }, m1: { r: 0 }, m2: { r: 0 }, m3: { r: 0 }, wing: { r: 0, sy: 1 }, wingB: { r: 0, sy: 1 } }, 160, 'outQuad');
    K.unpuppet(s);
  }

  /** Дымный змей по точкам pts (доска): толщина w, раскрытая пасть open; al — плотность. */
  function smokeSnake(ctx, pts, w, open, al, u) {
    if (pts.length < 3) return;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const n = pts.length, width = i => w * (0.25 + 0.75 * Math.sin(Math.min(1, i / (n - 1) * 1.15) * PI * 0.5));
    for (const [k, col] of [[1.5, 'rgba(44,16,74,0.85)'], [1.15, '#7c43b8'], [0.5, '#b98ae4']]) {
      ctx.strokeStyle = col;
      for (let i = 1; i < n; i++) { ctx.lineWidth = width(i) * k; ctx.globalAlpha = al * Math.min(1, i / (n * 0.3)); ctx.beginPath(); ctx.moveTo(pts[i - 1][0], pts[i - 1][1]); ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke(); }
    }
    ctx.globalAlpha = al;
    const h = pts[n - 1], p = pts[n - 4] || pts[0], an = Math.atan2(h[1] - p[1], h[0] - p[0]);
    ctx.save(); ctx.translate(h[0], h[1]); ctx.rotate(an); if (Math.cos(an) < 0) ctx.scale(1, -1);
    for (const sg of [1, -1]) {
      ctx.save(); ctx.rotate(sg * open * 0.55);
      ctx.beginPath(); ctx.moveTo(-w * 0.7, 0); ctx.quadraticCurveTo(w * 0.2, sg * w * 0.95, w * 1.6, sg * w * 0.18); ctx.lineTo(-w * 0.2, 0); ctx.closePath();
      ctx.fillStyle = '#7c43b8'; ctx.fill(); ctx.strokeStyle = 'rgba(44,16,74,0.95)'; ctx.lineWidth = 2 * u; ctx.stroke();
      if (open > 0.25) { ctx.beginPath(); ctx.moveTo(w * 1.3, sg * w * 0.2); ctx.lineTo(w * 1.2, -sg * w * 0.25); ctx.lineTo(w * 1.05, sg * w * 0.22); ctx.closePath(); ctx.fillStyle = '#f6eeff'; ctx.fill(); }
      ctx.restore();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
    const ex = h[0] - Math.cos(an) * w * 0.05, ey = h[1] - w * 0.5;
    K.glow(ctx, ex, ey, w * 0.6, '#a8ecff', al); ctx.fillStyle = `rgba(235,252,255,${al})`; ctx.beginPath(); ctx.arc(ex, ey, w * 0.16, 0, PI * 2); ctx.fill();
  }

  // ОРАКУЛ: дым из чаши сплетается в Пифона; змей обвивает жертву и проглатывает.
  async function oracleCapture(a) {
    const s = a.attacker, v = a.victim, u = a.unit, S = a.size;
    const dir = K.dirSign(a, s, v.x);
    await K.faceDir(a, s, dir);
    let gl = 0;
    const offG = K.attach(a, s, c => { glow(c, -0.19, 0.0, 0.17, '#b878ee', gl * 0.9); }, { bone: 'handF' });
    a.sound('lyre'); a.sound('hiss');
    K.pose(a, s, { armF: { r: 0.75 }, handF: { r: -0.75 }, armB: { r: -0.8 }, head: { r: 0.14 }, body: { r: 0.03 } }, 420, 'outBack');
    await a.tween(420, e => {
      gl = e; s.z = e * 5 * u;
      const p = K.world(a, s, -0.19, 0.0, 'handF');
      if (Math.random() < 0.8) a.emit({ x: p.x + a.rand(-5, 5) * u, y: p.y, vx: a.rand(-12, 12) * u, vy: a.rand(-90, -40) * u, size: a.rand(4, 7) * u, grow: 1.2, color: a.pick(['rgba(150,90,205,0.6)', 'rgba(190,140,235,0.55)']), shape: 'smoke', life: 800 });
    }, 'outQuad');
    // путь змея: дугой к жертве, затем витки вокруг неё снизу вверх
    const p0 = M.at(a, v, s, -0.19, 0.0, 'handF'), c0 = M.at(a, v, v, 0, 0.3), c1 = M.at(a, v, v, 0, -0.42), H = c0.y - c1.y, way = [], R = S * 0.36, TURN = 2.25, a0 = dir > 0 ? PI : 0;
    const sx = c0.x + Math.cos(a0) * R, sy = c0.y, lift = Math.max(S * 0.15, Math.min(S * 0.75, Math.min(p0.y, sy) - S * 0.1));
    for (let i = 0; i < 22; i++) { const t = i / 22; way.push([a.lerp(p0.x, sx, t), a.lerp(p0.y, sy, t * t) - Math.sin(PI * t) * lift * 0.6 + Math.sin(t * 12) * S * 0.05]); }
    for (let i = 0; i <= 60; i++) { const t = i / 60, an = a0 + dir * t * TURN * PI * 2; way.push([c0.x + Math.cos(an) * R * (1 - 0.12 * t), c0.y - H * 1.08 * t + Math.sin(an) * S * 0.09, Math.sin(an) < 0 ? 1 : 0]); }
    let head = 0, open = 0.12, al = 1, tail = 0;
    const seg = back => {
      const i0 = Math.max(0, tail), out = [];
      for (let i = Math.floor(i0); i <= Math.min(way.length - 1, head); i++) out.push(way[i]);
      return out;
    };
    const offS = a.layer(ctx => { if (al > 0.01) smokeSnake(ctx, seg(), S * 0.085, open, al, u); }, 'over', v);
    a.sound('wrapping');
    await a.tween(820, (e, t) => {
      head = Math.max(3, e * (way.length - 1)); tail = Math.max(0, head - 62);
      const hw = way[Math.min(way.length - 1, Math.floor(head))], h = a.lift(v, hw[0], hw[1]);
      if (Math.random() < 0.5) a.emit({ x: h.x, y: h.y, vx: a.rand(-15, 15) * u, vy: a.rand(-30, 5) * u, size: a.rand(4, 7) * u, grow: 1, color: 'rgba(150,90,205,0.45)', shape: 'smoke', life: 600 });
      if (t > 0.55) { v.ox = Math.sin(t * 90) * 1.8 * u; v.tint = '#7c43b8'; v.tintAmount = 0.5 * (t - 0.55) / 0.45; }
    }, 'inOutSine');
    K.pose(a, v, { armF: { r: -0.2 }, armB: { r: 0.2 }, head: { r: -0.15 }, body: { r: 0 } }, 160, 'outQuad');
    // пасть раскрывается над головой — и вниз
    a.sound('hiss');
    const last = way.length - 1, hx = way[last][0], hy = way[last][1];
    await a.tween(240, e => { open = a.lerp(0.12, 1.25, e); way[last][0] = a.lerp(hx, c1.x - dir * S * 0.05, e); way[last][1] = hy - S * 0.06 * e; }, 'outQuad');
    a.sound('snap');
    const vs = Math.sign(v.sx) || 1;
    v.pivotY = 0.36;
    a.impact(v.x, v.y - S * 0.2, { power: 1.3, dir: PI / 2, target: v, color: '#e2c8ff' });
    await a.tween(190, e => { open = 1.25 * (1 - e); v.sy = 1 - 0.93 * e; v.sx = vs * (1 - 0.35 * e); v.tintAmount = 0.5 + 0.4 * e; for (let i = 22; i < way.length; i++) if (way[i][1] < c0.y - S * 0.1) way[i][1] = a.lerp(way[i][1], c0.y - S * 0.08, 0.25 * e); }, 'inQuad');
    v.visible = false; v.ox = 0;
    a.sound('puff');
    a.decal('rune', a.victimAt.x, a.victimAt.y, { color: '#a66be0' });
    const cp = a.lift(v, c0.x, c0.y - S * 0.19);
    a.smoke(cp.x, cp.y, { count: 22, speed: 95, size: 12, life: 1100, gravity: -30, colors: ['rgba(150,90,205,0.6)', 'rgba(96,52,150,0.6)', 'rgba(200,160,240,0.5)'] });
    a.burst(cp.x, cp.y, { count: 12, colors: ['#d9b8ff', '#a8ecff', '#ffffff'], shape: 'glow', blend: 'lighter', speed: 110, size: 2.4, life: 800, gravity: -60 });
    K.pose(a, s, { armF: { r: 0 }, handF: { r: 0 }, armB: { r: 0 }, head: { r: 0 }, body: { r: 0 } }, 400, 'inOutQuad');
    await a.tween(300, e => { al = 1 - e; gl = 1 - e; s.z = 5 * u * (1 - e); });
    offS(); offG();
    await K.finish(a, { hop: 2 });
  }

  /** Барабан колонны: середина (0, 0), полуширина w, высота h. */
  function drum(c, w, h) {
    const b = q => { q.moveTo(-w, -h / 2); q.lineTo(w, -h / 2); q.lineTo(w, h / 2); q.quadraticCurveTo(w * 0.7, h / 2 + w * 0.34, 0, h / 2 + w * 0.36); q.quadraticCurveTo(-w * 0.7, h / 2 + w * 0.34, -w, h / 2); q.closePath(); };
    paint(c, C.MARBLE, b, { lw: 0.015, flat: true });
    stroke(c, 'rgba(120,108,88,0.75)', w * 0.12, q => { for (const t of [-0.62, -0.22, 0.22, 0.62]) sh.line(q, [w * t, -h / 2 + w * 0.3, w * t, h / 2 + w * 0.22]); });
    roundShade(c, b, w);
    paint(c, '#fffdf6', q => sh.ell(q, 0, -h / 2, w, w * 0.34), { lw: 0.013, flat: true, tex: false });
    stroke(c, 'rgba(120,108,88,0.55)', w * 0.07, q => sh.ell(q, 0, -h / 2, w * 0.62, w * 0.2));
    c.fillStyle = 'rgba(60,52,44,0.8)'; c.beginPath(); sh.ell(c, 0, -h / 2, w * 0.13, w * 0.05); c.fill();
  }
  /** Округлость столба: свет слева, тень справа. */
  function roundShade(c, b, w) {
    c.save(); c.beginPath(); b(c); c.clip();
    const g = c.createLinearGradient(-w, 0, w, 0); g.addColorStop(0, 'rgba(60,62,90,0.28)'); g.addColorStop(0.25, 'rgba(255,255,255,0.3)'); g.addColorStop(0.55, 'rgba(70,66,84,0.1)'); g.addColorStop(1, 'rgba(48,46,72,0.62)');
    c.fillStyle = g; c.fillRect(-w * 2, -3, w * 4, 6); c.restore();
  }

  // ХРАМ: с неба рушится колонна; жертва раздавлена, колонна раскатывается барабанами.
  async function templeCapture(a) {
    const s = a.attacker, v = a.victim, u = a.unit, S = a.size, gy = v.y + S * 0.35;
    a.sound('gong');
    if (s.puppet) { s.puppet.to({ roof: { y: -0.035 } }, 220, 'outQuad').then(() => s.puppet.to({ roof: { y: 0 } }, 160, 'inQuad')); }
    a.tween(400, (e, t) => { s.ox = Math.sin(t * 60) * 1.4 * u * (1 - t); });
    M.stoneDust(a, s.x, s.y + S * 0.3, { count: 6 });
    // тень от падающей колонны растёт
    let sha = 0;
    const offSh = a.layer(ctx => { if (sha <= 0) return; ctx.fillStyle = `rgba(20,22,40,${0.45 * sha})`; ctx.beginPath(); ctx.ellipse(v.x, gy, S * 0.3 * sha, S * 0.1 * sha, 0, 0, PI * 2); ctx.fill(); }, 'under');
    await a.wait(260);
    K.pose(a, v, { head: { r: 0.3 }, mhead: { r: 0.3 }, armF: { r: 1.6 }, armB: { r: -1.6 } }, 260, 'outQuad');
    a.tremble(v, 480, 1.6);
    const col = { y: -S * 2.6, al: 0 };   // нижний край колонны над клеткой
    const L = 1.05, offC = a.layer(ctx => {
      if (col.al <= 0.01) return;
      ctx.globalAlpha = col.al; ctx.translate(v.x, gy + col.y); ctx.scale(S, S); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      M.column(ctx, 0, -L, 0, 0.14);
      roundShade(ctx, q => { sh.rect(q, -0.14, -L, 0.14, 0); sh.rect(q, -0.189, -L - 0.06, 0.189, -L + 0.014); }, 0.15);
    }, 'over', v);
    a.tween(520, e => { sha = e; }, 'inQuad');
    await a.wait(170);
    a.sound('whoosh');
    await a.tween(340, (e, t) => { col.al = Math.min(1, t * 2.5); col.y = -S * 2.6 * (1 - e) - S * 0.34 * e; }, 'inQuad');
    a.sound('marble'); a.sound('boom');
    a.impact(v.x, v.y - S * 0.1, { power: 2, dir: PI / 2, shake: 11 });
    a.decal('crack', a.victimAt.x, a.victimAt.y, { r: 0.52 });
    const vs = Math.sign(v.sx) || 1;
    v.pivotY = 0.36;
    if (v.puppet) v.puppet.drop(['weapon', 'shield'], 1);
    await a.tween(80, e => { col.y = -S * 0.34 * (1 - e); v.sy = a.lerp(1, 0.06, e); v.sx = vs * a.lerp(1, 1.5, e); }, 'inQuad');
    v.visible = false;
    a.ring(v.x, gy, { flat: true, to: 74, color: 'rgba(255,255,255,0.95)', width: 6, ms: 520, layer: 'under' });
    M.chips(a, v.x, gy - S * 0.05, { count: 24, speed: 270 });
    M.stoneDust(a, v.x, gy - S * 0.05, { count: 14, speed: 95, size: 12 });
    await a.wait(260);
    // трещина — и колонна рассыпается на барабаны
    a.sound('marble');
    offC(); offSh();
    M.stoneDust(a, v.x, v.y - S * 0.2, { count: 12, speed: 60, size: 11 });
    M.chips(a, v.x, v.y - S * 0.3, { count: 14, speed: 160 });
    const sd = v.x > S * 4 ? -1 : 1, drums = [];
    for (let i = 0; i < 5; i++) { const g = (i % 2 ? 1 : -1) * sd; drums.push({ x: 0, y: -(i + 0.5) * L / 5, vx: g * (0.55 + i * 0.22), vy: -0.5 - i * 0.16, r: 0, vr: g * (3 + i), rest: false }); }
    const offD = a.layer(ctx => { ctx.translate(v.x, gy); ctx.scale(S, S); ctx.lineJoin = 'round'; for (const d of drums) { ctx.save(); ctx.globalAlpha = d.al === undefined ? 1 : d.al; ctx.translate(d.x, d.y); ctx.rotate(d.r); drum(ctx, 0.14, L / 5); ctx.restore(); } }, 'over', v);
    let pt = 0;
    const roll = a.tween(900, (e, t) => {
      const dt = (t - pt) * 0.9; pt = t;
      for (const d of drums) {
        d.vy += 5.2 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.r += d.vr * dt;
        if (d.y > -0.09 && d.vy > 0) { d.y = -0.09; if (d.vy > 0.9) { a.sound('thud', { gain: 0.4 }); M.stoneDust(a, v.x + d.x * S, gy, { count: 2, speed: 25 }); } d.vy *= -0.28; d.vx *= 0.75; d.vr *= 0.75; }
        d.al = t < 0.6 ? 1 : 1 - (t - 0.6) / 0.4;
      }
    }, 'linear').then(offD);
    await a.wait(420);
    await K.walk(a, s, a.to.x, a.to.y, { hop: 0, waddle: 0.03, speed: 0.85 });
    await roll;
  }

  // АФИНА: сова кружит у глаз жертвы, щит с Горгоной обращает её в камень, копьё разбивает статую.
  async function athenaCapture(a) {
    const s = a.attacker, v = a.victim, u = a.unit, S = a.size, pp = s.puppet;
    const dir = K.dirSign(a, s, v.x);
    await K.faceDir(a, s, dir);
    // сова срывается с плеча
    const from = M.at(a, v, s, 0.178, -0.07), ow = { x: from.x, y: from.y, al: 1, f: 0, k: 0.92, flip: dir };
    if (pp) pp.hide('owl');
    const offO = a.layer(ctx => { ctx.globalAlpha = ow.al; ctx.translate(ow.x, ow.y); ctx.scale(S * ow.k * -ow.flip, S * ow.k); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; owl(ctx, 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(a.scene.time / 45))); }, 'over', v);
    a.sound('hoot');
    const hd = M.at(a, v, v, 0, -0.16), d = Math.hypot(hd.x - from.x, hd.y - from.y), arc = Math.min(S * 0.7, Math.max(S * 0.1, Math.min(from.y, hd.y) - S * 0.35));
    if (pp) pp.to({ armF: { r: 0.5 }, head: { r: -0.05 } }, 300, 'outQuad');
    await a.tween(330 + d / S * 70, (e, t) => { ow.x = a.lerp(from.x, hd.x - dir * S * 0.3, e); ow.y = a.lerp(from.y, hd.y - S * 0.05, e) - Math.sin(PI * t) * arc; if (Math.random() < 0.12) M.plumes(a, a.lift(v, ow.x, ow.y).x, a.lift(v, ow.x, ow.y).y, { count: 1, speed: 25, size: 2.6, colors: ['#c9c5cc', '#a09da6'] }); }, 'inOutSine');
    K.pose(a, v, { armF: { r: 2.1 }, armB: { r: -1.9 }, head: { r: 0.2 }, mhead: { r: 0.25 } }, 150, 'outQuad');
    a.tremble(v, 560, 2);
    await a.tween(560, (e, t) => { const an = PI + t * PI * 2; ow.x = hd.x + dir * Math.cos(an) * S * 0.3; ow.y = hd.y - S * 0.05 + Math.sin(an) * S * 0.12; ow.flip = Math.sin(an) * dir > 0 ? -dir : dir; }, 'linear');
    // возвращается; Афина поднимает щит — глаза Горгоны вспыхивают
    const back = a.tween(520, (e, t) => { ow.flip = -dir; ow.x = a.lerp(hd.x - dir * S * 0.3, from.x, e); ow.y = a.lerp(hd.y - S * 0.05, from.y, e) - Math.sin(PI * t) * arc; }, 'inOutSine').then(() => { offO(); if (pp) pp.show('owl'); });
    if (pp) pp.to({ armB: { r: 0, x: -0.3, y: -0.06 }, body: { r: -0.06 }, armF: { r: -0.25 } }, 260, 'outBack');
    await a.wait(250);
    let gz = 0;
    const g0 = () => M.at(a, v, s, 0.17, 0.115, 'armB');
    const offB = a.layer(ctx => {
      if (gz <= 0) return;
      const p = g0(), w = S * 0.27 * gz, tx = v.x, ty = hd.y + S * 0.12;
      const lg = ctx.createLinearGradient(p.x, p.y, tx, ty);
      lg.addColorStop(0, `rgba(170,250,205,${0.85 * gz})`); lg.addColorStop(0.75, `rgba(96,214,166,${0.55 * gz})`); lg.addColorStop(1, 'rgba(96,214,166,0.1)');
      ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(p.x, p.y - S * 0.03); ctx.lineTo(tx, ty - w); ctx.lineTo(tx, ty + w); ctx.lineTo(p.x, p.y + S * 0.03); ctx.closePath(); ctx.fill();
      K.glow(ctx, p.x, p.y, S * 0.24, '#b4ffd6', gz);
    }, 'over', v);
    a.sound('zap'); a.sound('petrify');
    await a.tween(140, e => { gz = e; }, 'outQuad');
    // камень поднимается от ног к голове: каменная копия проявляется снизу вверх
    const img = M.toStone(a, v);
    const fin = a.addSprite({ type: v.type, color: v.color, x: v.x, y: v.y, layer: 1 });
    Object.assign(fin, { image: img, pad: v.pad, sx: v.sx, shadow: false, trail: false });
    M.freeze(a, v);
    let lvl = 0;
    fin.clip = (ctx, S2) => ctx.rect(-S2 * 1.2, S2 * (0.5 - 1.15 * lvl), S2 * 2.4, S2 * 2);
    await a.tween(460, e => { lvl = e; gz = e < 0.7 ? 1 : (1 - e) / 0.3; if (Math.random() < 0.5) { const p = a.lift(v, v.x + a.rand(-0.2, 0.2) * S, v.y + S * (0.42 - lvl * 0.9)); M.chips(a, p.x, p.y, { count: 1, speed: 50, size: 2 }); } }, 'linear');
    fin.clip = null; fin.shadow = true; v.visible = false; gz = 0;
    offB();
    await back;
    if (pp) pp.to({ armB: { r: 0, x: 0, y: 0 }, armF: { r: 0 }, head: { r: 0 }, body: { r: 0 } }, 220, 'inOutQuad');
    // удар копьём
    const w = K.wield(a, s, { rest: 0, draw: (c, ang) => { c.save(); c.translate(-0.205, 0.06); c.rotate(ang); M.spear(c, 0.52, 0.27, C.GOLD); c.restore(); P.hand(c, C.SKIN, -0.205, 0.06, 0.027); } });
    const st = K.stand(a, 0.6);
    await a.all(K.walk(a, s, st.x, st.y, { speed: 1.3 }), K.faceDir(a, s, st.dir));
    await a.tween(190, e => { w.set(-PI / 2 * e, a.lerp(0, -0.55, e)); s.ox = -st.dir * S * 0.06 * e; }, 'outQuad');
    a.sound('whoosh');
    K.pose(a, s, { body: { r: -0.14 } }, 90, 'inQuad');
    await a.tween(90, e => { w.set(-PI / 2, a.lerp(-0.55, 0.55, e)); s.ox = st.dir * S * a.lerp(-0.06, 0.1, e); }, 'inQuad');
    a.sound('marble'); a.sound('shatter');
    a.impact(v.x - st.dir * S * 0.05, v.y - S * 0.08, { power: 1.5, dir: st.dir > 0 ? 0 : PI, target: fin });
    const shp = a.shatter(fin, { grid: 5, force: 300, upward: 190, edge: '#8f8a7e', from: { x: v.x - st.dir * S * 0.2, y: v.y } });
    M.chips(a, v.x, v.y - S * 0.05, { count: 18 }); M.stoneDust(a, v.x, v.y + S * 0.1, { count: 10 });
    a.decal('ash', a.victimAt.x, a.victimAt.y, { color: '#d9d3c4' });
    await a.wait(190);
    K.pose(a, s, { body: { r: 0 } }, 260, 'inOutQuad');
    await a.tween(280, e => { w.set(-PI / 2 * (1 - e), 0.55 * (1 - e)); s.ox = st.dir * S * 0.1 * (1 - e); }, 'inOutQuad');
    w.off();
    await K.finish(a, { hop: 2 });
    await shp;
  }

  // ЗЕВС: над жертвой собирается туча; бог бросает перун — и бьёт молния с неба.
  async function zeusCapture(a) {
    const s = a.attacker, v = a.victim, u = a.unit, S = a.size, pp = s.puppet;
    const dir = K.dirSign(a, s, v.x);
    await K.faceDir(a, s, dir);
    const cy = v.y - Math.min(S * 1.05, Math.max(S * 0.72, v.y - S * 0.25));
    let cl = 0, lit = 0, al = 1;
    const offC = a.layer(ctx => {
      if (cl <= 0) return;
      ctx.translate(v.x, cy); ctx.scale(S * cl, S * cl); ctx.lineJoin = 'round';
      const j = a.scene.time / 420, L = [[-0.36, 0.05, 0.14], [-0.17, -0.06 + Math.sin(j) * 0.01, 0.2], [0.08, -0.09 + Math.sin(j + 2) * 0.012, 0.21], [0.31, 0.02, 0.16], [0, 0.07, 0.2]];
      M.solid(ctx, S, al, 0.7, g => {
        M.blot(g, lit > 0.5 ? '#dfe9ff' : '#4d5873', L, { flat: true, lw: 0.014 });
        for (const [x, y, r] of L) K.blush(g, x - 0.04, y - r * 0.4, r * 0.8, lit > 0.5 ? '#ffffff' : '#8f9dbd', 0.75);
      });
    }, 'over', v);
    a.sound('thunder');
    if (pp) pp.to({ armF: { r: 0.85 }, handF: { r: -0.35 }, armB: { r: -0.35 }, head: { r: 0.14 }, body: { r: 0.08 } }, 420, 'outQuad');
    a.tween(700, (e, t) => { if (Math.random() < 0.35) { const p = K.world(a, s, -0.235 + a.rand(-0.06, 0.06), -0.085 + a.rand(-0.16, 0.16), 'handF'); a.emit({ x: p.x, y: p.y, vx: a.rand(-40, 40) * u, vy: a.rand(-60, 20) * u, size: a.rand(1.4, 2.6) * u, color: a.pick(['#fff3b0', '#ffd24b', '#bfe0ff']), shape: 'spark', blend: 'lighter', life: 260 }); } });
    a.tremble(v, 820, 1.5);
    await a.tween(420, e => { cl = e; }, 'outBack');
    await a.tween(230, (e, t) => { lit = t > 0.3 && t < 0.5 ? 1 : 0; });
    // бросок
    a.sound('whoosh');
    if (pp) { pp.to({ armF: { r: -1.1 }, handF: { r: 0.5 }, body: { r: -0.16 }, head: { r: -0.08 }, armB: { r: 0.4 } }, 130, 'inQuad'); }
    await a.wait(110);
    const p0 = M.at(a, v, s, -0.235, -0.085, 'handF');
    if (pp) pp.hide('weapon'); else s.image = K.bare(a, s);
    const bolt = { x: p0.x, y: p0.y, r: 0 }, tgt = { x: v.x, y: cy };
    const offB = a.layer(ctx => { ctx.translate(bolt.x, bolt.y); ctx.rotate(bolt.r); ctx.scale(S, S); M.thunder(ctx, 0.36); }, 'over', v);
    const bd = Math.hypot(tgt.x - p0.x, tgt.y - p0.y);
    await a.tween(170 + bd / S * 45, e => { bolt.x = a.lerp(p0.x, tgt.x, e); bolt.y = a.lerp(p0.y, tgt.y, e); bolt.r = dir * e * 7; const q = a.lift(v, bolt.x, bolt.y); a.emit({ x: q.x, y: q.y, vx: a.rand(-30, 30) * u, vy: a.rand(-30, 30) * u, size: a.rand(1.5, 3) * u, color: '#ffe27a', shape: 'glow', blend: 'lighter', life: 320 }); }, 'inQuad');
    offB();
    lit = 1;
    // три разряда
    const gy = v.y + S * 0.3;
    M.skyBolt(a, v, v.x, gy, { top: cy, dx: 0, k: 1.25, ms: 420, col: '#bfe0ff' });
    a.flash('#eaf4ff', 120, 0.35);
    a.impact(v.x, v.y - S * 0.1, { power: 2, dir: PI / 2, shake: 11, color: '#eaf4ff' });
    a.decal('scorch', a.victimAt.x, a.victimAt.y, { r: 0.5 });
    a.ring(v.x, gy, { flat: true, to: 76, color: 'rgba(190,225,255,0.95)', width: 5, ms: 460, layer: 'under' });
    K.pose(a, v, { armF: { r: 2.2 }, armB: { r: -2.2 }, head: { r: 0.25 }, mhead: { r: 0.3 } }, 70, 'outQuad');
    v.tint = '#141a33';   // в свете молнии виден тёмный силуэт
    await a.tween(330, (e, t) => { v.tintAmount = Math.floor(t * 9) % 2 ? 0.95 : 0.1; v.ox = a.rand(-3, 3) * u; lit = Math.floor(t * 8) % 2 ? 0 : 1; }, 'linear');
    v.ox = 0; lit = 0;
    M.skyBolt(a, v, v.x, gy, { top: cy, dx: 0.1, k: 1.1, ms: 240, col: '#ffe27a' });
    const ash = K.ash(a, v, { ms: 240 });
    a.tween(420, e => { cl = 1 + 0.15 * e; al = 1 - e; }).then(offC);
    if (pp) await pp.to({ armF: { r: 0 }, handF: { r: 0 }, armB: { r: 0 }, body: { r: 0 }, head: { r: 0 } }, 360, 'inOutQuad'); else await a.wait(360);
    // в ладони загорается новый перун
    a.sound('spark');
    const pn = K.world(a, s, -0.235, -0.085, 'handF');
    a.burst(pn.x, pn.y, { count: 12, colors: ['#fff3b0', '#ffd24b'], shape: 'spark', blend: 'lighter', speed: 160, size: 1.6, life: 300 });
    if (pp) pp.show('weapon'); else s.image = null;
    await K.finish(a, { hop: 2 });
    await ash;
  }

  // Мат: Зевс каменеет от ног до короны; перун гаснет и ломается, вместо бога стоит статуя.
  async function zeusStone(a) {
    const S = a.size, u = a.unit, k = a.victim, pp = k.puppet;
    const vd = await K.Winter.verdict(a, k, {
      glow: '#e2b53b', ring: '#d9b36a',
      particle: c => a.emit({ x: c.x + a.rand(-0.15, 0.15) * S, y: c.y - S * 0.05 + a.rand(-0.1, 0.1) * S, vx: (k.x - c.x) * a.rand(1.1, 1.5), vy: (k.y + S * 0.15 - c.y) * a.rand(1.1, 1.5), size: a.rand(1.6, 3) * u, color: a.pick(M.SANDS), shape: 'circle', life: 700, fadeStart: 0.3 }),
      pose: pp ? pp.to({ head: { r: 0.1 }, armF: { r: 0.5 }, armB: { r: 0.3 }, body: { r: 0.03 } }, 520, 'outQuad') : null
    });
    vd.fade();
    a.focus([k], { zoom: 1.9, margin: { t: 2.1, b: 0.8, l: 1.3, r: 1.3 } });
    if (k.sx !== 1) await K.unface(a, k, 160);
    // последняя попытка метнуть молнию — она шипит и гаснет
    const zp = () => K.world(a, k, -0.235, -0.085, 'handF');
    if (pp) pp.to({ armF: { r: 1.1 }, head: { r: 0.18 } }, 260, 'outBack');
    a.sound('zap');
    await a.tween(420, () => { const p = zp(); a.emit({ x: p.x + a.rand(-0.1, 0.1) * S, y: p.y + a.rand(-0.15, 0.15) * S, vx: a.rand(-90, 90) * u, vy: a.rand(-90, 90) * u, size: a.rand(1.4, 2.4) * u, color: a.pick(['#fff3b0', '#ffd24b']), shape: 'spark', blend: 'lighter', life: 240 }); });
    if (pp) { pp.rest(320, 'inOutQuad'); }
    await a.wait(330);
    if (pp) pp.life = 0;
    await a.wait(60);
    // камень ползёт вверх: готовая статуя проявляется снизу
    const fin = a.addSprite({ type: k.type, color: k.color, x: k.x, y: k.y, layer: 1 });
    Object.assign(fin, { image: a.view.fallenPiece ? a.view.fallenPiece('k', k.color) : null, shadow: false, trail: false });
    let lvl = 0;
    fin.clip = (ctx, S2) => ctx.rect(-S2, S2 * (0.5 - 1.02 * lvl), S2 * 2, S2 * 2);
    k.clip = (ctx, S2) => ctx.rect(-S2 * 1.5, -S2 * 1.5, S2 * 3, S2 * (2 - 1.02 * lvl));
    const edge = a.layer(ctx => {
      if (lvl <= 0 || lvl >= 1) return;
      const y = k.y + S * (0.5 - 1.02 * lvl), g = ctx.createLinearGradient(0, y - S * 0.07, 0, y + S * 0.07);
      g.addColorStop(0, 'rgba(255,244,210,0)'); g.addColorStop(0.5, 'rgba(255,244,210,0.85)'); g.addColorStop(1, 'rgba(255,244,210,0)');
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(k.x, y, S * 0.3, S * 0.07, 0, 0, PI * 2); ctx.fill();
    }, 'over', k);
    a.sound('petrify');
    a.wait(620).then(() => a.sound('petrify'));
    await a.tween(1350, (e, t) => {
      lvl = t;
      k.ox = fin.ox = t < 0.85 ? Math.sin(t * 160) * 0.8 * u * (1 - t) : 0;
      if (Math.random() < 0.4) { const p = a.lift(k, k.x + a.rand(-0.25, 0.25) * S, k.y + S * (0.46 - t * 0.98)); M.chips(a, p.x, p.y, { count: 1, speed: 45, size: 2, floor: k.y + S * 0.34 }); }
    }, 'linear');
    edge();
    k.visible = false; k.ox = 0; fin.ox = 0; fin.clip = null; fin.shadow = true;
    // треск, откалывается конец перуна
    a.sound('marble'); a.sound('knell');
    a.impact(fin.x, fin.y - S * 0.05, { power: 1.3, dir: PI / 2, target: fin, slow: 300, color: '#f4efe2' });
    const p = a.lift(fin, fin.x - S * 0.22, fin.y - S * 0.2);
    M.chips(a, p.x, p.y, { count: 16, speed: 150, floor: fin.y + S * 0.34 });
    M.stoneDust(a, fin.x, fin.y + S * 0.3, { count: 14, speed: 60, size: 10 });
    await a.wait(380);
    // серый голубь-душа: искорки уходят в небо
    a.sound('soul');
    a.unfocus();
    await a.tween(900, () => { if (Math.random() < 0.4) { const q = a.lift(fin, fin.x + a.rand(-0.15, 0.15) * S, fin.y - S * a.rand(0.1, 0.4)); a.emit({ x: q.x, y: q.y, vx: a.rand(-10, 10) * u, vy: a.rand(-80, -40) * u, size: a.rand(1.6, 3) * u, color: a.pick(['#ffe9a8', '#cfe4ff']), shape: 'glow', blend: 'lighter', life: 900 }); } });
  }

  /* ------------------------------ Фракция ------------------------------ */
  K.faction({
    id: 'greeks', name: 'Греция', proper: 'fqk', trim: '#3c72b8', mate: zeusStone,
    fallen: { lie: false, draw: (c, o) => zeus(c, Object.assign({ stone: true }, o)) },
    units: {
      p: {
        name: 'Гоплит', scale: 0.88, draw: hoplite, face: -0.155,
        rig: { grip: -0.06, bones: { legF: [-0.052, 0.17], legB: [0.052, 0.17], body: [0, 0.15], head: [0, -0.08], armF: [-0.15, -0.03], handF: [-0.2, 0.07], armB: [0.15, -0.04] } }
      },
      n: {
        name: 'Пегас', draw: pegasus, face: -0.16,
        rig: { jiggle: { tail: 1.6, wing: 0.35 }, bones: { mount: [0.12, 0.22], m1: [-0.1025, 0.22], m2: [-0.0175, 0.22], m3: [0.2325, 0.22], mhead: [0.07, 0.19], tail: [0.28, 0.15, 'mount'], wing: [0.085, 0.12, 'mount'], wingB: [0.02, 0.07, 'mount'] } }
      },
      b: {
        name: 'Оракул', draw: oracle, face: -0.14,
        rig: { gait: 'glide', bones: { body: [0, 0.34], head: [0, -0.08], armF: [-0.12, -0.035], handF: [-0.178, 0.1], armB: [0.12, -0.035] } }
      },
      r: {
        name: 'Храм', draw: temple, face: 0,
        rig: { gait: 'heavy', jiggle: { roof: 0.5 }, bones: { body: [0, 0.34], roof: [0, -0.035] } }
      },
      q: {
        name: 'Афина', draw: athena, face: -0.145,
        rig: { gait: 'glide', grip: 0, jiggle: { owl: 1.2 }, bones: { body: [0, 0.34], head: [0, -0.085], armF: [-0.125, -0.035], handF: [-0.205, 0.06], armB: [0.126, -0.03], owl: [0.178, 0.0, 'body'] } }
      },
      k: {
        name: 'Зевс', draw: zeus, face: -0.16,
        rig: { gait: 'glide', jiggle: { cloud: 0.6 }, bones: { body: [0, 0.34], cloud: [0, 0.34, 'root'], head: [0, -0.085], armF: [-0.14, -0.035], handF: [-0.236, -0.085], armB: [0.135, -0.035], handB: [0.212, 0.06] } }
      }
    },
    captures: { p: hopliteCapture, n: pegasusCapture, b: oracleCapture, r: templeCapture, q: athenaCapture, k: zeusCapture },
    move: { n: pegasusMove }
  });
  M.owl = owl;
})(typeof window !== 'undefined' ? window : globalThis);
