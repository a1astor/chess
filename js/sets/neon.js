/* ==========================================================================
 *  Набор «Неон» — пример набора, который НАСЛЕДУЕТ «Классику» (extends).
 *  Свои: рисование фигур, анимации пешки, слона и ладьи и тема доски.
 *  Конь, ферзь и король берут анимации взятия у «Классики».
 * ========================================================================== */
(function (root) {
  'use strict';
  const LC = root.LC;
  const C = LC.Classic;

  const NEON = {
    w: { line: '#4ff3ff', glow: 'rgba(79,243,255,0.9)', fill: 'rgba(10,40,60,0.92)' },
    b: { line: '#ff4fd8', glow: 'rgba(255,79,216,0.9)', fill: 'rgba(45,8,45,0.92)' }
  };

  function drawPiece(ctx, type, color, size) {
    const n = NEON[color];
    ctx.save();
    ctx.translate(size / 2, size / 2);
    ctx.scale(size * 0.92, size * 0.92);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    for (const part of C.SHAPES[type]) {
      ctx.beginPath(); part(ctx);
      ctx.fillStyle = n.fill;
      ctx.fill();
    }
    ctx.shadowColor = n.glow;
    ctx.shadowBlur = size * 0.08;
    ctx.strokeStyle = n.line;
    ctx.lineWidth = 0.03;
    for (let k = 0; k < 2; k++) {
      for (const part of C.SHAPES[type]) { ctx.beginPath(); part(ctx); ctx.stroke(); }
    }
    ctx.shadowBlur = 0;
    if (C.DETAILS[type]) {
      ctx.beginPath(); C.DETAILS[type](ctx);
      ctx.globalAlpha = 0.6; ctx.lineWidth = 0.018; ctx.stroke(); ctx.globalAlpha = 1;
    }
    if (type === 'n') {
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(-0.115, -0.165, 0.025, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function neonOf(c) { return NEON[c]; }

  /** Неоновая «оцифровка» — жертва распадается на пиксели. */
  function derez(a, v, color) {
    a.sound('shatter');
    return a.dissolve(v, { colors: [color, '#ffffff', color], shape: 'square', blend: 'lighter', speed: 70, gravity: 120, life: 900, sweep: 'down', sweepMs: 420, step: 5 });
  }

  // ПЕШКА: три лазерных импульса.
  async function pawnLaser(a) {
    const s = a.attacker, v = a.victim, u = a.unit;
    const n = neonOf(a.attackerColor);
    await a.animate(s, { z: a.size * 0.06 }, 180, 'outQuad');
    a.tremble(v, 650, 1.2);
    for (let i = 0; i < 3; i++) {
      a.sound('laser');
      const x0 = s.x, y0 = s.y - s.z - a.size * 0.18, x1 = v.x + a.rand(-6, 6) * u, y1 = v.y - a.size * 0.05 + a.rand(-6, 6) * u;
      await a.effect(110, (ctx, t) => {
        ctx.globalCompositeOperation = 'lighter';
        const h = Math.min(1, t * 2), tail = Math.max(0, t * 2 - 1);
        ctx.strokeStyle = n.line; ctx.lineCap = 'round';
        ctx.shadowColor = n.glow; ctx.shadowBlur = 10 * u;
        ctx.lineWidth = 3.5 * u;
        ctx.beginPath();
        ctx.moveTo(a.lerp(x0, x1, tail), a.lerp(y0, y1, tail));
        ctx.lineTo(a.lerp(x0, x1, h), a.lerp(y0, y1, h));
        ctx.stroke();
      });
      a.burst(x1, y1, { count: 8, colors: [n.line, '#fff'], shape: 'spark', blend: 'lighter', speed: 260, size: 1.5, life: 260 });
      v.tint = n.line; v.tintAmount = 0.3 + i * 0.25;
      a.impact(x1, y1, { power: i === 2 ? 0.9 : 0.45, lines: i === 2, color: n.line });
    }
    await a.wait(80);
    a.decal('scorch', a.victimAt.x, a.victimAt.y, { r: 0.32, ember: false });
    const d = derez(a, v, NEON[a.victimColor].line);
    await a.moveTo(s, a.to.x, a.to.y, 360, 'inOutCubic');
    s.z = 0;
    await d;
  }

  // СЛОН: ветвистая молния.
  function bolt(x0, y0, x1, y1, rough, depth) {
    let pts = [[x0, y0], [x1, y1]];
    for (let k = 0; k < depth; k++) {
      const out = [pts[0]];
      for (let i = 1; i < pts.length; i++) {
        const p = pts[i - 1], q = pts[i];
        const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
        const dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy) || 1;
        const off = (Math.random() - 0.5) * rough * len;
        out.push([mx - dy / len * off, my + dx / len * off], q);
      }
      pts = out;
    }
    return pts;
  }
  async function bishopLightning(a) {
    const s = a.attacker, v = a.victim, u = a.unit;
    const n = neonOf(a.attackerColor);
    await a.all(a.animate(s, { z: a.size * 0.12 }, 260, 'outQuad'), a.tween(260, e => { s.glow = n.glow; s.glowSize = 20 * u * e; }));
    a.sound('zap');
    a.tremble(v, 700, 2);
    let path = null, timer = 0;
    await a.effect(650, (ctx, t, el) => {
      if (!path || el - timer > 45) {
        timer = el;
        path = bolt(s.x, s.y - s.z - a.size * 0.3, v.x, v.y - a.size * 0.05, 0.55, 5);
        v.ox = a.rand(-3, 3) * u;
        if (Math.random() < 0.5) a.sound('spark');
      }
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineJoin = 'round';
      ctx.shadowColor = n.glow; ctx.shadowBlur = 14 * u;
      for (const [w, col] of [[6, n.glow], [2, '#ffffff']]) {
        ctx.strokeStyle = col; ctx.lineWidth = w * u * (1 - t * 0.5);
        ctx.beginPath();
        path.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
        ctx.stroke();
      }
      v.tint = '#ffffff'; v.tintAmount = 0.4 + 0.4 * Math.random();
    });
    v.ox = 0;
    a.flash('#ffffff', 140, 0.35);
    a.impact(v.x, v.y - a.size * 0.05, { power: 1.3, color: n.line });
    a.decal('scorch', a.victimAt.x, a.victimAt.y, { r: 0.4 });
    const d = derez(a, v, NEON[a.victimColor].line);
    await a.moveTo(s, a.to.x, a.to.y, 380, 'inOutSine');
    await a.all(a.animate(s, { z: 0 }, 160), a.tween(160, e => { s.glowSize = 20 * u * (1 - e); }));
    s.glow = null;
    await d;
  }

  // ЛАДЬЯ: самонаводящаяся ракета.
  async function rookMissile(a) {
    const s = a.attacker, v = a.victim, u = a.unit;
    const n = neonOf(a.attackerColor);
    a.focus([a.from, a.victimAt, a.to], { margin: { t: 2.7 } }); // ракета взлетает высоко
    s.pivotY = 0.4;
    await a.animate(s, { sy: 0.85 }, 150, 'outQuad');
    a.sound('whoosh');
    let mx = s.x, my = s.y - a.size * 0.35, ang = -Math.PI / 2;
    const off = a.layer(ctx => {
      ctx.save();
      ctx.translate(mx, my); ctx.rotate(ang);
      ctx.shadowColor = n.glow; ctx.shadowBlur = 10 * u;
      ctx.fillStyle = '#10141c'; ctx.strokeStyle = n.line; ctx.lineWidth = 1.5 * u;
      ctx.beginPath();
      ctx.moveTo(10 * u, 0); ctx.lineTo(2 * u, -4 * u); ctx.lineTo(-9 * u, -4 * u); ctx.lineTo(-12 * u, -7 * u);
      ctx.lineTo(-12 * u, 7 * u); ctx.lineTo(-9 * u, 4 * u); ctx.lineTo(2 * u, 4 * u); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
    });
    a.animate(s, { sy: 1 }, 200, 'outBack');
    // траектория: вверх, затем по кривой Безье к цели
    const p0 = { x: mx, y: my }, p1 = { x: s.x, y: s.y - a.size * 2.2 }, p2 = { x: v.x, y: v.y - a.size * 2 }, p3 = { x: v.x, y: v.y - a.size * 0.1 };
    const bez = (t, k) => {
      const m = 1 - t;
      return m * m * m * p0[k] + 3 * m * m * t * p1[k] + 3 * m * t * t * p2[k] + t * t * t * p3[k];
    };
    a.tremble(v, 900, 1.3);
    await a.tween(850, (e) => {
      const nx = bez(e, 'x'), ny = bez(e, 'y');
      ang = Math.atan2(ny - my, nx - mx) || ang;
      mx = nx; my = ny;
      a.emit({ x: mx - Math.cos(ang) * 12 * u, y: my - Math.sin(ang) * 12 * u, size: 3 * u, grow: 2, color: n.line, shape: 'glow', blend: 'lighter', life: 380 });
      a.emit({ x: mx - Math.cos(ang) * 12 * u, y: my - Math.sin(ang) * 12 * u, size: 5 * u, grow: 1.5, color: 'rgba(120,120,140,0.35)', shape: 'smoke', life: 700, gravity: -15 * u });
    }, 'inQuad');
    off();
    a.sound('boom');
    a.impact(v.x, v.y, { power: 2, shake: 10, color: n.line });
    a.decal('scorch', a.victimAt.x, a.victimAt.y, { r: 0.5 });
    a.flash(n.line, 160, 0.35);
    a.ring(v.x, v.y, { to: 70, color: n.line, width: 5, ms: 420 });
    a.ring(v.x, v.y, { to: 45, color: '#ffffff', width: 3, ms: 300 });
    a.burst(v.x, v.y, { count: 40, colors: [n.line, '#ffffff', NEON[a.victimColor].line], shape: 'square', blend: 'lighter', speed: 300, size: 3, life: 700, gravity: 300, spin: 10 });
    const sh = a.shatter(v, { grid: 4, force: 320 });
    await a.wait(250);
    await a.moveTo(s, a.to.x, a.to.y, 420, 'inOutCubic');
    s.pivotY = 0;
    await sh;
  }

  LC.Sets.register({
    id: 'neon',
    name: 'Неон',
    author: 'Живые шахматы',
    extends: 'classic',
    description: 'Светящиеся фигуры. Пешка — лазер, слон — молния, ладья — ракета; остальные анимации — от «Классики».',
    drawPiece,
    captures: { p: pawnLaser, b: bishopLightning, r: rookMissile },
    boardTheme: { light: '#2c3350', dark: '#1a1e33', frame: '#0d0f1c', coordLight: '#6f7bb0', coordDark: '#8b97cc', last: 'rgba(79,243,255,0.22)', sel: 'rgba(255,79,216,0.35)' }
  });
})(typeof window !== 'undefined' ? window : globalThis);
