/* ==========================================================================
 *  «Заводные жестянки» — общие детали жестяных роботов-игрушек 50-х:
 *  цвета и материалы, пружины, ключ завода, руки-гармошки, клешни, антенны,
 *  надписи-звукоподражания, винтики и звуки. Фракции — в tinpatrol.js и tinmars.js.
 * ========================================================================== */
(function (root) {
  'use strict';
  const LC = root.LC, K = LC.Fantasy;
  const { sh, paint, stroke, glow, PI, OUT } = K;

  const C = {
    // Звёздный патруль
    SILVER: '#d6dde6', SEAM: '#aeb8c4', BLUE: '#2d6cc8', RED: '#d93a33', YEL: '#f5c842', LAMP: '#56d06a',
    GOLD: '#dcae45', DARK: '#3a4150', CREAM: '#f1ead8', GLASS: '#1d2a45', ROD: '#c9d0d8',
    // Марсиане
    MRED: '#c4352d', NAVY: '#27427f', MSIL: '#aab3bd', MGOLD: '#c99a3a', TIRE: '#2b2a31', MGLASS: '#16301f', GREEN: '#8dff6e',
    PINK: '#e98aa8', JAR: '#bfe8d8'
  };
  K.mat([C.SILVER, C.SEAM, C.BLUE, C.RED, C.YEL, C.LAMP, C.DARK, C.CREAM, C.GLASS, C.MGLASS, C.GREEN, C.PINK], 'tin');
  K.mat([C.MRED, C.NAVY, C.MSIL], 'tinworn');
  K.mat([C.GOLD, C.MGOLD], 'metal');
  K.mat(C.TIRE, 'leather');
  const { DARK, ROD, MRED, MSIL, TIRE } = C;

  /* ------------------------------ Детали ------------------------------ */
  /** Путь пружины-зигзага от (x0, y0) до (x1, y1): n витков шириной amp. */
  function coil(q, x0, y0, x1, y1, n, amp) {
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1e-6, nx = -dy / l, ny = dx / l;
    q.moveTo(x0, y0);
    for (let i = 1; i < n * 2; i++) {
      const t = i / (n * 2), sg = i % 2 ? 1 : -1;
      q.lineTo(x0 + dx * t + nx * amp * sg, y0 + dy * t + ny * amp * sg);
    }
    q.lineTo(x1, y1);
  }
  /** Стальная пружина с контуром и бликом; w — толщина проволоки. */
  function drawCoil(c, x0, y0, x1, y1, n, amp, w) {
    stroke(c, OUT, w * 1.9, q => coil(q, x0, y0, x1, y1, n, amp));
    stroke(c, ROD, w, q => coil(q, x0, y0, x1, y1, n, amp));
    stroke(c, 'rgba(255,255,255,0.75)', w * 0.35, q => coil(q, x0, y0 - w * 0.25, x1, y1 - w * 0.25, n, amp));
  }
  /** Звезда: n лучей, R и r — внешний и внутренний радиусы. */
  function star(q, x, y, R, r, n) {
    for (let i = 0; i < n * 2; i++) {
      const an = -PI / 2 + i * PI / n, rr = i % 2 ? r : R;
      i ? q.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr) : q.moveTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr);
    }
    q.closePath();
  }
  /** Шестерёнка с отверстием (рисовать с evenodd). */
  function gear(q, x, y, r, n) {
    for (let i = 0; i < n * 2; i++) {
      const a0 = i / (n * 2) * PI * 2, a1 = (i + 1) / (n * 2) * PI * 2, rr = i % 2 ? r * 0.76 : r;
      const p0 = [x + Math.cos(a0) * rr, y + Math.sin(a0) * rr];
      i ? q.lineTo(p0[0], p0[1]) : q.moveTo(p0[0], p0[1]);
      q.lineTo(x + Math.cos(a1) * rr, y + Math.sin(a1) * rr);
    }
    q.closePath();
    sh.circle(q, x, y, r * 0.3);
  }
  /** Ключ завода сбоку: стержень из спины в точке (x, y) и «бабочка». Ось вращения — (x + 0.059k, y). */
  function windKey(c, x, y, k, col) {
    const bx = x + 0.055 * k;
    paint(c, col, q => sh.rrect(q, x - 0.012, y - 0.009 * k, bx, y + 0.009 * k, 0.006 * k), { lw: 0.011 });
    paint(c, col, q => {
      q.moveTo(bx - 0.008 * k, y);
      q.bezierCurveTo(bx - 0.032 * k, y - 0.02 * k, bx - 0.032 * k, y - 0.07 * k, bx + 0.004 * k, y - 0.07 * k);
      q.bezierCurveTo(bx + 0.04 * k, y - 0.07 * k, bx + 0.04 * k, y - 0.02 * k, bx + 0.016 * k, y);
      q.bezierCurveTo(bx + 0.04 * k, y + 0.02 * k, bx + 0.04 * k, y + 0.07 * k, bx + 0.004 * k, y + 0.07 * k);
      q.bezierCurveTo(bx - 0.032 * k, y + 0.07 * k, bx - 0.032 * k, y + 0.02 * k, bx - 0.008 * k, y);
      q.closePath();
    }, { lw: 0.012 });
    c.fillStyle = 'rgba(40,24,8,0.7)';
    c.beginPath(); sh.circle(c, bx + 0.004 * k, y - 0.042 * k, 0.01 * k); sh.circle(c, bx + 0.004 * k, y + 0.042 * k, 0.01 * k); c.fill();
  }
  /** Гармошка-рука от плеча (x0, y0) до запястья (x1, y1). */
  function bellows(c, col, x0, y0, x1, y1, w, n) {
    K.limb(c, col, w, [x0, y0, x1, y1]);
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, nx = -uy * w * 0.55, ny = ux * w * 0.55;
    const k = K.vis(c, 40, 80);
    for (let i = 1; i < n; i++) {
      const x = x0 + dx * i / n, y = y0 + dy * i / n;
      stroke(c, 'rgba(18,16,30,0.6)', w * 0.16, q => sh.line(q, [x - nx, y - ny, x + nx, y + ny]));
      if (k) { const o = w * 0.15; stroke(c, `rgba(255,255,255,${0.55 * k})`, w * 0.08, q => sh.line(q, [x - nx + ux * o, y - ny + uy * o, x + nx + ux * o, y + ny + uy * o])); }
    }
  }
  /** Клешня на запястье (x, y), пальцы смотрят по направлению ang (0 — вниз). */
  function claw(c, x, y, ang, col, cuff) {
    c.save(); c.translate(x, y); c.rotate(ang || 0);
    for (const sg of [-1, 1]) {
      paint(c, col, q => {
        q.moveTo(sg * 0.013, -0.004);
        q.quadraticCurveTo(sg * 0.038, 0.02, sg * 0.024, 0.052);
        q.quadraticCurveTo(sg * 0.013, 0.043, sg * 0.006, 0.03);
        q.quadraticCurveTo(sg * 0.016, 0.017, sg * 0.003, 0.004);
        q.closePath();
      }, { lw: 0.011 });
    }
    paint(c, cuff, q => sh.circle(q, 0, 0, 0.021), { lw: 0.011 });
    K.rivet(c, 0, 0, 0.0075);
    c.restore();
  }
  /** Антенна от (x0, y0) до (x1, y1) с шариком. */
  function antenna(c, x0, y0, x1, y1, ball, lit) {
    paint(c, DARK, q => sh.circle(q, x0, y0, 0.012), { lw: 0.009, tex: false });
    K.limb(c, ROD, 0.01, [x0, y0, x1, y1]);
    if (lit) glow(c, x1, y1, 0.05, lit, 0.7);
    paint(c, ball, q => sh.circle(q, x1, y1, 0.018), { lw: 0.01 });
  }
  /** Колесо с шиной и колпаком; hub — цвет диска. */
  function wheel(c, x, y, r, hub) {
    paint(c, TIRE, q => sh.circle(q, x, y, r), { lw: 0.012 });
    stroke(c, 'rgba(255,255,255,0.12)', 0.005, q => { for (let i = 0; i < 10; i++) { const an = i * PI / 5; sh.line(q, [x + Math.cos(an) * r * 0.84, y + Math.sin(an) * r * 0.84, x + Math.cos(an) * r * 0.97, y + Math.sin(an) * r * 0.97]); } });
    paint(c, hub || MRED, q => sh.circle(q, x, y, r * 0.6), { lw: 0.009 });
    stroke(c, 'rgba(30,10,8,0.65)', 0.006, q => { for (let i = 0; i < 4; i++) { const an = i * PI / 2 + 0.4; sh.line(q, [x, y, x + Math.cos(an) * r * 0.55, y + Math.sin(an) * r * 0.55]); } });
    paint(c, MSIL, q => sh.circle(q, x, y, r * 0.22), { lw: 0.007, bevel: 0.004 });
  }

  /* ------------------------------- Эффекты ------------------------------- */
  /** Надпись-звукоподражание: выскакивает, поднимается и тает. */
  function pop(a, x, y, key, fallback, col, o) {
    o = o || {};
    const S = a.size, u = a.unit, fs = o.size || 16;
    const text = key && LC.t ? LC.t(key) : fallback;
    a.effect(o.ms || 950, (ctx, t) => {
      const k = t < 0.18 ? a.ease.outBack(t / 0.18) : 1;
      ctx.save();
      ctx.globalAlpha = t > 0.65 ? 1 - (t - 0.65) / 0.35 : 1;
      ctx.translate(x, y - t * S * 0.22); ctx.rotate(-0.12); ctx.scale(k, k);
      ctx.font = `900 ${Math.round(fs * u)}px "Trebuchet MS", "Arial Black", sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      ctx.lineWidth = 4.5 * u * fs / 16; ctx.strokeStyle = '#1b1420'; ctx.strokeText(text, 0, 0);
      ctx.fillStyle = col || '#ffe14a'; ctx.fillText(text, 0, 0);
      ctx.restore();
    }, 'over');
  }
  /** Винтики и шайбы разлетаются по доске. */
  function screws(a, x, y, n) {
    const S = a.size;
    a.burst(x, y, { count: n || 7, colors: ['#c9d0d8', '#9aa3ae', '#dcae45'], shape: 'square', speed: 150, size: 2.4, life: 900, gravity: 800, angle: -PI / 2, spread: 2.2, floor: y + S * 0.1, spin: 12 });
  }
  /** Жертва падает лицом вниз — в сторону fdir (+1 вправо). */
  async function faceDown(a, v, fdir) {
    const S = a.size;
    v.pivotY = 0.4;
    await a.tween(480, e => { v.rot = fdir * PI / 2 * e; }, 'outBounce');
    a.sound('thud'); a.sound('rattle');
    K.dust(a, v.x + fdir * S * 0.28, v.y + S * 0.33, { count: 8 });
    screws(a, v.x + fdir * S * 0.15, v.y + S * 0.26);
  }
  /** Спиральные пружинки и винтики разлетаются из точки (жестянка развалилась). */
  function springBurst(a, x, y, n) {
    const S = a.size, u = a.unit, fl = y + S * 0.3;
    const parts = [];
    for (let i = 0; i < (n || 6); i++) {
      const an = -PI / 2 + a.rand(-1.2, 1.2), sp = a.rand(180, 320) * u;
      parts.push({ x, y, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, rot: a.rand(0, 6), vr: a.rand(-14, 14), k: a.rand(0.7, 1.1), rest: false });
    }
    let last = 0;
    a.effect(1300, (ctx, t, el) => {
      const d = Math.min(0.05, Math.max(0, el - last) / 1000); last = el;
      ctx.globalAlpha = t > 0.7 ? 1 - (t - 0.7) / 0.3 : 1;
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      for (const p of parts) {
        if (!p.rest) {
          p.vy += 1400 * u * d; p.x += p.vx * d; p.y += p.vy * d; p.rot += p.vr * d;
          if (p.y > fl) { p.y = fl; p.vy *= -0.35; p.vx *= 0.6; p.vr *= 0.5; if (Math.abs(p.vy) < 30 * u) p.rest = true; }
        }
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(S * p.k, S * p.k);
        drawCoil(ctx, -0.05, 0, 0.05, 0, 4, 0.02, 0.009);
        ctx.restore();
      }
    }, 'over');
    screws(a, x, y, 6);
  }
  /** Полоса поперёк эллипса (cx, cy, rx, ry) между y0 и y1. */
  function band(q, cx, cy, rx, ry, y0, y1) {
    const a0 = Math.asin((y0 - cy) / ry), a1 = Math.asin((y1 - cy) / ry);
    q.moveTo(cx + Math.cos(a0) * rx, y0);
    q.ellipse(cx, cy, rx, ry, 0, a0, a1);
    q.lineTo(cx - Math.cos(a1) * rx, y1);
    q.ellipse(cx, cy, rx, ry, 0, PI - a1, PI - a0);
    q.closePath();
  }
  /** Юнит улетает без подставки: подставка (и стойка — слой 'rod', если есть) остаётся на клетке.
   *  rod(c) рисует стойку в координатах юнита. set(k) — прозрачность оставленного, done() — вернуть всё юниту. */
  function leavePad(a, s, rod) {
    const pp = s.puppet, S = a.size;
    if (!pp) return { set() {}, done() {} };
    const x = s.x, y = s.y, fac = a.fac, un = fac && fac.units[s.type], fig = (un && un.scale) || 1;
    pp.hide('stand', 'rod');
    let al = 1;
    const off = a.layer(ctx => {
      if (al <= 0.01) return;
      ctx.globalAlpha = al; ctx.translate(x, y); ctx.scale(S, S); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      K.base(ctx, s.color, fac && fac.trim);
      if (rod) { ctx.translate(0, 0.35); ctx.scale(fig, fig); ctx.translate(0, -0.35); rod(ctx); }
    }, 'under');
    return { set(k) { al = k; }, done() { off(); pp.show('stand', 'rod'); } };
  }
  /** Жестяная голова коня, как у шахматного коня: смотрит влево, (x, y) — середина низа шеи,
   *  k — масштаб (при k = 1 высота с ушами 0.255). o.body, o.mane, o.trim, o.bridle, o.stud — цвета. */
  function horse(c, x, y, k, o) {
    o = o || {};
    const body = o.body || C.SILVER, mane = o.mane || C.RED, bridle = o.bridle || C.BLUE;
    c.save(); c.translate(x, y); c.scale(k, k);
    // грива — жестяные зубцы вдоль шеи
    paint(c, mane, q => sh.poly(q, [0.012, -0.212, 0.06, -0.226, 0.052, -0.19, 0.098, -0.192, 0.084, -0.146, 0.124, -0.142, 0.1, -0.098,
      0.13, -0.086, 0.1, -0.048, 0.118, -0.024, 0.078, 0.0, 0.088, -0.1, 0.062, -0.17, 0.03, -0.2]), { lw: 0.012 });
    const head = q => {
      q.moveTo(-0.045, 0); q.quadraticCurveTo(-0.04, -0.035, -0.07, -0.06); q.quadraticCurveTo(-0.1, -0.07, -0.13, -0.068);
      q.quadraticCurveTo(-0.162, -0.07, -0.16, -0.1); q.quadraticCurveTo(-0.154, -0.13, -0.11, -0.156);
      q.quadraticCurveTo(-0.06, -0.19, -0.016, -0.206); q.lineTo(-0.002, -0.258); q.lineTo(0.03, -0.202);
      q.quadraticCurveTo(0.08, -0.17, 0.086, -0.1); q.quadraticCurveTo(0.09, -0.04, 0.075, 0); q.closePath();
    };
    paint(c, body, head);
    if (o.trim) hemOf(c, head, o.trim);
    stroke(c, 'rgba(255,255,255,0.6)', 0.008, q => { q.moveTo(-0.13, -0.14); q.quadraticCurveTo(-0.07, -0.18, -0.02, -0.195); });
    // уздечка с заклёпкой
    const strap = q => { q.moveTo(-0.018, -0.196); q.quadraticCurveTo(-0.05, -0.13, -0.072, -0.07); q.moveTo(-0.155, -0.122); q.quadraticCurveTo(-0.11, -0.105, -0.068, -0.1); };
    stroke(c, OUT, 0.026, strap);
    stroke(c, bridle, 0.014, strap);
    paint(c, o.stud || C.GOLD, q => sh.circle(q, -0.068, -0.1, 0.014), { lw: 0.008 });
    // глаз, ноздря, рот
    paint(c, C.CREAM, q => sh.circle(q, -0.05, -0.155, 0.022), { lw: 0.01, tex: false });
    c.fillStyle = OUT; c.beginPath(); sh.circle(c, -0.056, -0.155, 0.012); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); sh.circle(c, -0.06, -0.161, 0.005); c.fill();
    c.fillStyle = OUT; c.beginPath(); sh.ell(c, -0.142, -0.098, 0.009, 0.006, -0.4); c.fill();
    stroke(c, OUT, 0.007, q => { q.moveTo(-0.158, -0.078); q.quadraticCurveTo(-0.14, -0.074, -0.124, -0.079); });
    c.restore();
  }
  /** Мат жестяному королю: у него кончается завод — ключ на спине крутится всё медленнее и замирает,
   *  робот с лязгом валится, из него сыплются пружинки и винтики, идёт дымок (вместо улетающей души). */
  function mate(a) {
    const S = a.size;
    return LC.Anim.Defaults.mate(a, {
      fall: 'clang',
      windup(a, k) {
        a.sound('winddown');
        const pp = k.puppet;
        if (!pp || !pp.has('key')) return null;
        const ph0 = pp.phase;
        return a.tween(950, e => { pp.phase = ph0 + 16 * e; }, 'outQuad');
      },
      afterlife(a, k, dir) {
        const bx = k.x + dir * S * 0.32, by = k.y + S * 0.2;
        springBurst(a, bx, by, 5);
        a.sound('boing'); a.sound('crackle');
        const puffs = [0, 280, 600].map(ms => a.wait(ms).then(() => {
          a.smoke(k.x + dir * S * 0.62, k.y + S * 0.18, { count: 6, speed: 30, size: 7, colors: ['rgba(70,70,76,0.55)', 'rgba(110,110,118,0.5)'] });
          a.sparks(bx, by - S * 0.05, { count: 6, colors: ['#ffffff', '#bfe6ff', '#ffd24a'], speed: 220, life: 260 });
        }));
        return a.all(puffs, a.wait(1300));
      }
    });
  }
  const hemOf = (c, build, col) => K.hem(c, build, col, 0.007);
  /** Цвет ключа завода у фракции жертвы. */
  const keyCol = a => (a.vfac && a.vfac.keyCol) || C.GOLD;


  /* ------------------------------- Звуки ------------------------------- */
  function defineSounds() {
    const Snd = LC.Sound;
    if (!Snd || !Snd.define) return;
    Snd.define('windup', (c, o, p, h) => { for (let i = 0; i < 9; i++) { h.tone({ f0: 1900 + i * 40, dur: 0.018, gain: 0.07, type: 'square', delay: i * 0.045 }); h.noise({ filter: 'highpass', f0: 4000, dur: 0.015, gain: 0.12, delay: i * 0.045 }); } });
    Snd.define('winddown', (c, o, p, h) => { let d = 0; for (let i = 0; i < 9; i++) { d += 0.05 + i * 0.022; h.tone({ f0: 1700 - i * 110, dur: 0.02, gain: 0.08, type: 'square', delay: d }); } h.tone({ f0: 420, f1: 70, sweep: 1.0, dur: 1.0, gain: 0.05, type: 'sawtooth' }); });
    Snd.define('boing', (c, o, p, h) => { for (let i = 0; i < 4; i++) h.tone({ f0: 160, f1: 560 - i * 70, sweep: 0.08, dur: 0.1, gain: 0.16 / (i + 1), type: 'triangle', delay: i * 0.085 }); });
    Snd.define('clink', (c, o, p, h) => { [2093, 3136, 4186].forEach((f, i) => h.tone({ f0: f, dur: 0.28 - i * 0.06, gain: 0.06, type: 'sine', delay: i * 0.004 })); h.noise({ filter: 'highpass', f0: 5000, dur: 0.04, gain: 0.25 }); });
    Snd.define('hum', (c, o, p, h) => { h.tone({ f0: 98, dur: 0.9, gain: 0.08, type: 'sawtooth', attack: 0.12 }); h.tone({ f0: 196, f1: 210, dur: 0.9, gain: 0.05, type: 'sine', attack: 0.12 }); });
    Snd.define('cork', (c, o, p, h) => { h.noise({ filter: 'bandpass', f0: 900, dur: 0.05, gain: 0.9, q: 2 }); h.tone({ f0: 520, f1: 180, sweep: 0.06, dur: 0.08, gain: 0.25, type: 'sine' }); });
    Snd.define('pew', (c, o, p, h) => { for (let i = 0; i < 3; i++) h.tone({ f0: 1900, f1: 320, sweep: 0.16, dur: 0.17, gain: 0.1, type: 'square', delay: i * 0.13 }); });
    Snd.define('beep', (c, o, p, h) => { h.tone({ f0: 1320, dur: 0.09, gain: 0.08, type: 'square' }); h.tone({ f0: 990, dur: 0.12, gain: 0.08, type: 'square', delay: 0.15 }); });
    Snd.define('rocket', (c, o, p, h) => { h.noise({ f0: 400, f1: 2600, sweep: 0.9, dur: 1.0, gain: 0.6, attack: 0.08 }); h.tone({ f0: 60, f1: 140, sweep: 0.9, dur: 0.9, gain: 0.2, type: 'sawtooth', attack: 0.05 }); });
    Snd.define('saucer', (c, o, p, h) => { for (let i = 0; i < 6; i++) h.tone({ f0: 660 + (i % 2) * 140, f1: 760 + (i % 2) * 60, sweep: 0.14, dur: 0.16, gain: 0.06, type: 'sine', delay: i * 0.14 }); h.tone({ f0: 110, dur: 0.9, gain: 0.05, type: 'triangle', attack: 0.1 }); });
    Snd.define('hypno', (c, o, p, h) => { for (let i = 0; i < 5; i++) h.tone({ f0: 300 + i * 40, f1: 520 + i * 40, sweep: 0.22, dur: 0.24, gain: 0.07, type: 'sine', delay: i * 0.2 }); });
    Snd.define('crush', (c, o, p, h) => { for (let i = 0; i < 7; i++) h.noise({ filter: 'bandpass', f0: 600 + Math.random() * 1400, dur: 0.06, gain: 0.45, q: 3, delay: i * 0.045 + Math.random() * 0.02 }); h.tone({ f0: 140, f1: 60, dur: 0.35, gain: 0.2, type: 'sawtooth' }); });
    Snd.define('stomp', (c, o, p, h) => { h.tone({ f0: 90, f1: 40, dur: 0.25, gain: 0.45 }); h.noise({ f0: 500, f1: 120, dur: 0.18, gain: 0.5 }); });
    Snd.define('bubble', (c, o, p, h) => { for (let i = 0; i < 6; i++) h.tone({ f0: 300 + Math.random() * 300, f1: 900 + Math.random() * 500, sweep: 0.05, dur: 0.06, gain: 0.06, delay: i * 0.07 + Math.random() * 0.03 }); });
    Snd.define('sizzle', (c, o, p, h) => { h.noise({ filter: 'highpass', f0: 3500, dur: 0.9, gain: 0.25, attack: 0.1 }); for (let i = 0; i < 6; i++) h.noise({ filter: 'bandpass', f0: 2500, dur: 0.03, gain: 0.2, q: 4, delay: Math.random() * 0.8 }); });
    Snd.define('tick', (c, o, p, h) => { h.tone({ f0: 1046, dur: 0.11, gain: 0.09, type: 'square' }); h.noise({ filter: 'highpass', f0: 3000, dur: 0.02, gain: 0.15 }); });
    Snd.define('fuse', (c, o, p, h) => { h.noise({ filter: 'highpass', f0: 2500, dur: 1.4, gain: 0.12, attack: 0.05 }); for (let i = 0; i < 10; i++) h.noise({ filter: 'bandpass', f0: 3000 + Math.random() * 2000, dur: 0.02, gain: 0.18, q: 5, delay: Math.random() * 1.3 }); });
    Snd.define('whistle', (c, o, p, h) => { h.tone({ f0: 700, f1: 2300, sweep: 0.95, dur: 0.95, gain: 0.05, type: 'sine', attack: 0.05 }); });
    Snd.define('crackle', (c, o, p, h) => { for (let i = 0; i < 14; i++) h.noise({ filter: 'highpass', f0: 2500 + Math.random() * 3000, dur: 0.025, gain: 0.3, delay: 0.25 + Math.random() * 0.9 }); });
    Snd.define('splat', (c, o, p, h) => { h.noise({ f0: 1400, f1: 200, sweep: 0.15, dur: 0.18, gain: 0.7 }); h.tone({ f0: 180, f1: 70, dur: 0.18, gain: 0.3, type: 'triangle' }); });
  }

  K.Tin = { C, coil, drawCoil, star, gear, windKey, bellows, claw, antenna, wheel, band, pop, screws, faceDown, springBurst, leavePad, keyCol, horse, mate };
  defineSounds();
})(typeof window !== 'undefined' ? window : globalThis);
