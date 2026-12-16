/* ==========================================================================
 *  Доска на Canvas: отрисовка, выделения, стрелки, перетаскивание,
 *  цикл анимации сцен.
 * ========================================================================== */
(function (root) {
  'use strict';
  const LC = root.LC;

  // texture: wood — паркет, stone — плиты, marble — мрамор, plain — гладкая
  const THEMES = {
    wood: { name: 'Дерево', light: '#ecd6b0', dark: '#b07f52', frame: '#3d2616', coordLight: '#a8774c', coordDark: '#f0dcba', texture: 'wood' },
    green: { name: 'Турнирная', light: '#eeeed2', dark: '#769656', frame: '#263020', coordLight: '#769656', coordDark: '#eeeed2', texture: 'plain' },
    blue: { name: 'Лёд', light: '#dee3e6', dark: '#8ca2ad', frame: '#26323a', coordLight: '#7d93a0', coordDark: '#eef2f4', texture: 'marble' },
    stone: { name: 'Камень', light: '#d3d0c8', dark: '#8a857d', frame: '#2d2a27', coordLight: '#7e7971', coordDark: '#e2dfd8', texture: 'stone' },
    night: { name: 'Ночь', light: '#434b62', dark: '#2a3042', frame: '#12141c', coordLight: '#7c86a6', coordDark: '#a4aecb', texture: 'marble' }
  };

  /* ------------------------- Текстуры клеток ------------------------- */
  function rng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function rgbOf(h) {
    h = String(h).replace('#', '');
    if (h.length === 3) h = h.split('').map(x => x + x).join('');
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  /** Цвет темнее (k < 0) или светлее (k > 0), с прозрачностью al. */
  function shade(h, k, al) {
    const c = rgbOf(h).map(v => Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k)));
    return `rgba(${c[0]},${c[1]},${c[2]},${al === undefined ? 1 : al})`;
  }

  let noiseTile = null;
  function noise() {
    if (noiseTile) return noiseTile;
    const N = 160, c = document.createElement('canvas');
    c.width = c.height = N;
    const g = c.getContext('2d'), im = g.createImageData(N, N), R = rng(7);
    for (let i = 0; i < N * N; i++) {
      const v = 128 + (R() - 0.5) * 120;
      im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v;
      im.data[i * 4 + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return (noiseTile = c);
  }

  /** Прожилка мрамора: ломаная с ответвлениями. */
  function veinPts(R, x0, y0, x1, y1, rough, depth) {
    if (depth <= 0) return [[x0, y0], [x1, y1]];
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, len = Math.hypot(x1 - x0, y1 - y0);
    const off = (R() - 0.5) * len * rough;
    const nx = -(y1 - y0) / (len || 1), ny = (x1 - x0) / (len || 1);
    const a = veinPts(R, x0, y0, mx + nx * off, my + ny * off, rough, depth - 1);
    return a.concat(veinPts(R, mx + nx * off, my + ny * off, x1, y1, rough, depth - 1).slice(1));
  }
  function drawVein(g, R, x0, y0, x1, y1, s, col, light) {
    const k = light ? -0.34 : 0.3;
    const pts = veinPts(R, x0, y0, x1, y1, 0.42, 6);
    const line = (p, w, al) => {
      g.strokeStyle = shade(col, k, al); g.lineWidth = w; g.lineJoin = 'round'; g.lineCap = 'round';
      g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke();
    };
    line(pts, s * 0.045, 0.05);
    line(pts, Math.max(0.6, s * 0.012), 0.16);
    line(pts, Math.max(0.5, s * 0.005), 0.32);
    for (let b = 0; b < 3; b++) {
      const i = 4 + Math.floor(R() * (pts.length - 8)), p = pts[i];
      const an = Math.atan2(y1 - y0, x1 - x0) + (R() < 0.5 ? 1 : -1) * (0.4 + R() * 0.6), L = s * (0.15 + R() * 0.35);
      line(veinPts(R, p[0], p[1], p[0] + Math.cos(an) * L, p[1] + Math.sin(an) * L, 0.5, 4), Math.max(0.5, s * 0.004), 0.24);
    }
  }

  const TEX = {
    plain(g, x, y, s, col, light, R) {
      g.fillStyle = col; g.fillRect(x, y, s, s);
      const lg = g.createLinearGradient(x, y, x + s, y + s);
      lg.addColorStop(0, 'rgba(255,255,255,0.05)'); lg.addColorStop(1, 'rgba(0,0,0,0.05)');
      g.fillStyle = lg; g.fillRect(x, y, s, s);
    },
    wood(g, x, y, s, col, light, R) {
      g.fillStyle = col; g.fillRect(x, y, s, s);
      g.save();
      g.translate(x + s / 2, y + s / 2);
      if (R() < 0.5) g.rotate(Math.PI / 2);
      g.translate(-s / 2, -s / 2);
      // широкие полосы оттенка
      for (let i = 0; i < 5; i++) {
        const yy = R() * s, hh = s * (0.08 + R() * 0.22);
        g.fillStyle = shade(col, R() < 0.5 ? -0.12 : 0.08, 0.35);
        g.fillRect(0, yy, s, hh);
      }
      // волокна
      const n = 22 + Math.floor(R() * 10);
      const f = 2 + R() * 3, ph = R() * 6;
      for (let i = 0; i < n; i++) {
        const y0 = (i + R()) / n * s, a = s * (0.006 + R() * 0.02);
        g.strokeStyle = shade(col, R() < 0.75 ? -0.28 - R() * 0.2 : 0.18, 0.12 + R() * 0.22);
        g.lineWidth = Math.max(0.5, s * (0.003 + R() * 0.012));
        g.beginPath();
        for (let k = 0; k <= 12; k++) {
          const t = k / 12;
          const yy = y0 + Math.sin(t * f + ph + i * 0.25) * a + Math.sin(t * 11 + i) * a * 0.25;
          k ? g.lineTo(t * s, yy) : g.moveTo(-1, yy);
        }
        g.stroke();
      }
      // сучок
      if (R() < 0.22) {
        const kx = s * (0.2 + R() * 0.6), ky = s * (0.2 + R() * 0.6);
        for (let r = 4; r >= 1; r--) {
          g.strokeStyle = shade(col, -0.35, 0.18 + 0.06 * (4 - r));
          g.lineWidth = Math.max(0.6, s * 0.008);
          g.beginPath(); g.ellipse(kx, ky, s * 0.035 * r, s * 0.012 * r, 0, 0, Math.PI * 2); g.stroke();
        }
      }
      // лак: блик поперёк волокон
      const sh = g.createLinearGradient(0, 0, 0, s);
      sh.addColorStop(0, 'rgba(255,255,255,0.10)'); sh.addColorStop(0.45, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.08)');
      g.fillStyle = sh; g.fillRect(0, 0, s, s);
      g.restore();
    },
    stone(g, x, y, s, col, light, R) {
      g.fillStyle = shade(col, (R() - 0.5) * 0.08); g.fillRect(x, y, s, s);
      // пятна
      for (let i = 0; i < 9; i++) {
        const cx = x + R() * s, cy = y + R() * s, r = s * (0.12 + R() * 0.35);
        const rg = g.createRadialGradient(cx, cy, 0, cx, cy, r);
        const c = shade(col, R() < 0.55 ? -0.14 : 0.12, 0.3);
        rg.addColorStop(0, c); rg.addColorStop(1, shade(col, 0, 0));
        g.fillStyle = rg; g.fillRect(x, y, s, s);
      }
      // крапинки
      for (let i = 0; i < 70; i++) {
        g.fillStyle = shade(col, R() < 0.6 ? -0.4 : 0.35, 0.18 + R() * 0.25);
        g.beginPath(); g.arc(x + R() * s, y + R() * s, Math.max(0.4, s * (0.002 + R() * 0.006)), 0, Math.PI * 2); g.fill();
      }
      // трещина
      if (R() < 0.28) {
        let px = x + R() * s, py = y + (R() < 0.5 ? 0 : s);
        const dir = py === y ? 1 : -1;
        const pts = [[px, py]];
        for (let k = 0; k < 5; k++) { px += (R() - 0.5) * s * 0.25; py += dir * s * (0.06 + R() * 0.1); pts.push([px, py]); }
        const line = (dx, dy) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0] + dx, p[1] + dy) : g.moveTo(p[0] + dx, p[1] + dy)); g.stroke(); };
        g.lineWidth = Math.max(0.6, s * 0.008);
        g.strokeStyle = shade(col, 0.4, 0.25); line(0.8, 0.8);
        g.strokeStyle = shade(col, -0.5, 0.35); line(0, 0);
      }
    },
    marble(g, x, y, s, col, light, R) {
      g.fillStyle = col; g.fillRect(x, y, s, s);
      for (let i = 0; i < 6; i++) {
        const cx = x + R() * s, cy = y + R() * s, r = s * (0.2 + R() * 0.4);
        const rg = g.createRadialGradient(cx, cy, 0, cx, cy, r);
        rg.addColorStop(0, shade(col, R() < 0.5 ? -0.08 : 0.1, 0.35)); rg.addColorStop(1, shade(col, 0, 0));
        g.fillStyle = rg; g.fillRect(x, y, s, s);
      }
      if (!this.noVeins) for (let v = 0; v < 2; v++) {
        const a = R() * Math.PI;
        const cx = x + s / 2 + (R() - 0.5) * s * 0.5, cy = y + s / 2 + (R() - 0.5) * s * 0.5;
        drawVein(g, R, cx - Math.cos(a) * s, cy - Math.sin(a) * s, cx + Math.cos(a) * s, cy + Math.sin(a) * s, s, col, light);
      }
      const sh = g.createLinearGradient(x, y, x + s, y + s);
      sh.addColorStop(0, 'rgba(255,255,255,0.10)'); sh.addColorStop(0.5, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.06)');
      g.fillStyle = sh; g.fillRect(x, y, s, s);
    }
  };

  /** Одна текстурная клетка (для доски и превью). */
  function paintSquare(g, x, y, s, col, kind, light, seed, noVeins) {
    const R = rng(seed);
    g.save();
    g.beginPath(); g.rect(x, y, s, s); g.clip();
    (TEX[kind] || TEX.plain).call({ noVeins: !!noVeins }, g, x, y, s, col, light, R);
    // мелкое зерно
    g.globalAlpha = kind === 'plain' ? 0.05 : 0.09;
    g.globalCompositeOperation = 'overlay';
    g.fillStyle = g.createPattern(noise(), 'repeat');
    g.fillRect(x, y, s, s);
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    // фаска клетки
    const b = Math.max(1, s * (kind === 'stone' ? 0.035 : 0.022));
    g.fillStyle = `rgba(255,255,255,${kind === 'stone' ? 0.16 : 0.1})`;
    g.fillRect(x, y, s, b); g.fillRect(x, y + b, b, s - b);
    g.fillStyle = `rgba(0,0,0,${kind === 'stone' ? 0.22 : 0.12})`;
    g.fillRect(x, y + s - b, s, b); g.fillRect(x + s - b, y, b, s - b);
    if (kind === 'stone' || kind === 'wood') {
      g.strokeStyle = kind === 'stone' ? 'rgba(20,14,8,0.5)' : 'rgba(40,20,5,0.3)';
      g.lineWidth = Math.max(1, s * (kind === 'stone' ? 0.018 : 0.008));
      g.strokeRect(x, y, s, s);
    }
    g.restore();
  }

  /** Фон всей доски: клетки, свет сверху-слева, затенение к краям. */
  function boardBackground(th, px) {
    const c = document.createElement('canvas');
    c.width = c.height = px;
    const g = c.getContext('2d'), s = px / 8, kind = th.texture || 'plain';
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
      const light = (r + f) % 2 === 0;
      const x0 = Math.round(f * s), y0 = Math.round(r * s), x1 = Math.round((f + 1) * s), y1 = Math.round((r + 1) * s);
      paintSquare(g, x0, y0, Math.max(x1 - x0, y1 - y0), light ? th.light : th.dark, kind, light, 1013 + r * 8 + f, kind === 'marble');
    }
    if (kind === 'marble') {
      // сквозные прожилки: свои для светлых и для тёмных клеток
      const R = rng(77);
      [true, false].forEach(light => {
        g.save();
        g.beginPath();
        for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) if (((r + f) % 2 === 0) === light) g.rect(Math.round(f * s), Math.round(r * s), Math.ceil(s), Math.ceil(s));
        g.clip();
        for (let v = 0; v < 7; v++) {
          const a = 0.5 + R() * 0.6 + (R() < 0.3 ? 1.2 : 0), cx = R() * px, cy = R() * px;
          drawVein(g, R, cx - Math.cos(a) * px * 0.7, cy - Math.sin(a) * px * 0.7, cx + Math.cos(a) * px * 0.7, cy + Math.sin(a) * px * 0.7, s * 1.4, light ? th.light : th.dark, light);
        }
        g.restore();
      });
    }
    const L = g.createRadialGradient(px * 0.28, px * 0.2, 0, px * 0.28, px * 0.2, px * 0.95);
    L.addColorStop(0, 'rgba(255,246,225,0.13)'); L.addColorStop(1, 'rgba(255,246,225,0)');
    g.fillStyle = L; g.fillRect(0, 0, px, px);
    const V = g.createRadialGradient(px / 2, px / 2, px * 0.32, px / 2, px / 2, px * 0.78);
    V.addColorStop(0, 'rgba(0,0,0,0)'); V.addColorStop(1, 'rgba(0,0,0,0.3)');
    g.fillStyle = V; g.fillRect(0, 0, px, px);
    // доска «утоплена» в рамку
    const e = px * 0.022;
    [[0, 0, px, e, 0, 0, 0, e], [0, px - e, px, e, 0, px, 0, px - e], [0, 0, e, px, 0, 0, e, 0], [px - e, 0, e, px, px, 0, px - e, 0]].forEach(([x, y, w, h, gx0, gy0, gx1, gy1]) => {
      const eg = g.createLinearGradient(gx0, gy0, gx1, gy1);
      eg.addColorStop(0, 'rgba(0,0,0,0.38)'); eg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = eg; g.fillRect(x, y, w, h);
    });
    return c;
  }
  const HL = {
    last: 'rgba(255, 208, 60, 0.36)', sel: 'rgba(255, 208, 60, 0.62)', dot: 'rgba(10, 10, 10, 0.24)',
    check: 'rgba(235, 30, 30, 0.85)', good: 'rgba(60, 200, 90, 0.5)', bad: 'rgba(230, 50, 50, 0.5)', arrow: 'rgba(40, 170, 80, 0.8)'
  };

  class BoardView {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.board = new Int8Array(128);
      this.flipped = false;
      this.sq = 60; this.size = 480; this.dpr = 1;
      this.lastMove = null;
      this.selected = -1;
      this.targets = [];
      this.checkSq = -1;
      this.arrows = [];
      this.marks = new Map();
      this.fallen = -1;
      this.scenes = [];
      this.cinema = true;        // режиссура боя: камера, затемнение, стоп-кадры
      this.cam = { x: 0, y: 0, z: 1, dim: 0, dx: 0, dy: 0, dr: 0 };
      this.camPunch = 0;         // короткий «толчок» камеры при ударе
      this.clock = 0;            // время цикла отрисовки, мс
      this.decals = [];          // следы на клетках после взятий
      this.running = false;
      this.pending = false;
      this.handlers = {};
      this.interactive = true;
      this.drag = null;
      this.hover = -1;
      this.themeId = 'wood';
      this.useSetTheme = true;
      this.coords = true;
      this.showTargets = true;
      this._bind();
      if (root.ResizeObserver) { this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(canvas); }
      root.addEventListener('resize', () => this.resize());
      LC.Sets.onChange(() => this.requestRender());
      this.resize();
    }

    get theme() {
      const st = this.useSetTheme ? LC.Sets.boardTheme(LC.Sets.current()) : null;
      const th = Object.assign({}, HL, THEMES[this.themeId] || THEMES.wood, st || {});
      if (st && !st.texture) th.texture = 'plain';
      return th;
    }

    resize() {
      const size = Math.floor(this.canvas.clientWidth || this.canvas.parentElement.clientWidth);
      if (!size) return;
      const dpr = root.devicePixelRatio || 1;
      if (size === this.size && dpr === this.dpr && this.canvas.width === Math.round(size * dpr)) return;
      this.dpr = dpr;
      this.size = size;
      this.sq = size / 8;
      this.canvas.width = Math.round(size * dpr);
      this.canvas.height = Math.round(size * dpr);
      if (this.cam.z === 1) { this.cam.x = size / 2; this.cam.y = size / 2; }
      this.render();
    }

    setBoard(src) {
      if (src instanceof LC.Position) this.board.set(src.board);
      else this.board.set(src);
      this.requestRender();
    }

    /** Во сколько раз картинки фигур подробнее клетки: при наезде камеры нужно больше точек. */
    get res() { return this.cam.z > 1.02 ? 1.6 : 1; }
    pieceImage(type, color) {
      return LC.Sets.image(LC.Sets.current(), color, type, Math.round(this.sq * this.dpr * this.res));
    }

    center(sq) {
      const f = sq & 7, r = sq >> 4;
      const col = this.flipped ? 7 - f : f, row = this.flipped ? r : 7 - r;
      return { x: (col + 0.5) * this.sq, y: (row + 0.5) * this.sq };
    }

    sqAt(x, y) {
      const col = Math.floor(x / this.sq), row = Math.floor(y / this.sq);
      if (col < 0 || col > 7 || row < 0 || row > 7) return -1;
      const f = this.flipped ? 7 - col : col, r = this.flipped ? row : 7 - row;
      return r * 16 + f;
    }

    clearSelection() { this.selected = -1; this.targets = []; this.requestRender(); }

    /* --------------------------- Анимация --------------------------- */
    newScene() {
      const sc = new LC.Anim.Scene(this);
      this.scenes.push(sc);
      this._loop();
      return sc;
    }
    finishScene(sc) {
      sc.finished = true;
      sc.sprites.length = 0;
      sc.hidden.clear();
      sc.effects = sc.effects.filter(e => e.dur !== Infinity);
      this.requestRender();
    }
    isAnimating() { return this.scenes.some(s => !s.finished); }
    fastForward() { this.scenes.forEach(s => { if (!s.finished) s.speed = Math.max(s.speed, 8); }); }
    clearScenes() { this.scenes.forEach(s => { s.finished = true; s.particles.length = 0; s.frags.length = 0; s.effects.length = 0; }); this.scenes = []; this.clearDecals(); }

    /* ---------------------- Камера и следы на клетках ---------------------- */
    addDecal(d) {
      d.born = this.clock;
      this.decals.push(d);
      if (this.decals.length > 12) this.decals.shift();
      this._loop();
    }
    clearDecals() { if (this.decals.length) { this.decals.length = 0; this.requestRender(); } }

    _camTarget() {
      if (!this.cinema) return null;
      for (let i = this.scenes.length - 1; i >= 0; i--) {
        const sc = this.scenes[i];
        if (!sc.finished && sc.focus) return sc.focus;
      }
      return null;
    }
    /** Плавно ведёт камеру к цели; true — камера в покое на всей доске. */
    _camStep(dt) {
      const c = this.cam, f = this._camTarget(), h = this.size / 2;
      const k = 1 - Math.exp(-dt / (f ? 150 : 200));
      const tz = f ? f.z : 1, tx = f ? f.x : h, ty = f ? f.y : h;
      c.z += (tz - c.z) * k; c.x += (tx - c.x) * k; c.y += (ty - c.y) * k;
      c.dim += ((f ? 1 : 0) - c.dim) * k;
      if (f) {
        if (c.dim < 0.05) { c.dx = f.dc.x; c.dy = f.dc.y; c.dr = f.dc.r; }
        else { c.dx += (f.dc.x - c.dx) * k; c.dy += (f.dc.y - c.dy) * k; c.dr += (f.dc.r - c.dr) * k; }
      }
      this.camPunch = this.camPunch > 0.001 ? this.camPunch * Math.exp(-dt / 90) : 0;
      if (!f && Math.abs(c.z - 1) < 0.002 && Math.abs(c.x - h) < 0.5 && Math.abs(c.y - h) < 0.5 && c.dim < 0.01 && !this.camPunch) {
        c.z = 1; c.x = h; c.y = h; c.dim = 0;
        return true;
      }
      return false;
    }
    _drawDecals(ctx) {
      const S = this.sq;
      for (const d of this.decals) {
        const el = this.clock - d.born;
        const al = Math.min(1, el / 160) * (el > d.life - d.fade ? Math.max(0, (d.life - el) / d.fade) : 1);
        if (al <= 0) continue;
        ctx.save();
        ctx.globalAlpha = al;
        ctx.translate(d.x, d.y);
        try { d.draw(ctx, S, LC.Anim.seeded(d.seed), el); } catch (e) { console.error(e); }
        ctx.restore();
      }
    }

    _loop() {
      if (this.running) return;
      this.running = true;
      let last = performance.now();
      const step = now => {
        const dt = Math.max(0, now - last);
        last = now;
        this.clock += Math.min(dt, 50);
        for (const sc of this.scenes) sc.update(dt);
        this.scenes = this.scenes.filter(sc => !sc.finished || sc.busy);
        const rest = this._camStep(Math.min(dt, 50));
        if (this.decals.length) this.decals = this.decals.filter(d => this.clock - d.born < d.life);
        this.render();
        if (this.scenes.length || !rest || this.decals.length) requestAnimationFrame(step);
        else this.running = false;
      };
      requestAnimationFrame(step);
    }

    requestRender() {
      if (this.running || this.pending) return;
      this.pending = true;
      requestAnimationFrame(() => this.render());
    }

    /* --------------------------- Отрисовка --------------------------- */
    render() {
      this.pending = false;
      const ctx = this.ctx, S = this.sq, th = this.theme, size = this.size;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = th.frame;
      ctx.fillRect(0, 0, size, size);

      let sh = null;
      for (const sc of this.scenes) { const o = sc.shakeOffset(); if (o) sh = o; }
      ctx.save();
      if (sh) ctx.translate(sh.x, sh.y);
      // камера: наезд на место боя (края доски не выходят за кадр)
      const cam = this.cam, cz = cam.z * (1 + this.camPunch);
      if (cz > 1.0005) {
        const half = size / (2 * cz);
        const cx = Math.min(size - half, Math.max(half, cam.x)), cy = Math.min(size - half, Math.max(half, cam.y));
        ctx.translate(size / 2, size / 2); ctx.scale(cz, cz); ctx.translate(-cx, -cy);
        this._vt = { z: cz, cx, cy };
      } else this._vt = null;

      // клетки (текстура, свет и тени — один раз в кэш)
      const px = Math.round(size * this.dpr);
      const bgKey = [th.light, th.dark, th.texture, px].join('|');
      if (this._bgKey !== bgKey) { this._bg = boardBackground(th, px); this._bgKey = bgKey; }
      ctx.drawImage(this._bg, 0, 0, size, size);
      if (th.frame !== this._frame && this.canvas.parentElement) {
        this._frame = th.frame;
        this.canvas.parentElement.style.setProperty('--frame', th.frame);
      }

      const fillSq = (sq, color, ring) => {
        const c = this.center(sq);
        ctx.fillStyle = color; ctx.fillRect(c.x - S / 2, c.y - S / 2, S, S);
        if (ring) {
          const w = S * 0.05;
          ctx.strokeStyle = ring; ctx.lineWidth = w;
          ctx.strokeRect(c.x - S / 2 + w / 2, c.y - S / 2 + w / 2, S - w, S - w);
        }
      };
      if (this.lastMove) { fillSq(this.lastMove.from, th.last); fillSq(this.lastMove.to, th.last, 'rgba(255,255,255,0.16)'); }
      this.marks.forEach((color, sq) => fillSq(sq, HL[color] || color, 'rgba(255,255,255,0.14)'));
      if (this.selected >= 0) fillSq(this.selected, th.sel, 'rgba(255,255,255,0.3)');
      if (this.checkSq >= 0) {
        const c = this.center(this.checkSq);
        const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, S * 0.62);
        g.addColorStop(0, th.check); g.addColorStop(0.5, 'rgba(235,30,30,0.45)'); g.addColorStop(1, 'rgba(235,30,30,0)');
        ctx.fillStyle = g; ctx.fillRect(c.x - S / 2, c.y - S / 2, S, S);
      }
      if (this.drag && this.drag.started && this.hover >= 0) {
        const c = this.center(this.hover);
        ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = Math.max(2, S * 0.05);
        ctx.strokeRect(c.x - S / 2 + ctx.lineWidth / 2, c.y - S / 2 + ctx.lineWidth / 2, S - ctx.lineWidth, S - ctx.lineWidth);
      }

      // координаты
      if (this.coords) {
        ctx.font = `600 ${Math.max(9, S * 0.17)}px system-ui, sans-serif`;
        for (let i = 0; i < 8; i++) {
          const fileSq = this.flipped ? 7 - i : i;
          const rankSq = this.flipped ? i : 7 - i;
          const darkBottom = ((this.flipped ? 7 : 0) + fileSq) % 2 === 0;
          ctx.fillStyle = darkBottom ? th.coordDark : th.coordLight;
          ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
          ctx.fillText('abcdefgh'[fileSq], (i + 1) * S - S * 0.05, size - S * 0.03);
          const leftFile = this.flipped ? 7 : 0;
          const darkLeft = (rankSq + leftFile) % 2 === 0;
          ctx.fillStyle = darkLeft ? th.coordDark : th.coordLight;
          ctx.textAlign = 'left'; ctx.textBaseline = 'top';
          ctx.fillText(String(rankSq + 1), S * 0.05, i * S + S * 0.04);
        }
      }

      if (this.decals.length) this._drawDecals(ctx);

      // возможные ходы (на полу, под фигурами)
      if (this.showTargets && this.targets.length) {
        for (const t of this.targets) {
          const c = this.center(t.to);
          ctx.fillStyle = th.dot;
          if (t.capture) {
            ctx.beginPath();
            ctx.arc(c.x, c.y, S * 0.47, 0, Math.PI * 2);
            ctx.arc(c.x, c.y, S * 0.38, 0, Math.PI * 2, true);
            ctx.fill();
          } else {
            ctx.beginPath(); ctx.arc(c.x, c.y, S * 0.15, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = Math.max(1, S * 0.02); ctx.stroke();
          }
        }
      }

      for (const sc of this.scenes) sc.drawEffects(ctx, 'under');

      // фигуры и спрайты анимаций — одним списком сверху вниз,
      // чтобы ближняя к зрителю фигура перекрывала дальнюю
      const hidden = new Set();
      for (const sc of this.scenes) if (!sc.finished) sc.hidden.forEach(x => hidden.add(x));
      const dragFrom = this.drag && this.drag.started ? this.drag.from : -1;
      const items = [];
      for (let sq = 0; sq < 120; sq++) {
        if (sq & 0x88) { sq += 7; continue; }
        const p = this.board[sq];
        if (!p || hidden.has(sq) || sq === dragFrom) continue;
        items.push({ layer: 1, y: this.center(sq).y, sq, p, k: 0 });
      }
      for (const sc of this.scenes) for (const s of sc.sprites) items.push({ layer: s.layer, y: s.y, s, sc, k: 1 });
      items.sort((a, b) => (a.layer - b.layer) || (a.y - b.y) || (a.k - b.k));
      for (const it of items) {
        if (it.s) { it.sc.drawSprite(ctx, it.s); continue; }
        const info = LC.pieceInfo(it.p);
        const img = this.pieceImage(info.type, info.color);
        const c = this.center(it.sq);
        if (it.sq === this.fallen) {
          ctx.save();
          ctx.translate(c.x, c.y + S * 0.4);
          ctx.rotate(info.color === 'w' ? -1.35 : 1.35);
          ctx.drawImage(img, -S / 2, -S * 0.9, S, S);
          ctx.restore();
        } else if (it.sq === this.selected && LC.Gfx) {
          // выбранная фигура чуть приподнята над доской
          LC.Gfx.softShadow(ctx, c.x + S * 0.05, c.y + S * 0.4, S * 0.34, S * 0.085, 0.3);
          ctx.drawImage(img, c.x - S / 2, c.y - S / 2 - S * 0.06, S, S);
        } else {
          ctx.drawImage(img, c.x - S / 2, c.y - S / 2, S, S);
        }
      }
      // затемнение доски вокруг места боя
      if (cam.dim > 0.01) {
        const g = ctx.createRadialGradient(cam.dx, cam.dy, cam.dr, cam.dx, cam.dy, cam.dr + S * 1.7);
        g.addColorStop(0, 'rgba(6,5,10,0)'); g.addColorStop(1, `rgba(6,5,10,${(0.58 * cam.dim).toFixed(3)})`);
        ctx.fillStyle = g; ctx.fillRect(-S, -S, size + 2 * S, size + 2 * S);
      }
      for (const sc of this.scenes) sc.drawFrags(ctx);
      for (const sc of this.scenes) sc.drawEffects(ctx, 'over');
      for (const sc of this.scenes) sc.drawParticles(ctx);

      // стрелки
      for (const a of this.arrows) this._arrow(ctx, a.from, a.to, a.color || th.arrow);

      // перетаскиваемая фигура
      if (this.drag && this.drag.started) {
        const p = this.board[this.drag.from];
        if (p) {
          const info = LC.pieceInfo(p);
          const img = this.pieceImage(info.type, info.color);
          const k = S * 1.15;
          ctx.drawImage(img, this.drag.x - k / 2, this.drag.y - k * 0.62, k, k);
        }
      }
      ctx.restore();
      for (const sc of this.scenes) sc.drawFlashes(ctx, size, size);
    }

    _arrow(ctx, from, to, color) {
      const a = this.center(from), b = this.center(to), S = this.sq;
      const an = Math.atan2(b.y - a.y, b.x - a.x), len = Math.hypot(b.x - a.x, b.y - a.y);
      ctx.save();
      ctx.translate(a.x, a.y); ctx.rotate(an);
      ctx.fillStyle = color;
      const w = S * 0.13, hw = S * 0.32, hl = S * 0.36, start = S * 0.18;
      ctx.beginPath();
      ctx.moveTo(start, -w / 2); ctx.lineTo(len - hl, -w / 2); ctx.lineTo(len - hl, -hw / 2 * 1.1);
      ctx.lineTo(len - S * 0.08, 0); ctx.lineTo(len - hl, hw / 2 * 1.1); ctx.lineTo(len - hl, w / 2); ctx.lineTo(start, w / 2);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    /* ------------------------------ Ввод ------------------------------ */
    _bind() {
      const c = this.canvas;
      c.addEventListener('pointerdown', e => this._down(e));
      root.addEventListener('pointermove', e => this._move(e));
      root.addEventListener('pointerup', e => this._up(e));
      c.addEventListener('contextmenu', e => e.preventDefault());
    }
    _xy(e) {
      const r = this.canvas.getBoundingClientRect();
      const x = (e.clientX - r.left) * (this.size / r.width), y = (e.clientY - r.top) * (this.size / r.height);
      const v = this._vt;
      if (!v) return { x, y };
      return { x: (x - this.size / 2) / v.z + v.cx, y: (y - this.size / 2) / v.z + v.cy };
    }
    _down(e) {
      if (e.button === 2) { this.arrows = []; this.clearSelection(); return; }
      if (this.isAnimating()) { this.fastForward(); return; }
      if (!this.interactive) { if (this.handlers.blocked) this.handlers.blocked(); return; }
      const p = this._xy(e), sq = this.sqAt(p.x, p.y);
      if (sq < 0) return;
      if (this.selected >= 0 && sq !== this.selected && this.targets.some(t => t.to === sq)) {
        const from = this.selected;
        this.clearSelection();
        this.handlers.move && this.handlers.move(from, sq);
        return;
      }
      if (this.handlers.canSelect && this.handlers.canSelect(sq)) {
        const was = this.selected === sq;
        this.selected = sq;
        this.targets = this.handlers.targets ? this.handlers.targets(sq) : [];
        this.drag = { from: sq, x: p.x, y: p.y, started: false, was };
        e.preventDefault();
      } else {
        this.clearSelection();
      }
      this.requestRender();
    }
    _move(e) {
      if (!this.drag) return;
      const p = this._xy(e);
      if (!this.drag.started && Math.hypot(p.x - this.drag.x, p.y - this.drag.y) > 5) this.drag.started = true;
      if (this.drag.started) {
        this.drag.x = p.x; this.drag.y = p.y;
        this.hover = this.sqAt(p.x, p.y);
        this.requestRender();
      }
    }
    _up(e) {
      const d = this.drag;
      if (!d) return;
      this.drag = null; this.hover = -1;
      if (d.started) {
        const p = this._xy(e), sq = this.sqAt(p.x, p.y);
        if (sq >= 0 && sq !== d.from && this.targets.some(t => t.to === sq)) {
          this.clearSelection();
          this.handlers.move && this.handlers.move(d.from, sq);
          return;
        }
        if (sq !== d.from) this.clearSelection();
      } else if (d.was) {
        this.clearSelection();
      }
      this.requestRender();
    }
  }

  LC.BoardView = BoardView;
  LC.THEMES = THEMES;
  LC.BoardTex = { paintSquare, background: boardBackground, kinds: Object.keys(TEX) };
})(typeof window !== 'undefined' ? window : globalThis);
