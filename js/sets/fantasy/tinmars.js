/* ==========================================================================
 *  «Заводные жестянки», чёрные — «Марсиане»:
 *  красно-синяя жесть с облупленной краской и ржавчиной, зелёные огни.
 *    Пешка  — марсианчик на колёсах: магнит вырывает у жертвы ключ завода
 *    Конь   — летающая тарелка: луч-притягиватель утаскивает жертву на борт
 *    Слон   — робот-гипнотизёр: спираль и маятник — жертва засыпает
 *    Ладья  — шагающая башня: тепловой луч из фонаря — жертва плавится в лужицу
 *    Ферзь  — робот-осьминог: щупальца хватают жертву, трясут и швыряют прочь
 *    Король — мозг в банке: молнии поднимают жертву и сминают её в кубик
 * ========================================================================== */
(function (root) {
  'use strict';
  const LC = root.LC, K = LC.Fantasy, T = K.Tin;
  const { sh, paint, stroke, glow, PI, OUT, at, part: P } = K;
  const { MRED, NAVY, MSIL, MGOLD, MGLASS, GREEN, PINK, DARK, ROD, CREAM, GOLD } = T.C;
  const { gear, windKey, bellows, claw, antenna, wheel, band, pop, screws, faceDown, springBurst, leavePad } = T;

  /* ------------------------------ Детали ------------------------------ */
  /** Иллюминатор: светящаяся шестерёнка за стеклом. */
  function porthole(c, x, y, r) {
    paint(c, MSIL, q => sh.circle(q, x, y, r), { lw: 0.012 });
    paint(c, MGLASS, q => sh.circle(q, x, y, r * 0.74), { lw: 0.009 });
    glow(c, x, y, r * 0.95, '#5cff6a', 0.4);
    paint(c, '#76e35c', q => gear(q, x + r * 0.08, y + r * 0.06, r * 0.5, 8), { lw: 0.006, evenodd: true, tex: false });
    stroke(c, 'rgba(255,255,255,0.7)', r * 0.09, q => q.arc(x, y, r * 0.56, PI * 1.08, PI * 1.45));
    for (let i = 0; i < 6; i++) { const an = i * PI / 3 + 0.3; K.rivet(c, x + Math.cos(an) * r * 0.87, y + Math.sin(an) * r * 0.87, 0.006); }
  }
  /** Окошко с зелёным светом. */
  function window_(c, x, y, r) {
    paint(c, MSIL, q => sh.circle(q, x, y, r), { lw: 0.011 });
    glow(c, x, y, r * 1.4, '#6dff5a', 0.5);
    paint(c, '#3c8a2e', q => sh.circle(q, x, y, r * 0.68), { lw: 0.008, tex: false });
    stroke(c, 'rgba(230,255,220,0.8)', r * 0.12, q => q.arc(x, y, r * 0.45, PI * 1.1, PI * 1.5));
  }
  /** Подкова-магнит полюсами к −x; (cx, cy) — центр изгиба. */
  function magnet(c, cx, cy) {
    const R1 = 0.058, R0 = 0.026, L = 0.08;
    paint(c, MRED, q => {
      q.moveTo(cx - L, cy - R1); q.lineTo(cx, cy - R1); q.arc(cx, cy, R1, -PI / 2, PI / 2); q.lineTo(cx - L, cy + R1);
      q.lineTo(cx - L, cy + R0); q.lineTo(cx, cy + R0); q.arc(cx, cy, R0, PI / 2, -PI / 2, true); q.lineTo(cx - L, cy - R0); q.closePath();
    }, { lw: 0.012, mat: 'tin' });
    for (const sg of [-1, 1]) paint(c, ROD, q => sh.rect(q, cx - L - 0.002, cy + sg * (R0 + R1) / 2 - (R1 - R0) / 2, cx - L + 0.024, cy + sg * (R0 + R1) / 2 + (R1 - R0) / 2), { lw: 0.011, mat: 'metal' });
  }
  /** Голова-купол с зелёным глазом-циклопом и зубами-зигзагом. */
  function martianHead(c) {
    paint(c, MSIL, q => sh.rrect(q, -0.082, -0.1, 0.082, -0.072, 0.01), { lw: 0.011 });
    const dome = q => { q.moveTo(-0.088, -0.1); q.ellipse(0, -0.1, 0.088, 0.105, 0, PI, 0); q.closePath(); };
    paint(c, NAVY, dome);
    paint(c, MGLASS, q => sh.rrect(q, -0.072, -0.168, 0.05, -0.126, 0.021), { lw: 0.012 });
    glow(c, -0.03, -0.147, 0.065, '#7dff5a', 0.65);
    paint(c, GREEN, q => sh.ell(q, -0.03, -0.147, 0.024, 0.016), { lw: 0.008, bevel: 0.004 });
    c.fillStyle = '#0d2010'; c.beginPath(); sh.ell(c, -0.037, -0.147, 0.007, 0.013); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.85)'; c.beginPath(); sh.circle(c, -0.022, -0.153, 0.005); c.fill();
    teeth(c, -0.05, 0.042, -0.109);
    for (const x of [-0.07, 0.07]) K.rivet(c, x, -0.118, 0.0065, MSIL);
  }
  /** Зубы-зигзаг от x0 до x1 на высоте y. */
  function teeth(c, x0, x1, y) {
    stroke(c, MSIL, 0.008, q => { q.moveTo(x0, y - 0.003); for (let i = 1; i <= 8; i++) q.lineTo(x0 + (x1 - x0) * i / 8, i % 2 ? y + 0.005 : y - 0.005); });
  }
  /** Спираль от центра наружу. */
  function spiral(q, x, y, r, turns, a0) {
    const n = 70;
    for (let i = 0; i <= n; i++) {
      const t = i / n, an = (a0 || 0) + t * turns * PI * 2, rr = r * t;
      const px = x + Math.cos(an) * rr, py = y + Math.sin(an) * rr;
      i ? q.lineTo(px, py) : q.moveTo(px, py);
    }
  }
  function spiralDisc(c, x, y, r) {
    paint(c, CREAM, q => sh.circle(q, x, y, r), { lw: 0.01, tex: false });
    stroke(c, '#1b1622', r * 0.15, q => spiral(q, x, y, r * 0.9, 3));
    K.rivet(c, x, y, r * 0.13, MRED);
  }
  /** Щупальце из колец вдоль кривой (x0, y0) → (x1, y1) с изгибом через (cx, cy). */
  function tentacle(c, x0, y0, cx, cy, x1, y1, r0, r1, n) {
    const pt = t => [(1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1, (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1];
    const [tx, ty] = pt(1);
    paint(c, MRED, q => sh.circle(q, tx, ty, r1 * 1.25), { lw: 0.009 });
    for (let i = n; i >= 0; i--) {
      const t = i / n, [px, py] = pt(t), r = r0 + (r1 - r0) * t;
      paint(c, i % 2 ? NAVY : MSIL, q => sh.circle(q, px, py, r), { lw: 0.009 });
    }
  }

  /* ------------------------------- Юниты ------------------------------- */
  // Пешка — марсианчик
  function martian(c, o) {
    at('root');
    paint(c, NAVY, q => sh.rrect(q, -0.115, 0.232, 0.115, 0.288, 0.014), { lw: 0.012 });
    at('whF'); wheel(c, -0.068, 0.302, 0.046);
    at('whB'); wheel(c, 0.068, 0.302, 0.046);
    at('key', 'key'); windKey(c, 0.1, -0.035, 0.85, MGOLD);
    at('armB');
    bellows(c, NAVY, 0.1, -0.005, 0.135, 0.108, 0.042, 4);
    claw(c, 0.138, 0.123, -0.2, MSIL, MRED);
    at('body');
    paint(c, DARK, q => sh.rrect(q, -0.03, -0.085, 0.03, -0.045, 0.008), { lw: 0.011 });
    const can = q => sh.rrect(q, -0.108, -0.055, 0.108, 0.245, 0.03);
    paint(c, MRED, can);
    paint(c, NAVY, q => sh.rect(q, -0.109, 0.045, 0.109, 0.15), { lw: 0.012 });
    for (const y of [0.0, 0.195]) seam(c, -0.103, 0.103, y);
    porthole(c, -0.005, 0.098, 0.047);
    for (const x of [-0.088, 0.088]) for (const y of [0.062, 0.133]) K.rivet(c, x, y, 0.0075, MSIL);
    paint(c, MSIL, q => sh.circle(q, 0.103, -0.002, 0.026), { lw: 0.011 });
    K.rivet(c, 0.103, -0.002, 0.008);
    at('armF');
    bellows(c, NAVY, -0.1, -0.005, -0.138, 0.078, 0.042, 4);
    paint(c, MSIL, q => sh.circle(q, -0.103, -0.002, 0.026), { lw: 0.011 });
    K.rivet(c, -0.103, -0.002, 0.008);
    at('handF', 'weapon');
    if (!o.bare) magnet(c, -0.128, 0.092);
    at('handF');
    claw(c, -0.14, 0.086, 0.25, MSIL, MRED);
    at('head');
    martianHead(c);
    at('antF'); antenna(c, -0.04, -0.188, -0.074, -0.272, GREEN, '#7dff5a');
    at('antB'); antenna(c, 0.045, -0.185, 0.071, -0.262, MRED);
  }
  /** Шов-выступ на банке: тень и блик. */
  function seam(c, x0, x1, y) {
    stroke(c, 'rgba(40,10,6,0.55)', 0.012, q => sh.line(q, [x0, y + 0.006, x1, y + 0.006]));
    stroke(c, 'rgba(255,225,210,0.55)', 0.006, q => sh.line(q, [x0, y, x1, y]));
  }

  // Конь — летающая тарелка на стойке
  function saucerRod(c) {
    paint(c, MSIL, q => sh.ell(q, 0, 0.332, 0.05, 0.014), { lw: 0.01 });
    K.limb(c, ROD, 0.016, [0, 0.33, 0, 0.08]);
  }
  function saucer(c, o) {
    at('root', 'rod'); saucerRod(c);
    at('key', 'key'); windKey(c, 0.236, -0.012, 0.8, MGOLD);
    at('body');
    paint(c, NAVY, q => { q.moveTo(-0.175, 0.012); q.quadraticCurveTo(-0.1, 0.1, 0, 0.1); q.quadraticCurveTo(0.1, 0.1, 0.175, 0.012); q.closePath(); });
    glow(c, 0, 0.094, 0.07, '#7dff5a', 0.6);
    paint(c, GREEN, q => sh.ell(q, 0, 0.094, 0.042, 0.014), { lw: 0.009 });
    paint(c, MRED, q => sh.ell(q, 0, 0, 0.262, 0.062));
    paint(c, MSIL, q => band(q, 0, 0, 0.262, 0.062, -0.008, 0.018), { lw: 0.01 });
    for (let i = -3; i <= 3; i++) {
      const x = i * 0.068, col = i % 2 ? MGOLD : GREEN;
      glow(c, x, 0.005, 0.03, i % 2 ? '#ffd36a' : '#7dff5a', 0.55);
      paint(c, col, q => sh.circle(q, x, 0.005, 0.011), { lw: 0.007, bevel: 0.003 });
    }
    paint(c, NAVY, q => sh.ell(q, 0, -0.026, 0.16, 0.034), { lw: 0.011 });
    for (const x of [-0.12, 0.12]) K.rivet(c, x, -0.02, 0.0065, MSIL);
    at('head');
    // под колпаком — жестяной конь, как у шахматного коня
    T.horse(c, 0.01, -0.02, 0.86, { body: '#e4e8ec', mane: MRED, trim: MSIL, bridle: NAVY, stud: MGOLD });
    c.fillStyle = 'rgba(190,255,215,0.14)';
    const dome = q => { q.moveTo(-0.13, -0.026); q.ellipse(0, -0.026, 0.13, 0.215, 0, PI, 0); q.closePath(); };
    c.beginPath(); dome(c); c.fill();
    c.lineWidth = K.olw(c, K.LW); c.strokeStyle = OUT; c.stroke();
    stroke(c, 'rgba(255,255,255,0.85)', 0.01, q => q.ellipse(0, -0.026, 0.1, 0.17, 0, PI * 1.12, PI * 1.38));
    at('ant');
    antenna(c, 0, -0.239, 0.012, -0.3, GREEN, '#7dff5a');
  }

  // Слон — робот-гипнотизёр
  function hypno(c, o) {
    at('key', 'key'); windKey(c, 0.108, 0.0, 0.9, MGOLD);
    at('armB');
    bellows(c, NAVY, 0.1, -0.02, 0.14, 0.09, 0.04, 4);
    claw(c, 0.143, 0.104, -0.2, MSIL, MRED);
    at('body');
    paint(c, NAVY, q => sh.poly(q, [-0.118, 0.212, 0.118, 0.212, 0.152, 0.336, -0.152, 0.336]), { lw: 0.012 });
    for (const x of [-0.105, -0.035, 0.035, 0.105]) K.rivet(c, x, 0.305, 0.007, MSIL);
    paint(c, DARK, q => sh.rrect(q, -0.03, -0.075, 0.03, -0.045, 0.008), { lw: 0.011 });
    const can = q => sh.rrect(q, -0.11, -0.062, 0.11, 0.222, 0.03);
    paint(c, MRED, can);
    paint(c, MSIL, q => sh.rect(q, -0.112, 0.168, 0.112, 0.194), { lw: 0.011 });
    seam(c, -0.105, 0.105, -0.032);
    paint(c, MSIL, q => sh.circle(q, -0.005, 0.07, 0.08), { lw: 0.012 });
    for (let i = 0; i < 8; i++) { const an = i * PI / 4; K.rivet(c, -0.005 + Math.cos(an) * 0.073, 0.07 + Math.sin(an) * 0.073, 0.005, DARK); }
    paint(c, MSIL, q => sh.circle(q, 0.1, -0.02, 0.025), { lw: 0.011 });
    at('disc');
    spiralDisc(c, -0.005, 0.07, 0.064);
    at('armF');
    bellows(c, NAVY, -0.1, -0.02, -0.16, 0.058, 0.04, 4);
    paint(c, MSIL, q => sh.circle(q, -0.1, -0.02, 0.025), { lw: 0.011 });
    at('pend', 'weapon');
    if (!o.bare) {
      K.limb(c, MGOLD, 0.006, [-0.168, 0.08, -0.168, 0.152]);
      paint(c, MGOLD, q => sh.circle(q, -0.168, 0.176, 0.026), { lw: 0.01 });
      stroke(c, '#5a3a10', 0.005, q => spiral(q, -0.168, 0.176, 0.02, 2));
    }
    at('handF');
    claw(c, -0.166, 0.07, 0.6, MSIL, MRED);
    at('head');
    for (const sg of [-1, 1]) paint(c, MRED, q => sh.circle(q, sg * 0.092, -0.13, 0.02), { lw: 0.011 });
    // голова-митра с косой прорезью, как у шахматного слона
    P.mitre(c, NAVY, 0, -0.07, 0.092, 0.29, { trim: MSIL, ball: GREEN, slit: DARK });
    for (const x of [-0.04, 0.036]) {
      glow(c, x, -0.138, 0.05, '#c58bff', 0.45);
      paint(c, CREAM, q => sh.circle(q, x, -0.138, 0.028), { lw: 0.01, tex: false });
      stroke(c, '#6a2a9a', 0.005, q => spiral(q, x, -0.138, 0.024, 2.2));
    }
    paint(c, MSIL, q => sh.rrect(q, -0.05, -0.1, 0.05, -0.08, 0.006), { lw: 0.009 });
    teeth(c, -0.046, 0.04, -0.09);
    at('ant');
    glow(c, 0, -0.376, 0.05, '#c58bff', 0.6);
    stroke(c, 'rgba(200,150,255,0.75)', 0.006, q => { q.arc(0, -0.376, 0.04, PI * 1.05, PI * 1.45); q.moveTo(0.031, -0.401); q.arc(0, -0.376, 0.04, PI * 1.72, PI * 2.0); });
  }

  // Ладья — шагающая башня
  function towerLeg(c, sg) {
    K.limb(c, NAVY, 0.042, [sg * 0.07, 0.1, sg * 0.11, 0.215, sg * 0.1, 0.31]);
    paint(c, MSIL, q => sh.circle(q, sg * 0.11, 0.215, 0.024), { lw: 0.011 });
    K.rivet(c, sg * 0.11, 0.215, 0.008);
    paint(c, MRED, q => sh.rrect(q, sg * 0.1 - 0.05, 0.302, sg * 0.1 + 0.042, 0.346, 0.016), { lw: 0.012 });
  }
  function tower(c, o) {
    at('legB'); towerLeg(c, 1);
    at('legF'); towerLeg(c, -1);
    at('key', 'key'); windKey(c, 0.13, -0.04, 1.0, MGOLD);
    at('body');
    paint(c, DARK, q => sh.rrect(q, -0.095, 0.075, 0.095, 0.13, 0.014), { lw: 0.012 });
    const tank = q => sh.rrect(q, -0.138, -0.165, 0.138, 0.105, 0.034);
    paint(c, MRED, tank);
    for (const [y0, y1] of [[-0.135, -0.108], [0.05, 0.077]]) {
      paint(c, NAVY, q => sh.rect(q, -0.14, y0, 0.14, y1), { lw: 0.011 });
      for (const x of [-0.1, -0.035, 0.035, 0.1]) K.rivet(c, x, (y0 + y1) / 2, 0.006, MSIL);
    }
    window_(c, -0.068, -0.045, 0.03);
    window_(c, 0.062, -0.045, 0.026);
    paint(c, NAVY, q => sh.rrect(q, -0.03, -0.012, 0.03, 0.045, 0.012), { lw: 0.01 });
    K.rivet(c, 0.018, 0.017, 0.006, MSIL);
    // зубцы, как у шахматной ладьи
    P.merlons(c, NAVY, -0.158, 0.158, -0.168, 0.075, 5, { lw: 0.012 });
    paint(c, MSIL, q => sh.rect(q, -0.158, -0.178, 0.158, -0.158), { lw: 0.011 });
    at('head');
    paint(c, MSIL, q => sh.rrect(q, -0.048, -0.312, 0.048, -0.24, 0.012));
    glow(c, -0.046, -0.277, 0.07, '#7dff5a', 0.6);
    paint(c, GREEN, q => sh.ell(q, -0.044, -0.277, 0.017, 0.027), { lw: 0.009, bevel: 0.004 });
    paint(c, MRED, q => { q.moveTo(-0.058, -0.306); q.quadraticCurveTo(0, -0.372, 0.058, -0.306); q.closePath(); }, { lw: 0.011 });
    paint(c, MGOLD, q => sh.circle(q, 0, -0.354, 0.013), { lw: 0.009 });
  }

  // Ферзь — робот-осьминог
  const TENT = {
    t1: [-0.1, 0.04, -0.235, 0.1, -0.205, 0.312],
    t2: [-0.04, 0.06, -0.09, 0.2, -0.075, 0.322],
    t3: [0.04, 0.06, 0.09, 0.2, 0.075, 0.322],
    t4: [0.1, 0.04, 0.235, 0.1, 0.205, 0.312]
  };
  function octo(c, o) {
    at('key', 'key'); windKey(c, 0.142, -0.08, 0.95, MGOLD);
    for (const n of ['t4', 't3']) { at(n); tentacle(c, ...TENT[n], 0.03, 0.016, 7); }
    at('body');
    const dome = q => sh.ell(q, 0, -0.08, 0.156, 0.15);
    paint(c, MRED, dome);
    paint(c, NAVY, q => band(q, 0, -0.08, 0.156, 0.15, 0.004, 0.056), { lw: 0.011 });
    for (const x of [-0.105, -0.035, 0.035, 0.105]) K.rivet(c, x, 0.03, 0.007, MSIL);
    paint(c, MSIL, q => band(q, 0, -0.08, 0.156, 0.15, -0.012, 0.004), { lw: 0.009 });
    stroke(c, 'rgba(255,225,210,0.45)', 0.008, q => q.ellipse(0, -0.08, 0.12, 0.115, 0, PI * 1.12, PI * 1.38));
    for (const n of ['t2', 't1']) { at(n); tentacle(c, ...TENT[n], 0.03, 0.016, 7); }
    at('head');
    for (const [x, rx] of [[-0.062, 0.043], [0.036, 0.038]]) {
      paint(c, CREAM, q => sh.ell(q, x, -0.095, rx, 0.048), { lw: 0.011, tex: false });
      glow(c, x - 0.012, -0.09, 0.04, '#7dff5a', 0.6);
      paint(c, GREEN, q => sh.circle(q, x - 0.012, -0.09, rx * 0.45), { lw: 0.008, bevel: 0.004 });
      c.fillStyle = '#0d2010'; c.beginPath(); sh.circle(c, x - 0.016, -0.09, rx * 0.22); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.85)'; c.beginPath(); sh.circle(c, x - 0.004, -0.1, rx * 0.12); c.fill();
      K.limb(c, MSIL, 0.012, [x - rx * 0.95, -0.15, x + rx * 0.9, -0.138]);
    }
    paint(c, MSIL, q => sh.rrect(q, -0.05, -0.03, 0.03, -0.008, 0.007), { lw: 0.009 });
    teeth(c, -0.046, 0.036, -0.019);
    // корона с шариками на зубцах, как у шахматного ферзя
    glow(c, 0, -0.3, 0.06, '#7dff5a', 0.4);
    P.crown(c, MGOLD, -0.225, 0.075, 0.11, 5, GREEN);
    at('antF'); antenna(c, -0.11, -0.18, -0.175, -0.25, GREEN, '#7dff5a');
    at('antB'); antenna(c, 0.115, -0.175, 0.175, -0.24, MRED);
  }

  // Король — мозг в банке
  /** Бугристый контур мозга. */
  function brainPath(q, x, y, rx, ry) {
    const n = 10;
    q.moveTo(x + rx, y);
    for (let i = 0; i < n; i++) {
      const am = (i + 0.5) / n * PI * 2, a1 = (i + 1) / n * PI * 2;
      q.quadraticCurveTo(x + Math.cos(am) * rx * 1.28, y + Math.sin(am) * ry * 1.28, x + Math.cos(a1) * rx, y + Math.sin(a1) * ry);
    }
    q.closePath();
  }
  function brain(c) {
    paint(c, '#d7779a', q => { q.moveTo(-0.026, -0.07); q.quadraticCurveTo(-0.012, -0.01, -0.016, 0.02); q.lineTo(0.016, 0.02); q.quadraticCurveTo(0.012, -0.01, 0.03, -0.07); q.closePath(); }, { lw: 0.009 });
    glow(c, 0, -0.11, 0.13, '#ff9ac0', 0.35);
    paint(c, PINK, q => brainPath(q, 0, -0.11, 0.085, 0.066), { lw: 0.012 });
    stroke(c, '#b4506f', 0.007, q => {
      q.moveTo(0.0, -0.172); q.bezierCurveTo(0.012, -0.14, -0.012, -0.1, 0.004, -0.05);
      q.moveTo(-0.07, -0.13); q.bezierCurveTo(-0.05, -0.15, -0.035, -0.1, -0.015, -0.12);
      q.moveTo(-0.07, -0.085); q.bezierCurveTo(-0.05, -0.065, -0.03, -0.1, -0.012, -0.075);
      q.moveTo(0.068, -0.13); q.bezierCurveTo(0.05, -0.15, 0.035, -0.1, 0.016, -0.125);
      q.moveTo(0.066, -0.08); q.bezierCurveTo(0.05, -0.06, 0.032, -0.1, 0.014, -0.08);
    });
    stroke(c, 'rgba(255,255,255,0.55)', 0.007, q => q.arc(-0.03, -0.14, 0.03, PI * 1.1, PI * 1.6));
  }
  function brainJar(c, o) {
    at('whB'); wheel(c, 0.1, 0.306, 0.04, NAVY);
    at('whF'); wheel(c, -0.1, 0.306, 0.04, NAVY);
    at('key', 'key'); windKey(c, 0.15, 0.2, 0.9, MGOLD);
    at('armB');
    bellows(c, NAVY, 0.15, 0.17, 0.205, 0.235, 0.036, 3);
    claw(c, 0.21, 0.248, -0.5, MSIL, MRED);
    at('body');
    paint(c, NAVY, q => sh.poly(q, [-0.16, 0.13, 0.16, 0.13, 0.178, 0.292, -0.178, 0.292]), { lw: 0.012 });
    paint(c, MSIL, q => sh.rrect(q, -0.122, 0.158, 0.122, 0.27, 0.014), { lw: 0.011 });
    for (const x of [-0.072, 0.0]) {
      paint(c, CREAM, q => sh.circle(q, x, 0.2, 0.024), { lw: 0.009, tex: false });
      stroke(c, MRED, 0.005, q => sh.line(q, [x, 0.2, x - 0.012, 0.186]));
    }
    paint(c, MGLASS, q => sh.rrect(q, 0.03, 0.18, 0.105, 0.222, 0.008), { lw: 0.009 });
    stroke(c, GREEN, 0.005, q => { q.moveTo(0.036, 0.2); for (let i = 1; i <= 6; i++) q.lineTo(0.036 + i * 0.011, i % 2 ? 0.19 : 0.21); });
    [[-0.075, MRED], [-0.025, GREEN], [0.025, MGOLD], [0.075, MRED]].forEach(([x, col]) => paint(c, col, q => sh.circle(q, x, 0.248, 0.011), { lw: 0.008, bevel: 0.003 }));
    paint(c, MSIL, q => sh.rrect(q, -0.138, 0.092, 0.138, 0.14, 0.012), { lw: 0.012 });
    for (const x of [-0.1, -0.035, 0.035, 0.1]) K.rivet(c, x, 0.116, 0.007);
    at('head');
    c.fillStyle = 'rgba(130,255,170,0.3)';
    c.beginPath(); sh.rrect(c, -0.12, -0.29, 0.12, 0.098, 0.05); c.fill();
    at('brain');
    brain(c);
    at('head');
    c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = K.olw(c, 0.008);
    for (const [x, y, r] of [[-0.06, 0.02, 0.009], [0.05, -0.02, 0.007], [0.07, 0.05, 0.011], [-0.04, -0.23, 0.007], [0.03, 0.075, 0.006]]) { c.beginPath(); sh.circle(c, x, y, r); c.stroke(); }
    c.beginPath(); sh.rrect(c, -0.12, -0.29, 0.12, 0.098, 0.05);
    c.lineWidth = K.olw(c, K.LW); c.strokeStyle = OUT; c.stroke();
    stroke(c, 'rgba(255,255,255,0.7)', 0.012, q => sh.line(q, [-0.095, -0.24, -0.095, 0.05]));
    stroke(c, 'rgba(255,255,255,0.45)', 0.006, q => sh.line(q, [-0.075, -0.25, -0.075, -0.16]));
    paint(c, MSIL, q => sh.rrect(q, -0.132, -0.33, 0.132, -0.282, 0.016), { lw: 0.012 });
    for (const x of [-0.1, -0.035, 0.035, 0.1]) K.rivet(c, x, -0.306, 0.0065, MRED);
    // крест на крышке, как у шахматного короля
    paint(c, MGOLD, q => sh.rrect(q, -0.032, -0.352, 0.032, -0.326, 0.008), { lw: 0.011 });
    P.cross(c, MGOLD, 0, -0.348, 0.14, GREEN);
    for (const sg of [-1, 1]) {
      at(sg < 0 ? 'antF' : 'antB');
      K.limb(c, ROD, 0.011, [sg * 0.07, -0.33, sg * 0.098, -0.405]);
      glow(c, sg * 0.098, -0.412, 0.045, '#7dff5a', 0.6);
      paint(c, MGOLD, q => sh.circle(q, sg * 0.098, -0.412, 0.019), { lw: 0.01 });
    }
    at('armF');
    bellows(c, NAVY, -0.15, 0.17, -0.205, 0.235, 0.036, 3);
    at('handF');
    claw(c, -0.21, 0.248, 0.5, MSIL, MRED);
  }

  /* --------------------------- Анимации взятия --------------------------- */
  const tipOf = (a, s, P, bone) => (s.puppet ? K.world(a, s, P[0], P[1], bone) : K.world(a, s, P[0], P[1]));

  // МАРСИАНЧИК: магнит вырывает у жертвы ключ завода — завод кончается.
  async function martianCapture(a) {
    const s = a.attacker, v = a.victim, u = a.unit, S = a.size, pp = s.puppet;
    const st = K.stand(a, 0.82), dir = st.dir;
    await a.all(K.walk(a, s, st.x, st.y), K.faceDir(a, s, dir));
    const TIP = [-0.208, 0.092];
    if (pp) {
      const tl = K.local(a, s, v.x, v.y - S * 0.02);
      const aim = pp.aimAt('armF', TIP, tl.x, tl.y);
      await pp.to({ armF: { r: aim }, body: { r: -0.07 }, head: { r: -0.06 } }, 260, 'outBack');
    }
    const tipW = () => tipOf(a, s, TIP, 'handF');
    // магнитное поле: дуги бегут от полюсов к жертве
    let field = 0;
    const offF = a.layer(ctx => {
      if (field <= 0.01) return;
      const p = tipW(), tx = v.x, ty = v.y - S * 0.04;
      const d = Math.hypot(tx - p.x, ty - p.y);
      ctx.translate(p.x, p.y); ctx.rotate(Math.atan2(ty - p.y, tx - p.x));
      ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const f = (a.scene.time / 520 + i / 4) % 1, r = S * (0.05 + 0.13 * f);
        ctx.globalAlpha = field * Math.sin(PI * f);
        ctx.beginPath(); ctx.arc(f * d - r, 0, r, -0.8, 0.8);
        ctx.strokeStyle = '#7fc8ff'; ctx.lineWidth = 3 * u; ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.1 * u; ctx.stroke();
      }
    });
    a.sound('hum');
    await a.tween(240, e => { field = e; });
    a.tremble(v, 650, 1.2);
    v.tint = '#9fd6ff';
    await a.tween(450, e => { v.tintAmount = 0.35 * e; });
    const vp = v.puppet, kb = vp && vp.R.bones.find(b => b.name === 'key');
    if (kb) {
      // ключ выдёргивается из спины и прилипает к магниту
      const kcol = T.keyCol(a);
      const p0 = K.world(a, v, kb.x, kb.y, 'key');
      vp.hide('key');
      a.sound('whoosh');
      const fly = { x: p0.x, y: p0.y, rot: 0, on: true };
      const fig = S * 0.9;
      const offK = a.layer(ctx => {
        if (!fly.on) return;
        ctx.translate(fly.x, fly.y); ctx.rotate(fly.rot); ctx.scale(fig, fig);
        ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        windKey(ctx, -0.057, 0, 1, kcol);
      });
      await a.tween(300, (e, t) => {
        const p = tipW();
        fly.x = a.lerp(p0.x, p.x - dir * S * 0.02, e); fly.y = a.lerp(p0.y, p.y, e) - Math.sin(PI * t) * S * 0.18;
        fly.rot = t * PI * 3;
      }, 'inQuad');
      fly.on = false; offK();
      const offStuck = K.attach(a, s, c => { c.save(); c.translate(TIP[0] - 0.028, TIP[1]); c.rotate(PI / 2); windKey(c, -0.057, 0, 0.9, kcol); c.restore(); }, { bone: 'handF' });
      a.sound('clink');
      const tp = tipW();
      a.sparks(tp.x, tp.y, { count: 8, colors: ['#ffffff', '#bfe6ff'] });
      pop(a, tp.x, tp.y - S * 0.32, 'fx.clink', 'Дзынь!', '#bfe9ff');
      if (pp) pp.to({ armF: { r: pp.p.armF.r + 0.25 } }, 90, 'outQuad').then(() => pp.to({ armF: { r: pp.p.armF.r - 0.25 } }, 160, 'outBack'));
      a.tween(260, e => { field = 1 - e; });
      // завод кончается: дёргается всё реже, голова и руки поникают
      a.sound('winddown');
      const r0 = n => (vp.p[n] ? vp.p[n].r : 0);
      const h0 = r0('head'), f0 = r0('armF'), b0 = r0('armB'), bo0 = r0('body');
      await a.tween(1150, (e, t) => {
        const d = 1 - t, jerk = Math.sin(34 * (1 - d * d)) * 0.14 * d;
        vp.set('head', { r: a.lerp(h0, -0.55, e) + jerk });
        vp.set('armF', { r: a.lerp(f0, -0.15, e) + jerk });
        vp.set('armB', { r: a.lerp(b0, 0.1, e) - jerk });
        vp.set('body', { r: a.lerp(bo0, -0.12, e) });
        v.tintAmount = 0.35 * d;
      }, 'linear');
      await faceDown(a, v, -dir);
      // встряхивает магнит — ключ падает на доску
      offStuck();
      const kp = tipW(), drop = { x: kp.x, y: kp.y, rot: PI / 2, al: 1 };
      const floor = s.y + S * 0.34;
      const offD = a.layer(ctx => {
        ctx.globalAlpha = drop.al;
        ctx.translate(drop.x, drop.y); ctx.rotate(drop.rot); ctx.scale(fig * 0.9, fig * 0.9);
        ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        windKey(ctx, -0.057, 0, 1, kcol);
      });
      a.tween(520, (e, t) => {
        drop.x = kp.x + dir * S * 0.12 * t;
        drop.y = a.lerp(kp.y, floor, a.ease.outBounce(t));
        drop.rot = PI / 2 + t * 2.2;
        drop.al = t > 0.7 ? 1 - (t - 0.7) / 0.3 : 1;
      }, 'linear').then(() => { offD(); a.sound('clink'); });
      await a.animate(v, { alpha: 0 }, 320);
    } else {
      // ключа нет: магнит вырывает оружие и щит и тянет жертву к себе
      if (vp) vp.drop(['weapon', 'shield'], -dir);
      const x0 = v.x, tp = tipW();
      await a.tween(300, e => { v.x = a.lerp(x0, tp.x + dir * S * 0.2, e); }, 'inQuad');
      a.sound('clang'); a.sound('hit');
      K.hit(a, tp.x, tp.y, dir, { power: 1.2, shake: 4 });
      a.tween(200, e => { field = 1 - e; });
      await K.knockBack(a, v, dir, { dist: 0.35 });
    }
    offF();
    if (pp) await pp.to({ armF: { r: 0 }, body: { r: 0 }, head: { r: 0 } }, 260, 'inOutQuad');
    await K.finish(a);
  }

  // ЛЕТАЮЩАЯ ТАРЕЛКА: зависает над жертвой и утягивает её лучом на борт.
  async function saucerCapture(a) {
    const s = a.attacker, v = a.victim, S = a.size, u = a.unit, pp = s.puppet;
    const dir = K.dirSign(a, s, v.x);
    a.sound('saucer');
    const pad = leavePad(a, s, saucerRod);
    s.layer = 2;
    await a.tween(320, e => { s.z = S * 0.3 * e; }, 'outQuad');
    // перелёт и зависание над жертвой
    const x0 = s.x, y0 = s.y;
    await a.tween(560, (e, t) => {
      s.x = a.lerp(x0, v.x, e); s.y = a.lerp(y0, v.y - 1, e);
      s.z = S * (0.3 + 0.55 * e);
      s.rot = dir * 0.16 * Math.sin(PI * t);
      pad.set(1 - 0.5 * t);
    }, 'inOutQuad');
    s.rot = 0;
    // луч-притягиватель
    const emit = () => tipOf(a, s, [0, 0.094], 'body');
    let beam = 0;
    const offB = a.layer(ctx => {
      if (beam <= 0.01) return;
      const p = emit(), by = v.y + S * 0.34, w0 = S * 0.05, w1 = S * 0.34 * beam;
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createLinearGradient(0, p.y, 0, by);
      g.addColorStop(0, `rgba(160,255,140,${0.55 * beam})`); g.addColorStop(1, `rgba(120,255,120,${0.18 * beam})`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(p.x - w0, p.y); ctx.lineTo(p.x + w0, p.y); ctx.lineTo(v.x + w1, by); ctx.lineTo(v.x - w1, by); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = `rgba(210,255,200,${0.5 * beam})`; ctx.lineWidth = 1.4 * u;
      for (let i = 0; i < 4; i++) {
        const f = 1 - ((a.scene.time / 700 + i / 4) % 1), y = a.lerp(p.y, by, f), hw = a.lerp(w0, w1, f);
        ctx.beginPath(); ctx.ellipse(a.lerp(p.x, v.x, f), y, hw, hw * 0.25, 0, 0, PI * 2); ctx.stroke();
      }
    });
    a.sound('hum');
    await a.tween(260, e => { beam = e; });
    // жертва поднимается, крутится и уменьшается
    v.tint = '#a8ff9a';
    if (v.puppet) v.puppet.flail = 0.7;
    const sx0 = v.sx, sc0 = v.scale, vz0 = v.z;
    a.sound('magic');
    await a.tween(1050, (e, t) => {
      const top = s.z - S * 0.12;
      v.z = a.lerp(vz0, top, e);
      v.scale = sc0 * (1 - 0.7 * e);
      v.sx = sx0 * Math.cos(t * PI * 5);
      v.tintAmount = 0.5 * e;
      v.alpha = t > 0.75 ? 1 - (t - 0.75) / 0.25 : 1;
      if (Math.random() < 0.35) a.emit({ x: v.x + a.rand(-0.2, 0.2) * S, y: v.y + S * 0.3 - a.rand(0, 0.5) * S, vy: -a.rand(40, 90) * u, size: a.rand(1.4, 2.4) * u, color: '#d4ffc8', shape: 'glow', blend: 'lighter', life: 500 });
    }, 'inQuad');
    v.visible = false;
    a.sound('cork');
    const ep = emit();
    a.sparks(ep.x, ep.y, { count: 8, colors: ['#ffffff', '#9dff8a'], speed: 160 });
    await a.tween(200, e => { beam = 1 - e; });
    offB();
    // довольное покачивание и полёт на клетку хода
    await a.tween(300, (e, t) => { s.rot = 0.12 * Math.sin(t * PI * 3) * (1 - t); });
    const x1 = s.x, y1 = s.y, z1 = s.z;
    await a.tween(480, (e, t) => {
      s.x = a.lerp(x1, a.to.x, e); s.y = a.lerp(y1, a.to.y, e);
      s.z = a.lerp(z1, S * 0.3, e);
      s.rot = dir * 0.12 * Math.sin(PI * t);
    }, 'inOutQuad');
    s.rot = 0;
    await a.tween(300, e => { s.z = S * 0.3 * (1 - e); pad.set(0.5 * (1 - e)); }, 'outQuad');
    s.z = 0; s.layer = 1;
    pad.done();
    K.dust(a, s.x, s.y + S * 0.33, { count: 8 });
    a.sound('thud');
    await K.finish(a);
  }

  // РОБОТ-ГИПНОТИЗЁР: маятник и спираль — жертва качается, засыпает и падает.
  async function hypnoCapture(a) {
    const s = a.attacker, v = a.victim, S = a.size, u = a.unit, pp = s.puppet;
    const st = K.stand(a, 0.95), dir = st.dir;
    await a.all(K.walk(a, s, st.x, st.y), K.faceDir(a, s, dir));
    if (pp) await pp.to({ armF: { r: 1.0 }, head: { r: -0.05 } }, 260, 'outBack');
    const disc = () => tipOf(a, s, [-0.005, 0.07], 'body');
    // спирали летят к жертве
    let on = 1;
    const tx = v.x, ty = v.y - S * 0.1;
    const offS = a.layer(ctx => {
      if (on <= 0.01) return;
      const p = disc();
      ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const f = (a.scene.time / 650 + i / 3) % 1;
        const x = a.lerp(p.x, tx, f), y = a.lerp(p.y, ty, f), r = S * (0.06 + 0.13 * f);
        ctx.globalAlpha = on * Math.sin(PI * f);
        ctx.strokeStyle = i % 2 ? '#c58bff' : '#8dff6e'; ctx.lineWidth = 3.2 * u;
        ctx.beginPath(); spiral(ctx, x, y, r, 2, a.scene.time / 120); ctx.stroke();
      }
    });
    a.sound('hypno');
    const vp = v.puppet;
    v.pivotY = 0.38;
    // над головой жертвы кружат звёздочки
    let dizzy = 0;
    const offD = a.layer(ctx => {
      if (dizzy <= 0.01) return;
      const hp = K.world(a, v, 0, -0.34);
      ctx.globalAlpha = dizzy;
      for (let i = 0; i < 3; i++) {
        const an = a.scene.time / 260 + i * PI * 2 / 3, x = hp.x + Math.cos(an) * S * 0.14, y = hp.y + Math.sin(an) * S * 0.04;
        ctx.save(); ctx.translate(x, y); ctx.scale(S, S);
        paint(ctx, '#ffe066', q => T.star(q, 0, 0, 0.03, 0.013, 5), { lw: 0.008 });
        ctx.restore();
      }
    });
    await a.tween(1500, (e, t) => {
      if (pp) { pp.set('pend', { r: 0.7 * Math.sin(t * PI * 6) }); pp.set('disc', { r: -t * PI * 8 }); }
      v.rot = 0.22 * Math.sin(t * PI * 4) * e;
      if (vp) vp.set('head', { r: 0.4 * Math.sin(t * PI * 4 + 0.6) * e });
      dizzy = Math.min(1, t * 2.5);
    }, 'linear');
    // засыпает
    const hp = K.world(a, v, 0, -0.36);
    pop(a, hp.x, hp.y - S * 0.1, 'fx.zzz', 'Хр-р-р…', '#d8c8ff');
    a.sound('winddown');
    for (let i = 0; i < 3; i++) {
      const x0 = hp.x + i * S * 0.04, y0 = hp.y;
      a.effect(1200, (ctx, t) => {
        ctx.globalAlpha = Math.sin(PI * t);
        ctx.font = `900 ${Math.round((8 + i * 3) * u)}px "Trebuchet MS", sans-serif`;
        ctx.textAlign = 'center'; ctx.lineJoin = 'round';
        ctx.lineWidth = 3 * u; ctx.strokeStyle = '#1b1420';
        const x = x0 + Math.sin(t * PI * 2) * S * 0.05 + dir * -S * 0.1 * t, y = y0 - t * S * 0.4 - i * S * 0.08;
        ctx.strokeText('Z', x, y); ctx.fillStyle = '#ffffff'; ctx.fillText('Z', x, y);
      });
    }
    await a.tween(300, e => { on = 1 - e; if (pp) pp.set('pend', { r: 0 }); });
    offS();
    const r0 = v.rot;
    a.tween(400, e => { dizzy = 1 - e; }).then(offD);
    v.pivotY = 0.4;
    await a.tween(700, e => { v.rot = a.lerp(r0, dir * PI / 2, e); }, 'outBounce');
    a.sound('thud');
    K.dust(a, v.x + dir * S * 0.28, v.y + S * 0.33, { count: 7 });
    if (pp) pp.to({ armF: { r: 0 }, head: { r: 0 }, disc: { r: 0 } }, 300);
    await a.wait(250);
    await a.animate(v, { alpha: 0 }, 320);
    await K.finish(a);
  }

  // ШАГАЮЩАЯ БАШНЯ: фонарь-излучатель — тепловой луч, жертва плавится в лужицу.
  async function towerCapture(a) {
    const s = a.attacker, v = a.victim, S = a.size, u = a.unit, pp = s.puppet;
    const st = K.stand(a, 1.05), dir = st.dir;
    // тяжёлые шаги
    let walking = true;
    (async () => { while (walking) { a.sound('stomp'); a.shake(1.6, 90); await a.wait(260); } })();
    await a.all(K.walk(a, s, st.x, st.y, { hop: 1.5, waddle: 0.07, speed: 0.75 }), K.faceDir(a, s, dir));
    walking = false;
    const LENS = [-0.06, -0.277];
    if (pp) {
      const tl = K.local(a, s, v.x, v.y - S * 0.05);
      const ang = Math.max(-0.9, Math.min(0.9, pp.aimAt('head', LENS, tl.x, tl.y)));
      await pp.to({ head: { r: ang }, body: { r: -0.05 } }, 300, 'outBack');
    }
    const lens = () => tipOf(a, s, LENS, 'head');
    let gl = 0, beam = 0;
    const offG = a.layer(ctx => { if (gl > 0.01) { const p = lens(); glow(ctx, p.x, p.y, S * 0.16 * gl, '#ffb347', gl); } });
    a.sound('spark');
    await a.tween(350, e => { gl = e; });
    // волнистый тепловой луч
    a.sound('fire'); a.sound('sizzle');
    const tx = v.x, ty = v.y - S * 0.02;
    const offB = a.layer(ctx => {
      if (beam <= 0.01) return;
      const p = lens(), d = Math.hypot(tx - p.x, ty - p.y), an = Math.atan2(ty - p.y, tx - p.x);
      ctx.translate(p.x, p.y); ctx.rotate(an);
      ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (const [lw, col, amp] of [[9, 'rgba(255,110,40,0.3)', 1], [4, '#ff7a2a', 1], [1.6, '#fff2b0', 0.6]]) {
        ctx.strokeStyle = col; ctx.lineWidth = lw * u * beam;
        ctx.beginPath();
        for (let i = 0; i <= 24; i++) {
          const f = i / 24, w = Math.sin(f * PI * 6 - a.scene.time / 40) * S * 0.025 * amp * Math.sin(PI * f);
          i ? ctx.lineTo(f * d, w) : ctx.moveTo(0, 0);
        }
        ctx.stroke();
      }
    });
    await a.tween(200, e => { beam = e; });
    const hp = K.world(a, v, 0, -0.3);
    pop(a, hp.x, hp.y - S * 0.15, 'fx.sizzle', 'Пшшш!', '#ffb26a');
    // жертва раскаляется и оплывает
    v.tint = '#ff8a2a';
    v.pivotY = 0.38;
    const sx0 = v.sx;
    a.tremble(v, 400, 0.8);
    await a.tween(1150, (e, t) => {
      v.tintAmount = Math.min(0.75, t * 1.8);
      const m = a.ease.inQuad(Math.max(0, (t - 0.25) / 0.75));
      v.sy = 1 - 0.86 * m; v.sx = sx0 * (1 + 0.6 * m);
      if (Math.random() < 0.4) a.smoke(v.x + a.rand(-0.15, 0.15) * S, v.y - S * 0.2 * (1 - m), { count: 1, size: 6, speed: 25, colors: ['rgba(230,230,230,0.5)'] });
      if (m > 0.05 && Math.random() < 0.5) a.emit({ x: v.x + a.rand(-0.28, 0.28) * S, y: v.y + S * 0.1, vy: a.rand(10, 60) * u, gravity: 500 * u, size: a.rand(1.6, 2.8) * u, color: a.pick(['#c9d0d8', '#ffb06a', '#e3e9f0']), life: 500, floor: v.y + S * 0.36 });
    }, 'linear');
    a.decal('puddle', a.victimAt.x, a.victimAt.y, { color: '#b9c1ca', r: 0.36 });
    a.sound('splat');
    await a.tween(220, e => { beam = 1 - e; gl = 1 - e; });
    offB(); offG();
    await a.animate(v, { alpha: 0 }, 380);
    if (pp) await pp.to({ head: { r: 0 }, body: { r: 0 } }, 280, 'inOutQuad');
    walking = true;
    (async () => { while (walking) { a.sound('stomp'); a.shake(1.6, 90); await a.wait(260); } })();
    await K.finish(a, { hop: 1.5, waddle: 0.07, speed: 0.75 });
    walking = false;
  }

  // РОБОТ-ОСЬМИНОГ: щупальца хватают жертву, поднимают, трясут, сминают и швыряют прочь.
  async function octoCapture(a) {
    const s = a.attacker, v = a.victim, S = a.size, u = a.unit, pp = s.puppet;
    const st = K.stand(a, 0.85), dir = st.dir;
    await a.all(K.walk(a, s, st.x, st.y), K.faceDir(a, s, dir));
    // два передних щупальца вытягиваются к жертве
    let reach = 0;
    const grab = () => K.local(a, s, v.x, v.y - v.z - S * 0.02, s.puppet ? 'body' : undefined);
    if (pp) pp.hide('t1', 't2');
    const offT = K.attach(a, s, c => {
      const g = grab();
      for (const [n, dy] of [['t2', 0.05], ['t1', -0.04]]) {
        const [x0, y0, cx, cy, x1, y1] = TENT[n];
        const ex = a.lerp(x1, g.x, reach), ey = a.lerp(y1, g.y + dy, reach);
        tentacle(c, x0, y0, a.lerp(cx, (x0 + ex) / 2, reach), a.lerp(cy, Math.min(y0, ey) - 0.12, reach), ex, ey, 0.03, 0.016, 9);
      }
    }, { bone: pp ? 'body' : undefined });
    a.sound('whoosh');
    await a.tween(260, e => { reach = e; }, 'outBack');
    // обвивает жертву
    a.sound('clang');
    flash(a, v);
    let wrap = 0;
    const offW = K.attach(a, v, c => {
      if (wrap <= 0.01) return;
      for (let i = 0; i < 3; i++) {
        const y = -0.02 + i * 0.075;
        c.globalAlpha = Math.min(1, wrap * 3 - i);
        if (c.globalAlpha <= 0) continue;
        const path = q => q.ellipse(0, y, 0.15, 0.035, 0, 0.1, PI - 0.1);
        stroke(c, OUT, 0.038, path); stroke(c, i % 2 ? MSIL : NAVY, 0.025, path);
      }
      c.globalAlpha = 1;
    });
    await a.tween(240, e => { wrap = e; });
    // поднимает и трясёт
    a.sound('rattle');
    if (v.puppet) v.puppet.flail = 0.8;
    const x0 = v.x;
    await a.tween(320, e => { v.z = S * 0.45 * e; }, 'outQuad');
    await a.tween(650, (e, t) => {
      v.x = x0 + Math.sin(t * PI * 9) * S * 0.07;
      v.rot = 0.3 * Math.sin(t * PI * 9 + 0.6);
      if (Math.random() < 0.15) screws(a, v.x, v.y - v.z + S * 0.2, 2);
    }, 'linear');
    a.sound('rattle');
    // сминает
    a.sound('crush');
    const hp = K.world(a, v, 0, -0.32);
    pop(a, hp.x, hp.y - S * 0.1, 'fx.crunch', 'Хрусть!');
    const sx0 = v.sx;
    K.hit(a, v.x, v.y - v.z, dir, { count: 10, power: 1.2, shake: 5, flash: false });
    await a.tween(200, e => { v.sx = sx0 * (1 - 0.35 * e); v.x = x0; v.rot = 0; }, 'outQuad');
    // швыряет прочь
    wrap = 0; offW();
    a.sound('whoosh');
    const fly = K.launch(a, v, { dx: dir * 1.7, dy: -0.15, h: 0.8, spin: dir * 9, ms: 700 });
    await a.tween(240, e => { reach = 1 - e; }, 'inQuad');
    offT();
    if (pp) pp.show('t1', 't2');
    fly.then(() => { a.sound('thud'); K.dust(a, v.x, v.y + S * 0.3, { count: 8 }); });
    await fly;
    await K.finish(a);
  }
  function flash(a, v) {
    v.tint = '#ffffff'; v.tintAmount = 0.6;
    a.tween(200, e => { v.tintAmount = 0.6 * (1 - e); });
  }

  // МОЗГ В БАНКЕ: мозг пульсирует, молнии поднимают жертву и сминают её в кубик.
  async function brainCapture(a) {
    const s = a.attacker, v = a.victim, S = a.size, u = a.unit, pp = s.puppet;
    const st = K.stand(a, 1.25), dir = st.dir;
    await a.all(K.walk(a, s, st.x, st.y, { hop: 1 }), K.faceDir(a, s, dir));
    const ball = sg => tipOf(a, s, [sg * 0.098, -0.412], sg < 0 ? 'antF' : 'antB');
    let arc = 0, bolts = 0;
    const offA = a.layer(ctx => {
      if (arc > 0.01 && Math.random() < 0.7) {
        const p = ball(-1), q = ball(1);
        K.drawBolt(ctx, K.bolt(p.x, p.y, q.x, q.y, 0.6, 4), u * 0.7, '#8dff6e', arc);
      }
      if (bolts > 0.01) {
        const tx = v.x, ty = v.y - v.z - S * 0.08;
        for (const sg of [-1, 1]) { const p = ball(sg); K.drawBolt(ctx, K.bolt(p.x, p.y, tx + a.rand(-0.06, 0.06) * S, ty + a.rand(-0.1, 0.1) * S, 0.45, 5), u, '#8dff6e', bolts); }
      }
    });
    // мозг пульсирует
    a.sound('bubble');
    await a.tween(650, (e, t) => {
      arc = e;
      if (pp) { const k = 1 + 0.09 * Math.sin(t * PI * 8); pp.set('brain', { sx: k, sy: k }); }
    }, 'linear');
    // телекинез: жертва поднимается в молниях
    a.sound('zap'); a.sound('thunder');
    v.tint = '#a8ff8a';
    if (v.puppet) v.puppet.flail = 0.6;
    a.tremble(v, 700, 1);
    await a.tween(650, (e, t) => {
      bolts = Math.min(1, t * 4);
      v.z = S * 0.5 * e; v.tintAmount = 0.5 * e;
      if (pp) { const k = 1 + 0.12 * Math.sin(t * PI * 10); pp.set('brain', { sx: k, sy: k }); }
    }, 'outQuad');
    // сминает в кубик
    a.sound('crush');
    const hp = { x: v.x, y: v.y - v.z - S * 0.35 };
    pop(a, hp.x, hp.y, 'fx.crunch', 'Хрусть!');
    if (v.puppet) v.puppet.flail = 0;
    const sx0 = v.sx;
    v.pivotY = 0;
    await a.tween(420, (e, t) => {
      v.sx = sx0 * (1 - 0.6 * e); v.sy = 1 - 0.6 * e;
      v.rot = 0.25 * Math.sin(t * PI * 7) * (1 - t);
      v.tintAmount = 0.5 + 0.2 * e;
      if (Math.random() < 0.3) a.sparks(v.x, v.y - v.z, { count: 2, colors: ['#ffffff', '#9dff8a'], speed: 150 });
    }, 'inOutQuad');
    v.tint = '#6f7884';
    screws(a, v.x, v.y - v.z, 5);
    await a.tween(200, e => { bolts = 1 - e; arc = 1 - e; if (pp) pp.set('brain', { sx: 1, sy: 1 }); });
    offA();
    // кубик падает на доску
    const z0 = v.z;
    await a.tween(300, e => { v.z = z0 * (1 - e); }, 'inQuad');
    v.z = 0;
    a.sound('clang'); a.sound('thud');
    K.dust(a, v.x, v.y + S * 0.22, { count: 8 });
    await a.tween(240, (e, t) => { v.z = Math.sin(PI * t) * S * 0.08; }, 'linear');
    v.z = 0;
    await a.wait(200);
    await a.animate(v, { alpha: 0 }, 320);
    await K.finish(a, { hop: 1 });
  }

  /* ------------------------------ Фракция ------------------------------ */
  K.faction({
    id: 'tinmars', name: 'Марсиане', trim: MRED, keyCol: MGOLD, mate: T.mate,
    units: {
      p: {
        name: 'Марсианчик', scale: 0.94, draw: martian,
        rig: { jiggle: { antF: 1.8, antB: 1.6 }, spin: { key: 'flip', whF: 'roll', whB: 'roll' }, bones: { body: [0, 0.24], head: [0, -0.085], antF: [-0.04, -0.188, 'head'], antB: [0.045, -0.185, 'head'], armF: [-0.103, -0.002], handF: [-0.138, 0.078], armB: [0.103, -0.002], key: [0.15, -0.035, 'body'], whF: [-0.068, 0.302], whB: [0.068, 0.302] } }
      },
      n: {
        name: 'Летающая тарелка', draw: saucer,
        rig: { gait: 'float', jiggle: { ant: 2 }, spin: { key: 'flip' }, bones: { body: [0, 0.08], head: [0, -0.026], ant: [0, -0.239, 'head'], key: [0.283, -0.012, 'body'] } }
      },
      b: {
        name: 'Робот-гипнотизёр', draw: hypno,
        rig: { gait: 'glide', jiggle: { ant: 1.5, pend: 2.4 }, spin: { key: 'flip', disc: 'roll' }, bones: { body: [0, 0.33], disc: [-0.005, 0.07, 'body'], head: [0, -0.065], ant: [0, -0.376, 'head'], armF: [-0.1, -0.02], handF: [-0.166, 0.07], pend: [-0.168, 0.082, 'handF'], armB: [0.1, -0.02], key: [0.162, 0.0, 'body'] } }
      },
      r: {
        name: 'Шагающая башня', draw: tower,
        rig: { stride: 0.42, spin: { key: 'flip' }, bones: { legF: [-0.07, 0.1], legB: [0.07, 0.1], body: [0, 0.1], head: [0, -0.245], key: [0.19, -0.04, 'body'] } }
      },
      q: {
        name: 'Робот-осьминог', draw: octo,
        rig: { gait: 'glide', jiggle: { t1: 1.6, t2: 1.2, t3: 1.2, t4: 1.6, antF: 1.8, antB: 1.6 }, spin: { key: 'flip' }, bones: { body: [0, 0.07], head: [0, -0.03], t1: [-0.1, 0.04, 'body'], t2: [-0.04, 0.06, 'body'], t3: [0.04, 0.06, 'body'], t4: [0.1, 0.04, 'body'], antF: [-0.11, -0.18, 'head'], antB: [0.115, -0.175, 'head'], key: [0.196, -0.08, 'body'] } }
      },
      k: {
        name: 'Мозг в банке', draw: brainJar,
        rig: { gait: 'glide', jiggle: { brain: 1.2, antF: 1.4, antB: 1.4 }, spin: { key: 'flip', whF: 'roll', whB: 'roll' }, bones: { body: [0, 0.29], head: [0, 0.1], brain: [0, -0.03, 'head'], antF: [-0.07, -0.33, 'head'], antB: [0.07, -0.33, 'head'], armF: [-0.15, 0.17], handF: [-0.21, 0.248], armB: [0.15, 0.17], key: [0.2, 0.2, 'body'], whF: [-0.1, 0.306], whB: [0.1, 0.306] } }
      }
    },
    captures: { p: martianCapture, n: saucerCapture, b: hypnoCapture, r: towerCapture, q: octoCapture, k: brainCapture }
  });
})(typeof window !== 'undefined' ? window : globalThis);
