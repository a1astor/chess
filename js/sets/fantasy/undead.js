/* ==========================================================================
 *  Фракция «Нежить» — проклятое воинство (кость, чёрное железо, лёд и лиловое пламя).
 *    Пешка  — скелет: гремит костями, два удара и выпад ржавым мечом
 *    Конь   — рыцарь смерти: призрачный рывок сквозь жертву, душа уходит вверх
 *    Слон   — некромант: высасывает душу, жертва иссыхает в прах
 *    Ладья  — склеп: стая летучих мышей
 *    Ферзь  — банши: вопль покрывает жертву трещинами, и она бьётся как стекло
 *    Король — король-лич: ледяная дорожка и ледяные шипы
 * ========================================================================== */
(function (root) {
  'use strict';
  const LC = root.LC, K = LC.Fantasy;
  const { sh, paint, stroke, glow, limb, part: P, W, PI, OUT, at } = K;

  const BONE = '#e8e0c8', IRON = '#5d6068', IRON_D = '#3e4048', ROBE = '#3b2f52', ROBE_D = '#271f38';
  const PURPLE = '#9a6ae0', ICE = '#9fe6ff', SOUL = '#a8ffd8', GHOST = '#cfeff7', NIGHT = '#1f2a44';
  const RUSTY = { blade: '#a9a196', guard: '#6e5a44', grip: '#3e2e22', rust: '#8a4a26' };
  const RUNE = { blade: '#b8c4d0', guard: IRON_D, grip: '#24222a', runes: ICE };
  const FROST = { blade: '#d8eef8', guard: '#4a5a72', grip: '#232634', runes: ICE, width: 0.028 };
  K.mat([IRON, IRON_D, '#a9a196', '#b8c4d0', '#d8eef8', '#4a5a72', '#6e5a44'], 'metal'); K.mat([ROBE, ROBE_D], 'cloth');
  K.mat(['#3e2e22', '#24222a', '#232634', '#2a2c34'], 'leather');
  K.mat('#6e4a2c', 'wood'); K.mat(['#8d8796', '#5c5766'], 'stone'); K.mat(NIGHT, 'cloth'); K.mat(['#e9f6fb'], 'hair'); K.mat(['#7fa8c8', ICE], 'metal');
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  /* ------------------------------ Рисунки ------------------------------ */
  /** Летучая мышь (центр в (x,y)); k — размер, flap ∈ [-1, 1] — взмах. */
  function drawBat(c, x, y, k, flap) {
    const w = 0.11 * k, fy = -flap * 0.05 * k;
    c.fillStyle = '#1b1422';
    c.beginPath();
    c.moveTo(x, y - 0.01 * k);
    c.quadraticCurveTo(x - w * 0.5, y - 0.045 * k + fy, x - w, y + fy - 0.02 * k);
    c.lineTo(x - w * 0.75, y + fy * 0.5 + 0.015 * k); c.lineTo(x - w * 0.55, y + 0.004 * k + fy * 0.3);
    c.lineTo(x - w * 0.35, y + 0.025 * k); c.lineTo(x - 0.015 * k, y + 0.012 * k);
    c.lineTo(x + 0.015 * k, y + 0.012 * k); c.lineTo(x + w * 0.35, y + 0.025 * k);
    c.lineTo(x + w * 0.55, y + 0.004 * k + fy * 0.3); c.lineTo(x + w * 0.75, y + fy * 0.5 + 0.015 * k);
    c.lineTo(x + w, y + fy - 0.02 * k);
    c.quadraticCurveTo(x + w * 0.5, y - 0.045 * k + fy, x, y - 0.01 * k);
    c.fill();
    c.beginPath(); c.ellipse(x, y + 0.004 * k, 0.018 * k, 0.026 * k, 0, 0, PI * 2); c.fill();
    c.beginPath();
    c.moveTo(x - 0.015 * k, y - 0.012 * k); c.lineTo(x - 0.013 * k, y - 0.036 * k); c.lineTo(x - 0.003 * k, y - 0.019 * k);
    c.lineTo(x + 0.003 * k, y - 0.019 * k); c.lineTo(x + 0.013 * k, y - 0.036 * k); c.lineTo(x + 0.015 * k, y - 0.012 * k);
    c.fill();
    c.fillStyle = '#ff5a7a';
    c.beginPath(); c.arc(x - 0.006 * k, y - 0.004 * k, 0.0035 * k, 0, PI * 2); c.arc(x + 0.006 * k, y - 0.004 * k, 0.0035 * k, 0, PI * 2); c.fill();
  }
  /** Ледяной шип (мировые координаты): основание (x,y), высота h, полуширина w, наклон lean. */
  function shard(ctx, x, y, h, w, lean, u) {
    const tx = x + lean * h, ty = y - h;
    ctx.beginPath(); ctx.moveTo(x - w, y); ctx.lineTo(tx, ty); ctx.lineTo(x + w, y); ctx.closePath();
    const g = ctx.createLinearGradient(x - w, ty, x + w, y);
    g.addColorStop(0, 'rgba(240,253,255,0.96)'); g.addColorStop(0.5, 'rgba(150,220,250,0.88)'); g.addColorStop(1, 'rgba(70,150,210,0.88)');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(20,50,80,0.75)'; ctx.lineWidth = 1.2 * u; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 0.9 * u;
    ctx.beginPath(); ctx.moveTo(x - w * 0.25, y); ctx.lineTo(tx, ty); ctx.stroke();
  }

  const SK_G = [-0.19, 0.065];
  function skeleton(c, o) {
    at('legF');
    limb(c, BONE, 0.028, [-0.04, 0.12, -0.05, 0.225, -0.045, 0.32]);
    paint(c, BONE, q => sh.circle(q, -0.05, 0.225, 0.019), { lw: 0.01 });
    at('legB');
    limb(c, BONE, 0.028, [0.04, 0.12, 0.05, 0.225, 0.045, 0.32]);
    paint(c, BONE, q => sh.circle(q, 0.05, 0.225, 0.019), { lw: 0.01 });
    at('legF');
    paint(c, BONE, q => sh.ell(q, -0.062, 0.333, 0.04, 0.017), { lw: 0.012 });
    at('legB');
    paint(c, BONE, q => sh.ell(q, 0.062, 0.333, 0.04, 0.017), { lw: 0.012 });
    at('body');
    paint(c, ROBE, q => sh.poly(q, [-0.08, 0.07, 0.08, 0.07, 0.075, 0.16, 0.045, 0.13, 0.025, 0.19, -0.01, 0.14, -0.045, 0.18, -0.075, 0.14]));
    // таз с отверстиями, позвоночник, грудина и рёбра
    paint(c, BONE, q => { q.moveTo(-0.075, 0.075); q.lineTo(0.075, 0.075); q.lineTo(0.055, 0.12); q.lineTo(0, 0.105); q.lineTo(-0.055, 0.12); q.closePath(); }, { lw: 0.013 });
    c.fillStyle = 'rgba(35,29,39,0.75)'; c.beginPath(); sh.ell(c, -0.035, 0.093, 0.013, 0.008); sh.ell(c, 0.035, 0.093, 0.013, 0.008); c.fill();
    limb(c, BONE, 0.02, [0, 0.08, 0, -0.08]);
    stroke(c, 'rgba(35,29,39,0.6)', 0.004, q => { for (let y = 0.05; y < 0.08; y += 0.012) sh.line(q, [-0.008, y, 0.008, y]); });
    paint(c, BONE, q => { q.moveTo(-0.09, -0.075); q.quadraticCurveTo(-0.118, 0.0, -0.055, 0.045); q.lineTo(0.055, 0.045); q.quadraticCurveTo(0.118, 0.0, 0.09, -0.075); q.closePath(); });
    stroke(c, '#231d27', 0.011, q => {
      for (let i = 0; i < 3; i++) {
        const y = -0.05 + i * 0.03;
        q.moveTo(-0.085 + i * 0.008, y); q.quadraticCurveTo(-0.045, y + 0.016, -0.014, y + 0.005);
        q.moveTo(0.085 - i * 0.008, y); q.quadraticCurveTo(0.045, y + 0.016, 0.014, y + 0.005);
      }
    });
    paint(c, BONE, q => sh.rrect(q, -0.011, -0.07, 0.011, 0.03, 0.006), { lw: 0.007 });
    at('handF', 'weapon');
    if (!o.bare) { c.save(); c.translate(SK_G[0], SK_G[1]); c.rotate(-0.15); W.sword(c, 0.32, RUSTY); c.restore(); }
    at('armF');
    limb(c, BONE, 0.02, [-0.085, -0.065, -0.15, 0.0, SK_G[0], SK_G[1]]);
    paint(c, BONE, q => sh.circle(q, -0.15, 0.0, 0.014), { lw: 0.008 });
    paint(c, BONE, q => sh.circle(q, SK_G[0], SK_G[1], 0.024), { lw: 0.012 });
    at('armB');
    limb(c, BONE, 0.02, [0.085, -0.065, 0.13, 0.0, 0.15, 0.05]);
    paint(c, BONE, q => sh.circle(q, 0.13, 0.0, 0.014), { lw: 0.008 });
    // старый щит: доски, железный обод с заклёпками, умбон, трещина
    at('armB', 'shield');
    const shield = q => sh.circle(q, 0.155, 0.055, 0.078);
    paint(c, '#6e4a2c', shield);
    c.save(); c.beginPath(); shield(c); c.clip();
    stroke(c, 'rgba(30,18,10,0.55)', 0.006, q => { for (const x of [0.115, 0.155, 0.195]) sh.line(q, [x, -0.03, x, 0.14]); });
    c.restore();
    K.hem(c, shield, IRON, 0.012);
    for (let i = 0; i < 8; i++) { const an = i * PI / 4 + 0.3; K.rivet(c, 0.155 + Math.cos(an) * 0.068, 0.055 + Math.sin(an) * 0.068, 0.0055, '#8a8d96'); }
    paint(c, IRON, q => sh.circle(q, 0.155, 0.055, 0.022), { lw: 0.01 });
    stroke(c, '#231d27', 0.008, q => sh.line(q, [0.12, 0.0, 0.14, 0.03, 0.13, 0.06]));
    at('body');
    paint(c, BONE, q => { sh.circle(q, -0.085, -0.065, 0.022); sh.circle(q, 0.085, -0.065, 0.022); }, { lw: 0.011 });
    at('head');
    c.save(); c.translate(0, -0.17); K.skull(c, 0.078, SOUL); c.restore();
    // помятый ржавый шлем
    paint(c, IRON, q => { q.moveTo(-0.084, -0.19); q.arc(0, -0.195, 0.084, PI, 0); q.lineTo(0.096, -0.183); q.lineTo(-0.096, -0.183); q.closePath(); });
    stroke(c, 'rgba(10,10,14,0.45)', 0.006, q => { q.moveTo(-0.03, -0.27); q.quadraticCurveTo(-0.02, -0.25, -0.035, -0.235); });
    stroke(c, 'rgba(255,255,255,0.4)', 0.004, q => { q.moveTo(-0.024, -0.27); q.quadraticCurveTo(-0.014, -0.25, -0.029, -0.235); });
    paint(c, '#8a5a3a', q => { sh.circle(q, -0.04, -0.24, 0.011); sh.circle(q, 0.035, -0.225, 0.008); sh.circle(q, 0.06, -0.205, 0.006); }, { line: false, bevel: false });
    for (const x of [-0.07, 0, 0.07]) K.rivet(c, x, -0.187, 0.006, '#8a8d96');
  }

  function deathKnight(c, o) {
    // всадник: рваный плащ, латы, рогатый шлем
    at('body');
    paint(c, ROBE, q => { q.moveTo(0.08, -0.17); q.quadraticCurveTo(0.03, 0.0, 0.05, 0.1); q.lineTo(0.09, 0.07); q.lineTo(0.12, 0.12); q.lineTo(0.17, 0.08); q.lineTo(0.22, 0.13); q.lineTo(0.27, 0.08); q.lineTo(0.3, 0.11); q.quadraticCurveTo(0.29, -0.05, 0.2, -0.17); q.closePath(); });
    paint(c, IRON_D, q => sh.torso(q, 0.1, 0.08, -0.19, 0.08, 0.14));
    stroke(c, 'rgba(5,5,10,0.5)', 0.008, q => { q.moveTo(0.06, -0.06); q.quadraticCurveTo(0.14, -0.04, 0.22, -0.06); });
    paint(c, PURPLE, q => sh.poly(q, [0.12, -0.18, 0.16, -0.18, 0.155, 0.07, 0.125, 0.07]), { lw: 0.01 });
    const rk = K.vis(c, 55, 100);
    if (rk) { c.save(); c.globalAlpha = rk; stroke(c, ICE, 0.004, q => { for (const y of [-0.15, -0.1, -0.05]) { sh.line(q, [0.133, y - 0.012, 0.14, y, 0.147, y - 0.012]); sh.line(q, [0.14, y, 0.14, y + 0.014]); } }); c.restore(); }
    for (const [x, y] of [[0.055, -0.17], [0.225, -0.17]]) K.rivet(c, x, y, 0.006, '#8a8d96');
    P.pauldron(c, IRON, 0.07, -0.2, 0.05, 2, BONE);
    at('armF');
    P.arm(c, IRON_D, 0.21, -0.15, 0.28, 0.02, 0.048);
    K.limb(c, IRON, 0.054, [0.25, -0.055, 0.272, 0.0]);
    paint(c, BONE, q => sh.poly(q, [0.265, -0.04, 0.3, -0.05, 0.272, -0.02]), { lw: 0.006 });
    P.hand(c, IRON, 0.28, 0.025, 0.03);
    at('head');
    K.horn(c, 0.105, -0.3, -1, 0.7, BONE); K.horn(c, 0.185, -0.3, 1, 0.7, BONE);
    paint(c, IRON_D, q => { q.moveTo(0.085, -0.22); q.lineTo(0.085, -0.28); q.quadraticCurveTo(0.145, -0.345, 0.205, -0.28); q.lineTo(0.205, -0.22); q.quadraticCurveTo(0.145, -0.2, 0.085, -0.22); q.closePath(); });
    stroke(c, 'rgba(5,5,10,0.5)', 0.008, q => sh.line(q, [0.149, -0.31, 0.149, -0.27]));
    stroke(c, 'rgba(200,210,230,0.45)', 0.004, q => sh.line(q, [0.141, -0.31, 0.141, -0.272]));
    for (const x of [0.095, 0.195]) K.rivet(c, x, -0.232, 0.005, '#8a8d96');
    glow(c, 0.145, -0.26, 0.05, ICE, 0.9);
    stroke(c, '#e8fbff', 0.012, q => sh.line(q, [0.105, -0.26, 0.185, -0.26]));
    // конь-скелет
    const HORSE = '#2c2833';
    at('mount');
    glow(c, 0.1, 0.12, 0.24, ICE, 0.22);
    at('m2');
    limb(c, BONE, 0.026, [-0.03, 0.2, -0.045, 0.26, -0.035, 0.33]);
    paint(c, BONE, q => sh.circle(q, -0.045, 0.26, 0.017), { lw: 0.008 });
    at('m4');
    limb(c, BONE, 0.026, [0.24, 0.2, 0.26, 0.26, 0.25, 0.33]);
    paint(c, BONE, q => sh.circle(q, 0.26, 0.26, 0.017), { lw: 0.008 });
    at('mount');
    paint(c, HORSE, q => sh.ell(q, 0.12, 0.155, 0.19, 0.095));
    stroke(c, OUT, 0.02, q => { for (let i = 0; i < 4; i++) { const x = -0.01 + i * 0.048; q.moveTo(x + 0.01, 0.085); q.quadraticCurveTo(x - 0.03, 0.16, x + 0.005, 0.235); } });
    stroke(c, BONE, 0.013, q => { for (let i = 0; i < 4; i++) { const x = -0.01 + i * 0.048; q.moveTo(x + 0.01, 0.085); q.quadraticCurveTo(x - 0.03, 0.16, x + 0.005, 0.235); } });
    paint(c, BONE, q => { for (let i = 0; i < 5; i++) sh.circle(q, -0.02 + i * 0.05, 0.07 - Math.sin((i + 0.5) / 5 * PI) * 0.012, 0.013); }, { lw: 0.008 });
    at('m1');
    limb(c, BONE, 0.026, [-0.08, 0.19, -0.1, 0.26, -0.09, 0.33]);
    paint(c, BONE, q => sh.circle(q, -0.1, 0.26, 0.017), { lw: 0.008 });
    at('m3');
    limb(c, BONE, 0.026, [0.19, 0.2, 0.2, 0.26, 0.19, 0.33]);
    paint(c, BONE, q => sh.circle(q, 0.2, 0.26, 0.017), { lw: 0.008 });
    [['m1', -0.09], ['m2', -0.035], ['m3', 0.19], ['m4', 0.25]].forEach(([b, x]) => {
      at(b);
      paint(c, '#1b1820', q => sh.rrect(q, x - 0.026, 0.318, x + 0.026, 0.345, 0.008), { lw: 0.01 });
    });
    at('mount');
    const cloth = q => { q.moveTo(0.12, 0.07); q.quadraticCurveTo(0.22, 0.06, 0.31, 0.11); q.lineTo(0.3, 0.25); q.lineTo(0.26, 0.21); q.lineTo(0.22, 0.26); q.lineTo(0.18, 0.21); q.lineTo(0.14, 0.25); q.lineTo(0.12, 0.2); q.closePath(); };
    paint(c, ROBE, cloth);
    stroke(c, PURPLE, 0.009, q => { q.moveTo(0.13, 0.19); q.lineTo(0.14, 0.23); q.lineTo(0.18, 0.19); q.lineTo(0.22, 0.24); q.lineTo(0.26, 0.19); q.lineTo(0.29, 0.23); });
    c.save(); c.translate(0.215, 0.13); K.skull(c, 0.024, PURPLE); c.restore();
    // призрачная грива
    at('mhead');
    glow(c, -0.02, -0.05, 0.13, ICE, 0.7);
    paint(c, ICE, q => {
      q.moveTo(-0.07, -0.15);
      for (let i = 0; i < 5; i++) {
        const t0 = i / 5, t1 = (i + 1) / 5;
        const bx = a => -0.07 + a * 0.12, by = a => -0.15 + a * 0.22;
        q.quadraticCurveTo(bx(t0) + 0.09, by(t0) - 0.02, bx(t1) + 0.075, by(t1) - 0.045);
        q.lineTo(bx(t1), by(t1));
      }
      q.closePath();
    }, { line: false, bevel: false });
    paint(c, HORSE, q => { q.moveTo(0.06, 0.12); q.lineTo(0.035, 0.06); q.lineTo(-0.06, -0.15); q.lineTo(-0.12, -0.1); q.lineTo(-0.075, 0.03); q.lineTo(-0.06, 0.16); q.closePath(); });
    paint(c, BONE, q => { for (let i = 0; i < 5; i++) { const t = i / 4; sh.circle(q, -0.055 + t * 0.085, -0.12 + t * 0.17, 0.016); } }, { lw: 0.009 });
    // череп коня: глазница, носовая щель, скула, зубы, шанфрон с шипом
    paint(c, BONE, q => {
      q.moveTo(-0.06, -0.15); q.quadraticCurveTo(-0.12, -0.21, -0.2, -0.17); q.lineTo(-0.33, -0.09);
      q.quadraticCurveTo(-0.355, -0.06, -0.33, -0.04); q.lineTo(-0.21, -0.03); q.quadraticCurveTo(-0.13, -0.03, -0.08, -0.07); q.closePath();
    });
    paint(c, BONE, q => sh.poly(q, [-0.09, -0.17, -0.075, -0.24, -0.05, -0.16]), { lw: 0.011 });
    const hk = K.vis(c, 55, 100);
    if (hk) stroke(c, `rgba(70,50,36,${0.45 * hk})`, 0.006, q => { q.moveTo(-0.2, -0.085); q.quadraticCurveTo(-0.15, -0.07, -0.1, -0.085); q.moveTo(-0.27, -0.09); q.lineTo(-0.23, -0.11); });
    c.fillStyle = '#16121a';
    c.beginPath(); sh.ell(c, -0.165, -0.125, 0.026, 0.018); sh.ell(c, -0.325, -0.07, 0.011, 0.008); c.fill();
    glow(c, -0.165, -0.125, 0.04, ICE, 1);
    stroke(c, '#16121a', 0.007, q => { for (let x = -0.3; x < -0.2; x += 0.02) { q.moveTo(x, -0.055); q.lineTo(x + 0.004, -0.035); } });
    const chan = q => sh.poly(q, [-0.085, -0.178, -0.15, -0.198, -0.272, -0.125, -0.266, -0.105, -0.2, -0.138, -0.115, -0.158]);
    paint(c, IRON_D, chan, { lw: 0.011 });
    stroke(c, 'rgba(200,210,230,0.45)', 0.004, q => sh.line(q, [-0.1, -0.178, -0.258, -0.12]));
    paint(c, IRON, q => sh.poly(q, [-0.13, -0.19, -0.16, -0.245, -0.11, -0.183]), { lw: 0.008 });
    for (const [x, y] of [[-0.12, -0.172], [-0.2, -0.155], [-0.25, -0.123]]) K.rivet(c, x, y, 0.0055, '#8a8d96');
    // меч — перед конём
    at('handF', 'weapon');
    c.save(); c.translate(0.28, 0.03); c.rotate(0.25); W.sword(c, 0.4, RUNE); c.restore();
    at('handF');
    P.hand(c, IRON, 0.28, 0.025, 0.03);
    at('body');
    stroke(c, OUT, 0.016, q => sh.line(q, [0.1, -0.02, -0.12, -0.06]));
    stroke(c, ROBE, 0.009, q => sh.line(q, [0.1, -0.02, -0.12, -0.06]));
  }

  const NE_TOP = [-0.2, -0.3];
  function necromancer(c, o) {
    at('handF', 'weapon');
    c.save(); c.translate(-0.2, 0.33); W.staff(c, 0.6, { wood: '#3a2e3a', bend: 0.02 }); c.restore();
    paint(c, BONE, q => { for (const y of [-0.255, -0.232, -0.209]) sh.ell(q, -0.2, y, 0.02, 0.009); }, { lw: 0.007 });
    glow(c, NE_TOP[0], NE_TOP[1] - 0.02, 0.12, PURPLE, 0.9);
    K.horn(c, -0.235, -0.32, -1, 0.5, BONE); K.horn(c, -0.165, -0.32, 1, 0.5, BONE);
    c.save(); c.translate(NE_TOP[0], NE_TOP[1]); K.skull(c, 0.045, PURPLE); c.restore();
    at('body');
    paint(c, ROBE, q => {
      q.moveTo(-0.12, -0.035); q.quadraticCurveTo(-0.12, -0.07, -0.075, -0.07); q.lineTo(0.075, -0.07); q.quadraticCurveTo(0.12, -0.07, 0.12, -0.035);
      q.bezierCurveTo(0.13, 0.1, 0.22, 0.22, 0.25, 0.33);
      q.lineTo(0.2, 0.3); q.lineTo(0.16, 0.35); q.lineTo(0.1, 0.31); q.lineTo(0.04, 0.355); q.lineTo(-0.02, 0.31); q.lineTo(-0.08, 0.355); q.lineTo(-0.14, 0.31); q.lineTo(-0.19, 0.35); q.lineTo(-0.25, 0.33);
      q.bezierCurveTo(-0.22, 0.22, -0.13, 0.1, -0.12, -0.035); q.closePath();
    });
    paint(c, ROBE_D, q => sh.poly(q, [-0.035, -0.06, 0.035, -0.06, 0.07, 0.31, -0.07, 0.31]), { lw: 0.013 });
    // светящиеся печати на полотнище
    const rk = K.vis(c, 55, 100);
    if (rk) {
      const seal = q => { for (const y of [0.17, 0.25]) { sh.circle(q, 0, y, 0.022); sh.poly(q, [-0.017, y - 0.011, 0.017, y - 0.011, 0, y + 0.02]); sh.line(q, [0, y - 0.03, 0, y + 0.03]); } };
      c.save(); c.globalAlpha = rk;
      stroke(c, K.rgba(PURPLE, 0.35), 0.012, seal);
      stroke(c, '#d8c0ff', 0.004, seal);
      c.restore();
    }
    stroke(c, PURPLE, 0.01, q => { q.moveTo(-0.2, 0.3); q.lineTo(-0.15, 0.27); q.lineTo(-0.1, 0.3); q.lineTo(-0.04, 0.27); q.lineTo(0.02, 0.3); q.lineTo(0.08, 0.27); q.lineTo(0.14, 0.3); q.lineTo(0.2, 0.27); });
    // ритуальный кинжал на поясе
    paint(c, '#b8c4d0', q => sh.poly(q, [0.077, 0.1, 0.093, 0.1, 0.085, 0.19]), { lw: 0.008 });
    paint(c, BONE, q => { sh.rect(q, 0.068, 0.092, 0.102, 0.1); sh.rrect(q, 0.079, 0.06, 0.091, 0.093, 0.004); }, { lw: 0.006, tex: false });
    stroke(c, OUT, 0.022, q => { q.moveTo(-0.11, 0.06); q.quadraticCurveTo(0, 0.09, 0.11, 0.06); });
    stroke(c, '#6a5040', 0.014, q => { q.moveTo(-0.11, 0.06); q.quadraticCurveTo(0, 0.09, 0.11, 0.06); });
    c.save(); c.translate(-0.04, 0.09); K.skull(c, 0.022); c.restore();
    c.save(); c.translate(0.05, 0.095); K.skull(c, 0.02); c.restore();
    at('armF');
    P.arm(c, ROBE, -0.11, -0.04, -0.2, 0.04, 0.05);
    P.cuff(c, ROBE, -0.155, 0.0, -0.19, 0.031, 0.05, 0.078, ROBE_D);
    P.hand(c, BONE, -0.2, 0.045, 0.024);
    at('armB');
    P.arm(c, ROBE, 0.11, -0.04, 0.17, -0.03, 0.05);
    P.cuff(c, ROBE, 0.14, -0.035, 0.165, -0.031, 0.05, 0.078, ROBE_D);
    P.hand(c, BONE, 0.175, -0.035, 0.024);
    glow(c, 0.18, -0.075, 0.07, PURPLE, 0.95);
    paint(c, '#e8d8ff', q => { q.moveTo(0.165, -0.05); q.quadraticCurveTo(0.16, -0.1, 0.185, -0.125); q.quadraticCurveTo(0.185, -0.09, 0.2, -0.08); q.quadraticCurveTo(0.2, -0.055, 0.185, -0.05); q.closePath(); }, { line: false });
    // наплечники-черепа
    at('body');
    for (const x of [-0.1, 0.1]) {
      P.pauldron(c, BONE, x, -0.075, 0.045, 2, BONE);
      c.save(); c.translate(x, -0.068); K.skull(c, 0.022, PURPLE); c.restore();
    }
    at('head');
    const hood = q => {
      q.moveTo(-0.1, -0.08); q.quadraticCurveTo(-0.11, -0.22, -0.04, -0.27); q.quadraticCurveTo(0.02, -0.31, 0.09, -0.34);
      q.quadraticCurveTo(0.08, -0.27, 0.1, -0.2); q.quadraticCurveTo(0.11, -0.12, 0.1, -0.08); q.quadraticCurveTo(0, -0.06, -0.1, -0.08); q.closePath();
    };
    paint(c, ROBE, hood);
    K.hem(c, hood, PURPLE, 0.006, { clip: q => sh.rect(q, -0.2, -0.1, 0.2, 0.0) });
    stroke(c, OUT, 0.02, q => sh.ell(q, -0.005, -0.15, 0.064, 0.074));
    stroke(c, PURPLE, 0.008, q => sh.ell(q, -0.005, -0.15, 0.066, 0.076));
    paint(c, '#120c18', q => sh.ell(q, -0.005, -0.15, 0.06, 0.07), { lw: 0.012 });
    paint(c, BONE, q => { q.moveTo(-0.035, -0.115); q.quadraticCurveTo(-0.005, -0.09, 0.025, -0.115); q.lineTo(0.02, -0.1); q.quadraticCurveTo(-0.005, -0.08, -0.03, -0.1); q.closePath(); }, { lw: 0.008 });
    stroke(c, 'rgba(26,18,20,0.8)', 0.004, q => { for (const x of [-0.02, -0.005, 0.01]) sh.line(q, [x, -0.108, x, -0.097]); });
    P.glowEyes(c, -0.005, -0.155, 0.024, 0.011, PURPLE);
  }

  function crypt(c, o) {
    const STONE = '#8d8796', STONE_D = '#5c5766', SLATE = '#3a3445';
    const body = q => { q.moveTo(-0.19, 0.335); q.lineTo(-0.17, -0.1); q.lineTo(0.17, -0.1); q.lineTo(0.19, 0.335); q.quadraticCurveTo(0, 0.365, -0.19, 0.335); q.closePath(); };
    at('body');
    paint(c, STONE, body);
    K.masonry(c, body, [-0.1, -0.035, 0.03, 0.095, 0.16, 0.225, 0.29, 0.36], 0.1, STONE, { vary: 0.6 });
    c.beginPath(); body(c); c.strokeStyle = OUT; c.lineWidth = K.olw(c, K.LW); c.stroke();
    paint(c, STONE_D, q => { sh.poly(q, [-0.2, 0.34, -0.19, -0.1, -0.15, -0.1, -0.155, 0.34]); sh.poly(q, [0.2, 0.34, 0.19, -0.1, 0.15, -0.1, 0.155, 0.34]); }, { lw: 0.013 });
    // проём с решёткой и лиловым светом, ступень
    const door = q => { q.moveTo(-0.065, 0.345); q.lineTo(-0.065, 0.2); q.quadraticCurveTo(-0.065, 0.12, 0, 0.09); q.quadraticCurveTo(0.065, 0.12, 0.065, 0.2); q.lineTo(0.065, 0.345); q.closePath(); };
    paint(c, '#140e1c', door);
    glow(c, 0, 0.26, 0.1, PURPLE, 0.75);
    c.save(); c.beginPath(); door(c); c.clip();
    const bars = q => { for (const x of [-0.04, -0.013, 0.013, 0.04]) sh.line(q, [x, 0.08, x, 0.35]); sh.line(q, [-0.07, 0.2, 0.07, 0.2]); };
    stroke(c, OUT, 0.013, bars);
    stroke(c, '#4a4652', 0.007, bars);
    c.restore();
    stroke(c, STONE_D, 0.014, q => { q.moveTo(-0.075, 0.345); q.lineTo(-0.075, 0.2); q.quadraticCurveTo(-0.075, 0.11, 0, 0.078); q.quadraticCurveTo(0.075, 0.11, 0.075, 0.2); q.lineTo(0.075, 0.345); });
    paint(c, STONE_D, q => sh.rrect(q, -0.095, 0.33, 0.095, 0.352, 0.006), { lw: 0.01 });
    // розетка с переплётом
    paint(c, '#140e1c', q => sh.circle(q, 0, -0.02, 0.045), { lw: 0.014 });
    glow(c, 0, -0.02, 0.06, PURPLE, 0.9);
    stroke(c, STONE_D, 0.01, q => { sh.line(q, [-0.045, -0.02, 0.045, -0.02]); sh.line(q, [0, -0.065, 0, 0.025]); });
    stroke(c, STONE_D, 0.006, q => sh.circle(q, 0, -0.02, 0.022));
    // паутина в углу
    const wk = K.vis(c, 60, 110);
    if (wk) stroke(c, `rgba(235,235,245,${0.5 * wk})`, 0.003, q => {
      const x0 = -0.15, y0 = -0.098;
      for (const an of [0.15, 0.6, 1.05, 1.45]) sh.line(q, [x0, y0, x0 + Math.cos(an) * 0.07, y0 + Math.sin(an) * 0.07]);
      for (const r of [0.025, 0.045, 0.065]) { q.moveTo(x0 + Math.cos(0.15) * r, y0 + Math.sin(0.15) * r); for (const an of [0.6, 1.05, 1.45]) q.quadraticCurveTo(x0 + Math.cos(an - 0.22) * r * 0.8, y0 + Math.sin(an - 0.22) * r * 0.8, x0 + Math.cos(an) * r, y0 + Math.sin(an) * r); }
    });
    at('roof');
    // сланцевая крыша рядами плиток
    const roof = q => sh.poly(q, [-0.225, -0.09, 0, -0.42, 0.225, -0.09]);
    paint(c, SLATE, roof);
    const tk = K.vis(c, 35, 70);
    c.save(); c.beginPath(); roof(c); c.clip();
    if (tk) {
      c.globalAlpha = tk;
      const tiles = (q, dy) => { for (let r = 0, y = -0.1; y > -0.42; y -= 0.035, r++) { q.moveTo(-0.3, y + dy); q.lineTo(0.3, y + dy); for (let x = -0.3 + (r % 2) * 0.022; x < 0.3; x += 0.044) { q.moveTo(x, y + dy); q.lineTo(x, y - 0.035 + dy); } } };
      stroke(c, 'rgba(10,8,14,0.55)', 0.006, q => tiles(q, 0));
      stroke(c, 'rgba(170,160,200,0.3)', 0.003, q => tiles(q, 0.004));
      c.globalAlpha = 1;
    }
    c.restore();
    stroke(c, 'rgba(10,8,14,0.5)', 0.008, q => { sh.line(q, [-0.15, -0.09, -0.02, -0.39]); sh.line(q, [0.15, -0.09, 0.02, -0.39]); });
    paint(c, SLATE, q => { sh.poly(q, [-0.215, -0.08, -0.19, -0.27, -0.165, -0.08]); sh.poly(q, [0.215, -0.08, 0.19, -0.27, 0.165, -0.08]); }, { lw: 0.013 });
    paint(c, BONE, q => sh.poly(q, [-0.012, -0.41, 0, -0.475, 0.012, -0.41]), { lw: 0.01 });
    c.save(); c.translate(0, -0.18); K.skull(c, 0.04, PURPLE); c.restore();
    at('body');
    stroke(c, 'rgba(20,14,26,0.8)', 0.008, q => sh.line(q, [0.12, 0.1, 0.1, 0.16, 0.13, 0.22]));
    at('bat1', 'bat1');
    drawBat(c, 0.18, -0.34, 0.8, 0.6);
    at('bat2', 'bat2');
    drawBat(c, -0.16, -0.4, 0.65, -0.4);
  }

  function banshee(c, o) {
    const HAIR = '#e9f6fb';
    at('body');
    glow(c, 0, -0.04, 0.36, ICE, 0.5);
    at('hair');
    const hg = c.createLinearGradient(0, -0.2, 0.3, -0.05);
    hg.addColorStop(0, HAIR); hg.addColorStop(1, 'rgba(200,236,248,0.35)');
    const hk = K.vis(c, 55, 100);
    for (const [y0, y1, w] of [[-0.24, -0.2, 0.05], [-0.2, -0.1, 0.045], [-0.15, 0.0, 0.04]]) {
      c.beginPath();
      c.moveTo(-0.02, y0);
      c.bezierCurveTo(0.08, y0 - 0.05, 0.14, y1 + 0.04, 0.2, y1 - 0.01);
      c.quadraticCurveTo(0.25, y1 - 0.03, 0.29, y1 + 0.02);
      c.quadraticCurveTo(0.23, y1 + 0.01, 0.2, y1 + w * 0.6);
      c.bezierCurveTo(0.13, y1 + w, 0.07, y0 + w, 0.0, y0 + w);
      c.closePath();
      c.fillStyle = hg; c.fill();
      c.strokeStyle = 'rgba(23,17,12,0.55)'; c.lineWidth = 0.012; c.stroke();
      // пряди внутри потока
      if (hk) stroke(c, `rgba(120,170,195,${0.45 * hk})`, 0.004, q => { for (const f of [0.35, 0.65]) { q.moveTo(0.0, y0 + w * f); q.bezierCurveTo(0.07, y0 + w * f - 0.04, 0.13, y1 + w * f * 0.8, 0.22, y1 + w * f * 0.4); } });
    }
    at('body');
    const dress = q => {
      q.moveTo(-0.11, -0.06); q.quadraticCurveTo(-0.11, -0.095, -0.06, -0.095); q.lineTo(0.06, -0.095); q.quadraticCurveTo(0.11, -0.095, 0.11, -0.06);
      q.bezierCurveTo(0.15, 0.08, 0.2, 0.16, 0.16, 0.25); q.lineTo(0.11, 0.19); q.lineTo(0.08, 0.29); q.lineTo(0.04, 0.2); q.lineTo(0.0, 0.31);
      q.lineTo(-0.04, 0.2); q.lineTo(-0.08, 0.28); q.lineTo(-0.12, 0.18); q.bezierCurveTo(-0.16, 0.12, -0.14, 0.04, -0.11, -0.06); q.closePath();
    };
    const g = c.createLinearGradient(0, -0.1, 0, 0.31);
    g.addColorStop(0, GHOST); g.addColorStop(0.55, 'rgba(180,225,240,0.85)'); g.addColorStop(1, 'rgba(180,225,240,0)');
    const ln = c.createLinearGradient(0, -0.1, 0, 0.3);
    ln.addColorStop(0, OUT); ln.addColorStop(0.6, 'rgba(23,17,12,0.5)'); ln.addColorStop(1, 'rgba(23,17,12,0)');
    c.beginPath(); dress(c); c.fillStyle = g; c.fill(); c.strokeStyle = ln; c.lineWidth = K.LW; c.stroke();
    stroke(c, 'rgba(110,170,195,0.55)', 0.01, q => { q.moveTo(-0.04, -0.04); q.quadraticCurveTo(-0.06, 0.1, -0.04, 0.2); q.moveTo(0.04, -0.04); q.quadraticCurveTo(0.07, 0.1, 0.05, 0.19); });
    // кружевной ворот и искры внутри призрака
    stroke(c, 'rgba(110,170,195,0.6)', 0.006, q => { q.moveTo(-0.08, -0.07); for (let i = 1; i <= 8; i++) q.quadraticCurveTo(-0.08 + (i - 0.5) * 0.02, -0.05, -0.08 + i * 0.02, -0.07); });
    if (hk) { c.save(); c.globalCompositeOperation = 'lighter'; for (const [x, y] of [[-0.06, 0.05], [0.07, 0.11], [-0.03, 0.17], [0.1, 0.02], [0.02, 0.22]]) glow(c, x, y, 0.016, '#e8ffff', 0.7 * hk); c.restore(); }
    at('armF');
    limb(c, GHOST, 0.038, [-0.09, -0.07, -0.17, -0.1, -0.24, -0.15]);
    stroke(c, OUT, 0.008, q => { sh.line(q, [-0.24, -0.15, -0.275, -0.165]); sh.line(q, [-0.24, -0.15, -0.27, -0.135]); sh.line(q, [-0.24, -0.15, -0.26, -0.185]); });
    at('armB');
    limb(c, GHOST, 0.038, [0.09, -0.07, 0.15, 0.0, 0.17, 0.06]);
    // разбитые кандалы на запястье
    stroke(c, OUT, 0.02, q => sh.ell(q, 0.166, 0.043, 0.026, 0.012, 0.3));
    stroke(c, IRON, 0.011, q => sh.ell(q, 0.166, 0.043, 0.026, 0.012, 0.3));
    for (const [x, y] of [[0.178, 0.072], [0.186, 0.098]]) { stroke(c, OUT, 0.012, q => sh.ell(q, x, y, 0.008, 0.012)); stroke(c, IRON, 0.006, q => sh.ell(q, x, y, 0.008, 0.012)); }
    at('head');
    paint(c, GHOST, q => sh.ell(q, 0, -0.165, 0.066, 0.078));
    stroke(c, 'rgba(90,140,165,0.4)', 0.008, q => { for (const sg of [-1, 1]) { q.moveTo(sg * 0.05, -0.15); q.quadraticCurveTo(sg * 0.045, -0.125, sg * 0.03, -0.11); } });
    c.fillStyle = '#20303a';
    c.beginPath(); sh.ell(c, -0.026, -0.175, 0.019, 0.024); sh.ell(c, 0.026, -0.175, 0.019, 0.024); sh.ell(c, 0, -0.118, 0.017, 0.026); c.fill();
    P.glowEyes(c, 0, -0.172, 0.026, 0.008, '#e8ffff');
    paint(c, HAIR, q => { q.moveTo(-0.075, -0.14); q.quadraticCurveTo(-0.09, -0.26, 0, -0.255); q.quadraticCurveTo(0.08, -0.255, 0.075, -0.18); q.quadraticCurveTo(0.03, -0.235, -0.02, -0.215); q.quadraticCurveTo(-0.06, -0.2, -0.075, -0.14); q.closePath(); });
  }

  const LG = [-0.23, 0.1];
  function lichKing(c, o) {
    at('body');
    const cloak = q => sh.robe(q, 0.18, 0.3, -0.085, 0.35);
    paint(c, NIGHT, cloak);
    K.hem(c, cloak, '#7fa8c8', 0.012, { clip: q => sh.rect(q, -0.4, 0.0, 0.4, 0.5), mat: 'metal' });
    const rk = K.vis(c, 55, 100);
    if (rk) {
      const runes = q => { for (const x of [-0.26, -0.21, 0.21, 0.26]) { const y = 0.29 - Math.abs(x) * 0.15; sh.line(q, [x - 0.008, y + 0.01, x, y - 0.012, x + 0.008, y + 0.01]); sh.line(q, [x, y - 0.012, x, y + 0.014]); } };
      c.save(); c.globalAlpha = rk;
      stroke(c, K.rgba(ICE, 0.35), 0.012, runes);
      stroke(c, '#e8fbff', 0.004, runes);
      c.restore();
    }
    P.legs(c, IRON_D, '#2a2c34', { w: 0.066, extra: (q, x0, x1) => { paint(q, IRON, r => sh.ell(r, (x0 + x1) / 2, 0.235, 0.036, 0.026), { lw: 0.011 }); paint(q, ICE, r => sh.circle(r, (x0 + x1) / 2, 0.235, 0.008), { lw: 0.005, mat: 'metal', tex: false, bevel: 0.004 }); } });
    at('body');
    // латная юбка из пластин
    paint(c, IRON, q => sh.skirt(q, 0.12, 0.16, 0.1, 0.27));
    stroke(c, 'rgba(5,5,10,0.55)', 0.008, q => { for (const y of [0.15, 0.2]) { const w = 0.12 + (y - 0.1) / 0.17 * 0.04; sh.line(q, [-w, y, w, y]); } });
    stroke(c, 'rgba(210,225,240,0.4)', 0.004, q => { for (const y of [0.156, 0.206]) { const w = 0.12 + (y - 0.1) / 0.17 * 0.04; sh.line(q, [-w, y, w, y]); } });
    stroke(c, ICE, 0.01, q => { q.moveTo(-0.15, 0.255); q.quadraticCurveTo(0, 0.28, 0.15, 0.255); });
    paint(c, IRON_D, q => sh.torso(q, 0.16, 0.13, -0.085, 0.14));
    stroke(c, '#7fa8c8', 0.012, q => { sh.line(q, [-0.12, -0.05, 0, 0.02, 0.12, -0.05]); });
    for (const [x, y] of [[-0.14, -0.06], [0.14, -0.06], [-0.135, 0.06], [0.135, 0.06]]) K.rivet(c, x, y, 0.007, '#8a8d96');
    // иней по краям лат
    const fk = K.vis(c, 60, 110);
    if (fk) { c.save(); c.globalAlpha = fk; paint(c, '#e8f6ff', q => { for (const sg of [-1, 1]) sh.poly(q, [sg * 0.155, -0.05, sg * 0.13, -0.035, sg * 0.145, -0.02, sg * 0.125, 0.0, sg * 0.15, 0.01]); }, { lw: 0.004, tex: false, bevel: false }); c.restore(); }
    glow(c, 0, 0.03, 0.06, ICE, 0.9);
    paint(c, ICE, q => sh.poly(q, [0, 0.0, 0.02, 0.03, 0, 0.06, -0.02, 0.03]), { lw: 0.009, mat: 'metal', tex: false });
    P.belt(c, '#2a2c34', 0.13, 0.13);
    c.save(); c.translate(0, 0.125); K.skull(c, 0.032, ICE); c.restore();
    at('handF', 'weapon');
    if (!o.bare) { c.save(); c.translate(LG[0], LG[1]); c.rotate(-0.1); W.sword(c, 0.44, FROST); c.restore(); }
    at('armF');
    P.arm(c, IRON_D, -0.16, -0.05, LG[0], LG[1], 0.062);
    K.limb(c, IRON, 0.066, [-0.2, 0.033, -0.222, 0.08]);
    P.hand(c, IRON, LG[0], LG[1], 0.034);
    at('armB');
    P.arm(c, IRON_D, 0.16, -0.05, 0.2, 0.1, 0.062);
    K.limb(c, IRON, 0.066, [0.183, 0.035, 0.196, 0.085]);
    P.hand(c, IRON, 0.2, 0.105, 0.034);
    at('body');
    P.pauldron(c, IRON, -0.17, -0.085, 0.08, 3, ICE);
    P.pauldron(c, IRON, 0.17, -0.085, 0.08, 3, ICE);
    at('head');
    c.save(); c.translate(0, -0.165); K.skull(c, 0.075, ICE); c.restore();
    glow(c, 0, -0.27, 0.12, ICE, 0.45);
    paint(c, ICE, q => {
      q.moveTo(-0.09, -0.2);
      [[-0.1, -0.3], [-0.06, -0.24], [-0.04, -0.34], [-0.015, -0.25], [0, -0.39], [0.015, -0.25], [0.04, -0.34], [0.06, -0.24], [0.1, -0.3]].forEach(p => q.lineTo(p[0], p[1]));
      q.lineTo(0.09, -0.2); q.quadraticCurveTo(0, -0.225, -0.09, -0.2); q.closePath();
    }, { lw: 0.014, mat: 'metal' });
    stroke(c, 'rgba(255,255,255,0.7)', 0.004, q => { for (const [x, y] of [[-0.04, -0.34], [0, -0.39], [0.04, -0.34]]) sh.line(q, [x - 0.004, y + 0.02, x, y + 0.075]); });
    paint(c, '#2a2c34', q => { q.moveTo(-0.092, -0.205); q.quadraticCurveTo(0, -0.235, 0.092, -0.205); q.lineTo(0.088, -0.18); q.quadraticCurveTo(0, -0.205, -0.088, -0.18); q.closePath(); }, { lw: 0.012 });
    for (const x of [-0.05, 0, 0.05]) { glow(c, x, -0.205 - (x ? 0 : 0.006), 0.016, ICE, 0.9); paint(c, '#e8fbff', q => sh.circle(q, x, -0.205 - (x ? 0 : 0.006), 0.006), { lw: 0.004, mat: 'metal', tex: false, bevel: false }); }
  }

  /* ------------------------- Анимации взятия ------------------------- */

  // СКЕЛЕТ: гремя костями подходит, рубит сверху, снизу и колет.
  async function skeletonCapture(a) {
    const s = a.attacker, v = a.victim, u = a.unit, S = a.size;
    const w = K.wield(a, s, { rest: -0.15, draw: (c, ang) => { c.save(); c.translate(SK_G[0], SK_G[1]); c.rotate(ang); W.sword(c, 0.32, RUSTY); c.restore(); paint(c, BONE, q => sh.circle(q, SK_G[0], SK_G[1], 0.024), { lw: 0.012 }); } });
    // взмах: угол меча, плечо и наклон корпуса — вместе
    const swing = (ms, a0, a1, t0, t1, body, ease) => {
      K.pose(a, s, { body: { r: body }, head: { r: -body * 0.8 } }, ms, ease);
      return a.tween(ms, e => w.set(a.lerp(a0, a1, e), a.lerp(t0, t1, e)), ease);
    };
    const st = K.stand(a, 0.52), dir = st.dir;
    let last = -999;
    const rattle = a.layer(() => { if (a.scene.time - last > 230) { last = a.scene.time; a.sound('rattle'); } });
    await a.all(K.walk(a, s, st.x, st.y, { hop: 4, waddle: 0.14, stride: 0.3 }), K.faceDir(a, s, dir));
    rattle();
    const strike = k => {
      a.sound(k === 2 ? 'hit' : 'slash');
      K.hit(a, v.x - dir * S * 0.12, v.y - S * 0.1, dir, { count: 10, flash: false, shake: 3 + k, power: k === 2 ? 1.3 : 0.6 });
      if (k === 2) a.decal('slash', a.victimAt.x, a.victimAt.y, { n: 2, r: 0.36, angle: dir * 0.3 });
      v.tint = '#ffffff'; v.tintAmount = 0.6;
      a.tween(150, (e, t) => { v.tintAmount = 0.6 * (1 - t); v.ox = dir * Math.sin(PI * t) * 4 * u; });
    };
    a.sound('whoosh');
    // сверху
    await swing(220, -0.15, 1.2, 0, 2.4, 0.1, 'outQuad');
    await swing(110, 1.2, -1.75, 2.4, 0.9, -0.18, 'inQuad');
    strike(0);
    // снизу
    await swing(200, -1.75, -2.6, 0.9, 0.15, -0.05, 'outQuad');
    a.sound('whoosh');
    await swing(120, -2.6, 0.3, 0.15, 2.1, 0.12, 'inQuad');
    strike(1);
    // укол с выпадом
    K.pose(a, s, { legF: { r: 0.35 }, legB: { r: -0.3 } }, 170, 'outQuad');
    swing(170, 0.3, -PI / 2, 2.1, 0.6, 0.08, 'outQuad');
    await a.tween(170, e => { s.ox = -dir * 4 * u * e; }, 'outQuad');
    K.pose(a, s, { armF: { r: 1.45 } }, 90, 'inQuad');
    await a.tween(90, e => { s.ox = a.lerp(-dir * 4 * u, dir * 10 * u, e); w.set(-PI / 2, a.lerp(0.6, 1.45, e)); }, 'inQuad');
    strike(2);
    const kb = K.knockBack(a, v, dir, { dist: 0.3 });
    K.pose(a, s, { body: { r: 0 }, head: { r: 0 }, legF: { r: 0 }, legB: { r: 0 } }, 240, 'inOutQuad');
    await a.tween(240, e => { w.set(a.lerp(-PI / 2, -0.15, e), a.lerp(1.45, 0, e)); s.ox = dir * 10 * u * (1 - e); }, 'inOutQuad');
    await kb;
    w.off();
    const r2 = a.layer(() => { if (a.scene.time - last > 230) { last = a.scene.time; a.sound('rattle'); } });
    await K.finish(a, { hop: 4, waddle: 0.14, stride: 0.3 });
    r2();
  }

  // РЫЦАРЬ СМЕРТИ: становится призраком и проносится сквозь жертву — душа улетает, тело рассыпается.
  async function deathKnightCapture(a) {
    const s = a.attacker, v = a.victim, u = a.unit, S = a.size;
    const dir = K.dirSign(a, s, v.x);
    await K.faceDir(a, s, dir);
    a.sound('wail');
    s.tint = '#9fe6ff'; s.glow = ICE;
    // конь вскидывает голову, всадник заносит рунный меч
    K.pose(a, s, { mhead: { r: 0.3 }, mount: { r: 0.1 }, m1: { r: 0.6 }, body: { r: 0.08 }, armF: { r: 2.5 }, handF: { r: -1.9 } }, 380, 'outQuad');
    await a.tween(380, e => { s.alpha = 1 - 0.45 * e; s.tintAmount = 0.5 * e; s.glowSize = 14 * u * e; });
    K.pose(a, s, { mhead: { r: -0.3 }, mount: { r: -0.05 }, m1: { r: 0 }, body: { r: -0.18 }, head: { r: -0.1 } }, 220, 'inQuad');
    const d = a.dirTo(s, v);
    const ex = clamp(v.x + d.x * S * 0.85, S * 0.4, S * 7.6), ey = clamp(v.y + d.y * S * 0.85, S * 0.4, S * 7.6);
    const x0 = s.x, y0 = s.y, dist = Math.hypot(ex - x0, ey - y0);
    let reaped = null;
    const reap = () => {
      // рубящий взмах сквозь жертву
      K.pose(a, s, { armF: { r: 0.7 }, handF: { r: -2.4 }, body: { r: -0.25 } }, 110, 'inQuad')
        .then(() => K.pose(a, s, { armF: { r: 0 }, handF: { r: 0 }, mhead: { r: 0 }, mount: { r: 0 }, body: { r: 0 }, head: { r: 0 } }, 420, 'inOutQuad'));
      a.sound('slash');
      a.flash('#bff4ff', 120, 0.3);
      a.impact(v.x, v.y - S * 0.1, { power: 1.4, dir: Math.atan2(d.y, d.x), color: SOUL });
      a.decal('ash', a.victimAt.x, a.victimAt.y, { color: '#5a5662' });
      const soul = a.addSprite({ type: v.type, color: v.color, x: v.x, y: v.y, layer: 2, tint: SOUL, tintAmount: 0.85, alpha: 0.8, trail: false });
      v.tint = '#4a4652'; v.tintAmount = 0.7;
      a.burst(v.x, v.y - S * 0.1, { count: 14, colors: [SOUL, '#ffffff', ICE], shape: 'glow', blend: 'lighter', speed: 120, size: 3, life: 600 });
      const rise = a.tween(1100, (e, t) => {
        soul.z = S * 1.1 * e; soul.alpha = 0.8 * (1 - t);
        soul.sx = 1 + Math.sin(t * PI * 4) * 0.12; soul.sy = 1 + t * 0.25;
        if (Math.random() < 0.4) a.emit({ x: soul.x + a.rand(-0.15, 0.15) * S, y: soul.y - soul.z + a.rand(-0.1, 0.3) * S, vy: 20 * u, size: 3 * u, grow: 0.8, color: 'rgba(168,255,216,0.5)', shape: 'smoke', life: 500 });
      }, 'outQuad').then(() => a.removeSprite(soul));
      const dust = a.wait(250).then(() => {
        a.sound('crumble');
        return a.dissolve(v, { colors: ['#4a4652', '#6a6472', '#2e2b34', '#8a8494'], speed: 55, spread: 2.2, gravity: 320, life: 1000, grow: -0.3, sweep: 'down', sweepMs: 380, step: 3.6, drag: 0.5, floor: v.y + S * 0.36 });
      });
      return a.all(rise, dust);
    };
    a.tremble(v, 600, 1);
    a.sound('whoosh');
    await a.tween(Math.max(340, dist / S * 150), (e, t) => {
      s.x = a.lerp(x0, ex, e); s.y = a.lerp(y0, ey, e);
      s.z = Math.abs(Math.sin(t * PI * 3)) * 3 * u;
      if (Math.random() < 0.6) a.emit({ x: s.x + a.rand(-0.2, 0.2) * S, y: s.y + a.rand(-0.3, 0.2) * S, size: 4 * u, grow: 1, color: 'rgba(160,230,255,0.45)', shape: 'smoke', life: 500, gravity: -20 * u });
      if (!reaped && Math.hypot(s.x - v.x, s.y - v.y) < S * 0.2) reaped = reap();
    }, 'inOutSine');
    if (!reaped) reaped = reap();
    s.z = 0;
    await a.wait(250);
    await K.face(a, s, a.to.x);
    await a.all(
      K.walk(a, s, a.to.x, a.to.y, { hop: 3, waddle: 0 }),
      a.tween(500, e => { s.alpha = 0.55 + 0.45 * e; s.tintAmount = 0.5 * (1 - e); s.glowSize = 14 * u * (1 - e); })
    );
    s.glow = null;
    await K.unface(a, s, 200);
    await reaped;
  }

  // НЕКРОМАНТ: тянет из жертвы душу в посох, жертва иссыхает и рассыпается прахом.
  async function necroCapture(a) {
    const s = a.attacker, v = a.victim, u = a.unit, S = a.size;
    await K.face(a, s, v.x);
    let gl = 0;
    const offG = K.attach(a, s, c => glow(c, NE_TOP[0], NE_TOP[1], 0.17 + 0.03 * Math.sin(a.scene.time / 50), PURPLE, gl), { bone: 'handF' });
    a.sound('wail');
    // посох навстречу жертве, костлявая ладонь тянется следом
    K.pose(a, s, { armF: { r: 1.35 }, handF: { r: -0.85 }, armB: { r: 1.9 }, handB: { r: 0.4 }, body: { r: -0.08 }, head: { r: -0.06 } }, 400, 'outBack');
    await a.tween(400, e => { gl = e; s.z = 4 * u * e; });
    v.tint = '#6a6472';
    v.pivotY = 0.4;
    a.tremble(v, 1300, 1.3);
    a.sound('magic');
    // вытягивает душу: откидывается назад, ладонь сжимается в кулак
    K.pose(a, s, { body: { r: 0.12 }, head: { r: 0.12 }, armB: { r: 1.2 }, handB: { r: -0.5 }, armF: { r: 1.15 } }, 1100, 'inOutSine');
    if (v.puppet) v.puppet.to({ armF: { r: 1.6 }, armB: { r: -1.6 }, head: { r: 0.4 }, body: { r: 0.15 }, mhead: { r: 0.35 } }, 900, 'inOutSine');
    const vs = Math.sign(v.sx) || 1;
    await a.tween(1100, (e, t) => {
      v.tintAmount = 0.75 * e; v.sx = vs * (1 - 0.18 * e); v.sy = 1 - 0.22 * e;
      for (let k = 0; k < 2; k++) {
        const x0 = v.x + a.rand(-0.15, 0.15) * S, y0 = v.y - a.rand(0.0, 0.35) * S;
        const bend = a.rand(-0.7, 0.7) * S;
        a.emit({
          x: x0, y: y0, size: a.rand(3.5, 5.5) * u, grow: -0.3, color: a.pick([SOUL, PURPLE, '#e0d0ff']), shape: 'glow', blend: 'lighter', life: a.rand(550, 750), fadeStart: 0.7,
          update: p => {
            const q = Math.min(1, p.age / p.life), top = K.world(a, s, NE_TOP[0], NE_TOP[1], 'handF');
            const mx = (x0 + top.x) / 2, my = (y0 + top.y) / 2, L = Math.hypot(top.x - x0, top.y - y0) || 1;
            const cx = mx - (top.y - y0) / L * bend, cy = my + (top.x - x0) / L * bend;
            const w = a.ease.inQuad(q), iw = 1 - w;
            p.x = iw * iw * x0 + 2 * iw * w * cx + w * w * top.x; p.y = iw * iw * y0 + 2 * iw * w * cy + w * w * top.y;
            p.vx = 0; p.vy = 0;
          }
        });
      }
    }, 'linear');
    a.sound('crumble');
    a.impact(v.x, v.y - S * 0.1, { power: 1, dir: null, color: '#e0d0ff' });
    a.decal('ash', a.victimAt.x, a.victimAt.y, { color: '#77727d' });
    const top = K.world(a, s, NE_TOP[0], NE_TOP[1], 'handF');
    a.ring(top.x, top.y, { to: 30, color: PURPLE, width: 3, ms: 400 });
    K.pose(a, s, { armF: { r: 0 }, handF: { r: 0 }, armB: { r: 0 }, handB: { r: 0 }, body: { r: 0 }, head: { r: 0 } }, 500, 'inOutQuad');
    a.burst(top.x, top.y, { count: 12, colors: [PURPLE, '#e0d0ff'], shape: 'glow', blend: 'lighter', speed: 90, size: 3, life: 500 });
    const dis = a.dissolve(v, { colors: ['#5a5660', '#77727d', '#3e3a44', '#9a95a0'], speed: 50, spread: 2.2, gravity: 300, life: 1100, grow: -0.3, sweep: 'down', sweepMs: 420, step: 3.4, drag: 0.5, floor: v.y + S * 0.36 });
    a.smoke(v.x, v.y + S * 0.1, { count: 8, speed: 30, size: 8, colors: ['rgba(80,74,90,0.45)', 'rgba(120,112,130,0.4)'] });
    a.tween(500, e => { gl = 1 - e; s.z = 4 * u * (1 - e); }).then(offG);
    await a.wait(300);
    await K.finish(a, { hop: 2 });
    await dis;
  }

  // СКЛЕП: из двери вылетает стая летучих мышей, кружит вокруг жертвы — и уносит её.
  async function cryptCapture(a) {
    const s = a.attacker, v = a.victim, u = a.unit, S = a.size;
    let door = 0;
    const offD = K.attach(a, s, c => glow(c, 0, 0.24, 0.17, PURPLE, door), { bone: 'body' });
    const pp = s.puppet;
    a.sound('bats');
    // крыша вздрагивает, летучие мыши с карниза срываются в стаю
    if (pp) { pp.kick('roof', 0.012); pp.kick('bat1', 0.03); pp.kick('bat2', -0.03); pp.hit(PI / 2, 0.6); }
    await a.tween(300, e => { door = e; });
    if (pp) pp.hide('bat1', 'bat2');
    const bats = [];
    for (let i = 0; i < 16; i++) bats.push({ delay: i * 35, ph: a.rand(0, PI * 2), r: a.rand(0.18, 0.42), h: a.rand(-0.55, 0.2), sp: a.rand(5, 8) * (Math.random() < 0.5 ? 1 : -1), k: a.rand(0.85, 1.25), fl: a.rand(0, 6), ex: a.rand(-1, 1), ey: a.rand(-1.4, -0.7), x: 0, y: 0, al: 0 });
    const offB = a.layer(ctx => {
      for (const b of bats) {
        if (b.al <= 0) continue;
        ctx.save(); ctx.globalAlpha = b.al; ctx.translate(b.x, b.y); ctx.scale(S, S);
        drawBat(ctx, 0, 0, b.k * 1.5, Math.sin(a.scene.time / 32 + b.fl));
        ctx.restore();
      }
    });
    const src = K.world(a, s, 0, 0.22);
    const T = 2100;
    let gone = false, sound2 = false;
    a.tremble(v, 1300, 1);
    await a.tween(T, (e, t) => {
      const el = t * T;
      const out = Math.max(0, (el - 1500) / 600);
      for (const b of bats) {
        const lt = el - b.delay;
        if (lt < 0) { b.al = 0; continue; }
        const an = b.ph + lt / 1000 * b.sp;
        const ox = v.x + Math.cos(an) * b.r * S, oy = v.y - S * 0.1 + b.h * S * 0.6 + Math.sin(an) * b.r * S * 0.35;
        const tin = a.ease.inOutSine(Math.min(1, lt / 520));
        let x = a.lerp(src.x, ox, tin), y = a.lerp(src.y, oy, tin) - Math.sin(PI * tin) * S * 0.6;
        if (out > 0) { x += b.ex * S * 2.2 * out * out; y += b.ey * S * 2.2 * out; }
        b.x = x; b.y = y; b.al = Math.min(1, lt / 120) * (1 - out);
      }
      if (el > 650 && !sound2) { sound2 = true; a.sound('bats'); a.impact(v.x, v.y - S * 0.1, { power: 0.7, dir: null, lines: false }); }
      if (el > 700 && el < 1400) {
        const k = (el - 700) / 700;
        v.alpha = 1 - k; v.z = S * 0.45 * k * k;
        if (Math.random() < 0.4) a.emit({ x: v.x + a.rand(-0.2, 0.2) * S, y: v.y + a.rand(-0.35, 0.2) * S, vx: a.rand(-60, 60) * u, vy: a.rand(-60, 20) * u, size: 1.8 * u, color: a.pick([a.sideColor(v.color), '#8a1a2a']), shape: 'square', life: 500, gravity: 300 * u });
      }
      if (!gone && el >= 1400) { gone = true; v.visible = false; }
    }, 'linear');
    offB();
    if (pp) { pp.show('bat1', 'bat2'); pp.kick('bat1', -0.03); pp.kick('bat2', 0.03); }
    a.tween(300, e => { door = 1 - e; }).then(offD);
    a.sound('thud');
    const trail = a.layer(() => { if (Math.random() < 0.35) K.dust(a, s.x, s.y + S * 0.33, { count: 1, speed: 25, size: 6 }); });
    await K.walk(a, s, a.to.x, a.to.y, { hop: 0, waddle: 0.035, speed: 0.8 });
    trail();
  }

  // БАНШИ: вопль волнами; по жертве бегут трещины, и она разбивается, как стекло.
  async function bansheeCapture(a) {
    const s = a.attacker, v = a.victim, u = a.unit, S = a.size;
    const dir = K.dirSign(a, s, v.x);
    await K.faceDir(a, s, dir);
    // взмывает, раскидывает руки, голова вперёд — вопль
    K.pose(a, s, { armF: { r: 0.7 }, armB: { r: -1.7 }, head: { r: -0.18 }, body: { r: -0.1 } }, 300, 'outBack');
    await a.tween(300, e => { s.z = 8 * u * e; }, 'outQuad');
    const pp = s.puppet;
    const bob = a.layer(() => { s.oy = Math.sin(a.scene.time / 160) * 2 * u; });
    const m0 = K.world(a, s, 0, -0.12, 'head');
    const tx = v.x, ty = v.y - S * 0.1;
    const ang = Math.atan2(ty - m0.y, tx - m0.x), dist = Math.hypot(tx - m0.x, ty - m0.y);
    a.sound('wail');
    v.tint = '#bfefff';
    a.tremble(v, 1500, 2.2);
    const cracks = [];
    for (let i = 0; i < 7; i++) {
      let x = a.rand(-0.03, 0.03), y = a.rand(-0.1, 0.0), an = i / 7 * PI * 2 + a.rand(-0.3, 0.3);
      const pts = [[x, y]];
      for (let k = 0; k < 4; k++) { an += a.rand(-0.6, 0.6); x += Math.cos(an) * 0.06; y += Math.sin(an) * 0.06; pts.push([x, y]); }
      cracks.push(pts);
    }
    let cr = 0;
    const offC = K.attach(a, v, c => {
      if (cr <= 0) return;
      c.lineCap = 'round'; c.lineJoin = 'round';
      for (const [col, w] of [['rgba(20,40,55,0.85)', 0.02], ['#effcff', 0.008]]) {
        c.strokeStyle = col; c.lineWidth = w; c.beginPath();
        for (const pts of cracks) {
          const n = (pts.length - 1) * cr, whole = Math.floor(n);
          c.moveTo(pts[0][0], pts[0][1]);
          for (let k = 1; k <= whole; k++) c.lineTo(pts[k][0], pts[k][1]);
          if (whole < pts.length - 1) { const f = n - whole, p = pts[whole], q = pts[whole + 1]; c.lineTo(p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f); }
        }
        c.stroke();
      }
    });
    for (let i = 0; i < 6; i++) {
      a.effect(650, (ctx, t) => {
        const r = (0.12 + t) * dist;
        ctx.lineCap = 'round';
        ctx.globalAlpha = (1 - t) * 0.9;
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(120,220,255,0.5)'; ctx.lineWidth = 9 * u * (1 - t);
        ctx.beginPath(); ctx.arc(m0.x, m0.y, r, ang - 0.42, ang + 0.42); ctx.stroke();
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = '#e4faff'; ctx.lineWidth = (3.5 - 2 * t) * u;
        ctx.beginPath(); ctx.arc(m0.x, m0.y, r, ang - 0.42, ang + 0.42); ctx.stroke();
      });
      a.tween(150, e => { cr = Math.min(1, cr + 0.012); v.tintAmount = Math.min(0.5, v.tintAmount + 0.012); });
      if (pp) { pp.kick('hair', 0.012); pp.hit(dir > 0 ? PI : 0, 0.35); }
      await a.wait(150);
    }
    await a.tween(300, e => { cr = Math.max(cr, e); });
    await a.wait(120);
    a.sound('shatter');
    a.flash('#e8fbff', 130, 0.35);
    a.impact(v.x, v.y - S * 0.1, { power: 1.6, dir: ang, shake: 6, color: ICE });
    a.decal('ice', a.victimAt.x, a.victimAt.y, { r: 0.4 });
    offC();
    const pieces = a.shatter(v, { grid: 5, force: 360, upward: 160, edge: 'rgba(230,250,255,0.85)' });
    K.pose(a, s, { armF: { r: 0 }, armB: { r: 0 }, head: { r: 0 }, body: { r: 0 } }, 400, 'inOutQuad');
    a.burst(v.x, v.y - S * 0.1, { count: 18, colors: ['#ffffff', ICE, '#dff8ff'], shape: 'shard', speed: 260, size: 3.5, life: 800, gravity: 700, spin: 10, floor: v.y + S * 0.38 });
    await a.wait(250);
    await K.finish(a, { hop: 0, waddle: 0 });
    bob(); s.oy = 0;
    await a.tween(200, e => { s.z = 8 * u * (1 - e); });
    await pieces;
  }

  // КОРОЛЬ-ЛИЧ: вонзает меч в землю — по доске бежит лёд, из-под жертвы вырастают шипы, и она разлетается.
  async function lichCapture(a) {
    const s = a.attacker, v = a.victim, u = a.unit, S = a.size;
    const w = K.wield(a, s, { rest: -0.1, draw: (c, ang) => { c.save(); c.translate(LG[0], LG[1]); c.rotate(ang); W.sword(c, 0.44, FROST); c.restore(); P.hand(c, IRON, LG[0], LG[1], 0.034); } });
    const dir = K.dirSign(a, s, v.x);
    await K.faceDir(a, s, dir);
    a.sound('freeze');
    // меч поднят над головой остриём вниз, вторая рука — к небу
    K.pose(a, s, { armB: { r: -1.9 }, body: { r: 0.1 }, head: { r: 0.15 } }, 420, 'outQuad');
    await a.tween(420, e => { w.set(a.lerp(-0.1, 0.55, e), a.lerp(0, 2.3, e)); s.z = 4 * u * e; }, 'outQuad');
    const DOWN = -2.18;
    a.sound('whoosh');
    K.pose(a, s, { armB: { r: 0.6 }, body: { r: -0.22 }, head: { r: -0.15 }, legF: { r: 0.25 }, legB: { r: -0.2 } }, 130, 'inQuad');
    await a.tween(130, e => { w.set(a.lerp(0.55, DOWN, e), a.lerp(2.3, 0.75, e)); s.z = 4 * u * (1 - e); }, 'inQuad');
    a.sound('crunch');
    // остриё — там, где меч вошёл в землю (у куклы — по кости кисти)
    const p0 = w.pp ? K.world(a, s, ...K.tip(LG[0], LG[1], -0.1, 0.44), 'handF') : K.world(a, s, ...K.tip(LG[0], LG[1], DOWN, 0.44));
    a.impact(p0.x, p0.y, { power: 1, dir: PI / 2, target: null, color: ICE });
    a.burst(p0.x, p0.y, { count: 10, colors: ['#ffffff', ICE], shape: 'shard', speed: 150, size: 3, life: 500, gravity: 600 });
    // ледяная дорожка
    const gy = v.y + S * 0.3;
    const L = Math.hypot(v.x - p0.x, gy - p0.y);
    const n = Math.max(2, Math.floor(L / (S * 0.13)));
    const crystals = [];
    for (let i = 0; i < n; i++) {
      const t = i / n;
      crystals.push({ x: a.lerp(p0.x, v.x, t) + a.rand(-3, 3) * u, y: a.lerp(p0.y, gy, t), k: 0, sh: [0, 1, 2].map(j => ({ dx: (j - 1) * 0.045 * S, h: a.rand(0.07, 0.15) * S, w: a.rand(0.025, 0.04) * S, lean: (j - 1) * 0.35 + a.rand(-0.15, 0.15) })) });
    }
    const spikes = [];
    for (let i = 0; i < 8; i++) spikes.push({ dx: (i - 3.5) * 0.085 * S + a.rand(-3, 3) * u, dy: (i % 2 ? -1 : 1) * 0.04 * S, h: a.rand(0.38, 0.72) * S, w: a.rand(0.05, 0.075) * S, lean: (i - 3.5) * 0.1 + a.rand(-0.1, 0.1) });
    let iceA = 1, spK = 0, block = 0;
    const drawSpikes = (ctx, back) => { for (const sp of spikes) if ((sp.dy < 0) === back) shard(ctx, v.x + sp.dx, gy + sp.dy, sp.h * spK, sp.w, sp.lean, u); };
    const offBack = a.layer(ctx => {
      ctx.globalAlpha = iceA;
      for (const c of crystals) if (c.k > 0) for (const q of c.sh) shard(ctx, c.x + q.dx * c.k, c.y, q.h * c.k, q.w * c.k, q.lean, u);
      if (spK > 0) drawSpikes(ctx, true);
    }, 'under');
    const offFront = a.layer(ctx => {
      ctx.globalAlpha = iceA;
      if (block > 0) {
        ctx.save(); ctx.globalAlpha = iceA * block;
        const x0 = v.x - S * 0.32, y0 = v.y - S * 0.46, w = S * 0.64, h = gy - y0 + S * 0.03;
        ctx.fillStyle = 'rgba(190,235,255,0.35)'; ctx.strokeStyle = 'rgba(235,252,255,0.85)'; ctx.lineWidth = 1.5 * u;
        ctx.beginPath(); ctx.rect(x0, y0, w, h); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2 * u;
        ctx.beginPath(); ctx.moveTo(x0 + w * 0.15, y0 + h * 0.1); ctx.lineTo(x0 + w * 0.05, y0 + h * 0.35); ctx.moveTo(x0 + w * 0.3, y0 + h * 0.06); ctx.lineTo(x0 + w * 0.12, y0 + h * 0.5); ctx.stroke();
        ctx.restore();
      }
      if (spK > 0) drawSpikes(ctx, false);
    });
    a.tremble(v, 900, 1.2);
    for (const c of crystals) {
      a.tween(140, e => { c.k = e; }, 'outBack');
      if (Math.random() < 0.5) a.sound('click');
      await a.wait(Math.max(25, 260 / n));
    }
    // шипы
    a.sound('freeze'); a.sound('crunch');
    a.impact(v.x, gy - S * 0.3, { power: 1.5, dir: -PI / 2, shake: 8, color: ICE });
    a.decal('ice', a.victimAt.x, a.victimAt.y, { r: 0.55 });
    a.flash('#dff6ff', 130, 0.35);
    v.tint = '#bfe8ff';
    await a.tween(200, e => { spK = e; v.tintAmount = 0.6 * e; block = e; v.oy = -4 * u * e; }, 'outBack');
    a.burst(v.x, gy - S * 0.2, { count: 16, colors: ['#ffffff', ICE], shape: 'glow', blend: 'lighter', speed: 120, size: 3, life: 600 });
    await a.wait(380);
    // всё разлетается
    a.sound('shatter');
    a.impact(v.x, v.y - S * 0.15, { power: 1.8, shake: 6, slow: 300, color: ICE });
    block = 0;
    const pieces = a.shatter(v, { grid: 4, force: 340, upward: 260, edge: 'rgba(225,248,255,0.85)' });
    a.burst(v.x, gy - S * 0.25, { count: 26, colors: ['#ffffff', ICE, '#bfe8ff', '#6ab4e0'], shape: 'shard', speed: 300, size: 4, life: 900, gravity: 800, spin: 12, floor: gy + S * 0.06 });
    a.tween(500, e => { iceA = 1 - e; }).then(() => { offBack(); offFront(); });
    K.pose(a, s, { armB: { r: 0 }, body: { r: 0 }, head: { r: 0 }, legF: { r: 0 }, legB: { r: 0 } }, 300, 'inOutQuad');
    await a.tween(300, e => { w.set(a.lerp(DOWN, -0.1, e), a.lerp(0.75, 0, e)); }, 'inOutQuad');
    w.off();
    await K.finish(a, { hop: 3 });
    await pieces;
  }

  K.faction({
    id: 'undead',
    name: 'Нежить',
    trim: '#8a5cd0',
    units: {
      p: {
        name: 'Скелет', scale: 0.88, draw: skeleton,
        rig: { grip: -0.15, scatter: true, bones: { legF: [-0.04, 0.12], legB: [0.04, 0.12], body: [0, 0.11], head: [0, -0.1], armF: [-0.085, -0.065], handF: [SK_G[0], SK_G[1]], armB: [0.085, -0.065] } }
      },
      n: {
        name: 'Рыцарь смерти', draw: deathKnight,
        rig: { grip: 0.25, bones: { mount: [0.12, 0.155], m1: [-0.08, 0.19], m2: [-0.03, 0.2], m3: [0.19, 0.2], m4: [0.24, 0.2], mhead: [0.0, 0.13], body: [0.14, 0.08], head: [0.145, -0.2], armF: [0.21, -0.15], handF: [0.28, 0.03] } }
      },
      b: {
        name: 'Некромант', draw: necromancer,
        rig: { bones: { body: [0, 0.34], head: [0, -0.08], armF: [-0.11, -0.04], handF: [-0.2, 0.045], armB: [0.11, -0.04], handB: [0.175, -0.035] } }
      },
      r: {
        name: 'Склеп', draw: crypt,
        rig: { gait: 'heavy', jiggle: { roof: 0.6, bat1: 1.6, bat2: 1.6 }, bones: { body: [0, 0.34], roof: [0, -0.09], bat1: [0.18, -0.34], bat2: [-0.16, -0.4] } }
      },
      q: {
        name: 'Банши', draw: banshee,
        rig: { gait: 'float', jiggle: { hair: 1.4 }, bones: { body: [0, -0.08], head: [0, -0.1], hair: [0, -0.2], armF: [-0.09, -0.07], armB: [0.09, -0.07] } }
      },
      k: {
        name: 'Король-лич', draw: lichKing,
        rig: { grip: -0.1, bones: { legF: [-0.055, 0.17], legB: [0.055, 0.17], body: [0, 0.15], head: [0, -0.085], armF: [-0.16, -0.05], handF: [LG[0], LG[1]], armB: [0.16, -0.05] } }
      }
    },
    captures: { p: skeletonCapture, n: deathKnightCapture, b: necroCapture, r: cryptCapture, q: bansheeCapture, k: lichCapture }
  });
})(typeof window !== 'undefined' ? window : globalThis);
