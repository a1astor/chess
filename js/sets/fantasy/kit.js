/* ==========================================================================
 *  Фэнтези-наборы: общий инструментарий (LC.Fantasy).
 *
 *  Фракция — это 6 юнитов (рисунок + анимация взятия у каждого).
 *  Набор — это две фракции: одна играет белыми, другая чёрными.
 *
 *    LC.Fantasy.faction({
 *      id: 'humans', name: 'Люди', trim: '#2f62c0',
 *      units: { p: { name: 'Пехотинец', scale: 0.88, draw(c, o) {...} }, ... },
 *      captures: { p: async (a, K) => {...}, 'p>q': ..., ... }
 *    });
 *    LC.Fantasy.makeSet({ id: 'humans-orcs', name: 'Люди против орков', white: 'humans', black: 'orcs' });
 *
 *  Рисунок юнита: draw(c, o) рисует в единичных координатах
 *  (квадрат [-0.5..0.5], подставка на y = 0.35). Если o.bare — без оружия
 *  в руках: его рисует анимация (см. K.bare и K.attach).
 *  Юниты нарисованы «лицом влево»: оружие — в руке слева (x < 0).
 *  K.face() зеркалит юнита, чтобы он смотрел на жертву.
 * ========================================================================== */
(function (root) {
  'use strict';
  const LC = root.LC;
  const PI = Math.PI;
  const OUT = '#17110c';
  const LW = 0.022;

  /* ------------------------------ Цвета ------------------------------ */
  function rgbOf(h) {
    h = String(h).replace('#', '');
    if (h.length === 3) h = h.split('').map(x => x + x).join('');
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function toHex(r, g, b) {
    return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  }
  /** k > 0 — светлее, k < 0 — темнее. */
  function tone(h, k) {
    const [r, g, b] = rgbOf(h);
    return k >= 0 ? toHex(r + (255 - r) * k, g + (255 - g) * k, b + (255 - b) * k) : toHex(r * (1 + k), g * (1 + k), b * (1 + k));
  }
  function rgba(h, al) { const [r, g, b] = rgbOf(h); return `rgba(${r},${g},${b},${al})`; }

  /* ----------------------- Контуры (добавляют в путь) ----------------------- */
  const sh = {
    circle(c, x, y, r) { c.moveTo(x + r, y); c.arc(x, y, r, 0, PI * 2); },
    ell(c, x, y, rx, ry, rot) { rot = rot || 0; c.moveTo(x + Math.cos(rot) * rx, y + Math.sin(rot) * rx); c.ellipse(x, y, rx, ry, rot, 0, PI * 2); },
    rect(c, x0, y0, x1, y1) { c.rect(x0, y0, x1 - x0, y1 - y0); },
    rrect(c, x0, y0, x1, y1, r) {
      r = Math.min(r, (x1 - x0) / 2, (y1 - y0) / 2);
      c.moveTo(x0 + r, y0); c.arcTo(x1, y0, x1, y1, r); c.arcTo(x1, y1, x0, y1, r);
      c.arcTo(x0, y1, x0, y0, r); c.arcTo(x0, y0, x1, y0, r); c.closePath();
    },
    poly(c, p) { c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); },
    line(c, p) { c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); },
    /** Торс: плечи ±sw на y0, пояс ±ww на y1. */
    torso(c, sw, ww, y0, y1, cx) {
      cx = cx || 0;
      c.moveTo(cx - sw, y0 + 0.035); c.quadraticCurveTo(cx - sw, y0, cx - sw + 0.045, y0);
      c.lineTo(cx + sw - 0.045, y0); c.quadraticCurveTo(cx + sw, y0, cx + sw, y0 + 0.035);
      c.lineTo(cx + ww, y1); c.lineTo(cx - ww, y1); c.closePath();
    },
    skirt(c, w0, w1, y0, y1) {
      c.moveTo(-w0, y0); c.lineTo(w0, y0); c.lineTo(w1, y1);
      c.quadraticCurveTo(0, y1 + 0.03, -w1, y1); c.closePath();
    },
    /** Мантия до земли. */
    robe(c, sw, bw, y0, y1) {
      c.moveTo(-sw, y0 + 0.035); c.quadraticCurveTo(-sw, y0, -sw + 0.045, y0);
      c.lineTo(sw - 0.045, y0); c.quadraticCurveTo(sw, y0, sw, y0 + 0.035);
      c.bezierCurveTo(sw + 0.01, y0 + 0.18, bw - 0.03, y1 - 0.12, bw, y1 - 0.015);
      c.quadraticCurveTo(0, y1 + 0.03, -bw, y1 - 0.015);
      c.bezierCurveTo(-bw + 0.03, y1 - 0.12, -sw - 0.01, y0 + 0.18, -sw, y0 + 0.035);
      c.closePath();
    },
    kite(c, cx, ty, w, h) {
      c.moveTo(cx - w, ty + 0.01); c.quadraticCurveTo(cx, ty - 0.03, cx + w, ty + 0.01);
      c.lineTo(cx + w, ty + h * 0.35); c.quadraticCurveTo(cx + w * 0.8, ty + h * 0.75, cx, ty + h);
      c.quadraticCurveTo(cx - w * 0.8, ty + h * 0.75, cx - w, ty + h * 0.35); c.closePath();
    }
  };

  /* ------------------------------ Заливка ------------------------------ */
  /*
   *  Каждая деталь освещена сама по себе (свет сверху-слева на экране):
   *  светлая кромка, объёмный перелив, тень и тонкий рефлекс по дальнему краю.
   *  Материал детали задаёт перелив и фактуру. Он берётся из paint(..., { mat })
   *  или по цвету: K.mat('#c3cbd5', 'metal') — все детали этого цвета стальные.
   *    plain   — крашеное (по умолчанию);  metal — блеск, линия горизонта, блик;
   *    cloth   — складки;                  leather — пятна и строчка;
   *    wood    — волокна;                  fur — ворс;   hair — пряди и блик;
   *    skin    — мягкий объём, тёплый рефлекс;           mail — кольчуга;
 *    stone   — крапины и трещины;                      leaves — листва.
   *    snow    — снег: синеватая тень и искорки;          ice — лёд: блик-полоса и трещинки;
   *    icing   — сахарная глазурь;  cookie — печёное тесто (пряник): поры и сахар;  candy — карамель.
   *  Мелкая фактура проявляется, когда фигура крупная (K.vis): на доске она
   *  почти не видна, при наезде камеры и в просмотре фигур — видна.
   */
  const MATS = {};
  /** Назначить материал цвету (или списку цветов). */
  function mat(cols, kind) { [].concat(cols).forEach(h => { MATS[String(h).toLowerCase()] = kind; }); }

  /* ------------------- Карта материалов (для WebGL) ------------------- */
  /*
   *  Видеокарта освещает фигуру по «карте материалов»: юнит рисуется второй раз тем же
   *  draw(), но каждая деталь заливается не цветом, а кодом материала:
   *    R — сила блика, G — гладкость (узкий яркий блик), B — свечение (не темнеет ночью и светит вокруг).
   *  Материал берётся из paint(..., { mat }) и K.mat(), поэтому в наборах ничего менять не нужно.
   *  Полупрозрачные украшения (блики, тени, румянец — K.blush) пропускаются, K.glow светится.
   *  Светится и деталь материала 'glow' (K.mat('#ff3a2a', 'glow')), paint(..., { emit: true }) и маленькая
   *  деталь, нарисованная сразу после K.glow в его центре (лампа в ореоле, глаз, камень на посохе).
   */
  const MATV = {
    plain: [0.22, 0.35], cloth: [0.04, 0.12], leather: [0.25, 0.45], wood: [0.12, 0.3], fur: [0.03, 0.08],
    hair: [0.3, 0.55], skin: [0.14, 0.35], metal: [1, 0.85], mail: [0.7, 0.5], stone: [0.08, 0.15],
    leaves: [0.15, 0.45], tin: [0.95, 0.95], tinworn: [0.6, 0.6], ink: [0.05, 0.2], varnish: [0.35, 0.75], glow: [0, 0, 1],
    snow: [0.3, 0.3], ice: [0.85, 0.9], icing: [0.4, 0.65], cookie: [0.08, 0.2], candy: [0.8, 0.9]
  };
  const mtok = (k, a) => { const v = MATV[k] || MATV.plain; return `rgba(${Math.round(v[0] * 255)},${Math.round(v[1] * 255)},${Math.round((v[2] || 0) * 255)},${a === undefined ? 1 : a})`; };
  const MTOK = {};
  for (const k in MATV) MTOK[k] = mtok(k);
  const TOKS = new Set(Object.values(MTOK));
  let MP = false; // идёт проход материалов
  // последний ореол (K.glow): маленькая деталь сразу после него в его центре — лампа, глаз, камень; она светится
  let LASTGLOW = null;

  /** Прозрачность и материал цвета: '#rgb', '#rrggbb', '#rrggbbaa', 'rgb()', 'rgba()', имя. */
  function colInfo(v, def) {
    v = String(v).trim().toLowerCase();
    if (v[0] === '#') {
      const a = v.length === 9 ? parseInt(v.slice(7), 16) / 255 : v.length === 5 ? parseInt(v[4] + v[4], 16) / 255 : 1;
      return { a, kind: MATS[v.length === 9 ? v.slice(0, 7) : v] || def };
    }
    if (v === 'transparent') return { a: 0, kind: def };
    const m = /^rgba?\(([^)]*)\)/.exec(v);
    if (m) { const p = m[1].split(/[\s,\/]+/).filter(Boolean); return { a: p.length > 3 ? parseFloat(p[3]) : 1, kind: def }; }
    return { a: 1, kind: def };
  }

  /** Контекст «в материалах»: тот же холст, но заливки и обводки заменены кодом материала. */
  function matCtx(g) {
    const st = { fill: null, stroke: null, emit: false, def: 'plain' };
    // стиль: m — для обычной детали (null — пропустить), e — для свечения
    const style = v => {
      if (typeof v === 'string') {
        if (TOKS.has(v)) return { m: v, e: MTOK.glow };
        const ci = colInfo(v, st.def);
        return { m: ci.a >= 0.9 ? MTOK[ci.kind] || MTOK.plain : null, e: ci.a > 0.01 ? mtok('glow', ci.a) : null };
      }
      if (v && v.__mgrad) return { m: v.minA >= 0.9 ? v.mg : null, e: v.eg };
      return { m: MTOK[st.def], e: MTOK.glow };
    };
    const pick = (which) => {
      const sv = st[which];
      if (!sv) return MTOK[st.def];
      return st.emit || g.globalCompositeOperation === 'lighter' ? sv.e : sv.m;
    };
    const grad = name => (...args) => {
      const mg = g[name](...args), eg = g[name](...args);
      const w = {
        __mgrad: true, mg, eg, minA: 1,
        addColorStop(t, col) {
          const ci = colInfo(col, st.def);
          w.minA = Math.min(w.minA, ci.a);
          mg.addColorStop(t, mtok(ci.kind, Math.max(0, Math.min(1, ci.a))));
          eg.addColorStop(t, mtok('glow', Math.max(0, Math.min(1, ci.a))));
        }
      };
      return w;
    };
    const fns = {
      createLinearGradient: grad('createLinearGradient'),
      createRadialGradient: grad('createRadialGradient'),
      createConicGradient: grad('createConicGradient'),
      drawImage() {}, putImageData() {}
    };
    const draw = (k, which) => (...a) => {
      const sty = pick(which);
      if (!sty) return;
      if (which === 'fill') g.fillStyle = sty; else g.strokeStyle = sty;
      g[k](...a);
    };
    for (const k of ['fill', 'fillRect', 'fillText']) fns[k] = draw(k, 'fill');
    for (const k of ['stroke', 'strokeRect', 'strokeText']) fns[k] = draw(k, 'stroke');
    const px = new Proxy(g, {
      get(t, k) {
        if (k in fns) return fns[k];
        if (k === '__mp') return true;
        const v = g[k];
        return typeof v === 'function' ? v.bind(g) : v;
      },
      set(t, k, v) {
        if (k === 'fillStyle') st.fill = style(v);
        else if (k === 'strokeStyle') st.stroke = style(v);
        else if (k === '__emit') st.emit = !!v;
        else if (k === '__def') st.def = v || 'plain';
        else if (k === 'shadowBlur' || k === 'shadowColor' || k === 'filter') { /* без теней и фильтров */ }
        else g[k] = v;
        return true;
      }
    });
    return px;
  }

  // Рамка контура: build() выполняется на «записывающем» объекте (контрольные точки дают запас).
  const BOX = {
    m: null, st: [], x0: 0, y0: 0, x1: 0, y1: 0,
    p(x, y) {
      const m = this.m, X = m[0] * x + m[2] * y + m[4], Y = m[1] * x + m[3] * y + m[5];
      if (X < this.x0) this.x0 = X; if (X > this.x1) this.x1 = X;
      if (Y < this.y0) this.y0 = Y; if (Y > this.y1) this.y1 = Y;
    },
    moveTo(x, y) { this.p(x, y); }, lineTo(x, y) { this.p(x, y); },
    quadraticCurveTo(a, b, x, y) { this.p(a, b); this.p(x, y); },
    bezierCurveTo(a, b, c, d, x, y) { this.p(a, b); this.p(c, d); this.p(x, y); },
    arc(x, y, r) { this.p(x - r, y - r); this.p(x + r, y + r); },
    arcTo(a, b, x, y) { this.p(a, b); this.p(x, y); },
    ellipse(x, y, rx, ry) { const r = Math.max(rx, ry); this.p(x - r, y - r); this.p(x + r, y + r); },
    rect(x, y, w, h) { this.p(x, y); this.p(x + w, y + h); },
    closePath() {}, beginPath() {},
    save() { this.st.push(this.m); }, restore() { if (this.st.length) this.m = this.st.pop(); },
    translate(x, y) { this.m = mul(this.m, [1, 0, 0, 1, x, y]); },
    rotate(a) { const cs = Math.cos(a), sn = Math.sin(a); this.m = mul(this.m, [cs, sn, -sn, cs, 0, 0]); },
    scale(x, y) { this.m = mul(this.m, [x, 0, 0, y, 0, 0]); }
  };
  function bbox(build) {
    BOX.m = [1, 0, 0, 1, 0, 0]; BOX.st.length = 0;
    BOX.x0 = BOX.y0 = Infinity; BOX.x1 = BOX.y1 = -Infinity;
    build(BOX);
    return BOX.x1 >= BOX.x0 ? [BOX.x0, BOX.y0, BOX.x1, BOX.y1] : null;
  }
  /** Пикселей на единицу рисунка (с учётом масштаба холста). Кукла рисуется с запасом
   *  разрешения (RIG_RES), но детали в ней должны быть такими же, как на доске: PPU_K. */
  let PPU_K = 1;
  function ppu(c) { const m = c.getTransform(); return Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) * PPU_K; }
  /** Толщина контура: на крупной фигуре не толще ~2.2 px, но не тоньше 55% от заданной. */
  function olw(c, lw) { return Math.max(lw * 0.55, Math.min(lw, 2.2 / ppu(c))); }
  /** Видимость мелкой детали: 0, пока единица рисунка меньше lo пикселей, 1 — от hi. */
  function vis(c, lo, hi) { return Math.max(0, Math.min(1, (ppu(c) - lo) / ((hi || lo * 1.6) - lo))); }
  /** Направление «от света» (вниз-вправо на экране) в координатах рисунка. */
  function away(c) {
    const h = LC.Gfx.lightShift(c, 1);
    if (!h) return [0.62, 0.78];
    const l = Math.hypot(h[0], h[1]) || 1;
    return [h[0] / l, h[1] / l];
  }
  /** Детерминированный генератор случайных чисел (одна и та же деталь — одна и та же фактура). */
  function rng(seed) {
    let s = (Math.abs(Math.round(seed * 1e5)) % 2147483646) + 1;
    return () => (s = s * 16807 % 2147483647) / 2147483647;
  }
  const seedOf = b => b[0] * 3.1 + b[1] * 7.7 + b[2] * 1.3 + b[3] * 5.9;

  // Перелив материала: [доля, светлее(+)/темнее(−)] вдоль направления света.
  const RAMP = {
    plain: [[0, 0.34], [0.45, 0], [1, -0.42]],
    cloth: [[0, 0.24], [0.5, 0], [1, -0.44]],
    leather: [[0, 0.28], [0.5, 0], [1, -0.45]],
    wood: [[0, 0.26], [0.5, 0], [1, -0.42]],
    fur: [[0, 0.3], [0.55, 0], [1, -0.4]],
    hair: [[0, 0.32], [0.5, 0], [1, -0.42]],
    skin: [[0, 0.26], [0.55, 0.02], [1, -0.3]],
    metal: [[0, 0.62], [0.2, 0.34], [0.43, 0.04], [0.5, -0.34], [0.6, -0.06], [0.84, -0.24], [1, -0.52]],
    mail: [[0, 0.3], [0.5, -0.1], [1, -0.48]],
    stone: [[0, 0.22], [0.5, 0], [1, -0.38]],
    leaves: [[0, 0.3], [0.5, 0], [1, -0.42]],
    tin: [[0, 0.42], [0.3, 0.12], [0.55, -0.04], [1, -0.46]],
    tinworn: [[0, 0.34], [0.3, 0.08], [0.55, -0.05], [1, -0.46]],
    snow: [[0, 0.42], [0.45, 0.06], [1, -0.12]],
    ice: [[0, 0.5], [0.25, 0.22], [0.5, -0.04], [0.62, 0.08], [1, -0.3]],
    icing: [[0, 0.3], [0.5, 0], [1, -0.2]],
    cookie: [[0, 0.24], [0.5, 0], [1, -0.42]],
    candy: [[0, 0.45], [0.3, 0.14], [0.55, -0.04], [1, -0.44]]
  };
  // Кромки: свет со стороны света, тень и рефлекс по дальнему краю.
  const EDGE = {
    plain: { rim: 'rgba(255,244,226,0.2)' },
    cloth: { rim: 'rgba(255,250,240,0.14)', light: 'rgba(255,250,235,0.24)' },
    leather: { rim: 'rgba(255,214,170,0.2)' },
    wood: { rim: 'rgba(255,214,170,0.18)' },
    fur: { rim: 'rgba(255,240,220,0.22)' },
    hair: { rim: 'rgba(255,248,230,0.3)' },
    skin: { rim: 'rgba(255,170,130,0.34)', dark: 'rgba(90,20,10,0.24)' },
    metal: { rim: 'rgba(214,234,255,0.6)', light: 'rgba(255,255,255,0.5)', dark: 'rgba(5,8,16,0.34)' },
    mail: { rim: 'rgba(214,234,255,0.4)' },
    stone: { rim: 'rgba(255,240,220,0.16)' },
    leaves: { rim: 'rgba(230,255,200,0.22)' },
    tin: { rim: 'rgba(255,255,255,0.42)', light: 'rgba(255,255,255,0.34)', dark: 'rgba(8,10,20,0.3)' },
    tinworn: { rim: 'rgba(255,250,235,0.3)', light: 'rgba(255,250,235,0.26)', dark: 'rgba(20,10,4,0.32)' },
    snow: { rim: 'rgba(255,255,255,0.6)', light: 'rgba(255,255,255,0.55)', dark: 'rgba(40,80,150,0.3)' },
    ice: { rim: 'rgba(240,252,255,0.75)', light: 'rgba(255,255,255,0.6)', dark: 'rgba(20,60,110,0.3)' },
    icing: { rim: 'rgba(255,255,255,0.45)', light: 'rgba(255,255,255,0.45)' },
    cookie: { rim: 'rgba(255,214,160,0.28)', dark: 'rgba(60,20,0,0.3)' },
    candy: { rim: 'rgba(255,255,255,0.45)', light: 'rgba(255,255,255,0.4)', dark: 'rgba(40,0,10,0.3)' }
  };
  function ramp(c, col, b, u, kind) {
    const cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
    const e = Math.abs(u[0]) * (b[2] - b[0]) / 2 + Math.abs(u[1]) * (b[3] - b[1]) / 2 || 0.01;
    const g = c.createLinearGradient(cx - u[0] * e, cy - u[1] * e, cx + u[0] * e, cy + u[1] * e);
    for (const [t, k] of RAMP[kind] || RAMP.plain) g.addColorStop(t, k ? tone(col, k) : col);
    return g;
  }
  function shiftedPath(c, build, h, k) {
    c.beginPath();
    c.save(); c.translate(h[0] * k, h[1] * k); build(c); c.restore();
  }
  /** Кромки детали: светлая (d), тень (d) и рефлекс (0.4·d) по дальнему краю. */
  function edges(c, build, fill, rule, d, E) {
    const h = LC.Gfx.lightShift(c, d), r = LC.Gfx.lightShift(c, d * 0.4), h2 = LC.Gfx.lightShift(c, d * 1.4);
    if (!h) return;
    c.save();
    c.beginPath(); build(c); c.clip(rule);
    c.fillStyle = E.light || LC.Gfx.LIGHT; c.beginPath(); build(c); c.fill(rule);
    shiftedPath(c, build, h, 1); c.clip(rule);
    c.fillStyle = fill; c.beginPath(); build(c); c.fill(rule);
    c.fillStyle = E.rim; c.fill(rule);
    shiftedPath(c, build, r, -1); c.clip(rule);
    c.fillStyle = fill; c.beginPath(); build(c); c.fill(rule);
    c.fillStyle = E.dark || LC.Gfx.DARK; c.fill(rule);
    shiftedPath(c, build, h2, -1); c.clip(rule);
    c.fillStyle = fill; c.beginPath(); build(c); c.fill(rule);
    c.restore();
  }
  /** Общий свет фигуры: сверху-слева светлее, у земли — тень от соседей. */
  function ambient(c, rule, build) {
    const g = c.createLinearGradient(-0.3, -0.46, 0.3, 0.42);
    g.addColorStop(0, 'rgba(255,248,230,0.12)'); g.addColorStop(0.5, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(12,6,0,0.26)');
    c.fillStyle = g; c.beginPath(); build(c); c.fill(rule);
    const a = c.createLinearGradient(0, 0.17, 0, 0.35);
    a.addColorStop(0, 'rgba(12,6,0,0)'); a.addColorStop(1, 'rgba(12,6,0,0.3)');
    c.fillStyle = a; c.fill(rule);
  }

  /* Фактуры (рисуются внутри детали, контур уже обрезан). */
  const TEX = {
    metal(c, b, u, col) {
      const w = b[2] - b[0], h = b[3] - b[1], m = Math.min(w, h);
      const x = (b[0] + b[2]) / 2 - u[0] * w * 0.26, y = (b[1] + b[3]) / 2 - u[1] * h * 0.26;
      const g = c.createRadialGradient(x, y, 0, x, y, Math.max(0.006, m * 0.42));
      g.addColorStop(0, 'rgba(255,255,255,0.75)'); g.addColorStop(0.35, 'rgba(255,255,255,0.22)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(b[0], b[1], w, h);
      const k = vis(c, 110, 200);
      if (k && m > 0.07) { // царапины
        const R = rng(seedOf(b));
        c.strokeStyle = `rgba(255,255,255,${0.35 * k})`; c.lineWidth = 0.0035; c.lineCap = 'round';
        c.beginPath();
        for (let i = 0; i < 3; i++) {
          const sx = b[0] + w * (0.15 + R() * 0.7), sy = b[1] + h * (0.2 + R() * 0.6), an = R() * PI, l = m * (0.15 + R() * 0.2);
          c.moveTo(sx, sy); c.lineTo(sx + Math.cos(an) * l, sy + Math.sin(an) * l);
        }
        c.stroke();
      }
    },
    /** Снег: тень уходит в синеву, на крупной фигуре блестят искорки. */
    snow(c, b, u) {
      const w = b[2] - b[0], h = b[3] - b[1], cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
      const e = Math.abs(u[0]) * w / 2 + Math.abs(u[1]) * h / 2 || 0.01;
      const g = c.createLinearGradient(cx - u[0] * e, cy - u[1] * e, cx + u[0] * e, cy + u[1] * e);
      g.addColorStop(0.4, 'rgba(90,140,215,0)'); g.addColorStop(1, 'rgba(90,140,215,0.3)');
      c.fillStyle = g; c.fillRect(b[0], b[1], w, h);
      const k = vis(c, 50, 100);
      if (!k) return;
      const R = rng(seedOf(b)), n = Math.min(40, Math.round(w * h / 0.0005));
      for (let i = 0; i < n; i++) {
        const x = b[0] + R() * w, y = b[1] + R() * h, r = 0.0025 + R() * 0.003;
        c.fillStyle = R() < 0.7 ? `rgba(255,255,255,${0.9 * k})` : `rgba(150,195,255,${0.6 * k})`;
        c.beginPath(); c.arc(x, y, r, 0, PI * 2); c.fill();
      }
    },
    /** Лёд: блик пятном и косая полоса, на крупной фигуре — трещинки. */
    ice(c, b, u, col) {
      TEX.metal(c, b, u, col);
      const w = b[2] - b[0], h = b[3] - b[1], m = Math.min(w, h);
      c.save();
      c.translate((b[0] + b[2]) / 2, (b[1] + b[3]) / 2); c.rotate(-0.7);
      const g = c.createLinearGradient(-m * 0.3, 0, m * 0.3, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.45, 'rgba(255,255,255,0.4)'); g.addColorStop(0.55, 'rgba(255,255,255,0.4)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(-m * 0.3, -w - h, m * 0.6, (w + h) * 2);
      c.restore();
      const k = vis(c, 70, 140);
      if (!k || m < 0.05) return;
      const R = rng(seedOf(b) + 3);
      c.strokeStyle = `rgba(255,255,255,${0.55 * k})`; c.lineWidth = 0.003; c.lineCap = 'round';
      c.beginPath();
      for (let i = 0; i < 2; i++) {
        let x = b[0] + w * (0.25 + R() * 0.5), y = b[1] + h * (0.2 + R() * 0.3);
        c.moveTo(x, y);
        for (let j = 0; j < 4; j++) { x += (R() - 0.5) * m * 0.25; y += m * (0.06 + R() * 0.08); c.lineTo(x, y); }
      }
      c.stroke();
    },
    /** Глазурь: мягкий блик. */
    icing(c, b, u) {
      const w = b[2] - b[0], h = b[3] - b[1], m = Math.min(w, h);
      const x = (b[0] + b[2]) / 2 - u[0] * w * 0.22, y = (b[1] + b[3]) / 2 - u[1] * h * 0.22;
      const g = c.createRadialGradient(x, y, 0, x, y, Math.max(0.005, m * 0.5));
      g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(b[0], b[1], w, h);
    },
    /** Пряник: поры теста и крупинки сахара. */
    cookie(c, b, u, col) {
      const w = b[2] - b[0], h = b[3] - b[1], k = vis(c, 45, 90);
      if (!k) return;
      const R = rng(seedOf(b) + 7), n = Math.min(70, Math.round(w * h / 0.00035));
      for (let i = 0; i < n; i++) {
        const x = b[0] + R() * w, y = b[1] + R() * h, light = R() < 0.35;
        c.fillStyle = light ? `rgba(255,236,200,${0.45 * k})` : rgba(tone(col, -0.55), 0.35 * k);
        c.beginPath(); c.arc(x, y, light ? 0.0022 : 0.0016 + R() * 0.0022, 0, PI * 2); c.fill();
      }
    },
    /** Карамель: яркий блик, как у жести. */
    candy(c, b, u, col) { TEX.metal(c, b, u, col); },
    cloth(c, b, u, col) {
      const w = b[2] - b[0], h = b[3] - b[1];
      const k = vis(c, 45, 90);
      if (!k || h < 0.05 || w < 0.035) return;
      const R = rng(seedOf(b)), n = Math.max(2, Math.round(w / 0.045)), cx = (b[0] + b[2]) / 2;
      const lw = Math.min(0.02, w / n * 0.42), dk = tone(col, -0.7);
      c.lineCap = 'round';
      for (let i = 0; i < n; i++) {
        const x = b[0] + w * (i + 0.5 + (R() - 0.5) * 0.5) / n;
        const top = b[1] + h * (0.08 + R() * 0.32), bot = b[3] + 0.01;
        const sway = (R() - 0.5) * w * 0.1, spread = (x - cx) * 0.22;
        const f = q => { q.moveTo(x, top); q.quadraticCurveTo(x + sway, (top + bot) / 2, x + spread + sway * 0.5, bot); };
        stroke(c, rgba(dk, 0.2 * k), lw, f);
        c.save(); c.translate(-u[0] * lw * 0.9, -u[1] * lw * 0.9);
        stroke(c, `rgba(255,252,240,${0.13 * k})`, lw * 0.45, f);
        c.restore();
      }
    },
    leather(c, b, u, col, build) {
      const w = b[2] - b[0], h = b[3] - b[1], m = Math.min(w, h);
      const k = vis(c, 70, 140);
      if (!k) return;
      const R = rng(seedOf(b)), n = Math.min(8, 2 + Math.round(w * h / 0.002));
      for (let i = 0; i < n; i++) {
        const x = b[0] + R() * w, y = b[1] + R() * h, r = m * (0.25 + R() * 0.4);
        const g = c.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, R() < 0.6 ? `rgba(20,8,0,${0.14 * k})` : `rgba(255,230,200,${0.1 * k})`); g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
      }
      const s = vis(c, 130, 220);
      if (s && m > 0.045) { // строчка
        const ins = 0.011, cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
        c.save(); c.translate(cx, cy); c.scale(1 - 2 * ins / w, 1 - 2 * ins / h); c.translate(-cx, -cy);
        c.beginPath(); build(c); c.restore();
        c.setLineDash([0.01, 0.008]); c.strokeStyle = rgba(tone(col, 0.5), 0.75 * s); c.lineWidth = 0.0045; c.stroke(); c.setLineDash([]);
      }
    },
    wood(c, b, u, col) {
      const w = b[2] - b[0], h = b[3] - b[1], k = vis(c, 70, 140);
      if (!k) return;
      const vert = h >= w, L = vert ? h : w, T = vert ? w : h;
      const R = rng(seedOf(b)), n = Math.max(2, Math.min(10, Math.round(T / 0.012)));
      c.strokeStyle = rgba(tone(col, -0.65), 0.32 * k); c.lineWidth = 0.004; c.lineCap = 'round';
      c.beginPath();
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5 + (R() - 0.5) * 0.6) / n, a = T * 0.06 * (R() + 0.3), ph = R() * 6;
        for (let j = 0; j <= 8; j++) {
          const s = j / 8, off = Math.sin(ph + s * 9) * a;
          const x = vert ? b[0] + T * t + off : b[0] + L * s, y = vert ? b[1] + L * s : b[1] + T * t + off;
          if (j) c.lineTo(x, y); else c.moveTo(x, y);
        }
      }
      c.stroke();
    },
    fur(c, b, u, col) {
      const w = b[2] - b[0], h = b[3] - b[1], k = vis(c, 60, 120);
      if (!k) return;
      const R = rng(seedOf(b)), n = Math.min(120, Math.round(w * h / 0.00018));
      c.lineWidth = 0.0055; c.lineCap = 'round';
      for (const [cl, al] of [[tone(col, -0.55), 0.4], [tone(col, 0.4), 0.38]]) {
        c.strokeStyle = rgba(cl, al * k); c.beginPath();
        for (let i = 0; i < n / 2; i++) {
          const x = b[0] + R() * w, y = b[1] + R() * h, an = PI / 2 + (R() - 0.5) * 0.9, l = 0.014 + R() * 0.016;
          c.moveTo(x, y); c.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l);
        }
        c.stroke();
      }
    },
    hair(c, b, u, col) {
      const w = b[2] - b[0], h = b[3] - b[1], k = vis(c, 55, 110);
      // блик-полоса поперёк прядей
      const g = c.createLinearGradient(0, b[1], 0, b[3]);
      g.addColorStop(0.12, 'rgba(255,255,255,0)'); g.addColorStop(0.27, 'rgba(255,252,240,0.26)'); g.addColorStop(0.42, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(b[0], b[1], w, h);
      if (!k) return;
      const R = rng(seedOf(b)), n = Math.max(3, Math.min(16, Math.round(w / 0.011)));
      c.lineCap = 'round';
      for (const [cl, al, lw] of [[tone(col, -0.6), 0.4, 0.005], [tone(col, 0.5), 0.35, 0.0035]]) {
        c.strokeStyle = rgba(cl, al * k); c.lineWidth = lw; c.beginPath();
        for (let i = 0; i < n; i++) {
          const x = b[0] + w * (i + R()) / n, bend = (x - (b[0] + b[2]) / 2) * 0.35;
          c.moveTo(x - bend * 0.6, b[1]); c.quadraticCurveTo(x + bend * 0.3, b[1] + h * 0.5, x + bend, b[3]);
        }
        c.stroke();
      }
    },
    skin(c, b, u) {
      const w = b[2] - b[0], h = b[3] - b[1], m = Math.min(w, h);
      const x = (b[0] + b[2]) / 2 - u[0] * w * 0.22, y = (b[1] + b[3]) / 2 - u[1] * h * 0.22;
      const g = c.createRadialGradient(x, y, 0, x, y, Math.max(0.006, m * 0.5));
      g.addColorStop(0, 'rgba(255,248,236,0.26)'); g.addColorStop(1, 'rgba(255,248,236,0)');
      c.fillStyle = g; c.fillRect(b[0], b[1], w, h);
    },
    mail(c, b, u, col) {
      const k = vis(c, 70, 130);
      if (!k) return;
      const s = 0.016, dk = rgba(tone(col, -0.72), 0.55 * k), lt = rgba(tone(col, 0.6), 0.5 * k);
      c.lineWidth = 0.0042;
      for (const [cl, a0, a1, dy] of [[dk, 0.1, PI - 0.1, 0], [lt, PI + 0.5, PI * 2 - 0.5, 0.002]]) {
        c.strokeStyle = cl; c.beginPath();
        let row = 0;
        for (let y = b[1]; y < b[3] + s; y += s * 0.72, row++) {
          for (let x = b[0] + (row % 2 ? s / 2 : 0); x < b[2] + s; x += s) {
            c.moveTo(x + Math.cos(a0) * s * 0.5, y + dy + Math.sin(a0) * s * 0.5); c.arc(x, y + dy, s * 0.5, a0, a1);
          }
        }
        c.stroke();
      }
    },
    stone(c, b, u, col) {
      const w = b[2] - b[0], h = b[3] - b[1], k = vis(c, 55, 110);
      if (!k) return;
      const R = rng(seedOf(b)), n = Math.min(110, Math.round(w * h / 0.0004));
      for (const [cl, al] of [[tone(col, -0.6), 0.3], [tone(col, 0.55), 0.38]]) {
        c.fillStyle = rgba(cl, al * k); c.beginPath();
        for (let i = 0; i < n / 2; i++) { const x = b[0] + R() * w, y = b[1] + R() * h, r = 0.002 + R() * 0.0035; c.moveTo(x + r, y); c.arc(x, y, r, 0, PI * 2); }
        c.fill();
      }
      if (w * h > 0.012) { // трещины
        c.strokeStyle = rgba(tone(col, -0.7), 0.45 * k); c.lineWidth = 0.004; c.lineCap = 'round'; c.beginPath();
        for (let i = 0; i < 2; i++) {
          let x = b[0] + w * (0.2 + R() * 0.6), y = b[1] + h * (0.15 + R() * 0.6);
          c.moveTo(x, y);
          for (let j = 0; j < 3; j++) { x += (R() - 0.5) * 0.04; y += 0.012 + R() * 0.018; c.lineTo(x, y); }
        }
        c.stroke();
      }
    },
    /** Крашеная жесть под лаком: вытянутый блик вдоль светлого края и яркая точка. */
    tin(c, b, u, col, build, worn) {
      const w = b[2] - b[0], h = b[3] - b[1], m = Math.min(w, h);
      if (m < 0.012) return;
      const g0 = worn ? 0.6 : 1;
      const cx = (b[0] + b[2]) / 2 - u[0] * w * 0.24, cy = (b[1] + b[3]) / 2 - u[1] * h * 0.24;
      c.save();
      c.translate(cx, cy); c.rotate(w > h ? -0.08 : -0.5);
      const rx = Math.max(w, h) * 0.34, ry = m * 0.13;
      const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
      g.addColorStop(0, `rgba(255,255,255,${0.62 * g0})`); g.addColorStop(0.55, `rgba(255,255,255,${0.2 * g0})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.scale(1, ry / rx); c.fillStyle = g;
      c.beginPath(); c.arc(0, 0, rx, 0, PI * 2); c.fill();
      c.restore();
      const k = vis(c, 45, 90);
      if (k) {
        const px = cx - u[0] * w * 0.08, py = cy - u[1] * h * 0.12;
        c.fillStyle = `rgba(255,255,255,${0.85 * k * g0})`;
        c.beginPath(); c.arc(px, py, m * 0.05, 0, PI * 2); c.fill();
      }
    },
    /** Жесть с облупленной краской: блик слабее, сколы до металла и пятна ржавчины. */
    tinworn(c, b, u, col, build) {
      TEX.tin(c, b, u, col, build, true);
      const w = b[2] - b[0], h = b[3] - b[1], m = Math.min(w, h);
      const k = vis(c, 40, 80);
      if (!k || m < 0.03) return;
      const R = rng(seedOf(b) + 7);
      const n = Math.min(6, Math.max(1, Math.round(w * h / 0.004)));
      const blob = (x, y, r, irr) => {
        const v = 7;
        c.beginPath();
        for (let i = 0; i < v; i++) {
          const an = i / v * PI * 2, rr = r * (1 - irr + R() * irr);
          i ? c.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr * 0.75) : c.moveTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr * 0.75);
        }
        c.closePath();
      };
      for (let i = 0; i < n; i++) {
        const x = b[0] + w * (0.12 + R() * 0.76), y = b[1] + h * (0.15 + R() * 0.75), r = m * (0.05 + R() * 0.07);
        // ржавый ореол, затем скол до светлой жести с тёмной кромкой краски
        c.globalAlpha = 0.45 * k; c.fillStyle = '#8a4a22'; blob(x + r * 0.15, y + r * 0.25, r * 1.35, 0.5); c.fill();
        c.globalAlpha = k; c.fillStyle = '#c9cdd2'; blob(x, y, r, 0.55); c.fill();
        c.strokeStyle = 'rgba(25,12,6,0.55)'; c.lineWidth = Math.max(0.002, r * 0.12); c.stroke();
        c.fillStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.arc(x - r * 0.3, y - r * 0.25, r * 0.22, 0, PI * 2); c.fill();
      }
      // мелкая ржавая сыпь у нижнего края
      c.globalAlpha = 0.5 * k; c.fillStyle = '#7a3c1a';
      for (let i = 0; i < n * 3; i++) { c.beginPath(); c.arc(b[0] + w * R(), b[3] - h * R() * R() * 0.35, m * (0.008 + R() * 0.012), 0, PI * 2); c.fill(); }
      c.globalAlpha = 1;
    },
    leaves(c, b, u, col) {
      const w = b[2] - b[0], h = b[3] - b[1], k = vis(c, 40, 80);
      if (!k) return;
      const R = rng(seedOf(b)), n = Math.min(90, Math.round(w * h / 0.0009));
      for (const [cl, al] of [[tone(col, -0.5), 0.42], [tone(col, 0.5), 0.38]]) {
        c.fillStyle = rgba(cl, al * k); c.beginPath();
        for (let i = 0; i < n / 2; i++) {
          const x = b[0] + R() * w, y = b[1] + R() * h, an = R() * PI * 2, l = 0.018 + R() * 0.014, wd = l * 0.34;
          const cx = Math.cos(an), cy = Math.sin(an);
          c.moveTo(x, y);
          c.quadraticCurveTo(x + cx * l / 2 - cy * wd, y + cy * l / 2 + cx * wd, x + cx * l, y + cy * l);
          c.quadraticCurveTo(x + cx * l / 2 + cy * wd, y + cy * l / 2 - cx * wd, x, y);
        }
        c.fill();
      }
    }
  };

  /** Залить контур с объёмной заливкой и обвести.
   *  o: mat (материал), flat, line (цвет или false), lw, evenodd,
   *     bevel (false — без кромок света/тени, число — ширина), tex (false — без фактуры). */
  function paint(c, col, build, o) {
    o = o || {};
    const rule = o.evenodd ? 'evenodd' : 'nonzero';
    const flat = o.flat || col[0] !== '#';
    if (MP) {
      let kind = o.emit ? 'glow' : o.mat || MATS[col.toLowerCase()] || 'plain';
      if (LASTGLOW && !flat) {
        const b = bbox(build), [gx, gy, gr] = LASTGLOW;
        if (b && gx >= b[0] && gx <= b[2] && gy >= b[1] && gy <= b[3] && Math.max(b[2] - b[0], b[3] - b[1]) <= gr * 1.25) kind = 'glow';
      }
      LASTGLOW = null;
      c.beginPath(); build(c);
      c.fillStyle = flat ? col : MTOK[kind] || MTOK.plain;
      c.fill(rule);
      if (o.line !== false) { c.strokeStyle = MTOK.ink; c.lineWidth = olw(c, o.lw || LW); c.stroke(); }
      return;
    }
    if (flat) {
      c.beginPath(); build(c);
      c.fillStyle = col; c.fill(rule);
    } else {
      const kind = o.mat || MATS[col.toLowerCase()] || 'plain';
      const b = bbox(build) || [-0.5, -0.5, 0.5, 0.5], u = away(c);
      const fill = ramp(c, col, b, u, kind);
      c.beginPath(); build(c);
      c.fillStyle = fill; c.fill(rule);
      if (o.bevel !== false && K.bevel) {
        edges(c, build, fill, rule, typeof o.bevel === 'number' ? o.bevel : 0.02, EDGE[kind] || EDGE.plain);
        c.save();
        c.beginPath(); build(c); c.clip(rule);
        if (o.tex !== false && TEX[kind]) TEX[kind](c, b, u, col, build);
        ambient(c, rule, build);
        c.restore();
      }
      c.beginPath(); build(c);
    }
    if (o.line !== false) { c.strokeStyle = o.line || OUT; c.lineWidth = olw(c, o.lw || LW); c.stroke(); }
  }
  /** Заклёпка (полусфера с бликом). */
  function rivet(c, x, y, r, col) {
    paint(c, col || '#c9d0d8', q => sh.circle(q, x, y, r), { lw: Math.min(0.008, r * 0.7), mat: 'metal', tex: false, bevel: r * 0.4 });
  }
  /** Кайма по краю детали: полоса ширины w внутри контура (золотой кант, мех по краю).
   *  o.clip(q) — где кайма есть (например, только снизу), o.mat — материал каймы. */
  function hem(c, build, col, w, o) {
    o = o || {};
    const rule = o.evenodd ? 'evenodd' : 'nonzero';
    c.save();
    c.beginPath(); build(c); c.clip(rule);
    if (o.clip) { c.beginPath(); o.clip(c); c.clip(); }
    const kind = o.mat || MATS[col.toLowerCase()] || 'plain', b = bbox(build) || [-0.5, -0.5, 0.5, 0.5];
    stroke(c, OUT, w * 2 + olw(c, LW) * 0.9, build);
    stroke(c, MP ? MTOK[kind] || MTOK.plain : ramp(c, col, b, away(c), kind), w * 2, build);
    if (!MP) stroke(c, rgba(tone(col, 0.6), 0.5), w * 0.5, build);
    c.restore();
    c.beginPath(); build(c); c.strokeStyle = OUT; c.lineWidth = olw(c, o.lw || LW); c.stroke();
  }
  /** Кладка внутри контура: rows — y рядов (сверху вниз), bw — длина камня.
   *  Камни чуть разного тона, швы утоплены (тёмная линия и светлая нижняя кромка). */
  function masonry(c, build, rows, bw, col, o) {
    o = o || {};
    const b = bbox(build);
    if (!b) return;
    const R = rng(seedOf(b) + 1), k = vis(c, 40, 80);
    c.save(); c.beginPath(); build(c); c.clip();
    for (let i = 0; i < rows.length - 1; i++) {
      for (let x = b[0] - bw + (i % 2) * bw / 2; x < b[2]; x += bw) {
        const t = (R() - 0.5) * (o.vary || 0.5);
        c.fillStyle = t > 0 ? `rgba(255,248,230,${t * 0.6})` : `rgba(40,25,10,${-t * 0.6})`;
        c.fillRect(x, rows[i], bw, rows[i + 1] - rows[i]);
      }
    }
    const seams = q => {
      for (let i = 0; i < rows.length - 1; i++) {
        q.moveTo(b[0] - 0.1, rows[i]); q.lineTo(b[2] + 0.1, rows[i]);
        for (let x = b[0] - bw + (i % 2) * bw / 2; x < b[2]; x += bw) { q.moveTo(x, rows[i]); q.lineTo(x, rows[i + 1]); }
      }
    };
    stroke(c, rgba(tone(col, -0.72), 0.6), o.w || 0.008, seams);
    if (k) { c.save(); c.translate(0.003, 0.005); stroke(c, `rgba(255,250,235,${0.4 * k})`, 0.0035, seams); c.restore(); }
    c.restore();
  }
  function stroke(c, col, w, build) {
    if (MP) LASTGLOW = null;
    c.beginPath(); build(c);
    c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round';
    c.stroke();
  }
  /** Толстая линия с контуром (руки, ноги, древки). */
  function limb(c, col, w, pts) {
    const b = x => sh.line(x, pts);
    stroke(c, OUT, w + olw(c, LW) * 1.6, b);
    stroke(c, col, w, b);
    if (K.bevel && col[0] === '#' && !MP) {
      const h = LC.Gfx.lightShift(c, w * 0.27);
      if (h) {
        const kind = MATS[col.toLowerCase()], a0 = c.globalAlpha;
        c.save(); c.translate(h[0], h[1]); c.globalAlpha = a0 * 0.5; stroke(c, tone(col, -0.5), w * 0.32, b); c.restore();
        c.save(); c.translate(-h[0], -h[1]); c.globalAlpha = a0 * 0.6; stroke(c, tone(col, 0.5), w * 0.28, b); c.restore();
        // рефлекс по дальнему краю
        c.save(); c.translate(h[0] * 1.55, h[1] * 1.55); c.globalAlpha = a0 * 0.5;
        stroke(c, kind === 'skin' ? '#ffb08a' : tone(col, 0.3), w * 0.09, b); c.restore();
        if (kind === 'metal') { // блик вдоль металла
          c.save(); c.translate(-h[0] * 1.1, -h[1] * 1.1); c.globalAlpha = a0 * 0.85; stroke(c, '#ffffff', w * 0.1, b); c.restore();
        }
      }
    }
  }
  /** Мягкое свечение (цвет — #rrggbb). */
  function glow(c, x, y, r, col, al) {
    if (r <= 0) return;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(col, 1)); g.addColorStop(0.35, rgba(col, 0.55)); g.addColorStop(1, rgba(col, 0));
    const prev = c.globalAlpha;
    c.globalAlpha = prev * (al === undefined ? 1 : al);
    if (c.__mp) c.__emit = true;
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, PI * 2); c.fill();
    if (c.__mp) { c.__emit = false; LASTGLOW = [x, y, r]; }
    c.globalAlpha = prev;
  }
  /** Румянец и прочие мягкие пятна цвета: как glow, но не светится (на карте материалов их нет). */
  function blush(c, x, y, r, col, al) { if (!c.__mp) glow(c, x, y, r, col, al); }

  /* --------------------------- Части тела --------------------------- */
  const part = {
    /** Ноги с сапогами; каждая — своя кость (legF — левая, ближняя к врагу, legB — правая).
     *  После вызова нужна метка следующей кости (обычно K.at('body')). */
    legs(c, col, boot, o) {
      o = o || {};
      const y0 = o.y0 || 0.17, g = o.gap || 0.022, w = o.w || 0.06;
      // o.extra(c, x0, x1, side) дорисовывает ногу (наколенник, обмотки, шнуровку); side −1 — ближняя
      const leg = (x0, x1, side) => {
        paint(c, col, q => sh.rrect(q, x0, y0, x1, 0.31, 0.02));
        if (boot) {
          paint(c, boot, q => sh.rrect(q, x0 - 0.012 * (side < 0 ? 1 : 0.5), 0.27, x1 + 0.012 * (side < 0 ? 0.5 : 1), 0.345, 0.02));
          stroke(c, rgba(tone(boot, -0.7), 0.6), 0.005, q => sh.line(q, [x0 - 0.006, 0.333, x1 + 0.006, 0.333]));
        }
        if (o.extra) o.extra(c, x0, x1, side);
      };
      at('legF');
      leg(-g - w, -g, -1);
      at('legB');
      leg(g, g + w, 1);
    },
    head(c, skin, x, y, r) { paint(c, skin, q => sh.circle(q, x, y, r)); },
    eyes(c, x, y, gap, r, col) { c.fillStyle = col || OUT; c.beginPath(); sh.circle(c, x - gap, y, r); sh.circle(c, x + gap, y, r); c.fill(); },
    glowEyes(c, x, y, gap, r, col) {
      glow(c, x - gap, y, r * 3.4, col, 0.9); glow(c, x + gap, y, r * 3.4, col, 0.9);
      c.fillStyle = tone(col, 0.6); c.beginPath(); sh.circle(c, x - gap, y, r); sh.circle(c, x + gap, y, r); c.fill();
    },
    hand(c, skin, x, y, r) { paint(c, skin, q => sh.circle(q, x, y, r || 0.03), { lw: 0.016 }); },
    arm(c, col, x0, y0, x1, y1, w) { limb(c, col, w || 0.05, [x0, y0, x1, y1]); },
    /** Наплечник; spikes — число шипов. */
    pauldron(c, col, x, y, r, spikes, spikeCol) {
      if (spikes) {
        paint(c, spikeCol || '#e9dfc6', q => {
          for (let i = 0; i < spikes; i++) {
            const an = -PI * (spikes === 1 ? 0.5 : 0.8 - 0.6 * i / (spikes - 1)) + (x < 0 ? -0.15 : 0.15);
            const bx = x + Math.cos(an) * r * 0.7, by = y + r * 0.3 + Math.sin(an) * r * 0.7;
            const nx = -Math.sin(an), ny = Math.cos(an);
            q.moveTo(bx + nx * r * 0.28, by + ny * r * 0.28);
            q.lineTo(x + Math.cos(an) * r * 1.75, y + r * 0.3 + Math.sin(an) * r * 1.75);
            q.lineTo(bx - nx * r * 0.28, by - ny * r * 0.28);
            q.closePath();
          }
        }, { lw: 0.014 });
      }
      paint(c, col, q => {
        q.moveTo(x - r, y + r * 0.35); q.arc(x, y + r * 0.35, r, PI, 0);
        q.quadraticCurveTo(x, y + r * 0.8, x - r, y + r * 0.35); q.closePath();
      });
      // нижняя пластина (лама) и заклёпки
      const lame = q => { q.moveTo(x - r * 0.97, y + r * 0.12); q.quadraticCurveTo(x, y + r * 0.42, x + r * 0.97, y + r * 0.12); };
      stroke(c, rgba(tone(col, -0.75), 0.75), r * 0.1, lame);
      c.save(); c.translate(0, r * 0.1); stroke(c, rgba(tone(col, 0.6), 0.55), r * 0.06, lame); c.restore();
      rivet(c, x - r * 0.58, y + r * 0.36, r * 0.09, tone(col, 0.1));
      rivet(c, x + r * 0.58, y + r * 0.36, r * 0.09, tone(col, 0.1));
    },
    /** Рукав-раструб от (x0,y0) к кисти (x1,y1): ширина w0 → w1, у края — кант trim. */
    cuff(c, col, x0, y0, x1, y1, w0, w1, trim) {
      const L = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / L, ny = (x1 - x0) / L;
      const quad = (a, b, wa, wb) => q => {
        q.moveTo(a[0] + nx * wa, a[1] + ny * wa); q.lineTo(b[0] + nx * wb, b[1] + ny * wb);
        q.quadraticCurveTo(b[0] + (x1 - x0) / L * wb * 0.35, b[1] + (y1 - y0) / L * wb * 0.35, b[0] - nx * wb, b[1] - ny * wb);
        q.lineTo(a[0] - nx * wa, a[1] - ny * wa); q.closePath();
      };
      paint(c, col, quad([x0, y0], [x1, y1], w0 / 2, w1 / 2), { lw: 0.012 });
      if (trim) {
        const t = 0.74, m = [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t], wm = (w0 + (w1 - w0) * t) / 2;
        paint(c, trim, quad(m, [x1, y1], wm, w1 / 2), { lw: 0.01 });
      }
    },
    belt(c, col, y, w, buckle) {
      paint(c, col, q => sh.rect(q, -w, y - 0.018, w, y + 0.018), { lw: 0.016 });
      if (buckle) paint(c, buckle, q => sh.rrect(q, -0.026, y - 0.026, 0.026, y + 0.026, 0.008), { lw: 0.014 });
    },
    crown(c, col, y, w, h, n, gem) {
      paint(c, col, q => {
        q.moveTo(-w, y + 0.035);
        for (let i = 0; i < n; i++) {
          const x = -w + 2 * w * i / (n - 1);
          const th = (n % 2 && i === (n - 1) / 2) ? h : h * 0.8;
          if (i > 0) q.lineTo(x - w / (n - 1), y - h * 0.22);
          q.lineTo(x, y - th);
        }
        q.lineTo(w, y + 0.035); q.closePath();
      }, { lw: 0.016 });
      c.fillStyle = tone(col, 0.3);
      for (let i = 0; i < n; i++) {
        const x = -w + 2 * w * i / (n - 1);
        const th = (n % 2 && i === (n - 1) / 2) ? h : h * 0.8;
        paint(c, col, q => sh.circle(q, x, y - th, 0.014), { lw: 0.01 });
      }
      if (gem) paint(c, gem, q => sh.circle(q, 0, y + 0.012, 0.017), { lw: 0.01 });
    },

    /* Шахматные приметы: по ним фигуру узнают, как в обычных шахматах. Корона с шариками
     * на зубцах (crown выше) — только у ферзя, корона с крестом — только у короля,
     * митра с косой прорезью — у слона, зубцы крепостной стены — у ладьи. */

    /** Крест: низ стойки в (x, yb), высота s; gem — камень на перекрестье. */
    cross(c, col, x, yb, s, gem) {
      const t = s * 0.15, a = s * 0.38, yt = yb - s, ym = yb - s * 0.64;
      paint(c, col, q => sh.poly(q, [x - t, yb, x - t, ym + t, x - a, ym + t, x - a, ym - t, x - t, ym - t, x - t, yt,
        x + t, yt, x + t, ym - t, x + a, ym - t, x + a, ym + t, x + t, ym + t, x + t, yb]), { lw: 0.012 });
      if (gem) paint(c, gem, q => sh.circle(q, x, ym, t * 0.75), { lw: 0.005, mat: 'metal', tex: false, bevel: 0.004 });
    },
    /** Корона короля: обруч (низ на y, полуширина w), дуги высотой h, держава и крест над ними.
     *  o.cap — бархат под дугами, o.gem — камни, o.cross — высота креста (не выше y − h − 0.49). */
    kingCrown(c, col, x, y, w, h, o) {
      o = o || {};
      const top = y - h;
      if (o.cap) paint(c, o.cap, q => { q.moveTo(x - w * 0.9, y - 0.02); q.quadraticCurveTo(x - w * 0.95, top + 0.01, x, top + 0.005); q.quadraticCurveTo(x + w * 0.95, top + 0.01, x + w * 0.9, y - 0.02); q.closePath(); }, { lw: 0.012, mat: o.capMat || 'cloth' });
      const arches = q => {
        q.moveTo(x - w * 0.92, y - 0.025); q.quadraticCurveTo(x - w * 0.98, top, x, top);
        q.quadraticCurveTo(x + w * 0.98, top, x + w * 0.92, y - 0.025);
        q.moveTo(x, y - 0.03); q.lineTo(x, top);
      };
      stroke(c, OUT, 0.034, arches);
      stroke(c, col, 0.018, arches);
      stroke(c, rgba(tone(col, 0.7), 0.6), 0.006, q => { q.moveTo(x - w * 0.86, y - 0.04); q.quadraticCurveTo(x - w * 0.9, top + 0.008, x - 0.01, top + 0.006); });
      paint(c, col, q => sh.rrect(q, x - w, y - 0.042, x + w, y, 0.01), { lw: 0.014 });
      if (o.gem) for (const dx of [-w * 0.55, 0, w * 0.55]) paint(c, dx ? o.gem2 || o.gem : o.gem, q => sh.circle(q, x + dx, y - 0.021, 0.011), { lw: 0.006, mat: 'metal', tex: false, bevel: 0.005 });
      paint(c, col, q => sh.circle(q, x, top - 0.012, 0.022), { lw: 0.011 });
      part.cross(c, col, x, top - 0.028, o.cross || 0.12, o.crossGem);
    },
    /** Митра слона: колпак-капля над (x, y) (y — низ), полуширина w, высота h, косая прорезь
     *  и шарик наверху. o.band — обод внизу, o.trim — кант, o.ball — цвет шарика, o.mat — материал. */
    mitre(c, col, x, y, w, h, o) {
      o = o || {};
      const cap = q => {
        q.moveTo(x - w, y); q.bezierCurveTo(x - w * 1.3, y - h * 0.5, x - w * 0.42, y - h * 0.9, x, y - h);
        q.bezierCurveTo(x + w * 0.42, y - h * 0.9, x + w * 1.3, y - h * 0.5, x + w, y); q.closePath();
      };
      paint(c, col, cap, { lw: 0.014, mat: o.mat });
      if (o.trim) hem(c, cap, o.trim, 0.009);
      // косая прорезь, как у шахматного слона
      c.save(); c.beginPath(); cap(c); c.clip();
      const slit = q => { q.moveTo(x + w * 1.1, y - h * 0.78); q.lineTo(x - w * 0.15, y - h * 0.4); };
      stroke(c, o.slit || OUT, Math.max(0.016, w * 0.2), slit);
      c.restore();
      stroke(c, rgba(tone(col, 0.75), 0.6), 0.006, q => { q.moveTo(x + w * 1.0, y - h * 0.84); q.lineTo(x - w * 0.12, y - h * 0.48); });
      if (o.band) paint(c, o.band, q => sh.rrect(q, x - w * 1.02, y - 0.028, x + w * 1.02, y + 0.004, 0.008), { lw: 0.012 });
      paint(c, o.ball || o.trim || col, q => sh.circle(q, x, y - h - 0.016, 0.02), { lw: 0.01 });
    },
    /** Зубцы крепостной стены ладьи: n зубцов высотой h на верхнем крае стены y, от x0 до x1.
     *  o.stone — дорисовать кладку, o.mat — материал. */
    merlons(c, col, x0, x1, y, h, n, o) {
      o = o || {};
      const mw = (x1 - x0) / (2 * n - 1);
      const build = q => { for (let i = 0; i < n; i++) sh.rect(q, x0 + 2 * i * mw, y - h, x0 + (2 * i + 1) * mw, y + 0.004); };
      paint(c, col, build, { lw: o.lw || 0.014, mat: o.mat });
      if (o.stone) {
        c.save(); c.beginPath(); build(c); c.clip();
        stroke(c, rgba(tone(col, -0.6), 0.5), 0.005, q => { for (let i = 0; i < n; i++) { const xm = x0 + (2 * i + 0.5) * mw; sh.line(q, [x0 + 2 * i * mw, y - h * 0.48, x0 + (2 * i + 1) * mw, y - h * 0.48]); sh.line(q, [xm, y - h * 0.48, xm, y]); } });
        c.restore();
      }
    }
  };

  /* ---------------- Оружие: рукоять в (0,0), направлено вверх ---------------- */
  const W = {
    sword(c, len, o) {
      o = o || {};
      const bw = o.width || 0.024;
      const bl = q => sh.poly(q, [-bw, -0.05, -bw, -len + bw * 2.2, 0, -len, bw, -len + bw * 2.2, bw, -0.05]);
      paint(c, o.blade || '#dde3ea', bl, { lw: 0.015 });
      if (o.rust) { // пятна ржавчины на старом клинке
        const R = rng(len * 13.7 + bw * 91);
        c.save(); c.beginPath(); bl(c); c.clip();
        c.fillStyle = rgba(o.rust, 0.6); c.beginPath();
        for (let i = 0; i < 6; i++) sh.ell(c, (R() - 0.5) * bw * 1.6, -0.08 - R() * (len - 0.15), bw * (0.3 + R() * 0.5), 0.01 + R() * 0.02);
        c.fill(); c.restore();
        c.beginPath(); bl(c); c.strokeStyle = OUT; c.lineWidth = olw(c, 0.015); c.stroke();
      }
      if (o.runes) {
        for (let i = 0; i < 4; i++) glow(c, 0, -0.1 - i * (len - 0.15) / 4, 0.03, o.runes, 0.9);
        stroke(c, tone(o.runes, 0.5), 0.008, q => sh.line(q, [0, -0.08, 0, -len + 0.06]));
      } else {
        // дол (желобок) и заточенная кромка
        const bl = o.blade || '#dde3ea';
        stroke(c, rgba(tone(bl, -0.55), 0.7), bw * 0.32, q => sh.line(q, [0, -0.075, 0, -len * 0.72]));
        stroke(c, 'rgba(255,255,255,0.7)', bw * 0.16, q => sh.line(q, [-bw * 0.3, -0.075, -bw * 0.3, -len * 0.72]));
        stroke(c, 'rgba(255,255,255,0.55)', 0.005, q => sh.line(q, [-bw * 0.82, -0.07, -bw * 0.82, -len + bw * 2.4, 0, -len + 0.004]));
      }
      paint(c, o.guard || '#d4a63a', q => sh.rrect(q, -0.072, -0.062, 0.072, -0.036, 0.012), { lw: 0.014 });
      paint(c, o.grip || '#5a391d', q => sh.rect(q, -0.015, -0.036, 0.015, 0.045), { lw: 0.013 });
      stroke(c, rgba(tone(o.grip || '#5a391d', -0.6), 0.8), 0.005, q => { for (let y = -0.03; y < 0.04; y += 0.014) sh.line(q, [-0.015, y + 0.009, 0.015, y]); });
      paint(c, o.guard || '#d4a63a', q => sh.circle(q, 0, 0.056, 0.021), { lw: 0.013 });
      if (o.gem !== false) paint(c, o.gem || '#c0303a', q => sh.circle(q, 0, 0.056, 0.008), { lw: 0.005, mat: 'metal', tex: false, bevel: 0.004 });
    },
    axe(c, len, o) {
      o = o || {};
      const B = o.size || 1, t = -len + 0.03;
      paint(c, o.haft || '#6a4424', q => sh.rrect(q, -0.019, -len + 0.01, 0.019, 0.075, 0.015), { lw: 0.015 });
      const blade = sg => q => {
        q.moveTo(0, t - 0.005);
        q.lineTo(-sg * 0.05 * B, t);
        q.quadraticCurveTo(-sg * 0.1 * B, t - 0.005, -sg * 0.15 * B, t - 0.055 * B);
        q.quadraticCurveTo(-sg * 0.22 * B, t + 0.075 * B, -sg * 0.15 * B, t + 0.2 * B);
        q.quadraticCurveTo(-sg * 0.1 * B, t + 0.145 * B, -sg * 0.05 * B, t + 0.14 * B);
        q.lineTo(0, t + 0.14 * B);
        q.closePath();
      };
      const edge = sg => q => { q.moveTo(-sg * 0.148 * B, t - 0.035 * B); q.quadraticCurveTo(-sg * 0.205 * B, t + 0.075 * B, -sg * 0.148 * B, t + 0.18 * B); };
      paint(c, o.blade || '#b8bec6', blade(1), { lw: 0.015 });
      stroke(c, 'rgba(255,255,255,0.65)', 0.01, edge(1));
      if (o.double) { paint(c, o.blade || '#b8bec6', blade(-1), { lw: 0.015 }); stroke(c, 'rgba(255,255,255,0.65)', 0.01, edge(-1)); }
      if (o.spike) paint(c, o.blade || '#b8bec6', q => sh.poly(q, [-0.018, -len + 0.012, 0, -len - 0.06, 0.018, -len + 0.012]), { lw: 0.012 });
      // крепление лезвия к древку
      paint(c, tone(o.blade || '#b8bec6', -0.25), q => sh.rect(q, -0.024, t - 0.008, 0.024, t + 0.148 * B), { lw: 0.012 });
      rivet(c, 0, t + 0.025 * B, 0.008); rivet(c, 0, t + 0.11 * B, 0.008);
      if (o.wrap) {
        paint(c, o.wrap, q => sh.rect(q, -0.022, -0.04, 0.022, 0.03), { lw: 0.012 });
        stroke(c, rgba(tone(o.wrap, -0.65), 0.8), 0.005, q => { for (let y = -0.035; y < 0.03; y += 0.014) sh.line(q, [-0.022, y + 0.01, 0.022, y]); });
      }
    },
    hammer(c, len, o) {
      o = o || {};
      paint(c, o.haft || '#6a4424', q => sh.rrect(q, -0.018, -len + 0.04, 0.018, 0.08, 0.015), { lw: 0.015 });
      // обмотка рукояти и стальные лангеты
      stroke(c, rgba(tone(o.haft || '#6a4424', -0.6), 0.8), 0.006, q => { for (let y = 0.0; y < 0.07; y += 0.014) sh.line(q, [-0.018, y + 0.009, 0.018, y]); });
      const hy = -len, hd = o.head || '#c9d0d8', tr = o.trim || '#e0b040';
      paint(c, hd, q => sh.rect(q, -0.024, hy + 0.06, 0.024, hy + 0.15), { lw: 0.012 });
      rivet(c, 0, hy + 0.12, 0.008);
      paint(c, hd, q => sh.rrect(q, -0.11, hy - 0.065, 0.11, hy + 0.07, 0.025), { lw: 0.017 });
      paint(c, tr, q => { sh.rect(q, -0.08, hy - 0.065, -0.05, hy + 0.07); sh.rect(q, 0.05, hy - 0.065, 0.08, hy + 0.07); }, { lw: 0.012 });
      // ударные грани и гравировка
      paint(c, hd, q => { sh.rrect(q, -0.132, hy - 0.075, -0.1, hy + 0.08, 0.012); sh.rrect(q, 0.1, hy - 0.075, 0.132, hy + 0.08, 0.012); }, { lw: 0.013 });
      paint(c, tr, q => sh.poly(q, [-0.028, hy + 0.0025, 0, hy - 0.03, 0.028, hy + 0.0025, 0, hy + 0.035]), { lw: 0.008, tex: false });
      paint(c, o.gem || '#2f8ad8', q => sh.circle(q, 0, hy + 0.0025, 0.009), { lw: 0.005, mat: 'metal', tex: false, bevel: 0.004 });
      for (const x of [-0.065, 0.065]) { rivet(c, x, hy - 0.035, 0.008, tr); rivet(c, x, hy + 0.04, 0.008, tr); }
    },
    lance(c, len, o) {
      o = o || {};
      paint(c, o.col || '#efe8d6', q => sh.poly(q, [-0.03, 0.03, -0.009, -len, 0.009, -len, 0.03, 0.03]), { lw: 0.014 });
      if (o.stripe) {
        c.save(); c.beginPath(); sh.poly(c, [-0.03, 0.03, -0.009, -len, 0.009, -len, 0.03, 0.03]); c.clip();
        c.fillStyle = o.stripe;
        for (let y = -0.04; y > -len; y -= 0.1) { c.beginPath(); sh.poly(c, [-0.05, y, 0.05, y - 0.05, 0.05, y - 0.09, -0.05, y - 0.04]); c.fill(); }
        c.restore();
      }
      paint(c, o.guard || '#c9d0d8', q => sh.poly(q, [-0.058, 0.0, 0.058, 0.0, 0.026, -0.075, -0.026, -0.075]), { lw: 0.014 });
      if (o.pennant) paint(c, o.pennant, q => sh.poly(q, [0.008, -len + 0.06, 0.13, -len + 0.08, 0.075, -len + 0.105, 0.13, -len + 0.13, 0.008, -len + 0.15]), { lw: 0.012 });
    },
    spear(c, len, o) {
      o = o || {};
      limb(c, o.wood || '#7a5532', 0.02, [0, 0.07, 0, -len + 0.08]);
      paint(c, o.blade || '#d5dbe2', q => { q.moveTo(0, -len); q.quadraticCurveTo(0.05, -len + 0.06, 0, -len + 0.11); q.quadraticCurveTo(-0.05, -len + 0.06, 0, -len); }, { lw: 0.013 });
    },
    staff(c, len, o) {
      o = o || {};
      limb(c, o.wood || '#7a5532', o.w || 0.026, [0, 0.07, o.bend || 0.008, -len * 0.5, 0, -len]);
    },
    /** Лук: дуга выгнута к −x, тетива справа; pull — насколько натянута тетива. */
    bow(c, h, pull, o) {
      o = o || {};
      const t = h / 2;
      const b = q => { q.moveTo(0.03, -t); q.quadraticCurveTo(-0.11, -t * 0.45, -0.05, 0); q.quadraticCurveTo(-0.11, t * 0.45, 0.03, t); };
      stroke(c, OUT, 0.026 + olw(c, LW) * 1.4, b);
      stroke(c, o.wood || '#8a6236', 0.026, b);
      stroke(c, o.trim || '#d8b24a', 0.008, q => { q.moveTo(0.02, -t + 0.02); q.quadraticCurveTo(-0.08, -t * 0.45, -0.045, -0.04); });
      stroke(c, rgba(tone(o.wood || '#8a6236', 0.5), 0.6), 0.006, q => { q.moveTo(0.016, -t + 0.03); q.quadraticCurveTo(-0.085, -t * 0.45, -0.052, -0.035); });
      stroke(c, '#f4ecd8', 0.008, q => sh.line(q, [0.03, -t, 0.03 + (pull || 0), 0, 0.03, t]));
      // загнутые концы плеч с оковками
      const tipCol = o.trim || '#d8b24a';
      for (const sg of [-1, 1]) {
        paint(c, tipCol, q => { q.moveTo(0.022, sg * (t - 0.012)); q.quadraticCurveTo(0.06, sg * (t + 0.004), 0.05, sg * (t + 0.03)); q.quadraticCurveTo(0.03, sg * (t + 0.01), 0.012, sg * (t + 0.012)); q.closePath(); }, { lw: 0.008, mat: 'metal', tex: false, bevel: 0.006 });
      }
      paint(c, o.grip || '#4a3020', q => sh.rect(q, -0.068, -0.03, -0.03, 0.03), { lw: 0.012 });
      stroke(c, rgba(tone(o.grip || '#4a3020', 0.45), 0.7), 0.004, q => { for (let y = -0.024; y < 0.03; y += 0.012) sh.line(q, [-0.068, y + 0.006, -0.03, y]); });
    },
    /** Стрела вдоль +x, наконечник в (0,0). */
    arrow(c, len, o) {
      o = o || {};
      stroke(c, OUT, 0.02, q => sh.line(q, [-len, 0, -0.03, 0]));
      stroke(c, o.wood || '#9a6c3c', 0.011, q => sh.line(q, [-len, 0, -0.03, 0]));
      if (o.head !== false) paint(c, o.head || '#cfd5dc', q => sh.poly(q, [0.012, 0, -0.04, -0.022, -0.03, 0, -0.04, 0.022]), { lw: 0.009 });
      paint(c, o.fletch || '#efe9da', q => sh.poly(q, [-len + 0.07, 0, -len - 0.004, -0.032, -len + 0.012, 0, -len - 0.004, 0.032]), { lw: 0.008 });
    },
    glaive(c, r, o) {
      o = o || {};
      const p = (ang, rad) => [Math.cos(ang) * rad, Math.sin(ang) * rad];
      for (let i = 0; i < 3; i++) {
        const a0 = i * PI * 2 / 3;
        paint(c, o.blade || '#e3e9f0', q => {
          const s0 = p(a0 - 0.45, r * 0.26), tip = p(a0 + 0.62, r), s1 = p(a0 + 0.5, r * 0.3);
          const c1 = p(a0 + 0.05, r * 1.08), c2 = p(a0 + 0.55, r * 0.62);
          q.moveTo(s0[0], s0[1]); q.quadraticCurveTo(c1[0], c1[1], tip[0], tip[1]); q.quadraticCurveTo(c2[0], c2[1], s1[0], s1[1]); q.closePath();
        }, { lw: 0.012 });
      }
      paint(c, o.hub || '#d8b24a', q => sh.circle(q, 0, 0, r * 0.34), { lw: 0.013 });
      paint(c, o.grip || '#3d5a4a', q => sh.circle(q, 0, 0, r * 0.15), { lw: 0.01 });
    }
  };

  /* ------------------------ Подставка юнита ------------------------ */
  function base(c, side, trim) {
    if (c.__mp) c.__def = 'varnish';
    try { baseDraw(c, side, trim); } finally { if (c.__mp) c.__def = 'plain'; }
  }
  function baseDraw(c, side, trim) {
    const Wt = side === 'w';
    const TOP = Wt ? '#efe6d1' : '#4b4553', SIDE = Wt ? '#a89878' : '#1d1a22';
    LC.Gfx.softShadow(c, 0.045, 0.392, 0.37, 0.095, 0.5);
    // боковина: цилиндр, освещённый слева
    const sg = c.createLinearGradient(-0.3, 0, 0.3, 0);
    sg.addColorStop(0, tone(SIDE, 0.35)); sg.addColorStop(0.45, SIDE); sg.addColorStop(1, tone(SIDE, -0.45));
    c.beginPath();
    c.moveTo(-0.3, 0.35); c.lineTo(-0.3, 0.374); c.ellipse(0, 0.374, 0.3, 0.064, 0, PI, 0, true); c.lineTo(0.3, 0.35); c.closePath();
    c.fillStyle = sg; c.fill();
    c.strokeStyle = OUT; c.lineWidth = olw(c, LW); c.stroke();
    // верх: блик ближе к свету
    const tg = c.createRadialGradient(-0.09, 0.33, 0.02, 0, 0.35, 0.32);
    tg.addColorStop(0, tone(TOP, 0.3)); tg.addColorStop(0.6, TOP); tg.addColorStop(1, tone(TOP, -0.3));
    c.beginPath(); sh.ell(c, 0, 0.35, 0.3, 0.064);
    c.fillStyle = tg; c.fill(); c.stroke();
    if (trim) {
      stroke(c, tone(trim, -0.35), 0.022, q => sh.ell(q, 0, 0.352, 0.25, 0.048));
      stroke(c, trim, 0.013, q => sh.ell(q, 0, 0.35, 0.25, 0.047));
    }
    // световая кромка спереди-слева
    c.globalAlpha = Wt ? 0.75 : 0.4;
    stroke(c, '#ffffff', 0.008, q => q.ellipse(0, 0.35, 0.285, 0.056, 0, PI * 0.62, PI * 0.95));
    c.globalAlpha = 1;
  }

  /* ------------------------- Фракции и наборы ------------------------- */
  const factions = {};
  function faction(def) {
    if (!def || !def.id || !def.units) throw new Error('Фракция должна иметь id и units');
    def.captures = def.captures || {};
    factions[def.id] = def;
    return def;
  }

  function drawUnit(fac, ctx, type, color, size, opts) {
    const unit = fac.units[type];
    ctx.save();
    ctx.translate(size / 2, size / 2);
    ctx.scale(size, size);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    base(ctx, color, fac.trim);
    const k = unit.scale || 1;
    if (k !== 1) { ctx.translate(0, 0.35); ctx.scale(k, k); ctx.translate(0, -0.35); }
    unit.draw(ctx, Object.assign({ side: color }, opts));
    ctx.restore();
  }

  /** Карта материалов юнита (см. «Карта материалов» выше). */
  function drawUnitMat(fac, ctx, type, color, size) {
    MP = true; LASTGLOW = null;
    try { drawUnit(fac, matCtx(ctx), type, color, size); } finally { MP = false; }
  }

  /** Король после мата, если фракция рисует его по-своему: fac.fallen = { lie, draw(c, o), base }.
   *  draw рисует в координатах юнита, как units.k.draw (подставку рисует kit, если base !== false).
   *  lie: true — это фигура, которая лежит (доска повернёт её и сделает пепельной, как обычного короля),
   *  иначе — рисунок остаётся на клетке как есть (лужица). Возвращает 'lie', 'stand' или false (своего нет). */
  function drawFallenUnit(fac, ctx, type, color, size) {
    const f = fac.fallen, unit = fac.units[type];
    if (!f || type !== 'k' || !unit) return false;
    ctx.save();
    ctx.translate(size / 2, size / 2);
    ctx.scale(size, size);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (f.base !== false) base(ctx, color, fac.trim);
    const k = unit.scale || 1;
    if (k !== 1) { ctx.translate(0, 0.35); ctx.scale(k, k); ctx.translate(0, -0.35); }
    f.draw(ctx, { side: color });
    ctx.restore();
    return f.lie ? 'lie' : 'stand';
  }
  function drawFallenMat(fac, ctx, type, color, size) {
    MP = true; LASTGLOW = null;
    try { return drawFallenUnit(fac, matCtx(ctx), type, color, size); } finally { MP = false; }
  }

  /** Сборка набора из двух фракций. */
  function makeSet(def) {
    const FW = factions[def.white], FB = factions[def.black];
    if (!FW || !FB) throw new Error('Нет фракции: ' + (!FW ? def.white : def.black));
    const sides = { w: FW, b: FB };
    const classic = () => LC.Sets.get('classic');
    const prepare = a => {
      a.fac = sides[a.attackerColor];
      a.vfac = a.victimColor ? sides[a.victimColor] : null;
      a.K = K;
    };
    const captures = {};
    LC.Sets.TYPES.forEach(t => {
      captures[t] = wrap(async a => {
        prepare(a);
        const fn = a.fac.captures[t + '>' + a.victimType] || a.fac.captures[t];
        if (fn) {
          if (K.puppets) { puppet(a, a.attacker); puppet(a, a.victim); brace(a); }
          return fn(a, K);
        }
        return LC.Sets.captureFor(classic(), t, a.victimType)(a);
      });
    });
    // описание собирается на языке интерфейса (в немецком существительные не пишутся строчными)
    const I = LC.I18N;
    // f.proper — где имена собственные: 'f' — сама фракция, буквы фигур — её юниты («Афина», но «царица Нила»)
    const low = (s, f, key) => (I && I.lang === 'de' ? s : f.proper === undefined ? s.toLowerCase() : f.proper.includes(key) ? s : s.charAt(0).toLowerCase() + s.slice(1));
    const facName = f => low(I ? I.tx('faction.' + f.id, f.name) : f.name, f, 'f');
    const list = f => LC.Sets.TYPES.map(t => low(I ? I.tx('unit.' + f.id + '.' + t, f.units[t].name) : f.units[t].name, f, t)).join(', ');
    const describe = () => def.description ||
      (I ? I.t('fantasy.desc', { w: facName(FW), wu: list(FW), b: facName(FB), bu: list(FB) })
        : `Белые — ${facName(FW)} (${list(FW)}). Чёрные — ${facName(FB)} (${list(FB)}). У каждого юнита своё взятие.`);
    return LC.Sets.register({
      id: def.id,
      name: def.name,
      author: def.author || 'Живые шахматы',
      extends: 'classic',
      description: describe(),
      describe,
      sides,
      drawPiece(ctx, type, color, size) { drawUnit(sides[color], ctx, type, color, size); },
      drawMaterial(ctx, type, color, size) { drawUnitMat(sides[color], ctx, type, color, size); },
      // король после мата — по-своему, если фракция задала fallen (см. drawFallenUnit)
      drawFallen(ctx, type, color, size) { return drawFallenUnit(sides[color], ctx, type, color, size); },
      drawFallenMaterial(ctx, type, color, size) { return drawFallenMat(sides[color], ctx, type, color, size); },
      captures,
      move: async a => {
        prepare(a);
        const m = a.fac.move && (a.fac.move[a.attackerType] || a.fac.move['*']);
        if (m) return wrap(m)(a, K);
        // обычный ход: куклы сами шагают, скачут и подбирают ноги в прыжке
        if (K.puppets) { puppet(a, a.attacker); puppet(a, a.rook); }
        try { await LC.Sets.moveFor(classic())(a); } finally { unpuppet(a.attacker); unpuppet(a.rook); }
      },
      // мат: король-кукла падает, взмахнув руками, обмякает и перестаёт дышать.
      // Фракция короля может задать свою гибель (mate) или только цвет души (soul).
      mate: wrap(async a => {
        prepare(a);
        if (K.puppets) puppet(a, a.victim);
        try {
          const own = a.vfac && a.vfac.mate;
          await (own ? own(a, K) : LC.Anim.Defaults.mate(a, { soul: a.vfac && a.vfac.soul }));
        } finally { unpuppet(a.victim); }
      }),
      boardTheme: def.boardTheme
    });
  }

  /** Возвращает спрайт атакующего в обычное состояние после анимации. */
  function wrap(fn) {
    return async (a, k) => {
      try { await fn(a, k); } finally {
        const s = a.attacker;
        if (s) Object.assign(s, { image: null, sx: 1, sy: 1, rot: 0, glow: null, glowSize: 0, tintAmount: 0, alpha: 1, clip: null, ox: 0, oy: 0, pivotY: 0, scale: 1, puppet: null, pad: 0 });
      }
    };
  }

  /* ================================ Куклы ================================ */
  /*
   *  Юнит-кукла: рисунок делится на слои, каждый слой привязан к кости.
   *  В draw() между частями стоят метки K.at('кость', 'имя слоя'): всё, что
   *  нарисовано после метки, принадлежит этой кости (до следующей метки).
   *  До первой метки — кость root (подставка). На доске метки ничего не делают.
   *
   *  unit.rig = {
   *    bones: { body: [x, y], head: [x, y], armF: [x, y], handF: [x, y], ... }, // суставы; [x, y, 'родитель'] — свой родитель
   *    grip: −0.12,     // угол оружия в руке (handF) в покое
   *    gait: 'walk' | 'gallop' | 'glide' | 'heavy' | 'float', // походка (по умолчанию — по костям)
   *    stride: 0.3,     // длина шага в клетках
   *    jiggle: { roof: 1 }, // кости, которые пружинят от движения (крыша, волосы, крона)
   *    scatter: true,      // сбитый с ног — рассыпается на части (скелет)
   *    spin: { key: 'flip', wheel: 'roll', dish: 'turn' } // вращаются на ходу: ключ завода, колёса, антенна-тарелка
   *  }
   *  Стандартные кости: body (корпус, от бёдер), head, armF/handF (рука с оружием, слева),
   *  armB/handB (вторая рука), legF/legB; у всадников mount (зверь), mhead (его голова), m1…m4 (его ноги).
   *  Слои с именами 'weapon' и 'shield' выпадают из рук, когда жертву сбивают с ног.
   *  Подставка — слой 'stand' (его можно спрятать: pp.hide('stand'), если юнит улетает без неё).
   */
  const PAD = 0.5;      // запас кадра вокруг клетки (доля клетки с каждой стороны)
  const EXT = 1 + 2 * PAD;
  const RIG_RES = 1.6;  // запас разрешения: камера приближает до 1.6
  const PARENT = {
    head: 'body', hair: 'head', armF: 'body', armB: 'body', handF: 'armF', handB: 'armB',
    mhead: 'mount', m1: 'mount', m2: 'mount', m3: 'mount', m4: 'mount', roof: 'body', bat1: 'roof', bat2: 'roof'
  };
  const ID = [1, 0, 0, 1, 0, 0];
  let SEG = null;
  /** Метка в рисунке юнита: дальше рисуется кость bone (name — имя слоя, если его надо прятать или ронять). */
  function at(bone, name) { if (SEG) SEG(bone, name || null); }

  function mul(m, n) {
    return [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
      m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
  }
  function inv(m) {
    const det = (m[0] * m[3] - m[1] * m[2]) || 1e-9;
    return [m[3] / det, -m[1] / det, -m[2] / det, m[0] / det, (m[2] * m[5] - m[3] * m[4]) / det, (m[1] * m[4] - m[0] * m[5]) / det];
  }
  const pose0 = () => ({ r: 0, x: 0, y: 0, sx: 1, sy: 1 });
  /** Пружина: sp = { x, v }, тянется к target; w0 — собственная частота (рад/мс), z — затухание. */
  function spring(sp, target, dt, w0, z) {
    const n = Math.ceil(dt / 12), h = dt / n;
    for (let i = 0; i < n; i++) { sp.v += (-w0 * w0 * (sp.x - target) - 2 * z * w0 * sp.v) * h; sp.x += sp.v * h; }
  }

  function boneList(rig) {
    const defs = rig.bones || {};
    const par = n => {
      const d = defs[n];
      if (d[2]) return d[2];
      if (n === 'body' && defs.mount) return 'mount';
      return PARENT[n] && defs[PARENT[n]] ? PARENT[n] : 'root';
    };
    const out = [{ name: 'root', parent: null, x: 0, y: 0 }];
    const seen = new Set(['root']), busy = new Set();
    const visit = n => {
      if (seen.has(n) || busy.has(n) || !defs[n]) return;
      busy.add(n);
      const p = par(n);
      visit(p);
      seen.add(n);
      out.push({ name: n, parent: seen.has(p) ? p : 'root', x: defs[n][0], y: defs[n][1] });
    };
    Object.keys(defs).forEach(visit);
    return out;
  }

  /* Нарезка рисунка на слои (по меткам K.at); кэш по фракции, цвету, типу и размеру кадра. */
  const rigCache = new Map();
  let scratch = null, scratchG = null;
  function cropLayer(c, P) {
    const d32 = new Uint32Array(c.getImageData(0, 0, P, P).data.buffer);
    let x0 = P, y0 = P, x1 = -1, y1 = -1;
    for (let y = 0; y < P; y++) {
      const row = y * P;
      let first = -1, lastX = -1;
      for (let x = 0; x < P; x++) if (d32[row + x] >>> 24) { if (first < 0) first = x; lastX = x; }
      if (first < 0) continue;
      if (first < x0) x0 = first;
      if (lastX > x1) x1 = lastX;
      if (y < y0) y0 = y;
      y1 = y;
    }
    if (x1 < 0) return null;
    x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1); x1 = Math.min(P - 1, x1 + 1); y1 = Math.min(P - 1, y1 + 1);
    const w = x1 - x0 + 1, h = y1 - y0 + 1;
    const img = document.createElement('canvas');
    img.width = w; img.height = h;
    img.getContext('2d').drawImage(c.canvas, x0, y0, w, h, 0, 0, w, h);
    return { img, x: x0, y: y0, w, h };
  }
  /** Один проход нарезки: все слои по порядку меток (пустой слой — { img: null }).
   *  mp — рисовать в материалах (карта материалов для WebGL). */
  function slicePass(fac, type, color, P, mp) {
    const unit = fac.units[type];
    if (!scratch || scratch.width !== P) {
      scratch = document.createElement('canvas');
      scratch.width = scratch.height = P;
      scratchG = scratch.getContext('2d', { willReadFrequently: true });
    }
    const c = scratchG, d = mp ? matCtx(c) : c, Pu = P / EXT, fig = unit.scale || 1;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, P, P);
    const out = [];
    let cur = { bone: 'root', name: 'stand' }; // подставка и всё до первой метки — слой 'stand'
    const flush = () => {
      out.push(Object.assign(cropLayer(c, P) || { img: null }, cur));
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, P, P); c.restore();
    };
    c.save();
    c.translate(P / 2, P / 2); c.scale(Pu, Pu);
    c.lineJoin = 'round'; c.lineCap = 'round';
    SEG = (bone, name) => { flush(); cur = { bone, name }; };
    PPU_K = 1 / RIG_RES;
    if (mp) { MP = true; LASTGLOW = null; }
    try {
      base(d, color, fac.trim);
      if (fig !== 1) { d.translate(0, 0.35); d.scale(fig, fig); d.translate(0, -0.35); }
      unit.draw(d, { side: color, rig: true });
      flush();
    } finally { SEG = null; PPU_K = 1; MP = false; c.restore(); }
    return out;
  }
  function sliceRig(fac, type, color, P) {
    const key = fac.id + '|' + color + type + '|' + P;
    let R = rigCache.get(key);
    if (R) return R;
    const unit = fac.units[type], Pu = P / EXT, fig = unit.scale || 1;
    const layers = [];
    slicePass(fac, type, color, P, false).forEach((L, i) => { if (L.img) { L.fi = i; layers.push(L); } });
    R = { layers, bones: boneList(unit.rig), fig, P, Pu };
    // слои карты материалов (по слою на каждый слой рисунка) — режутся, когда понадобятся
    R.mat = () => {
      if (R._mat === undefined) {
        try {
          const all = slicePass(fac, type, color, P, true);
          R._mat = layers.map(L => { const M = all[L.fi]; return M && M.img && M.bone === L.bone ? M : null; });
        } catch (e) { console.error('Карта материалов куклы', e); R._mat = null; }
      }
      return R._mat;
    };
    if (rigCache.size > 40) rigCache.clear();
    rigCache.set(key, R);
    return R;
  }

  const TMP = pose0();
  const MLEGS = { m1: 0, m2: 0.7, m3: PI, m4: PI + 0.7 };
  class Puppet {
    constructor(a, s, fac, unit) {
      this.a = a; this.s = s; this.fac = fac; this.unit = unit; this.def = unit.rig;
      this.P = Math.max(16, Math.round(a.size * (a.view.dpr || 1) * RIG_RES * EXT));
      this.R = sliceRig(fac, s.type, s.color, this.P);
      this.p = {}; this.add = {}; this.W = { root: ID };
      for (const b of this.R.bones) if (b.parent) { this.p[b.name] = pose0(); this.add[b.name] = pose0(); }
      const has = n => !!this.p[n];
      this.gait = this.def.gait || (has('mount') ? 'gallop' : has('legF') ? 'walk' : 'glide');
      this.hidden = new Set();
      this.gone = new Set(); // номера слоёв, которые отлетели (рассыпался)
      this.t = Math.random() * 4000;
      this.phase = 0; this.walkW = 0; this.airW = 0; this.fwd = 0; this.lvx = 0; this.flail = 0;
      this.last = null;
      this.rec = { x: 0, v: 0 }; this.recH = { x: 0, v: 0 }; this.sq = { x: 0, v: 0 };
      this.jig = {};
      for (const n in (this.def.jiggle || {})) if (has(n)) this.jig[n] = { x: 0, v: 0 };
      this.cv = document.createElement('canvas');
      this.cv.width = this.cv.height = this.P;
      this.g = this.cv.getContext('2d');
      this.drawn = null;
      this.cv._mat = () => this.matFrame(); // карта материалов кадра (WebGL)
      const k = this.R.Pu * this.R.fig;
      this.T0 = [k, 0, 0, k, this.P / 2, this.P / 2 + this.R.Pu * 0.35 * (1 - this.R.fig)];
      this.T0i = inv(this.T0);
      this.solve();
    }

    /** Мировые матрицы костей (в координатах рисунка) для текущей позы. */
    solve() {
      const W = this.W;
      for (const b of this.R.bones) {
        if (!b.parent) continue;
        const p = this.p[b.name], q = this.add[b.name];
        const r = p.r + q.r, sx = p.sx * q.sx, sy = p.sy * q.sy;
        const cs = Math.cos(r), sn = Math.sin(r);
        const A = cs * sx, B = sn * sx, C = -sn * sy, D = cs * sy;
        W[b.name] = mul(W[b.parent] || ID, [A, B, C, D, b.x + p.x + q.x - A * b.x - C * b.y, b.y + p.y + q.y - B * b.x - D * b.y]);
      }
    }
    mat(bone) { this.solve(); return this.W[bone] || ID; }
    /** Точка рисунка (x, y), закреплённая на кости, — где она сейчас (координаты рисунка). */
    point(bone, x, y) { const m = this.mat(bone); return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; }

    /** Кадр куклы: холст (1 + 2·PAD) клетки; frozen — копия, которая больше не меняется. */
    frame(frozen) {
      const now = this.a.scene.time;
      if (this.drawn !== now) { this.render(); this.drawn = now; }
      if (!frozen) return this.cv;
      const c = document.createElement('canvas');
      c.width = c.height = this.P;
      c.getContext('2d').drawImage(this.cv, 0, 0);
      return c;
    }
    frameMat(bone) { const W = this.W[bone] || ID; return W === ID ? ID : mul(mul(this.T0, W), this.T0i); }
    /** Карта материалов текущего кадра: те же слои в тех же позах. */
    matFrame() {
      const ML = this.R.mat();
      if (!ML) return null;
      if (this.mcv && this.mdrawn === this.drawn) return this.mcv;
      if (!this.mcv) { this.mcv = document.createElement('canvas'); this.mcv.width = this.mcv.height = this.P; this.mg = this.mcv.getContext('2d'); }
      const g = this.mg, P = this.P;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, P, P);
      for (let i = 0; i < this.R.layers.length; i++) {
        const L = this.R.layers[i], m = ML[i];
        if (!m || (L.name && this.hidden.has(L.name)) || this.gone.has(i)) continue;
        const M = this.frameMat(L.bone);
        g.setTransform(M[0], M[1], M[2], M[3], M[4], M[5]);
        g.drawImage(m.img, m.x, m.y);
      }
      g.setTransform(1, 0, 0, 1, 0, 0);
      this.mdrawn = this.drawn;
      return this.mcv;
    }
    render() {
      this.solve();
      const g = this.g, P = this.P;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, P, P);
      for (let i = 0; i < this.R.layers.length; i++) {
        const L = this.R.layers[i];
        if ((L.name && this.hidden.has(L.name)) || this.gone.has(i)) continue;
        const M = this.frameMat(L.bone);
        g.setTransform(M[0], M[1], M[2], M[3], M[4], M[5]);
        g.drawImage(L.img, L.x, L.y);
      }
      g.setTransform(1, 0, 0, 1, 0, 0);
    }
    /** Точка кадра (пиксели) → координаты доски. */
    frameToBoard(px, py) {
      const s = this.s, S = this.a.size, size = S * s.scale;
      let lx = (px / this.P - 0.5) * S * EXT, ly = (py / this.P - 0.5) * S * EXT - s.pivotY * S;
      lx *= s.sx * s.scale; ly *= s.sy * s.scale;
      const cs = Math.cos(s.rot), sn = Math.sin(s.rot);
      return { x: s.x + s.ox + lx * cs - ly * sn, y: s.y - s.z + s.oy + s.pivotY * size + lx * sn + ly * cs };
    }

    /* ----------------------------- Позы ----------------------------- */
    has(bone) { return !!this.p[bone]; }
    set(bone, v) { const q = this.p[bone]; if (q) Object.assign(q, v); }
    /** Плавно перейти в позу { кость: { r, x, y, sx, sy } } за ms. Несуществующие кости пропускаются. */
    to(target, ms, ease) {
      const from = {}, to = {};
      for (const n in target) {
        if (!this.p[n]) continue;
        from[n] = {}; to[n] = {};
        for (const k in target[n]) { from[n][k] = this.p[n][k]; to[n][k] = target[n][k]; }
      }
      return this.a.tween(ms || 250, e => {
        for (const n in to) for (const k in to[n]) this.p[n][k] = from[n][k] + (to[n][k] - from[n][k]) * e;
      }, ease || 'inOutQuad');
    }
    /** Вернуться в позу покоя. */
    rest(ms, ease) { const t = {}; for (const n in this.p) t[n] = pose0(); return this.to(t, ms, ease); }
    /** Оружие в руке handF под углом A (0 — вверх), плечо armF повёрнуто на th. */
    grip(A, th) {
      th = th || 0;
      if (this.p.armF) this.p.armF.r = th;
      if (this.p.handF) this.p.handF.r = A - (this.def.grip || 0) - (this.p.armF ? th : 0);
    }
    /** Поворот кости, при котором точка end (в покое) смотрит на точку (tx, ty) рисунка. */
    aimAt(bone, end, tx, ty) {
      const b = this.R.bones.find(q => q.name === bone);
      if (!b) return 0;
      const ip = inv(this.mat(b.parent));
      const lx = ip[0] * tx + ip[2] * ty + ip[4], ly = ip[1] * tx + ip[3] * ty + ip[5];
      let d = Math.atan2(ly - b.y, lx - b.x) - Math.atan2(end[1] - b.y, end[0] - b.x);
      while (d > PI) d -= 2 * PI;
      while (d < -PI) d += 2 * PI;
      return d;
    }
    /** Подтолкнуть пружинящую кость (крыша, волосы, крона). */
    kick(bone, v) { const j = this.jig[bone]; if (j) j.v += v; }
    hide(...names) { names.forEach(n => this.hidden.add(n)); }
    show(...names) { names.forEach(n => this.hidden.delete(n)); }

    /* --------------------- Реакции (вызываются из K) --------------------- */
    /** Толчок от удара: направление (угол или вектор на доске) и сила. */
    hit(dir, power) {
      let dx, dy;
      if (typeof dir === 'number') { dx = Math.cos(dir); dy = Math.sin(dir); }
      else if (dir && (dir.x || dir.y)) { const l = Math.hypot(dir.x, dir.y); dx = dir.x / l; dy = dir.y / l; }
      else { dx = Math.random() < 0.5 ? -0.6 : 0.6; dy = 0.4; }
      const p = Math.max(0.3, Math.min(2, power === undefined ? 1 : power));
      const lx = dx * (this.s.sx < 0 ? -1 : 1);
      this.rec.v += lx * 0.3 * p * 0.017 / 0.6;
      this.recH.v += lx * 0.22 * p * 0.013 / 0.6;
      this.sq.v += Math.max(0.15, dy) * 0.16 * p * 0.024 / 0.6;
    }
    /** Падение: руки вверх, голова назад; dir — куда валится на доске (+1 вправо). */
    fall(dir, ms) {
      const ls = (dir || 1) * (this.s.sx < 0 ? -1 : 1);
      const back = ls > 0;
      return this.to({
        body: { r: 0.32 * ls }, head: { r: 0.6 * ls },
        armF: { r: back ? 1.9 : -1.3 }, armB: { r: back ? 1.4 : -1.9 }, handF: { r: 0.4 * ls },
        legF: { r: 0.55 * ls }, legB: { r: 0.3 * ls },
        mount: { r: 0.15 * ls }, mhead: { r: -0.45 * ls }, m1: { r: 0.8 }, m2: { r: 0.5 }, m3: { r: -0.6 }, m4: { r: -0.9 },
        roof: { r: 0.3 * ls }
      }, (ms || 500) * 0.55, 'outQuad');
    }
    /** Выронить слои с именами names (оружие, щит): они отлетают и падают на доску. */
    drop(names, dir) {
      const s = this.s;
      names = [].concat(names);
      const side = dir || (s.sx < 0 ? -1 : 1);
      this.solve();
      for (const L of this.R.layers) {
        if (!L.name || !names.includes(L.name) || this.hidden.has(L.name)) continue;
        this.fling(L, side, 1);
        this.hidden.add(L.name);
      }
    }
    /** Рассыпаться: все части, кроме подставки, разлетаются и падают на доску (скелет). */
    scatter(dir, power) {
      const s = this.s, side = dir || (s.sx < 0 ? -1 : 1);
      this.solve();
      this.R.layers.forEach((L, i) => {
        if (L.bone === 'root' || this.gone.has(i) || (L.name && this.hidden.has(L.name))) return;
        this.fling(L, side, power || 1, true);
        this.gone.add(i);
      });
    }
    /** Слой в текущей позе → осколок, который летит в сторону side. */
    fling(L, side, pw, wide) {
      const a = this.a, s = this.s, S = a.size, u = a.unit;
      const M = this.frameMat(L.bone);
      const xs = [], ys = [];
      for (const [cx, cy] of [[L.x, L.y], [L.x + L.w, L.y], [L.x, L.y + L.h], [L.x + L.w, L.y + L.h]]) {
        xs.push(M[0] * cx + M[2] * cy + M[4]); ys.push(M[1] * cx + M[3] * cy + M[5]);
      }
      const bx = Math.floor(Math.min(...xs)), by = Math.floor(Math.min(...ys));
      const bw = Math.max(2, Math.ceil(Math.max(...xs)) - bx), bh = Math.max(2, Math.ceil(Math.max(...ys)) - by);
      const cv = document.createElement('canvas');
      cv.width = bw; cv.height = bh;
      const g = cv.getContext('2d');
      const flip = s.sx < 0 ? -1 : 1;
      g.setTransform(flip, 0, 0, 1, flip < 0 ? bw : 0, 0);
      g.transform(1, 0, 0, 1, -bx, -by);
      g.transform(M[0], M[1], M[2], M[3], M[4], M[5]);
      g.drawImage(L.img, L.x, L.y);
      const c = this.frameToBoard(bx + bw / 2, by + bh / 2);
      const k = S * EXT / this.P * s.scale;
      const w = bw * k * Math.abs(s.sx), h = bh * k * Math.abs(s.sy);
      const vx = wide ? (side * a.rand(20, 150) + a.rand(-70, 70)) * u * pw : side * a.rand(60, 150) * u;
      const vy = wide ? -a.rand(120, 300) * u * pw : -a.rand(200, 330) * u;
      a.scene.frags.push({
        img: cv, w, h, cx: 0, cy: 0, poly: [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]],
        x: c.x, y: c.y, vx, vy, rot: s.rot, vr: (wide ? a.rand(-1, 1) * 12 : side * a.rand(5, 11)),
        gravity: 1400 * u, drag: 0.3, floor: s.y + S * (0.33 + (wide ? a.rand(0, 0.06) : 0.03)) - Math.min(w, h) * 0.25, bounce: 0.35,
        age: 0, delay: 0, life: wide ? 1500 + a.rand(0, 400) : 1600, fadeStart: 0.65, alpha: s.alpha, group: { n: 1, resolve() {} }, edge: null,
        bb: a.view && a.view.anchor ? a.view.anchor(s) : null
      });
    }

    /* ------------------- Жизнь: шаги, дыхание, пружины ------------------- */
    tick(dt) {
      if (!(dt > 0)) return;
      const s = this.s, S = this.a.size, def = this.def;
      this.t += dt;
      const x = s.x + s.ox, y = s.y + s.oy;
      if (!this.last) this.last = { x, y };
      const dx = x - this.last.x, dy = y - this.last.y;
      this.last.x = x; this.last.y = y;
      const dist = Math.hypot(dx, dy), face = s.sx < 0 ? -1 : 1;
      const v = dist / S / dt * 1000;
      const air = s.z > S * 0.07;
      this.walkW += ((air ? 0 : Math.min(1, v / 1.1)) - this.walkW) * Math.min(1, dt / 90);
      this.airW += ((air ? 1 : 0) - this.airW) * Math.min(1, dt / 60);
      if (dist > 1e-3) {
        if (!air) this.phase += dist / (S * (def.stride || 0.3)) * PI;
        this.fwd += (-dx * face / dist - this.fwd) * Math.min(1, dt / 120);
      }
      this.lvx += (dx / S / dt * 1000 * face - this.lvx) * Math.min(1, dt / 60);
      spring(this.rec, 0, dt, 0.017, 0.32);
      spring(this.recH, this.rec.x * 0.6, dt, 0.013, 0.22);
      spring(this.sq, 0, dt, 0.024, 0.35);
      for (const n in this.jig) {
        const k = def.jiggle[n];
        const target = Math.max(-0.45, Math.min(0.45, -this.lvx * 0.08 * k + this.rec.x * 0.9 * k));
        spring(this.jig[n], target, dt, 0.016, 0.18);
      }
      this.motion();
    }
    motion() {
      const A = this.add;
      for (const n in A) { const q = A[n]; q.r = 0; q.x = 0; q.y = 0; q.sx = 1; q.sy = 1; }
      const B = n => A[n] || TMP;
      const t = this.t, w = this.walkW, wa = this.airW, f = this.fwd, ph = this.phase, sw = Math.sin(ph);
      // дыхание и лёгкое покачивание; life — 1 у живого, 0 — замер (король после мата)
      const L = this.life === undefined ? 1 : this.life;
      const br = Math.sin(t / 1700 * PI * 2) * L;
      B('body').sy *= 1 + 0.012 * br;
      B('mount').sy *= 1 + 0.01 * br;
      B('head').r += 0.03 * Math.sin(t / 1300 * PI * 2 + 1) * L;
      B('armB').r += 0.05 * Math.sin(t / 1500 * PI * 2 + 2) * L;
      B('armF').r += 0.03 * Math.sin(t / 1700 * PI * 2 + 3) * L;
      B('mhead').r += 0.04 * Math.sin(t / 1100 * PI * 2) * L;
      switch (this.gait) {
        case 'walk': {
          B('legF').y -= 0.036 * Math.max(0, sw) * w; B('legF').r += 0.28 * sw * w * f;
          B('legB').y -= 0.036 * Math.max(0, -sw) * w; B('legB').r -= 0.28 * sw * w * f;
          B('body').y -= 0.014 * Math.abs(sw) * w; B('body').r -= 0.07 * w * f;
          B('armB').r += 0.35 * sw * w; B('armF').r -= 0.2 * sw * w;
          B('head').r += 0.035 * Math.sin(ph * 2) * w;
          if (wa > 0) {
            B('legF').r += 0.4 * wa; B('legF').y -= 0.04 * wa;
            B('legB').r -= 0.3 * wa; B('legB').y -= 0.025 * wa;
            B('armB').r -= 0.5 * wa;
          }
          break;
        }
        case 'gallop': {
          for (const n in MLEGS) { const q = B(n), k = Math.sin(ph + MLEGS[n]); q.r += 0.55 * k * w; q.y -= 0.02 * Math.max(0, k) * w; }
          B('mount').r += 0.07 * Math.sin(ph) * w; B('mount').y -= 0.025 * Math.abs(Math.sin(ph)) * w;
          B('mhead').r += 0.12 * Math.sin(ph + 0.9) * w;
          B('body').r -= 0.06 * Math.sin(ph) * w - 0.05 * w * f;
          if (wa > 0) {
            B('m1').r += 0.75 * wa; B('m2').r += 0.6 * wa; B('m3').r -= 0.65 * wa; B('m4').r -= 0.8 * wa;
            B('mount').r -= 0.1 * wa; B('mhead').r -= 0.15 * wa;
          }
          break;
        }
        case 'glide':
          B('body').r += 0.05 * sw * w - 0.05 * w * f; B('body').sy *= 1 - 0.035 * Math.abs(sw) * w;
          B('armB').r += 0.25 * sw * w; B('armF').r -= 0.12 * sw * w;
          break;
        case 'heavy':
          B('body').r += 0.05 * sw * w; B('body').sy *= 1 - 0.04 * Math.abs(sw) * w;
          B('armF').r -= 0.25 * sw * w; B('armB').r += 0.25 * sw * w;
          break;
        case 'float':
          B('body').y += 0.012 * Math.sin(t / 420); B('body').r += 0.05 * Math.sin(t / 530) - 0.16 * w * f;
          B('armF').r += 0.12 * Math.sin(t / 380); B('armB').r -= 0.12 * Math.sin(t / 410 + 1);
          break;
      }
      // отдача удара: корпус отклоняется, голова запаздывает, руки взлетают
      const R = this.rec.x, H = this.recH.x, Q = this.sq.x;
      const fl = Math.min(1, Math.abs(R) * 3.2);
      B('body').r += R; B('mount').r += 0.4 * R; B('head').r += 1.2 * H;
      B('armF').r += 1.1 * fl; B('armB').r -= 1.1 * fl;
      B('body').sy *= 1 - Q; B('head').y += 0.05 * Q; B('mount').sy *= 1 - 0.6 * Q;
      // в полёте — болтает руками и ногами
      if (this.flail > 0) {
        const k = this.flail, ft = t / 85;
        B('armF').r += 1.8 * Math.sin(ft) * k; B('armB').r -= 1.8 * Math.sin(ft + 1.7) * k;
        B('legF').r += 0.7 * Math.sin(ft * 1.3) * k; B('legB').r -= 0.7 * Math.sin(ft * 1.3 + 1) * k;
        B('head').r += 0.35 * Math.sin(ft * 0.9) * k; B('mhead').r += 0.3 * Math.sin(ft) * k;
        let i = 0;
        for (const n in MLEGS) B(n).r += 0.8 * Math.sin(ft * 1.2 + i++ * 1.9) * k;
      }
      for (const n in this.jig) B(n).r += this.jig[n].x;
      // вращение: 'roll' — колесо катится, 'flip' — ключ завода крутится (виден сбоку),
      // 'turn' — деталь медленно поворачивается вокруг вертикальной оси (антенна-тарелка)
      const SP = this.def.spin;
      if (SP) for (const n in SP) {
        if (!A[n]) continue;
        if (SP[n] === 'roll') B(n).r -= ph * 1.1;
        else if (SP[n] === 'turn') B(n).sx *= Math.cos(ph * 0.5 + t / 900);
        else B(n).sy *= Math.cos(ph * 0.8);
      }
    }
  }

  /** Сделать спрайт куклой (если у юнита есть rig). Возвращает куклу или null. */
  function puppet(a, s) {
    if (!s) return null;
    if (s.puppet) return s.puppet;
    if (typeof document === 'undefined') return null;
    const fac = facOf(a, s), unit = fac && fac.units[s.type];
    if (!unit || !unit.rig) return null;
    const pup = new Puppet(a, s, fac, unit);
    s.puppet = pup; s.pad = PAD;
    return pup;
  }
  function unpuppet(s) { if (s) { s.puppet = null; s.pad = 0; } }
  /** Плавная поза куклы спрайта (если спрайт не кукла — ничего не делает). */
  function pose(a, s, target, ms, ease) { return s && s.puppet ? s.puppet.to(target, ms, ease) : Promise.resolve(); }
  /** Оружие в руке. У куклы set(ang, th) поворачивает плечо armF на th и кисть так,
   *  чтобы оружие смотрело под углом ang (0 — вверх, как в rig.grip). Без куклы — картинка
   *  без оружия и слой, где o.draw(c, ang) рисует оружие с кистью; th тогда не важен. */
  function wield(a, s, o) {
    o = o || {};
    const pp = s.puppet;
    const w = { pp, ang: o.rest || 0, th: 0, off() {} };
    if (pp && pp.has('handF')) {
      w.set = (ang, th) => { w.ang = ang; w.th = th || 0; pp.grip(ang, w.th); };
      w.rest = ms => pp.to({ armF: { r: 0 }, handF: { r: 0 } }, ms || 220);
      return w;
    }
    s.image = bare(a, s);
    w.pp = null;
    w.set = ang => { w.ang = ang; };
    w.rest = () => Promise.resolve();
    const offL = o.draw ? attach(a, s, c => o.draw(c, w.ang)) : () => {};
    w.off = () => { offL(); s.image = null; };
    return w;
  }
  /** Жертва замечает противника: поворачивается к нему и закрывается. */
  function brace(a) {
    const v = a.victim, vp = v && v.puppet, s = a.attacker;
    if (!vp || !s) return;
    faceDir(a, v, dirSign(a, v, s.x), 220);
    vp.to({ armF: { r: 0.55 }, handF: { r: -0.35 }, armB: { r: 0.6 }, body: { r: 0.05 }, head: { r: 0.08 }, mhead: { r: -0.1 } }, 380, 'outQuad');
  }

  /* ---------------- Спрайты: изображение без оружия, крепления ---------------- */
  const bareCache = new Map();
  function facOf(a, s) { return (s === a.victim ? a.vfac : a.fac) || a.fac; }
  function figOf(a, s) { const f = facOf(a, s); const un = f && f.units[s.type]; return (un && un.scale) || 1; }

  /** Изображение юнита без оружия (оружие рисует анимация). */
  function bare(a, s) {
    const fac = facOf(a, s);
    const px = Math.max(8, Math.round(a.size * (a.view.dpr || 1) * (a.view.res || 1)));
    const key = fac.id + '|' + s.color + s.type + '|' + px;
    let cv = bareCache.get(key);
    if (!cv) {
      cv = document.createElement('canvas');
      cv.width = cv.height = px;
      drawUnit(fac, cv.getContext('2d'), s.type, s.color, px, { bare: true });
      if (bareCache.size > 80) bareCache.clear();
      bareCache.set(key, cv);
    }
    return cv;
  }

  /** Слой, рисующий в системе координат юнита (единичные координаты рисунка).
   *  o.bone — рисовать вместе с костью куклы (например, свечение на навершии посоха в руке). */
  function attach(a, s, fn, o) {
    o = o || {};
    const fig = o.fig === undefined ? figOf(a, s) : o.fig;
    return a.layer(ctx => {
      if (!s.visible || s.alpha <= 0.01) return;
      const S = a.size, size = S * s.scale;
      ctx.globalAlpha = Math.min(1, s.alpha);
      ctx.translate(s.x + s.ox, s.y - s.z + s.oy + s.pivotY * size);
      if (s.rot) ctx.rotate(s.rot);
      ctx.scale(s.sx * s.scale, s.sy * s.scale);
      ctx.translate(0, -s.pivotY * S);
      ctx.scale(S, S);
      if (fig !== 1) { ctx.translate(0, 0.35); ctx.scale(fig, fig); ctx.translate(0, -0.35); }
      if (o.bone && s.puppet) { const m = s.puppet.mat(o.bone); ctx.transform(m[0], m[1], m[2], m[3], m[4], m[5]); }
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      fn(ctx);
    }, o.layer || 'over', s);
  }

  /** Точка рисунка юнита → координаты доски; bone — точка закреплена на кости куклы. */
  function world(a, s, ux, uy, bone) {
    if (bone && s.puppet) [ux, uy] = s.puppet.point(bone, ux, uy);
    const fig = figOf(a, s), S = a.size;
    let x = ux * fig * S, y = ((uy - 0.35) * fig + 0.35) * S - s.pivotY * S;
    x *= s.sx * s.scale; y *= s.sy * s.scale;
    const cs = Math.cos(s.rot), sn = Math.sin(s.rot);
    const wx = s.x + s.ox + x * cs - y * sn, wy = s.y - s.z + s.oy + s.pivotY * S * s.scale + x * sn + y * cs;
    // в объёмном виде фигура стоит вертикально, а эффекты лежат в перспективе — поправка
    return a.view && a.view.lift ? a.view.lift(s, wx, wy) : { x: wx, y: wy };
  }
  /** Координаты доски → точка рисунка юнита; bone — в системе кости куклы (для того, что крепится к ней). */
  function local(a, s, wx, wy, bone) {
    if (a.view && a.view.unlift) ({ x: wx, y: wy } = a.view.unlift(s, wx, wy));
    const fig = figOf(a, s), S = a.size;
    const dx = wx - (s.x + s.ox), dy = wy - (s.y - s.z + s.oy + s.pivotY * S * s.scale);
    const cs = Math.cos(-s.rot), sn = Math.sin(-s.rot);
    let x = (dx * cs - dy * sn) / (s.sx * s.scale || 1), y = (dx * sn + dy * cs) / (s.sy * s.scale || 1);
    y += s.pivotY * S;
    const p = { x: x / S / fig, y: (y / S - 0.35) / fig + 0.35 };
    if (bone && s.puppet) {
      const m = inv(s.puppet.mat(bone));
      return { x: m[0] * p.x + m[2] * p.y + m[4], y: m[1] * p.x + m[3] * p.y + m[5] };
    }
    return p;
  }
  /** Угол поворота оружия (0 — вверх), чтобы оно смотрело вдоль (dx, dy) на доске; lim — ограничение отклонения от горизонтали. */
  function aim(s, dx, dy, lim) {
    const ldx = s.sx < 0 ? -dx : dx;
    let th = Math.atan2(ldx, -dy);
    if (lim) { const base = ldx < 0 ? -PI / 2 : PI / 2; th = Math.max(base - lim, Math.min(base + lim, th)); }
    return th;
  }
  /** Конец оружия длиной len, повёрнутого на ang вокруг точки (gx, gy). */
  function tip(gx, gy, ang, len) { return [gx + Math.sin(ang) * len, gy - Math.cos(ang) * len]; }

  /* --------------------------- Перемещения --------------------------- */
  function dirSign(a, s, tx) {
    const d = tx - s.x;
    return Math.abs(d) < 1 ? (s.x < a.size * 4 ? 1 : -1) : Math.sign(d);
  }
  /** Повернуться лицом к точке tx (рисунки смотрят влево). Возвращает +1/−1 — куда смотрит. */
  function face(a, s, tx, ms) { return faceDir(a, s, dirSign(a, s, tx), ms); }
  /** Повернуться: dir = +1 — смотреть вправо, −1 — влево. */
  function faceDir(a, s, dir, ms) {
    const want = dir > 0 ? -1 : 1;
    if (s.sx === want) return Promise.resolve(dir);
    return a.animate(s, { sx: want }, ms || 160, 'inOutSine').then(() => dir);
  }
  function unface(a, s, ms) {
    if (s.sx === 1) return Promise.resolve();
    return a.animate(s, { sx: 1 }, ms || 160, 'inOutSine');
  }
  /** Точка рядом с жертвой по горизонтали. dir: +1 — жертва справа. */
  function stand(a, gap, v) {
    v = v || a.victim;
    const S = a.size, s = a.attacker;
    let dir = dirSign(a, s, v.x);
    let x = v.x - dir * gap * S;
    if (x < S * 0.25 || x > S * 7.75) { dir = -dir; x = v.x - dir * gap * S; }
    return { x, y: v.y, dir };
  }
  function walk(a, s, x, y, o) {
    o = o || {};
    const d = Math.hypot(x - s.x, y - s.y);
    if (d < 1) return Promise.resolve();
    const ms = o.ms || Math.min(900, 160 + d / a.size * 230 / (o.speed || 1));
    const steps = Math.max(1, Math.round(d / (a.size * (o.stride || 0.35))));
    // у куклы шагают ноги — подпрыгивать и раскачиваться всем телом почти не нужно
    const g = s.puppet && s.puppet.gait;
    const kh = g === 'walk' || g === 'gallop' ? 0.3 : g === 'glide' || g === 'float' ? 0.5 : 1;
    const kw = g === 'walk' || g === 'gallop' ? 0.25 : g === 'glide' ? 0.5 : 1;
    return a.moveTo(s, x, y, ms, o.ease || 'linear', { hop: (o.hop === undefined ? 4 : o.hop) * a.unit * kh, waddle: (o.waddle === undefined ? 0.06 : o.waddle) * kw, steps });
  }
  /** Дойти до клетки хода и встать лицом к зрителю. */
  async function finish(a, o) {
    const s = a.attacker;
    await a.all(walk(a, s, a.to.x, a.to.y, o), unface(a, s, 220));
  }

  /* --------------------------- Реакции жертв --------------------------- */
  function dust(a, x, y, o) {
    return a.smoke(x, y, Object.assign({ count: 8, speed: 45, size: 7, colors: ['rgba(140,120,95,0.5)', 'rgba(175,155,125,0.45)'] }, o));
  }
  /** Жертву отбрасывает, она падает на спину и исчезает. */
  async function knockBack(a, v, dir, o) {
    o = o || {};
    const S = a.size;
    // скелет рассыпается на кости
    if (v.puppet && v.puppet.def.scatter) {
      v.puppet.scatter(dir, 1);
      a.sound('rattle'); a.sound('thud');
      dust(a, v.x + dir * S * 0.15, v.y + S * 0.33, { count: 7 });
      if (o.stay) return;
      await a.wait(o.hold || 380);
      await a.animate(v, { alpha: 0 }, o.fade || 320);
      return;
    }
    // кукла роняет оружие и щит, взмахивает руками
    if (v.puppet) { v.puppet.drop(['weapon', 'shield'], dir); v.puppet.fall(dir, o.ms || 560); }
    v.pivotY = 0.4;
    const x0 = v.x, dist = (o.dist === undefined ? 0.3 : o.dist) * S;
    const t0 = v.tintAmount || 0;
    await a.tween(o.ms || 560, (e, t) => {
      v.x = x0 + dir * dist * a.ease.outQuad(t);
      v.rot = dir * PI / 2 * e;
      v.tintAmount = t0 * (1 - t);
    }, 'outBounce');
    a.sound('thud');
    dust(a, v.x + dir * S * 0.25, v.y + S * 0.33, { count: 7 });
    if (o.stay) return;
    await a.wait(o.hold || 120);
    await a.animate(v, { alpha: 0 }, o.fade || 320);
  }
  /** Подбросить жертву по дуге (dx, dy, h — в клетках). */
  function launch(a, v, o) {
    o = o || {};
    const S = a.size;
    const x0 = v.x, y0 = v.y, z0 = v.z, r0 = v.rot;
    const dx = (o.dx || 0) * S, dy = (o.dy || 0) * S, h = (o.h === undefined ? 1 : o.h) * S, spin = o.spin || 0;
    v.ox = 0; v.oy = 0;
    // скелет разлетается на кости сразу, остальные болтают руками и ногами в полёте
    const scat = v.puppet && v.puppet.def.scatter;
    if (scat) { v.puppet.scatter(Math.sign(dx) || undefined, 1.4); a.sound('rattle'); }
    else if (v.puppet) { v.puppet.drop(['weapon', 'shield'], Math.sign(dx) || undefined); v.puppet.flail = 1; }
    return a.tween(o.ms || 800, (e, t) => {
      v.x = x0 + dx * t; v.y = y0 + dy * t;
      v.z = z0 * (1 - t) + 4 * h * t * (1 - t);
      v.rot = r0 + spin * t;
      if (scat) v.alpha = Math.max(0, 1 - t * 5);
      else if (o.fade !== false && t > 0.7) v.alpha = 1 - (t - 0.7) / 0.3;
    }, 'linear');
  }
  /** Обуглиться и осыпаться пеплом. */
  async function ash(a, v, o) {
    o = o || {};
    const S = a.size, u = a.unit;
    if (v.puppet) v.puppet.to({ armF: { r: 2.1 }, armB: { r: -2.1 }, head: { r: 0.3 }, body: { r: 0.08 }, mhead: { r: -0.4 } }, 220, 'outQuad');
    v.tint = '#1b120c';
    const t0 = v.tintAmount || 0;
    await a.tween(o.ms || 380, e => {
      v.tintAmount = t0 + (0.88 - t0) * e;
      if (Math.random() < 0.6) a.emit({ x: v.x + a.rand(-0.18, 0.18) * S, y: v.y - v.z + a.rand(-0.25, 0.3) * S, vx: a.rand(-15, 15) * u, vy: a.rand(-70, -30) * u, size: a.rand(1.5, 2.6) * u, color: a.pick(['#ffb347', '#ff7a1a', '#ffd27a']), shape: 'glow', blend: 'lighter', life: 600 });
    });
    a.smoke(v.x, v.y - S * 0.1, { count: 8, speed: 30, size: 9, colors: ['rgba(50,45,42,0.5)', 'rgba(80,72,66,0.45)'] });
    a.sound('crumble');
    return a.dissolve(v, { colors: ['#2a2420', '#3d3530', '#191512', '#5d5249'], shape: 'square', speed: 35, spread: 1.6, gravity: 380, life: 1000, sweep: 'down', sweepMs: 420, step: 3.4, drag: 0.5, floor: v.y + S * 0.36 });
  }
  /** Искры и вспышка от удара. */
  function hit(a, x, y, dir, o) {
    o = o || {};
    a.sparks(x, y, { count: o.count || 16, angle: dir > 0 ? 0 : PI, spread: o.spread || 1.8, colors: o.colors });
    if (o.flash !== false) a.flash('#ffffff', 90, 0.22);
    // удар: стоп-кадр, вспышка жертвы и тряска вдоль удара; сила — от тряски, если не задана
    a.impact(x, y, { power: o.power === undefined ? Math.min(2, (o.shake || 4) / 4.5) : o.power, dir: dir > 0 ? 0 : PI, shake: o.shake || 4, slow: o.slow, target: o.target });
  }
  /** Ломаная молния от (x0,y0) к (x1,y1). */
  function bolt(x0, y0, x1, y1, rough, depth) {
    let pts = [[x0, y0], [x1, y1]];
    for (let k = 0; k < (depth || 5); k++) {
      const out = [pts[0]];
      for (let i = 1; i < pts.length; i++) {
        const p = pts[i - 1], q = pts[i];
        const dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy) || 1;
        const off = (Math.random() - 0.5) * (rough || 0.5) * len;
        out.push([(p[0] + q[0]) / 2 - dy / len * off, (p[1] + q[1]) / 2 + dx / len * off], q);
      }
      pts = out;
    }
    return pts;
  }
  function drawBolt(ctx, path, u, col, k) {
    k = k || 1;
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    for (const [lw, cl] of [[8, rgba(col, 0.3)], [3.5, col], [1.4, '#ffffff']]) {
      ctx.strokeStyle = cl; ctx.lineWidth = lw * u * k;
      ctx.beginPath(); path.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke();
    }
  }
  /** Череп (единичные координаты, центр черепной коробки в (0,0)). */
  function skull(c, r, eye, col) {
    paint(c, col || '#e6dcc4', q => {
      q.moveTo(-r, 0.1 * r); q.arc(0, 0, r, PI * 1.03, -PI * 0.03);
      q.lineTo(r * 0.82, r * 0.6); q.lineTo(r * 0.45, r * 0.68); q.lineTo(r * 0.42, r * 1.0);
      q.lineTo(-r * 0.42, r * 1.0); q.lineTo(-r * 0.45, r * 0.68); q.lineTo(-r * 0.82, r * 0.6); q.closePath();
    }, { lw: Math.min(LW, r * 0.22) });
    c.fillStyle = '#1a1214';
    c.beginPath(); sh.ell(c, -r * 0.38, r * 0.2, r * 0.25, r * 0.22); sh.ell(c, r * 0.38, r * 0.2, r * 0.25, r * 0.22); c.fill();
    c.beginPath(); sh.poly(c, [0, r * 0.42, -r * 0.1, r * 0.6, r * 0.1, r * 0.6]); c.fill();
    if (eye) { glow(c, -r * 0.38, r * 0.2, r * 0.45, eye, 1); glow(c, r * 0.38, r * 0.2, r * 0.45, eye, 1); }
    stroke(c, 'rgba(26,18,20,0.8)', r * 0.08, q => { for (let i = -2; i <= 2; i++) { q.moveTo(i * r * 0.15, r * 0.72); q.lineTo(i * r * 0.15, r * 0.97); } });
    // надбровья, скулы и трещина — на крупном черепе
    const k = Math.max(0, Math.min(1, (ppu(c) * r - 7) / 8));
    if (k) {
      const a0 = c.globalAlpha;
      c.globalAlpha = a0 * k;
      stroke(c, 'rgba(70,50,36,0.4)', r * 0.1, q => { for (const sg of [-1, 1]) { q.moveTo(sg * r * 0.68, -r * 0.06); q.quadraticCurveTo(sg * r * 0.38, -r * 0.16, sg * r * 0.1, -r * 0.03); } });
      stroke(c, 'rgba(70,50,36,0.35)', r * 0.07, q => { for (const sg of [-1, 1]) { q.moveTo(sg * r * 0.8, r * 0.45); q.quadraticCurveTo(sg * r * 0.62, r * 0.6, sg * r * 0.42, r * 0.56); } });
      stroke(c, 'rgba(40,28,22,0.7)', r * 0.05, q => sh.line(q, [r * 0.18, -r * 0.98, r * 0.28, -r * 0.72, r * 0.2, -r * 0.58, r * 0.32, -r * 0.42]));
      c.globalAlpha = a0;
    }
  }
  /** Изогнутый рог: основание (x,y), sg — в какую сторону, k — размер. */
  function horn(c, x, y, sg, k, col) {
    paint(c, col || '#e9dcc0', q => {
      q.moveTo(x, y - 0.028 * k);
      q.quadraticCurveTo(x + sg * 0.12 * k, y - 0.035 * k, x + sg * 0.135 * k, y - 0.16 * k);
      q.quadraticCurveTo(x + sg * 0.08 * k, y - 0.06 * k, x, y + 0.026 * k);
      q.closePath();
    }, { lw: 0.014 });
  }
  /** Частицы-листья / осколки и т.п. */
  function leaves(a, x, y, o) {
    o = o || {};
    return a.burst(x, y, Object.assign({ count: 14, colors: ['#5fae3a', '#86c84e', '#3f8a2a', '#c9b44a'], shape: 'shard', speed: 160, size: 4, life: 1200, gravity: 140, drag: 1.2, spin: 6 }, o));
  }

  /* ------------------------------- Звуки ------------------------------- */
  function defineSounds() {
    const S = LC.Sound;
    if (!S || !S.define) return;
    S.define('arrow', (c, o, p, h) => { h.noise({ filter: 'bandpass', f0: 2600, f1: 700, sweep: 0.2, dur: 0.22, gain: 0.35, q: 3 }); h.tone({ f0: 190, f1: 110, dur: 0.1, gain: 0.25, type: 'triangle' }); });
    S.define('chop', (c, o, p, h) => { h.noise({ f0: 1100, f1: 300, dur: 0.12, gain: 0.8 }); h.tone({ f0: 170, f1: 55, dur: 0.16, gain: 0.5 }); });
    S.define('clang', (c, o, p, h) => { [523, 784, 1245].forEach((f, i) => h.tone({ f0: f, dur: 0.45, gain: 0.07, type: 'triangle', delay: i * 0.005 })); h.noise({ filter: 'highpass', f0: 3000, dur: 0.07, gain: 0.4 }); });
    S.define('growl', (c, o, p, h) => { h.noise({ f0: 260, f1: 160, sweep: 0.6, dur: 0.6, gain: 0.7, attack: 0.08 }); h.tone({ f0: 78, f1: 58, dur: 0.6, gain: 0.16, type: 'sawtooth', attack: 0.06 }); });
    S.define('croak', (c, o, p, h) => { h.tone({ f0: 190, f1: 120, dur: 0.11, gain: 0.14, type: 'square' }); h.tone({ f0: 170, f1: 105, dur: 0.14, gain: 0.14, type: 'square', delay: 0.17 }); });
    S.define('thunder', (c, o, p, h) => { h.noise({ filter: 'highpass', f0: 2200, dur: 0.08, gain: 0.6 }); h.noise({ f0: 900, f1: 60, sweep: 1.3, dur: 1.4, gain: 0.95, attack: 0.02 }); h.tone({ f0: 70, f1: 30, dur: 1.0, gain: 0.5 }); });
    S.define('fire', (c, o, p, h) => { h.noise({ filter: 'bandpass', f0: 700, f1: 1400, sweep: 0.6, dur: 0.7, gain: 0.45, attack: 0.12, q: 0.7 }); for (let i = 0; i < 6; i++) h.noise({ filter: 'highpass', f0: 3000, dur: 0.03, gain: 0.25, delay: Math.random() * 0.6 }); });
    S.define('freeze', (c, o, p, h) => { [1760, 2349, 3136, 3951].forEach((f, i) => h.tone({ f0: f, dur: 0.6, gain: 0.05, type: 'sine', delay: i * 0.05 })); h.noise({ filter: 'highpass', f0: 6000, dur: 0.45, gain: 0.14, attack: 0.05 }); });
    S.define('wail', (c, o, p, h) => { h.tone({ f0: 640, f1: 1100, sweep: 0.7, dur: 0.95, gain: 0.11, attack: 0.15 }); h.tone({ f0: 960, f1: 1480, sweep: 0.7, dur: 0.95, gain: 0.05, attack: 0.15, type: 'triangle' }); h.noise({ filter: 'bandpass', f0: 1500, dur: 0.9, gain: 0.1, q: 3, attack: 0.2 }); });
    S.define('bats', (c, o, p, h) => { for (let i = 0; i < 22; i++) h.noise({ filter: 'bandpass', f0: 1200 + Math.random() * 1600, dur: 0.035, gain: 0.18, q: 2, delay: Math.random() * 0.9 }); for (let i = 0; i < 4; i++) h.tone({ f0: 4200 + Math.random() * 900, dur: 0.04, gain: 0.03, delay: Math.random() * 0.8 }); });
    S.define('crunch', (c, o, p, h) => { h.noise({ filter: 'bandpass', f0: 650, dur: 0.25, gain: 0.7, q: 1 }); for (let i = 0; i < 5; i++) h.noise({ filter: 'bandpass', f0: 1500, dur: 0.03, gain: 0.4, q: 2, delay: Math.random() * 0.2 }); });
    S.define('rattle', (c, o, p, h) => { for (let i = 0; i < 8; i++) h.tone({ f0: 900 + Math.random() * 700, dur: 0.022, gain: 0.08, type: 'square', delay: i * 0.035 + Math.random() * 0.015 }); });
    S.define('bell', (c, o, p, h) => { [880, 1320, 1760, 2640].forEach((f, i) => h.tone({ f0: f, dur: 1.1 - i * 0.15, gain: 0.07 / (i + 1) * 1.5, type: 'sine' })); });
    S.define('crumble', (c, o, p, h) => { for (let i = 0; i < 10; i++) h.noise({ filter: 'bandpass', f0: 500 + Math.random() * 900, dur: 0.05, gain: 0.25, q: 1.5, delay: Math.random() * 0.45 }); });
    S.define('puff', (c, o, p, h) => { h.noise({ f0: 2000, f1: 300, sweep: 0.3, dur: 0.35, gain: 0.55, attack: 0.01 }); });
    S.define('roar', (c, o, p, h) => { h.noise({ f0: 380, f1: 200, sweep: 0.8, dur: 0.85, gain: 0.8, attack: 0.08 }); h.tone({ f0: 115, f1: 70, sweep: 0.8, dur: 0.85, gain: 0.22, type: 'sawtooth', attack: 0.05 }); });
  }

  const K = {
    bevel: true,   // кромки света и тени у деталей (выключите для плоской заливки)
    puppets: true, // кукольная анимация: юниты с rig двигают руками, ногами и головой
    OUT, LW, PI, tone, rgba, sh, paint, stroke, limb, glow, blush, part, W, base,
    mat, MATS, MATV, matCtx, drawUnitMat, vis, ppu, olw, rng, rivet, hem, masonry,
    factions, faction, makeSet, drawUnit, drawFallenUnit, wrap,
    at, puppet, unpuppet, brace, pose, wield, Puppet, PAD,
    bare, attach, world, local, tip, aim, face, faceDir, unface, stand, walk, finish, dirSign,
    dust, knockBack, launch, ash, hit, leaves, bolt, drawBolt, skull, horn
  };
  LC.Fantasy = K;
  // материалы оружия и деталей по умолчанию; контур — тушь
  mat(OUT, 'ink');
  mat(['#dde3ea', '#b8bec6', '#c9d0d8', '#cfd5dc', '#d5dbe2', '#e3e9f0', '#a9aeb3', '#b0b5bb'], 'metal');
  mat(['#d4a63a', '#e0b040', '#d8b24a'], 'metal');
  mat(['#5a391d', '#4a3020'], 'leather');
  mat(['#6a4424', '#7a5532', '#8a6236', '#9a6c3c'], 'wood');
  defineSounds();
})(typeof window !== 'undefined' ? window : globalThis);
