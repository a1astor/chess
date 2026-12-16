/* ==========================================================================
 *  Набор «Классика» — фигуры рисуются векторно, у каждой своя анимация взятия:
 *    Пешка  — удар копьём
 *    Конь   — прыжок и сокрушительное приземление
 *    Слон   — луч света, жертва рассыпается искрами
 *    Ладья  — выстрел из пушки, жертва разлетается на осколки
 *    Ферзь  — магический вихрь, жертва затягивается в воронку
 *    Король — удар меча, жертва разрезается пополам
 *  Этот файл — также пример для создания своих наборов.
 * ========================================================================== */
(function (root) {
  'use strict';
  const LC = root.LC;

  /* ------------------------------------------------------------------
   *  Силуэты фигур в единичных координатах: квадрат [-0.5..0.5],
   *  основание фигуры на y = 0.40. Каждая функция рисует набор контуров,
   *  которые заливаются и обводятся по очереди.
   * ------------------------------------------------------------------ */
  function foot(c, w) {
    w = w || 0.29;
    c.moveTo(-w, 0.40);
    c.lineTo(w, 0.40);
    c.quadraticCurveTo(w + 0.03, 0.40, w + 0.02, 0.36);
    c.lineTo(w - 0.02, 0.31);
    c.lineTo(-w + 0.02, 0.31);
    c.lineTo(-w - 0.02, 0.36);
    c.quadraticCurveTo(-w - 0.03, 0.40, -w, 0.40);
    c.closePath();
  }
  function body(c, wb, wt, yt) {
    c.moveTo(-wb, 0.315);
    c.bezierCurveTo(-wb + 0.02, 0.18, -wt - 0.02, yt + 0.12, -wt, yt);
    c.lineTo(wt, yt);
    c.bezierCurveTo(wt + 0.02, yt + 0.12, wb - 0.02, 0.18, wb, 0.315);
    c.closePath();
  }
  function ellipse(c, x, y, rx, ry) { c.moveTo(x + rx, y); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); }
  function circle(c, x, y, r) { c.moveTo(x + r, y); c.arc(x, y, r, 0, Math.PI * 2); }
  function rect(c, x0, y0, x1, y1) { c.rect(x0, y0, x1 - x0, y1 - y0); }

  const SHAPES = {
    p: [
      c => foot(c, 0.25),
      c => body(c, 0.20, 0.075, -0.02),
      c => ellipse(c, 0, -0.03, 0.14, 0.04),
      c => circle(c, 0, -0.17, 0.125)
    ],
    r: [
      c => foot(c, 0.30),
      c => rect(c, -0.25, 0.24, 0.25, 0.315),
      c => { c.moveTo(-0.20, 0.245); c.lineTo(-0.165, -0.13); c.lineTo(0.165, -0.13); c.lineTo(0.20, 0.245); c.closePath(); },
      c => rect(c, -0.235, -0.20, 0.235, -0.12),
      c => {
        c.moveTo(-0.27, -0.19); c.lineTo(-0.27, -0.38); c.lineTo(-0.15, -0.38); c.lineTo(-0.15, -0.30);
        c.lineTo(-0.06, -0.30); c.lineTo(-0.06, -0.38); c.lineTo(0.06, -0.38); c.lineTo(0.06, -0.30);
        c.lineTo(0.15, -0.30); c.lineTo(0.15, -0.38); c.lineTo(0.27, -0.38); c.lineTo(0.27, -0.19); c.closePath();
      }
    ],
    n: [
      c => foot(c, 0.28),
      c => {
        c.moveTo(0.25, 0.315);
        c.bezierCurveTo(0.31, 0.05, 0.25, -0.24, 0.04, -0.33);
        c.lineTo(0.03, -0.43);
        c.lineTo(-0.05, -0.335);
        c.bezierCurveTo(-0.18, -0.29, -0.29, -0.13, -0.345, 0.00);
        c.quadraticCurveTo(-0.37, 0.085, -0.28, 0.10);
        c.bezierCurveTo(-0.19, 0.11, -0.13, 0.05, -0.05, 0.04);
        c.bezierCurveTo(-0.13, 0.13, -0.20, 0.22, -0.20, 0.315);
        c.closePath();
      }
    ],
    b: [
      c => foot(c, 0.27),
      c => body(c, 0.19, 0.075, 0.0),
      c => ellipse(c, 0, -0.005, 0.16, 0.042),
      c => {
        c.moveTo(-0.13, -0.04);
        c.bezierCurveTo(-0.23, -0.15, -0.11, -0.30, 0, -0.355);
        c.bezierCurveTo(0.11, -0.30, 0.23, -0.15, 0.13, -0.04);
        c.quadraticCurveTo(0, -0.01, -0.13, -0.04);
        c.closePath();
      },
      c => circle(c, 0, -0.395, 0.045)
    ],
    q: [
      c => foot(c, 0.30),
      c => body(c, 0.22, 0.105, -0.04),
      c => {
        c.moveTo(-0.15, -0.06); c.lineTo(-0.27, -0.27); c.lineTo(-0.165, -0.165); c.lineTo(-0.135, -0.33);
        c.lineTo(-0.065, -0.18); c.lineTo(0, -0.37); c.lineTo(0.065, -0.18); c.lineTo(0.135, -0.33);
        c.lineTo(0.165, -0.165); c.lineTo(0.27, -0.27); c.lineTo(0.15, -0.06); c.closePath();
      },
      c => ellipse(c, 0, -0.05, 0.175, 0.042),
      c => { circle(c, -0.27, -0.28, 0.035); circle(c, -0.135, -0.345, 0.035); circle(c, 0, -0.39, 0.038); circle(c, 0.135, -0.345, 0.035); circle(c, 0.27, -0.28, 0.035); }
    ],
    k: [
      c => foot(c, 0.30),
      c => body(c, 0.22, 0.11, -0.04),
      c => {
        c.moveTo(-0.15, -0.065);
        c.bezierCurveTo(-0.32, -0.17, -0.20, -0.33, -0.05, -0.255);
        c.lineTo(0, -0.24); c.lineTo(0.05, -0.255);
        c.bezierCurveTo(0.20, -0.33, 0.32, -0.17, 0.15, -0.065);
        c.closePath();
      },
      c => ellipse(c, 0, -0.055, 0.18, 0.045),
      c => {
        c.moveTo(-0.03, -0.235); c.lineTo(-0.03, -0.33); c.lineTo(-0.09, -0.33); c.lineTo(-0.09, -0.385);
        c.lineTo(-0.03, -0.385); c.lineTo(-0.03, -0.445); c.lineTo(0.03, -0.445); c.lineTo(0.03, -0.385);
        c.lineTo(0.09, -0.385); c.lineTo(0.09, -0.33); c.lineTo(0.03, -0.33); c.lineTo(0.03, -0.235); c.closePath();
      }
    ]
  };

  /** Детали, рисуемые линиями поверх заливки. */
  const DETAILS = {
    r: c => {
      c.moveTo(-0.17, 0.05); c.lineTo(0.17, 0.05);
      c.moveTo(-0.185, 0.15); c.lineTo(0.185, 0.15);
      c.moveTo(-0.01, 0.05); c.lineTo(-0.01, 0.15);
      c.moveTo(-0.08, -0.04); c.lineTo(-0.08, 0.05);
      c.moveTo(0.08, -0.04); c.lineTo(0.08, 0.05);
      c.moveTo(-0.165, -0.04); c.lineTo(0.165, -0.04);
    },
    n: c => {
      c.moveTo(0.20, 0.25); c.bezierCurveTo(0.24, 0.05, 0.19, -0.18, 0.04, -0.27); // грива
      c.moveTo(-0.30, 0.03); c.quadraticCurveTo(-0.26, 0.05, -0.23, 0.035);          // ноздря
    },
    b: c => { c.moveTo(0.03, -0.25); c.lineTo(0.11, -0.12); },
    k: c => { c.moveTo(0, -0.24); c.lineTo(0, -0.08); }
  };

  const PALETTE = {
    w: { hi: '#ffffff', lo: '#d6ccb6', line: '#3b3225', detail: 'rgba(59,50,37,0.75)', eye: '#3b3225' },
    b: { hi: '#6a6470', lo: '#17151a', line: '#050405', detail: 'rgba(210,200,220,0.35)', eye: '#e8d27a' }
  };

  /** Обвести контуры фигуры в единичных координатах (доступно другим наборам). */
  function trace(ctx, type) {
    const parts = SHAPES[type] || SHAPES.p;
    ctx.beginPath();
    parts.forEach(p => p(ctx));
  }

  function drawPiece(ctx, type, color, size) {
    const pal = PALETTE[color];
    ctx.save();
    ctx.translate(size / 2, size / 2);
    ctx.scale(size, size);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const g = ctx.createLinearGradient(-0.3, -0.4, 0.3, 0.4);
    g.addColorStop(0, pal.hi);
    g.addColorStop(1, pal.lo);
    // мягкая тень под фигурой
    if (LC.Gfx) LC.Gfx.softShadow(ctx, 0.045, 0.405, 0.36, 0.08, 0.42);
    else { ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(0.02, 0.41, 0.30, 0.05, 0, 0, Math.PI * 2); ctx.fill(); }
    for (const part of SHAPES[type]) {
      ctx.beginPath();
      part(ctx);
      ctx.fillStyle = g;
      ctx.fill();
      if (LC.Gfx) {
        LC.Gfx.bevel(ctx, part, g, { d: 0.024, light: color === 'w' ? 'rgba(255,255,255,0.55)' : 'rgba(190,190,210,0.30)', dark: color === 'w' ? 'rgba(60,40,20,0.22)' : 'rgba(0,0,0,0.35)' });
        ctx.beginPath(); part(ctx);
      }
      ctx.strokeStyle = pal.line;
      ctx.lineWidth = 0.028;
      ctx.stroke();
    }
    if (DETAILS[type]) {
      ctx.beginPath();
      DETAILS[type](ctx);
      ctx.strokeStyle = pal.detail;
      ctx.lineWidth = 0.02;
      ctx.stroke();
    }
    if (type === 'n') { // глаз
      ctx.fillStyle = pal.eye;
      ctx.beginPath(); ctx.ellipse(-0.115, -0.165, 0.032, 0.022, -0.5, 0, Math.PI * 2); ctx.fill();
    }
    // блик
    ctx.globalAlpha = color === 'w' ? 0.5 : 0.22;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 0.018;
    ctx.beginPath();
    if (type === 'p') { ctx.arc(0, -0.17, 0.085, Math.PI * 1.05, Math.PI * 1.45); }
    else { ctx.moveTo(-0.14, 0.27); ctx.quadraticCurveTo(-0.12, 0.12, -0.07, 0.02); }
    ctx.stroke();
    ctx.restore();
  }

  /* ------------------------------------------------------------------
   *  Оружие и эффекты, рисуемые прямо на холсте.
   * ------------------------------------------------------------------ */
  function drawSpear(ctx, x0, y0, x1, y1, u) {
    const an = Math.atan2(y1 - y0, x1 - x0), len = Math.hypot(x1 - x0, y1 - y0);
    ctx.save();
    ctx.translate(x0, y0); ctx.rotate(an);
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 3.2 * u;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len - 12 * u, 0); ctx.stroke();
    ctx.strokeStyle = '#a0703f'; ctx.lineWidth = 1.2 * u;
    ctx.beginPath(); ctx.moveTo(0, -0.8 * u); ctx.lineTo(len - 12 * u, -0.8 * u); ctx.stroke();
    const g = ctx.createLinearGradient(len - 14 * u, -5 * u, len, 5 * u);
    g.addColorStop(0, '#9aa3ad'); g.addColorStop(0.5, '#f4f7fa'); g.addColorStop(1, '#7c858f');
    ctx.fillStyle = g; ctx.strokeStyle = '#3c4249'; ctx.lineWidth = 0.8 * u;
    ctx.beginPath();
    ctx.moveTo(len + 2 * u, 0); ctx.lineTo(len - 13 * u, -5 * u); ctx.lineTo(len - 10 * u, 0); ctx.lineTo(len - 13 * u, 5 * u);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawSword(ctx, x, y, angle, len, u, glow) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(angle);
    if (glow) { ctx.shadowColor = 'rgba(255,255,255,0.9)'; ctx.shadowBlur = 12 * u; }
    const g = ctx.createLinearGradient(0, -3 * u, 0, 3 * u);
    g.addColorStop(0, '#dfe6ee'); g.addColorStop(0.5, '#ffffff'); g.addColorStop(1, '#8e98a3');
    ctx.fillStyle = g; ctx.strokeStyle = '#3b4149'; ctx.lineWidth = 0.8 * u;
    ctx.beginPath();
    ctx.moveTo(6 * u, -2.6 * u); ctx.lineTo(len - 5 * u, -2.6 * u); ctx.lineTo(len, 0);
    ctx.lineTo(len - 5 * u, 2.6 * u); ctx.lineTo(6 * u, 2.6 * u); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#d9a72e'; ctx.strokeStyle = '#6b4c10';
    ctx.beginPath(); ctx.rect(4 * u, -8 * u, 3 * u, 16 * u); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5a3a1a';
    ctx.fillRect(-7 * u, -1.8 * u, 11 * u, 3.6 * u);
    ctx.fillStyle = '#d9a72e';
    ctx.beginPath(); ctx.arc(-8 * u, 0, 2.6 * u, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawCannon(ctx, x, y, angle, len, u, color) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(angle);
    const g = ctx.createLinearGradient(0, -6 * u, 0, 6 * u);
    if (color === 'w') { g.addColorStop(0, '#9b8f7d'); g.addColorStop(0.45, '#f0e9db'); g.addColorStop(1, '#6f6455'); }
    else { g.addColorStop(0, '#2a272d'); g.addColorStop(0.45, '#77717c'); g.addColorStop(1, '#141216'); }
    ctx.fillStyle = g; ctx.strokeStyle = '#120f0c'; ctx.lineWidth = 1 * u;
    ctx.beginPath();
    ctx.moveTo(0, -6 * u); ctx.lineTo(len, -4.5 * u); ctx.lineTo(len, 4.5 * u); ctx.lineTo(0, 6 * u); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.rect(len - 3 * u, -5.5 * u, 4 * u, 11 * u); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function glowCircle(ctx, x, y, r, color, alpha) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = alpha === undefined ? 1 : alpha;
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }

  /* ------------------------------------------------------------------
   *  Анимации взятия.  `a` — API сцены (см. js/anim/animator.js).
   * ------------------------------------------------------------------ */

  // ПЕШКА: подбегает и бьёт копьём; жертва опрокидывается.
  async function pawnCapture(a) {
    const s = a.attacker, v = a.victim, u = a.unit;
    const stand = a.near(a.from, a.victimAt, 0.72);
    const dist = Math.hypot(stand.x - s.x, stand.y - s.y);
    if (dist > 2) await a.moveTo(s, stand.x, stand.y, 220 + dist * 0.9, 'linear', { hop: 5 * u, waddle: 0.07 });
    const d = a.dirTo(s, v);
    a.tremble(v, 500, 1.6);
    // замах
    let reach = 0;
    const tipStart = 0.12 * a.size;
    const off = a.layer(ctx => {
      const bx = s.x + d.x * tipStart * 0.3, by = s.y - s.z - a.size * 0.05;
      drawSpear(ctx, bx - d.x * a.size * 0.25, by - d.y * a.size * 0.25, bx + d.x * (a.size * 0.25 + reach), by + d.y * (a.size * 0.25 + reach), u);
    });
    await a.tween(260, e => { reach = -e * a.size * 0.12; s.rot = -d.x * 0.14 * e; }, 'outQuad');
    a.sound('whoosh');
    // выпад
    await a.tween(110, e => { reach = a.lerp(-a.size * 0.12, d.d - a.size * 0.55, e); s.x = stand.x + d.x * e * 6 * u; s.rot = d.x * 0.1 * e; }, 'inQuad');
    a.sound('hit');
    v.tintAmount = 0.8; v.tint = '#ffffff';
    a.sparks(v.x - d.x * a.size * 0.18, v.y - a.size * 0.08, { count: 18, angle: d.angle, spread: 1.6 });
    a.impact(v.x - d.x * a.size * 0.18, v.y - a.size * 0.08, { power: 0.8 });
    a.decal('slash', a.victimAt.x, a.victimAt.y, { n: 2, r: 0.34, angle: d.x >= 0 ? 0.3 : -0.3 });
    // жертва отлетает и падает
    v.pivotY = 0.4;
    const vx0 = v.x, vy0 = v.y;
    const fall = a.tween(520, (e, t) => {
      v.x = vx0 + d.x * a.size * 0.3 * a.ease.outQuad(t);
      v.y = vy0 + d.y * a.size * 0.3 * a.ease.outQuad(t);
      v.rot = (d.x >= 0 ? 1 : -1) * Math.PI / 2 * e;
      v.tintAmount = 0.8 * (1 - t);
    }, 'outBounce');
    await a.tween(180, e => { reach = a.lerp(d.d - a.size * 0.55, 0, e); s.rot = d.x * 0.1 * (1 - e); }, 'outQuad');
    await fall;
    a.sound('thud');
    a.smoke(v.x, v.y + a.size * 0.3, { count: 8, speed: 40, size: 7 });
    off();
    await a.animate(v, { alpha: 0 }, 260);
    await a.moveTo(s, a.to.x, a.to.y, 260, 'inOutQuad', { hop: 4 * u });
  }

  // КОНЬ: приседает, взмывает и приземляется на жертву, расплющивая её.
  async function knightCapture(a) {
    const s = a.attacker, v = a.victim, u = a.unit;
    s.pivotY = 0.4;
    await a.animate(s, { sy: 0.78, sx: 1.15 }, 160, 'outQuad');
    a.sound('whoosh');
    a.smoke(s.x, s.y + a.size * 0.35, { count: 6, speed: 50, size: 6 });
    const dist = Math.hypot(a.victimAt.x - s.x, a.victimAt.y - s.y);
    const peak = Math.min(a.size * 1.1 + dist * 0.25, Math.max(a.size * 0.45, Math.min(s.y, a.victimAt.y) - a.size * 0.4));
    const x0 = s.x, y0 = s.y;
    const tx = a.victimAt.x, ty = a.victimAt.y - a.size * 0.12;
    a.tremble(v, 650, 1.3);
    await a.tween(560, (e, t) => {
      s.x = a.lerp(x0, tx, e); s.y = a.lerp(y0, ty, e);
      s.z = Math.sin(Math.PI * t) * peak;
      s.sy = t < 0.25 ? a.lerp(0.78, 1.18, t / 0.25) : a.lerp(1.18, 1, (t - 0.25) / 0.75);
      s.sx = t < 0.25 ? a.lerp(1.15, 0.88, t / 0.25) : a.lerp(0.88, 1, (t - 0.25) / 0.75);
      s.rot = Math.sin(t * Math.PI * 2) * 0.25 * (a.to.x > a.from.x ? 1 : -1);
      v.sy = 1 + Math.max(0, (t - 0.6)) * 0.4; // жертва вжимает голову
    }, 'inOutSine');
    s.rot = 0; s.z = 0;
    // удар
    a.sound('thud'); a.sound('hit');
    a.impact(v.x, v.y + a.size * 0.2, { power: 1.7, dir: Math.PI / 2, shake: 7 });
    a.decal('crack', a.victimAt.x, a.victimAt.y);
    a.flash('#fff', 120, 0.25);
    v.pivotY = 0.4;
    a.ring(v.x, v.y + a.size * 0.38, { flat: true, to: 55, color: 'rgba(255,240,210,0.9)', width: 5, ms: 450, layer: 'under' });
    a.smoke(v.x, v.y + a.size * 0.33, { count: 14, speed: 120, size: 9, gravity: -10, angle: 0, spread: Math.PI * 2 });
    const squash = a.tween(140, e => { v.sy = a.lerp(1.1, 0.12, e); v.sx = a.lerp(1, 1.7, e); }, 'outQuad');
    await a.tween(140, e => { s.sy = a.lerp(1, 0.75, e); s.sx = a.lerp(1, 1.2, e); s.y = a.lerp(ty, a.victimAt.y - a.size * 0.05, e); }, 'outQuad');
    await squash;
    // звёздочки над «блином»
    a.burst(v.x, v.y + a.size * 0.25, { count: 6, colors: ['#ffe066', '#fff3b0'], shape: 'star', speed: 70, size: 4, life: 900, gravity: -40, spin: 4 });
    await a.tween(200, e => { s.sy = a.lerp(0.75, 1.08, e); s.sx = a.lerp(1.2, 0.95, e); }, 'outQuad');
    await a.all(
      a.animate(s, { sy: 1, sx: 1 }, 160, 'outBack'),
      a.animate(v, { alpha: 0, sx: 2 }, 420, 'inQuad')
    );
    s.pivotY = 0;
  }

  // СЛОН: собирает свет и бьёт лучом; жертва рассыпается золотыми искрами.
  async function bishopCapture(a) {
    const s = a.attacker, v = a.victim, u = a.unit;
    const light = a.attackerColor === 'w' ? '255,236,170' : '190,150,255';
    let aura = 0;
    const offAura = a.layer((ctx) => {
      ctx.globalCompositeOperation = 'lighter';
      glowCircle(ctx, s.x, s.y - s.z - a.size * 0.1, a.size * (0.55 + 0.08 * Math.sin(a.scene.time / 90)), `rgba(${light},0.55)`, aura);
    }, 'under');
    a.sound('magic');
    // частицы стягиваются к слону
    for (let i = 0; i < 26; i++) {
      const an = Math.random() * Math.PI * 2, r = a.size * a.rand(0.7, 1.1);
      const p = a.emit({
        x: s.x + Math.cos(an) * r, y: s.y + Math.sin(an) * r, size: a.rand(1.5, 3) * u, color: `rgba(${light},1)`,
        shape: 'glow', blend: 'lighter', life: 500, delay: Math.random() * 200, fadeIn: 0.3, fadeStart: 0.8
      });
      p.vx = (s.x - p.x) * 1.8; p.vy = (s.y - a.size * 0.1 - p.y) * 1.8;
    }
    await a.tween(520, e => { aura = e; s.z = e * a.size * 0.12; s.glow = `rgba(${light},1)`; s.glowSize = e * 18 * u; }, 'outQuad');
    // луч
    a.sound('zap');
    const sx = s.x, sy = s.y - s.z - a.size * 0.3;
    a.tremble(v, 600, 1.5);
    v.tint = `rgb(${light})`;
    await a.effect(620, (ctx, t) => {
      const w = a.size * 0.16 * Math.sin(Math.PI * Math.min(1, t * 1.4)) * (1 + 0.15 * Math.sin(t * 60));
      const grow = Math.min(1, t * 4);
      const ex = a.lerp(sx, v.x, grow), ey = a.lerp(sy, v.y - a.size * 0.05, grow);
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      ctx.strokeStyle = `rgba(${light},0.35)`; ctx.lineWidth = w * 2.4;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.strokeStyle = `rgba(${light},0.8)`; ctx.lineWidth = w;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = w * 0.35;
      ctx.stroke();
      glowCircle(ctx, ex, ey, a.size * 0.35 * grow, `rgba(${light},0.9)`, 1);
      v.tintAmount = Math.min(1, t * 1.6);
      if (Math.random() < 0.5) a.emit({ x: ex, y: ey, vx: a.rand(-80, 80) * u, vy: a.rand(-120, -20) * u, size: 1.5 * u, color: `rgba(${light},1)`, shape: 'spark', blend: 'lighter', life: 300, gravity: 300 * u });
    });
    a.flash(`rgb(${light})`, 200, 0.3);
    a.impact(v.x, v.y - a.size * 0.1, { power: 1.1, color: `rgb(${light})` });
    a.decal('stars', a.victimAt.x, a.victimAt.y, { color: `rgb(${light})` });
    a.sound('shatter');
    const dis = a.dissolve(v, { colors: [`rgb(${light})`, '#ffffff', `rgba(${light},0.8)`], shape: 'glow', blend: 'lighter', speed: 90, gravity: -60, life: 1000, sweep: 'up', sweepMs: 350, step: 3.6 });
    await a.wait(250);
    await a.moveTo(s, a.to.x, a.to.y, 420, 'inOutSine', { arc: a.size * 0.05 });
    await a.tween(250, e => { aura = 1 - e; s.glowSize = (1 - e) * 18 * u; s.z = a.size * 0.12 * (1 - e); });
    s.glow = null; s.z = 0;
    offAura();
    await dis;
  }

  // ЛАДЬЯ: выдвигает пушку и стреляет ядром; жертва разлетается на осколки.
  async function rookCapture(a) {
    const s = a.attacker, v = a.victim, u = a.unit;
    const d = a.dirTo(s, v);
    let barrel = 0, recoil = 0;
    const muzzle = () => {
      const bx = s.x + d.x * (a.size * 0.1 + barrel) - d.x * recoil;
      const by = s.y - a.size * 0.12 + d.y * (a.size * 0.1 + barrel) - d.y * recoil;
      return { x: bx, y: by };
    };
    const offCannon = a.layer(ctx => {
      if (barrel <= 0) return;
      drawCannon(ctx, s.x - d.x * recoil, s.y - a.size * 0.12 - d.y * recoil, d.angle, a.size * 0.1 + barrel, u, a.attackerColor);
    });
    a.sound('click');
    await a.tween(280, e => { barrel = e * a.size * 0.38; }, 'outBack');
    a.tremble(v, 400, 1.2);
    await a.wait(120);
    // выстрел
    const m = muzzle();
    a.sound('boom');
    a.shake(4, 200);
    a.burst(m.x, m.y, { count: 14, colors: ['#fff3c4', '#ffb347', '#ff7a1a'], shape: 'glow', blend: 'lighter', speed: 160, size: 6, life: 260, angle: d.angle, spread: 0.9 });
    a.smoke(m.x, m.y, { count: 10, speed: 70, size: 8, angle: d.angle, spread: 1.4 });
    a.tween(260, (e, t) => { recoil = Math.sin(Math.PI * t) * 8 * u; s.x = a.from.x - d.x * recoil * 0.6; s.y = a.from.y - d.y * recoil * 0.6; });
    // полёт ядра
    const tx = v.x, ty = v.y - a.size * 0.1;
    const flight = Math.max(220, d.d * 0.45);
    let bx = m.x, by = m.y;
    const offBall = a.layer(ctx => {
      const g = ctx.createRadialGradient(bx - 2 * u, by - 2 * u, 0, bx, by, 6 * u);
      g.addColorStop(0, '#8a8a8a'); g.addColorStop(1, '#111');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(bx, by, 5.5 * u, 0, Math.PI * 2); ctx.fill();
    });
    await a.tween(flight, (e, t) => {
      bx = a.lerp(m.x, tx, e); by = a.lerp(m.y, ty, e) - Math.sin(Math.PI * t) * a.size * 0.35;
      if (Math.random() < 0.7) a.emit({ x: bx, y: by, size: 4 * u, grow: 1.5, color: 'rgba(150,140,130,0.5)', shape: 'smoke', life: 500, gravity: -20 * u });
    }, 'linear');
    offBall();
    // взрыв
    a.sound('boom'); a.sound('shatter');
    a.impact(v.x, v.y, { power: 2, shake: 11 });
    a.decal('scorch', a.victimAt.x, a.victimAt.y, { r: 0.5 });
    a.flash('#ffd08a', 180, 0.45);
    a.ring(v.x, v.y, { to: 70, color: 'rgba(255,220,150,0.9)', width: 6, ms: 380 });
    a.burst(v.x, v.y, { count: 34, colors: ['#fff6d0', '#ffc04d', '#ff7b1c', '#d63c12'], shape: 'glow', blend: 'lighter', speed: 220, size: 9, grow: -0.5, life: 520 });
    a.sparks(v.x, v.y, { count: 22, speed: 480 });
    a.smoke(v.x, v.y, { count: 18, speed: 110, size: 13, life: 1500, colors: ['rgba(70,60,55,0.55)', 'rgba(110,100,90,0.5)'] });
    const sh = a.shatter(v, { grid: 5, force: 360, from: { x: v.x - d.x * a.size * 0.3, y: v.y } });
    await a.wait(300);
    await a.tween(220, e => { barrel = a.size * 0.38 * (1 - e); }, 'inQuad');
    offCannon();
    await a.moveTo(s, a.to.x, a.to.y, Math.min(520, 240 + d.d * 0.35), 'inOutQuad', { waddle: 0.05, steps: 3 });
    await sh;
  }

  // ФЕРЗЬ: магический круг под жертвой, сферы, вихрь затягивает жертву.
  async function queenCapture(a) {
    const s = a.attacker, v = a.victim, u = a.unit;
    const col = a.attackerColor === 'w' ? ['226,60,200', '130,80,255'] : ['20,190,150', '40,120,240'];
    let circleA = 0, spin = 0;
    const offCircle = a.layer((ctx) => {
      if (circleA <= 0) return;
      ctx.globalAlpha = circleA;
      ctx.shadowColor = `rgba(${col[0]},1)`;
      ctx.shadowBlur = 8 * u;
      ctx.translate(v.x, v.y + a.size * 0.3);
      ctx.scale(1, 0.4);
      const R = a.size * 0.55;
      ctx.strokeStyle = `rgba(${col[0]},0.9)`; ctx.lineWidth = 2.5 * u;
      ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, R * 0.72, 0, Math.PI * 2); ctx.stroke();
      ctx.rotate(spin);
      ctx.strokeStyle = `rgba(${col[1]},0.9)`; ctx.lineWidth = 2 * u;
      ctx.beginPath();
      for (let i = 0; i <= 5; i++) {
        const an = i * Math.PI * 4 / 5;
        const x = Math.cos(an) * R * 0.72, y = Math.sin(an) * R * 0.72;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke();
      ctx.fillStyle = `rgba(${col[0]},1)`;
      for (let i = 0; i < 12; i++) {
        const an = i * Math.PI / 6;
        ctx.beginPath(); ctx.arc(Math.cos(an) * R * 0.86, Math.sin(an) * R * 0.86, 2.2 * u, 0, Math.PI * 2); ctx.fill();
      }
    }, 'under');
    a.sound('magic');
    await a.all(
      a.animate(s, { z: a.size * 0.15 }, 380, 'outQuad'),
      a.tween(420, e => { circleA = e; spin += 0.05; }, 'outQuad')
    );
    // сферы
    const orbs = [];
    for (let i = 0; i < 5; i++) orbs.push({ ph: i / 5 * Math.PI * 2 });
    a.tremble(v, 700, 1.4);
    await a.effect(620, (ctx, t) => {
      spin += 0.06;
      orbs.forEach((o, i) => {
        const e = a.ease.inOutSine(Math.min(1, t * 1.15));
        const r = a.size * 0.45 * (1 - e) + a.size * 0.1;
        const cx = a.lerp(s.x, v.x, e), cy = a.lerp(s.y - s.z - a.size * 0.2, v.y - a.size * 0.1, e);
        const x = cx + Math.cos(o.ph + t * 9) * r, y = cy + Math.sin(o.ph + t * 9) * r * 0.6;
        glowCircle(ctx, x, y, 10 * u, `rgba(${col[i % 2]},0.8)`, 1);
        ctx.globalAlpha = 1; ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(x, y, 2.6 * u, 0, Math.PI * 2); ctx.fill();
        if (Math.random() < 0.4) a.emit({ x, y, size: 2 * u, color: `rgba(${col[i % 2]},1)`, shape: 'glow', blend: 'lighter', life: 350 });
      });
    });
    // вихрь
    a.sound('whoosh');
    v.tint = `rgb(${col[1]})`;
    const cx = v.x, cy = v.y;
    let spinV = 0;
    const suck = a.layer(() => {
      if (Math.random() < 0.9) {
        const an = Math.random() * Math.PI * 2, r = a.size * a.rand(0.5, 0.9);
        const p = a.emit({ x: cx + Math.cos(an) * r, y: cy + Math.sin(an) * r * 0.6, size: a.rand(1.5, 3) * u, color: `rgba(${col[Math.random() < 0.5 ? 0 : 1]},1)`, shape: 'glow', blend: 'lighter', life: 380, fadeIn: 0.2 });
        p.vx = (cx - p.x) * 2.6 - Math.sin(an) * 140 * u; p.vy = (cy - a.size * 0.2 - p.y) * 2.6 + Math.cos(an) * 80 * u;
      }
    });
    await a.tween(820, (e, t) => {
      spinV += 0.02 + t * 0.6;
      v.rot = spinV;
      v.z = e * a.size * 0.35;
      v.scale = 1 - e;
      v.tintAmount = Math.min(0.85, t * 1.4);
      circleA = 1 - t * 0.3;
    }, 'inQuad');
    suck();
    a.sound('spark');
    a.flash(`rgb(${col[0]})`, 160, 0.25);
    a.impact(cx, cy - a.size * 0.35, { power: 1.2, dir: null, target: null, color: `rgb(${col[1]})` });
    a.decal('rune', a.victimAt.x, a.victimAt.y, { color: `rgb(${col[0]})` });
    a.burst(cx, cy - a.size * 0.35, { count: 26, colors: [`rgba(${col[0]},1)`, `rgba(${col[1]},1)`, '#fff'], shape: 'star', blend: 'lighter', speed: 220, size: 4, life: 700, spin: 8 });
    v.visible = false;
    await a.all(
      a.tween(300, e => { circleA = 0.7 * (1 - e); }),
      a.moveTo(s, a.to.x, a.to.y, 420, 'inOutSine')
    );
    offCircle();
  }

  // КОРОЛЬ: подходит, заносит меч и разрубает жертву пополам.
  async function kingCapture(a) {
    const s = a.attacker, v = a.victim, u = a.unit;
    const side = a.victimAt.x >= a.from.x ? 1 : -1;
    const stand = { x: a.victimAt.x - side * a.size * 0.72, y: a.victimAt.y };
    if (Math.abs(stand.x - s.x) + Math.abs(stand.y - s.y) > 2) {
      await a.moveTo(s, stand.x, stand.y, 420, 'inOutQuad', { hop: 3 * u, waddle: 0.05, steps: 3 });
    }
    // меч: угол поворота, держим чуть выше центра короля
    let ang = side > 0 ? -Math.PI * 0.55 : -Math.PI * 0.45, swordOn = true, trail = [];
    const hand = () => ({ x: s.x + side * a.size * 0.2, y: s.y - s.z - a.size * 0.05 });
    const len = a.size * 0.62;
    const offSword = a.layer(ctx => {
      if (!swordOn) return;
      const h = hand();
      if (trail.length > 1) {
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 1; i < trail.length; i++) {
          ctx.globalAlpha = i / trail.length * 0.35;
          ctx.fillStyle = '#e9f3ff';
          ctx.beginPath();
          ctx.arc(h.x, h.y, len, trail[i - 1], trail[i], side < 0);
          ctx.arc(h.x, h.y, len * 0.55, trail[i], trail[i - 1], side > 0);
          ctx.closePath();
          ctx.fill();
        }
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
      }
      drawSword(ctx, h.x, h.y, ang, len, u, trail.length > 0);
    });
    a.tremble(v, 700, 1.5);
    // замах (меч над головой)
    const a0 = ang, a1 = side > 0 ? -Math.PI * 0.95 : -Math.PI * 0.05;
    await a.tween(300, e => { ang = a.lerp(a0, a1, e); s.rot = -side * 0.08 * e; }, 'outQuad');
    await a.wait(90);
    // удар
    a.sound('slash');
    const a2 = side > 0 ? Math.PI * 0.25 : -Math.PI * 1.25;
    await a.tween(130, e => {
      ang = a.lerp(a1, a2, e);
      s.rot = side * 0.1 * e;
      trail.push(ang); if (trail.length > 7) trail.shift();
    }, 'inQuad');
    a.flash('#ffffff', 120, 0.35);
    const cut = side > 0 ? 0.62 : Math.PI - 0.62;
    a.impact(v.x, v.y, { power: 1.5, slow: 280, dir: cut });
    a.decal('slash', a.victimAt.x, a.victimAt.y, { n: 1, r: 0.5, angle: cut });
    a.effect(260, (ctx, t) => {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 1 - t;
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3 * u * (1 - t);
      ctx.beginPath();
      const L = a.size * 0.7 * (0.6 + t);
      ctx.moveTo(v.x - Math.cos(cut) * L, v.y - Math.sin(cut) * L);
      ctx.lineTo(v.x + Math.cos(cut) * L, v.y + Math.sin(cut) * L);
      ctx.stroke();
    });
    a.sparks(v.x, v.y, { count: 20, speed: 300, colors: ['#ffffff', '#cfe8ff', '#ffe9a8'] });
    a.sound('hit');
    const sl = a.slice(v, cut, { separation: 110, slide: 120 });
    await a.tween(200, () => { trail.shift(); });
    trail = [];
    await a.tween(220, e => { ang = a.lerp(a2, side > 0 ? -Math.PI * 0.55 : -Math.PI * 0.45, e); s.rot = side * 0.1 * (1 - e); }, 'outQuad');
    swordOn = false;
    offSword();
    await a.moveTo(s, a.to.x, a.to.y, 300, 'inOutQuad', { hop: 3 * u });
    await sl;
  }

  /* Особая комбинация: пешка бьёт ферзя — пешка бросает копьё издалека. */
  async function pawnTakesQueen(a) {
    const s = a.attacker, v = a.victim, u = a.unit;
    const d = a.dirTo(s, v);
    await a.tween(240, e => { s.rot = -d.x * 0.25 * e; }, 'outQuad');
    a.sound('whoosh');
    let p = 0;
    const off = a.layer(ctx => {
      const x0 = a.lerp(s.x, v.x - d.x * a.size * 0.15, p), y0 = a.lerp(s.y - a.size * 0.1, v.y - a.size * 0.1, p) - Math.sin(Math.PI * p) * a.size * 0.4;
      drawSpear(ctx, x0 - d.x * a.size * 0.45, y0 - d.y * a.size * 0.45, x0 + d.x * a.size * 0.1, y0 + d.y * a.size * 0.1, u);
    });
    await a.tween(260, e => { p = e; s.rot = -d.x * 0.25 * (1 - e) + d.x * 0.15 * e; }, 'linear');
    a.sound('hit');
    a.impact(v.x, v.y - a.size * 0.1, { power: 1.3 });
    a.decal('slash', a.victimAt.x, a.victimAt.y, { n: 2, r: 0.36 });
    a.sparks(v.x, v.y - a.size * 0.1, { count: 24 });
    v.pivotY = 0.4;
    await a.all(
      a.tween(600, e => { v.rot = (d.x >= 0 ? 1 : -1) * Math.PI / 2 * e; }, 'outBounce'),
      a.tween(300, e => { s.rot = d.x * 0.15 * (1 - e); })
    );
    off();
    a.smoke(v.x, v.y + a.size * 0.3, { count: 10 });
    a.burst(s.x, s.y - a.size * 0.55, { count: 6, colors: ['#ffe066'], shape: 'star', speed: 60, size: 4, gravity: -30, life: 800 });
    await a.animate(v, { alpha: 0 }, 300);
    await a.moveTo(s, a.to.x, a.to.y, 300, 'inOutQuad', { hop: 6 * u });
  }

  /* Обычный ход: скольжение; конь прыгает, ладья «катится». */
  async function classicMove(a) {
    const s = a.attacker;
    const d = Math.hypot(a.to.x - a.from.x, a.to.y - a.from.y) / a.size;
    const ms = Math.min(480, 180 + d * 55);
    const jobs = [];
    if (a.attackerType === 'n') jobs.push(a.moveTo(s, a.to.x, a.to.y, ms + 80, 'inOutQuad', { arc: a.size * 0.5 }));
    else if (a.attackerType === 'p' || a.attackerType === 'k') jobs.push(a.moveTo(s, a.to.x, a.to.y, ms + 40, 'linear', { hop: a.size * 0.05 }));
    else jobs.push(a.moveTo(s, a.to.x, a.to.y, ms, 'inOutCubic'));
    if (a.rook) jobs.push(a.wait(80).then(() => a.moveTo(a.rook, a.rookTo.x, a.rookTo.y, ms, 'inOutCubic', { arc: a.size * 0.3 })));
    await a.all(jobs);
    a.sound('move');
  }

  LC.Sets.register({
    id: 'classic',
    name: 'Классика',
    author: 'Живые шахматы',
    description: 'Пешка — копьё, конь — прыжок, слон — луч света, ладья — пушка, ферзь — вихрь, король — меч.',
    drawPiece,
    trace,
    move: classicMove,
    captures: {
      p: pawnCapture,
      n: knightCapture,
      b: bishopCapture,
      r: rookCapture,
      q: queenCapture,
      k: kingCapture,
      'p>q': pawnTakesQueen
    }
  });

  // Экспорт рисовалок для других наборов
  LC.Classic = { drawPiece, trace, SHAPES, DETAILS, drawSpear, drawSword, drawCannon, glowCircle };
})(typeof window !== 'undefined' ? window : globalThis);
