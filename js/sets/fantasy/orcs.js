/* ==========================================================================
 *  Фракция «Орки» — степные кланы (зелёная кожа, кожа и железо, красные стяги).
 *    Пешка  — рубака: рык и удар топором сверху — жертва раскалывается надвое
 *    Конь   — волчий всадник: прыжок, волк треплет жертву и отшвыривает
 *    Слон   — шаман: грозовая туча и молнии, жертва осыпается пеплом
 *    Ладья  — боевая башня: катапульта мечет горящий валун
 *    Ферзь  — чернокнижница: огненный череп, жертва плавится в лужу
 *    Король — вождь: вихрь с двуручным топором
 * ========================================================================== */
(function (root) {
  'use strict';
  const LC = root.LC, K = LC.Fantasy;
  const { sh, paint, stroke, glow, part: P, W, PI, OUT, at } = K;

  const SKIN = '#5f9a3c', SKIN_D = '#3e6a26', LEATHER = '#5e3d24', LEATHER_L = '#7a5233', IRON = '#6b6870', IRON_D = '#47444c';
  const RED = '#b0281e', BONE = '#e9dcc0', FUR = '#7a6046', FUR_L = '#a08668', HAIR = '#1e1a18', WOOD = '#7a5530', TUSK = '#f6efd8';
  const FEL = '#7dff4a';
  const AXE = { haft: WOOD, blade: '#a9aeb3', wrap: LEATHER };
  const AXE2 = { haft: '#5a3c22', blade: '#b0b5bb', double: true, spike: true, size: 1.1, wrap: RED };
  K.mat([IRON, IRON_D], 'metal'); K.mat(RED, 'cloth'); K.mat([LEATHER, LEATHER_L], 'leather');
  K.mat([SKIN, SKIN_D], 'skin'); K.mat([FUR, FUR_L], 'fur'); K.mat(HAIR, 'hair'); K.mat([WOOD, '#5a3c22'], 'wood');
  K.mat(['#6d6672', '#aaa2aa', '#4a4450', '#8a8590', '#77727c'], 'fur'); K.mat(['#7a5536', '#8a3a24', '#a8664a', '#2a1a24'], 'leather');
  K.mat(['#3a2030', '#9a2a20'], 'cloth'); K.mat(['#5e4126', '#6b4a2a', '#3b2a24', '#4a3420'], 'wood'); K.mat('#e8e4dc', 'hair');

  /* ------------------------------ Рисунки ------------------------------ */
  function orcHead(c, x, y, r, o) {
    o = o || {};
    paint(c, SKIN, q => {
      sh.poly(q, [x - r * 0.8, y - r * 0.15, x - r * 1.6, y - r * 0.6, x - r * 0.85, y + r * 0.3]);
      sh.poly(q, [x + r * 0.8, y - r * 0.15, x + r * 1.6, y - r * 0.6, x + r * 0.85, y + r * 0.3]);
    }, { lw: 0.016 });
    paint(c, SKIN, q => {
      q.moveTo(x - r, y - r * 0.2); q.quadraticCurveTo(x - r, y - r * 1.05, x, y - r * 1.05);
      q.quadraticCurveTo(x + r, y - r * 1.05, x + r, y - r * 0.2);
      q.lineTo(x + r * 1.05, y + r * 0.55); q.quadraticCurveTo(x, y + r * 1.2, x - r * 1.05, y + r * 0.55); q.closePath();
    });
    const k = K.vis(c, 50, 90);
    // внутренность ушей, серьги
    c.fillStyle = 'rgba(40,60,20,0.45)';
    c.beginPath();
    sh.poly(c, [x - r * 0.9, y - r * 0.08, x - r * 1.42, y - r * 0.48, x - r * 0.9, y + r * 0.16]);
    sh.poly(c, [x + r * 0.9, y - r * 0.08, x + r * 1.42, y - r * 0.48, x + r * 0.9, y + r * 0.16]);
    c.fill();
    if (o.rings) { stroke(c, OUT, r * 0.1, q => sh.circle(q, x - r * 1.44, y - r * 0.35, r * 0.1)); stroke(c, '#d9dde2', r * 0.05, q => sh.circle(q, x - r * 1.44, y - r * 0.35, r * 0.1)); }
    // тяжёлые надбровья с тенью под ними
    stroke(c, 'rgba(25,40,10,0.35)', r * 0.22, q => { sh.line(q, [x - r * 0.7, y - r * 0.24, x - r * 0.12, y - r * 0.0]); sh.line(q, [x + r * 0.7, y - r * 0.24, x + r * 0.12, y - r * 0.0]); });
    stroke(c, SKIN_D, r * 0.2, q => { sh.line(q, [x - r * 0.72, y - r * 0.38, x - r * 0.12, y - r * 0.12]); sh.line(q, [x + r * 0.72, y - r * 0.38, x + r * 0.12, y - r * 0.12]); });
    stroke(c, 'rgba(200,240,150,0.35)', r * 0.06, q => { sh.line(q, [x - r * 0.68, y - r * 0.45, x - r * 0.2, y - r * 0.24]); sh.line(q, [x + r * 0.68, y - r * 0.45, x + r * 0.2, y - r * 0.24]); });
    // боевая раскраска под глазами
    if (o.warpaint) {
      // по две полосы вниз от каждого глаза
      c.fillStyle = o.warpaint;
      c.beginPath();
      for (const sg of [-1, 1]) for (const d of [0.28, 0.52]) {
        const sx = x + sg * r * d;
        c.moveTo(sx - r * 0.06, y + r * 0.16); c.lineTo(sx + r * 0.06, y + r * 0.16); c.lineTo(sx + sg * r * 0.06, y + r * 0.5); c.closePath();
      }
      c.fill();
    }
    // шрам через глаз со стежками
    if (o.scar) {
      const sc = q => { q.moveTo(x - r * 0.62, y - r * 0.55); q.quadraticCurveTo(x - r * 0.5, y, x - r * 0.24, y + r * 0.5); };
      stroke(c, 'rgba(30,45,15,0.5)', r * 0.14, sc);
      stroke(c, '#b9c98e', r * 0.07, sc);
      const qb = (t, a, b, e) => (1 - t) * (1 - t) * a + 2 * t * (1 - t) * b + t * t * e;
      if (k) stroke(c, `rgba(30,20,15,${0.8 * k})`, r * 0.035, q => {
        for (const t of [0.2, 0.42, 0.8]) { const px = qb(t, x - r * 0.62, x - r * 0.5, x - r * 0.24), py = qb(t, y - r * 0.55, y, y + r * 0.5); sh.line(q, [px - r * 0.1, py - r * 0.02, px + r * 0.1, py + r * 0.02]); }
      });
    }
    if (o.glow) P.glowEyes(c, x, y + r * 0.02, r * 0.4, r * 0.13, o.glow);
    else {
      P.eyes(c, x, y + r * 0.02, r * 0.4, r * 0.14, o.eye || '#ffcc33');
      c.fillStyle = OUT; c.beginPath(); sh.ell(c, x - r * 0.42, y + r * 0.03, r * 0.035, r * 0.1); sh.ell(c, x + r * 0.38, y + r * 0.03, r * 0.035, r * 0.1); c.fill();
      if (k) { c.fillStyle = `rgba(255,255,255,${0.85 * k})`; c.beginPath(); sh.circle(c, x - r * 0.46, y - r * 0.03, r * 0.04); sh.circle(c, x + r * 0.34, y - r * 0.03, r * 0.04); c.fill(); }
    }
    // широкий нос с ноздрями
    paint(c, SKIN, q => {
      q.moveTo(x - r * 0.06, y + r * 0.1); q.quadraticCurveTo(x - r * 0.1, y + r * 0.27, x - r * 0.25, y + r * 0.35);
      q.quadraticCurveTo(x - r * 0.21, y + r * 0.47, x, y + r * 0.43); q.quadraticCurveTo(x + r * 0.21, y + r * 0.47, x + r * 0.25, y + r * 0.35);
      q.quadraticCurveTo(x + r * 0.1, y + r * 0.27, x + r * 0.06, y + r * 0.1); q.closePath();
    }, { lw: r * 0.05, line: 'rgba(25,40,10,0.75)', bevel: r * 0.1 });
    c.fillStyle = 'rgba(20,30,8,0.75)'; c.beginPath(); sh.ell(c, x - r * 0.12, y + r * 0.39, r * 0.055, r * 0.032); sh.ell(c, x + r * 0.12, y + r * 0.39, r * 0.055, r * 0.032); c.fill();
    // рот с выпяченной нижней губой
    paint(c, SKIN_D, q => { q.moveTo(x - r * 0.44, y + r * 0.6); q.quadraticCurveTo(x, y + r * 0.86, x + r * 0.44, y + r * 0.6); q.quadraticCurveTo(x, y + r * 0.66, x - r * 0.44, y + r * 0.6); q.closePath(); }, { lw: r * 0.06, bevel: r * 0.08 });
    stroke(c, OUT, r * 0.12, q => { q.moveTo(x - r * 0.4, y + r * 0.62); q.quadraticCurveTo(x, y + r * 0.5, x + r * 0.4, y + r * 0.62); });
    const tk = o.tusks === undefined ? 1 : o.tusks;
    if (tk) paint(c, TUSK, q => {
      sh.poly(q, [x - r * 0.48, y + r * 0.66, x - r * 0.4, y + r * (0.66 - 0.48 * tk), x - r * 0.26, y + r * 0.64]);
      sh.poly(q, [x + r * 0.48, y + r * 0.66, x + r * 0.4, y + r * (0.66 - 0.48 * tk), x + r * 0.26, y + r * 0.64]);
    }, { lw: 0.01 });
  }

  /** Шип татуировки: основание (x, y), направление ang, длина len, ширина w. */
  function thorn(q, x, y, len, ang, w) {
    const cx = Math.cos(ang), cy = Math.sin(ang), nx = -cy * w, ny = cx * w;
    q.moveTo(x + nx, y + ny);
    q.quadraticCurveTo(x + cx * len * 0.6 + nx * 0.6, y + cy * len * 0.6 + ny * 0.6, x + cx * len - ny * 0.6, y + cy * len + nx * 0.6);
    q.quadraticCurveTo(x + cx * len * 0.5 - nx * 0.5, y + cy * len * 0.5 - ny * 0.5, x - nx, y - ny);
    q.closePath();
  }

  function grunt(c, o) {
    P.legs(c, LEATHER, FUR, { w: 0.065, extra: (q, x0, x1) => paint(q, LEATHER_L, r => sh.rect(r, x0 - 0.012, 0.293, x1 + 0.012, 0.309), { lw: 0.008, tex: false }) });
    at('body');
    // набедренная повязка с рваным краем
    paint(c, RED, q => sh.poly(q, [-0.075, 0.1, 0.075, 0.1, 0.068, 0.29, 0.055, 0.272, 0.044, 0.284, 0.03, 0.262, 0.016, 0.268, 0, 0.252,
      -0.016, 0.268, -0.03, 0.262, -0.044, 0.284, -0.055, 0.272, -0.068, 0.29]));
    stroke(c, 'rgba(50,8,4,0.55)', 0.012, q => sh.line(q, [-0.072, 0.147, 0.072, 0.147]));
    // голый торс: грудь, пресс, ключицы, татуировка
    paint(c, SKIN, q => sh.torso(q, 0.17, 0.11, -0.07, 0.13));
    stroke(c, 'rgba(25,45,10,0.3)', 0.022, q => { q.moveTo(-0.11, 0.004); q.quadraticCurveTo(-0.05, 0.046, 0, 0.016); q.quadraticCurveTo(0.05, 0.046, 0.11, 0.004); });
    stroke(c, SKIN_D, 0.012, q => { q.moveTo(-0.1, -0.01); q.quadraticCurveTo(-0.05, 0.03, 0, 0.0); q.quadraticCurveTo(0.05, 0.03, 0.1, -0.01); sh.line(q, [0, 0.0, 0, 0.1]); });
    stroke(c, 'rgba(225,255,175,0.32)', 0.011, q => { q.moveTo(-0.095, -0.038); q.quadraticCurveTo(-0.06, -0.052, -0.022, -0.036); q.moveTo(0.022, -0.036); q.quadraticCurveTo(0.06, -0.052, 0.095, -0.038); });
    stroke(c, 'rgba(225,255,175,0.28)', 0.007, q => { sh.line(q, [-0.028, -0.06, -0.105, -0.066]); sh.line(q, [0.028, -0.06, 0.105, -0.066]); });
    stroke(c, K.rgba(SKIN_D, 0.85), 0.008, q => { for (const y of [0.036, 0.064, 0.092]) { sh.line(q, [-0.046, y, -0.012, y + 0.005]); sh.line(q, [0.012, y + 0.005, 0.046, y]); } });
    c.fillStyle = 'rgba(14,32,10,0.62)';
    c.beginPath(); thorn(c, 0.052, 0.006, 0.055, -0.5, 0.008); thorn(c, 0.066, 0.026, 0.05, -0.15, 0.007); thorn(c, 0.05, -0.016, 0.042, -0.95, 0.006); c.fill();
    // перевязь с заклёпками, ожерелье из клыков
    paint(c, LEATHER, q => sh.poly(q, [-0.16, -0.065, -0.115, -0.075, 0.125, 0.115, 0.08, 0.125]), { lw: 0.014 });
    for (const t of [0.12, 0.38, 0.64, 0.9]) K.rivet(c, -0.137 + 0.237 * t, -0.07 + 0.19 * t, 0.0075, '#9a979e');
    stroke(c, '#2a1a10', 0.006, q => { q.moveTo(-0.086, -0.066); q.quadraticCurveTo(0, -0.02, 0.086, -0.066); });
    for (const t of [0.18, 0.34, 0.5, 0.66, 0.82]) {
      const bx = -0.086 * (1 - t) * (1 - t) + 0.086 * t * t, by = -0.066 * ((1 - t) * (1 - t) + t * t) - 0.04 * t * (1 - t);
      const ln = t === 0.5 ? 0.032 : 0.024;
      paint(c, TUSK, q => { q.moveTo(bx - 0.007, by); q.quadraticCurveTo(bx - 0.004, by + ln * 0.7, bx + 0.002, by + ln); q.quadraticCurveTo(bx + 0.006, by + ln * 0.5, bx + 0.007, by); q.closePath(); }, { lw: 0.006, bevel: 0.006 });
    }
    // пояс с черепом-пряжкой
    P.belt(c, LEATHER_L, 0.115, 0.115);
    for (const x of [-0.092, -0.058, 0.058, 0.092]) K.rivet(c, x, 0.115, 0.0075, '#9a979e');
    c.save(); c.translate(0, 0.104); K.skull(c, 0.028, null, BONE); c.restore();
    at('handF', 'weapon');
    if (!o.bare) { c.save(); c.translate(-0.21, 0.08); c.rotate(-0.15); W.axe(c, 0.4, AXE); c.restore(); }
    at('armF');
    P.arm(c, SKIN, -0.16, -0.04, -0.21, 0.075, 0.068);
    stroke(c, 'rgba(225,255,175,0.3)', 0.012, q => { q.moveTo(-0.17, -0.035); q.quadraticCurveTo(-0.19, -0.01, -0.186, 0.012); });
    K.limb(c, LEATHER, 0.076, [-0.19, 0.029, -0.205, 0.064]);
    K.rivet(c, -0.194, 0.038, 0.0075, '#9a979e'); K.rivet(c, -0.201, 0.056, 0.0075, '#9a979e');
    P.hand(c, SKIN, -0.21, 0.08, 0.035);
    at('armB');
    P.arm(c, SKIN, 0.16, -0.04, 0.2, 0.08, 0.068);
    paint(c, LEATHER, q => sh.rrect(q, 0.17, 0.02, 0.235, 0.07, 0.01), { lw: 0.012 });
    K.rivet(c, 0.188, 0.045, 0.0075, '#9a979e'); K.rivet(c, 0.217, 0.045, 0.0075, '#9a979e');
    P.hand(c, SKIN, 0.2, 0.09, 0.035);
    at('body');
    P.pauldron(c, IRON, 0.16, -0.07, 0.072, 3, BONE);
    at('head');
    orcHead(c, 0, -0.15, 0.085, { scar: true, rings: true, warpaint: 'rgba(110,14,10,0.7)' });
    paint(c, HAIR, q => { q.moveTo(-0.03, -0.228); q.quadraticCurveTo(-0.01, -0.34, 0.07, -0.35); q.quadraticCurveTo(0.035, -0.3, 0.035, -0.228); q.closePath(); }, { lw: 0.014 });
    paint(c, BONE, q => sh.rrect(q, -0.027, -0.262, 0.037, -0.245, 0.006), { lw: 0.008 });
  }

  function wolfRider(c, o) {
    const WOLF = '#6d6672', WOLF_L = '#aaa2aa', WOLF_D = '#4a4450';
    // всадник
    at('body');
    paint(c, LEATHER, q => sh.torso(q, 0.1, 0.08, -0.19, 0.08, 0.14));
    paint(c, IRON_D, q => sh.poly(q, [0.08, -0.18, 0.2, -0.18, 0.19, -0.05, 0.09, -0.05]), { lw: 0.014 });
    for (const [x, y] of [[0.092, -0.168], [0.188, -0.168], [0.098, -0.062], [0.182, -0.062]]) K.rivet(c, x, y, 0.0065, '#9a979e');
    stroke(c, 'rgba(160,30,20,0.75)', 0.012, q => sh.line(q, [0.11, -0.15, 0.14, -0.11, 0.17, -0.15]));
    P.pauldron(c, IRON, 0.06, -0.2, 0.05, 2, BONE);
    at('armF');
    P.arm(c, SKIN, 0.21, -0.15, 0.28, 0.01, 0.05);
    K.limb(c, LEATHER, 0.058, [0.252, -0.055, 0.271, -0.012]);
    K.rivet(c, 0.262, -0.034, 0.0065, '#9a979e');
    P.hand(c, SKIN, 0.28, 0.02, 0.03);
    at('head');
    orcHead(c, 0.145, -0.265, 0.068, { warpaint: 'rgba(110,14,10,0.7)' });
    paint(c, HAIR, q => { q.moveTo(0.12, -0.33); q.quadraticCurveTo(0.16, -0.4, 0.23, -0.39); q.quadraticCurveTo(0.19, -0.36, 0.17, -0.33); q.closePath(); }, { lw: 0.012 });
    paint(c, BONE, q => sh.rrect(q, 0.13, -0.352, 0.168, -0.338, 0.005), { lw: 0.007 });
    // волк: хвост, тело, лапы с когтями
    at('mount');
    paint(c, WOLF, q => { q.moveTo(0.29, 0.15); q.bezierCurveTo(0.36, 0.13, 0.4, 0.07, 0.39, 0.0); q.bezierCurveTo(0.43, 0.06, 0.43, 0.16, 0.33, 0.235); q.closePath(); });
    paint(c, WOLF_L, q => { q.moveTo(0.39, 0.0); q.quadraticCurveTo(0.42, 0.03, 0.418, 0.07); q.quadraticCurveTo(0.4, 0.05, 0.385, 0.04); q.closePath(); }, { lw: 0.008 });
    paint(c, WOLF, q => sh.ell(q, 0.13, 0.2, 0.2, 0.12));
    [['m1', -0.13], ['m2', -0.045], ['m3', 0.21]].forEach(([b, x]) => {
      at(b);
      paint(c, WOLF, q => sh.rrect(q, x, 0.22, x + 0.055, 0.34, 0.02));
      paint(c, '#3e3a42', q => sh.ell(q, x + 0.028, 0.338, 0.038, 0.016), { lw: 0.01 });
      paint(c, BONE, q => { for (let k = 0; k < 3; k++) sh.poly(q, [x - 0.008 + k * 0.016, 0.348, x + 0.004 + k * 0.016, 0.348, x - 0.008 + k * 0.016, 0.36]); }, { lw: 0.004, tex: false });
    });
    // попона с узором, ремень седла, клыки-обереги
    at('mount');
    const cloth = q => { q.moveTo(0.0, 0.1); q.quadraticCurveTo(0.17, 0.05, 0.32, 0.12); q.lineTo(0.3, 0.27); q.lineTo(0.26, 0.23); q.lineTo(0.22, 0.28); q.lineTo(0.17, 0.23); q.lineTo(0.12, 0.28); q.lineTo(0.08, 0.23); q.lineTo(0.04, 0.27); q.closePath(); };
    paint(c, RED, cloth);
    c.save(); c.beginPath(); cloth(c); c.clip();
    stroke(c, 'rgba(25,8,5,0.6)', 0.01, q => { q.moveTo(0.0, 0.19); for (let x = 0.03, i = 0; x < 0.34; x += 0.03, i++) q.lineTo(x, i % 2 ? 0.19 : 0.165); });
    c.restore();
    paint(c, LEATHER, q => { q.moveTo(0.05, 0.085); q.quadraticCurveTo(0.17, 0.045, 0.29, 0.1); q.lineTo(0.285, 0.125); q.quadraticCurveTo(0.17, 0.075, 0.055, 0.11); q.closePath(); }, { lw: 0.01 });
    for (const x of [0.1, 0.2]) K.rivet(c, x, x === 0.1 ? 0.084 : 0.086, 0.0065, '#9a979e');
    paint(c, TUSK, q => { for (const [x, y] of [[0.12, 0.28], [0.22, 0.28]]) { q.moveTo(x - 0.007, y - 0.008); q.quadraticCurveTo(x - 0.004, y + 0.02, x + 0.002, y + 0.03); q.quadraticCurveTo(x + 0.006, y + 0.012, x + 0.007, y - 0.008); q.closePath(); } }, { lw: 0.006, bevel: 0.005 });
    at('mhead');
    const neck = q => {
      q.moveTo(0.13, 0.3);
      q.bezierCurveTo(0.17, 0.08, 0.12, -0.13, -0.02, -0.2);
      q.lineTo(0.0, -0.33); q.lineTo(-0.07, -0.215);
      q.quadraticCurveTo(-0.11, -0.22, -0.16, -0.17);
      q.lineTo(-0.33, -0.1); q.quadraticCurveTo(-0.36, -0.085, -0.335, -0.06);
      q.lineTo(-0.17, -0.05); q.lineTo(-0.3, 0.0); q.quadraticCurveTo(-0.3, 0.035, -0.26, 0.035);
      q.lineTo(-0.12, 0.04);
      q.bezierCurveTo(-0.15, 0.12, -0.19, 0.22, -0.17, 0.3);
      q.closePath();
    };
    paint(c, WOLF, neck);
    // тёмный гребень шерсти вдоль холки
    paint(c, WOLF_D, q => {
      q.moveTo(-0.03, -0.205);
      q.bezierCurveTo(0.06, -0.16, 0.14, -0.06, 0.158, 0.1);
      for (const [x, y] of [[0.135, 0.08], [0.14, 0.05], [0.118, 0.03], [0.125, 0.0], [0.1, -0.03], [0.105, -0.06], [0.075, -0.085], [0.078, -0.115], [0.045, -0.13], [0.042, -0.158], [0.01, -0.168], [0.005, -0.19]]) q.lineTo(x, y);
      q.closePath();
    }, { lw: 0.01 });
    paint(c, '#5a1414', q => sh.poly(q, [-0.325, -0.058, -0.17, -0.05, -0.29, -0.004]), { lw: 0.01 });
    paint(c, '#ffffff', q => { [-0.3, -0.26, -0.22].forEach(x => sh.poly(q, [x, -0.058, x + 0.018, -0.056, x + 0.009, -0.03])); [-0.27, -0.23].forEach(x => sh.poly(q, [x, -0.012, x + 0.018, -0.02, x + 0.012, -0.042])); }, { lw: 0.006, mat: 'plain', tex: false });
    paint(c, WOLF_L, q => { sh.poly(q, [-0.12, 0.04, -0.17, 0.13, -0.11, 0.11, -0.15, 0.21, -0.08, 0.18, -0.11, 0.28, -0.03, 0.22, -0.02, 0.1]); }, { lw: 0.012 });
    paint(c, WOLF_L, q => sh.poly(q, [-0.005, -0.21, 0.0, -0.3, -0.05, -0.22]), { line: false });
    // ошейник с шипами
    const cy = x => 0.035 + 0.03 * (1 - Math.pow(x / 0.15, 2)) - x * 0.2;
    paint(c, IRON, q => { for (const x of [-0.085, -0.03, 0.03, 0.085]) { const y = cy(x) - 0.012; sh.poly(q, [x - 0.011, y, x - 0.002, y - 0.032, x + 0.011, y]); } }, { lw: 0.007 });
    c.save(); c.beginPath(); neck(c); c.clip();
    paint(c, LEATHER, q => { q.moveTo(-0.2, cy(-0.2) - 0.014); for (let x = -0.15; x <= 0.2; x += 0.05) q.lineTo(x, cy(x) - 0.014); for (let x = 0.2; x >= -0.2; x -= 0.05) q.lineTo(x, cy(x) + 0.014); q.closePath(); }, { lw: 0.01 });
    c.restore();
    for (const x of [-0.058, 0.0, 0.058]) K.rivet(c, x, cy(x), 0.006, '#9a979e');
    // нос, оскал, глаз с вертикальным зрачком
    c.fillStyle = '#111'; c.beginPath(); sh.circle(c, -0.345, -0.085, 0.019); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.6)'; c.beginPath(); sh.ell(c, -0.35, -0.094, 0.007, 0.004); c.fill();
    const wk = K.vis(c, 50, 90);
    if (wk) stroke(c, `rgba(30,26,34,${0.7 * wk})`, 0.006, q => { for (const x of [-0.27, -0.245, -0.22]) { q.moveTo(x, -0.132 + (x + 0.27) * 0.25); q.quadraticCurveTo(x + 0.006, -0.122 + (x + 0.27) * 0.25, x + 0.003, -0.112 + (x + 0.27) * 0.25); } });
    stroke(c, OUT, 0.016, q => sh.line(q, [-0.18, -0.175, -0.11, -0.15]));
    glow(c, -0.125, -0.138, 0.04, '#ffb020', 0.5);
    paint(c, '#ffcc22', q => sh.ell(q, -0.125, -0.138, 0.018, 0.012, -0.25), { lw: 0.006, mat: 'plain', tex: false, bevel: false });
    c.fillStyle = OUT; c.beginPath(); sh.ell(c, -0.127, -0.138, 0.0042, 0.0105); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); sh.circle(c, -0.133, -0.143, 0.0035); c.fill();
    // топор — перед волком: в замахе и ударе он не прячется за его головой
    at('handF', 'weapon');
    if (!o.bare) { c.save(); c.translate(0.28, 0.02); c.rotate(0.3); W.axe(c, 0.36, AXE); c.restore(); }
    at('handF');
    P.hand(c, SKIN, 0.28, 0.02, 0.03);
    at('body');
    P.hand(c, SKIN, 0.05, -0.04, 0.026);
    stroke(c, OUT, 0.012, q => sh.line(q, [0.05, -0.04, -0.12, -0.08]));
    stroke(c, LEATHER_L, 0.006, q => sh.line(q, [0.05, -0.04, -0.12, -0.08]));
  }

  /** Перо: основание (x, y), направление ang, длина len. */
  function feather(c, col, x, y, len, ang) {
    const cx = Math.cos(ang), cy = Math.sin(ang), nx = -cy, ny = cx, w = len * 0.2;
    paint(c, col, q => {
      q.moveTo(x, y);
      q.quadraticCurveTo(x + cx * len * 0.45 + nx * w, y + cy * len * 0.45 + ny * w, x + cx * len, y + cy * len);
      q.quadraticCurveTo(x + cx * len * 0.45 - nx * w, y + cy * len * 0.45 - ny * w, x, y);
      q.closePath();
    }, { lw: 0.008, mat: 'hair' });
    stroke(c, 'rgba(40,25,15,0.55)', 0.004, q => {
      sh.line(q, [x, y, x + cx * len * 0.92, y + cy * len * 0.92]);
      const mx = x + cx * len * 0.55, my = y + cy * len * 0.55;
      sh.line(q, [mx + nx * w * 0.75, my + ny * w * 0.75, mx + nx * w * 0.2 + cx * 0.01, my + ny * w * 0.2 + cy * 0.01]);
    });
  }

  function shaman(c, o) {
    const HIDE = '#7a5536', PELT = '#8a8590', BEARD_W = '#e8e4dc';
    // посох с черепом барана, перьями и бусами
    at('handF', 'weapon');
    c.save(); c.translate(-0.21, 0.33); W.staff(c, 0.6, { wood: '#6b4a2a', bend: -0.02 }); c.restore();
    stroke(c, 'rgba(40,25,15,0.85)', 0.004, q => { q.moveTo(-0.2, -0.255); q.quadraticCurveTo(-0.165, -0.22, -0.158, -0.15); });
    [[-0.192, -0.244, RED], [-0.176, -0.226, BONE], [-0.166, -0.204, '#3a8ad8'], [-0.161, -0.18, BONE]].forEach(([x, y, col]) => paint(c, col, q => sh.circle(q, x, y, 0.008), { lw: 0.005, tex: false, bevel: 0.004 }));
    feather(c, '#f0ead8', -0.158, -0.15, 0.07, PI / 2 - 0.1);
    stroke(c, OUT, 0.012, q => { for (const yy of [-0.24, -0.225]) sh.line(q, [-0.222, yy, -0.198, yy + 0.004]); });
    stroke(c, '#c9a86a', 0.006, q => { for (const yy of [-0.24, -0.225]) sh.line(q, [-0.222, yy, -0.198, yy + 0.004]); });
    K.horn(c, -0.235, -0.3, -1, 0.6, BONE); K.horn(c, -0.185, -0.3, 1, 0.6, BONE);
    c.save(); c.translate(-0.21, -0.3); K.skull(c, 0.045); c.restore();
    feather(c, RED, -0.25, -0.26, 0.11, PI / 2 + 0.25);
    // одеяние из шкур с меховым подолом
    at('body');
    const robe = q => sh.robe(q, 0.13, 0.24, -0.07, 0.35);
    paint(c, HIDE, robe);
    c.save(); c.beginPath(); robe(c); c.clip();
    paint(c, FUR_L, q => { q.moveTo(-0.3, 0.42); q.lineTo(-0.3, 0.31); for (let x = -0.28, i = 0; x <= 0.3; x += 0.028, i++) q.lineTo(x, i % 2 ? 0.282 : 0.305); q.lineTo(0.3, 0.42); q.closePath(); }, { lw: 0.01 });
    c.restore();
    c.beginPath(); robe(c); c.strokeStyle = OUT; c.lineWidth = K.olw(c, K.LW); c.stroke();
    const panel = q => sh.poly(q, [-0.05, -0.06, 0.05, -0.06, 0.06, 0.33, -0.06, 0.33]);
    paint(c, LEATHER, panel, { lw: 0.014 });
    paint(c, '#c94a2a', q => { for (let y = 0.02; y < 0.3; y += 0.07) sh.poly(q, [-0.035, y, 0.035, y, 0, y + 0.04]); }, { lw: 0.008 });
    const sk = K.vis(c, 80, 150);
    if (sk) { c.save(); c.globalAlpha = sk; c.setLineDash([0.01, 0.008]); stroke(c, 'rgba(230,200,150,0.7)', 0.004, q => { sh.line(q, [-0.039, -0.05, -0.048, 0.32]); sh.line(q, [0.039, -0.05, 0.048, 0.32]); }); c.setLineDash([]); c.restore(); }
    // пояс-верёвка, кошель с оберегом
    K.limb(c, '#a08050', 0.012, [-0.15, 0.1, 0, 0.115, 0.15, 0.1]);
    paint(c, LEATHER_L, q => { q.moveTo(0.075, 0.112); q.lineTo(0.125, 0.106); q.quadraticCurveTo(0.14, 0.17, 0.1, 0.18); q.quadraticCurveTo(0.065, 0.175, 0.075, 0.112); q.closePath(); }, { lw: 0.01 });
    stroke(c, '#a08050', 0.005, q => sh.line(q, [0.074, 0.122, 0.127, 0.116]));
    paint(c, BONE, q => { q.moveTo(0.1, 0.18); q.lineTo(0.108, 0.2); q.lineTo(0.1, 0.218); q.lineTo(0.092, 0.2); q.closePath(); }, { lw: 0.005, tex: false });
    at('armF');
    P.arm(c, HIDE, -0.12, -0.04, -0.205, 0.05, 0.058);
    P.cuff(c, FUR_L, -0.181, 0.022, -0.2, 0.045, 0.062, 0.07);
    P.hand(c, SKIN, -0.21, 0.055, 0.032);
    at('armB');
    P.arm(c, HIDE, 0.12, -0.04, 0.16, 0.08, 0.058);
    P.cuff(c, FUR_L, 0.148, 0.045, 0.157, 0.072, 0.062, 0.07);
    P.hand(c, SKIN, 0.165, 0.09, 0.032);
    glow(c, 0.17, 0.05, 0.06, '#8fd8ff', 0.8);
    stroke(c, '#e8f8ff', 0.006, q => sh.line(q, [0.158, 0.012, 0.176, 0.034, 0.164, 0.044, 0.182, 0.068]));
    // меховая накидка с клыками
    at('body');
    paint(c, PELT, q => { q.moveTo(-0.17, -0.02); q.quadraticCurveTo(-0.17, -0.1, 0, -0.1); q.quadraticCurveTo(0.17, -0.1, 0.17, -0.02); q.lineTo(0.12, 0.0); q.lineTo(0.08, -0.03); q.lineTo(0.03, 0.0); q.lineTo(-0.02, -0.03); q.lineTo(-0.07, 0.0); q.lineTo(-0.12, -0.03); q.closePath(); });
    paint(c, BONE, q => { for (let i = -3; i <= 3; i++) sh.poly(q, [i * 0.03 - 0.008, -0.045 + Math.abs(i) * 0.008, i * 0.03 + 0.008, -0.045 + Math.abs(i) * 0.008, i * 0.03, -0.012 + Math.abs(i) * 0.008]); }, { lw: 0.006 });
    stroke(c, '#3a2a1a', 0.005, q => { q.moveTo(-0.1, -0.05); q.quadraticCurveTo(0, -0.025, 0.1, -0.05); });
    at('head');
    orcHead(c, 0, -0.15, 0.078, { tusks: 0.8, warpaint: 'rgba(240,238,228,0.75)' });
    paint(c, BEARD_W, q => { q.moveTo(-0.05, -0.1); q.quadraticCurveTo(-0.04, -0.01, -0.012, 0.03); q.lineTo(0.012, 0.03); q.quadraticCurveTo(0.04, -0.01, 0.05, -0.1); q.quadraticCurveTo(0, -0.085, -0.05, -0.1); q.closePath(); }, { lw: 0.012 });
    paint(c, BONE, q => sh.rrect(q, -0.014, -0.02, 0.014, -0.005, 0.004), { lw: 0.006, tex: false });
    // капюшон из волчьей шкуры: уши, глаза, морда
    paint(c, PELT, q => {
      q.moveTo(-0.095, -0.16); q.quadraticCurveTo(-0.1, -0.26, -0.06, -0.27); q.lineTo(-0.07, -0.34); q.lineTo(-0.02, -0.285);
      q.lineTo(0.02, -0.285); q.lineTo(0.07, -0.34); q.lineTo(0.06, -0.27); q.quadraticCurveTo(0.1, -0.26, 0.095, -0.16);
      q.quadraticCurveTo(0.06, -0.21, 0, -0.215); q.quadraticCurveTo(-0.06, -0.21, -0.095, -0.16); q.closePath();
    });
    c.fillStyle = 'rgba(40,36,44,0.75)'; c.beginPath(); sh.poly(c, [-0.06, -0.285, -0.064, -0.323, -0.035, -0.29]); sh.poly(c, [0.06, -0.285, 0.064, -0.323, 0.035, -0.29]); c.fill();
    c.fillStyle = OUT; c.beginPath(); sh.ell(c, -0.035, -0.245, 0.013, 0.006, 0.3); sh.ell(c, 0.035, -0.245, 0.013, 0.006, -0.3); c.fill();
    c.fillStyle = 'rgba(255,200,60,0.7)'; c.beginPath(); sh.circle(c, -0.035, -0.245, 0.003); sh.circle(c, 0.035, -0.245, 0.003); c.fill();
    paint(c, '#55505a', q => sh.poly(q, [-0.05, -0.21, 0.05, -0.21, 0.0, -0.175]), { lw: 0.01 });
    c.fillStyle = '#16141a'; c.beginPath(); sh.ell(c, 0, -0.185, 0.012, 0.007); c.fill();
  }

  function orcTower(c, o) {
    const body = q => { q.moveTo(-0.2, 0.335); q.lineTo(-0.15, -0.12); q.lineTo(0.15, -0.12); q.lineTo(0.2, 0.335); q.quadraticCurveTo(0, 0.37, -0.2, 0.335); q.closePath(); };
    at('body');
    paint(c, WOOD, body);
    c.save(); c.beginPath(); body(c); c.clip();
    stroke(c, 'rgba(30,18,8,0.45)', 0.008, q => { for (let x = -0.18; x < 0.2; x += 0.05) sh.line(q, [x * 1.05, 0.36, x * 0.8, -0.13]); });
    const nk = K.vis(c, 60, 110);
    if (nk) { c.fillStyle = `rgba(30,20,12,${0.7 * nk})`; c.beginPath(); for (let x = -0.155; x < 0.17; x += 0.05) for (const y of [-0.08, 0.12, 0.29]) sh.circle(c, x * (1 + (y + 0.12) * 0.25) + 0.012, y, 0.0045); c.fill(); }
    c.restore();
    // железные обручи с заклёпками
    paint(c, IRON, q => { sh.rect(q, -0.175, -0.01, 0.175, 0.02); sh.rect(q, -0.19, 0.2, 0.19, 0.23); }, { lw: 0.012 });
    for (let x = -0.15; x <= 0.151; x += 0.05) { K.rivet(c, x, 0.005, 0.006, '#9a979e'); K.rivet(c, x * 1.08, 0.215, 0.006, '#9a979e'); }
    // дверь из досок с петлями
    const door = q => { q.moveTo(-0.06, 0.345); q.lineTo(-0.06, 0.26); q.lineTo(0, 0.22); q.lineTo(0.06, 0.26); q.lineTo(0.06, 0.345); q.closePath(); };
    paint(c, '#4a3420', door);
    stroke(c, 'rgba(20,12,6,0.6)', 0.006, q => { sh.line(q, [-0.02, 0.235, -0.02, 0.345]); sh.line(q, [0.02, 0.235, 0.02, 0.345]); });
    paint(c, IRON_D, q => { sh.rect(q, -0.058, 0.268, 0.03, 0.28); sh.rect(q, -0.058, 0.315, 0.03, 0.327); }, { lw: 0.006, tex: false });
    // щиты по бокам
    for (const [x, sg] of [[-0.125, -1], [0.125, 1]]) {
      const sh0 = q => sh.circle(q, x, 0.09, 0.042);
      paint(c, '#8a6236', sh0, { lw: 0.012 });
      c.save(); c.beginPath(); sh0(c); c.clip();
      paint(c, RED, q => sh.poly(q, [x - 0.06, 0.09 - sg * 0.025, x + 0.06, 0.09 + sg * 0.035, x + 0.06, 0.09 + sg * 0.055, x - 0.06, 0.09 - sg * 0.005]), { line: false, tex: false });
      c.restore();
      K.hem(c, sh0, IRON, 0.007, { lw: 0.012 });
      K.rivet(c, x, 0.09, 0.012, '#9a979e');
    }
    // стяг с меткой когтей на перекладине
    paint(c, RED, q => sh.poly(q, [-0.07, -0.1, 0.07, -0.1, 0.075, 0.16, 0.04, 0.12, 0.0, 0.17, -0.04, 0.12, -0.075, 0.16]));
    paint(c, '#1a1210', q => { sh.poly(q, [-0.04, -0.04, -0.015, 0.08, -0.025, -0.04]); sh.poly(q, [0.0, -0.05, 0.012, 0.09, 0.012, -0.05]); sh.poly(q, [0.035, -0.04, 0.04, 0.08, 0.05, -0.04]); }, { line: false });
    paint(c, '#5a3c22', q => sh.rrect(q, -0.085, -0.112, 0.085, -0.096, 0.006), { lw: 0.009 });
    stroke(c, '#c9a86a', 0.006, q => { sh.line(q, [-0.06, -0.112, -0.052, -0.094]); sh.line(q, [0.052, -0.112, 0.06, -0.094]); });
    // настил и колья
    paint(c, BONE, q => {
      [-0.2, -0.12, -0.04, 0.04, 0.12, 0.2].forEach((x, i) => {
        const lean = x * 0.55;
        sh.poly(q, [x - 0.02, -0.19, x + lean, -0.33 - (i % 2) * 0.03, x + 0.02, -0.19]);
      });
    }, { lw: 0.013 });
    const deck = q => sh.rect(q, -0.23, -0.21, 0.23, -0.115);
    paint(c, '#5e4126', deck);
    stroke(c, 'rgba(30,18,8,0.5)', 0.008, q => { for (let x = -0.2; x < 0.23; x += 0.06) sh.line(q, [x, -0.205, x, -0.12]); });
    stroke(c, OUT, 0.016, q => { for (const x of [-0.17, 0.17]) sh.line(q, [x - 0.02, -0.19, x + 0.02, -0.18]); });
    stroke(c, '#c9a86a', 0.008, q => { for (const x of [-0.17, 0.17]) { sh.line(q, [x - 0.02, -0.19, x + 0.02, -0.18]); sh.line(q, [x - 0.02, -0.175, x + 0.02, -0.165]); } });
    // шатёр из шкур с заплатой и швами, череп-навершие
    at('roof');
    const tent = q => { q.moveTo(-0.17, -0.205); q.lineTo(-0.03, -0.39); q.lineTo(0.03, -0.39); q.lineTo(0.17, -0.205); q.closePath(); };
    paint(c, '#8a3a24', tent);
    stroke(c, 'rgba(30,10,5,0.5)', 0.008, q => { sh.line(q, [-0.08, -0.21, -0.01, -0.38]); sh.line(q, [0.08, -0.21, 0.01, -0.38]); });
    paint(c, '#a8664a', q => sh.poly(q, [0.04, -0.3, 0.085, -0.29, 0.1, -0.245, 0.05, -0.25]), { lw: 0.008 });
    const tk = K.vis(c, 60, 120);
    if (tk) {
      c.save(); c.globalAlpha = tk; c.setLineDash([0.008, 0.007]);
      stroke(c, '#e8d2a8', 0.004, q => { sh.line(q, [-0.07, -0.21, -0.005, -0.375]); sh.line(q, [0.07, -0.21, 0.005, -0.375]); sh.poly(q, [0.046, -0.293, 0.08, -0.285, 0.092, -0.25, 0.054, -0.255]); });
      c.setLineDash([]); c.restore();
    }
    K.horn(c, -0.03, -0.4, -1, 0.55); K.horn(c, 0.03, -0.4, 1, 0.55);
    c.save(); c.translate(0, -0.415); K.skull(c, 0.04); c.restore();
  }

  function warlock(c, o) {
    const ROBE = '#3a2030', TRIM = '#9a2a20';
    // посох с огненным черепом, обмотанный цепью
    at('handF', 'weapon');
    c.save(); c.translate(-0.205, 0.33); W.staff(c, 0.6, { wood: '#3b2a24', bend: 0.02 }); c.restore();
    stroke(c, OUT, 0.012, q => { for (let yy = -0.24; yy < -0.15; yy += 0.02) sh.line(q, [-0.218, yy, -0.192, yy + 0.012]); });
    stroke(c, '#8a8790', 0.006, q => { for (let yy = -0.24; yy < -0.15; yy += 0.02) sh.line(q, [-0.218, yy, -0.192, yy + 0.012]); });
    paint(c, IRON_D, q => { sh.poly(q, [-0.225, -0.262, -0.255, -0.275, -0.225, -0.25]); sh.poly(q, [-0.185, -0.262, -0.155, -0.275, -0.185, -0.25]); }, { lw: 0.007 });
    glow(c, -0.205, -0.31, 0.12, FEL, 0.9);
    paint(c, FEL, q => { q.moveTo(-0.25, -0.3); q.quadraticCurveTo(-0.26, -0.37, -0.215, -0.42); q.quadraticCurveTo(-0.22, -0.37, -0.195, -0.36); q.quadraticCurveTo(-0.185, -0.4, -0.16, -0.41); q.quadraticCurveTo(-0.15, -0.34, -0.16, -0.3); q.closePath(); }, { lw: 0.01, line: '#1d5a12' });
    c.save(); c.translate(-0.205, -0.3); K.skull(c, 0.042, FEL); c.restore();
    // волосы
    at('head');
    paint(c, HAIR, q => { q.moveTo(-0.08, -0.2); q.quadraticCurveTo(-0.17, 0.0, -0.12, 0.12); q.lineTo(0.12, 0.12); q.quadraticCurveTo(0.17, 0.0, 0.08, -0.2); q.closePath(); });
    at('body');
    const robe = q => sh.robe(q, 0.12, 0.25, -0.07, 0.35);
    paint(c, ROBE, robe);
    K.hem(c, robe, TRIM, 0.016, { clip: q => sh.rect(q, -0.4, 0.29, 0.4, 0.5) });
    paint(c, TRIM, q => sh.poly(q, [-0.03, -0.06, 0.03, -0.06, 0.085, 0.345, -0.085, 0.345]), { lw: 0.016 });
    paint(c, '#1d1218', q => sh.poly(q, [-0.012, -0.03, 0.012, -0.03, 0.03, 0.34, -0.03, 0.34]), { line: false });
    // светящиеся руны на кайме
    const rk = K.vis(c, 55, 100);
    if (rk) {
      const runes = q => { for (const [x, y] of [[-0.05, 0.15], [0.05, 0.15], [-0.062, 0.22], [0.062, 0.22], [-0.072, 0.29], [0.072, 0.29], [-0.04, 0.1], [0.04, 0.1]]) { sh.line(q, [x - 0.007, y + 0.009, x, y - 0.011, x + 0.007, y + 0.009]); sh.line(q, [x - 0.004, y + 0.001, x + 0.004, y + 0.001]); } };
      c.save(); c.globalAlpha = rk;
      stroke(c, 'rgba(125,255,74,0.35)', 0.012, runes);
      stroke(c, '#c8ff9a', 0.004, runes);
      c.restore();
    }
    P.belt(c, LEATHER, 0.07, 0.1, BONE);
    c.save(); c.translate(0.0, 0.07); K.skull(c, 0.028); c.restore();
    // гримуар на цепи у бедра
    stroke(c, '#8a8790', 0.005, q => { q.moveTo(-0.07, 0.085); q.quadraticCurveTo(-0.085, 0.1, -0.09, 0.115); });
    paint(c, '#2a1a24', q => sh.rrect(q, -0.125, 0.112, -0.06, 0.18, 0.008), { lw: 0.01 });
    paint(c, BONE, q => { for (const [x, y] of [[-0.121, 0.116], [-0.064, 0.116], [-0.121, 0.176], [-0.064, 0.176]]) sh.circle(q, x, y, 0.006); }, { lw: 0.004, tex: false });
    glow(c, -0.0925, 0.146, 0.025, FEL, 0.8);
    c.fillStyle = '#d8ffc0'; c.beginPath(); sh.ell(c, -0.0925, 0.146, 0.012, 0.006); c.fill();
    c.fillStyle = OUT; c.beginPath(); sh.ell(c, -0.0925, 0.146, 0.003, 0.006); c.fill();
    at('armF');
    P.arm(c, ROBE, -0.11, -0.04, -0.2, 0.05, 0.05);
    P.cuff(c, ROBE, -0.155, 0.005, -0.196, 0.046, 0.05, 0.08, TRIM);
    P.hand(c, SKIN, -0.205, 0.055, 0.03);
    at('armB');
    P.arm(c, ROBE, 0.11, -0.04, 0.19, -0.08, 0.05);
    P.cuff(c, ROBE, 0.15, -0.06, 0.186, -0.078, 0.05, 0.08, TRIM);
    P.hand(c, SKIN, 0.195, -0.09, 0.03);
    glow(c, 0.2, -0.14, 0.075, FEL, 0.9);
    paint(c, '#d8ffc0', q => { q.moveTo(0.18, -0.11); q.quadraticCurveTo(0.17, -0.16, 0.2, -0.19); q.quadraticCurveTo(0.2, -0.15, 0.22, -0.14); q.quadraticCurveTo(0.225, -0.12, 0.21, -0.11); q.closePath(); }, { line: false });
    at('body');
    P.pauldron(c, IRON_D, -0.12, -0.075, 0.055, 2, BONE);
    P.pauldron(c, IRON_D, 0.12, -0.075, 0.055, 2, BONE);
    at('head');
    // косы с костяными бусинами
    for (const sg of [-1, 1]) {
      K.limb(c, HAIR, 0.022, [sg * 0.07, -0.15, sg * 0.085, -0.08, sg * 0.08, 0.0]);
      paint(c, BONE, q => { sh.rrect(q, sg * 0.085 - 0.014, -0.075, sg * 0.085 + 0.014, -0.058, 0.005); sh.rrect(q, sg * 0.08 - 0.013, -0.02, sg * 0.08 + 0.013, -0.004, 0.005); }, { lw: 0.006, tex: false });
    }
    orcHead(c, 0, -0.155, 0.075, { tusks: 0.55, glow: FEL, rings: true });
    // рогатый венец
    K.horn(c, -0.055, -0.22, -1, 1.05); K.horn(c, 0.055, -0.22, 1, 1.05);
    paint(c, IRON_D, q => { q.moveTo(-0.075, -0.2); q.quadraticCurveTo(0, -0.255, 0.075, -0.2); q.lineTo(0.07, -0.18); q.quadraticCurveTo(0, -0.23, -0.07, -0.18); q.closePath(); }, { lw: 0.012 });
    for (const x of [-0.045, 0.045]) K.rivet(c, x, -0.208, 0.0055, '#9a979e');
    glow(c, 0, -0.24, 0.035, FEL, 0.7);
    paint(c, FEL, q => sh.poly(q, [0, -0.27, 0.018, -0.235, 0, -0.21, -0.018, -0.235]), { lw: 0.01, mat: 'metal', tex: false });
  }

  function chieftain(c, o) {
    const CLOAK = '#77727c';
    at('body');
    paint(c, CLOAK, q => sh.robe(q, 0.18, 0.3, -0.085, 0.35));
    P.legs(c, LEATHER, FUR, { w: 0.068, extra: (q, x0, x1) => { paint(q, LEATHER_L, r => sh.rect(r, x0 - 0.012, 0.293, x1 + 0.012, 0.309), { lw: 0.008, tex: false }); paint(q, IRON, r => sh.ell(r, (x0 + x1) / 2, 0.235, 0.036, 0.026), { lw: 0.011 }); K.rivet(q, (x0 + x1) / 2, 0.235, 0.007, '#9a979e'); } });
    at('body');
    // набедренная повязка с узором
    const loin = q => sh.poly(q, [-0.08, 0.1, 0.08, 0.1, 0.07, 0.31, 0.05, 0.29, 0.03, 0.305, 0, 0.27, -0.03, 0.305, -0.05, 0.29, -0.07, 0.31]);
    paint(c, RED, loin);
    stroke(c, 'rgba(40,8,4,0.6)', 0.01, q => { sh.line(q, [-0.075, 0.15, 0.075, 0.15]); q.moveTo(-0.05, 0.2); q.lineTo(0, 0.24); q.lineTo(0.05, 0.2); });
    // кираса: пластины, заклёпки, боевая раскраска
    paint(c, IRON_D, q => sh.torso(q, 0.17, 0.13, -0.085, 0.14));
    stroke(c, 'rgba(10,10,14,0.55)', 0.009, q => { q.moveTo(-0.15, 0.065); q.quadraticCurveTo(0, 0.09, 0.15, 0.065); });
    stroke(c, 'rgba(200,200,210,0.35)', 0.004, q => { q.moveTo(-0.15, 0.073); q.quadraticCurveTo(0, 0.098, 0.15, 0.073); });
    stroke(c, RED, 0.014, q => { sh.line(q, [-0.12, -0.04, 0, 0.03, 0.12, -0.04]); sh.line(q, [-0.1, 0.03, 0, 0.09, 0.1, 0.03]); });
    for (const [x, y] of [[-0.14, -0.06], [0.14, -0.06], [-0.143, 0.01], [0.143, 0.01], [-0.135, 0.1], [0.135, 0.1]]) K.rivet(c, x, y, 0.007, '#9a979e');
    P.belt(c, LEATHER_L, 0.13, 0.13);
    for (const x of [-0.1, -0.065, 0.065, 0.1]) K.rivet(c, x, 0.13, 0.0075, '#9a979e');
    c.save(); c.translate(0, 0.125); K.skull(c, 0.034); c.restore();
    at('handF', 'weapon');
    if (!o.bare) { c.save(); c.translate(-0.23, 0.1); c.rotate(-0.1); W.axe(c, 0.45, AXE2); c.restore(); }
    at('armF');
    P.arm(c, SKIN, -0.17, -0.05, -0.23, 0.095, 0.07);
    stroke(c, 'rgba(225,255,175,0.3)', 0.012, q => { q.moveTo(-0.18, -0.045); q.quadraticCurveTo(-0.2, -0.02, -0.198, 0.0); });
    paint(c, IRON, q => sh.rrect(q, -0.265, 0.02, -0.19, 0.07, 0.012), { lw: 0.012 });
    paint(c, BONE, q => sh.poly(q, [-0.265, 0.03, -0.29, 0.045, -0.265, 0.058]), { lw: 0.007 });
    for (const x of [-0.245, -0.21]) K.rivet(c, x, 0.045, 0.007, '#9a979e');
    P.hand(c, SKIN, -0.23, 0.1, 0.036);
    at('armB');
    P.arm(c, SKIN, 0.17, -0.05, 0.2, 0.1, 0.07);
    paint(c, IRON, q => sh.rrect(q, 0.16, 0.03, 0.235, 0.08, 0.012), { lw: 0.012 });
    paint(c, BONE, q => sh.poly(q, [0.235, 0.04, 0.26, 0.055, 0.235, 0.068]), { lw: 0.007 });
    for (const x of [0.18, 0.215]) K.rivet(c, x, 0.055, 0.007, '#9a979e');
    P.hand(c, SKIN, 0.2, 0.105, 0.036);
    at('body');
    // меховая мантия на плечах
    paint(c, FUR, q => {
      q.moveTo(-0.21, -0.085); q.quadraticCurveTo(0, -0.15, 0.21, -0.085);
      for (let i = 0, x = 0.21; x >= -0.211; x -= 0.03, i++) q.lineTo(x, -0.06 + 0.035 * (1 - (x / 0.21) * (x / 0.21)) + (i % 2 ? 0.018 : 0));
      q.closePath();
    }, { lw: 0.012 });
    P.pauldron(c, IRON, -0.18, -0.085, 0.085, 3, BONE);
    P.pauldron(c, IRON, 0.18, -0.085, 0.085, 3, BONE);
    at('head');
    orcHead(c, 0, -0.16, 0.09, { rings: true, warpaint: 'rgba(25,20,20,0.6)' });
    paint(c, HAIR, q => { q.moveTo(-0.04, -0.07); q.quadraticCurveTo(-0.03, 0.0, 0, 0.02); q.quadraticCurveTo(0.03, 0.0, 0.04, -0.07); q.closePath(); }, { lw: 0.012 });
    paint(c, IRON, q => sh.rrect(q, -0.02, -0.03, 0.02, -0.012, 0.005), { lw: 0.007, tex: false });
    // рогатый шлем-корона: обод с заклёпками, наносник, камень
    K.horn(c, -0.08, -0.22, -1, 1.15); K.horn(c, 0.08, -0.22, 1, 1.15);
    paint(c, IRON, q => { q.moveTo(-0.098, -0.18); q.quadraticCurveTo(-0.1, -0.27, 0, -0.275); q.quadraticCurveTo(0.1, -0.27, 0.098, -0.18); q.quadraticCurveTo(0, -0.2, -0.098, -0.18); q.closePath(); });
    stroke(c, 'rgba(10,10,14,0.5)', 0.008, q => { q.moveTo(-0.096, -0.2); q.quadraticCurveTo(0, -0.222, 0.096, -0.2); });
    for (const x of [-0.075, -0.04, 0.04, 0.075]) K.rivet(c, x, -0.2 - (0.096 - Math.abs(x)) * 0.2, 0.006, '#9a979e');
    paint(c, BONE, q => { [-0.06, -0.02, 0.02, 0.06].forEach((x, i) => sh.poly(q, [x - 0.016, -0.265 + Math.abs(x) * 0.3, x, -0.33 + Math.abs(x) * 0.5 - (i === 1 || i === 2 ? 0.02 : 0), x + 0.016, -0.265 + Math.abs(x) * 0.3])); }, { lw: 0.011 });
    paint(c, IRON, q => { q.moveTo(-0.011, -0.205); q.lineTo(0.011, -0.205); q.lineTo(0.008, -0.158); q.lineTo(0, -0.15); q.lineTo(-0.008, -0.158); q.closePath(); }, { lw: 0.009 });
    paint(c, RED, q => sh.circle(q, 0, -0.215, 0.016), { lw: 0.01, mat: 'metal', tex: false, bevel: 0.006 });
  }

  function drawBoulder(c, r, fire) {
    if (fire) glow(c, 0, 0, r * 2.3, '#ff8a2a', 0.85);
    paint(c, '#7d756c', q => sh.poly(q, [-r, -0.2 * r, -0.6 * r, -0.85 * r, 0.2 * r, -r, 0.85 * r, -0.5 * r, r, 0.25 * r, 0.55 * r, 0.9 * r, -0.3 * r, r, -0.9 * r, 0.5 * r]), { lw: 0.012 });
    stroke(c, 'rgba(30,25,20,0.55)', 0.008, q => { sh.line(q, [-0.4 * r, -0.5 * r, 0, 0, 0.5 * r, -0.2 * r]); sh.line(q, [0, 0, -0.1 * r, 0.6 * r]); });
    if (fire) { glow(c, -0.2 * r, -0.3 * r, r * 0.9, '#ffd27a', 0.7); }
  }

  /* ------------------------- Анимации взятия ------------------------- */

  // РУБАКА: рычит, заносит топор и раскалывает жертву сверху надвое.
  async function gruntCapture(a) {
    const s = a.attacker, v = a.victim, u = a.unit, S = a.size;
    const w = K.wield(a, s, { rest: -0.15, draw: (c, ang) => { c.save(); c.translate(-0.21, 0.08); c.rotate(ang); W.axe(c, 0.4, AXE); c.restore(); P.hand(c, SKIN, -0.21, 0.08, 0.035); } });
    const st = K.stand(a, 0.55), dir = st.dir;
    await a.all(K.walk(a, s, st.x, st.y, { hop: 5, waddle: 0.08 }), K.faceDir(a, s, dir));
    a.sound('roar');
    s.pivotY = 0.4;
    // рёв: голова запрокинута, свободная рука в сторону, топор уходит за спину
    K.pose(a, s, { head: { r: 0.32 }, body: { r: 0.1 }, armB: { r: -0.9 }, legF: { r: 0.15 }, legB: { r: -0.15 } }, 260, 'outBack');
    await a.tween(420, (e, t) => { s.sy = 1 + 0.06 * Math.sin(PI * t); s.ox = Math.sin(t * 60) * 1.2 * u; const k = a.ease.outQuad(t); w.set(a.lerp(-0.15, 1.3, k), a.lerp(0, 2.5, k)); });
    s.ox = 0;
    a.tremble(v, 400, 1.5);
    await a.wait(70);
    a.sound('whoosh');
    K.pose(a, s, { head: { r: -0.15 }, body: { r: -0.24 }, armB: { r: 0.5 }, legF: { r: 0.3 }, legB: { r: -0.25 } }, 120, 'inQuad');
    await a.tween(120, e => { w.set(a.lerp(1.3, -1.62, e), a.lerp(2.5, 0.7, e)); s.sy = 1 - 0.05 * e; }, 'inQuad');
    a.sound('chop'); a.sound('slash');
    a.impact(v.x, v.y - S * 0.3, { power: 1.7, dir: PI / 2, shake: 7 });
    a.decal('slash', a.victimAt.x, a.victimAt.y, { n: 1, r: 0.46, angle: PI / 2 });
    a.flash('#ffffff', 90, 0.25);
    a.sparks(v.x, v.y - S * 0.32, { count: 18, angle: -PI / 2, spread: 2.4 });
    const cut = a.slice(v, PI / 2 + dir * 0.06, { separation: 150, slide: 10, gravity: 1100 });
    K.dust(a, v.x, v.y + S * 0.3, { count: 8, speed: 70 });
    await a.wait(260);
    K.pose(a, s, { head: { r: 0 }, body: { r: 0 }, armB: { r: 0 }, legF: { r: 0 }, legB: { r: 0 } }, 280, 'inOutQuad');
    await a.tween(280, e => { w.set(a.lerp(-1.62, -0.15, e), a.lerp(0.7, 0, e)); s.sy = 0.95 + 0.05 * e; }, 'outQuad');
    s.pivotY = 0;
    w.off();
    await K.finish(a, { hop: 5 });
    await cut;
  }

  // ВОЛЧИЙ ВСАДНИК: прыжок, волк прижимает и треплет жертву, затем отшвыривает.
  async function wolfCapture(a) {
    const s = a.attacker, v = a.victim, u = a.unit, S = a.size;
    const dir = K.dirSign(a, s, v.x);
    await K.faceDir(a, s, dir);
    s.pivotY = 0.4;
    a.sound('growl');
    // волк припадает, скалится; всадник заносит топор
    K.pose(a, s, { mhead: { r: -0.28 }, mount: { r: -0.08 }, m1: { r: -0.35 }, m2: { r: -0.25 }, m3: { r: 0.3 }, body: { r: -0.12 }, armF: { r: 2.4 }, handF: { r: -1.9 } }, 380, 'outQuad');
    await a.tween(380, (e, t) => { s.sy = a.lerp(1, 0.86, e); s.ox = Math.sin(t * 50) * 1.2 * u; }, 'outQuad');
    s.ox = 0;
    a.sound('whoosh');
    const x0 = s.x, y0 = s.y;
    const tx = v.x - dir * S * 0.2, ty = v.y;
    const dist = Math.hypot(tx - x0, ty - y0);
    const peak = Math.min(S * 0.9 + dist * 0.15, Math.max(S * 0.4, Math.min(y0, ty) - S * 0.2));
    a.tremble(v, 600, 1.4);
    K.pose(a, s, { mhead: { r: 0.15 }, mount: { r: 0 }, m1: { r: 0 }, m2: { r: 0 }, m3: { r: 0 }, body: { r: 0.05 } }, 200, 'outQuad');
    await a.tween(Math.max(420, 280 + dist / S * 80), (e, t) => {
      s.x = a.lerp(x0, tx, e); s.y = a.lerp(y0, ty, e);
      s.z = Math.sin(PI * t) * peak;
      s.sy = t < 0.25 ? a.lerp(0.86, 1.1, t / 0.25) : a.lerp(1.1, 1, (t - 0.25) / 0.75);
      s.rot = dir * a.lerp(-0.18, 0.22, t);
    }, 'inOutSine');
    s.z = 0;
    a.sound('thud'); a.sound('hit');
    a.impact(v.x, v.y - S * 0.05, { power: 1.3, shake: 6 });
    a.decal('slash', a.victimAt.x, a.victimAt.y, { n: 3, r: 0.36, angle: dir * 0.4 });
    K.dust(a, v.x, v.y + S * 0.33, { count: 12, speed: 90 });
    v.pivotY = 0.4;
    v.tint = '#ffffff';
    const vx0 = v.x;
    if (v.puppet) { v.puppet.drop(['weapon', 'shield'], dir); v.puppet.fall(dir, 300); }
    K.pose(a, s, { mhead: { r: -0.35 }, mount: { r: -0.12 }, m1: { r: -0.4 }, m2: { r: -0.3 } }, 140, 'outQuad');
    await a.tween(170, e => { v.rot = dir * PI / 2 * e; v.x = vx0 + dir * S * 0.22 * e; }, 'outQuad');
    for (let i = 0; i < 3; i++) {
      a.sound(i === 1 ? 'growl' : 'hit');
      v.tintAmount = 0.6;
      a.impact(v.x - dir * S * 0.05, v.y + S * 0.05, { power: 0.4, lines: false });
      a.burst(v.x - dir * S * 0.05, v.y + S * 0.05, { count: 5, colors: ['#ffffff', '#f2ead8'], shape: 'spark', speed: 180, size: 1.6, life: 220 });
      const sp = s.puppet;
      await a.tween(150, (e, t) => {
        s.rot = dir * (0.22 + 0.1 * Math.sin(PI * 2 * t));
        // волк треплет: голова мотается, всадник рубит сверху
        if (sp) { sp.set('mhead', { r: -0.35 + 0.3 * Math.sin(PI * 2 * t) }); const k = Math.sin(PI * t); sp.grip(0.8 - 2.7 * k, 2.4 - 1.5 * k); }
        v.oy = -Math.sin(PI * t) * 6 * u; v.ox = Math.sin(PI * 2 * t) * 4 * u;
        v.tintAmount = 0.6 * (1 - t);
      });
    }
    a.sound('whoosh');
    const fl = K.launch(a, v, { dx: dir * 1.1, dy: -0.15, h: 0.9, spin: dir * 6, ms: 700 });
    // рывок головой вверх — жертва летит
    K.pose(a, s, { mhead: { r: 0.45 }, mount: { r: 0.12 }, m3: { r: -0.3 }, body: { r: 0.1 }, armF: { r: 0 }, handF: { r: 0 } }, 200, 'outBack')
      .then(() => K.pose(a, s, { mhead: { r: 0 }, mount: { r: 0 }, m1: { r: 0 }, m2: { r: 0 }, m3: { r: 0 }, body: { r: 0 } }, 300, 'inOutQuad'));
    await a.tween(240, e => { s.rot = dir * a.lerp(0.22, -0.2, e); }, 'outQuad');
    await fl;
    a.sound('thud');
    K.dust(a, v.x, v.y + S * 0.3, { count: 10 });
    await a.tween(200, e => { s.rot = dir * -0.2 * (1 - e); s.sy = 1; });
    s.pivotY = 0;
    await K.finish(a, { hop: 3 });
  }

  // ШАМАН: призывает грозовую тучу; три молнии — и жертва осыпается пеплом.
  async function shamanCapture(a) {
    const s = a.attacker, v = a.victim, u = a.unit, S = a.size;
    await K.face(a, s, v.x);
    let gl = 0;
    const offG = K.attach(a, s, c => glow(c, -0.21, -0.3, 0.15 + 0.03 * Math.sin(a.scene.time / 50), '#8fd8ff', gl), { bone: 'handF' });
    a.sound('growl');
    // посох к небу, вторая рука зовёт тучу
    K.pose(a, s, { armF: { r: 1.2 }, handF: { r: -1.1 }, armB: { r: -2.3 }, head: { r: 0.22 }, body: { r: 0.05 } }, 420, 'outBack');
    await a.tween(420, e => {
      gl = e; s.z = e * 4 * u;
      if (Math.random() < 0.5) { const p = K.world(a, s, -0.21, -0.3, 'handF'); a.emit({ x: p.x, y: p.y, vx: a.rand(-70, 70) * u, vy: a.rand(-70, 20) * u, size: 1.4 * u, color: '#cfefff', shape: 'spark', blend: 'lighter', life: 250 }); }
    });
    const cx = v.x, cy = Math.max(S * 0.45, v.y - S * 1.5);
    let cloud = 0, light = 0;
    const puffs = [];
    for (let i = 0; i < 8; i++) puffs.push({ x: a.rand(-0.45, 0.45) * S, y: a.rand(-0.12, 0.1) * S, r: a.rand(0.18, 0.28) * S, ph: Math.random() * 6 });
    const offCloud = a.layer(ctx => {
      if (cloud <= 0) return;
      ctx.globalAlpha = Math.min(1, cloud);
      for (const p of puffs) {
        const x = cx + p.x * cloud + Math.sin(a.scene.time / 400 + p.ph) * 3 * u, y = cy + p.y, r = p.r * (0.5 + 0.5 * cloud);
        const g = ctx.createRadialGradient(x, y - r * 0.35, 0, x, y, r);
        const l = Math.round(light * 90);
        g.addColorStop(0, `rgba(${118 + l},${118 + l},${134 + l},0.97)`); g.addColorStop(0.7, `rgba(${62 + l},${62 + l},${74 + l},0.92)`); g.addColorStop(1, 'rgba(50,50,60,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, PI * 2); ctx.fill();
      }
    });
    const rainH = v.y + S * 0.3 - cy;
    const rain = a.layer(() => {
      if (cloud < 0.6) return;
      for (let k = 0; k < 2; k++) a.emit({ x: cx + a.rand(-0.45, 0.45) * S, y: cy + S * 0.08, vx: -25 * u, vy: 520 * u, size: 1 * u, color: 'rgba(175,205,235,0.75)', shape: 'spark', life: rainH / (520 * u) * 1000, len: 0.025 });
    });
    a.sound('whoosh');
    await a.tween(520, e => { cloud = e; }, 'outQuad');
    a.tremble(v, 900, 1);
    for (let i = 0; i < 3; i++) {
      const path = K.bolt(cx + a.rand(-0.2, 0.2) * S, cy + S * 0.1, v.x + a.rand(-0.05, 0.05) * S, v.y - S * 0.22, 0.5, 5);
      a.sound(i === 0 ? 'thunder' : 'zap');
      a.flash('#e8f4ff', 110, 0.45);
      light = 1;
      // каждый разряд — рывок посохом вниз
      K.pose(a, s, { armF: { r: 1.6 - i * 0.15 }, handF: { r: -1.6 + i * 0.15 }, body: { r: -0.08 }, head: { r: 0.05 } }, 80, 'outQuad')
        .then(() => K.pose(a, s, { armF: { r: 1.2 }, handF: { r: -1.1 }, body: { r: 0.05 }, head: { r: 0.22 } }, 160));
      await a.effect(150, ctx => K.drawBolt(ctx, path, u, '#9fd8ff'));
      light = 0;
      v.tint = '#1b120c'; v.tintAmount = 0.3 + i * 0.25;
      a.sparks(v.x, v.y - S * 0.15, { count: 12, colors: ['#ffffff', '#cfefff', '#8fd8ff'] });
      a.impact(v.x, v.y - S * 0.2, { power: i === 2 ? 1.4 : 0.7, dir: PI / 2, shake: 5, color: '#cfefff', lines: i === 2 });
      if (i === 0) a.decal('scorch', a.victimAt.x, a.victimAt.y, { r: 0.46 });
      await a.wait(110);
    }
    rain();
    K.pose(a, s, { armF: { r: 0 }, handF: { r: 0 }, armB: { r: 0 }, head: { r: 0 }, body: { r: 0 } }, 420, 'inOutQuad');
    const dis = K.ash(a, v, { ms: 250 });
    a.tween(600, e => { cloud = 1 - e; gl = 1 - e; }).then(() => { offCloud(); offG(); });
    await a.wait(200);
    await K.finish(a, { hop: 3 });
    await dis;
  }

  // БОЕВАЯ БАШНЯ: катапульта на верхушке мечет горящий валун.
  async function catapultCapture(a) {
    const s = a.attacker, v = a.victim, u = a.unit, S = a.size;
    await K.face(a, s, v.x);
    let armS = 0, armA = 1.45, loaded = true;
    const PV = [0.02, -0.3], LEN = 0.47;
    const offArm = K.attach(a, s, c => {
      if (armS <= 0) return;
      c.save(); c.translate(PV[0], PV[1]); c.rotate(armA); c.scale(armS, armS);
      K.limb(c, WOOD, 0.035, [0, 0.06, 0, -LEN + 0.03]);
      paint(c, LEATHER, q => { q.moveTo(-0.07, -LEN + 0.03); q.quadraticCurveTo(0, -LEN + 0.09, 0.07, -LEN + 0.03); q.lineTo(0.06, -LEN - 0.01); q.lineTo(-0.06, -LEN - 0.01); q.closePath(); }, { lw: 0.014 });
      if (loaded) { c.translate(0, -LEN - 0.04); drawBoulder(c, 0.06, true); }
      c.restore();
      paint(c, IRON, q => sh.circle(q, PV[0], PV[1], 0.03), { lw: 0.012 });
    }, { bone: 'roof' });
    a.sound('click');
    await a.tween(260, e => { armS = e; }, 'outBack');
    for (let i = 0; i < 3; i++) { a.sound('click'); await a.tween(110, e => { armA = 1.45 + 0.1 * (i + e); }); }
    a.sound('whoosh');
    let rel = null;
    await a.tween(170, e => {
      armA = a.lerp(1.75, -0.4, e);
      if (!rel && armA < 0.25) {
        const tp = K.tip(PV[0], PV[1], armA, LEN + 0.04);
        rel = K.world(a, s, tp[0], tp[1], 'roof');
        loaded = false;
        // отдача: башню качает назад, шатёр пружинит
        if (s.puppet) { s.puppet.kick('roof', 0.012); s.puppet.hit(PI / 2, 0.9); }
      }
    }, 'inQuad');
    if (!rel) { const tp = K.tip(PV[0], PV[1], armA, LEN + 0.04); rel = K.world(a, s, tp[0], tp[1], 'roof'); loaded = false; }
    // полёт валуна
    const tx = v.x, ty = v.y - S * 0.22;
    const dd = Math.hypot(tx - rel.x, ty - rel.y);
    const h = Math.min(S * 1.2 + dd * 0.3, rel.y + S * 0.6);
    let bx = rel.x, by = rel.y, rot = 0;
    const offB = a.layer(ctx => { ctx.translate(bx, by); ctx.rotate(rot); ctx.scale(S, S); drawBoulder(ctx, 0.06, true); });
    a.tremble(v, 900, 1.2);
    await a.tween(560 + dd / S * 70, (e, t) => {
      bx = a.lerp(rel.x, tx, t); by = a.lerp(rel.y, ty, t) - Math.sin(PI * t) * h;
      rot += 0.25;
      a.emit({ x: bx + a.rand(-3, 3) * u, y: by + a.rand(-3, 3) * u, size: a.rand(4, 7) * u, grow: -0.6, color: a.pick(['#ffb347', '#ff7a1a', '#ffd27a']), shape: 'glow', blend: 'lighter', life: 300 });
      if (Math.random() < 0.5) a.emit({ x: bx, y: by, size: 6 * u, grow: 1.4, color: 'rgba(90,80,72,0.45)', shape: 'smoke', life: 700, gravity: -20 * u });
    }, 'linear');
    a.tween(260, e => { armA = a.lerp(-0.4, 1.45, e); }, 'inOutQuad');
    // удар
    a.sound('boom'); a.sound('crunch');
    a.impact(v.x, v.y - S * 0.1, { power: 2, shake: 12, dir: PI / 2 });
    a.decal('scorch', a.victimAt.x, a.victimAt.y, { r: 0.56 });
    a.decal('crack', a.victimAt.x, a.victimAt.y, { r: 0.4 });
    a.flash('#ffb060', 170, 0.4);
    const gy = v.y + S * 0.34;
    let crater = 1;
    const offCrater = a.layer(ctx => { ctx.globalAlpha = 0.55 * crater; ctx.fillStyle = '#2a1e14'; ctx.beginPath(); ctx.ellipse(v.x, gy, S * 0.34, S * 0.09, 0, 0, PI * 2); ctx.fill(); }, 'under');
    a.ring(v.x, gy, { flat: true, to: 70, color: 'rgba(255,170,80,0.9)', width: 6, ms: 480, layer: 'under' });
    a.burst(v.x, v.y - S * 0.05, { count: 30, colors: ['#fff0c0', '#ffb347', '#ff6a1a', '#d63c12'], shape: 'glow', blend: 'lighter', speed: 240, size: 8, grow: -0.5, life: 560 });
    a.burst(v.x, v.y - S * 0.05, { count: 16, colors: ['#7d756c', '#5d564f', '#9a9188'], shape: 'shard', speed: 300, size: 5, life: 1000, gravity: 900, spin: 10, floor: gy + S * 0.04 });
    a.smoke(v.x, v.y, { count: 16, speed: 100, size: 13, life: 1500, colors: ['rgba(60,52,46,0.55)', 'rgba(100,90,80,0.5)'] });
    offB();
    const vy0 = v.y, vs = Math.sign(v.sx) || 1;
    await a.tween(90, e => { v.sy = a.lerp(1, 0.4, e); v.sx = vs * a.lerp(1, 1.3, e); v.y = vy0 + S * 0.4 * (1 - v.sy); });
    a.sound('shatter');
    const shp = a.shatter(v, { grid: 4, force: 340, upward: 280 });
    await a.wait(200);
    await a.tween(220, e => { armS = 1 - e; });
    offArm();
    a.tween(900, e => { crater = 1 - e; }).then(offCrater);
    const trail = a.layer(() => { if (Math.random() < 0.35) K.dust(a, s.x, s.y + S * 0.33, { count: 1, speed: 25, size: 6 }); });
    await K.walk(a, s, a.to.x, a.to.y, { hop: 0, waddle: 0.04, speed: 0.8 });
    trail();
    await K.unface(a, s);
    await shp;
  }

  // ЧЕРНОКНИЖНИЦА: огненный череп; зелёное пламя, жертва плавится в лужу.
  async function warlockCapture(a) {
    const s = a.attacker, v = a.victim, u = a.unit, S = a.size;
    await K.face(a, s, v.x);
    const TOP = [-0.205, -0.3];
    let gl = 0;
    const offG = K.attach(a, s, c => glow(c, TOP[0], TOP[1], 0.17 + 0.03 * Math.sin(a.scene.time / 45), FEL, gl), { bone: 'handF' });
    a.sound('fire');
    // посох вверх, ладонь второй руки раскрыта над головой
    K.pose(a, s, { armF: { r: 1.0 }, handF: { r: -0.95 }, armB: { r: -1.1 }, handB: { r: -0.4 }, head: { r: 0.12 }, body: { r: 0.06 } }, 460, 'outBack');
    await a.tween(460, e => {
      gl = e; s.z = e * 6 * u;
      const p = K.world(a, s, TOP[0], TOP[1], 'handF');
      if (Math.random() < 0.6) a.emit({ x: p.x + a.rand(-5, 5) * u, y: p.y, vy: -a.rand(30, 80) * u, size: a.rand(2, 3.5) * u, grow: -0.5, color: a.pick([FEL, '#c8ff8a', '#3fbf2a']), shape: 'glow', blend: 'lighter', life: 450 });
    });
    // выпад посохом: череп срывается к жертве
    await K.pose(a, s, { armF: { r: 1.55 }, handF: { r: -0.75 }, armB: { r: 0.3 }, handB: { r: 0 }, head: { r: -0.08 }, body: { r: -0.14 } }, 130, 'inQuad');
    const p0 = K.world(a, s, TOP[0], TOP[1], 'handF');
    const tx = v.x, ty = v.y - S * 0.12;
    const L = Math.hypot(tx - p0.x, ty - p0.y) || 1;
    const nx = -(ty - p0.y) / L, ny = (tx - p0.x) / L;
    let px = p0.x, py = p0.y;
    const offSkull = a.layer(ctx => {
      glow(ctx, px, py, S * 0.32, FEL, 0.85);
      ctx.save(); ctx.translate(px, py); ctx.scale(S, S); K.skull(ctx, 0.1, FEL); ctx.restore();
    });
    a.sound('wail');
    a.tremble(v, 900, 1.2);
    await a.tween(Math.max(480, L / S * 170), (e, t) => {
      const w = Math.sin(t * PI * 2) * S * 0.2 * Math.sin(PI * t);
      px = a.lerp(p0.x, tx, e) + nx * w; py = a.lerp(p0.y, ty, e) + ny * w;
      a.emit({ x: px + a.rand(-4, 4) * u, y: py + a.rand(-4, 4) * u, vy: -a.rand(20, 60) * u, size: a.rand(3, 5.5) * u, grow: -0.6, color: a.pick([FEL, '#b6ff7a', '#2f9f20']), shape: 'glow', blend: 'lighter', life: 400 });
    }, 'inQuad');
    offSkull();
    K.pose(a, s, { armF: { r: 0.5 }, handF: { r: -0.4 }, armB: { r: 0 }, head: { r: 0 }, body: { r: 0 } }, 500, 'inOutQuad');
    a.sound('fire'); a.sound('hit');
    a.flash(FEL, 140, 0.3);
    a.impact(tx, ty, { power: 1.3, color: '#d8ffb0' });
    a.burst(tx, ty, { count: 26, colors: [FEL, '#d8ffb0', '#2f9f20'], shape: 'glow', blend: 'lighter', speed: 220, size: 5, life: 600 });
    a.ring(tx, ty, { to: 55, color: FEL, width: 4, ms: 380 });
    v.tint = '#3fdc2a';
    const burn = a.layer(() => {
      if (!v.visible) return;
      for (let k = 0; k < 2; k++) a.emit({ x: v.x + a.rand(-0.2, 0.2) * S * v.sx, y: v.y - v.z + (0.4 - a.rand(0.05, 0.75) * v.sy) * S, vy: -a.rand(40, 110) * u, vx: a.rand(-15, 15) * u, size: a.rand(3, 6) * u, grow: -0.7, color: a.pick([FEL, '#c8ff8a', '#2fbf20', '#eaffd0']), shape: 'glow', blend: 'lighter', life: a.rand(350, 600) });
    });
    await a.tween(450, e => { v.tintAmount = 0.75 * e; });
    v.pivotY = 0.4;
    a.decal('puddle', a.victimAt.x, a.victimAt.y, { color: '#46b82a', r: 0.4 });
    let pool = 0, poolA = 1;
    const gy = v.y + S * 0.36;
    const offPool = a.layer(ctx => {
      if (pool <= 0) return;
      ctx.globalAlpha = Math.min(1, pool * 1.5) * poolA;
      ctx.fillStyle = '#2f6b22';
      ctx.beginPath(); ctx.ellipse(v.x, gy, S * 0.34 * pool, S * 0.09 * pool, 0, 0, PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(150,255,110,0.55)';
      ctx.beginPath(); ctx.ellipse(v.x - S * 0.05, gy - S * 0.015, S * 0.18 * pool, S * 0.035 * pool, 0, 0, PI * 2); ctx.fill();
    }, 'under');
    a.sound('fire');
    const vs = Math.sign(v.sx) || 1;
    await a.tween(760, e => { v.sy = a.lerp(1, 0.06, e); v.sx = vs * a.lerp(1, 1.6, e); pool = Math.min(1, e * 1.3); v.tintAmount = 0.75 + 0.2 * e; }, 'inQuad');
    v.visible = false;
    burn();
    for (let i = 0; i < 5; i++) a.emit({ x: v.x + a.rand(-0.25, 0.25) * S, y: gy + a.rand(-0.04, 0.03) * S, size: a.rand(2, 4) * u, grow: 0.8, color: 'rgba(170,255,130,0.9)', shape: 'ring', life: 500, delay: i * 120 });
    const fade = a.tween(800, e => { poolA = 1 - e; gl = 1 - e; });
    K.pose(a, s, { armF: { r: 0 }, handF: { r: 0 } }, 300);
    await K.finish(a, { hop: 2 });
    await fade;
    offPool(); offG();
  }

  // ВОЖДЬ: вихрь с двуручным топором — три удара, жертва разлетается на куски.
  async function chiefCapture(a) {
    const s = a.attacker, v = a.victim, u = a.unit, S = a.size;
    const G = [-0.23, 0.1];
    let spin = 0, wind = 0;
    const w = K.wield(a, s, { rest: -0.1, draw: (c, ang) => { c.save(); c.translate(G[0], G[1]); c.rotate(ang); W.axe(c, 0.45, AXE2); c.restore(); P.hand(c, SKIN, G[0], G[1], 0.036); } });
    const offWind = a.layer(ctx => {
      if (wind <= 0) return;
      ctx.globalAlpha = wind * 0.75;
      ctx.strokeStyle = 'rgba(240,232,214,0.85)'; ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const r = S * (0.4 + i * 0.07), y = s.y - s.z - S * 0.1 + S * i * 0.12;
        const a0 = -spin * (1.1 + i * 0.15) + i * 2;
        ctx.lineWidth = (2.4 - i * 0.4) * u;
        ctx.beginPath(); ctx.ellipse(s.x, y, r, r * 0.28, 0, a0, a0 + 2.3); ctx.stroke();
      }
    });
    a.sound('roar');
    s.pivotY = 0.4;
    // топор на вытянутой руке, вторая рука — в сторону для разгона
    K.pose(a, s, { armB: { r: -1.3 }, body: { r: -0.06 }, head: { r: 0.1 } }, 420, 'outQuad');
    await a.tween(420, (e, t) => { w.set(a.lerp(-0.1, -PI / 2, e), a.lerp(0, 1.25, e)); s.sy = 1 + 0.07 * Math.sin(PI * t); }, 'outQuad');
    const st = K.stand(a, 0.42), dir = st.dir;
    const x0 = s.x, y0 = s.y;
    const tMove = Math.max(320, Math.hypot(st.x - x0, st.y - y0) / S * 260);
    const total = tMove + 1000;
    let snd = -999, hits = 0, lastHit = 0, pieces = null;
    const strike = () => {
      hits++;
      a.sound('slash'); a.sound('chop');
      a.sparks(v.x - dir * S * 0.15, v.y - S * 0.05, { count: 12, angle: dir > 0 ? 0 : PI, spread: 1.6 });
      a.impact(v.x - dir * S * 0.15, v.y - S * 0.05, { power: hits === 3 ? 1.8 : 0.6, dir: dir > 0 ? 0 : PI, shake: 3 + hits, lines: hits === 3 });
      if (hits === 3) a.decal('slash', a.victimAt.x, a.victimAt.y, { n: 3, r: 0.44, angle: dir * 0.2 });
      v.tint = '#ffffff'; v.tintAmount = 0.7;
      a.tween(160, (e, t) => { v.tintAmount = 0.7 * (1 - t); v.ox = dir * Math.sin(PI * t) * 5 * u; });
      if (hits === 3) {
        a.sound('shatter');
        a.flash('#ffffff', 100, 0.3);
        pieces = a.shatter(v, { grid: 4, force: 420, upward: 200, from: { x: v.x - dir * S * 0.45, y: v.y + S * 0.2 } });
      }
    };
    await a.tween(total, (e, t) => {
      const el = t * total;
      spin = el * 0.024;
      s.sx = Math.cos(spin);
      const m = Math.min(1, el / tMove);
      s.x = a.lerp(x0, st.x, a.ease.inOutQuad(m)); s.y = a.lerp(y0, st.y, a.ease.inOutQuad(m));
      s.z = Math.abs(Math.sin(spin)) * 2 * u;
      wind = Math.min(1, el / 200);
      if (el - snd > 260) { snd = el; a.sound('whoosh'); }
      if (Math.random() < 0.3) K.dust(a, s.x + a.rand(-0.3, 0.3) * S, s.y + S * 0.33, { count: 1, speed: 40, size: 6 });
      if (m >= 1 && hits < 3 && el - lastHit > 220 && -Math.cos(spin) * dir > 0.92) { lastHit = el; strike(); }
    }, 'linear');
    while (hits < 3) strike();
    const sp0 = spin, sp1 = Math.ceil(spin / (PI * 2)) * PI * 2 + (dir > 0 ? PI : 0);
    await a.tween(420, e => { spin = a.lerp(sp0, sp1, e); s.sx = Math.cos(spin); wind = 1 - e; s.z = 0; }, 'outQuad');
    offWind();
    // голова кружится
    let stars = 1;
    K.pose(a, s, { armB: { r: 0.3 }, body: { r: 0.08 } }, 300);
    const offStars = K.attach(a, s, c => {
      c.globalAlpha *= stars;
      for (let i = 0; i < 3; i++) {
        const an = a.scene.time / 140 + i * PI * 2 / 3;
        const x = Math.cos(an) * 0.13, y = -0.36 + Math.sin(an) * 0.04;
        paint(c, '#ffe066', q => { for (let k = 0; k < 10; k++) { const r = k % 2 ? 0.012 : 0.03, aa = k * PI / 5 - PI / 2; k ? q.lineTo(x + Math.cos(aa) * r, y + Math.sin(aa) * r) : q.moveTo(x + Math.cos(aa) * r, y + Math.sin(aa) * r); } q.closePath(); }, { lw: 0.008 });
      }
    }, { bone: 'head' });
    // голова кружится: шатается, топор опускается
    const hp = s.puppet;
    await a.tween(650, (e, t) => {
      s.rot = Math.sin(t * PI * 4) * 0.05;
      if (hp) { hp.set('head', { r: Math.sin(t * PI * 5) * 0.25 }); hp.set('body', { r: 0.08 * (1 - e) + Math.sin(t * PI * 4) * 0.06 }); }
      w.set(a.lerp(-PI / 2, -0.1, e), a.lerp(1.25, 0, e));
    });
    K.pose(a, s, { head: { r: 0 }, body: { r: 0 }, armB: { r: 0 } }, 200);
    await a.tween(200, e => { stars = 1 - e; s.rot = 0; });
    offStars();
    s.pivotY = 0;
    w.off();
    await K.finish(a, { hop: 4 });
    if (pieces) await pieces;
  }

  K.faction({
    id: 'orcs',
    name: 'Орки',
    trim: RED,
    units: {
      p: {
        name: 'Рубака', scale: 0.9, draw: grunt,
        rig: { grip: -0.15, bones: { legF: [-0.0545, 0.17], legB: [0.0545, 0.17], body: [0, 0.15], head: [0, -0.08], armF: [-0.16, -0.04], handF: [-0.21, 0.08], armB: [0.16, -0.04] } }
      },
      n: {
        name: 'Волчий всадник', draw: wolfRider,
        rig: { grip: 0.3, bones: { mount: [0.13, 0.2], m1: [-0.1025, 0.22], m2: [-0.0175, 0.22], m3: [0.2375, 0.22], mhead: [0.1, 0.19], body: [0.14, 0.08], head: [0.145, -0.2], armF: [0.21, -0.15], handF: [0.28, 0.02] } }
      },
      b: {
        name: 'Шаман', draw: shaman,
        rig: { bones: { body: [0, 0.34], head: [0, -0.08], armF: [-0.12, -0.04], handF: [-0.21, 0.055], armB: [0.12, -0.04], handB: [0.165, 0.09] } }
      },
      r: {
        name: 'Боевая башня', draw: orcTower,
        rig: { gait: 'heavy', jiggle: { roof: 1 }, bones: { body: [0, 0.34], roof: [0, -0.21] } }
      },
      q: {
        name: 'Чернокнижница', draw: warlock,
        rig: { bones: { body: [0, 0.34], head: [0, -0.08], armF: [-0.11, -0.04], handF: [-0.205, 0.055], armB: [0.11, -0.04], handB: [0.195, -0.09] } }
      },
      k: {
        name: 'Вождь', draw: chieftain,
        rig: { grip: -0.1, bones: { legF: [-0.056, 0.17], legB: [0.056, 0.17], body: [0, 0.15], head: [0, -0.085], armF: [-0.17, -0.05], handF: [-0.23, 0.1], armB: [0.17, -0.05] } }
      }
    },
    captures: { p: gruntCapture, n: wolfCapture, b: shamanCapture, r: catapultCapture, q: warlockCapture, k: chiefCapture }
  });
})(typeof window !== 'undefined' ? window : globalThis);
