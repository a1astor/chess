/* ==========================================================================
 *  Набор «Классика» — обычные шахматные фигуры, нарисованные векторно, без анимаций взятия:
 *  фигура просто идёт на клетку, сбитая исчезает. Его ход и силуэты берут другие наборы
 *  (фэнтези-наборы и шаблон своего набора).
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

  /* Обычный ход: скольжение; конь прыгает, пешка и король чуть подпрыгивают. */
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

  /* Взятие без эффектов: фигура идёт на клетку, как обычным ходом, сбитая растворяется под ней. */
  async function classicCapture(a) {
    const s = a.attacker, v = a.victim;
    const d = Math.hypot(a.to.x - a.from.x, a.to.y - a.from.y) / a.size;
    const ms = Math.min(480, 180 + d * 55);
    await a.all(
      a.moveTo(s, a.to.x, a.to.y, ms, 'inOutCubic', a.attackerType === 'n' ? { arc: a.size * 0.5 } : {}),
      a.wait(ms * 0.55).then(() => a.animate(v, { alpha: 0 }, ms * 0.45, 'outQuad')));
    a.sound('capture');
  }

  LC.Sets.register({
    id: 'classic',
    name: 'Классика',
    author: 'Живые шахматы',
    description: 'Обычные фигуры без анимаций взятия: фигура просто занимает клетку.',
    drawPiece,
    // лакированное дерево: светлые — как слоновая кость, тёмные — как эбеновое дерево
    material: { w: [0.38, 0.7], b: [0.5, 0.78] },
    trace,
    move: classicMove,
    captures: { '*': classicCapture }
  });

  // Экспорт рисовалок для других наборов
  LC.Classic = { drawPiece, trace, SHAPES, DETAILS };
})(typeof window !== 'undefined' ? window : globalThis);
