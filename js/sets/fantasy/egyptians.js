/* ==========================================================================
 *  Фракция «Египет» — золото, лазурит, лён и песок (LC.Fantasy.Myth — общие детали).
 *    Пешка  — мумия: бинты обматывают жертву с ног до головы и стягивают
 *    Конь   — сфинкс: загадывает загадку и прыгает с когтями, когда жертва ошибается
 *    Слон   — жрец Анубиса: взвешивает сердце жертвы, и её затягивает в загробный мир
 *    Ладья  — пирамида: из дверей выбегает рой золотых скарабеев
 *    Ферзь  — царица Нила: разливается вода, и жертву хватает крокодил
 *    Король — фараон: песчаный лик проглатывает жертву; при мате он сам рассыпается песком
 * ========================================================================== */
(function (root) {
  'use strict';
  const LC = root.LC, K = LC.Fantasy, M = K.Myth;
  const { sh, paint, stroke, glow, part: P, PI, OUT, at, tone, rgba } = K;
  const C = M.C;

  /* ------------------------------ Рисунки ------------------------------ */
  /** Рука или нога в бинтах: толстая линия с витками. */
  function wrapLimb(c, w, pts) {
    K.limb(c, C.WRAP, w, pts);
    stroke(c, 'rgba(112,86,44,0.65)', 0.007, q => {
      for (let i = 2; i < pts.length; i += 2) {
        const x0 = pts[i - 2], y0 = pts[i - 1], dx = pts[i] - x0, dy = pts[i + 1] - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L * w * 0.48, ny = dx / L * w * 0.48, n = Math.max(2, Math.round(L / 0.027));
        for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, j = (k % 2 ? 0.1 : -0.1) / n * 3; q.moveTo(x0 + dx * (t - j) + nx, y0 + dy * (t - j) + ny); q.lineTo(x0 + dx * (t + j) - nx, y0 + dy * (t + j) - ny); }
      }
    });
  }
  /** Свободный конец бинта. */
  function loose(c, pts, w) {
    const b = q => { q.moveTo(pts[0], pts[1]); q.bezierCurveTo(pts[2], pts[3], pts[4], pts[5], pts[6], pts[7]); };
    stroke(c, OUT, w + K.olw(c, K.LW) * 1.3, b); stroke(c, C.WRAP, w, b); stroke(c, 'rgba(112,86,44,0.55)', w * 0.2, b);
  }

  function mummy(c) {
    at('legF');
    for (const [b, x0, x1] of [['legF', -0.088, -0.014], ['legB', 0.014, 0.088]]) {
      at(b);
      const leg = q => { q.moveTo(x0, 0.16); q.lineTo(x1, 0.16); q.lineTo(x1, 0.335); q.quadraticCurveTo((x0 + x1) / 2, 0.358, x0 - 0.018, 0.34); q.quadraticCurveTo(x0 - 0.018, 0.305, x0, 0.295); q.closePath(); };
      paint(c, C.WRAP, leg);
      M.wraps(c, leg, x0 - 0.03, x1 + 0.01, 0.185, 0.345, 0.029);
    }
    at('loose');
    loose(c, [0.1, 0.13, 0.17, 0.14, 0.13, 0.22, 0.2, 0.27], 0.026);
    at('armF');
    wrapLimb(c, 0.058, [-0.125, -0.035, -0.2, -0.01, -0.285, -0.035]);
    paint(c, C.WRAP, q => { q.moveTo(-0.275, -0.062); q.quadraticCurveTo(-0.33, -0.06, -0.34, -0.01); q.lineTo(-0.325, -0.008); q.lineTo(-0.316, -0.028); q.lineTo(-0.312, 0.004); q.lineTo(-0.296, 0.002); q.lineTo(-0.29, -0.018); q.lineTo(-0.272, -0.008); q.closePath(); }, { lw: 0.012 });
    at('body');
    const body = q => { q.moveTo(-0.145, -0.055); q.quadraticCurveTo(0, -0.11, 0.145, -0.055); q.quadraticCurveTo(0.13, 0.06, 0.1, 0.12); q.lineTo(0.1, 0.19); q.quadraticCurveTo(0, 0.21, -0.1, 0.19); q.lineTo(-0.1, 0.12); q.quadraticCurveTo(-0.13, 0.06, -0.145, -0.055); q.closePath(); };
    paint(c, C.WRAP, body);
    M.wraps(c, body, -0.16, 0.16, -0.06, 0.21, 0.031);
    M.usekh(c, -0.075, 0.118, 0.07);
    at('head');
    const head = q => sh.ell(q, 0, -0.16, 0.088, 0.092);
    loose(c, [0.07, -0.19, 0.14, -0.21, 0.13, -0.13, 0.19, -0.12], 0.022);
    paint(c, C.WRAP, head);
    M.wraps(c, head, -0.1, 0.1, -0.235, -0.07, 0.028, { sag: 0.004 });
    // прорезь для глаз: один горит, второй закрыт бинтом
    paint(c, '#2a1f16', q => { q.moveTo(-0.076, -0.165); q.quadraticCurveTo(-0.03, -0.196, 0.06, -0.176); q.quadraticCurveTo(0.07, -0.155, 0.056, -0.14); q.quadraticCurveTo(-0.02, -0.12, -0.07, -0.138); q.closePath(); }, { lw: 0.01, tex: false, bevel: false });
    glow(c, -0.034, -0.156, 0.045, '#5ff2dc', 0.85);
    paint(c, '#c8fff5', q => sh.ell(q, -0.034, -0.156, 0.0165, 0.0145), { lw: 0.006, emit: true, tex: false });
    const pa = q => sh.poly(q, [-0.004, -0.205, 0.02, -0.215, 0.088, -0.135, 0.076, -0.112]);
    paint(c, tone(C.WRAP, 0.18), pa, { lw: 0.011, mat: 'cloth' });
    stroke(c, 'rgba(112,86,44,0.5)', 0.005, q => sh.line(q, [0.01, -0.2, 0.074, -0.13]));
    stroke(c, 'rgba(70,44,20,0.85)', 0.008, q => { q.moveTo(-0.045, -0.104); q.lineTo(-0.02, -0.098); q.lineTo(0.0, -0.104); q.lineTo(0.022, -0.097); });
    at('armB');
    wrapLimb(c, 0.06, [0.125, -0.03, 0.045, 0.055, -0.165, 0.052]);
    paint(c, C.WRAP, q => { q.moveTo(-0.15, 0.023); q.quadraticCurveTo(-0.215, 0.024, -0.228, 0.08); q.lineTo(-0.212, 0.084); q.lineTo(-0.2, 0.062); q.lineTo(-0.196, 0.096); q.lineTo(-0.178, 0.094); q.lineTo(-0.172, 0.072); q.lineTo(-0.15, 0.082); q.closePath(); }, { lw: 0.012 });
    loose(c, [-0.09, 0.075, -0.1, 0.12, -0.065, 0.13, -0.08, 0.18], 0.019);
  }

  function sphinx(c) {
    const L = C.LION, HX = -0.085, HY = -0.155, HR = 0.112;
    at('tail');
    const tl = q => { q.moveTo(0.31, 0.27); q.bezierCurveTo(0.43, 0.27, 0.45, 0.14, 0.38, 0.1); };
    stroke(c, OUT, 0.052, tl); stroke(c, L, 0.03, tl);
    paint(c, C.LIOND, q => { q.moveTo(0.4, 0.13); q.quadraticCurveTo(0.43, 0.06, 0.355, 0.03); q.quadraticCurveTo(0.335, 0.08, 0.365, 0.12); q.closePath(); }, { lw: 0.012 });
    at('pawB');
    paint(c, C.LIOND, q => { q.moveTo(-0.06, 0.27); q.lineTo(-0.27, 0.268); q.quadraticCurveTo(-0.335, 0.265, -0.335, 0.305); q.quadraticCurveTo(-0.335, 0.33, -0.3, 0.33); q.lineTo(-0.06, 0.332); q.closePath(); }, { lw: 0.016 });
    at('mount');
    paint(c, L, q => { q.moveTo(-0.185, 0.345); q.bezierCurveTo(-0.215, 0.2, -0.2, 0.06, -0.08, -0.01); q.quadraticCurveTo(0.04, -0.02, 0.14, 0.07); q.bezierCurveTo(0.24, 0.07, 0.36, 0.12, 0.365, 0.25); q.quadraticCurveTo(0.365, 0.31, 0.335, 0.345); q.closePath(); });
    // бедро и задняя лапа
    stroke(c, rgba(tone(L, -0.6), 0.65), 0.009, q => { q.moveTo(0.2, 0.31); q.bezierCurveTo(0.14, 0.24, 0.2, 0.14, 0.29, 0.16); });
    paint(c, L, q => { q.moveTo(0.335, 0.315); q.lineTo(0.15, 0.3); q.quadraticCurveTo(0.095, 0.3, 0.095, 0.33); q.quadraticCurveTo(0.095, 0.353, 0.13, 0.353); q.lineTo(0.31, 0.353); q.quadraticCurveTo(0.345, 0.35, 0.335, 0.315); q.closePath(); }, { lw: 0.015 });
    stroke(c, rgba(tone(L, -0.65), 0.8), 0.007, q => { sh.line(q, [0.118, 0.318, 0.118, 0.345]); sh.line(q, [0.142, 0.316, 0.142, 0.345]); });
    // золотая попона с лазуритом
    const cap = q => { q.moveTo(0.02, 0.0); q.quadraticCurveTo(0.1, 0.02, 0.165, 0.075); q.quadraticCurveTo(0.185, 0.15, 0.165, 0.225); q.quadraticCurveTo(0.08, 0.25, 0.0, 0.22); q.quadraticCurveTo(-0.015, 0.1, 0.02, 0.0); q.closePath(); };
    paint(c, C.LAPIS, cap, { lw: 0.014, mat: 'cloth' });
    K.hem(c, cap, C.EGOLD, 0.013, { lw: 0.014 });
    c.save(); c.translate(0.083, 0.135); c.scale(0.8, 0.8); M.ankh(c, 0, 0.015, 0.9); c.restore();
    at('pawF');
    paint(c, L, q => { q.moveTo(-0.02, 0.285); q.lineTo(-0.28, 0.292); q.quadraticCurveTo(-0.365, 0.286, -0.368, 0.326); q.quadraticCurveTo(-0.366, 0.357, -0.325, 0.357); q.lineTo(-0.03, 0.357); q.quadraticCurveTo(0.015, 0.32, -0.02, 0.285); q.closePath(); }, { lw: 0.016 });
    stroke(c, rgba(tone(L, -0.65), 0.8), 0.008, q => { for (const x of [-0.343, -0.314, -0.286]) sh.line(q, [x, 0.318, x + 0.002, 0.35]); });
    const band = q => sh.line(q, [-0.2, 0.295, -0.2, 0.352]);
    stroke(c, OUT, 0.04, band); stroke(c, C.EGOLD, 0.025, band);
    at('mhead');
    M.nemes(c, HX, HY, HR, 'back');
    M.usekh(c, HY + HR * 1.2, 0, 0);
    c.save(); c.translate(HX, 0); M.usekh(c, 0.0, 0.118, 0.092); c.restore();
    paint(c, L, q => sh.ell(q, HX, HY + 0.004, HR * 0.8, HR * 0.94), { mat: 'skin' });
    M.face(c, HX, HY - 0.002, HR * 0.86, { liner: true, brow: 0.35, browCol: '#3a2410', eye: '#1c1408', mouth: 'rgba(110,52,24,0.95)', smile: 0.16, blush: '#d8743a' });
    stroke(c, 'rgba(120,70,24,0.65)', 0.007, q => { q.moveTo(HX - 0.008, HY + 0.032); q.quadraticCurveTo(HX - 0.02, HY + 0.046, HX, HY + 0.047); q.quadraticCurveTo(HX + 0.02, HY + 0.046, HX + 0.008, HY + 0.032); });
    M.nemes(c, HX, HY, HR, 'front');
    M.uraeus(c, HX, HY - HR * 0.48, 1.3);
    M.pbeard(c, HX, HY + HR * 0.86, 0.082);
  }

  function anubite(c, o) {
    at('handF', 'weapon');
    if (!o.bare) {
      // посох уас: вилка внизу, голова зверя наверху
      const X = -0.205;
      stroke(c, OUT, 0.034, q => { sh.line(q, [X, 0.3, X, -0.29]); q.moveTo(X - 0.026, 0.338); q.quadraticCurveTo(X - 0.02, 0.305, X, 0.3); q.quadraticCurveTo(X + 0.02, 0.305, X + 0.026, 0.338); });
      stroke(c, C.EGOLD, 0.018, q => { sh.line(q, [X, 0.3, X, -0.29]); q.moveTo(X - 0.026, 0.338); q.quadraticCurveTo(X - 0.02, 0.305, X, 0.3); q.quadraticCurveTo(X + 0.02, 0.305, X + 0.026, 0.338); });
      paint(c, C.EGOLD, q => { q.moveTo(X + 0.018, -0.28); q.lineTo(X - 0.016, -0.28); q.quadraticCurveTo(X - 0.026, -0.3, X - 0.085, -0.278); q.quadraticCurveTo(X - 0.09, -0.302, X - 0.04, -0.332); q.lineTo(X - 0.012, -0.342); q.lineTo(X + 0.004, -0.388); q.lineTo(X + 0.02, -0.342); q.lineTo(X + 0.055, -0.365); q.quadraticCurveTo(X + 0.045, -0.31, X + 0.018, -0.28); q.closePath(); }, { lw: 0.012 });
      glow(c, X - 0.016, -0.316, 0.03, '#5ff2dc', 0.9);
      paint(c, '#c8fff5', q => sh.circle(q, X - 0.016, -0.316, 0.0075), { line: false, emit: true, tex: false });
      for (const y of [-0.24, -0.1, 0.2]) paint(c, C.LAPIS, q => sh.rrect(q, X - 0.013, y, X + 0.013, y + 0.03, 0.004), { lw: 0.008, tex: false });
    }
    at('body');
    const robe = q => sh.robe(q, 0.125, 0.215, -0.075, 0.35);
    paint(c, C.LINEN, robe);
    M.folds(c, robe, [[-0.06, 0.1, -0.15, 0.34], [-0.085, 0.06, -0.18, 0.32], [0.06, 0.1, 0.15, 0.34], [0.085, 0.06, 0.18, 0.32]]);
    K.hem(c, robe, C.EGOLD, 0.026, { clip: q => sh.rect(q, -0.4, 0.28, 0.4, 0.5) });
    // передник-схенти: лазурит с золотом
    const ap = q => sh.poly(q, [-0.05, 0.1, 0.05, 0.1, 0.078, 0.325, 0, 0.34, -0.078, 0.325]);
    paint(c, C.LAPIS, ap, { lw: 0.014, mat: 'cloth' });
    K.hem(c, ap, C.EGOLD, 0.011, { lw: 0.014 });
    stroke(c, C.EGOLD, 0.008, q => { for (const y of [0.16, 0.2, 0.24, 0.28]) { q.moveTo(-0.04 - (y - 0.16) * 0.12, y); q.lineTo(0, y + 0.018); q.lineTo(0.04 + (y - 0.16) * 0.12, y); } });
    P.belt(c, C.EGOLD, 0.09, 0.13);
    paint(c, C.TURQ, q => sh.circle(q, 0, 0.09, 0.017), { lw: 0.01 });
    M.usekh(c, -0.072, 0.138, 0.1);
    at('armF');
    P.arm(c, C.JET, -0.128, -0.03, -0.2, 0.065, 0.05);
    K.limb(c, C.EGOLD, 0.056, [-0.15, -0.002, -0.158, 0.009]); K.limb(c, C.EGOLD, 0.054, [-0.184, 0.043, -0.192, 0.054]);
    P.hand(c, C.JET, -0.206, 0.072, 0.028);
    at('armB');
    P.arm(c, C.JET, 0.128, -0.03, 0.188, 0.07, 0.05);
    K.limb(c, C.EGOLD, 0.056, [0.149, 0.004, 0.156, 0.016]); K.limb(c, C.EGOLD, 0.054, [0.176, 0.048, 0.183, 0.06]);
    M.ankh(c, 0.2, 0.15, 0.95);
    P.hand(c, C.JET, 0.192, 0.08, 0.028);
    at('head');
    // парик: пряди до плеч с золотыми кольцами
    paint(c, C.LAPIS, q => { q.moveTo(-0.045, -0.2); q.bezierCurveTo(0.06, -0.26, 0.14, -0.2, 0.125, -0.08); q.lineTo(0.128, 0.0); q.lineTo(0.052, 0.0); q.lineTo(0.045, -0.07); q.lineTo(-0.05, -0.07); q.lineTo(-0.055, -0.005); q.lineTo(-0.11, -0.005); q.quadraticCurveTo(-0.1, -0.12, -0.045, -0.2); q.closePath(); }, { lw: 0.014, mat: 'hair' });
    stroke(c, C.EGOLD, 0.011, q => { for (const y of [-0.05, -0.02]) { sh.line(q, [0.053, y, 0.124, y]); sh.line(q, [-0.105, y, -0.06, y]); } });
    // уши
    for (const [x0, xt, x1, yb] of [[-0.062, -0.092, 0.0, -0.205], [0.045, 0.128, 0.1, -0.2]]) {
      paint(c, C.JET, q => { q.moveTo(x0, yb + 0.02); q.quadraticCurveTo((x0 + xt) / 2 - 0.022, yb - 0.08, xt, yb - 0.16); q.quadraticCurveTo((x1 + xt) / 2 + 0.022, yb - 0.075, x1, yb + 0.02); q.closePath(); }, { lw: 0.013 });
      paint(c, C.EGOLD, q => { const m = (x0 + x1) / 2; q.moveTo(m - 0.012, yb - 0.005); q.quadraticCurveTo((m + xt) / 2 - 0.012, yb - 0.07, a1(xt, m), yb - 0.125); q.quadraticCurveTo((m + xt) / 2 + 0.014, yb - 0.06, m + 0.012, yb - 0.005); q.closePath(); }, { lw: 0.006, tex: false });
    }
    P.mitre(c, C.LINEN, 0.022, -0.2, 0.05, 0.2, { trim: C.EGOLD, band: C.EGOLD, ball: C.EGOLD });
    // голова шакала
    paint(c, C.JET, q => {
      q.moveTo(0.085, -0.15); q.bezierCurveTo(0.09, -0.215, 0.0, -0.24, -0.05, -0.205); q.quadraticCurveTo(-0.085, -0.165, -0.15, -0.145); q.quadraticCurveTo(-0.188, -0.135, -0.186, -0.112); q.quadraticCurveTo(-0.184, -0.092, -0.15, -0.09);
      q.quadraticCurveTo(-0.08, -0.082, -0.045, -0.072); q.bezierCurveTo(0.02, -0.055, 0.08, -0.08, 0.085, -0.15); q.closePath();
    });
    paint(c, C.JETL, q => { q.moveTo(-0.188, -0.126); q.quadraticCurveTo(-0.186, -0.146, -0.158, -0.142); q.quadraticCurveTo(-0.15, -0.126, -0.17, -0.114); q.quadraticCurveTo(-0.186, -0.112, -0.188, -0.126); q.closePath(); }, { lw: 0.007 });
    stroke(c, 'rgba(150,140,170,0.65)', 0.006, q => { q.moveTo(-0.165, -0.106); q.quadraticCurveTo(-0.1, -0.102, -0.06, -0.118); });
    stroke(c, 'rgba(160,150,185,0.5)', 0.006, q => { q.moveTo(-0.14, -0.142); q.quadraticCurveTo(-0.08, -0.162, -0.048, -0.195); });
    // золотой глаз с подводкой
    const eye = q => { q.moveTo(-0.066, -0.158); q.quadraticCurveTo(-0.042, -0.188, -0.006, -0.164); q.quadraticCurveTo(-0.036, -0.142, -0.066, -0.158); q.closePath(); };
    stroke(c, C.EGOLD, 0.012, q => { eye(q); sh.line(q, [-0.006, -0.164, 0.034, -0.152]); q.moveTo(-0.036, -0.146); q.quadraticCurveTo(-0.034, -0.122, -0.014, -0.118); });
    glow(c, -0.036, -0.163, 0.035, '#ffcf5a', 0.7);
    paint(c, '#ffd86e', eye, { lw: 0.006, tex: false, emit: true });
    c.fillStyle = OUT; c.beginPath(); sh.ell(c, -0.038, -0.163, 0.008, 0.0115); c.fill();
  }
  const a1 = (a, b) => a * 0.85 + b * 0.15;

  /** Глаз Гора: (0, 0) — зрачок, k — размер. */
  function wedjat(c, k, col) {
    stroke(c, col, 0.14 * k, q => {
      q.moveTo(-0.62 * k, 0.04 * k); q.quadraticCurveTo(-0.1 * k, -0.52 * k, 0.6 * k, 0.02 * k); q.quadraticCurveTo(0, 0.4 * k, -0.62 * k, 0.04 * k);
      q.moveTo(-0.7 * k, -0.42 * k); q.quadraticCurveTo(0, -0.78 * k, 0.68 * k, -0.36 * k);
      q.moveTo(-0.1 * k, 0.26 * k); q.lineTo(-0.16 * k, 0.72 * k); q.moveTo(0.1 * k, 0.24 * k); q.bezierCurveTo(0.2 * k, 0.6 * k, 0.6 * k, 0.8 * k, 0.66 * k, 0.5 * k);
    });
    c.fillStyle = col; c.beginPath(); sh.circle(c, -0.02 * k, -0.06 * k, 0.17 * k); c.fill();
  }

  const PYR = { door: [-0.045, 0.28] };
  function pyramid(c) {
    at('body');
    const all = q => sh.poly(q, [-0.3, 0.352, -0.14, -0.1, 0.14, -0.1, 0.3, 0.352]);
    const left = q => sh.poly(q, [-0.3, 0.352, -0.14, -0.1, 0.055, -0.1, 0.115, 0.352]), right = q => sh.poly(q, [0.055, -0.1, 0.14, -0.1, 0.3, 0.352, 0.115, 0.352]);
    paint(c, C.SAND, all);
    const rows = [-0.1, -0.045, 0.012, 0.07, 0.13, 0.19, 0.25, 0.305, 0.36];
    K.masonry(c, left, rows, 0.1, C.SAND, { vary: 0.5 });
    paint(c, C.SANDD, right, { lw: 0.012 });
    K.masonry(c, right, rows, 0.085, C.SANDD, { vary: 0.5 });
    c.beginPath(); all(c); c.strokeStyle = OUT; c.lineWidth = K.olw(c, K.LW); c.stroke();
    // вход: пилоны, тьма внутри с бирюзовым светом
    const dx = PYR.door[0];
    paint(c, C.EGOLD, q => sh.poly(q, [dx - 0.075, 0.352, dx - 0.06, 0.155, dx + 0.06, 0.155, dx + 0.075, 0.352]), { lw: 0.013 });
    paint(c, '#22170f', q => sh.poly(q, [dx - 0.045, 0.352, dx - 0.036, 0.195, dx + 0.036, 0.195, dx + 0.045, 0.352]), { lw: 0.01, tex: false, bevel: false });
    glow(c, dx, 0.3, 0.07, '#5ff2dc', 0.6);
    // крылатое солнце над входом
    paint(c, C.LAPIS, q => { for (const sg of [-1, 1]) { q.moveTo(dx + sg * 0.012, 0.11); q.quadraticCurveTo(dx + sg * 0.06, 0.075, dx + sg * 0.11, 0.095); q.quadraticCurveTo(dx + sg * 0.1, 0.12, dx + sg * 0.085, 0.118); q.quadraticCurveTo(dx + sg * 0.075, 0.137, dx + sg * 0.058, 0.13); q.quadraticCurveTo(dx + sg * 0.04, 0.145, dx + sg * 0.012, 0.132); q.closePath(); } }, { lw: 0.008 });
    paint(c, C.CARNEL, q => sh.circle(q, dx, 0.119, 0.02), { lw: 0.009 });
    stroke(c, C.EGOLD, 0.006, q => sh.circle(q, dx, 0.119, 0.0215));
    // площадка с зубцами — примета ладьи
    paint(c, C.LAPIS, q => sh.rect(q, -0.17, -0.135, 0.17, -0.09), { lw: 0.015, mat: 'varnish' });
    paint(c, C.EGOLD, q => { for (let i = 0; i < 9; i++) sh.circle(q, -0.144 + i * 0.036, -0.1125, 0.0095); }, { lw: 0.006, tex: false });
    P.merlons(c, C.SAND, -0.185, 0.185, -0.133, 0.066, 4, { lw: 0.014, stone: true });
    paint(c, C.EGOLD, q => sh.rect(q, -0.18, -0.141, 0.18, -0.126), { lw: 0.009, tex: false });
    at('cap');
    // солнечный диск и парящий золотой пирамидион с глазом
    glow(c, 0, -0.315, 0.17, '#ffb83a', 0.8);
    paint(c, '#f7a52c', q => sh.circle(q, 0, -0.315, 0.1), { lw: 0.014, tex: false, emit: true });
    stroke(c, 'rgba(255,240,180,0.9)', 0.008, q => sh.circle(q, 0, -0.315, 0.085));
    paint(c, C.EGOLD, q => sh.poly(q, [-0.1, -0.215, 0, -0.385, 0.1, -0.215]), { lw: 0.015 });
    paint(c, tone(C.EGOLD, -0.28), q => sh.poly(q, [0.035, -0.215, 0, -0.385, 0.1, -0.215]), { lw: 0.009, mat: 'metal' });
    c.save(); c.translate(-0.014, -0.262); wedjat(c, 0.05, '#1d2f63'); c.restore();
    paint(c, C.LAPIS, q => sh.rect(q, -0.1, -0.222, 0.1, -0.208), { lw: 0.009 });
  }

  function nileQueen(c, o) {
    at('handF', 'weapon');
    if (!o.bare) {
      K.limb(c, C.EGOLD, 0.02, [-0.205, 0.335, -0.205, -0.2]);
      for (const y of [-0.15, 0.15]) paint(c, C.TURQ, q => sh.rrect(q, -0.219, y, -0.191, y + 0.035, 0.005), { lw: 0.009, tex: false });
      M.ankh(c, -0.205, -0.235, 1.15);
    }
    at('body');
    const robe = q => sh.robe(q, 0.12, 0.205, -0.075, 0.35);
    paint(c, C.LINEN, robe);
    M.folds(c, robe, [[-0.05, 0.12, -0.12, 0.34], [-0.08, 0.1, -0.165, 0.33], [0.05, 0.12, 0.12, 0.34], [0.08, 0.1, 0.165, 0.33]]);
    K.hem(c, robe, C.EGOLD, 0.026, { clip: q => sh.rect(q, -0.4, 0.28, 0.4, 0.5) });
    // пояс с длинными лентами, крылья Исиды на бёдрах
    paint(c, C.TURQ, q => { q.moveTo(-0.11, 0.075); q.quadraticCurveTo(0, 0.14, 0.11, 0.075); q.lineTo(0.128, 0.115); q.quadraticCurveTo(0.06, 0.18, 0, 0.17); q.quadraticCurveTo(-0.06, 0.18, -0.128, 0.115); q.closePath(); }, { lw: 0.012, mat: 'cloth' });
    stroke(c, C.EGOLD, 0.008, q => { for (const t of [0.3, 0.62]) { q.moveTo(-0.115 - t * 0.01, 0.078 + t * 0.04); q.quadraticCurveTo(0, 0.142 + t * 0.03, 0.115 + t * 0.01, 0.078 + t * 0.04); } });
    paint(c, C.LAPIS, q => sh.poly(q, [-0.026, 0.135, 0.026, 0.135, 0.036, 0.325, 0, 0.342, -0.036, 0.325]), { lw: 0.012, mat: 'cloth' });
    stroke(c, C.EGOLD, 0.007, q => { for (const y of [0.18, 0.22, 0.26, 0.3]) sh.line(q, [-0.026, y, 0, y + 0.014, 0.026, y]); });
    paint(c, C.EGOLD, q => sh.circle(q, 0, 0.128, 0.026), { lw: 0.011 });
    paint(c, C.CARNEL, q => sh.circle(q, 0, 0.128, 0.013), { lw: 0.007, tex: false });
    at('head');
    // каре: волосы за спиной
    const bob = q => { q.moveTo(-0.085, -0.21); q.bezierCurveTo(-0.15, -0.15, -0.135, -0.06, -0.142, 0.0); q.lineTo(0.142, 0.0); q.bezierCurveTo(0.135, -0.06, 0.15, -0.15, 0.085, -0.21); q.quadraticCurveTo(0, -0.27, -0.085, -0.21); q.closePath(); };
    paint(c, C.BOB, bob);
    at('body');
    M.usekh(c, -0.072, 0.13, 0.1);
    at('armF');
    P.arm(c, C.ESKIN, -0.12, -0.03, -0.198, 0.055, 0.042);
    K.limb(c, C.EGOLD, 0.048, [-0.143, -0.003, -0.151, 0.005]); K.limb(c, C.EGOLD, 0.046, [-0.18, 0.036, -0.187, 0.044]);
    P.hand(c, C.ESKIN, -0.205, 0.062, 0.026);
    at('armB');
    P.arm(c, C.ESKIN, 0.12, -0.03, 0.18, 0.06, 0.042);
    K.limb(c, C.EGOLD, 0.048, [0.14, -0.001, 0.147, 0.009]); K.limb(c, C.EGOLD, 0.046, [0.168, 0.041, 0.174, 0.05]);
    // лотос
    K.limb(c, '#4f9a58', 0.012, [0.17, 0.16, 0.188, 0.06, 0.212, -0.03]);
    paint(c, '#6f9ee8', q => { for (const a of [-1.15, 1.15, -0.6, 0.6, 0]) { const x = 0.214 + Math.sin(a) * 0.03, y = -0.044 - Math.cos(a) * 0.03; sh.ell(q, x, y, 0.034, 0.013, a - PI / 2); } }, { lw: 0.009, mat: 'cloth' });
    paint(c, '#ffe08a', q => sh.circle(q, 0.213, -0.038, 0.013), { lw: 0.007, tex: false });
    P.hand(c, C.ESKIN, 0.186, 0.068, 0.026);
    at('head');
    P.head(c, C.ESKIN, 0, -0.145, 0.079);
    M.face(c, 0, -0.145, 0.079, { liner: true, lash: true, brow: 0.1, browCol: '#1d1a24', mouth: 'rgba(168,32,40,1)', smile: 0.18, eye: '#171310' });
    // чёлка и пряди у лица с золотыми трубочками
    paint(c, C.BOB, q => { q.moveTo(-0.092, -0.145); q.bezierCurveTo(-0.1, -0.24, -0.04, -0.25, 0, -0.25); q.bezierCurveTo(0.04, -0.25, 0.1, -0.24, 0.092, -0.145); q.lineTo(0.073, -0.172); q.quadraticCurveTo(0, -0.188, -0.073, -0.172); q.closePath(); }, { lw: 0.012 });
    paint(c, C.BOB, q => { for (const sg of [-1, 1]) { q.moveTo(sg * 0.07, -0.18); q.quadraticCurveTo(sg * 0.108, -0.16, sg * 0.11, -0.03); q.lineTo(sg * 0.078, -0.03); q.quadraticCurveTo(sg * 0.076, -0.11, sg * 0.07, -0.18); q.closePath(); } }, { lw: 0.011 });
    paint(c, C.EGOLD, q => { for (const sg of [-1, 1]) for (const y of [-0.085, -0.045]) sh.rect(q, sg * 0.094 - 0.016, y, sg * 0.094 + 0.016, y + 0.014); }, { lw: 0.007, tex: false });
    // корона с шариками на зубцах — знак ферзя — и урей
    P.crown(c, C.EGOLD, -0.235, 0.09, 0.085, 5, C.TURQ);
    M.uraeus(c, 0, -0.205, 1.15);
  }

  /* Фараон */
  function crook(c, hand) {
    const b = q => { q.moveTo(0.04, 0.095); q.lineTo(-0.1, -0.2); q.bezierCurveTo(-0.135, -0.275, -0.205, -0.262, -0.197, -0.2); q.quadraticCurveTo(-0.193, -0.178, -0.175, -0.17); };
    stroke(c, OUT, 0.047, b); stroke(c, C.EGOLD, 0.027, b);
    c.save(); c.setLineDash([0.03, 0.03]); c.lineCap = 'butt';
    c.beginPath(); b(c); c.strokeStyle = C.LAPIS; c.lineWidth = 0.027; if (!c.__mp) c.stroke();
    c.restore();
    stroke(c, 'rgba(255,255,255,0.45)', 0.005, q => { q.moveTo(0.03, 0.085); q.lineTo(-0.108, -0.205); });
    if (hand) P.hand(c, C.ESKIN, 0, 0, 0.031);
  }
  function flail(c, sway) {
    const s = sway || 0;
    for (const [dx, l] of [[-0.02, 0.13], [0.02, 0.145], [0.06, 0.13]]) {
      const b = q => { q.moveTo(0.115, -0.215); q.quadraticCurveTo(0.14 + dx, -0.19, 0.14 + dx + s, -0.215 + l); };
      stroke(c, OUT, 0.028, b); stroke(c, C.CARNEL, 0.014, b);
      paint(c, C.EGOLD, q => { q.moveTo(0.133 + dx + s, -0.222 + l); q.lineTo(0.147 + dx + s, -0.222 + l); q.lineTo(0.154 + dx + s, -0.18 + l); q.lineTo(0.126 + dx + s, -0.18 + l); q.closePath(); }, { lw: 0.009, tex: false });
    }
    K.limb(c, C.EGOLD, 0.023, [-0.04, 0.095, 0.115, -0.215]);
    stroke(c, C.LAPIS, 0.02, q => { for (const t of [0.15, 0.4, 0.65, 0.88]) sh.line(q, [-0.04 + 0.155 * t, 0.095 - 0.31 * t, -0.04 + 0.155 * (t + 0.05), 0.095 - 0.31 * (t + 0.05)]); });
  }
  function pharaohCrown(c) {
    P.kingCrown(c, C.EGOLD, 0, 0, 0.082, 0.076, { cap: C.CARNEL, gem: C.TURQ, cross: 0.1, crossGem: C.CARNEL });
  }
  function pharaoh(c, o) {
    at('body');
    const robe = q => sh.robe(q, 0.145, 0.225, -0.08, 0.35);
    paint(c, C.LINEN, robe);
    M.folds(c, robe, [[-0.08, 0.14, -0.17, 0.33], [-0.1, 0.1, -0.2, 0.3], [0.08, 0.14, 0.17, 0.33], [0.1, 0.1, 0.2, 0.3]]);
    K.hem(c, robe, C.EGOLD, 0.028, { clip: q => sh.rect(q, -0.4, 0.28, 0.4, 0.5) });
    const ap = q => sh.poly(q, [-0.062, 0.12, 0.062, 0.12, 0.1, 0.32, 0, 0.338, -0.1, 0.32]);
    paint(c, C.LAPIS, ap, { lw: 0.015, mat: 'cloth' });
    stroke(c, C.EGOLD, 0.01, q => { for (const t of [-0.5, 0, 0.5]) sh.line(q, [t * 0.11, 0.13, t * 0.175, 0.33]); });
    K.hem(c, ap, C.EGOLD, 0.013, { lw: 0.015 });
    paint(c, C.EGOLD, q => sh.rrect(q, -0.15, 0.09, 0.15, 0.13, 0.008), { lw: 0.014 });
    paint(c, C.TURQ, q => { for (const x of [-0.11, -0.065, 0.065, 0.11]) sh.rect(q, x - 0.012, 0.1, x + 0.012, 0.12); }, { lw: 0.006, tex: false });
    c.save(); c.translate(0, 0.108); M.scarab(c, 0.038); c.restore();
    at('head');
    M.nemes(c, 0, -0.155, 0.088, 'back');
    at('body');
    M.usekh(c, -0.066, 0.152, 0.112);
    at('handB', 'flail');
    if (!o.bare) { c.save(); c.translate(0.072, 0.075); flail(c); c.restore(); }
    at('handF', 'weapon');
    if (!o.bare) { c.save(); c.translate(-0.072, 0.075); crook(c); c.restore(); }
    at('armB');
    K.limb(c, C.ESKIN, 0.054, [0.148, -0.025, 0.178, 0.075, 0.09, 0.08]);
    K.limb(c, C.EGOLD, 0.06, [0.155, 0.0, 0.16, 0.014]); K.limb(c, C.EGOLD, 0.058, [0.128, 0.078, 0.116, 0.079]);
    at('handB');
    P.hand(c, C.ESKIN, 0.072, 0.078, 0.031);
    at('armF');
    K.limb(c, C.ESKIN, 0.054, [-0.148, -0.025, -0.178, 0.075, -0.09, 0.08]);
    K.limb(c, C.EGOLD, 0.06, [-0.155, 0.0, -0.16, 0.014]); K.limb(c, C.EGOLD, 0.058, [-0.128, 0.078, -0.116, 0.079]);
    at('handF');
    P.hand(c, C.ESKIN, -0.072, 0.078, 0.031);
    at('head');
    P.head(c, C.ESKIN, 0, -0.155, 0.084);
    M.face(c, 0, -0.155, 0.084, { liner: true, brow: 0.8, browCol: '#1d1a24', eye: '#171310', mouth: 'rgba(120,48,30,0.95)', smile: -0.06 });
    M.pbeard(c, 0, -0.083, 0.088);
    M.nemes(c, 0, -0.155, 0.088, 'front');
    at('hat', 'hat');
    c.save(); c.translate(0, -0.222); pharaohCrown(c); c.restore();
    at('head');
    M.uraeus(c, 0, -0.192, 1.2);
  }

  /* Фараон после мата: куча песка, на ней корона, посох и плеть */
  const PILE = { crown: [0.02, 0.215, 0.24], crook: [-0.1, 0.215, -0.5], flail: [0.14, 0.235, 0.72] };
  function pile(q, k) {
    const t = Math.min(1, k), w = 0.27 * (0.35 + 0.65 * Math.min(1, k * 1.25)), h = 0.2 * t;
    q.moveTo(-w, 0.352); q.bezierCurveTo(-w * 0.7, 0.335, -w * 0.5, 0.352 - h * 0.75, -w * 0.18, 0.352 - h); q.quadraticCurveTo(w * 0.05, 0.352 - h * 1.12, w * 0.26, 0.352 - h * 0.9);
    q.bezierCurveTo(w * 0.5, 0.352 - h * 0.62, w * 0.72, 0.34, w, 0.352); q.quadraticCurveTo(w * 0.5, 0.402, 0, 0.402); q.quadraticCurveTo(-w * 0.5, 0.402, -w, 0.352); q.closePath();
  }
  function drawPile(c, k) {
    const b = q => pile(q, k);
    paint(c, C.SAND, b, { lw: 0.015, flat: true });
    c.save(); c.beginPath(); b(c); c.clip();
    if (!c.__mp) { const g = c.createLinearGradient(-0.2, 0.16, 0.24, 0.4); g.addColorStop(0, 'rgba(255,242,200,0.55)'); g.addColorStop(0.45, 'rgba(255,242,200,0)'); g.addColorStop(1, 'rgba(120,76,22,0.5)'); c.fillStyle = g; c.fillRect(-0.4, 0, 0.8, 0.5); }
    if (k < 0.4) { c.restore(); return; }
    stroke(c, 'rgba(146,104,46,0.5)', 0.006, q => { for (const [x, y, w] of [[-0.12, 0.33, 0.07], [0.08, 0.34, 0.09], [-0.02, 0.295, 0.06], [0.1, 0.3, 0.05], [-0.04, 0.37, 0.12]]) { q.moveTo(x - w, y); q.quadraticCurveTo(x - w * 0.4, y - 0.014, x, y); q.quadraticCurveTo(x + w * 0.4, y + 0.014, x + w, y); } });
    c.restore();
  }
  function sandKing(c) {
    const put = (e, fn, z) => { c.save(); c.translate(e[0], e[1]); c.rotate(e[2]); c.scale(z || 1, z || 1); fn(c); c.restore(); };
    put(PILE.crook, g => crook(g), 0.95); put(PILE.flail, g => flail(g), 0.9);
    drawPile(c, 1);
    // клочок немеса выглядывает из песка
    paint(c, C.LAPIS, q => { q.moveTo(-0.2, 0.345); q.quadraticCurveTo(-0.17, 0.295, -0.1, 0.3); q.lineTo(-0.085, 0.335); q.quadraticCurveTo(-0.14, 0.34, -0.17, 0.365); q.closePath(); }, { lw: 0.011, mat: 'cloth' });
    stroke(c, C.EGOLD, 0.01, q => { sh.line(q, [-0.165, 0.318, -0.15, 0.345]); sh.line(q, [-0.128, 0.305, -0.115, 0.335]); });
    put(PILE.crown, g => pharaohCrown(g), 1.05);
    paint(c, C.SAND, q => { q.moveTo(-0.07, 0.232); q.quadraticCurveTo(-0.02, 0.19, 0.03, 0.205); q.quadraticCurveTo(0.09, 0.2, 0.12, 0.25); q.quadraticCurveTo(0.03, 0.275, -0.07, 0.232); q.closePath(); }, { line: false, flat: true });
  }

  /* ------------------------- Анимации взятия ------------------------- */

  // МУМИЯ: бинты вылетают из рук, обматывают жертву с ног до головы и стягивают.
  async function mummyCapture(a) {
    const s = a.attacker, v = a.victim, u = a.unit, S = a.size, pp = s.puppet;
    const st = K.stand(a, 0.92), dir = st.dir;
    a.sound('wail');
    await a.all(K.walk(a, s, st.x, st.y, { speed: 0.8 }), K.faceDir(a, s, dir));
    if (pp) pp.to({ armF: { r: 0.3 }, armB: { r: 0.35 }, head: { r: -0.1 }, body: { r: 0.06 } }, 200, 'outQuad');
    a.tremble(v, 360, 1.6);
    await a.wait(200);
    if (pp) pp.to({ armF: { r: -0.12 }, armB: { r: -0.05 }, body: { r: -0.1 } }, 110, 'inQuad');
    const h0 = () => M.at(a, v, s, -0.32, -0.02, 'armF'), h1 = () => M.at(a, v, s, -0.2, 0.06, 'armB');
    const pts = [[0, 0.16], [0, -0.02], [0, -0.16]].map(p => M.at(a, v, v, p[0], p[1]));
    let k = 0, sway = S * 0.09, wr = 0, al = 1;
    const offR = a.layer(ctx => {
      if (k <= 0) return;
      ctx.globalAlpha = al;
      const A = h0(), B = h1(), ph = a.scene.time / 70;
      [[B, pts[0]], [A, pts[1]], [A, pts[2]]].forEach(([p, q], i) => {
        // пока мотают, конец бинта бегает вокруг жертвы
        const spin = wr > 0 && wr < 1 ? Math.cos(a.scene.time / 55 + i * 2.1) * S * 0.2 : 0, kk = Math.max(0, Math.min(1, k * 1.25 - i * 0.12));
        if (kk > 0) M.ribbon(ctx, p, { x: q.x + spin, y: q.y - (wr * S * 0.1) }, kk, S * 0.045, sway, ph + i * 2);
      });
    }, 'over', v);
    a.sound('arrow'); a.sound('wrapping');
    await a.tween(230, e => { k = e; }, 'outQuad');
    K.pose(a, v, { armF: { r: -0.15 }, armB: { r: 0.15 }, head: { r: 0 }, body: { r: 0 }, mhead: { r: 0 } }, 120, 'outQuad');
    await a.wait(120);
    if (v.puppet) v.puppet.drop(['weapon', 'shield'], dir);
    await a.wait(30);
    M.freeze(a, v);
    const base = v.image || a.scene.spriteImage(v, true);
    let lastN = -1;
    a.sound('wrapping');
    await a.tween(780, (e, t) => {
      wr = t; const n = Math.floor(t * 39);
      if (n !== lastN) { lastN = n; v.image = M.bandaged(a, v, t, base); }
      v.ox = Math.sin(t * 70) * 1.6 * u; sway = S * 0.09 * (1 - 0.5 * t);
    }, 'linear');
    v.image = M.bandaged(a, v, 1, base); wr = 1; v.ox = 0;
    // стягивает рывками
    if (pp) pp.to({ armF: { r: 0.5 }, armB: { r: 0.55 }, body: { r: 0.14 }, head: { r: 0.1 } }, 420, 'inOutQuad');
    sway = S * 0.015; v.pivotY = 0.36;
    const vs = Math.sign(v.sx) || 1;
    for (const w of [0.82, 0.62, 0.4]) {
      a.sound('crunch');
      const w0 = Math.abs(v.sx), h0v = v.sy;
      await a.tween(120, (e, t) => { v.sx = vs * a.lerp(w0, w, e); v.sy = a.lerp(h0v, 1 + (1 - w) * 0.18, e); s.ox = -dir * 3 * u * Math.sin(PI * t); }, 'outBack');
      a.shake(3, 120, { x: 1, y: 0 });
      await a.wait(45);
    }
    a.sound('puff'); a.sound('snap');
    a.impact(v.x, v.y - S * 0.05, { power: 1.1, dir: null, target: v, color: '#f4e8c8' });
    const c0 = K.world(a, v, 0, 0);
    M.sandDust(a, c0.x, c0.y, { count: 16, speed: 90, size: 10 });
    a.burst(c0.x, c0.y, { count: 16, colors: [C.WRAP, '#f4ebd2', C.WRAPD], shape: 'leaf', speed: 190, size: 4.5, life: 1000, gravity: 260, drag: 1, spin: 9, floor: v.y + S * 0.34 });
    v.visible = false;
    a.decal(M.wrapDecal, a.victimAt.x, a.victimAt.y, { life: 7000 });
    a.tween(220, e => { k = 1 - e; al = 1 - e * 0.4; }, 'inQuad').then(offR);
    if (pp) pp.to({ armF: { r: 0 }, armB: { r: 0 }, body: { r: 0 }, head: { r: 0 } }, 320, 'inOutQuad');
    await a.wait(260);
    await K.finish(a, { speed: 0.85 });
  }

  // СФИНКС: загадывает загадку; вопрос багровеет — ответ неверный, и лев прыгает с когтями.
  async function sphinxCapture(a) {
    const s = a.attacker, v = a.victim, u = a.unit, S = a.size;
    const dir = K.dirSign(a, s, v.x);
    await K.faceDir(a, s, dir);
    let eyes = 0;
    const offE = K.attach(a, s, c => { if (eyes > 0) for (const sg of [-1, 1]) glow(c, -0.085 + sg * 0.036, -0.14, 0.055, '#ffd24b', eyes); }, { bone: 'mhead' });
    K.pose(a, s, { mhead: { r: 0.1 }, tail: { r: -0.3 } }, 300, 'outQuad');
    a.sound('riddle');
    const q = { k: 0, r: -0.2, al: 1, bad: 0 };
    const qy = Math.max(S * 0.34, v.y - S * 0.82), side = v.y - S * 0.82 < S * 0.34 ? (v.x > S * 4 ? -1 : 1) : 0;   // на последней горизонтали знак встаёт сбоку
    const qx = v.x + side * S * 0.55;
    const offQ = a.layer(ctx => {
      if (q.k <= 0.01) return;
      ctx.globalAlpha = q.al; ctx.translate(qx, qy); ctx.rotate(q.r); ctx.scale(q.k, q.k);
      K.glow(ctx, 0, 0, S * 0.42, q.bad > 0.5 ? '#ff4a2e' : '#ffd24b', 0.6);
      ctx.font = `900 ${Math.round(S * 0.62)}px Georgia, "Times New Roman", serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      ctx.lineWidth = S * 0.09; ctx.strokeStyle = '#2a1a08'; ctx.strokeText('?', 0, 0);
      const g = ctx.createLinearGradient(0, -S * 0.3, 0, S * 0.3);
      if (q.bad > 0.5) { g.addColorStop(0, '#ff9a6a'); g.addColorStop(1, '#c81f14'); } else { g.addColorStop(0, '#fff3b8'); g.addColorStop(0.5, '#f0bd3a'); g.addColorStop(1, '#b9791a'); }
      ctx.fillStyle = g; ctx.fillText('?', 0, 0);
    }, 'over', v);
    await a.tween(300, e => { q.k = e; q.r = -0.2 * (1 - e); eyes = 0.8 * e; }, 'outBack');
    // жертва думает: голова туда-сюда
    const vp = v.puppet;
    if (vp) { vp.to({ head: { r: 0.22 }, mhead: { r: 0.15 }, roof: { r: 0.04 }, armB: { r: -1.2 } }, 220, 'inOutQuad').then(() => vp.to({ head: { r: -0.2 }, mhead: { r: -0.12 }, roof: { r: -0.04 } }, 260, 'inOutQuad')); }
    await a.tween(560, (e, t) => { q.r = Math.sin(t * PI * 4) * 0.12; if (!vp) v.rot = Math.sin(t * PI * 2) * 0.05; }, 'linear');
    v.rot = 0;
    q.bad = 1; a.sound('gong');
    await a.tween(200, (e, t) => { q.k = 1 + 0.35 * Math.sin(PI * t); q.r = a.rand(-0.06, 0.06); eyes = 1; }, 'linear');
    const qp = a.lift(v, qx, qy);
    a.burst(qp.x, qp.y, { count: 16, colors: ['#ff6a3a', '#ffb03a', '#c81f14'], shape: 'shard', speed: 220, size: 4, life: 700, gravity: 500, spin: 9 });
    q.al = 0; offQ();
    // рык, припал к земле — прыжок
    a.sound('lion');
    if (vp) vp.to({ armF: { r: 1.8 }, armB: { r: -1.8 }, head: { r: 0.2 }, mhead: { r: 0.3 } }, 160, 'outQuad');
    a.tremble(v, 420, 2);
    s.pivotY = 0.38;
    K.pose(a, s, { mount: { r: -0.05 }, mhead: { r: -0.08, x: -0.01 }, pawF: { r: 0.12 }, pawB: { r: 0.2 }, tail: { r: 0.6 } }, 220, 'outQuad');
    await a.tween(230, e => { s.sy = 1 - 0.14 * e; s.ox = -dir * S * 0.07 * e; }, 'outQuad');
    const x0 = s.x, y0 = s.y, tx = v.x - dir * S * 0.24, ty = v.y - S * 0.02, d = Math.hypot(tx - x0, ty - y0) / S, pk = Math.min(S * 0.75, Math.max(S * 0.3, Math.min(y0, ty) + S * 0.15));
    M.sandDust(a, s.x, s.y + S * 0.33, { count: 9 });
    K.pose(a, s, { mount: { r: 0.22 }, mhead: { r: -0.05 }, pawF: { r: 0.75 }, pawB: { r: 0.95 }, tail: { r: -0.5 } }, 170, 'outQuad');
    a.sound('whoosh');
    const fl = 270 + d * 70;
    a.wait(fl * 0.68).then(() => K.pose(a, s, { mount: { r: -0.12 }, pawF: { r: -0.35 }, pawB: { r: -0.2 } }, fl * 0.3, 'inQuad'));
    await a.tween(fl, (e, t) => { s.x = a.lerp(x0, tx, e); s.y = a.lerp(y0, ty, e); s.z = Math.sin(PI * Math.min(1, t * 1.05)) * pk + S * 0.1 * t; s.sy = 1 + 0.08 * Math.sin(PI * t); s.ox = -dir * S * 0.07 * (1 - e); }, 'inOutSine');
    s.sy = 1; s.ox = 0;
    // три следа когтей
    a.sound('chop'); a.sound('hit');
    a.impact(v.x, v.y - S * 0.08, { power: 1.7, shake: 8, dir: { x: dir, y: 0.5 } });
    const cx = v.x, cy = v.y - S * 0.05;
    a.effect(300, (ctx, t) => {
      ctx.translate(cx, cy); ctx.scale(dir, 1); ctx.globalAlpha = 1 - t * t; ctx.lineCap = 'round';
      for (let i = -1; i <= 1; i++) for (const [w, col] of [[0.06, '#7a1c10'], [0.032, '#fff2c8']]) { const g = Math.min(1, t * 4); ctx.strokeStyle = col; ctx.lineWidth = S * w * (1 - t * 0.6); ctx.beginPath(); ctx.moveTo(-S * 0.2 + i * S * 0.13, -S * 0.34); ctx.quadraticCurveTo(S * 0.1 + i * S * 0.13, -S * 0.1 * g, (-0.2 + 0.38 * g + i * 0.13) * S, (-0.34 + 0.66 * g) * S); ctx.stroke(); }
    }, 'over', v);
    a.decal('slash', a.victimAt.x, a.victimAt.y, { n: 4, r: 0.46, angle: dir * 0.5 });
    M.sand(a, v.x, v.y + S * 0.2, { count: 14 });
    const fall = K.knockBack(a, v, dir, { dist: 0.4, ms: 520 });
    await a.tween(150, e => { s.z = S * 0.1 * (1 - e); }, 'inQuad');
    K.pose(a, s, { mount: { r: 0 }, mhead: { r: 0.12 }, pawF: { r: 0 }, pawB: { r: 0 }, tail: { r: 0.2 } }, 220, 'outQuad');
    a.tween(400, e => { eyes = 1 - e; }).then(offE);
    await fall;
    s.pivotY = 0;
    K.pose(a, s, { mhead: { r: 0 }, tail: { r: 0 } }, 300, 'inOutQuad');
    await K.finish(a, { hop: 5, waddle: 0.03 });
  }

  /** Сердце: середина (0, 0), размер k. */
  function heart(c, k) {
    glow(c, 0, 0, k * 2, '#ff5a44', 0.7);
    paint(c, '#d42a2a', q => { q.moveTo(0, k * 0.95); q.bezierCurveTo(-k * 1.35, 0, -k * 0.85, -k * 1.05, 0, -k * 0.35); q.bezierCurveTo(k * 0.85, -k * 1.05, k * 1.35, 0, 0, k * 0.95); q.closePath(); }, { lw: 0.011, mat: 'candy', tex: false });
  }
  function maat(c, k) {
    paint(c, '#f7fbff', q => { q.moveTo(0, k); q.bezierCurveTo(-k * 0.75, k * 0.3, -k * 0.6, -k * 0.9, k * 0.25, -k * 1.1); q.bezierCurveTo(k * 0.75, -k * 0.4, k * 0.6, k * 0.4, 0, k); q.closePath(); }, { lw: 0.009, tex: false });
    stroke(c, 'rgba(80,110,160,0.7)', 0.006, q => { q.moveTo(0, k * 1.2); q.quadraticCurveTo(-k * 0.1, -k * 0.2, k * 0.2, -k * 0.9); });
  }

  // ЖРЕЦ АНУБИСА: сердце жертвы кладут на весы против пера Маат; оно тяжелее — и песок уходит из-под ног.
  async function anubiteCapture(a) {
    const s = a.attacker, v = a.victim, u = a.unit, S = a.size;
    const dir = K.dirSign(a, s, v.x);
    await K.faceDir(a, s, dir);
    let gl = 0;
    const offG = K.attach(a, s, c => glow(c, -0.22, -0.31, 0.15, '#5ff2dc', gl), { bone: 'handF' });
    a.sound('gong');
    K.pose(a, s, { armF: { r: 0.45 }, handF: { r: -0.45 }, armB: { r: -1.2 }, head: { r: 0.12 } }, 380, 'outBack');
    // весы над жертвой (у верхнего края доски — ниже, поверх неё)
    const top = Math.max(S * 0.28, v.y - S * 1.02), B = { k: 0, tilt: 0, al: 1 }, ARM = 0.34;
    const H = { x: 0, y: 0, k: 0, on: false };
    const cw = { x: v.x, y: v.y - S * 0.02 };
    const pan = sg => { const c0 = Math.cos(B.tilt), s0 = Math.sin(B.tilt); return { x: v.x + sg * ARM * S * c0, y: top + sg * ARM * S * s0 + S * 0.3 }; };
    const offW = a.layer(ctx => {
      if (B.k <= 0.01) return;
      ctx.globalAlpha = B.al; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.save(); ctx.translate(v.x, top); ctx.scale(S * B.k, S * B.k);
      glow(ctx, 0, 0.05, 0.5, '#ffcf5a', 0.35);
      ctx.save(); ctx.rotate(B.tilt);
      K.limb(ctx, C.EGOLD, 0.024, [-ARM, 0, ARM, 0]);
      paint(ctx, C.EGOLD, q => { sh.circle(q, -ARM, 0, 0.02); sh.circle(q, ARM, 0, 0.02); }, { lw: 0.01, tex: false });
      ctx.restore();
      paint(ctx, C.LAPIS, q => sh.circle(q, 0, 0, 0.038), { lw: 0.012 });
      ctx.save(); ctx.translate(0, -0.005); wedjat(ctx, 0.032, '#ffd86e'); ctx.restore();
      for (const sg of [-1, 1]) {
        const px = sg * ARM * Math.cos(B.tilt), py = sg * ARM * Math.sin(B.tilt);
        stroke(ctx, OUT, 0.012, q => { sh.line(q, [px, py, px - 0.09, py + 0.28]); sh.line(q, [px, py, px + 0.09, py + 0.28]); });
        stroke(ctx, C.EGOLD, 0.006, q => { sh.line(q, [px, py, px - 0.09, py + 0.28]); sh.line(q, [px, py, px + 0.09, py + 0.28]); });
        if (sg * dir > 0) { ctx.save(); ctx.translate(px, py + 0.225); maat(ctx, 0.05); ctx.restore(); }
        else if (H.on) { ctx.save(); ctx.translate(px, py + 0.235); heart(ctx, 0.048 * (1 + 0.1 * Math.sin(a.scene.time / 70))); ctx.restore(); }
        paint(ctx, C.EGOLD, q => { q.moveTo(px - 0.115, py + 0.275); q.lineTo(px + 0.115, py + 0.275); q.quadraticCurveTo(px + 0.08, py + 0.345, px, py + 0.345); q.quadraticCurveTo(px - 0.08, py + 0.345, px - 0.115, py + 0.275); q.closePath(); }, { lw: 0.011 });
      }
      ctx.restore();
      if (!H.on && H.k > 0) { ctx.save(); ctx.translate(H.x, H.y); ctx.scale(S, S); heart(ctx, 0.048 * H.k); ctx.restore(); }
    }, 'over', v);
    await a.tween(340, e => { B.k = e; gl = e; B.tilt = dir * 0.1 * e; }, 'outBack');
    // сердце вылетает из груди на чашу
    a.sound('heartbeat');
    K.pose(a, v, { armF: { r: 1.1 }, armB: { r: -1.1 }, body: { r: 0.1 }, head: { r: 0.22 }, mhead: { r: 0.2 } }, 260, 'outBack');
    a.tremble(v, 1100, 1.2);
    const ps = -dir;
    await a.tween(420, (e, t) => { const p = pan(ps); H.k = Math.min(1, t * 3); H.x = a.lerp(cw.x, p.x, e); H.y = a.lerp(cw.y, p.y - S * 0.065, e) - Math.sin(PI * t) * S * 0.12; }, 'inOutSine');
    H.on = true; a.sound('clink'); a.sound('heartbeat');
    // чаши колеблются — сердце перевешивает
    const t0 = B.tilt, t1 = dir * 0.42;
    await a.tween(620, (e, t) => { B.tilt = a.lerp(t0, -t1, e) + Math.sin(t * PI * 5) * 0.12 * (1 - t); }, 'inQuad');
    a.sound('gong'); a.sound('growl');
    a.shake(4, 240, { x: 0, y: 1 });
    // врата в загробный мир
    let gate = 0;
    const gy = v.y + S * 0.34;
    const offD = a.layer(ctx => {
      if (gate <= 0.01) return;
      ctx.save(); ctx.translate(v.x, gy); ctx.scale(1, 0.36);
      const R = S * 0.46 * gate, g = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
      g.addColorStop(0, '#05030a'); g.addColorStop(0.7, '#140c22'); g.addColorStop(1, '#2a1a3a');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, PI * 2); ctx.fill();
      ctx.strokeStyle = '#e2b53b'; ctx.lineWidth = S * 0.035; ctx.stroke();
      const r0 = a.scene.time / 260;
      for (let i = 0; i < 4; i++) { ctx.strokeStyle = i % 2 ? 'rgba(95,242,220,0.75)' : 'rgba(226,181,59,0.7)'; ctx.lineWidth = S * 0.02; ctx.beginPath(); for (let k = 0; k <= 14; k++) { const t = k / 14, an = r0 + i * PI / 2 + t * 3.4, r = R * (0.92 - 0.8 * t); k ? ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r) : ctx.moveTo(Math.cos(an) * r, Math.sin(an) * r); } ctx.stroke(); }
      ctx.restore();
    }, 'under');
    await a.tween(240, e => { gate = e; }, 'outBack');
    a.sound('wail');
    let sink = 0;
    const vs = Math.sign(v.sx) || 1;
    v.shadow = false;
    v.clip = (ctx, S2) => ctx.rect(-S2 * 1.5, -S2 * 2, S2 * 3, S2 * 2.36 - sink / (v.sy || 1));
    if (v.puppet) v.puppet.to({ armF: { r: 2.6 }, armB: { r: -2.6 }, head: { r: 0.3 } }, 300, 'outQuad');
    a.tween(420, e => { B.al = 1 - e; B.k = 1 + 0.15 * e; }, 'inQuad').then(offW);
    await a.tween(640, (e, t) => {
      sink = S * 0.98 * e; v.oy = sink; v.sx = vs * (1 - 0.35 * e) * (1 + 0.04 * Math.sin(t * 40));
      const an = a.rand(0, PI * 2);
      a.emit({ x: v.x + Math.cos(an) * S * 0.4, y: gy + Math.sin(an) * S * 0.13, vx: -Math.cos(an) * 90 * u, vy: -Math.sin(an) * 30 * u, size: a.rand(1.2, 2.2) * u, color: a.pick(M.SANDS.concat(['#5ff2dc'])), shape: 'square', life: 380 });
    }, 'inQuad');
    v.visible = false; v.clip = null; v.oy = 0;
    a.sound('puff');
    const gp = { x: v.x, y: gy - S * 0.04 };
    a.smoke(gp.x, gp.y, { count: 8, speed: 35, size: 8, gravity: -30, colors: ['rgba(30,18,44,0.6)', 'rgba(70,50,100,0.45)'] });
    K.pose(a, s, { armF: { r: 0 }, handF: { r: 0 }, armB: { r: 0 }, head: { r: 0 } }, 360, 'inOutQuad');
    await a.tween(260, e => { gate = 1 - e; gl = 1 - e; }, 'inQuad');
    offD(); offG();
    a.decal(M.sandDecal, a.victimAt.x, a.victimAt.y, { r: 0.36 });
    await K.finish(a, { hop: 2 });
  }

  // ПИРАМИДА: двери открываются, рой золотых скарабеев захлёстывает жертву и уносит её по песчинке.
  async function pyramidCapture(a) {
    const s = a.attacker, v = a.victim, u = a.unit, S = a.size, pp = s.puppet;
    // скарабеи заранее нарисованы: три фазы шага
    const r = S * 0.066, px = Math.max(16, Math.ceil(r * 3 * (a.view.dpr || 1) * 1.6)), imgs = [0, 2.1, 4.2].map(t => {
      const cv = document.createElement('canvas'); cv.width = cv.height = px;
      const g = cv.getContext('2d'); g.translate(px / 2, px / 2); g.scale(px / 0.3, px / 0.3); g.lineJoin = 'round'; g.lineCap = 'round';
      M.scarab(g, 0.1, { t });
      return cv;
    });
    let gl = 0;
    const offG = K.attach(a, s, c => { glow(c, PYR.door[0], 0.29, 0.16, '#5ff2dc', gl); });
    const offC = K.attach(a, s, c => { glow(c, 0, -0.3, 0.26, '#ffd24b', gl * 0.8); }, { bone: 'cap' });
    a.sound('gong'); a.sound('stomp');
    if (pp) pp.to({ cap: { y: -0.05 } }, 360, 'outQuad');
    a.tremble(s, 420, 1.2);
    await a.tween(360, e => { gl = e; }, 'outQuad');
    a.sound('skitter');
    const door = M.at(a, v, s, PYR.door[0], 0.33), N = 46, bugs = [], dx = v.x - door.x, dy = v.y + S * 0.33 - door.y, L = Math.hypot(dx, dy) || 1, run = 300 + L / S * 130;
    for (let i = 0; i < N; i++) {
      const ux = a.rand(-0.2, 0.2), uy = a.rand(-0.36, 0.33), w = Math.sqrt(Math.max(0, 1 - Math.pow((uy + 0.02) / 0.42, 2)));
      bugs.push({ t0: i / N * 520 + a.rand(0, 50), side: a.rand(-0.16, 0.16) * S, wob: a.rand(0, 6), hx: a.rand(-0.16, 0.16), tx: ux * w, ty: uy, x: door.x, y: door.y, an: 0, al: 0, ph: i, out: a.rand(0, PI * 2), sp: a.rand(0.5, 1.1) });
    }
    let clock = 0;
    const climb = 300;
    const offB = a.layer(ctx => {
      for (const b of bugs) {
        if (b.al <= 0.01) continue;
        const z = b.z || 1;
        ctx.save(); ctx.globalAlpha = b.al; ctx.translate(b.x, b.y); ctx.rotate(b.an); ctx.drawImage(imgs[(Math.floor(a.scene.time / 45) + b.ph) % 3], -r * 1.5 * z, -r * 1.5 * z, r * 3 * z, r * 3 * z); ctx.restore();
      }
    }, 'over', v);
    const place = ms => {
      for (const b of bugs) {
        const t = ms - b.t0;
        if (t < 0) { b.al = 0; continue; }
        const ox = b.x, oy = b.y;
        b.al = Math.min(1, t / 60);
        if (t < run) {
          const e = t / run, nx = -dy / L, ny = dx / L, w = Math.sin(e * PI) * b.side + Math.sin(e * 9 + b.wob) * S * 0.03;
          b.x = door.x + dx * e + nx * w + b.hx * S * e; b.y = door.y + dy * e + ny * w;
        } else {
          const e = Math.min(1, (t - run) / climb), p = { x: v.x + (b.hx + (b.tx - b.hx) * e) * S, y: v.y + (0.33 + (b.ty - 0.33) * e) * S };
          b.x = p.x + Math.sin(ms / 90 + b.wob) * S * 0.012; b.y = p.y + Math.cos(ms / 80 + b.wob) * S * 0.012;
        }
        if (Math.hypot(b.x - ox, b.y - oy) > 0.2 * u) b.an = Math.atan2(b.y - oy, b.x - ox) + PI / 2;
      }
    };
    const total = 520 + run + climb + 60, vp = v.puppet;
    a.wait(run * 0.7).then(() => { if (vp) { vp.flail = 0.8; } a.tremble(v, total - run * 0.7, 2); a.sound('skitter'); });
    v.tint = '#3a2a10';
    await a.tween(total, (e, t) => { clock = t * total; place(clock); const c0 = Math.max(0, (clock - run) / (total - run)); v.tintAmount = 0.6 * c0; if (Math.random() < 0.4) { const g = Math.min(1, clock / run) * Math.random(), p = a.lift(v, door.x + dx * g, door.y + dy * g); M.sandDust(a, p.x, p.y, { count: 1, speed: 20, size: 4 }); } }, 'linear');
    // осталась одна оболочка — осыпается, рой расползается
    a.sound('sandfall'); a.sound('crumble');
    M.freeze(a, v);
    const dis = a.dissolve(v, { colors: ['#e2b53b', '#b98a2a', '#f3d98a', '#8a6420'], shape: 'square', speed: 45, spread: 1.6, gravity: 420, life: 800, sweep: 'down', sweepMs: 340, step: 3.4, drag: 0.5, floor: v.y + S * 0.34 });
    a.decal(M.sandDecal, a.victimAt.x, a.victimAt.y, { r: 0.38 });
    const st = bugs.map(b => [b.x, b.y]);
    await a.tween(560, (e, t) => {
      bugs.forEach((b, i) => {
        const gx = v.x + Math.cos(b.out) * S * 0.3, gyy = v.y + S * 0.33 + Math.sin(b.out) * S * 0.1, k = Math.min(1, t / 0.45), m = Math.max(0, (t - 0.45) / 0.55);
        const ox = b.x, oy = b.y;
        b.x = a.lerp(st[i][0], gx, k) + Math.cos(b.out) * S * 0.5 * m * b.sp; b.y = a.lerp(st[i][1], gyy, k * k) + Math.sin(b.out) * S * 0.2 * m * b.sp;
        if (Math.hypot(b.x - ox, b.y - oy) > 0.2 * u) b.an = Math.atan2(b.y - oy, b.x - ox) + PI / 2;
        b.al = 1 - m;
      });
      gl = 1 - t;
    }, 'linear');
    offB(); offG(); offC();
    if (pp) pp.to({ cap: { y: 0 } }, 400, 'inOutQuad');
    const trail = a.layer(() => { if (Math.random() < 0.35) M.sandDust(a, s.x, s.y + S * 0.33, { count: 1, speed: 25, size: 6 }); });
    await K.walk(a, s, a.to.x, a.to.y, { hop: 0, waddle: 0.03, speed: 0.85 });
    trail();
    await dis;
  }

  /** Голова крокодила из воды: (0, 0) — уровень воды, пасть вверх, open — угол раскрытия. */
  function croc(c, open) {
    for (const sg of [1, -1]) {
      c.save(); c.translate(sg * 0.05, 0.1); c.rotate(sg * open * 0.5); c.scale(sg, 1);
      // внутренность пасти и зубы
      paint(c, '#c8565a', q => { q.moveTo(-0.05, 0.02); q.lineTo(-0.02, -0.62); q.lineTo(0.05, -0.64); q.lineTo(0.12, 0.02); q.closePath(); }, { lw: 0.012, tex: false });
      paint(c, '#fffdf2', q => { for (let i = 0; i < 8; i++) { const y = -0.1 - i * 0.068; sh.poly(q, [-0.028 + i * 0.002, y, -0.085 + i * 0.004, y - 0.026, -0.022 + i * 0.002, y - 0.05]); } }, { lw: 0.009, tex: false });
      const hide = q => { q.moveTo(-0.03, 0.08); q.lineTo(-0.018, -0.06); q.quadraticCurveTo(-0.012, -0.35, -0.02, -0.64); q.quadraticCurveTo(0.0, -0.72, 0.07, -0.695); q.quadraticCurveTo(0.115, -0.66, 0.095, -0.58); q.quadraticCurveTo(0.1, -0.4, 0.14, -0.24); q.quadraticCurveTo(0.2, -0.14, 0.2, 0.08); q.closePath(); };
      paint(c, sg > 0 ? C.CROC : C.CROCB, hide, { lw: 0.018 });
      if (sg > 0) {
        // верхняя челюсть: глаз, ноздря, бугры
        paint(c, C.CROCD, q => { for (const [x, y, r] of [[0.1, -0.5, 0.016], [0.108, -0.42, 0.018], [0.125, -0.33, 0.02], [0.175, -0.06, 0.022], [0.178, 0.0, 0.02]]) sh.circle(q, x, y, r); }, { lw: 0.009 });
        paint(c, C.CROC, q => sh.circle(q, 0.16, -0.19, 0.05), { lw: 0.015 });
        paint(c, '#ffd24b', q => sh.circle(q, 0.152, -0.196, 0.027), { lw: 0.01, tex: false, emit: true });
        c.fillStyle = OUT; c.beginPath(); sh.ell(c, 0.15, -0.197, 0.02, 0.007, 0.15); c.fill();
        c.fillStyle = OUT; c.beginPath(); sh.ell(c, 0.072, -0.662, 0.014, 0.009, 0.5); c.fill();
        stroke(c, 'rgba(26,46,18,0.5)', 0.007, q => { for (let i = 0; i < 6; i++) { const y = -0.12 - i * 0.08; q.moveTo(0.03, y); q.quadraticCurveTo(0.06, y - 0.02, 0.085, y); } });
      } else stroke(c, 'rgba(120,112,50,0.6)', 0.007, q => { for (let i = 0; i < 8; i++) { const y = 0.0 - i * 0.078; q.moveTo(0.02, y); q.quadraticCurveTo(0.06, y - 0.015, 0.1 + (i < 3 ? 0.05 : 0), y); } });
      c.restore();
    }
  }

  // ЦАРИЦА НИЛА: под жертвой разливается Нил, и крокодил хватает её снизу.
  async function nileCapture(a) {
    const s = a.attacker, v = a.victim, u = a.unit, S = a.size, pp = s.puppet;
    const dir = K.dirSign(a, s, v.x);
    await K.faceDir(a, s, dir);
    let gl = 0;
    const offG = K.attach(a, s, c => glow(c, -0.205, -0.3, 0.17, '#6fd8ff', gl), { bone: 'handF' });
    a.sound('lyre'); a.sound('bubble');
    if (pp) pp.to({ armF: { r: 0.5 }, handF: { r: -0.15 }, armB: { r: -1.0 }, head: { r: 0.1 } }, 360, 'outBack');
    await a.tween(340, e => { gl = e; }, 'outQuad');
    if (pp) pp.to({ armF: { r: -0.25 }, handF: { r: -0.2 } }, 160, 'inQuad');
    // вода: круги, блики
    const gy = v.y + S * 0.34, W0 = { k: 0, al: 1 };
    const offW = a.layer(ctx => {
      if (W0.k <= 0.01) return;
      const R = S * 0.5 * W0.k, t = a.scene.time / 600;
      ctx.save(); ctx.globalAlpha = W0.al; ctx.translate(v.x, gy); ctx.scale(1, 0.38);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
      g.addColorStop(0, '#0f4f6e'); g.addColorStop(0.7, '#1f86a8'); g.addColorStop(1, '#63c6d8');
      ctx.beginPath(); for (let i = 0; i <= 40; i++) { const an = i / 40 * PI * 2, rr = R * (1 + 0.035 * Math.sin(an * 5 + t * 4)); i ? ctx.lineTo(Math.cos(an) * rr, Math.sin(an) * rr) : ctx.moveTo(Math.cos(an) * rr, Math.sin(an) * rr); } ctx.closePath();
      ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = 'rgba(16,48,64,0.8)'; ctx.lineWidth = S * 0.022; ctx.stroke(); ctx.clip();
      for (let i = 0; i < 3; i++) { const q = (t + i / 3) % 1; ctx.strokeStyle = `rgba(225,250,255,${0.7 * (1 - q)})`; ctx.lineWidth = S * 0.025; ctx.beginPath(); ctx.arc(0, 0, R * q, 0, PI * 2); ctx.stroke(); }
      ctx.restore();
    }, 'under');
    a.sound('splashy');
    await a.tween(420, e => { W0.k = e; }, 'outBack');
    // жертва погружается по колено, вокруг кружат глаза-бугорки
    let sink = 0;
    v.shadow = false;
    v.clip = (ctx, S2) => ctx.rect(-S2 * 1.5, -S2 * 2, S2 * 3, S2 * 2.37 - sink);
    K.pose(a, v, { head: { r: -0.2 }, mhead: { r: -0.2 }, armF: { r: 1.3 }, armB: { r: -1.3 } }, 260, 'outBack');
    const ey = { t: 0, al: 0 };
    const offE = a.layer(ctx => {
      if (ey.al <= 0) return;
      const an = -0.6 + ey.t * PI * 1.9, x = v.x + Math.cos(an) * S * 0.34, y = gy + Math.sin(an) * S * 0.1;
      ctx.globalAlpha = ey.al; ctx.translate(x, y); ctx.scale(S * (Math.sin(an) > 0 ? -1 : 1), S); ctx.lineJoin = 'round';
      stroke(ctx, 'rgba(225,250,255,0.85)', 0.012, q => { q.ellipse(0, 0.01, 0.1, 0.026, 0, PI * 0.95, PI * 2.05, true); });
      for (const dx of [-0.035, 0.035]) { paint(ctx, C.CROC, q => { q.moveTo(dx - 0.034, 0.012); q.arc(dx, 0.0, 0.034, PI * 0.9, PI * 2.1); q.closePath(); }, { lw: 0.011 }); paint(ctx, '#ffd24b', q => sh.circle(q, dx, -0.006, 0.016), { lw: 0.007, tex: false, emit: true }); ctx.fillStyle = OUT; ctx.beginPath(); sh.ell(ctx, dx, -0.006, 0.005, 0.013); ctx.fill(); }
    }, 'over', v);
    a.sound('bubble');
    await a.tween(900, (e, t) => {
      sink = S * 0.1 * Math.min(1, t * 3); v.oy = sink + Math.sin(t * 14) * 1.2 * u;
      ey.t = t; ey.al = Math.min(1, t * 6) * Math.min(1, (1 - t) * 8);
      if (Math.random() < 0.3) a.ring(v.x + a.rand(-0.3, 0.3) * S, gy + a.rand(-0.08, 0.08) * S, { to: 12, width: 2, color: '#dff6ff', flat: true, ms: 420, layer: 'under' });
    }, 'linear');
    offE();
    // бросок из глубины
    const cr = { y: 0.95, open: 0.9 };
    const offC = a.layer(ctx => {
      ctx.translate(v.x, gy); ctx.scale(S, S); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.rect(-1, -2, 2, 2.025); ctx.clip();
      ctx.translate(0, cr.y); croc(ctx, cr.open);
    }, 'over', v);
    a.sound('splashy'); a.sound('roar');
    const splash = n => a.burst(v.x, gy - S * 0.03, { count: n, colors: ['#ffffff', '#bdeaf5', '#63c6d8'], shape: 'circle', speed: 290, size: 3, life: 750, gravity: 760, angle: -PI / 2, spread: 1.9, radius: 14, floor: gy + S * 0.04 });
    splash(26);
    K.pose(a, v, { armF: { r: 2.4 }, armB: { r: -2.4 }, head: { r: 0.25 } }, 100, 'outQuad');
    await a.tween(230, e => { cr.y = 0.95 * (1 - e); cr.open = 0.9 + 0.35 * e; }, 'outBack');
    await a.wait(90);
    a.sound('snap'); a.sound('crunch');
    await a.tween(85, e => { cr.open = 1.25 * (1 - e) + 0.04; v.alpha = 1; }, 'inQuad');
    v.visible = false;
    a.impact(v.x, v.y - S * 0.15, { power: 1.7, dir: PI / 2, target: null, shake: 8, color: '#dff6ff' });
    splash(14);
    K.Winter.pop(a, Math.min(S * 7.4, Math.max(S * 0.6, v.x + dir * S * 0.3)), v.y - S * 0.6, 'fx.snap', 'Цап!', '#bff0ff', { size: 18, at: v });
    await a.tween(240, (e, t) => { cr.y = 0.04 * Math.sin(t * PI * 3); }, 'linear');
    // уходит под воду
    a.sound('bubble');
    await a.tween(330, e => { cr.y = 1.0 * e; }, 'inQuad');
    offC(); splash(16); a.sound('splashy');
    v.clip = null; v.oy = 0;
    if (pp) pp.to({ armF: { r: 0 }, handF: { r: 0 }, armB: { r: 0 }, head: { r: 0 } }, 360, 'inOutQuad');
    for (let i = 0; i < 5; i++) a.emit({ x: v.x + a.rand(-0.15, 0.15) * S, y: gy - S * 0.02, vy: -a.rand(15, 45) * u, size: a.rand(2, 4) * u, color: 'rgba(220,246,255,0.8)', shape: 'ring', life: 700, delay: i * 90 });
    await a.tween(420, e => { W0.k = 1 - 0.55 * e; W0.al = 1 - e; gl = 1 - e; }, 'inQuad');
    offW(); offG();
    a.decal('puddle', a.victimAt.x, a.victimAt.y, { color: '#3fa6c2', r: 0.3 });
    await K.finish(a, { hop: 2 });
  }

  /** Песчаный лик фараона: (0, 0) — земля, высота ~1; open — раскрытие рта, al — плотность. */
  function sandFace(c, open, t) {
    const w = (x, y) => Math.sin(t * 5 + x * 9 + y * 7) * 0.012, S1 = '#dcb66c', S2 = '#b98d48', D = '#4a3010';
    const body = q => {
      q.moveTo(-0.5, 0.04); q.bezierCurveTo(-0.52 + w(1, 0), -0.2, -0.44, -0.46 + w(2, 1), -0.33, -0.66); q.bezierCurveTo(-0.26, -0.92 + w(3, 1), 0.26, -0.92 + w(4, 2), 0.33, -0.66);
      q.bezierCurveTo(0.44, -0.46 + w(5, 2), 0.52 + w(6, 1), -0.2, 0.5, 0.04); q.quadraticCurveTo(0, 0.12, -0.5, 0.04); q.closePath();
    };
    stroke(c, D, 0.03, body);
    paint(c, S2, body, { flat: true, line: false });
    // складки немеса — струи песка
    c.save(); c.beginPath(); body(c); c.clip();
    stroke(c, S1, 0.035, q => { for (const sg of [-1, 1]) for (let i = 0; i < 6; i++) { const y = -0.62 + i * 0.125; q.moveTo(sg * 0.2, y - 0.06); q.quadraticCurveTo(sg * 0.36, y + w(i, sg), sg * 0.56, y + 0.07); } });
    stroke(c, S1, 0.03, q => { for (const x of [-0.16, -0.08, 0, 0.08, 0.16]) { q.moveTo(x * 1.1, -0.9); q.lineTo(x * 1.5, -0.66); } });
    c.restore();
    // зернистость: песчинки ползут вниз
    const grain = (b, n, sd) => { c.save(); c.beginPath(); b(c); c.clip(); const R = K.rng(sd); for (let i = 0; i < n; i++) { const x = (R() - 0.5) * 1.05, y = -0.92 + (R() + t * 0.12 * (0.5 + R())) % 1 * 1.0; c.fillStyle = R() < 0.5 ? 'rgba(96,62,20,0.32)' : 'rgba(255,240,196,0.45)'; c.fillRect(x, y, 0.016, 0.016); } c.restore(); };
    const round = (b, w) => { c.save(); c.beginPath(); b(c); c.clip(); const g = c.createLinearGradient(-w, -0.4, w, -0.2); g.addColorStop(0, 'rgba(255,244,204,0.35)'); g.addColorStop(0.45, 'rgba(255,244,204,0)'); g.addColorStop(1, 'rgba(84,50,14,0.5)'); c.fillStyle = g; c.fillRect(-0.7, -1, 1.4, 1.2); c.restore(); };
    round(body, 0.5); grain(body, 130, 7);
    const f = q => { q.moveTo(-0.215, -0.56); q.quadraticCurveTo(0, -0.68, 0.215, -0.56); q.bezierCurveTo(0.25, -0.34, 0.2, -0.08, 0.08 + open * 0.06, 0.0); q.quadraticCurveTo(0, 0.04, -0.08 - open * 0.06, 0.0); q.bezierCurveTo(-0.2, -0.08, -0.25, -0.34, -0.215, -0.56); q.closePath(); };
    stroke(c, rgba(D, 0.7), 0.018, f);
    paint(c, '#d8b473', f, { flat: true, line: false });
    round(f, 0.23); grain(f, 60, 19);
    stroke(c, D, 0.03, q => { for (const sg of [-1, 1]) sh.line(q, [sg * 0.17, -0.52, sg * 0.05, -0.47]); });
    for (const sg of [-1, 1]) {
      paint(c, D, q => { q.moveTo(sg * 0.035, -0.42); q.quadraticCurveTo(sg * 0.11, -0.49, sg * 0.18, -0.43); q.quadraticCurveTo(sg * 0.11, -0.37, sg * 0.035, -0.42); q.closePath(); }, { flat: true, line: false });
      glow(c, sg * 0.105, -0.428, 0.075, '#ffb83a', 0.95);
      c.fillStyle = '#fff0b8'; c.beginPath(); sh.circle(c, sg * 0.105, -0.428, 0.017); c.fill();
    }
    stroke(c, rgba(D, 0.75), 0.014, q => { q.moveTo(-0.025, -0.38); q.quadraticCurveTo(-0.045, -0.3, 0, -0.295); q.quadraticCurveTo(0.045, -0.3, 0.025, -0.38); });
    const mh = 0.02 + 0.15 * open, my = -0.2 + 0.05 * open;
    paint(c, '#2c1a08', q => sh.ell(q, 0, my, 0.075 + 0.06 * open, mh), { flat: true, lw: 0.016 });
    c.save(); c.beginPath(); sh.ell(c, 0, my, 0.075 + 0.06 * open, mh); c.clip();
    stroke(c, 'rgba(232,201,135,0.6)', 0.014, q => { for (let i = -2; i <= 2; i++) { q.moveTo(i * 0.05, my - mh); q.lineTo(i * 0.05 + w(i, 3), my - mh * 0.35); } });
    c.restore();
  }

  // ФАРАОН: вздымает посох и плеть; из песка встаёт исполинский лик и проглатывает жертву.
  async function pharaohCapture(a) {
    const s = a.attacker, v = a.victim, u = a.unit, S = a.size, pp = s.puppet;
    const dir = K.dirSign(a, s, v.x);
    await K.faceDir(a, s, dir);
    a.sound('sandstorm'); a.sound('gong');
    if (pp) pp.to({ armF: { r: 0.75 }, handF: { r: -0.2 }, armB: { r: -0.75 }, handB: { r: 0.2 }, head: { r: 0.12 } }, 460, 'outBack');
    a.tremble(v, 900, 1.4);
    const gy = v.y + S * 0.35, W0 = { k: 0, al: 1, x: 0, open: 0 };
    // ветер: песок несётся от фараона к жертве
    let wind = true;
    (async () => {
      while (wind) {
        for (let i = 0; i < 5; i++) { const f = a.rand(-0.3, 0.5), p = { x: s.x + a.rand(-0.4, 0.4) * S, y: s.y + a.rand(-0.35, 0.4) * S }; a.emit({ x: p.x, y: p.y, vx: (v.x - s.x) * a.rand(1.4, 2.2) + a.rand(-30, 30) * u, vy: (v.y - s.y) * a.rand(1.4, 2.2) + f * 40 * u, size: a.rand(1, 2.2) * u, color: a.pick(M.SANDS), shape: 'square', life: 620 }); }
        await a.wait(28);
      }
    })();
    await a.tween(420, e => { if (Math.random() < 0.5) M.sandDust(a, v.x + a.rand(-0.3, 0.3) * S, gy, { count: 1, speed: 40, size: 8 }); s.z = 4 * u * e; });
    // лик встаёт за жертвой, растёт и раскрывает рот (у верхнего края доски он ниже)
    const z = Math.min(1.16, Math.max(0.86, (v.y + S * 0.28) / S * 0.95));
    const offF = side => a.layer(ctx => {
      if (W0.k <= 0.02) return;
      ctx.globalAlpha = W0.al; ctx.translate(v.x + W0.x * S, gy); ctx.scale(S * z * (0.75 + 0.25 * W0.k), S * z * W0.k); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      sandFace(ctx, W0.open, a.scene.time / 1000);
    }, side, v);
    a.sound('growl');
    // сначала прозрачный — сквозь него видна жертва, потом сгущается
    const off = offF('over');
    K.pose(a, v, { armF: { r: 2.1 }, armB: { r: -2.1 }, head: { r: 0.22 }, mhead: { r: 0.28 } }, 260, 'outQuad');
    if (pp) pp.to({ armF: { r: 1.0 }, armB: { r: -1.0 }, head: { r: 0.16 } }, 420, 'outQuad');
    W0.al = 0.62;
    await a.tween(560, (e, t) => { W0.k = e; W0.open = Math.max(0, (t - 0.45) / 0.55); if (Math.random() < 0.7) M.sand(a, v.x + a.rand(-0.35, 0.35) * S, gy - S * 0.05, { count: 1, speed: 130 }); }, 'outQuad');
    a.sound('roar');
    v.tint = '#d9b36a';
    await a.tween(330, (e, t) => { W0.open = 1 + 0.12 * Math.sin(t * 22); W0.al = a.lerp(0.62, 0.9, e); v.tintAmount = 0.75 * e; v.z = S * 0.07 * e; v.ox = Math.sin(t * 60) * 2 * u; const vs = Math.sign(v.sx) || 1; v.sx = vs * (1 - 0.35 * e); v.sy = 1 - 0.35 * e; }, 'inQuad');
    // захлопнул рот
    if (pp) pp.to({ armF: { r: -0.1 }, armB: { r: 0.1 }, body: { r: -0.05 } }, 110, 'inQuad');
    W0.al = 1; v.visible = false; v.ox = 0;
    a.sound('snap'); a.sound('boom');
    await a.tween(100, e => { W0.open = 1 - e; }, 'inQuad');
    a.impact(v.x, v.y - S * 0.1, { power: 1.9, dir: PI / 2, target: null, shake: 10, color: '#f6e2b0' });
    wind = false;
    await a.wait(150);
    // лик осыпается
    a.sound('sandfall');
    const c0 = a.lift(v, v.x, v.y - S * 0.25);
    M.sand(a, c0.x, c0.y, { count: 46, speed: 210, floor: gy, life: 1200 }); M.sandDust(a, v.x, gy - S * 0.1, { count: 18, speed: 95, size: 12 });
    a.decal(M.sandDecal, a.victimAt.x, a.victimAt.y, { r: 0.46 });
    if (pp) pp.to({ armF: { r: 0 }, handF: { r: 0 }, armB: { r: 0 }, handB: { r: 0 }, head: { r: 0 }, body: { r: 0 } }, 420, 'inOutQuad');
    await a.tween(420, e => { W0.k = 1 - 0.88 * e; W0.al = 1 - e * e; s.z = 4 * u * (1 - e); }, 'inQuad');
    off();
    await K.finish(a, { hop: 2 });
  }

  // Мат: фараон рассыпается песком сверху вниз; корона, посох и плеть падают на кучу.
  async function pharaohSand(a) {
    const S = a.size, u = a.unit, k = a.victim, pp = k.puppet, fac = a.vfac, fig = fac.units.k.scale || 1;
    const vd = await K.Winter.verdict(a, k, {
      glow: '#9fd0ff', ring: '#6fb4ff',
      particle: c => a.emit({ x: c.x + a.rand(-0.15, 0.15) * S, y: c.y - S * 0.1 + a.rand(-0.1, 0.1) * S, vx: (k.x - c.x) * a.rand(1.1, 1.5), vy: (k.y - S * 0.15 - c.y) * a.rand(1.1, 1.5), size: a.rand(1.5, 3) * u, color: a.pick(['#bfe0ff', '#ffffff', '#ffe27a']), shape: 'glow', blend: 'lighter', life: 700, fadeStart: 0.3 }),
      pose: pp ? pp.to({ head: { r: 0.12 }, armF: { r: 0.25 }, armB: { r: -0.25 } }, 520, 'outQuad') : null
    });
    vd.fade();
    a.focus([k], { zoom: 1.85, margin: { t: 2.1, b: 0.8, l: 1.3, r: 1.3 } });
    if (k.sx !== 1) await K.unface(a, k, 160);
    // смотрит на руки: они уже песок
    a.sound('sandfall');
    k.tint = '#d9b36a';
    if (pp) pp.to({ armF: { r: 0.55 }, armB: { r: -0.55 }, head: { r: -0.14 }, body: { r: 0.02 } }, 420, 'outBack');
    await a.tween(620, (e, t) => {
      k.tintAmount = 0.82 * e; k.ox = Math.sin(t * 90) * 0.9 * u;
      if (Math.random() < 0.6) { const p = K.world(a, k, a.rand(-0.2, 0.2), a.rand(-0.3, 0.1)); M.sand(a, p.x, p.y, { count: 1, speed: 25, floor: k.y + S * 0.34 }); }
    }, 'inQuad');
    k.ox = 0;
    const fin = a.addSprite({ type: k.type, color: k.color, x: k.x, y: k.y, layer: 1 });
    Object.assign(fin, { image: a.view.fallenPiece ? a.view.fallenPiece('k', k.color) : null, alpha: 0, shadow: false, trail: false });
    const ptOf = (bone, x, y) => (pp ? pp.point(bone, x, y) : [x, y]), angOf = bone => { if (!pp) return 0; const m = pp.mat(bone); return Math.atan2(m[1], m[0]); };
    const items = [
      { name: 'weapon', from: ptOf('handF', -0.072, 0.075), r0: angOf('handF'), to: PILE.crook, z: 0.95, t0: 0.2, dur: 0.32, draw: g => crook(g), back: true },
      { name: 'flail', from: ptOf('handB', 0.072, 0.075), r0: angOf('handB'), to: PILE.flail, z: 0.9, t0: 0.26, dur: 0.32, draw: g => flail(g), back: true },
      { name: 'hat', from: ptOf('hat', 0, -0.222), r0: angOf('hat'), to: PILE.crown, z: 1.05, t0: 0.02, dur: 0.6, draw: pharaohCrown, spin: PI * 2 }
    ];
    let prog = 0, grow = 0, fade = 1;
    const W = K.Winter;
    const offPad = W.unitLayer(a, fin, ctx => { ctx.globalAlpha = fade; K.base(ctx, k.color, fac.trim); }, { layer: 'under', flat: true });
    const offObj = W.unitLayer(a, fin, ctx => {
      const item = it => {
        const t = Math.max(0, Math.min(1, (prog - it.t0) / it.dur)), e = a.ease.inQuad(t);
        const x = a.lerp(it.from[0], it.to[0], t), y = a.lerp(it.from[1], it.to[1], e) - Math.sin(PI * t) * (it.back ? 0.06 : 0.12);
        ctx.save(); ctx.translate(x, y); ctx.rotate(a.lerp(it.r0, it.to[2] + (it.spin || 0), t)); const z = a.lerp(1, it.z, t); ctx.scale(z, z); it.draw(ctx); ctx.restore();
      };
      ctx.globalAlpha = fade;
      for (const it of items) if (it.back) item(it);
      if (grow > 0.02) drawPile(ctx, grow);
      for (const it of items) if (!it.back) item(it);
    }, { flat: true, fig });
    if (pp) for (const it of items) pp.hide(it.name);
    if (pp) pp.hide('stand');
    // рассыпается: сам король — в песчинки, сверху вниз
    a.sound('crumble'); a.sound('sandfall');
    a.impact(k.x, k.y - S * 0.15, { power: 1.3, dir: PI / 2, target: k, slow: 260, color: '#f6e2b0' });
    const dis = a.dissolve(k, { colors: M.SANDS.concat(['#a87e3c']), shape: 'square', speed: 38, spread: 1.5, gravity: 470, life: 1100, sweep: 'down', sweepMs: 820, step: 2.7, drag: 0.5, floor: k.y + S * 0.35 });
    a.tween(1500, (e, t) => {
      prog = t; grow = Math.min(1, Math.max(0, (t - 0.12) / 0.7));
      for (const it of items) if (!it.hit && t >= it.t0 + it.dur) { it.hit = true; a.sound(it.back ? 'clink' : 'clang'); const p = a.lift(fin, fin.x + it.to[0] * S, fin.y + it.to[1] * S); M.sand(a, p.x, p.y, { count: 8, speed: 80, floor: k.y + S * 0.35 }); }
      if (Math.random() < 0.22) M.sandDust(a, k.x + a.rand(-0.3, 0.3) * S, k.y + S * 0.33, { count: 1, speed: 30, size: 6, life: 600 });
    }, 'linear');
    await a.wait(1540);
    a.sound('knell');
    await a.tween(260, e => { fin.alpha = e; fade = 1; }, 'linear');
    fade = 0; offObj(); offPad();
    fin.shadow = true;
    a.unfocus();
    // ветер сдувает верхушку
    a.sound('whoosh');
    const wd = a.fallDir || 1;
    a.tween(650, () => { if (Math.random() < 0.7) { const p = a.lift(fin, fin.x + a.rand(-0.15, 0.15) * S, fin.y + S * 0.22); a.emit({ x: p.x, y: p.y, vx: wd * a.rand(60, 150) * u, vy: a.rand(-50, -10) * u, size: a.rand(1, 2) * u, color: a.pick(M.SANDS), shape: 'square', life: 700 }); } });
    await a.all(dis, a.wait(700));
  }

  /* ------------------------------ Фракция ------------------------------ */
  K.faction({
    id: 'egyptians', name: 'Египет', proper: 'f', trim: '#c9962e', mate: pharaohSand,
    fallen: { lie: false, draw: sandKing },
    units: {
      p: {
        name: 'Мумия', scale: 0.97, draw: mummy, face: -0.16,
        rig: { gait: 'walk', stride: 0.2, jiggle: { loose: 2 }, bones: { legF: [-0.05, 0.17], legB: [0.05, 0.17], body: [0, 0.17], head: [0, -0.08], loose: [0.1, 0.13, 'body'], armF: [-0.125, -0.035], armB: [0.125, -0.03] } }
      },
      n: {
        name: 'Сфинкс', draw: sphinx, face: -0.155,
        rig: { gait: 'glide', jiggle: { tail: 1.4 }, bones: { mount: [0.12, 0.34], mhead: [-0.06, 0.02], pawF: [-0.04, 0.32, 'mount'], pawB: [-0.06, 0.3, 'mount'], tail: [0.31, 0.27, 'mount'] } }
      },
      b: {
        name: 'Жрец Анубиса', draw: anubite, face: -0.15,
        rig: { gait: 'glide', bones: { body: [0, 0.34], head: [0.01, -0.075], armF: [-0.128, -0.03], handF: [-0.206, 0.072], armB: [0.128, -0.03] } }
      },
      r: {
        name: 'Пирамида', draw: pyramid, face: 0,
        rig: { gait: 'heavy', jiggle: { cap: 0.9 }, bones: { body: [0, 0.34], cap: [0, -0.2, 'body'] } }
      },
      q: {
        name: 'Царица Нила', draw: nileQueen, face: -0.145,
        rig: { gait: 'glide', bones: { body: [0, 0.34], head: [0, -0.085], armF: [-0.12, -0.03], handF: [-0.205, 0.062], armB: [0.12, -0.03] } }
      },
      k: {
        name: 'Фараон', draw: pharaoh, face: -0.155,
        rig: { gait: 'glide', jiggle: { hat: 0.3 }, bones: { body: [0, 0.34], head: [0, -0.085], hat: [0, -0.235, 'head'], armF: [-0.148, -0.025], handF: [-0.072, 0.078], armB: [0.148, -0.025], handB: [0.072, 0.078] } }
      }
    },
    captures: { p: mummyCapture, n: sphinxCapture, b: anubiteCapture, r: pyramidCapture, q: nileCapture, k: pharaohCapture }
  });
})(typeof window !== 'undefined' ? window : globalThis);
