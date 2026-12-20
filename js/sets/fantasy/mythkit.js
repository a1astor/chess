/* ==========================================================================
 *  «Боги древнего мира: Греция против Египта»: общие детали (LC.Fantasy.Myth).
 *  Цвета и материалы (мрамор, бронза, лён, лазурит, песок), лица, складки, крылья, колонны,
 *  немес, усех, бинты, скарабеи, молнии, песок и камень для анимаций, звуки.
 *  Фракции — greeks.js и egyptians.js, набор — в sets.js.
 * ========================================================================== */
(function (root) {
  'use strict';
  const LC = root.LC, K = LC.Fantasy;
  const { sh, paint, stroke, part: P, PI, OUT, tone, rgba } = K;

  const C = {
    // Греция
    MARBLE: '#f1ece2', MARBD: '#d9d1c1', ROBE: '#f6f2e9', BLUE: '#2f63a9', SKY: '#9cc3e7', GOLD: '#dcac3c', BRONZE: '#c48c3c',
    RED: '#c0392b', SKIN: '#f0cfad', BROWN: '#6c4b2b', WHITEH: '#f4f2ee', ASH: '#7b5b3b', SANDAL: '#7a4b2b', STRAP: '#8a5a36',
    HORSE: '#f8f4ed', MANE: '#c6d5e8', WING: '#fdfcf9', WINGD: '#dfe8f3', BOLT: '#ffd24b', OWL: '#a09da6', OWLL: '#e4e0da',
    LAUREL: '#5f9444', STONE: '#c9c5bb', STONED: '#aeaa9f',
    // Египет
    EGOLD: '#e2b53b', LAPIS: '#2a50a1', TURQ: '#2fa5a2', LINEN: '#f1e6cb', ESKIN: '#c98d5b', JET: '#26222b', JETL: '#3b3542',
    WRAP: '#eadfc0', WRAPD: '#cdbf97', SAND: '#dfbe7a', SANDD: '#c39a55', LION: '#dcab5c', LIOND: '#b8863d', BOB: '#1d1a24',
    CROC: '#5c8a48', CROCD: '#41682f', CROCB: '#d9d79a', CARNEL: '#c8452f'
  };
  K.mat([C.MARBLE, C.MARBD, C.STONE, C.STONED, C.SAND, C.SANDD], 'stone');
  K.mat([C.ROBE, C.BLUE, C.SKY, C.RED, C.LINEN, C.WRAP, C.WRAPD], 'cloth');
  K.mat([C.GOLD, C.BRONZE, C.EGOLD], 'metal');
  K.mat([C.LAPIS, C.TURQ, C.CARNEL], 'varnish');
  K.mat([C.SKIN, C.ESKIN], 'skin');
  K.mat([C.BROWN, C.WHITEH, C.MANE, C.BOB], 'hair');
  K.mat([C.HORSE, C.OWL, C.OWLL], 'fur');
  K.mat([C.LION, C.LIOND], 'skin');
  K.mat([C.JET, C.JETL, C.WING, C.WINGD], 'plain');
  K.mat(C.ASH, 'wood');
  K.mat([C.SANDAL, C.STRAP, C.CROC, C.CROCD, C.CROCB], 'leather');
  K.mat(C.LAUREL, 'leaves');
  K.mat(C.BOLT, 'glow');
  const SANDS = ['#e8cc8e', '#d9b36a', '#c69a52', '#f1dca6'];

  /* ------------------------------- Детали ------------------------------- */
  /** Лицо: глаза с бликом, брови, румянец. o.brow — хмурость, o.liner — подводка (Египет), o.lash — ресницы,
   *  o.glow — светящиеся глаза, o.stone — лицо статуи (без зрачков). */
  function face(c, x, y, r, o) {
    o = o || {};
    const k = K.vis(c, 50, 90), ey = y + r * 0.2, gap = r * 0.37, er = r * 0.135;
    if (!o.stone) for (const sg of [-1, 1]) K.blush(c, x + sg * r * 0.55, y + r * 0.42, r * 0.3, o.blush || '#e8806a', 0.3);
    if (o.glow) P.glowEyes(c, x, ey, gap, er, o.glow);
    else if (o.stone) {
      paint(c, tone(C.STONE, 0.35), q => { sh.ell(q, x - gap, ey, er * 1.25, er); sh.ell(q, x + gap, ey, er * 1.25, er); }, { lw: r * 0.07, tex: false, mat: 'stone' });
    } else {
      P.eyes(c, x, ey, gap, er, o.eye);
      if (k) {
        c.fillStyle = `rgba(255,255,255,${0.9 * k})`;
        c.beginPath(); sh.circle(c, x - gap - er * 0.3, ey - er * 0.35, er * 0.36); sh.circle(c, x + gap - er * 0.3, ey - er * 0.35, er * 0.36); c.fill();
      }
    }
    if (o.liner) {
      stroke(c, OUT, r * 0.075, q => {
        for (const sg of [-1, 1]) {
          q.moveTo(x + sg * (gap - er * 1.5), ey + er * 0.4); q.quadraticCurveTo(x + sg * gap, ey - er * 2, x + sg * (gap + er * 1.5), ey - er * 0.1);
          q.lineTo(x + sg * (gap + er * 3.1), ey + er * 0.1);
        }
      });
    }
    if (o.lash) stroke(c, OUT, r * 0.05, q => { for (const sg of [-1, 1]) sh.line(q, [x + sg * (gap + er * 0.8), ey - er * 0.5, x + sg * (gap + er * 1.7), ey - er * 1.3]); });
    const by = ey - r * (o.liner ? 0.36 : 0.22), bw = r * 0.2, tilt = (o.brow === undefined ? 0.3 : o.brow) * r * 0.1;
    stroke(c, o.browCol || '#5a3a20', r * 0.1, q => {
      sh.line(q, [x - gap - bw, by - tilt, x - gap + bw, by + tilt]);
      sh.line(q, [x + gap + bw, by - tilt, x + gap - bw, by + tilt]);
    });
    if (o.mouth) stroke(c, o.mouth, r * 0.085, q => { q.moveTo(x - r * 0.2, y + r * 0.6); q.quadraticCurveTo(x, y + r * 0.6 + (o.smile === undefined ? 0.1 : o.smile) * r, x + r * 0.2, y + r * 0.6); });
  }
  /** Усы (путь): два завитка от центра (x, y). */
  function mustache(q, x, y, k) {
    q.moveTo(x, y - 0.007 * k);
    q.bezierCurveTo(x - 0.025 * k, y - 0.018 * k, x - 0.06 * k, y - 0.006 * k, x - 0.062 * k, y + 0.022 * k);
    q.quadraticCurveTo(x - 0.045 * k, y + 0.01 * k, x, y + 0.012 * k);
    q.quadraticCurveTo(x + 0.045 * k, y + 0.01 * k, x + 0.062 * k, y + 0.022 * k);
    q.bezierCurveTo(x + 0.06 * k, y - 0.006 * k, x + 0.025 * k, y - 0.018 * k, x, y - 0.007 * k);
    q.closePath();
  }
  /** Складки ткани внутри контура: каждая — [x вверху, y вверху, x внизу, y внизу]. */
  function folds(c, build, list, col, w) {
    c.save(); c.beginPath(); build(c); c.clip();
    stroke(c, col || 'rgba(96,84,70,0.42)', w || 0.008, q => { for (const [x0, y0, x1, y1] of list) { q.moveTo(x0, y0); q.quadraticCurveTo(x0 + (x1 - x0) * 0.25, (y0 + y1) / 2, x1, y1); } });
    c.translate(-0.007, 0);
    stroke(c, 'rgba(255,255,255,0.55)', (w || 0.008) * 0.6, q => { for (const [x0, y0, x1, y1] of list) { q.moveTo(x0, y0); q.quadraticCurveTo(x0 + (x1 - x0) * 0.25, (y0 + y1) / 2, x1, y1); } });
    c.restore();
  }
  /** Меандр — греческий узор-ключ вдоль полосы от x0 до x1, верх на y, высота h, n завитков; sag — прогиб посередине. */
  function meander(c, x0, x1, y, h, n, col, sag) {
    const k = K.vis(c, 60, 110);
    if (!k) return;
    const w = (x1 - x0) / n, X = (x0 + x1) / 2, R = (x1 - x0) / 2;
    const at = (q, x, yy, mv) => { const t = (x - X) / R, Y = yy + (sag || 0) * (1 - t * t); mv ? q.moveTo(x, Y) : q.lineTo(x, Y); };
    c.save(); c.globalAlpha *= k;
    stroke(c, col, h * 0.17, q => {
      for (let i = 0; i < n; i++) {
        const a = x0 + i * w;
        at(q, a, y + h, true); at(q, a, y); at(q, a + w * 0.78, y); at(q, a + w * 0.78, y + h * 0.68); at(q, a + w * 0.34, y + h * 0.68); at(q, a + w * 0.34, y + h * 0.36); at(q, a + w * 0.55, y + h * 0.36);
      }
    });
    c.restore();
  }
  /** Слитное пятно из кругов [x, y, r]: контур только снаружи (облака, песок). */
  function blot(c, col, list, o) {
    o = o || {};
    const b = q => { for (const [x, y, r, ry] of list) ry ? sh.ell(q, x, y, r, ry) : sh.circle(q, x, y, r); };
    stroke(c, OUT, (o.lw || 0.016) * 2, b);
    paint(c, col, b, Object.assign({ line: false, bevel: false, tex: false }, o));
  }
  /** Веточка лавра: стебель дугой из точек [x, y], листья парами. */
  function laurel(c, pts, size, col) {
    col = col || C.LAUREL;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q0 = pts[Math.max(0, i - 1)], q1 = pts[Math.min(pts.length - 1, i + 1)], an = Math.atan2(q1[1] - q0[1], q1[0] - q0[0]);
      paint(c, col, q => { for (const sg of [-1, 1]) { const a = an + sg * 0.65; sh.ell(q, p[0] + Math.cos(a) * size * 0.9, p[1] + Math.sin(a) * size * 0.9, size, size * 0.42, a); } }, { lw: 0.007, tex: false, bevel: 0.006 });
    }
  }
  /** Колонна с каннелюрами: середина x, верх y0, низ y1, полуширина w. */
  function column(c, x, y0, y1, w, col) {
    col = col || C.MARBLE;
    paint(c, col, q => { q.moveTo(x - w * 0.82, y0); q.lineTo(x + w * 0.82, y0); q.quadraticCurveTo(x + w * 1.06, (y0 + y1) / 2, x + w, y1); q.lineTo(x - w, y1); q.quadraticCurveTo(x - w * 1.06, (y0 + y1) / 2, x - w * 0.82, y0); q.closePath(); }, { lw: 0.011 });
    stroke(c, 'rgba(120,108,88,0.65)', w * 0.16, q => { for (const t of [-0.45, 0, 0.45]) sh.line(q, [x + w * t * 0.85, y0 + w * 0.5, x + w * t, y1 - w * 0.3]); });
    stroke(c, 'rgba(255,255,255,0.8)', w * 0.1, q => { for (const t of [-0.45, 0, 0.45]) sh.line(q, [x + w * t * 0.85 + w * 0.16, y0 + w * 0.5, x + w * t + w * 0.16, y1 - w * 0.3]); });
    paint(c, col, q => { sh.rrect(q, x - w * 1.35, y0 - w * 0.42, x + w * 1.35, y0 + w * 0.1, w * 0.15); }, { lw: 0.009, tex: false });
    paint(c, col, q => { sh.rrect(q, x - w * 1.25, y1 - w * 0.38, x + w * 1.25, y1 + w * 0.06, w * 0.2); }, { lw: 0.009, tex: false });
  }
  /** Крыло: корень (0, 0), размах вверх и вправо; n перьев от угла a0 до a1 (радианы, 0 — вправо, −π/2 — вверх). */
  function wing(c, len, o) {
    o = o || {};
    const n = o.n || 7, a0 = o.a0 === undefined ? -1.62 : o.a0, a1 = o.a1 === undefined ? -0.16 : o.a1, col = o.col || C.WING;
    const feather = (an, l, w) => q => {
      const cs = Math.cos(an), sn = Math.sin(an), pt = (u, v) => [u * cs - v * sn, u * sn + v * cs];
      q.moveTo(0, 0); q.quadraticCurveTo(...pt(l * 0.5, -w * 1.15), ...pt(l * 0.9, -w * 0.7)); q.quadraticCurveTo(...pt(l * 1.04, 0), ...pt(l * 0.9, w * 0.7)); q.quadraticCurveTo(...pt(l * 0.5, w * 1.15), 0, 0); q.closePath();
    };
    for (let i = n - 1; i >= 0; i--) {
      const t = i / (n - 1), an = a0 + (a1 - a0) * t, l = len * (1 - 0.42 * t * t - 0.06 * (1 - t));
      paint(c, col, feather(an, l, len * 0.088), { lw: 0.011 });
      stroke(c, 'rgba(120,140,170,0.5)', 0.004, q => sh.line(q, [Math.cos(an) * l * 0.45, Math.sin(an) * l * 0.45, Math.cos(an) * l * 0.88, Math.sin(an) * l * 0.88]));
    }
    for (let i = n - 2; i >= 0; i--) {
      const t = i / (n - 2), an = a0 + 0.1 + (a1 - a0 - 0.1) * t, l = len * (0.6 - 0.16 * t);
      paint(c, o.cover || C.WINGD, feather(an, l, len * 0.08), { lw: 0.01 });
    }
    paint(c, col, q => { const r = len * 0.32; q.moveTo(-0.02, 0.03); q.quadraticCurveTo(Math.cos(a0) * r - 0.05, Math.sin(a0) * r * 0.6, Math.cos(a0) * r, Math.sin(a0) * r); q.quadraticCurveTo(Math.cos((a0 + a1) / 2) * r * 1.25, Math.sin((a0 + a1) / 2) * r * 1.25, Math.cos(a1) * r, Math.sin(a1) * r); q.quadraticCurveTo(r * 0.5, 0.05, -0.02, 0.03); q.closePath(); }, { lw: 0.011 });
  }
  /** Зигзаг молнии-перуна, середина в (0, 0), высота h. */
  function thunder(c, h, o) {
    o = o || {};
    const k = h / 2;
    // o.broken — обломок: верхняя половина отколота
    const b = o.broken ? q => sh.poly(q, [-0.36 * k, -0.3 * k, -0.2 * k, -0.16 * k, -0.08 * k, -0.3 * k, 0.04 * k, -0.14 * k, 0.2 * k, -0.24 * k, 0.4 * k, 0.22 * k, 0.14 * k, 0.24 * k, 0.2 * k, 1 * k, -0.28 * k, 0.12 * k, -0.02 * k, 0.1 * k]) : q => sh.poly(q, [-0.06 * k, -1 * k, 0.3 * k, -0.34 * k, 0.1 * k, -0.3 * k, 0.4 * k, 0.22 * k, 0.14 * k, 0.24 * k, 0.2 * k, 1 * k, -0.28 * k, 0.12 * k, -0.02 * k, 0.1 * k, -0.34 * k, -0.4 * k, -0.08 * k, -0.42 * k]);
    if (!o.col) K.glow(c, 0, 0, h * 0.62, '#ffe27a', o.glow === undefined ? 0.75 : o.glow);
    paint(c, o.col || C.BOLT, b, { lw: 0.013, tex: false, mat: o.mat });
    if (!o.col) stroke(c, 'rgba(255,255,255,0.9)', 0.008, q => sh.line(q, [0, -0.8 * k, 0.16 * k, -0.42 * k, -0.06 * k, -0.36 * k, 0.16 * k, 0.12 * k, 0.04 * k, 0.16 * k, 0.1 * k, 0.6 * k]));
  }
  /** Копьё до земли: рука в (0, 0), вверх up, вниз down. */
  function spear(c, up, down, blade, wood) {
    K.limb(c, wood || C.ASH, 0.02, [0, down, 0, -up + 0.08]);
    paint(c, C.GOLD, q => sh.rrect(q, -0.015, -up + 0.085, 0.015, -up + 0.12, 0.004), { lw: 0.008, tex: false });
    paint(c, blade || C.BRONZE, q => { q.moveTo(0, -up); q.quadraticCurveTo(0.048, -up + 0.055, 0.012, -up + 0.1); q.lineTo(-0.012, -up + 0.1); q.quadraticCurveTo(-0.048, -up + 0.055, 0, -up); q.closePath(); }, { lw: 0.013 });
    stroke(c, 'rgba(255,255,255,0.65)', 0.004, q => sh.line(q, [0, -up + 0.02, 0, -up + 0.09]));
  }
  /** Круглый щит-гоплон: середина (x, y), радиус r, поле col; emblem(c) рисует герб в (0, 0). */
  function hoplon(c, x, y, r, col, emblem) {
    paint(c, C.GOLD, q => sh.circle(q, x, y, r), { lw: 0.016 });
    paint(c, col, q => sh.circle(q, x, y, r * 0.8), { lw: 0.009, mat: 'varnish' });
    for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2 + 0.3; K.rivet(c, x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9, r * 0.05, C.GOLD); }
    c.save(); c.translate(x, y); emblem(c); c.restore();
  }

  /** Усех — египетское ожерелье-воротник: кольца из бусин от шеи (0, y) полушириной w и высотой h. */
  function usekh(c, y, w, h) {
    const band = k => q => { q.moveTo(-w * k, y - 0.004); q.bezierCurveTo(-w * k * 0.95, y + h * k * 1.25, w * k * 0.95, y + h * k * 1.25, w * k, y - 0.004); q.quadraticCurveTo(0, y + 0.02, -w * k, y - 0.004); q.closePath(); };
    for (const [k, col] of [[1, C.EGOLD], [0.9, C.TURQ], [0.72, C.EGOLD], [0.62, C.LAPIS], [0.44, C.EGOLD], [0.34, C.CARNEL]]) paint(c, col, band(k), { lw: 0.007, tex: false, bevel: 0.006 });
    const v = K.vis(c, 60, 110);
    if (v) {
      c.save(); c.globalAlpha *= v; c.fillStyle = 'rgba(255,255,255,0.5)'; c.beginPath();
      for (const k of [0.81, 0.53]) for (let i = 1; i < 12; i++) { const t = i / 12, u = 1 - t, X = w * k * (-u * u * u - 3 * 0.95 * u * u * t + 3 * 0.95 * u * t * t + t * t * t), Y = y + h * k * 1.25 * 3 * u * t; sh.circle(c, X, Y, 0.0045); }
      c.fill(); c.restore();
    }
  }
  /** Немес — полосатый платок фараона на голове с центром (x, y) радиуса r; which: 'back' — крылья и концы, 'front' — налобник. */
  function nemes(c, x, y, r, which) {
    const X = t => x + t * r, Y = t => y + t * r;
    if (which === 'back') {
      const b = q => {
        q.moveTo(X(-0.98), Y(-0.55)); q.bezierCurveTo(X(-1.35), Y(0), X(-1.62), Y(0.5), X(-1.7), Y(1.05)); q.lineTo(X(-1.22), Y(1.18)); q.lineTo(X(-1.2), Y(2)); q.lineTo(X(-0.5), Y(2.05)); q.lineTo(X(-0.55), Y(0.8));
        q.lineTo(X(0.55), Y(0.8)); q.lineTo(X(0.5), Y(2.05)); q.lineTo(X(1.2), Y(2)); q.lineTo(X(1.22), Y(1.18)); q.lineTo(X(1.7), Y(1.05)); q.bezierCurveTo(X(1.62), Y(0.5), X(1.35), Y(0), X(0.98), Y(-0.55)); q.quadraticCurveTo(X(0), Y(-1.5), X(-0.98), Y(-0.55)); q.closePath();
      };
      paint(c, C.LAPIS, b, { lw: 0.015, mat: 'cloth' });
      c.save(); c.beginPath(); b(c); c.clip();
      stroke(c, C.EGOLD, r * 0.15, q => {
        for (const sg of [-1, 1]) {
          for (const t of [0.12, 0.42, 0.72, 1.0]) { q.moveTo(X(sg * 0.5), Y(t - 0.45)); q.lineTo(X(sg * 1.9), Y(t + 0.12)); }
          for (const t of [1.28, 1.56, 1.84]) { q.moveTo(X(sg * 0.4), Y(t)); q.lineTo(X(sg * 1.3), Y(t)); }
        }
      });
      c.restore();
      c.beginPath(); b(c); c.strokeStyle = OUT; c.lineWidth = K.olw(c, 0.015); c.stroke();
      return;
    }
    const d = q => { q.moveTo(X(-1.04), Y(-0.28)); q.bezierCurveTo(X(-1.06), Y(-1.0), X(-0.6), Y(-1.24), X(0), Y(-1.25)); q.bezierCurveTo(X(0.6), Y(-1.24), X(1.06), Y(-1.0), X(1.04), Y(-0.28)); q.quadraticCurveTo(X(0), Y(-0.62), X(-1.04), Y(-0.28)); q.closePath(); };
    paint(c, C.LAPIS, d, { lw: 0.014, mat: 'cloth' });
    c.save(); c.beginPath(); d(c); c.clip();
    stroke(c, C.EGOLD, r * 0.12, q => { for (const t of [-0.78, -0.48, -0.17, 0.17, 0.48, 0.78]) { q.moveTo(X(t * 0.3), Y(-1.3)); q.quadraticCurveTo(X(t * 1.05), Y(-0.95), X(t * 1.15), Y(-0.2)); } });
    c.restore();
    c.beginPath(); d(c); c.strokeStyle = OUT; c.lineWidth = K.olw(c, 0.014); c.stroke();
    paint(c, C.EGOLD, q => { q.moveTo(X(-1.07), Y(-0.36)); q.quadraticCurveTo(X(0), Y(-0.74), X(1.07), Y(-0.36)); q.lineTo(X(1.05), Y(-0.16)); q.quadraticCurveTo(X(0), Y(-0.52), X(-1.05), Y(-0.16)); q.closePath(); }, { lw: 0.011 });
  }
  /** Урей — золотая кобра на налобнике: основание (x, y), размер k. */
  function uraeus(c, x, y, k) {
    paint(c, C.EGOLD, q => {
      q.moveTo(x - 0.008 * k, y); q.bezierCurveTo(x - 0.03 * k, y - 0.02 * k, x - 0.026 * k, y - 0.05 * k, x - 0.01 * k, y - 0.058 * k);
      q.quadraticCurveTo(x, y - 0.072 * k, x + 0.01 * k, y - 0.058 * k); q.bezierCurveTo(x + 0.026 * k, y - 0.05 * k, x + 0.03 * k, y - 0.02 * k, x + 0.008 * k, y); q.closePath();
    }, { lw: 0.009, tex: false });
    paint(c, C.CARNEL, q => sh.ell(q, x, y - 0.028 * k, 0.007 * k, 0.012 * k), { lw: 0.005, tex: false, bevel: 0.004 });
    c.fillStyle = OUT; c.beginPath(); sh.circle(c, x - 0.005 * k, y - 0.056 * k, 0.0028 * k); sh.circle(c, x + 0.005 * k, y - 0.056 * k, 0.0028 * k); c.fill();
  }
  /** Накладная борода фараона: верх (x, y), длина len. */
  function pbeard(c, x, y, len) {
    paint(c, C.LAPIS, q => { q.moveTo(x - 0.017, y); q.lineTo(x + 0.017, y); q.lineTo(x + 0.022, y + len * 0.8); q.quadraticCurveTo(x, y + len * 1.1, x - 0.022, y + len * 0.8); q.closePath(); }, { lw: 0.01 });
    stroke(c, C.EGOLD, 0.006, q => { for (const t of [0.25, 0.5, 0.75]) sh.line(q, [x - 0.015, y + len * t, x + 0.015, y + len * t]); });
  }
  /** Анх: перекрестье в (x, y), размер k, вверх петля. */
  function ankh(c, x, y, k, col) {
    col = col || C.EGOLD;
    const b = q => { q.moveTo(x, y); q.bezierCurveTo(x - 0.06 * k, y - 0.06 * k, x - 0.042 * k, y - 0.13 * k, x, y - 0.13 * k); q.bezierCurveTo(x + 0.042 * k, y - 0.13 * k, x + 0.06 * k, y - 0.06 * k, x, y); sh.line(q, [x - 0.06 * k, y + 0.004 * k, x + 0.06 * k, y + 0.004 * k]); sh.line(q, [x, y, x, y + 0.11 * k]); };
    stroke(c, OUT, 0.022 * k + K.olw(c, K.LW) * 1.3, b);
    stroke(c, col, 0.022 * k, b);
    stroke(c, rgba(tone(col, 0.65), 0.75), 0.006 * k, b);
  }
  /** Пелёнки мумии: полосы бинта внутри контура build, наклон попеременный. */
  function wraps(c, build, x0, x1, y0, y1, step, o) {
    o = o || {};
    const R = K.rng(x0 * 31 + y0 * 17 + 5), list = [];
    for (let y = y0, i = 0; y < y1; y += step, i++) { const t = (o.tilt === undefined ? 0.35 : o.tilt) * step * (i % 2 ? 1 : -1) * (0.6 + R() * 0.8); list.push([y - t, y + t + (o.slope || 0)]); }
    const b = q => { for (const [a, e] of list) { q.moveTo(x0, a); q.quadraticCurveTo((x0 + x1) / 2, (a + e) / 2 + (o.sag === undefined ? 0.012 : o.sag), x1, e); } };
    c.save(); c.beginPath(); build(c); c.clip();
    stroke(c, 'rgba(112,86,44,0.62)', 0.0075, b);
    c.translate(0, 0.006); stroke(c, 'rgba(255,252,238,0.7)', 0.005, b);
    c.restore();
    c.beginPath(); build(c); c.strokeStyle = OUT; c.lineWidth = K.olw(c, o.lw || K.LW); c.stroke();
  }
  /** Скарабей (вид сверху), голова вверх, r — полудлина; o.open — 0…1, насколько раскрыты надкрылья, o.t — фаза ног. */
  function scarab(c, r, o) {
    o = o || {};
    const op = o.open || 0, s = Math.sin(o.t || 0) * 0.18;
    stroke(c, OUT, r * 0.17, q => { for (const sg of [-1, 1]) for (const [y, dy, ph] of [[-0.35, -0.5, 1], [0.1, 0.05, -1], [0.5, 0.6, 1]]) sh.line(q, [sg * r * 0.45, r * y, sg * r * 1.0, r * (y + dy * 0.4 + s * ph), sg * r * 1.2, r * (y + dy * 0.9 + s * ph)]); });
    if (op > 0.05) { c.fillStyle = `rgba(190,245,245,${0.6 * op})`; c.strokeStyle = 'rgba(20,80,90,0.6)'; c.lineWidth = r * 0.05; for (const sg of [-1, 1]) { c.beginPath(); sh.ell(c, sg * r * 0.95 * op, r * 0.35, r * 0.95 * op, r * 0.4, sg * (0.35 + (o.flap || 0) * 0.35)); c.fill(); c.stroke(); } }
    const lw = Math.max(0.006, r * 0.11);
    paint(c, C.EGOLD, q => sh.ell(q, 0, -r * 0.62, r * 0.42, r * 0.28), { lw, tex: false });
    paint(c, C.TURQ, q => sh.ell(q, 0, -r * 0.32, r * 0.58, r * 0.28), { lw, tex: false });
    for (const sg of [-1, 1]) {
      c.save(); c.translate(0, -r * 0.12); c.rotate(-sg * op * 0.9);
      paint(c, C.EGOLD, q => { q.moveTo(0, 0); q.bezierCurveTo(sg * r * 0.75, -r * 0.1, sg * r * 0.8, r * 0.8, 0, r * 1.1); q.closePath(); }, { lw });
      c.restore();
    }
  }
  /** Облачко-опора (0, 0) — середина; s — размер. */
  function cloud(c, x, y, s, o) {
    blot(c, (o && o.col) || '#ffffff', [[x - s * 0.62, y + s * 0.08, s * 0.36], [x - s * 0.15, y - s * 0.14, s * 0.46], [x + s * 0.38, y - s * 0.02, s * 0.4], [x + s * 0.8, y + s * 0.14, s * 0.26]], Object.assign({ flat: true, lw: 0.013 }, o));
    stroke(c, 'rgba(120,150,195,0.6)', s * 0.09, q => { q.arc(x - s * 0.15, y - s * 0.1, s * 0.3, PI * 0.15, PI * 0.75); q.moveTo(x + s * 0.62, y + s * 0.1); q.arc(x + s * 0.4, y + s * 0.02, s * 0.23, PI * 0.1, PI * 0.7); });
  }

  /* --------------------------- Для анимаций --------------------------- */
  /** Песчаные брызги. */
  function sand(a, x, y, o) {
    return a.burst(x, y, Object.assign({ count: 18, colors: SANDS, shape: 'square', speed: 170, size: 1.9, life: 900, gravity: 620, drag: 0.5, angle: -PI / 2, spread: 2.6, floor: y + a.size * 0.28, bounce: 0.1 }, o));
  }
  /** Облачко песчаной пыли. */
  function sandDust(a, x, y, o) { return a.smoke(x, y, Object.assign({ count: 8, speed: 45, size: 8, colors: ['rgba(224,190,122,0.6)', 'rgba(196,156,88,0.5)'] }, o)); }
  /** Мраморная крошка. */
  function chips(a, x, y, o) {
    return a.burst(x, y, Object.assign({ count: 16, colors: ['#f4f0e6', '#d9d1c1', '#bdb5a5', '#ffffff'], shape: 'shard', speed: 220, size: 3.6, life: 1000, gravity: 760, spin: 9, angle: -PI / 2, spread: 2.6, floor: y + a.size * 0.28, bounce: 0.3 }, o));
  }
  function stoneDust(a, x, y, o) { return a.smoke(x, y, Object.assign({ count: 8, speed: 45, size: 8, colors: ['rgba(236,230,216,0.65)', 'rgba(190,182,166,0.5)'] }, o)); }
  /** Перья кружатся в воздухе. */
  function plumes(a, x, y, o) {
    return a.burst(x, y, Object.assign({ count: 9, colors: ['#ffffff', '#eef3fa', '#d5e2f0'], shape: 'leaf', speed: 110, size: 4.2, life: 1300, gravity: 90, drag: 1.6, spin: 5, floor: y + a.size * 0.4 }, o));
  }

  const loadedCanvas = (w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return cv; };
  /** Картинка спрайта, перекрашенная в камень или песок. tint: {gray, light, mul}; mat — материал для видеокарты. */
  function recolor(a, s, t) {
    const src = a.scene.spriteImage(s, true), W = src.width, H = src.height;
    const cv = loadedCanvas(W, H), g = cv.getContext('2d');
    g.drawImage(src, 0, 0);
    const fill = (op, col) => { g.globalCompositeOperation = op; g.fillStyle = col; g.fillRect(0, 0, W, H); };
    fill('saturation', '#808080'); fill('screen', t.light); fill('multiply', t.mul);
    g.globalCompositeOperation = 'destination-in'; g.drawImage(src, 0, 0);
    let mc = null;
    cv._mat = () => {
      if (mc) return mc;
      mc = loadedCanvas(W, H);
      const m = mc.getContext('2d');
      m.drawImage(src, 0, 0); m.globalCompositeOperation = 'source-in'; m.fillStyle = t.mat || 'rgb(26,44,0)'; m.fillRect(0, 0, W, H);
      return mc;
    };
    return cv;
  }
  /** Остановить куклу: спрайт остаётся картинкой в этой позе. */
  function freeze(a, s) {
    if (!s.puppet) return;
    const fr = a.scene.spriteImage(s, true), pad = s.pad, mc = s.puppet.matFrame();
    fr._mat = () => mc;
    K.unpuppet(s); s.image = fr; s.pad = pad;
  }
  const toStone = (a, s) => recolor(a, s, { light: '#5b574e', mul: '#e9e4d8' });
  const toSand = (a, s) => recolor(a, s, { light: '#54492f', mul: '#ecca86' });
  /** Картинка спрайта, обмотанная бинтами снизу до доли k (0…1). */
  function bandaged(a, s, k, base) {
    const src = base || a.scene.spriteImage(s, true), W = src.width, H = src.height, ext = 1 + 2 * (s.pad || 0), U = W / ext;
    const cv = loadedCanvas(W, H), g = cv.getContext('2d');
    g.drawImage(src, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    const cx = W / 2, y0 = H / 2 + 0.36 * U, y1 = H / 2 - 0.5 * U, n = 13, R = K.rng(7), st = (y0 - y1) / n;
    for (let i = 0; i < n; i++) {
      const p = Math.max(0, Math.min(1, k * n - i));
      if (p <= 0) break;
      const y = y0 - st * (i + 0.5), t = (i % 2 ? 1 : -1) * U * (0.03 + R() * 0.03), xa = cx - U * 0.5, xb = xa + U * p, w = st * 1.3;
      g.beginPath(); g.moveTo(xa, y - t); g.lineTo(xb, y - t + 2 * t * p); g.lineWidth = w; g.strokeStyle = 'rgba(84,62,28,0.75)'; g.stroke();
      g.beginPath(); g.moveTo(xa, y - t); g.lineTo(xb, y - t + 2 * t * p); g.lineWidth = w * 0.86; g.strokeStyle = i % 3 ? C.WRAP : '#f4ebd2'; g.stroke();
      g.beginPath(); g.moveTo(xa, y - t + w * 0.22); g.lineTo(xb, y - t + 2 * t * p + w * 0.22); g.lineWidth = w * 0.12; g.strokeStyle = 'rgba(140,112,62,0.5)'; g.stroke();
    }
    const mf = src._mat, sm = mf && mf();
    cv._mat = () => sm;
    return cv;
  }

  /** Молния с неба в точку (x, y) (координаты доски рядом со спрайтом at): разряды и вспышка. */
  /** Точка (ux, uy) фигуры s в координатах слоя, привязанного к спрайту to: в объёме иначе, чем на полу (K.world). */
  function at2(a, to, s, ux, uy, bone) {
    const p = K.world(a, s, ux, uy, bone);
    return a.view && a.view.unlift ? a.view.unlift(to, p.x, p.y) : p;
  }
  /** Рисует fn единым слоем с прозрачностью al: накладывающиеся детали не просвечивают. R — полуразмер слоя в клетках. */
  function solid(ctx, S, al, R, fn) {
    if (al <= 0.01) return;
    if (al >= 0.995) { fn(ctx); return; }
    const m = ctx.getTransform(), k = Math.hypot(m.a, m.b) || 1, n = Math.min(1400, Math.max(2, Math.ceil(2 * R * k))), cv = solid.cv || (solid.cv = document.createElement('canvas'));
    cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.setTransform(n / (2 * R), 0, 0, n / (2 * R), n / 2, n / 2); g.lineJoin = ctx.lineJoin; g.lineCap = ctx.lineCap;
    fn(g);
    const al0 = ctx.globalAlpha; ctx.globalAlpha = al0 * al; ctx.drawImage(cv, -R, -R, 2 * R, 2 * R); ctx.globalAlpha = al0;
  }
  function skyBolt(a, at, x, y, o) {
    o = o || {};
    const S = a.size, u = a.unit, col = o.col || '#ffe27a';
    const top = { x: x + (o.dx === undefined ? a.rand(-0.35, 0.35) : o.dx) * S, y: Math.min(y - S * 1.2, (o.top === undefined ? y - S * 2.4 : o.top)) };
    let path = K.bolt(top.x, top.y, x, y, 0.45, 5), side = null, n = 0;
    a.sound('thunder'); a.sound('zap');
    return a.effect(o.ms || 300, (ctx, t) => {
      if (n++ % 3 === 0) {
        path = K.bolt(top.x, top.y, x, y, 0.45, 5);
        const p = path[(path.length * 0.55) | 0]; side = K.bolt(p[0], p[1], p[0] + a.rand(-0.5, 0.5) * S, p[1] + S * 0.6, 0.6, 4);
      }
      ctx.globalAlpha = t < 0.75 ? 1 : (1 - t) / 0.25;
      K.drawBolt(ctx, path, u, col, (o.k || 1) * (1 + 0.3 * Math.sin(t * 40)));
      if (side) K.drawBolt(ctx, side, u, col, 0.45);
      K.glow(ctx, x, y, S * 0.36, col, 0.5 * (1 - t));
    }, 'over', at);
  }
  /** Лента-бинт от точки p к точке q (доска): k — доля вытянутости, волна гаснет с sway. */
  function ribbon(ctx, p, q, k, w, sway, ph) {
    const dx = q.x - p.x, dy = q.y - p.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, N = 18, pts = [];
    for (let i = 0; i <= N; i++) { const t = i / N * k, s = Math.sin(t * 9 + ph) * sway * Math.sin(PI * Math.min(1, t * 1.05)); pts.push([p.x + dx * t + nx * s, p.y + dy * t + ny * s]); }
    for (const [lw, col] of [[w * 1.5, OUT], [w, C.WRAP], [w * 0.2, 'rgba(140,112,62,0.55)']]) {
      ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); pts.forEach((e, i) => i ? ctx.lineTo(e[0], e[1]) : ctx.moveTo(e[0], e[1])); ctx.stroke();
    }
  }
  /** Горка песка на клетке (след после взятия). */
  function sandDecal(c, S, R, o) {
    const r = (o.r || 0.4) * S;
    const g = c.createRadialGradient(0, -r * 0.08, 0, 0, 0, r);
    g.addColorStop(0, 'rgba(232,204,142,0.95)'); g.addColorStop(0.65, 'rgba(214,174,104,0.75)'); g.addColorStop(1, 'rgba(196,154,82,0)');
    c.save(); c.scale(1, 0.42);
    // лучистая клякса: песок разлетелся неровно
    c.fillStyle = g; c.beginPath();
    const n = 26, rr = []; for (let i = 0; i < n; i++) rr.push(r * (i % 2 ? 0.62 + R() * 0.16 : 0.84 + R() * 0.3));
    for (let i = 0; i <= n; i++) { const i1 = i % n, i2 = (i + 1) % n, a1 = i / n * PI * 2, a2 = (i + 1) / n * PI * 2, mx = (Math.cos(a1) * rr[i1] + Math.cos(a2) * rr[i2]) / 2, my = (Math.sin(a1) * rr[i1] + Math.sin(a2) * rr[i2]) / 2; i ? c.quadraticCurveTo(Math.cos(a1) * rr[i1], Math.sin(a1) * rr[i1], mx, my) : c.moveTo(mx, my); }
    c.fill(); c.restore();
    for (let i = 0; i < 70; i++) { const an = R() * PI * 2, d = r * Math.sqrt(R()) * 1.3; c.fillStyle = SANDS[(R() * 4) | 0]; c.fillRect(Math.cos(an) * d, Math.sin(an) * d * 0.42, S * 0.014, S * 0.014); }
  }
  /** Обрывки бинтов на клетке (след после взятия). */
  function wrapDecal(c, S, R) {
    for (let i = 0; i < 5; i++) {
      const x = (R() - 0.5) * 0.6 * S, y = (R() - 0.5) * 0.24 * S, an = R() * PI, l = S * (0.1 + R() * 0.12);
      const b = () => { c.beginPath(); c.moveTo(x - Math.cos(an) * l, y - Math.sin(an) * l * 0.4); c.quadraticCurveTo(x + S * 0.05, y - S * 0.06, x + Math.cos(an) * l, y + Math.sin(an) * l * 0.4); c.stroke(); };
      c.lineCap = 'round';
      c.strokeStyle = 'rgba(60,44,20,0.75)'; c.lineWidth = S * 0.042; b();
      c.strokeStyle = C.WRAP; c.lineWidth = S * 0.028; b();
    }
  }

  /* ------------------------------- Звуки ------------------------------- */
  function defineSounds() {
    const Snd = LC.Sound;
    if (!Snd || !Snd.define) return;
    Snd.define('sandstorm', (c, o, p, h) => { h.noise({ filter: 'bandpass', f0: 420, f1: 1100, sweep: 1.1, dur: 1.5, gain: 0.55, q: 0.6, attack: 0.3 }); h.noise({ filter: 'highpass', f0: 4200, dur: 1.4, gain: 0.13, attack: 0.35 }); });
    Snd.define('sandfall', (c, o, p, h) => { h.noise({ filter: 'highpass', f0: 3000, f1: 1800, sweep: 1.2, dur: 1.4, gain: 0.22, attack: 0.15 }); h.noise({ filter: 'bandpass', f0: 900, dur: 1.1, gain: 0.12, q: 0.6, attack: 0.2 }); });
    Snd.define('wingbeat', (c, o, p, h) => { h.noise({ filter: 'lowpass', f0: 900, f1: 250, sweep: 0.2, dur: 0.24, gain: 0.5, attack: 0.04 }); });
    Snd.define('neigh', (c, o, p, h) => { for (let i = 0; i < 6; i++) h.tone({ f0: 900 - i * 70, f1: 760 - i * 70, sweep: 0.07, dur: 0.1, gain: 0.07, type: 'sawtooth', delay: i * 0.075 }); h.noise({ filter: 'bandpass', f0: 1300, dur: 0.5, gain: 0.12, q: 1.5 }); });
    Snd.define('hoot', (c, o, p, h) => { for (const [d, l] of [[0, 0.14], [0.22, 0.4]]) h.tone({ f0: 420, f1: 360, sweep: l, dur: l, gain: 0.16, type: 'sine', delay: d, attack: 0.03 }); });
    Snd.define('wrapping', (c, o, p, h) => { for (let i = 0; i < 7; i++) h.noise({ filter: 'bandpass', f0: 1500 + (i % 2) * 700, f1: 800, sweep: 0.1, dur: 0.12, gain: 0.3, q: 1.4, delay: i * 0.11 }); });
    Snd.define('petrify', (c, o, p, h) => { for (let i = 0; i < 10; i++) h.noise({ filter: 'bandpass', f0: 900 + Math.random() * 1600, dur: 0.035, gain: 0.35, q: 4, delay: i * 0.06 + Math.random() * 0.03 }); h.tone({ f0: 180, f1: 70, sweep: 0.7, dur: 0.8, gain: 0.22, type: 'triangle' }); });
    Snd.define('marble', (c, o, p, h) => { h.tone({ f0: 120, f1: 45, dur: 0.3, gain: 0.5 }); h.noise({ f0: 2200, f1: 400, sweep: 0.3, dur: 0.4, gain: 0.8 }); for (let i = 0; i < 6; i++) h.noise({ filter: 'bandpass', f0: 1800 + Math.random() * 1500, dur: 0.03, gain: 0.3, q: 3, delay: 0.1 + Math.random() * 0.4 }); });
    Snd.define('skitter', (c, o, p, h) => { for (let i = 0; i < 26; i++) h.noise({ filter: 'bandpass', f0: 3200 + Math.random() * 2600, dur: 0.014, gain: 0.22, q: 5, delay: i * 0.04 + Math.random() * 0.03 }); });
    Snd.define('riddle', (c, o, p, h) => { [294, 311, 392].forEach((f, i) => { h.tone({ f0: f, dur: 0.6, gain: 0.09, type: 'triangle', delay: i * 0.16 }); h.tone({ f0: f * 2, dur: 0.4, gain: 0.03, delay: i * 0.16 }); }); });
    Snd.define('lion', (c, o, p, h) => { h.tone({ f0: 170, f1: 75, sweep: 0.6, dur: 0.75, gain: 0.3, type: 'sawtooth', attack: 0.06 }); h.noise({ filter: 'lowpass', f0: 800, f1: 250, sweep: 0.6, dur: 0.75, gain: 0.45, attack: 0.06 }); });
    Snd.define('gong', (c, o, p, h) => { [98, 147, 223, 311, 466].forEach((f, i) => h.tone({ f0: f, f1: f * 0.985, sweep: 1.4, dur: 1.7 - i * 0.22, gain: 0.16 - i * 0.025, type: i % 2 ? 'triangle' : 'sine' })); h.noise({ filter: 'bandpass', f0: 1800, dur: 0.2, gain: 0.2, q: 0.8 }); });
    Snd.define('splashy', (c, o, p, h) => { h.noise({ filter: 'bandpass', f0: 700, f1: 2400, sweep: 0.25, dur: 0.5, gain: 0.6, q: 0.7 }); h.tone({ f0: 240, f1: 90, dur: 0.2, gain: 0.25 }); });
    Snd.define('snap', (c, o, p, h) => { h.tone({ f0: 320, f1: 90, dur: 0.08, gain: 0.5, type: 'square' }); h.noise({ filter: 'bandpass', f0: 1400, dur: 0.07, gain: 0.9, q: 1.5 }); });
    Snd.define('lyre', (c, o, p, h) => { [523, 659, 784, 1047].forEach((f, i) => { h.tone({ f0: f, dur: 0.7, gain: 0.07, type: 'triangle', delay: i * 0.07 }); }); });
    Snd.define('hiss', (c, o, p, h) => { h.noise({ filter: 'highpass', f0: 3800, dur: 0.6, gain: 0.3, attack: 0.08 }); });
    Snd.define('march', (c, o, p, h) => { for (let i = 0; i < 4; i++) { h.tone({ f0: 110, f1: 60, dur: 0.09, gain: 0.3, delay: i * 0.15 }); h.noise({ f0: 700, dur: 0.06, gain: 0.35, delay: i * 0.15 }); } });
  }

  K.Myth = {
    C, SANDS, face, mustache, folds, meander, blot, laurel, column, wing, thunder, spear, hoplon, usekh, nemes, uraeus, pbeard, ankh, wraps, scarab, cloud,
    sand, sandDust, chips, stoneDust, plumes, toStone, toSand, freeze, bandaged, solid, at: at2, skyBolt, ribbon, sandDecal, wrapDecal
  };
  defineSounds();
})(typeof window !== 'undefined' ? window : globalThis);
