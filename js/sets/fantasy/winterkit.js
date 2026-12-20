/* ==========================================================================
 *  «Снеговики против пряничных человечков»: общие детали (LC.Fantasy.Winter).
 *  Цвета и материалы (снег, лёд, глазурь, пряник, карамель), снежки, сосульки,
 *  карамельные трости, глазурь, крошки и укус, приговор при мате, звуки.
 *  Фракции — snowmen.js и gingerbread.js, набор — в sets.js.
 * ========================================================================== */
(function (root) {
  'use strict';
  const LC = root.LC, K = LC.Fantasy;
  const { sh, paint, stroke, PI, OUT, tone, rgba } = K;

  const C = {
    // снеговики
    SNOW: '#f3f8fd', SNOWD: '#dde9f5', ICE: '#bfe2f4', ICEL: '#e2f3fb', ICED: '#8cc0e3', WATER: '#a9d4ef',
    CARROT: '#f0892c', COAL: '#2a2a33', SCARF: '#d3383f', KNIT: '#2f6fb5', WOOL: '#f4efe4', TWIG: '#6c4631',
    GOLD: '#f1c232', BUCKET: '#a3acb6', SLED: '#c23a2c', RUNNER: '#a9b3bd', STRAW: '#e6c25c', HANDLE: '#8b6b3b',
    COAT: '#c9302c', FUR: '#fbfaf6', CAPE: '#9fcbe8', DOOR: '#3f6fa8',
    // пряничные человечки
    GB: '#b9743a', GBD: '#94582a', CRUMB: '#e3b27a', ICING: '#fff9ee', CANDY: '#fdfbf7', CANDYG: '#38a35c',
    PINK: '#f39bb9', CRED: '#e2313f', CHOC: '#6c3c22', CARAMEL: '#f7a935', YEL: '#ffd46b', MINT: '#86dcbc',
    ROYAL: '#b3202c', VIOLET: '#8a55c8'
  };
  K.mat([C.SNOW, C.SNOWD], 'snow');
  K.mat([C.ICE, C.ICEL, C.ICED, C.WATER], 'ice');
  K.mat([C.ICING], 'icing');
  K.mat([C.GB, C.GBD], 'cookie');
  K.mat([C.CANDY, C.CANDYG, C.PINK, C.CRED, C.CARAMEL, C.YEL, C.MINT, C.VIOLET], 'candy');
  K.mat([C.GOLD, C.BUCKET, C.RUNNER], 'metal');
  K.mat([C.SCARF, C.KNIT, C.WOOL, C.COAT, C.CAPE, C.ROYAL], 'cloth');
  K.mat(C.FUR, 'fur');
  K.mat([C.TWIG, C.HANDLE], 'wood');
  K.mat([C.CHOC, C.SLED, C.DOOR], 'varnish');
  K.mat(C.STRAW, 'hair');
  K.mat([C.COAL, C.CARROT], 'plain');

  /* ------------------------------ Детали ------------------------------ */
  /** Снежный ком. */
  function ball(c, x, y, r, o) { paint(c, C.SNOW, q => sh.ell(q, x, y, r, r * 0.95), o); }
  /** Уголёк. */
  function coal(c, x, y, r) { paint(c, C.COAL, q => sh.circle(q, x, y, r), { lw: Math.min(0.01, r * 0.7), bevel: r * 0.5, tex: false }); }
  /** Лицо снеговика на коме (hx, hy, r), смотрит влево: глаза-угольки и улыбка (нос — carrot, отдельно). */
  function snowFace(c, hx, hy, r, o) {
    o = o || {};
    const er = Math.max(0.008, r * 0.12);
    coal(c, hx - r * 0.5, hy - r * 0.2, er);
    coal(c, hx + r * 0.08, hy - r * 0.2, er);
    if (o.lashes) stroke(c, C.COAL, 0.006, q => { for (const x of [hx - r * 0.5, hx + r * 0.08]) { q.moveTo(x - er * 0.6, hy - r * 0.2 - er); q.lineTo(x - er * 1.4, hy - r * 0.2 - er * 2); q.moveTo(x + er * 0.4, hy - r * 0.2 - er); q.lineTo(x + er * 0.9, hy - r * 0.2 - er * 2.1); } });
    if (o.blush) for (const x of [hx - r * 0.68, hx + r * 0.32]) K.blush(c, x, hy + r * 0.18, r * 0.24, '#ff8aa0', 0.55);
    const n = o.teeth || 5, sp = r * 0.17, mx = hx - r * 0.2, my = hy + r * 0.5;
    for (let i = 0; i < n; i++) { const d = i - (n - 1) / 2; coal(c, mx + d * sp, my - d * d * r * 0.035, er * 0.6); }
  }
  /** Морковка носом влево: основание (x, y), длина len, толщина w, наклон ang. */
  function carrot(c, x, y, len, w, ang) {
    c.save(); c.translate(x, y); if (ang) c.rotate(ang);
    paint(c, C.CARROT, q => { q.moveTo(0.004, -w); q.quadraticCurveTo(-len * 0.45, -w * 0.8, -len, 0.002); q.quadraticCurveTo(-len * 0.45, w * 0.8, 0.004, w); q.closePath(); }, { lw: 0.011 });
    stroke(c, rgba(tone(C.CARROT, -0.55), 0.75), Math.max(0.003, w * 0.18), q => { for (const k of [0.28, 0.52, 0.74]) { q.moveTo(-len * k, -w * (1 - k) * 0.7); q.lineTo(-len * k + w * 0.25, -w * (1 - k) * 0.1); } });
    c.restore();
  }
  /** Ветка-рука от плеча (x0, y0) к кисти (x1, y1): с сучком и пальцами-прутиками. */
  function twig(c, x0, y0, x1, y1, w) {
    w = w || 0.017;
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
    const mx = x0 + dx * 0.55, my = y0 + dy * 0.55, up = uy < 0.3 ? -1 : 1;
    K.limb(c, C.TWIG, w * 0.6, [mx, my, mx + ux * 0.035 + uy * 0.03 * up, my + uy * 0.035 - Math.abs(ux) * 0.04]);
    K.limb(c, C.TWIG, w * 0.55, [x1, y1, x1 + ux * 0.035 + uy * 0.024, y1 + uy * 0.035 - ux * 0.024]);
    K.limb(c, C.TWIG, w * 0.55, [x1, y1, x1 + ux * 0.035 - uy * 0.024, y1 + uy * 0.035 + ux * 0.024]);
    K.limb(c, C.TWIG, w, [x0, y0, x1, y1]);
  }
  /** Снежинка из трёх палочек с веточками. */
  function flake(c, x, y, r, col, w) {
    w = w || Math.max(0.006, r * 0.16);
    const b = q => {
      for (let i = 0; i < 3; i++) {
        const an = i * PI / 3 + PI / 2, dx = Math.cos(an) * r, dy = Math.sin(an) * r;
        q.moveTo(x - dx, y - dy); q.lineTo(x + dx, y + dy);
        for (const s of [-1, 1]) {
          const bx = x + s * dx * 0.58, by = y + s * dy * 0.58, out = an + (s > 0 ? 0 : PI);
          for (const t of [-1, 1]) { q.moveTo(bx, by); q.lineTo(bx + Math.cos(out + t * 0.75) * r * 0.36, by + Math.sin(out + t * 0.75) * r * 0.36); }
        }
      }
    };
    stroke(c, OUT, w + K.olw(c, K.LW) * 1.3, b);
    stroke(c, col || C.ICEL, w, b);
  }
  /** Сосулька (путь): основание шириной w на y, остриём вниз на длину h. */
  function icicle(q, x, y, w, h) {
    q.moveTo(x - w / 2, y); q.quadraticCurveTo(x - w * 0.22, y + h * 0.55, x, y + h);
    q.quadraticCurveTo(x + w * 0.22, y + h * 0.55, x + w / 2, y); q.closePath();
  }
  /** Ряд сосулек под карнизом от x0 до x1 на высоте y. */
  function icicles(c, x0, x1, y, n, h, col) {
    const w = (x1 - x0) / n;
    paint(c, col || C.ICE, q => { for (let i = 0; i < n; i++) icicle(q, x0 + w * (i + 0.5), y, w * 0.8, h * (0.55 + 0.45 * ((i * 7 + 3) % 5) / 4)); }, { lw: 0.009, bevel: 0.006 });
  }
  /** Карамельная трость: стоит в (x, y0), прямая до y1, крючок радиуса r в сторону sg (−1 — влево). */
  function cane(c, x, y0, y1, r, sg, w) {
    w = w || 0.024;
    const b = q => {
      q.moveTo(x, y0); q.lineTo(x, y1);
      if (sg > 0) q.arc(x + r, y1, r, PI, 0, false); else q.arc(x - r, y1, r, 0, PI, true);
      q.lineTo(x + 2 * r * sg, y1 + r * 0.45);
    };
    stroke(c, OUT, w + K.olw(c, K.LW) * 1.6, b);
    stroke(c, C.CANDY, w, b);
    c.save(); c.setLineDash([w * 1.05, w * 1.05]); stroke(c, C.CRED, w * 0.98, b); c.restore();
    c.save(); c.translate(-w * 0.18, -w * 0.12); stroke(c, 'rgba(255,255,255,0.65)', w * 0.22, b); c.restore();
  }
  /** Волнистая полоска глазури от (x0, y0) к (x1, y1): amp — размах, n — число волн. */
  function squiggle(c, x0, y0, x1, y1, amp, n, w, col) {
    const L = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / L, ny = (x1 - x0) / L, m = Math.max(8, n * 10);
    const b = q => { for (let i = 0; i <= m; i++) { const t = i / m, s = Math.sin(t * n * PI * 2) * amp, x = x0 + (x1 - x0) * t + nx * s, y = y0 + (y1 - y0) * t + ny * s; i ? q.lineTo(x, y) : q.moveTo(x, y); } };
    c.save(); c.translate(0.003, 0.004); stroke(c, 'rgba(70,30,8,0.35)', w * 1.1, b); c.restore();
    stroke(c, col || C.ICING, w, b);
  }
  /** Дуга глазури (центр, радиус, углы). */
  function icingArc(c, x, y, r, a0, a1, w, col) {
    const b = q => q.arc(x, y, r, a0, a1);
    c.save(); c.translate(0.003, 0.004); stroke(c, 'rgba(70,30,8,0.35)', w * 1.1, b); c.restore();
    stroke(c, col || C.ICING, w, b);
  }
  /** Драже / пуговка. */
  function drop(c, x, y, r, col) { paint(c, col, q => sh.circle(q, x, y, r), { lw: Math.min(0.009, r * 0.6), bevel: r * 0.45, tex: false }); }
  /** Звёздочка (путь). */
  function star(q, x, y, r1, r2, n) {
    for (let i = 0; i < n * 2; i++) { const an = -PI / 2 + i * PI / n, r = i % 2 ? r2 : r1; i ? q.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r) : q.moveTo(x + Math.cos(an) * r, y + Math.sin(an) * r); }
    q.closePath();
  }
  /** Голова коня, смотрит влево: (x, y) — середина низа шеи, k — масштаб (высота с ушами 0.26·k).
   *  o.body — цвет, o.mane — грива, o.icing — обводка глазурью, o.eye, o.bridle — уздечка. */
  function horseHead(c, x, y, k, o) {
    o = o || {};
    c.save(); c.translate(x, y); c.scale(k, k);
    // грива — бугорки вдоль шеи
    if (o.mane) paint(c, o.mane, q => { for (let i = 0; i < 6; i++) { const t = i / 5; sh.circle(q, 0.02 + t * 0.07 + Math.sin(t * PI) * 0.018, -0.2 + t * 0.19, 0.03 - t * 0.006); } }, { lw: 0.012 });
    const head = q => {
      q.moveTo(-0.045, 0); q.quadraticCurveTo(-0.04, -0.035, -0.07, -0.06); q.quadraticCurveTo(-0.1, -0.07, -0.13, -0.068);
      q.quadraticCurveTo(-0.162, -0.07, -0.16, -0.1); q.quadraticCurveTo(-0.154, -0.13, -0.11, -0.156);
      q.quadraticCurveTo(-0.06, -0.19, -0.016, -0.206); q.lineTo(-0.002, -0.258); q.lineTo(0.03, -0.202);
      q.quadraticCurveTo(0.08, -0.17, 0.086, -0.1); q.quadraticCurveTo(0.09, -0.04, 0.075, 0); q.closePath();
    };
    paint(c, o.body || C.GB, head);
    if (o.icing) {
      c.save(); c.beginPath(); head(c); c.clip();
      stroke(c, o.icing, 0.012, q => { q.moveTo(-0.15, -0.105); q.quadraticCurveTo(-0.12, -0.15, -0.06, -0.18); q.quadraticCurveTo(-0.02, -0.2, 0.0, -0.205); });
      c.restore();
      squiggle(c, -0.03, -0.02, 0.06, -0.02, 0.008, 3, 0.009, o.icing);
    }
    if (o.bridle) {
      const strap = q => { q.moveTo(-0.018, -0.196); q.quadraticCurveTo(-0.05, -0.13, -0.072, -0.07); q.moveTo(-0.155, -0.122); q.quadraticCurveTo(-0.11, -0.105, -0.068, -0.1); };
      stroke(c, OUT, 0.026, strap); stroke(c, o.bridle, 0.014, strap);
      drop(c, -0.068, -0.1, 0.013, C.GOLD);
    }
    // глаз и ноздря
    paint(c, o.eye || C.ICING, q => sh.circle(q, -0.05, -0.155, 0.02), { lw: 0.009, tex: false });
    c.fillStyle = OUT; c.beginPath(); sh.circle(c, -0.056, -0.154, 0.01); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); sh.circle(c, -0.059, -0.158, 0.004); c.fill();
    c.fillStyle = rgba(tone(o.body || C.GB, -0.65), 0.9); c.beginPath(); sh.ell(c, -0.142, -0.092, 0.009, 0.006); c.fill();
    c.restore();
  }
  /** Ведро-корона короля снеговиков: (0, 0) — середина обода, ведро вверх дном, на нём крест. */
  function bucketCrown(c, w, h) {
    const top = -h;
    paint(c, C.BUCKET, q => { q.moveTo(-w, 0); q.lineTo(-w * 0.78, top); q.quadraticCurveTo(0, top - 0.012, w * 0.78, top); q.lineTo(w, 0); q.quadraticCurveTo(0, 0.02, -w, 0); q.closePath(); }, { lw: 0.013 });
    stroke(c, 'rgba(60,66,78,0.5)', 0.005, q => { for (const t of [0.35, 0.65]) { q.moveTo(-w + (w * 0.22) * t, -h * t); q.quadraticCurveTo(0, -h * t + 0.008, w - (w * 0.22) * t, -h * t); } });
    // золотой венец по ободу
    paint(c, C.GOLD, q => {
      q.moveTo(-w * 1.04, 0.012);
      const n = 4;
      for (let i = 0; i <= n; i++) { const x = -w * 1.04 + 2.08 * w * i / n; q.lineTo(x, -h * 0.42); if (i < n) q.lineTo(x + 1.04 * w / n, -h * 0.2); }
      q.lineTo(w * 1.04, 0.012); q.quadraticCurveTo(0, 0.03, -w * 1.04, 0.012); q.closePath();
    }, { lw: 0.011 });
    drop(c, 0, -h * 0.12, 0.012, C.CRED);
    K.part.cross(c, C.GOLD, 0, top - 0.004, h * 0.95, C.ICE);
  }

  /* --------------------------- Для анимаций --------------------------- */
  const facOfSprite = (a, s) => (s === a.victim ? a.vfac : a.fac) || a.fac;
  const unitOf = (a, s) => { const f = facOfSprite(a, s); return f && f.units[s.type]; };
  /** Пряник ли это (крошится, от него откусывают). */
  const isCookie = (a, s) => { const f = facOfSprite(a, s); return !!(f && f.cookie); };
  /** Снеговик ли это (рассыпается снегом, тает). */
  const isSnow = (a, s) => { const f = facOfSprite(a, s); return !!(f && f.snowy); };

  /** Надпись-звук («Хрум!», «Шмяк!»). o.at — спрайт, над которым она стоит (тогда (x, y) — без поправки на объём). */
  function pop(a, x, y, key, fallback, col, o) {
    o = o || {};
    const S = a.size, u = a.unit, fs = o.size || 16;
    y = Math.max(y, S * 0.45);   // у верхнего края доски надпись не уходит за край
    const text = key && LC.t ? LC.t(key) : fallback;
    a.effect(o.ms || 950, (ctx, t) => {
      const k = t < 0.18 ? a.ease.outBack(t / 0.18) : 1;
      ctx.save();
      ctx.globalAlpha = t > 0.65 ? 1 - (t - 0.65) / 0.35 : 1;
      ctx.translate(x, y - t * S * 0.22); ctx.rotate(-0.12); ctx.scale(k, k);
      ctx.font = `900 ${Math.round(fs * u)}px "Trebuchet MS", "Arial Black", sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      ctx.lineWidth = 4.5 * u * fs / 16; ctx.strokeStyle = '#1b2433'; ctx.strokeText(text, 0, 0);
      ctx.fillStyle = col || '#ffffff'; ctx.fillText(text, 0, 0);
      ctx.restore();
    }, 'over', o.at);
  }
  /** Снежные брызги. */
  function snowBurst(a, x, y, o) {
    o = o || {};
    a.burst(x, y, Object.assign({ count: 16, colors: ['#ffffff', '#eef6ff', '#d6e8f8'], shape: 'circle', speed: 190, size: 3, life: 750, gravity: 450, drag: 0.6, floor: y + a.size * 0.3 }, o));
    a.smoke(x, y, { count: o.puff || 6, speed: 40, size: 9, colors: ['rgba(248,252,255,0.8)', 'rgba(215,232,248,0.7)'], gravity: -10 });
  }
  /** Снежная пыль у ног. */
  function snowDust(a, x, y, o) { return a.smoke(x, y, Object.assign({ count: 8, speed: 45, size: 7, colors: ['rgba(248,252,255,0.75)', 'rgba(205,225,245,0.65)'] }, o)); }
  /** Пряничные крошки. */
  function crumbs(a, x, y, o) {
    return a.burst(x, y, Object.assign({ count: 14, colors: [C.GB, C.GBD, C.CRUMB, '#7a4520'], shape: 'square', speed: 170, size: 2.6, life: 1100, gravity: 760, spin: 10, angle: -PI / 2, spread: 2.6, floor: y + a.size * 0.25, bounce: 0.3 }, o));
  }
  /** Ледяные осколки. */
  function iceShards(a, x, y, o) {
    return a.burst(x, y, Object.assign({ count: 14, colors: ['#ffffff', C.ICEL, C.ICE, '#d8f0ff'], shape: 'shard', speed: 230, size: 4, life: 900, gravity: 700, spin: 9, angle: -PI / 2, spread: 2.8, floor: y + a.size * 0.3, bounce: 0.3 }, o));
  }
  /** Сахарная посыпка. */
  function sprinkles(a, x, y, o) {
    return a.burst(x, y, Object.assign({ count: 18, colors: [C.CRED, C.CANDYG, C.YEL, C.PINK, '#5aa0e8', '#ffffff'], shape: 'square', speed: 150, size: 2.2, life: 1000, gravity: 520, spin: 12, floor: y + a.size * 0.3, bounce: 0.35 }, o));
  }

  /** Слой в системе рисунка спрайта s (как K.attach, но рисуется и у невидимого спрайта). o.fig — масштаб юнита. */
  function unitLayer(a, s, fn, o) {
    o = o || {};
    const fig = o.fig || 1;
    return a.layer(ctx => {
      const S = a.size, size = S * s.scale;
      ctx.translate(s.x + s.ox, s.y - s.z + s.oy + s.pivotY * size);
      if (s.rot) ctx.rotate(s.rot);
      ctx.scale((o.flat ? 1 : s.sx) * s.scale, (o.flat ? 1 : s.sy) * s.scale);
      ctx.translate(0, -s.pivotY * S);
      ctx.scale(S, S);
      if (fig !== 1) { ctx.translate(0, 0.35); ctx.scale(fig, fig); ctx.translate(0, -0.35); }
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      fn(ctx);
    }, o.layer || 'over', s);
  }

  /** Предмет летит по дуге из from в to (точки доски); h — высота дуги в клетках;
   *  draw(ctx, t) рисует его в (0, 0), повёрнутым по полёту (o.spin — вращение вместо этого). */
  function fly(a, from, to, o) {
    o = o || {};
    const h = (o.h === undefined ? 0.5 : o.h) * a.size, p = { x: from.x, y: from.y, ang: o.ang0 || 0, t: 0 };
    const off = a.layer(ctx => { ctx.translate(p.x, p.y); ctx.rotate(p.ang); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; o.draw(ctx, p.t); }, o.layer || 'over');
    let px = from.x, py = from.y;
    return a.tween(o.ms || 450, (e, t) => {
      p.t = t;
      p.x = a.lerp(from.x, to.x, e); p.y = a.lerp(from.y, to.y, e) - 4 * h * e * (1 - e);
      if (o.spin) p.ang = (o.ang0 || 0) + o.spin * t;
      else if (Math.hypot(p.x - px, p.y - py) > 0.01) p.ang = Math.atan2(p.y - py, p.x - px);
      px = p.x; py = p.y;
      if (o.trail && Math.random() < o.trail) o.onTrail(p);
    }, o.ease || 'linear').then(() => { if (o.keep) return off; off(); return null; });
  }
  /** Снежок в полёте (рисуется в (0, 0)), r — радиус в клетках. */
  function snowball(a, r) { const S = a.size; return ctx => { ctx.scale(S, S); paint(ctx, C.SNOW, q => sh.circle(q, 0, 0, r), { lw: 0.012 }); }; }

  /** Картинка спрайта с откушенным краем: укус в точке рисунка (ux, uy), радиус r (в клетках). */
  function bitten(a, s, ux, uy, r) {
    const src = a.scene.spriteImage(s, true);
    const W = src.width, H = src.height, ext = 1 + 2 * (s.pad || 0);
    const un = unitOf(a, s), fig = (un && un.scale) || 1, k = W / ext;
    const px = W / 2 + ux * fig * k, py = H / 2 + ((uy - 0.35) * fig + 0.35) * k, R = r * fig * k;
    const cut = (img, only) => {
      const cv = document.createElement('canvas');
      cv.width = W; cv.height = H;
      const g = cv.getContext('2d');
      g.drawImage(img, 0, 0, W, H);
      biteHoles(g, px, py, R, Math.max(1.2, k * 0.012), only);
      return cv;
    };
    const cv = cut(src), mf = s.image ? s.image._mat : s.puppet ? () => s.puppet.matFrame() : src._mat;
    const sm = mf && mf(), mc = sm ? cut(sm, true) : null;   // карта материалов с тем же вырезом (WebGL)
    cv._mat = () => mc;
    return cv;
  }
  /** Вырезать укус (зубчатый круг) на холсте g и обвести край мякишем и корочкой (only — только вырезать). */
  function biteHoles(g, px, py, R, lw, only) {
    const holes = [[px, py, R * 0.72]];
    for (let i = 0; i < 7; i++) { const an = i / 7 * PI * 2; holes.push([px + Math.cos(an) * R * 0.66, py + Math.sin(an) * R * 0.66, R * 0.36]); }
    const path = () => { g.beginPath(); for (const [x, y, rr] of holes) { g.moveTo(x + rr, y); g.arc(x, y, rr, 0, PI * 2); } };
    g.save();
    g.globalCompositeOperation = 'destination-out';
    path(); g.fillStyle = '#000'; g.fill();
    if (!only) {
      // обводятся все круги, но внутри вырез уже пустой — краска ложится только по краю
      g.globalCompositeOperation = 'source-atop';
      path(); g.lineWidth = R * 0.42; g.strokeStyle = C.CRUMB; g.stroke();
      g.lineWidth = lw * 2; g.strokeStyle = OUT; g.stroke();
    }
    g.restore();
  }
  /** Откусить: картинка с укусом, хруст, крошки, «Хрум!». side — с какой стороны кусают на экране (+1 — справа). */
  function bite(a, v, side, o) {
    o = o || {};
    const S = a.size, un = unitOf(a, v), at = (un && un.bite) || [0.12, -0.2, 0.1];
    const ls = side * (v.sx < 0 ? -1 : 1);
    v.image = bitten(a, v, at[0] * ls, at[1], at[2]);
    const p = K.world(a, v, at[0] * ls * 0.8, at[1]);
    a.sound('chomp'); a.sound('crunch');
    crumbs(a, p.x, p.y, { floor: v.y + S * 0.33, count: o.count || 16 });
    pop(a, v.x + side * S * 0.2, v.y - S * 0.45, 'fx.chomp', 'Хрум!', '#ffe2a8', { at: v });
    a.impact(p.x, p.y, { power: o.power || 0.8, dir: side > 0 ? PI : 0, target: v });
    return p;
  }

  /** Жертва падает (как K.knockBack, но в снег): пряник крошится, у снеговика слетают шапка и нос. */
  async function topple(a, v, dir, o) {
    o = o || {};
    const S = a.size;
    if (v.puppet && !v.image) { v.puppet.drop(isSnow(a, v) ? ['weapon', 'shield', 'hat', 'nose'] : ['weapon', 'shield'], dir); v.puppet.fall(dir, o.ms || 560); }
    v.pivotY = 0.4;
    const x0 = v.x, dist = (o.dist === undefined ? 0.3 : o.dist) * S, t0 = v.tintAmount || 0, r0 = v.rot || 0;
    await a.tween(o.ms || 560, (e, t) => {
      v.x = x0 + dir * dist * a.ease.outQuad(t);
      v.rot = r0 + (dir * PI / 2 - r0) * e;
      if (!o.keepTint) v.tintAmount = t0 * (1 - t);
    }, 'outBounce');
    a.sound('thud');
    const fx = v.x + dir * S * 0.25, fy = v.y + S * 0.33;
    snowDust(a, fx, fy, { count: 7 });
    if (isCookie(a, v)) crumbs(a, fx, fy - S * 0.05, { count: 8, speed: 110 });
    if (o.stay) return;
    await a.wait(o.hold || 140);
    if (isSnow(a, v) && !o.fade) return crumbleSnow(a, v);
    await a.animate(v, { alpha: 0 }, o.fade || 320);
  }
  /** Снеговик рассыпается снегом. */
  function crumbleSnow(a, v, o) {
    const S = a.size;
    a.sound('crumble');
    snowDust(a, v.x, v.y + S * 0.15, { count: 10 });
    return a.dissolve(v, Object.assign({ colors: ['#ffffff', '#eef5fc', '#d9e8f6', '#c4dcf1'], shape: 'circle', speed: 40, spread: 1.4, gravity: 420, life: 900, sweep: 'down', sweepMs: 380, step: 2.6, drag: 0.4, floor: v.y + S * 0.34 }, o));
  }
  /** Снеговик тает: оседает в лужицу (кукла поникает), над ним пар. */
  async function melt(a, v, o) {
    o = o || {};
    const S = a.size, u = a.unit, sx0 = v.sx, vp = v.puppet;
    if (vp) { vp.drop(['weapon'], o.dir); vp.to({ head: { r: 0.4 }, armF: { r: -0.9 }, armB: { r: 0.9 }, hat: { r: -0.5 } }, 600, 'inOutSine'); }
    v.pivotY = 0.38;
    v.tint = o.tint || '#bfe2f4';
    a.sound('melt');
    await a.tween(o.ms || 1200, (e, t) => {
      const m = a.ease.inQuad(t);
      v.sy = 1 - 0.85 * m; v.sx = sx0 * (1 + 0.45 * m);
      v.tintAmount = 0.45 * e;
      if (Math.random() < 0.35) a.smoke(v.x + a.rand(-0.15, 0.15) * S, v.y - S * 0.25 * (1 - m), { count: 1, size: 6, speed: 22, colors: ['rgba(240,248,255,0.55)'] });
      if (Math.random() < 0.45) a.emit({ x: v.x + a.rand(-0.22, 0.22) * S, y: v.y + S * 0.05, vy: a.rand(20, 70) * u, gravity: 500 * u, size: a.rand(1.4, 2.4) * u, color: a.pick(['#bfe2f4', '#e2f3fb', '#ffffff']), life: 500, floor: v.y + S * 0.36 });
    }, 'linear');
    a.decal('puddle', a.victimAt.x, a.victimAt.y, { color: o.puddle || '#a9d4ef', r: 0.38 });
    a.sound('drip');
    await a.animate(v, { alpha: 0 }, 360);
  }

  /** Приговор перед матом: шахующие фигуры разгораются (o.glow), к королю тянется поток частиц
   *  (o.particle(c) для каждой шахующей c), у короля стучит сердце. Возвращает { chk, fade() }. */
  async function verdict(a, k, o) {
    const S = a.size, u = a.unit;
    const chk = a.checkers && a.checkers.length ? a.checkers : (a.attacker ? [a.attacker] : []);
    a.focus([k].concat(chk), { zoom: 1.9, margin: { t: 2.1, b: 0.8, l: 1.1, r: 1.1 } });
    for (const c of chk) { c.glow = o.glow; c.glowSize = 0; }
    const beat = () => a.tween(170, (e, t) => { k.scale = 1 + 0.05 * Math.sin(PI * t); }, 'linear');
    const heart = () => { a.sound('heartbeat'); a.ring(k.x, k.y + S * 0.33, { to: 36, color: o.ring || '#ff3b2a', flat: true, alpha: 0.7, layer: 'under' }); return beat().then(() => a.wait(40)).then(beat); };
    let on = true;
    (async () => { while (on) { for (const c of chk) o.particle(c); await a.wait(40); } })();
    await a.all(
      a.tween(1000, (e, t) => {
        for (const c of chk) c.glowSize = 16 * u * Math.min(1, t * 2.5);
        k.ox = Math.sin(t * 1000 * 0.12) * (0.3 + 2.2 * t * t) * u;
      }, 'linear'),
      heart().then(() => a.wait(180)).then(heart),
      o.pose || null
    );
    on = false;
    k.ox = 0; k.scale = 1;
    const fade = () => a.tween(420, e => { for (const c of chk) c.glowSize = 16 * u * (1 - e); })
      .then(() => { for (const c of chk) { c.glow = null; c.glowSize = 0; } });
    return { chk, fade };
  }

  /* ------------------------------- Звуки ------------------------------- */
  function defineSounds() {
    const Snd = LC.Sound;
    if (!Snd || !Snd.define) return;
    Snd.define('snowthrow', (c, o, p, h) => { h.noise({ filter: 'bandpass', f0: 1400, f1: 500, sweep: 0.2, dur: 0.2, gain: 0.35, q: 1.5 }); });
    Snd.define('snowhit', (c, o, p, h) => { h.tone({ f0: 150, f1: 70, dur: 0.12, gain: 0.35 }); h.noise({ f0: 1400, f1: 500, sweep: 0.15, dur: 0.18, gain: 0.7 }); for (let i = 0; i < 4; i++) h.noise({ filter: 'bandpass', f0: 2400, dur: 0.02, gain: 0.2, q: 2, delay: 0.03 + Math.random() * 0.12 }); });
    Snd.define('jingle', (c, o, p, h) => { for (let i = 0; i < 10; i++) { const f = 2200 + Math.random() * 1400; h.tone({ f0: f, dur: 0.22, gain: 0.04, type: 'triangle', delay: i * 0.07 + Math.random() * 0.03 }); h.tone({ f0: f * 1.5, dur: 0.12, gain: 0.015, delay: i * 0.07 }); } });
    Snd.define('icicle', (c, o, p, h) => { [2637, 3136, 3520, 4186].forEach((f, i) => h.tone({ f0: f, dur: 0.5 - i * 0.08, gain: 0.05, type: 'sine', delay: i * 0.03 })); h.noise({ filter: 'highpass', f0: 4500, dur: 0.12, gain: 0.3 }); });
    Snd.define('icecrack', (c, o, p, h) => { for (let i = 0; i < 6; i++) h.noise({ filter: 'bandpass', f0: 2500 + Math.random() * 2500, dur: 0.025, gain: 0.35, q: 3, delay: i * 0.04 + Math.random() * 0.02 }); h.tone({ f0: 1800, f1: 900, dur: 0.15, gain: 0.04, type: 'triangle' }); });
    Snd.define('chomp', (c, o, p, h) => { h.tone({ f0: 230, f1: 110, dur: 0.09, gain: 0.3, type: 'triangle' }); h.noise({ filter: 'bandpass', f0: 900, dur: 0.12, gain: 0.8, q: 1.2 }); });
    Snd.define('squirt', (c, o, p, h) => { h.noise({ filter: 'bandpass', f0: 500, f1: 1600, sweep: 0.5, dur: 0.55, gain: 0.35, q: 2, attack: 0.04 }); h.tone({ f0: 280, f1: 460, sweep: 0.5, dur: 0.5, gain: 0.05, type: 'triangle', attack: 0.05 }); });
    Snd.define('drip', (c, o, p, h) => { for (let i = 0; i < 3; i++) h.tone({ f0: 800 + i * 150, f1: 1500 + i * 200, sweep: 0.05, dur: 0.07, gain: 0.12, delay: i * 0.16 + Math.random() * 0.05 }); });
    Snd.define('melt', (c, o, p, h) => { h.noise({ filter: 'highpass', f0: 3200, dur: 1.1, gain: 0.12, attack: 0.25 }); for (let i = 0; i < 5; i++) h.tone({ f0: 900 + Math.random() * 500, f1: 1600, sweep: 0.05, dur: 0.06, gain: 0.08, delay: 0.2 + i * 0.2 + Math.random() * 0.08 }); });
    Snd.define('sweep', (c, o, p, h) => { for (let i = 0; i < 2; i++) h.noise({ filter: 'bandpass', f0: 2600, f1: 1200, sweep: 0.25, dur: 0.25, gain: 0.35, q: 0.8, attack: 0.06, delay: i * 0.3 }); });
    Snd.define('plop', (c, o, p, h) => { h.tone({ f0: 260, f1: 620, sweep: 0.08, dur: 0.12, gain: 0.25 }); h.noise({ filter: 'lowpass', f0: 500, dur: 0.08, gain: 0.4 }); });
    Snd.define('cannon', (c, o, p, h) => { h.noise({ f0: 900, f1: 120, sweep: 0.5, dur: 0.55, gain: 0.85 }); h.tone({ f0: 110, f1: 45, dur: 0.35, gain: 0.45 }); });
    Snd.define('sparkle', (c, o, p, h) => { for (let i = 0; i < 8; i++) h.tone({ f0: 1800 + Math.random() * 2200, dur: 0.18, gain: 0.04, type: 'sine', delay: i * 0.06 + Math.random() * 0.04 }); });
    Snd.define('blizzard', (c, o, p, h) => { h.noise({ filter: 'bandpass', f0: 500, f1: 1400, sweep: 0.9, dur: 1.1, gain: 0.5, q: 0.7, attack: 0.25 }); h.noise({ filter: 'highpass', f0: 3500, dur: 1.0, gain: 0.15, attack: 0.3 }); });
    Snd.define('kiss', (c, o, p, h) => { h.noise({ filter: 'bandpass', f0: 2200, dur: 0.05, gain: 0.5, q: 4 }); h.tone({ f0: 660, f1: 990, dur: 0.25, gain: 0.07, type: 'triangle', delay: 0.06 }); h.tone({ f0: 880, f1: 1320, dur: 0.3, gain: 0.05, type: 'triangle', delay: 0.2 }); });
    Snd.define('rock', (c, o, p, h) => { h.tone({ f0: 180, f1: 120, dur: 0.12, gain: 0.25, type: 'triangle' }); h.noise({ filter: 'bandpass', f0: 600, dur: 0.06, gain: 0.3, q: 3, delay: 0.02 }); });
  }

  K.Winter = {
    C, ball, coal, snowFace, carrot, twig, flake, icicle, icicles, cane, squiggle, icingArc, drop, star, horseHead, bucketCrown,
    isCookie, isSnow, unitOf, pop, snowBurst, snowDust, crumbs, iceShards, sprinkles, unitLayer, fly, snowball,
    bitten, biteHoles, bite, topple, crumbleSnow, melt, verdict
  };
  defineSounds();
})(typeof window !== 'undefined' ? window : globalThis);
