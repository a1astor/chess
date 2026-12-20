/* ==========================================================================
 *  «Снеговики против пряничных человечков», чёрные — «Пряничные человечки».
 *  Пряник с корочкой, белая глазурь, карамельные трости, леденцы.
 *    Пешка  — пряничный человечек: струя глазури залепляет снеговика
 *    Конь   — пряничная лошадка-качалка: раскачивается, прыгает и плющит жертву
 *    Слон   — карамельный маг (митра): льёт сверху горячую карамель — снеговик тает
 *    Ладья  — пряничная башня: стреляет мармеладками изо рта-ворот, жертва разлетается снегом
 *    Ферзь  — карамельная принцесса: воздушный поцелуй — снеговик краснеет и тает
 *    Король — пряничный король: цепляет жертву карамельной тростью и швыряет через себя
 *  Мат: из метели вылезает снежная голова и откусывает от короля кусок — он падает надкусанный.
 * ========================================================================== */
(function (root) {
  'use strict';
  const LC = root.LC, K = LC.Fantasy, W = K.Winter;
  const { sh, paint, stroke, glow, PI, at, tone, rgba, OUT } = K;
  const { C, ball, coal, carrot, icicles, cane, squiggle, icingArc, drop, star, horseHead } = W;

  /* ------------------------------ Детали ------------------------------ */
  /** Рука-пряник от плеча к кисти, у кисти — волна глазури. */
  function arm(c, x0, y0, x1, y1) {
    K.limb(c, C.GB, 0.07, [x0, y0, x1, y1]);
    const L = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / L, ny = (x1 - x0) / L;
    const px = x0 + (x1 - x0) * 0.78, py = y0 + (y1 - y0) * 0.78;
    squiggle(c, px - nx * 0.028, py - ny * 0.028, px + nx * 0.028, py + ny * 0.028, 0.006, 1.5, 0.01);
  }
  /** Ладонь поверх рукояти. */
  function palm(c, x, y) { paint(c, C.GB, q => sh.circle(q, x, y, 0.034), { lw: 0.012 }); }
  /** Ноги-пряники (legF — ближняя к врагу). */
  function legs(c, y0) {
    for (const sg of [-1, 1]) {
      at(sg < 0 ? 'legF' : 'legB');
      const x0 = sg < 0 ? -0.118 : 0.012, x1 = sg < 0 ? -0.012 : 0.118;
      paint(c, C.GB, q => sh.rrect(q, x0, y0, x1, 0.348, 0.048));
      squiggle(c, x0 + 0.018, 0.298, x1 - 0.018, 0.298, 0.007, 2, 0.011);
    }
  }
  /** Туловище от y0 до y1. */
  function torso(c, y0, y1, w0, w1) {
    paint(c, C.GB, q => {
      q.moveTo(-w0 * 0.75, y0); q.quadraticCurveTo(0, y0 - 0.012, w0 * 0.75, y0);
      q.quadraticCurveTo(w0 * 1.1, y0 + 0.01, w0, y0 + 0.07); q.quadraticCurveTo(w0 * 0.96, (y0 + y1) / 2, w1, y1 - 0.03);
      q.quadraticCurveTo(w1 * 0.95, y1 + 0.012, w1 * 0.6, y1 + 0.012); q.lineTo(-w1 * 0.6, y1 + 0.012);
      q.quadraticCurveTo(-w1 * 0.95, y1 + 0.012, -w1, y1 - 0.03); q.quadraticCurveTo(-w0 * 0.96, (y0 + y1) / 2, -w0, y0 + 0.07);
      q.quadraticCurveTo(-w0 * 1.1, y0 + 0.01, -w0 * 0.75, y0); q.closePath();
    });
  }
  /** Голова: глазурные глаза, смотрит влево. o.curl — завиток, o.lashes, o.blush, o.mus — усы, o.brows. */
  function head(c, y, r, o) {
    o = o || {};
    paint(c, C.GB, q => sh.ell(q, 0, y, r * 1.06, r));
    const ex = [-r * 0.55, r * 0.16], ey = y - r * 0.08, er = r * 0.165;
    for (const x of ex) {
      paint(c, C.ICING, q => sh.ell(q, x, ey, er, er * 1.15), { lw: 0.006, tex: false, bevel: 0.004 });
      c.fillStyle = C.COAL; c.beginPath(); sh.circle(c, x - er * 0.28, ey + er * 0.08, er * 0.58); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.95)'; c.beginPath(); sh.circle(c, x - er * 0.48, ey - er * 0.2, er * 0.2); c.fill();
    }
    if (o.lashes) stroke(c, C.CHOC, 0.007, q => { for (const x of ex) { q.moveTo(x - er * 0.9, ey - er * 0.9); q.lineTo(x - er * 1.6, ey - er * 1.5); q.moveTo(x, ey - er * 1.15); q.lineTo(x - er * 0.2, ey - er * 1.95); q.moveTo(x + er * 0.8, ey - er * 0.9); q.lineTo(x + er * 1.2, ey - er * 1.6); } });
    if (o.brows) stroke(c, C.ICING, 0.011, q => { for (const x of ex) { q.moveTo(x - er * 1.1, ey - er * 1.75); q.quadraticCurveTo(x, ey - er * 2.3, x + er * 1.1, ey - er * 1.7); } });
    if (o.blush !== false) for (const x of [-r * 0.78, r * 0.48]) K.blush(c, x, y + r * 0.3, r * 0.22, '#ff7a90', 0.55);
    if (o.mus) {
      const mus = q => { for (const sg of [-1, 1]) { const mx = -r * 0.2; q.moveTo(mx, y + r * 0.22); q.quadraticCurveTo(mx + sg * r * 0.4, y + r * 0.12, mx + sg * r * 0.62, y + r * 0.42); q.quadraticCurveTo(mx + sg * r * 0.3, y + r * 0.6, mx, y + r * 0.4); q.closePath(); } };
      paint(c, C.ICING, mus, { lw: 0.009 });
      icingArc(c, -r * 0.2, y + r * 0.4, r * 0.28, 0.5, PI - 0.5, 0.011);
    } else icingArc(c, -r * 0.2, y + r * 0.2, r * 0.38, 0.35, PI - 0.35, 0.013);
    if (o.curl) squiggle(c, -r * 0.42, y - r * 0.68, r * 0.5, y - r * 0.68, 0.011, 2, 0.013);
  }
  /** Бантик. */
  function bow(c, x, y, k, col) {
    paint(c, col, q => { for (const sg of [-1, 1]) { q.moveTo(x, y); q.quadraticCurveTo(x + sg * 0.03 * k, y - 0.04 * k, x + sg * 0.062 * k, y - 0.03 * k); q.quadraticCurveTo(x + sg * 0.05 * k, y, x + sg * 0.062 * k, y + 0.03 * k); q.quadraticCurveTo(x + sg * 0.03 * k, y + 0.04 * k, x, y); q.closePath(); } }, { lw: 0.01 });
    drop(c, x, y, 0.015 * k, col);
  }
  /** Полосатая карамельная палка по пути build: белая с полосами col. */
  function stripes(c, w, col, build) {
    stroke(c, OUT, w + K.olw(c, K.LW) * 1.6, build);
    stroke(c, C.CANDY, w, build);
    c.save(); c.setLineDash([w * 1.05, w * 1.05]); stroke(c, col, w * 0.98, build); c.restore();
    c.save(); c.translate(-w * 0.18, -w * 0.12); stroke(c, 'rgba(255,255,255,0.65)', w * 0.22, build); c.restore();
  }
  /** Мармеладка: купол с плоским низом на (x, y), сахарная. */
  function gumdrop(c, x, y, r, col) {
    const b = q => { q.moveTo(x - r, y); q.quadraticCurveTo(x - r * 0.95, y - r * 1.5, x, y - r * 1.5); q.quadraticCurveTo(x + r * 0.95, y - r * 1.5, x + r, y); q.quadraticCurveTo(x, y + r * 0.22, x - r, y); q.closePath(); };
    paint(c, col, b, { lw: Math.min(0.011, r * 0.4) });
    c.fillStyle = 'rgba(255,255,255,0.7)'; c.beginPath();
    for (const [dx, dy] of [[-0.45, -0.5], [0.1, -1.05], [0.45, -0.55], [0, -0.45], [-0.25, -1.0]]) sh.circle(c, x + dx * r, y + dy * r, r * 0.07);
    c.fill();
  }
  /** Сердечко (путь): центр (x, y), размер r. */
  function heart(q, x, y, r) {
    q.moveTo(x, y + r * 0.95); q.bezierCurveTo(x - r * 1.5, y + r * 0.05, x - r * 0.95, y - r * 1.05, x, y - r * 0.35);
    q.bezierCurveTo(x + r * 0.95, y - r * 1.05, x + r * 1.5, y + r * 0.05, x, y + r * 0.95); q.closePath();
  }

  /** Слитная клякса из кругов и потёков (только для эффектов): общий контур, без внутренних линий. */
  function blot(c, col, lw, build) {
    stroke(c, OUT, lw * 2, build);
    c.fillStyle = col; c.beginPath(); build(c); c.fill();
  }

  /* --- оружие: рука в (0, 0), смотрит вверх --- */
  const BAG = { grip: [-0.2, 0.06], rest: -0.55, len: 0.2 };
  /** Кондитерский мешок: насадка вверх. */
  function pipingBag(c) {
    paint(c, C.MINT, q => { q.moveTo(-0.018, -0.135); q.lineTo(0.018, -0.135); q.quadraticCurveTo(0.062, -0.05, 0.05, 0.05); q.quadraticCurveTo(0, 0.072, -0.05, 0.05); q.quadraticCurveTo(-0.062, -0.05, -0.018, -0.135); q.closePath(); }, { mat: 'cloth' });
    stroke(c, C.ICING, 0.011, q => { for (const y of [-0.085, -0.03]) { const w = y < -0.06 ? 0.034 : 0.05; q.moveTo(-w, y); q.quadraticCurveTo(0, y + 0.014, w, y); } });
    paint(c, C.MINT, q => { q.moveTo(-0.026, 0.056); q.lineTo(0.026, 0.056); q.lineTo(0.042, 0.1); q.lineTo(0, 0.088); q.lineTo(-0.042, 0.1); q.closePath(); }, { lw: 0.011, mat: 'cloth' });
    paint(c, C.GOLD, q => { q.moveTo(-0.022, -0.128); q.lineTo(0.022, -0.128); q.lineTo(0.009, -0.185); q.lineTo(-0.009, -0.185); q.closePath(); }, { lw: 0.011 });
    paint(c, C.ICING, q => sh.circle(q, 0, -0.192, 0.014), { lw: 0.008, tex: false });
  }
  const STAFF = { grip: [-0.215, 0.06], rest: 0, len: 0.3 };
  /** Посох мага: мятная палка с карамелькой. */
  function caramelStaff(c) {
    stripes(c, 0.024, C.CANDYG, q => { q.moveTo(0, 0.27); q.lineTo(0, -0.2); });
    glow(c, 0, -0.26, 0.1, '#ffc766', 0.6);
    for (const sg of [-1, 1]) paint(c, C.YEL, q => { q.moveTo(sg * 0.045, -0.26); q.lineTo(sg * 0.1, -0.295); q.lineTo(sg * 0.088, -0.26); q.lineTo(sg * 0.1, -0.225); q.closePath(); }, { lw: 0.01 });
    paint(c, C.CARAMEL, q => sh.circle(q, 0, -0.26, 0.058));
    stroke(c, rgba(C.ICING, 0.9), 0.011, q => { for (let i = 0; i <= 26; i++) { const t = i / 26, an = t * PI * 3.4, r = 0.006 + t * 0.04; i ? q.lineTo(Math.cos(an) * r, -0.26 + Math.sin(an) * r) : q.moveTo(Math.cos(an) * r, -0.26 + Math.sin(an) * r); } });
  }
  const LOLLY = { grip: [-0.21, 0.05], rest: 0, len: 0.24 };
  /** Леденец принцессы. */
  function lollipop(c) {
    K.limb(c, C.ICING, 0.014, [0, 0.24, 0, -0.16]);
    paint(c, C.PINK, q => sh.circle(q, 0, -0.235, 0.085));
    stroke(c, C.CRED, 0.017, q => { for (let i = 0; i <= 40; i++) { const t = i / 40, an = t * PI * 4.4, r = 0.004 + t * 0.07; i ? q.lineTo(Math.cos(an) * r, -0.235 + Math.sin(an) * r) : q.moveTo(Math.cos(an) * r, -0.235 + Math.sin(an) * r); } });
    stroke(c, 'rgba(255,255,255,0.75)', 0.009, q => q.arc(0, -0.235, 0.064, -2.6, -1.7));
    bow(c, 0, -0.142, 0.75, C.YEL);
  }
  const CROOK = { grip: [-0.235, 0.05], rest: 0, len: 0.33 };
  /** Трость короля: крючком к врагу. */
  function crook(c) { cane(c, 0, 0.28, -0.26, 0.052, -1, 0.034); }
  const held = (c, o, g, fn) => { at('handF', 'weapon'); if (o.bare) return; c.save(); c.translate(g.grip[0], g.grip[1]); if (g.rest) c.rotate(g.rest); fn(c); c.restore(); };

  /* ------------------------------- Юниты ------------------------------- */
  // Пешка — пряничный человечек с кондитерским мешком
  function gingerMan(c, o) {
    at('armB'); arm(c, 0.075, 0.035, 0.205, -0.03);
    legs(c, 0.17);
    at('body');
    torso(c, -0.015, 0.205, 0.095, 0.105);
    drop(c, -0.012, 0.06, 0.02, C.CRED);
    drop(c, -0.012, 0.125, 0.02, C.CANDYG);
    at('head'); head(c, -0.14, 0.135, { curl: true });
    at('body'); bow(c, -0.01, 0.005, 1, C.CRED);
    at('armF'); arm(c, -0.075, 0.035, -0.2, 0.06);
    held(c, o, BAG, pipingBag);
    at('handF'); if (!o.bare) palm(c, -0.2, 0.06);
  }

  // Конь — пряничная лошадка-качалка
  function rockingHorse(c) {
    at('mount');
    const tail = q => { q.moveTo(0.19, 0.03); q.quadraticCurveTo(0.29, -0.03, 0.285, 0.09); q.quadraticCurveTo(0.29, 0.16, 0.24, 0.19); q.quadraticCurveTo(0.25, 0.1, 0.185, 0.085); q.closePath(); };
    paint(c, C.ICING, tail);
    for (const [x0, x1] of [[-0.075, -0.06], [0.15, 0.155]]) K.limb(c, C.GBD, 0.062, [x0, 0.12, x1, 0.29]);
    stripes(c, 0.034, C.CRED, q => { q.moveTo(-0.3, 0.235); q.quadraticCurveTo(-0.16, 0.335, 0, 0.335); q.quadraticCurveTo(0.16, 0.335, 0.3, 0.235); });
    for (const [x0, x1] of [[-0.12, -0.155], [0.12, 0.19]]) { K.limb(c, C.GB, 0.066, [x0, 0.11, x1, 0.275]); const mx = x0 + (x1 - x0) * 0.72; squiggle(c, mx - 0.026, 0.232, mx + 0.026, 0.232, 0.006, 1.5, 0.01); }
    const barrel = q => { q.moveTo(-0.175, 0.04); q.quadraticCurveTo(-0.19, 0.165, -0.06, 0.17); q.lineTo(0.12, 0.17); q.quadraticCurveTo(0.225, 0.165, 0.215, 0.06); q.quadraticCurveTo(0.2, -0.02, 0.12, -0.015); q.quadraticCurveTo(0.02, 0.02, -0.08, -0.01); q.quadraticCurveTo(-0.16, -0.02, -0.175, 0.04); q.closePath(); };
    paint(c, C.GB, barrel);
    squiggle(c, -0.12, 0.135, 0.16, 0.135, 0.009, 6, 0.011);
    for (const [x, col] of [[-0.115, C.PINK], [0.17, C.YEL]]) drop(c, x, 0.07, 0.016, col);
    // седло из мармелада
    const saddle = q => { q.moveTo(-0.035, -0.012); q.quadraticCurveTo(0.03, 0.022, 0.1, -0.02); q.quadraticCurveTo(0.125, 0.05, 0.09, 0.095); q.quadraticCurveTo(0.03, 0.11, -0.02, 0.092); q.quadraticCurveTo(-0.05, 0.04, -0.035, -0.012); q.closePath(); };
    paint(c, C.CANDYG, saddle);
    K.hem(c, saddle, C.ICING, 0.01);
    star0(c, 0.033, 0.05, 0.024, C.YEL);
    at('mhead');
    horseHead(c, -0.125, 0.06, 1.28, { body: C.GB, mane: C.ICING, bridle: C.CRED, icing: C.ICING });
  }
  const star0 = (c, x, y, r, col) => paint(c, col, q => star(q, x, y, r, r * 0.45, 5), { lw: 0.007, tex: false });

  // Слон — карамельный маг в митре
  function candyMage(c, o) {
    at('body');
    const cape = q => { q.moveTo(-0.085, 0.0); q.quadraticCurveTo(-0.16, 0.14, -0.19, 0.315); q.quadraticCurveTo(0, 0.345, 0.19, 0.315); q.quadraticCurveTo(0.16, 0.14, 0.085, 0.0); q.closePath(); };
    paint(c, C.CANDYG, cape, { mat: 'cloth' });
    K.hem(c, cape, C.ICING, 0.012, { clip: q => sh.rect(q, -0.3, 0.26, 0.3, 0.4) });
    at('armB'); arm(c, 0.075, 0.035, 0.205, -0.03);
    legs(c, 0.17);
    at('body');
    torso(c, -0.015, 0.205, 0.095, 0.105);
    drop(c, -0.012, 0.075, 0.019, C.CARAMEL);
    drop(c, -0.012, 0.135, 0.019, C.CARAMEL);
    at('head'); head(c, -0.135, 0.125, { brows: true });
    at('hat', 'hat');
    K.part.mitre(c, C.CANDYG, 0, -0.215, 0.1, 0.2, { trim: C.ICING, band: C.ICING, ball: C.CARAMEL, slit: C.ICING });
    star0(c, -0.045, -0.285, 0.024, C.YEL);
    at('body'); bow(c, -0.01, 0.005, 1, C.CARAMEL);
    at('armF'); arm(c, -0.075, 0.035, -0.215, 0.06);
    held(c, o, STAFF, caramelStaff);
    at('handF'); if (!o.bare) palm(c, STAFF.grip[0], STAFF.grip[1]);
  }

  // Ладья — пряничная башня с лицом, рот — ворота
  function cookieTower(c) {
    at('body');
    const wall = q => sh.rect(q, -0.17, -0.11, 0.17, 0.335);
    paint(c, C.GB, wall);
    c.save(); c.beginPath(); wall(c); c.clip();
    for (const [x0, x1, y] of [[-0.17, -0.1, -0.05], [0.1, 0.17, -0.02], [-0.17, -0.11, 0.16], [0.11, 0.17, 0.2]]) squiggle(c, x0, y, x1, y, 0.006, 1.5, 0.009);
    c.restore();
    for (const x of [-0.185, 0.185]) stripes(c, 0.036, C.CRED, q => { q.moveTo(x, 0.325); q.lineTo(x, -0.1); });
    // окна-глаза
    for (const x of [-0.1, 0.03]) {
      paint(c, C.YEL, q => sh.circle(q, x, 0.025, 0.04), { lw: 0.011, emit: true });
      icingArc(c, x, 0.025, 0.046, 0, PI * 2, 0.011);
      c.fillStyle = C.COAL; c.beginPath(); sh.circle(c, x - 0.01, 0.03, 0.017); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.95)'; c.beginPath(); sh.circle(c, x - 0.016, 0.024, 0.006); c.fill();
    }
    at('body', 'door');
    const door = q => { q.moveTo(-0.11, 0.335); q.lineTo(-0.11, 0.205); q.arc(-0.035, 0.205, 0.075, PI, 0); q.lineTo(0.04, 0.335); q.closePath(); };
    paint(c, C.CHOC, door);
    stroke(c, 'rgba(30,12,4,0.6)', 0.006, q => { for (const x of [-0.06, -0.01]) { q.moveTo(x, 0.14); q.lineTo(x, 0.33); } });
    const arch = q => { q.moveTo(-0.122, 0.335); q.lineTo(-0.122, 0.205); q.arc(-0.035, 0.205, 0.087, PI, 0); q.lineTo(0.052, 0.335); };
    stroke(c, 'rgba(70,30,8,0.35)', 0.02, arch); stroke(c, C.ICING, 0.016, arch);
    drop(c, 0.018, 0.25, 0.011, C.GOLD);
    at('body');
    for (const [x, y, col] of [[0.105, 0.14, C.PINK], [0.115, 0.275, C.MINT]]) gumdrop(c, x, y, 0.026, col);
    at('head');
    paint(c, C.GBD, q => sh.rrect(q, -0.22, -0.16, 0.22, -0.1, 0.014));
    K.part.merlons(c, C.GB, -0.22, 0.22, -0.16, 0.085, 4, { mat: 'cookie' });
    // глазурь потёками по карнизу
    paint(c, C.ICING, q => { const n = 8, x0 = -0.222, w = 0.444 / n; q.moveTo(x0, -0.168); q.lineTo(x0, -0.128); for (let i = 0; i < n; i++) { const d = [0.03, 0.012, 0.04, 0.018, 0.034, 0.01, 0.042, 0.022][i]; q.bezierCurveTo(x0 + i * w, -0.128 + d * 1.4, x0 + (i + 1) * w, -0.128 + d * 1.4, x0 + (i + 1) * w, -0.128); } q.lineTo(-x0, -0.168); q.closePath(); }, { lw: 0.011 });
    const mw = 0.44 / 7;
    [C.CRED, C.YEL, C.CANDYG, C.PINK].forEach((col, i) => gumdrop(c, -0.22 + (2 * i + 0.5) * mw, -0.243, 0.027, col));
  }

  // Ферзь — карамельная принцесса
  function candyPrincess(c, o) {
    at('head');
    // локоны из тянучки
    paint(c, C.CARAMEL, q => { for (const sg of [-1, 1]) for (const [dx, y, r] of [[0.105, -0.17, 0.05], [0.13, -0.105, 0.048], [0.132, -0.04, 0.042]]) sh.circle(q, sg * dx, y, r); sh.ell(q, 0, -0.2, 0.13, 0.085); });
    at('armB'); arm(c, 0.065, 0.02, 0.2, -0.035);
    at('body');
    const dress = q => sh.robe(q, 0.07, 0.205, -0.02, 0.335);
    paint(c, C.PINK, dress, { mat: 'cloth' });
    c.save(); c.beginPath(); dress(c); c.clip();
    for (const [y, n, w] of [[0.17, 6, 0.3], [0.255, 7, 0.38]]) for (let i = 0; i < n; i++) icingArc(c, -w / 2 + w * (i + 0.5) / n, y, w / n / 2, 0, PI, 0.011);
    c.restore();
    paint(c, C.ICING, q => { const n = 8, x0 = -0.21, w = 0.42 / n; q.moveTo(x0, 0.315); for (let i = 0; i < n; i++) q.quadraticCurveTo(x0 + (i + 0.5) * w, 0.29, x0 + (i + 1) * w, 0.315); for (let i = n; i > 0; i--) q.quadraticCurveTo(x0 + (i - 0.5) * w, 0.375, x0 + (i - 1) * w, 0.33); q.closePath(); }, { lw: 0.011 });
    for (const [x, y, col] of [[-0.085, 0.215, C.CRED], [0.0, 0.225, C.YEL], [0.085, 0.215, C.MINT]]) drop(c, x, y, 0.015, col);
    paint(c, C.CRED, q => sh.rrect(q, -0.08, 0.055, 0.08, 0.085, 0.012), { lw: 0.011 });
    paint(c, C.ICING, q => { heart(q, -0.005, 0.07, 0.022); }, { lw: 0.008, tex: false });
    at('head'); head(c, -0.135, 0.115, { lashes: true });
    at('hat', 'hat');
    K.part.crown(c, C.YEL, -0.245, 0.095, 0.085, 5, C.CRED);
    [C.CRED, C.MINT, C.CRED, C.MINT, C.CRED].forEach((col, i) => drop(c, -0.095 + 0.0475 * i, -0.245 - (i === 2 ? 0.085 : 0.068), 0.018, col));
    at('armF'); arm(c, -0.065, 0.02, -0.21, 0.05);
    held(c, o, LOLLY, lollipop);
    at('handF'); if (!o.bare) palm(c, LOLLY.grip[0], LOLLY.grip[1]);
  }

  // Король — пряничный король с карамельной тростью
  function cookieKing(c, o) {
    at('body');
    const cape = q => { q.moveTo(-0.1, -0.01); q.quadraticCurveTo(-0.2, 0.12, -0.235, 0.32); q.quadraticCurveTo(0, 0.355, 0.235, 0.32); q.quadraticCurveTo(0.2, 0.12, 0.1, -0.01); q.closePath(); };
    paint(c, C.ROYAL, cape);
    K.hem(c, cape, C.ICING, 0.018, { clip: q => sh.rect(q, -0.3, 0.26, 0.3, 0.4) });
    at('armB'); arm(c, 0.08, 0.035, 0.215, 0.085);
    legs(c, 0.18);
    at('body');
    torso(c, -0.015, 0.215, 0.105, 0.12);
    paint(c, C.YEL, q => sh.rrect(q, -0.117, 0.135, 0.117, 0.168, 0.01), { lw: 0.011 });
    paint(c, C.CRED, q => sh.rrect(q, -0.035, 0.128, 0.015, 0.175, 0.01), { lw: 0.009 });
    drop(c, -0.01, 0.09, 0.016, C.CRED);
    // горностай из глазури
    paint(c, C.ICING, q => { q.moveTo(-0.125, 0.0); q.quadraticCurveTo(0, 0.055, 0.125, 0.0); q.quadraticCurveTo(0.14, 0.03, 0.115, 0.05); q.quadraticCurveTo(0, 0.1, -0.115, 0.05); q.quadraticCurveTo(-0.14, 0.03, -0.125, 0.0); q.closePath(); });
    for (const x of [-0.08, 0.0, 0.08]) coal(c, x, 0.058 - Math.abs(x) * 0.25, 0.007);
    at('head'); head(c, -0.14, 0.13, { mus: true, brows: true });
    at('hat', 'hat');
    K.part.kingCrown(c, C.GOLD, 0, -0.228, 0.108, 0.095, { cap: C.ROYAL, gem: C.CRED, gem2: C.CANDYG, cross: 0.1 });
    at('armF'); arm(c, -0.08, 0.035, -0.235, 0.05);
    held(c, o, CROOK, crook);
    at('handF'); if (!o.bare) palm(c, CROOK.grip[0], CROOK.grip[1]);
  }

  // После мата — тот же король, но надкусанный
  const KBITE = [0.125, -0.165, 0.112];
  function bittenKing(c, o) {
    cookieKing(c, o);
    W.biteHoles(c, KBITE[0], KBITE[1], KBITE[2], 0.011);
  }

  /* ----------------------------- Анимации ----------------------------- */
  /** Точка рисунка жертвы, где у неё лицо. */
  const faceY = (a, v) => { const un = W.unitOf(a, v); return un && un.face !== undefined ? un.face : -0.12; };
  /** Конец оружия g (см. BAG и др.) в координатах доски. */
  function tipOf(a, s, w, g) {
    if (w.pp) { const t = K.tip(g.grip[0], g.grip[1], g.rest, g.len); return K.world(a, s, t[0], t[1], 'handF'); }
    const t = K.tip(g.grip[0], g.grip[1], w.ang, g.len);
    return K.world(a, s, t[0], t[1]);
  }
  const wield = (a, s, g, fn) => K.wield(a, s, { rest: g.rest, draw: (c, ang) => { c.save(); c.translate(g.grip[0], g.grip[1]); c.rotate(ang); fn(c); c.restore(); } });
  const swing = (a, w, ang, th, ms, ease) => { const a0 = w.ang, t0 = w.th; return a.tween(ms, e => w.set(a.lerp(a0, ang, e), a.lerp(t0, th, e)), ease || 'inOutQuad'); };

  // ГЛАЗУРЬ: струя из кондитерского мешка залепляет лицо — жертва ничего не видит и валится в сугроб.
  async function pipingCapture(a) {
    const s = a.attacker, v = a.victim, S = a.size, u = a.unit;
    const st = K.stand(a, 1.08), dir = st.dir;
    await a.all(K.walk(a, s, st.x, st.y), K.faceDir(a, s, dir));
    const w = wield(a, s, BAG, pipingBag);
    const fy = faceY(a, v), target = K.world(a, v, 0, fy);
    const ang = K.aim(s, target.x - s.x, target.y - s.y, 0.9);
    await swing(a, w, -0.2, 0.35, 180, 'outQuad');
    await swing(a, w, ang, -0.15, 170, 'outBack');
    if (w.pp) w.pp.to({ handF: { sx: 1.16, sy: 0.9 }, body: { r: 0.06 } }, 160, 'outQuad');
    a.sound('squirt');
    const jet = { k: 0, from: 0 }, tm = () => a.scene.time / 1000;
    const offJet = a.layer(ctx => {
      const p = tipOf(a, s, w, BAG), q = K.world(a, v, 0, fy);
      const pts = [];
      for (let i = 0; i <= 18; i++) {
        const t = i / 18;
        if (t < jet.from || t > jet.k) continue;
        const arc = -Math.sin(PI * t) * S * 0.12;
        pts.push([a.lerp(p.x, q.x, t), a.lerp(p.y, q.y, t) + arc + Math.sin(t * 16 - tm() * 34) * S * 0.013 * Math.sin(PI * t)]);
      }
      if (pts.length < 2) return;
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      for (const [lw, col] of [[0.085, OUT], [0.06, C.ICING], [0.018, 'rgba(255,255,255,0.95)']]) {
        ctx.strokeStyle = col; ctx.lineWidth = lw * S;
        ctx.beginPath(); pts.forEach((z, i) => i ? ctx.lineTo(z[0], z[1]) : ctx.moveTo(z[0], z[1])); ctx.stroke();
      }
    });
    // кляксы глазури растут на лице жертвы и стекают
    const blobs = [[0, 0, 0.07, 0.1], [-0.055, 0.02, 0.05, 0.13], [0.055, 0.015, 0.052, 0.08], [0.01, -0.045, 0.05, 0.03], [-0.03, 0.05, 0.04, 0.12]];
    let grow = 0;
    const offBlob = K.attach(a, v, ctx => {
      if (grow <= 0) return;
      blot(ctx, C.ICING, 0.011, q => {
        for (let i = 0; i < blobs.length; i++) {
          const [bx, by, r, d] = blobs[i], g = Math.max(0, Math.min(1, grow * 1.6 - i * 0.14));
          if (g <= 0) continue;
          sh.circle(q, bx, fy + by, r * g);
          const dl = d * Math.max(0, grow - 0.35) * 1.2;
          if (dl > 0.005) sh.rrect(q, bx - r * 0.34, fy + by, bx + r * 0.34, fy + by + r * 0.6 + dl, r * 0.33);
        }
      });
      if (grow > 0.5) stroke(ctx, 'rgba(206,176,140,0.55)', 0.007, q => { q.arc(-0.01, fy + 0.005, 0.045, 0.3, PI - 0.5); q.moveTo(0.05, fy - 0.03); q.arc(0.03, fy - 0.03, 0.02, 0, PI * 0.8); });
    });
    await a.tween(150, e => { jet.k = e; }, 'linear');
    await a.tween(620, (e, t) => {
      grow = t;
      v.rot = dir * 0.07 * Math.sin(t * PI * 6);
      if (Math.random() < 0.5) { const q = K.world(a, v, 0, fy); a.burst(q.x, q.y, { count: 1, colors: [C.ICING, '#ffffff'], speed: 130, size: 3.4, life: 600, gravity: 620, angle: dir > 0 ? PI : 0, spread: 2.4, floor: v.y + S * 0.34 }); }
    }, 'linear');
    if (w.pp) w.pp.to({ handF: { sx: 1, sy: 1 }, body: { r: 0 } }, 160);
    await a.tween(130, e => { jet.from = e; }, 'linear');
    offJet();
    a.sound('splat');
    W.pop(a, v.x, v.y - S * 0.42, 'fx.splat', 'Шмяк!', '#fff3d8', { at: v });
    v.rot = 0;
    await a.tween(260, (e, t) => { v.ox = Math.sin(t * PI * 4) * 3 * u; });
    v.ox = 0;
    await W.topple(a, v, dir, { dist: 0.22, stay: true });
    await a.wait(160);
    offBlob();
    W.snowBurst(a, v.x + dir * S * 0.15, v.y + S * 0.2, { count: 10, colors: [C.ICING, '#ffffff', '#ffe9c4'] });
    const gone = W.isSnow(a, v) ? W.crumbleSnow(a, v) : a.animate(v, { alpha: 0 }, 320);
    await w.rest(220); w.off();
    await a.all(gone, K.finish(a));
  }

  // КАЧАЛКА: раскачивается всё сильнее, взмывает и плющит жертву.
  async function rockingCapture(a) {
    const s = a.attacker, v = a.victim, S = a.size, u = a.unit, pp = s.puppet;
    const dir = K.dirSign(a, s, v.x);
    await K.faceDir(a, s, dir);
    const rock = (r, ms) => {
      a.sound('rock');
      return pp ? pp.to({ mount: { r }, mhead: { r: -r * 0.6 } }, ms, 'inOutSine') : a.tween(ms, e => { s.rot = -dir * r * e; });
    };
    await rock(0.16, 190); await rock(-0.2, 220); await rock(0.3, 230);
    a.sound('boing');
    const x0 = s.x, y0 = s.y, tx = v.x, ty = v.y, far = Math.hypot(tx - x0, ty - y0) / S;
    if (pp) pp.to({ mount: { r: 0.2 }, mhead: { r: 0.15 } }, 200, 'outQuad');
    W.snowDust(a, s.x, s.y + S * 0.33, { count: 10, speed: 70 });
    await a.tween(430 + far * 45, (e, t) => {
      s.x = a.lerp(x0, tx, t); s.y = a.lerp(y0, ty, t);
      s.z = S * (1.15 + far * 0.06) * 4 * t * (1 - t) + S * 0.22 * t;
      if (pp && t > 0.55) pp.set('mount', { r: a.lerp(0.2, -0.22, (t - 0.55) / 0.45) });
    }, 'linear');
    // приземление: жертва в лепёшку
    v.pivotY = 0.36;
    a.sound('stomp'); a.sound('snowhit');
    a.impact(v.x, v.y, { power: 1.5, dir: { x: 0, y: 1 }, target: null });
    a.ring(v.x, v.y + S * 0.32, { to: 62, color: 'rgba(255,255,255,0.75)', flat: true });
    W.snowBurst(a, v.x, v.y + S * 0.15, { count: 26, speed: 260, angle: -PI / 2, spread: 2.9 });
    if (v.puppet) v.puppet.drop(['weapon', 'hat', 'nose'], dir);
    W.pop(a, v.x + dir * S * 0.3, v.y - S * 0.35, 'fx.splat', 'Шмяк!', '#ffe2a8', { at: v });
    const vx0 = v.sx;
    await a.all(
      a.tween(110, e => { v.sy = 1 - 0.84 * e; v.sx = vx0 * (1 + 0.5 * e); s.z = S * 0.22 * (1 - e); }, 'outQuad'),
      pp ? pp.to({ mount: { r: 0.16 }, mhead: { r: -0.2 } }, 110, 'outQuad') : null
    );
    if (W.isCookie(a, v)) W.crumbs(a, v.x, v.y + S * 0.2, { count: 14 });
    a.sound('rock');
    const flat = a.animate(v, { alpha: 0 }, 420);
    if (pp) { await pp.to({ mount: { r: -0.12 } }, 180, 'inOutSine'); a.sound('rock'); await pp.to({ mount: { r: 0.06 }, mhead: { r: 0 } }, 170, 'inOutSine'); await pp.to({ mount: { r: 0 } }, 140, 'inOutSine'); }
    await a.all(flat, a.moveTo(s, a.to.x, a.to.y, 60), K.unface(a, s, 200));
  }
  /** Ход коня: поскрипывает качалка. */
  async function rockingMove(a) {
    a.sound('rock');
    if (K.puppets) K.puppet(a, a.attacker);
    try { await LC.Sets.moveFor(LC.Sets.get('classic'))(a); } finally { K.unpuppet(a.attacker); }
  }

  // КАРАМЕЛЬ: маг поднимает посох — сверху льётся горячая карамель, снеговик тает в карамельной луже.
  async function caramelCapture(a) {
    const s = a.attacker, v = a.victim, S = a.size, u = a.unit;
    const st = K.stand(a, 1.3), dir = st.dir;
    await a.all(K.walk(a, s, st.x, st.y), K.faceDir(a, s, dir));
    const w = wield(a, s, STAFF, caramelStaff);
    await swing(a, w, 0.35, 0.25, 180, 'outQuad');
    a.sound('magic');
    await swing(a, w, -0.35, 1.1, 260, 'outBack');
    let charge = 0;
    const offG = a.layer(ctx => { if (charge > 0.01) { const p = tipOf(a, s, w, STAFF); K.glow(ctx, p.x, p.y, S * 0.22 * charge, '#ffc04a', 0.9 * charge); } });
    a.tween(220, e => { charge = e; });
    const p0 = tipOf(a, s, w, STAFF);
    a.burst(p0.x, p0.y, { count: 12, colors: ['#ffe08a', '#ffb83d', '#ffffff'], shape: 'star', speed: 100, size: 2.6, life: 600, blend: 'lighter' });
    // над жертвой собирается карамельная капля (слой привязан к жертве — в объёмном виде стоит над ней)
    const top = { x: v.x, y: v.y - S * 1.12 }, hy = faceY(a, v) - 0.12, vf = (W.unitOf(a, v) || {}).scale || 1;
    const str = { k: 0, from: 0, pot: 0 }, tm = () => a.scene.time / 1000;
    const offS = a.layer(ctx => {
      const y0 = top.y, y1 = v.y + ((hy - 0.35) * vf + 0.35) * S;
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      if (str.k > str.from) {
        const pts = [];
        for (let i = 0; i <= 14; i++) { const t = a.lerp(str.from, str.k, i / 14); pts.push([top.x + Math.sin(t * 7 - tm() * 12) * S * 0.014, a.lerp(y0, y1, t)]); }
        for (const [lw, col] of [[0.15, OUT], [0.12, C.CARAMEL], [0.035, 'rgba(255,236,180,0.95)']]) {
          ctx.strokeStyle = col; ctx.lineWidth = lw * S;
          ctx.beginPath(); pts.forEach((z, i) => { const ox = lw < 0.05 ? -S * 0.025 : 0; i ? ctx.lineTo(z[0] + ox, z[1]) : ctx.moveTo(z[0] + ox, z[1]); }); ctx.stroke();
        }
      }
      if (str.pot > 0.01) {
        ctx.save(); ctx.translate(top.x, top.y); ctx.scale(S * str.pot, S * str.pot);
        blot(ctx, C.CARAMEL, 0.011, q => { for (const [bx, by, r] of [[0, 0, 0.14], [-0.15, 0.02, 0.1], [0.15, 0.025, 0.095], [-0.07, -0.07, 0.1], [0.08, -0.075, 0.1]]) sh.circle(q, bx, by + Math.sin(tm() * 5 + bx * 20) * 0.006, r); });
        stroke(ctx, 'rgba(255,240,190,0.9)', 0.02, q => { q.moveTo(-0.17, -0.02); q.quadraticCurveTo(-0.15, -0.09, -0.08, -0.125); q.moveTo(0.04, -0.14); q.lineTo(0.06, -0.142); });
        ctx.restore();
      }
    }, 'over', v);
    await a.tween(330, e => { str.pot = e; }, 'outBack');
    a.sound('squirt');
    await a.tween(190, e => { str.k = e; }, 'inQuad');
    // карамель растекается по голове и плечам
    let cap = 0;
    const offC = K.attach(a, v, ctx => {
      if (cap <= 0) return;
      const w0 = 0.2 * Math.min(1, cap * 1.6), y0 = hy - 0.015;
      paint(ctx, C.CARAMEL, q => {
        q.moveTo(-w0, y0 + 0.07 * cap); q.quadraticCurveTo(-w0 * 0.9, y0 - 0.06, 0, y0 - 0.06); q.quadraticCurveTo(w0 * 0.9, y0 - 0.06, w0, y0 + 0.07 * cap);
        const d = [0.2, 0.1, 0.26, 0.13, 0.22], n = d.length, step = 2 * w0 / n;
        for (let i = 0; i < n; i++) { const x = w0 - i * step, yb = y0 + 0.07 * cap + d[i] * cap; q.bezierCurveTo(x, yb * 1.0 + 0.03, x - step, yb + 0.03, x - step, y0 + 0.07 * cap); }
        q.closePath();
      }, { lw: 0.012 });
    });
    a.sound('sizzle');
    v.tint = '#ffc46b';
    await a.tween(620, (e, t) => {
      cap = e; v.tintAmount = 0.3 * e;
      const h = K.world(a, v, 0, hy);
      if (Math.random() < 0.5) a.burst(h.x, h.y, { count: 1, colors: [C.CARAMEL, C.YEL], speed: 120, size: 3, life: 550, gravity: 600, angle: -PI / 2, spread: 2.2, floor: v.y + S * 0.34 });
      if (Math.random() < 0.4) a.smoke(v.x + a.rand(-0.2, 0.2) * S, h.y, { count: 1, size: 8, speed: 35, colors: ['rgba(255,250,240,0.6)'] });
    }, 'linear');
    a.tween(260, e => { str.from = e; str.pot = 1 - e; charge = 1 - e; }, 'inQuad').then(() => { offS(); offG(); });
    const gone = W.melt(a, v, { dir, tint: '#ffc46b', puddle: C.CARAMEL, ms: 1050 }).then(offC);
    await swing(a, w, 0, 0, 320); await w.rest(60); w.off();
    await gone;
    await K.finish(a);
  }

  // БАШНЯ: ворота распахиваются, как рот, и выстреливают мармеладками; от третьей жертва разлетается снегом.
  async function gumdropCapture(a) {
    const s = a.attacker, v = a.victim, S = a.size, u = a.unit, pp = s.puppet;
    const dir = K.dirSign(a, s, v.x);
    if (Math.hypot(v.x - s.x, v.y - s.y) > S * 2.6) {
      const st = K.stand(a, 2.1);
      await K.walk(a, s, st.x, st.y, { hop: 1.5, waddle: 0.05, speed: 0.75 });
    }
    await K.faceDir(a, s, dir);
    // чёрный зев на месте ворот
    let open = 0;
    const offM = K.attach(a, s, ctx => {
      if (open <= 0) return;
      const w = 0.075, h = 0.13 * open;
      paint(ctx, '#2a1008', q => { q.moveTo(-0.035 - w, 0.335); q.lineTo(-0.035 - w, 0.205 + 0.13 - h); q.arc(-0.035, 0.205 + 0.13 - h, w, PI, 0); q.lineTo(-0.035 + w, 0.335); q.closePath(); }, { lw: 0.008, tex: false, bevel: 0, mat: 'plain' });
    }, { bone: 'body' });
    a.sound('rock');
    await a.tween(200, e => { open = e; }, 'outBack');
    const cols = [C.CRED, C.CANDYG, C.PINK], mv = v.sx < 0 ? -1 : 1;
    for (let i = 0; i < 3; i++) {
      const last = i === 2, r = last ? 0.085 : 0.06;
      if (pp) await pp.to({ body: { sx: 1.07, sy: 0.93 } }, 120, 'outQuad');
      a.sound('cannon');
      const from = K.world(a, s, -0.1, 0.23);
      if (pp) pp.to({ body: { sx: 0.95, sy: 1.06, r: 0.07 } }, 70, 'outQuad').then(() => pp.to({ body: { sx: 1, sy: 1, r: 0 } }, 240, 'outBack'));
      a.smoke(from.x + dir * S * 0.1, from.y, { count: 7, speed: 70, size: 8, angle: dir > 0 ? 0 : PI, spread: 1, colors: ['rgba(255,246,228,0.8)', 'rgba(243,155,185,0.5)'] });
      const to = K.world(a, v, -dir * mv * 0.06, [0.02, -0.12, -0.04][i]);
      await W.fly(a, from, to, { h: 0.18 + 0.08 * i, ms: 270, spin: dir * 9, draw: ctx => { ctx.scale(S, S); gumdrop(ctx, 0, r * 0.6, r, cols[i]); } });
      a.sound(last ? 'snowhit' : 'plop');
      W.snowBurst(a, to.x, to.y, { count: last ? 10 : 8, angle: dir > 0 ? PI : 0, spread: 2.4 });
      if (!last) {
        a.impact(to.x, to.y, { power: 0.6, dir: dir > 0 ? 0 : PI, target: v });
        // мармеладка отскакивает
        const e0 = { x: to.x, y: to.y }, e1 = { x: to.x - dir * S * 0.45, y: v.y + S * 0.3 };
        W.fly(a, e0, e1, { h: 0.35, ms: 420, spin: -dir * 8, draw: (ctx, t) => { ctx.globalAlpha = t > 0.75 ? (1 - t) * 4 : 1; ctx.scale(S, S); gumdrop(ctx, 0, r * 0.6, r, cols[i]); } });
        const x0 = v.x;
        await a.tween(170, e => { v.x = x0 + dir * S * 0.06 * e; }, 'outQuad');
      }
    }
    a.impact(v.x, v.y - S * 0.05, { power: 1.4, dir: dir > 0 ? 0 : PI, target: v });
    W.sprinkles(a, v.x, v.y - S * 0.1, { count: 22, speed: 210 });
    let gone;
    if (W.isSnow(a, v)) {
      if (v.puppet) v.puppet.drop(['weapon', 'shield', 'hat', 'nose'], dir);
      W.snowBurst(a, v.x, v.y, { count: 30, speed: 300 });
      gone = a.dissolve(v, { colors: ['#ffffff', '#eef5fc', '#d9e8f6'], shape: 'circle', speed: 170, spread: 3, gravity: 620, life: 900, sweep: 'down', sweepMs: 120, step: 3.6, drag: 0.5, floor: v.y + S * 0.34 });
    } else gone = K.launch(a, v, { dx: dir * 1.6, h: 1, spin: dir * PI * 2.5 });
    a.tween(220, e => { open = 1 - e; }).then(offM);
    await gone;
    await K.finish(a, { hop: 1.5, waddle: 0.05, speed: 0.75 });
  }

  // ПОЦЕЛУЙ: леденцовое сердечко летит к снеговику — тот заливается румянцем и тает от любви.
  async function kissCapture(a) {
    const s = a.attacker, v = a.victim, S = a.size, u = a.unit, pp = s.puppet;
    const st = K.stand(a, 1.35), dir = st.dir;
    await a.all(K.walk(a, s, st.x, st.y), K.faceDir(a, s, dir));
    if (pp) await pp.to({ armB: { r: -0.5 }, head: { r: 0.14 }, body: { r: 0.06 } }, 260, 'outQuad');
    a.sound('kiss');
    if (pp) pp.to({ armB: { r: 0.5 }, head: { r: -0.16 }, body: { r: -0.07 } }, 180, 'outBack');
    const mouth = K.world(a, s, -0.11, -0.11, pp ? 'head' : null), fy = faceY(a, v), tgt = K.world(a, v, 0, fy);
    let k = 0, t1 = 0;
    const pos = t => ({ x: a.lerp(mouth.x, tgt.x, t), y: a.lerp(mouth.y, tgt.y, t) - Math.sin(PI * t) * S * 0.16 + Math.sin(t * PI * 4) * S * 0.05 });
    const offH = a.layer(ctx => {
      if (k <= 0) return;
      const p = pos(t1), q = 1 + 0.12 * Math.sin(a.scene.time / 70);
      K.glow(ctx, p.x, p.y, S * 0.2 * k, '#ff8fb0', 0.6);
      ctx.translate(p.x, p.y); ctx.rotate(Math.sin(t1 * PI * 4) * 0.25); ctx.scale(S * k * q, S * k * q);
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      paint(ctx, C.CRED, z => heart(z, 0, 0, 0.095));
      stroke(ctx, 'rgba(255,255,255,0.8)', 0.014, z => { z.moveTo(-0.07, -0.02); z.quadraticCurveTo(-0.072, -0.052, -0.045, -0.058); });
    });
    await a.tween(900, (e, t) => {
      k = Math.min(1, t * 3.5); t1 = e;
      const p = pos(t1);
      if (Math.random() < 0.4) a.emit({ x: p.x, y: p.y, vx: a.rand(-20, 20) * u, vy: a.rand(-25, 10) * u, size: a.rand(1.4, 2.4) * u, color: a.pick(['#ffd0de', '#ff9dbb', '#ffffff']), shape: 'star', blend: 'lighter', life: 500 });
    }, 'inOutSine');
    offH();
    a.sound('sparkle'); a.sound('plop');
    a.burst(tgt.x, tgt.y, { count: 16, colors: ['#ffd0de', '#ff9dbb', '#e2313f', '#ffffff'], shape: 'star', speed: 150, size: 2.8, life: 700 });
    a.impact(tgt.x, tgt.y, { power: 0.5, target: v, lines: false });
    if (pp) pp.to({ armB: { r: 0 }, head: { r: 0 }, body: { r: 0 } }, 320);
    // румянец и сердечки над головой
    let blush = 0;
    const offB = K.attach(a, v, ctx => { for (const sg of [-1, 1]) K.glow(ctx, sg * 0.06, fy + 0.02, 0.075, '#ff5f86', 0.9 * blush); });
    const hearts = () => a.effect(1100, (ctx, t) => {
      for (let i = 0; i < 3; i++) {
        const q = Math.max(0, Math.min(1, t * 1.35 - i * 0.16)); if (q <= 0 || q >= 1) continue;
        ctx.save();
        ctx.globalAlpha = q > 0.6 ? 1 - (q - 0.6) / 0.4 : 1;
        ctx.translate(v.x + (i - 1) * S * 0.2 + Math.sin(q * 7 + i * 2) * S * 0.04, v.y - S * (0.35 + 0.5 * q));
        ctx.scale(S * Math.min(1, q * 4), S * Math.min(1, q * 4)); ctx.lineJoin = 'round';
        paint(ctx, i % 2 ? C.PINK : C.CRED, z => heart(z, 0, 0, 0.055), { lw: 0.012 });
        ctx.restore();
      }
    }, 'over', v);
    v.tint = C.PINK;
    hearts();
    if (v.puppet) v.puppet.to({ head: { r: -0.18 }, armF: { r: 0.9 }, armB: { r: -0.9 } }, 260, 'outBack');
    await a.tween(560, (e, t) => { blush = Math.min(1, t * 2); v.tintAmount = 0.28 * e; v.z = Math.abs(Math.sin(t * PI * 2)) * S * 0.07; });
    v.z = 0;
    const gone = W.isSnow(a, v)
      ? W.melt(a, v, { dir, tint: C.PINK, puddle: '#f7b6cb', ms: 1100 })
      : a.dissolve(v, { colors: ['#ffd0de', '#ff9dbb', '#ffffff'], shape: 'star', speed: 40, gravity: -120, life: 900, sweep: 'up', sweepMs: 400 });
    a.tween(700, e => { blush = 1 - e; }).then(offB);
    await a.wait(250); hearts();
    await gone;
    await K.finish(a);
  }

  // ТРОСТЬ: король цепляет снеговика крючком и перебрасывает через себя.
  async function crookCapture(a) {
    const s = a.attacker, v = a.victim, S = a.size;
    const st = K.stand(a, 0.82), dir = st.dir;
    await a.all(K.walk(a, s, st.x, st.y, { speed: 0.8 }), K.faceDir(a, s, dir));
    const w = wield(a, s, CROOK, crook);
    await swing(a, w, 0.55, 0.5, 260, 'outQuad');
    a.sound('whoosh');
    await swing(a, w, -1.25, 0.15, 190, 'inQuad');
    a.sound('clink');
    a.impact(v.x - dir * S * 0.1, v.y - S * 0.1, { power: 0.7, target: v, lines: false });
    if (v.puppet) v.puppet.to({ head: { r: -0.3 }, armF: { r: 1.2 }, armB: { r: -1.2 } }, 140, 'outQuad');
    // упёрся — и рывок
    const x0 = v.x;
    await a.tween(240, (e, t) => { v.x = x0 - dir * S * 0.08 * e + Math.sin(t * 30) * 1.2 * a.unit; s.rot = -dir * 0.06 * e; }, 'outQuad');
    a.sound('whoosh');
    const land = Math.max(S * 0.45, Math.min(S * 7.55, s.x - dir * S * 1.15));
    const throwW = swing(a, w, 0.85, 0.6, 330, 'outQuad');
    a.tween(330, e => { s.rot = dir * (-0.06 + 0.16 * Math.sin(PI * Math.min(1, e))); }).then(() => { s.rot = 0; });
    if (W.isCookie(a, v)) W.crumbs(a, v.x, v.y, { count: 8 });
    await K.launch(a, v, { dx: (land - v.x) / S, dy: 0, h: 1.05, spin: -dir * PI * 2.5, ms: 780, fade: false });
    a.sound('thud'); a.sound('snowhit');
    a.shake(5, 260, { x: 0, y: 1 });
    W.snowBurst(a, v.x, v.y + S * 0.25, { count: 26, speed: 230, angle: -PI / 2, spread: 2.8 });
    const gone = W.isSnow(a, v) ? W.crumbleSnow(a, v, { sweepMs: 180, speed: 110, spread: 2.4 }) : a.animate(v, { alpha: 0 }, 300);
    if (W.isCookie(a, v)) W.crumbs(a, v.x, v.y + S * 0.2, { count: 16 });
    await throwW;
    await swing(a, w, 0, 0, 260); await w.rest(60); w.off();
    await a.all(gone, K.finish(a, { speed: 0.8 }));
  }

  /* ------------------------------ Мат ------------------------------ */
  /** Снежная голова с зубами-сосульками: пасть в (0, 0), открыта на open; смотрит влево. */
  function snowMaw(c, open, R) {
    const d = open * R * 0.85;
    // нижняя челюсть
    c.save(); c.translate(0, d * 0.75);
    paint(c, C.SNOW, q => { q.moveTo(-R * 1.0, 0); q.quadraticCurveTo(-R * 0.95, R * 0.75, R * 0.35, R * 0.8); q.quadraticCurveTo(R * 1.5, R * 0.75, R * 1.55, -R * 0.1); q.quadraticCurveTo(R * 0.4, R * 0.12, -R * 1.0, 0); q.closePath(); });
    c.save(); c.scale(1, -1); icicles(c, -R * 0.92, R * 0.75, -R * 0.06, 5, R * 0.42, C.ICEL); c.restore();
    c.restore();
    // верх головы
    c.save(); c.translate(0, -d * 0.6); c.rotate(open * 0.12);
    icicles(c, -R * 0.95, R * 0.8, R * 0.02, 5, R * 0.5, C.ICEL);
    paint(c, C.SNOW, q => { q.moveTo(-R * 1.08, 0.004); q.bezierCurveTo(-R * 1.15, -R * 1.5, R * 1.65, -R * 1.65, R * 1.6, R * 0.05); q.quadraticCurveTo(R * 0.3, R * 0.16, -R * 1.08, 0.004); q.closePath(); });
    coal(c, -R * 0.52, -R * 0.62, R * 0.13);
    coal(c, R * 0.12, -R * 0.66, R * 0.13);
    stroke(c, C.COAL, R * 0.09, q => { q.moveTo(-R * 0.8, -R * 0.98); q.lineTo(-R * 0.38, -R * 0.82); q.moveTo(R * 0.36, -R * 1.02); q.lineTo(0, -R * 0.86); });
    carrot(c, -R * 0.3, -R * 0.34, R * 0.95, R * 0.15, 0.05);
    c.restore();
  }
  // Из метели вылезает снежная голова и — хрум! — откусывает от короля кусок; надкусанный король падает.
  async function cookieBite(a) {
    const S = a.size, u = a.unit, k = a.victim, pp = k.puppet;
    const dir = a.fallDir || (a.victimColor === 'w' ? -1 : 1), fig = a.vfac.units.k.scale || 1;
    const vd = await W.verdict(a, k, {
      glow: '#8fd4ff', ring: '#8fd4ff',
      particle: c => a.emit({ x: c.x + a.rand(-0.15, 0.15) * S, y: c.y - S * 0.1 + a.rand(-0.1, 0.1) * S, vx: (k.x - c.x) * a.rand(1.1, 1.5), vy: (k.y - S * 0.15 - c.y) * a.rand(1.1, 1.5), size: a.rand(1.6, 3) * u, color: a.pick(['#ffffff', '#dff1ff', '#bfe2f4']), shape: 'circle', life: 700, fadeStart: 0.3 }),
      pose: pp ? pp.to({ head: { r: -0.1 }, armF: { r: 0.5 }, armB: { r: -0.7 } }, 520, 'outQuad') : null
    });
    vd.fade();
    a.focus([k], { zoom: 1.8, margin: { t: 2.2, b: 0.9, l: 1.4, r: 1.4 } });

    // 1. Метель сгущается в снежную голову справа, король оборачивается и дрожит
    const bx = KBITE[0] * fig, by = (KBITE[1] - 0.35) * fig + 0.35;
    const N = a.view.size;   // у края доски голова вылезает ближе, чтобы её было видно
    const at0 = { x: Math.min(N - S * 0.1, k.x + S * 0.92), y: Math.max(S * 0.3, k.y - S * 0.5) }, at1 = { x: k.x + (bx + 0.09) * S, y: k.y + (by + 0.01) * S };
    const maw = { x: at0.x, y: at0.y, open: 0.2, k: 0, r: 0 };
    const up = (x, y) => a.lift(k, x, y);   // частицы не привязаны к фигуре — им нужна поправка на объём
    const offM = a.layer(ctx => {
      if (maw.k <= 0.01) return;
      ctx.translate(maw.x, maw.y); ctx.rotate(maw.r); ctx.scale(S * maw.k, S * maw.k);
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      snowMaw(ctx, maw.open, 0.15);
    }, 'over', k);
    a.sound('blizzard');
    await a.all(
      a.tween(620, (e, t) => {
        maw.k = a.ease.outBack(Math.min(1, t * 1.25)); maw.open = 0.25 + 0.15 * Math.sin(t * 12);
        for (let i = 0; i < 2; i++) { const an = a.rand(0, PI * 2), r = a.rand(0.3, 0.6) * S, p = up(maw.x, maw.y); a.emit({ x: p.x + Math.cos(an) * r, y: p.y + Math.sin(an) * r, vx: -Math.cos(an) * r * 1.8 + Math.sin(an) * 60 * u, vy: -Math.sin(an) * r * 1.8 - Math.cos(an) * 60 * u, size: a.rand(1.6, 3.2) * u, color: a.pick(['#ffffff', '#e6f3ff']), life: 480 }); }
        k.ox = Math.sin(t * 80) * 1.4 * u;
      }, 'linear'),
      pp ? pp.to({ head: { r: 0.12 }, armF: { r: 1.1 }, armB: { r: -1.3 } }, 420, 'outBack') : null
    );
    a.sound('growl');
    await a.tween(260, e => { maw.open = a.lerp(0.4, 1.15, e); maw.x = a.lerp(at0.x, at0.x + S * 0.06, e); maw.y = a.lerp(at0.y, at0.y - S * 0.05, e); k.ox = Math.sin(e * 60) * 1.8 * u; }, 'outQuad');
    k.ox = 0;

    // 2. Хрум: король — уже надкусанная картинка, та же, что потом лежит на доске
    const fromX = maw.x, fromY = maw.y;
    if (pp) pp.rest(150, 'outQuad');
    a.sound('whoosh');
    await a.tween(170, (e, t) => { maw.x = a.lerp(fromX, at1.x, e); maw.y = a.lerp(fromY, at1.y, e); maw.open = t < 0.6 ? 1.15 : a.lerp(1.15, 0, (t - 0.6) / 0.4); }, 'inQuad');
    const img = a.view.fallenPiece ? a.view.fallenPiece('k', k.color) : null;
    if (img) { K.unpuppet(k); k.image = img; }
    a.sound('chomp'); a.sound('crunch');
    const bp = up(k.x + bx * S, k.y + by * S);
    a.impact(bp.x, bp.y, { power: 1.7, dir: { x: -0.7, y: 0.7 }, target: k, slow: 420, color: '#ffe6bd' });
    W.crumbs(a, bp.x, bp.y, { count: 30, speed: 230, floor: k.y + S * 0.34 });
    W.snowBurst(a, bp.x, bp.y, { count: 12 });
    W.pop(a, Math.max(S * 0.55, k.x - S * 0.62), k.y - S * 0.5, 'fx.chomp', 'Хрум!', '#ffe2a8', { size: 20, ms: 1100, at: k });
    await a.wait(260);

    // 3. Голова жуёт и рассыпается снегом, король шатается и падает
    const chew = a.tween(820, (e, t) => {
      maw.x = at1.x + S * 0.42 * a.ease.outQuad(Math.min(1, t * 2)); maw.y = Math.max(S * 0.28, at1.y - S * 0.3 * a.ease.outQuad(Math.min(1, t * 2)));
      maw.open = 0.16 * Math.abs(Math.sin(t * PI * 4));
      const p = up(maw.x - S * 0.08, maw.y + S * 0.05);
      if (Math.random() < 0.35) W.crumbs(a, p.x, p.y, { count: 1, speed: 60, floor: k.y + S * 0.34 });
    }, 'linear').then(() => {
      offM();
      a.sound('snowhit');
      const p = up(maw.x + S * 0.04, maw.y - S * 0.08);
      W.snowBurst(a, p.x, p.y, { count: 28, speed: 170, floor: k.y + S * 0.34 });
    });
    a.wait(330).then(() => a.sound('crunch'));
    k.pivotY = 0.4;
    await a.tween(560, (e, t) => { k.rot = Math.sin(t * PI * 3) * 0.1 * (0.5 + t) - dir * 0.15 * e; }, 'linear');
    const r0 = k.rot;
    a.sound('whoosh');
    let landed = false;
    await a.tween(760, (e, t) => {
      k.rot = a.lerp(r0, dir * 1.35, e);
      if (!landed && t > 0.36) {
        landed = true;
        const hx = k.x + dir * S * 0.72, hy = k.y + S * 0.3;
        a.sound('thud'); a.sound('knell');
        a.shake(6, 320, { x: 0, y: 1 });
        W.snowDust(a, hx, hy, { count: 12, speed: 60, size: 8 });
        W.crumbs(a, hx, hy - S * 0.05, { count: 14, speed: 130, floor: hy + S * 0.04 });
      }
    }, 'outBounce');
    const F = LC.Anim.FALLEN;
    a.wait(500).then(() => a.unfocus());
    await a.all(chew, a.tween(800, e => { k.tint = F.tint; k.tintAmount = F.amount * e; }, 'inOutQuad'), a.wait(900));
    k.tint = F.tint; k.tintAmount = F.amount; k.rot = dir * 1.35;
  }

  /* ------------------------------ Фракция ------------------------------ */
  K.faction({
    id: 'gingerbread', name: 'Пряничные человечки', trim: '#c8313c', cookie: true, mate: cookieBite,
    fallen: { lie: true, draw: bittenKing },
    units: {
      p: {
        name: 'Пряничный человечек', scale: 0.82, draw: gingerMan, bite: [0.11, -0.21, 0.08], face: -0.12,
        rig: { gait: 'walk', grip: BAG.rest, bones: { legF: [-0.065, 0.19], legB: [0.065, 0.19], body: [0, 0.19], head: [0, -0.02], armF: [-0.075, 0.035], handF: BAG.grip, armB: [0.075, 0.035] } }
      },
      n: {
        name: 'Пряничная лошадка', draw: rockingHorse, bite: [0.18, 0.0, 0.09], face: -0.08,
        rig: { gait: 'gallop', stride: 0.4, bones: { mount: [0, 0.335], mhead: [-0.12, 0.05, 'mount'] } }
      },
      b: {
        name: 'Карамельный маг', scale: 0.95, draw: candyMage, bite: [0.105, -0.175, 0.08], face: -0.12,
        rig: { gait: 'walk', jiggle: { hat: 0.5 }, bones: { legF: [-0.065, 0.19], legB: [0.065, 0.19], body: [0, 0.19], head: [0, -0.02], hat: [0, -0.215, 'head'], armF: [-0.075, 0.035], handF: STAFF.grip, armB: [0.075, 0.035] } }
      },
      r: {
        name: 'Пряничная башня', draw: cookieTower, bite: [0.19, -0.16, 0.1], face: 0.06,
        rig: { gait: 'heavy', stride: 0.42, bones: { body: [0, 0.335], head: [0, -0.1] } }
      },
      q: {
        name: 'Карамельная принцесса', draw: candyPrincess, bite: [0.11, -0.18, 0.08], face: -0.12,
        rig: { gait: 'glide', jiggle: { hat: 0.4 }, bones: { body: [0, 0.33], head: [0, -0.03], hat: [0, -0.235, 'head'], armF: [-0.065, 0.02], handF: LOLLY.grip, armB: [0.065, 0.02] } }
      },
      k: {
        name: 'Пряничный король', draw: cookieKing, bite: KBITE, face: -0.12,
        rig: { gait: 'walk', jiggle: { hat: 0.3 }, bones: { legF: [-0.065, 0.2], legB: [0.065, 0.2], body: [0, 0.2], head: [0, -0.02], hat: [0, -0.228, 'head'], armF: [-0.08, 0.035], handF: CROOK.grip, armB: [0.08, 0.035] } }
      }
    },
    captures: { p: pipingCapture, n: rockingCapture, b: caramelCapture, r: gumdropCapture, q: kissCapture, k: crookCapture },
    move: { n: rockingMove }
  });
})(typeof window !== 'undefined' ? window : globalThis);
