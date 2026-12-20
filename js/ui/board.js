/* ==========================================================================
 *  Доска на Canvas: отрисовка, выделения, стрелки, перетаскивание,
 *  цикл анимации сцен.
 * ========================================================================== */
(function (root) {
  'use strict';
  const LC = root.LC;

  // texture: wood — паркет, stone — плиты, marble — мрамор, plain — гладкая, snow — снег и лёд
  // weather: 'snow' — над доской идёт снег (тема набора; см. js/ui/weather.js)
  // frameTexture: 'sand' — рамка объёмной доски засыпана песком
  // fxGlow: 0…1 — насколько светят обычные светлые частицы (белый снег на белой доске не должен сиять; по умолчанию 1)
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

  /* ---------------- Читаемые подписи координат (контраст WCAG) ---------------- */
  const COORD_CONTRAST = 5;     // норма WCAG AA для мелкого текста — 4.5:1; запас на сглаживание краёв букв
  const isHex = h => /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.test(String(h));
  /** Относительная яркость цвета по WCAG. */
  function luminance(h) {
    const k = [0.2126, 0.7152, 0.0722];
    return rgbOf(h).reduce((s, v, i) => { v /= 255; return s + k[i] * (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)); }, 0);
  }
  function contrast(a, b) {
    const x = luminance(a), y = luminance(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  }
  /** Как shade, но без прозрачности и в виде '#rrggbb': k > 0 — к белому, k < 0 — к чёрному. */
  function toward(h, k) {
    return '#' + rgbOf(h).map(v => Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k)).toString(16).padStart(2, '0')).join('');
  }
  /** Наименьший сдвиг цвета h к белому (dir = 1) или чёрному (dir = -1), после которого ok(цвет) верно; null — недостижимо. */
  function reach(h, dir, ok) {
    if (!ok(toward(h, dir))) return null;
    let lo = 0, hi = 1;
    for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (ok(toward(h, dir * m))) hi = m; else lo = m; }
    return toward(h, dir * hi);
  }
  /** Цвет подписи: цвет темы fg, если он читается на всём фоне под ней (от тёмного места lo до светлого hi),
   *  иначе ближайший к нему оттенок, который читается (контраст не ниже COORD_CONTRAST и с самым неудобным местом фона).
   *  Если светлой подписи нормы не набрать (фон средней яркости), подпись темнеет в тон фона. Если не набрать
   *  ни так, ни так (в углах, где фон под буквой переходит от тёмного к среднему), — чёрная или белая, что контрастнее. */
  function legible(fg, lo, hi) {
    if (!isHex(fg)) return fg;   // цвет не в виде #rrggbb (свой набор) — как есть
    const okLight = c => luminance(c) > luminance(hi) && contrast(c, hi) >= COORD_CONTRAST;
    const okDark = c => luminance(c) < luminance(lo) && contrast(c, lo) >= COORD_CONTRAST;
    const light = luminance(fg) * 2 >= luminance(lo) + luminance(hi);
    if (light ? okLight(fg) : okDark(fg)) return fg;
    return (light ? reach(fg, 1, okLight) || reach(lo, -1, okDark) : reach(fg, -1, okDark) || reach(hi, 1, okLight)) ||
      (contrast('#000000', lo) >= contrast('#ffffff', hi) ? '#000000' : '#ffffff');
  }
  /** Цвета подписей для готового фона доски (канвас boardBackground): каждая подпись — по тому, что под ней на самом деле.
   *  Подписи стоят у края, где клетку затемняют виньетка и тень рамки, и фон под одной буквой меняется, поэтому
   *  берутся почти самое тёмное и почти самое светлое место под буквой (10% крайних точек — прожилки и т. п. — не в счёт).
   *  [0..7] — буквы в нижнем ряду слева направо, [8..15] — цифры в левом столбце сверху вниз. Считается один раз на фон. */
  function coordColors(bgc, th) {
    if (bgc._coords) return bgc._coords;
    const px = bgc.width, s = px / 8, g = bgc.getContext('2d');
    const hex = (d, p) => '#' + [d[p], d[p + 1], d[p + 2]].map(v => v.toString(16).padStart(2, '0')).join('');
    const under = (x, y, light) => {
      const fg = light ? th.coordLight : th.coordDark, sq = light ? th.light : th.dark;
      let lo = sq, hi = sq;
      try {
        const d = g.getImageData(Math.round(x), Math.round(y), Math.max(1, Math.round(s * 0.14)), Math.max(1, Math.round(s * 0.16))).data;
        const px4 = [];
        for (let p = 0; p < d.length; p += 4) px4.push([luminance(hex(d, p)), p]);
        px4.sort((a, b) => a[0] - b[0]);
        lo = hex(d, px4[Math.floor(px4.length * 0.1)][1]);
        hi = hex(d, px4[Math.min(px4.length - 1, Math.floor(px4.length * 0.9))][1]);
      } catch (e) { /* фон недоступен — считаем по цвету клетки */ }
      return isHex(sq) ? legible(fg, lo, hi) : fg;
    };
    const out = [];
    // нижний ряд: буква прижата к правому нижнему углу клетки; светлые клетки — нечётные
    for (let i = 0; i < 8; i++) out.push(under((i + 1) * s - s * 0.19, px - s * 0.19, i % 2 === 1));
    // левый столбец: цифра у левого верхнего угла клетки; светлые клетки — чётные
    for (let i = 0; i < 8; i++) out.push(under(s * 0.05, i * s + s * 0.04, i % 2 === 0));
    return (bgc._coords = out);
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
    /** Снег и лёд: светлые клетки — пушистый снег с искорками, тёмные — голубой лёд с изморозью и трещинками. */
    snow(g, x, y, s, col, light, R) {
      g.fillStyle = col; g.fillRect(x, y, s, s);
      const blob = (cx, cy, r, c0) => {
        const rg = g.createRadialGradient(cx, cy, 0, cx, cy, r);
        rg.addColorStop(0, c0); rg.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = rg; g.fillRect(x, y, s, s);
      };
      if (light) {
        // сугробы: мягкие пятна светлее и в синеву
        for (let i = 0; i < 7; i++) blob(x + R() * s, y + R() * s, s * (0.18 + R() * 0.35), R() < 0.55 ? 'rgba(255,255,255,0.6)' : 'rgba(140,178,224,0.2)');
        for (let i = 0; i < 26; i++) {
          g.fillStyle = R() < 0.75 ? 'rgba(255,255,255,0.95)' : 'rgba(130,180,250,0.6)';
          g.beginPath(); g.arc(x + R() * s, y + R() * s, Math.max(0.4, s * (0.004 + R() * 0.006)), 0, Math.PI * 2); g.fill();
        }
        return;
      }
      // лёд: светлые разводы, изморозь у краёв, трещинки и блик
      for (let i = 0; i < 5; i++) blob(x + R() * s, y + R() * s, s * (0.2 + R() * 0.4), R() < 0.6 ? 'rgba(235,248,255,0.28)' : 'rgba(40,90,140,0.16)');
      const fr = s * 0.16;
      [[x, y, x + fr, y], [x + s, y, x + s - fr, y], [x, y, x, y + fr], [x, y + s, x, y + s - fr]].forEach(([x0, y0, x1, y1]) => {
        const eg = g.createLinearGradient(x0, y0, x1, y1);
        eg.addColorStop(0, 'rgba(255,255,255,0.32)'); eg.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = eg; g.fillRect(x, y, s, s);
      });
      if (R() < 0.65) {
        g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = Math.max(0.6, s * 0.007); g.lineCap = 'round';
        g.beginPath();
        let px = x + s * (0.15 + R() * 0.7), py = y + s * (0.1 + R() * 0.3);
        g.moveTo(px, py);
        for (let k = 0; k < 5; k++) {
          px += (R() - 0.5) * s * 0.3; py += s * (0.08 + R() * 0.1);
          g.lineTo(px, py);
          if (R() < 0.4) { g.lineTo(px + (R() - 0.5) * s * 0.2, py + s * 0.06); g.moveTo(px, py); }
        }
        g.stroke();
      }
      const sh = g.createLinearGradient(x, y, x + s, y + s);
      sh.addColorStop(0, 'rgba(255,255,255,0.18)'); sh.addColorStop(0.5, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,30,60,0.07)');
      g.fillStyle = sh; g.fillRect(x, y, s, s);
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
    // тёплое пятно от общего света (сверху-слева) и затенение к краям
    const L = g.createRadialGradient(px * 0.28, px * 0.2, 0, px * 0.28, px * 0.2, px * 0.95);
    L.addColorStop(0, 'rgba(255,244,218,0.2)'); L.addColorStop(0.45, 'rgba(255,244,218,0.07)'); L.addColorStop(1, 'rgba(255,244,218,0)');
    g.fillStyle = L; g.fillRect(0, 0, px, px);
    const V = g.createRadialGradient(px * 0.45, px * 0.42, px * 0.3, px / 2, px / 2, px * 0.8);
    V.addColorStop(0, 'rgba(0,0,0,0)'); V.addColorStop(1, 'rgba(0,0,0,0.36)');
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
  /* ---- объёмный вид (2.5D) ---- */
  const GROUND = 0.38;                   // фигура стоит ниже центра клетки на эту долю клетки
  const TILT = { p: 0.36, c: 0.8 };      // p — насколько дальний край меньше ближнего, c — сжатие пола по высоте
  const TILT_CAM = { p: 0.5, c: 0.68 };  // во время боя камера опускается ниже
  const FRAME = 0.32;                    // ширина рамки вокруг доски, клетки
  const SLAB = 0.24;                     // толщина доски (видимый торец), клетки
  const FIG = 1.25;                      // фигуры в объёме крупнее клетки: голова заходит на клетку позади

  /* ---- Общий свет: сверху-слева и чуть спереди ---- */
  // Тень фигуры ложится на доску вправо и назад: kx — наклон, sy — длина (доля высоты фигуры), alpha — плотность
  const SHADOW = { flat: { kx: 0.95, sy: 0.3, alpha: 0.3 }, tilt: { kx: 0.85, sy: 0.5, alpha: 0.34 } };
  const PIECE_FOOT = 0.4;                // опора фигуры ниже центра её картинки, доля клетки
  // блеск доски (сила отражений фигур в объёмном виде) по текстуре; тема может задать свой: gloss
  const GLOSS = { marble: 0.3, plain: 0.2, wood: 0.15, stone: 0.06, snow: 0.22 };

  /** Мягкий чёрный силуэт картинки (уменьшен — при растягивании края размываются).
   *  live — картинка меняется каждый кадр (кукла): силуэт перерисовывается. */
  const silCache = new WeakMap();
  function silhouette(img, live) {
    let c = silCache.get(img);
    if (c && !live) return c;
    const w = Math.max(4, Math.round(img.width / 6)), h = Math.max(4, Math.round(img.height / 6));
    if (!c) { c = document.createElement('canvas'); silCache.set(img, c); }
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.globalCompositeOperation = 'copy';
    g.drawImage(img, 0, 0, w, h);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'source-over';
    return c;
  }
  /** Отражение для блестящей доски: картинка, которая гаснет от опоры вверх (переворачивается при рисовании).
   *  ext — во сколько раз картинка больше клетки. */
  const reflCache = new WeakMap();
  function reflection(img, ext, live) {
    let c = reflCache.get(img);
    if (c && !live) return c;
    const w = Math.max(4, Math.round(img.width / 2)), h = Math.max(4, Math.round(img.height / 2));
    if (!c) { c = document.createElement('canvas'); reflCache.set(img, c); }
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const g = c.getContext('2d');
    g.globalCompositeOperation = 'copy';
    g.drawImage(img, 0, 0, w, h);
    const yg = h * (0.5 + GROUND / ext), fade = h * 0.6 / ext;
    const m = g.createLinearGradient(0, yg, 0, yg - fade);
    m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalCompositeOperation = 'destination-in';
    g.fillStyle = m; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'source-over';
    return c;
  }
  /** Ореол яркого слоя (bloom): уменьшенные копии src кладутся поверх с режимом 'lighter'. */
  let haloBufs = null;
  function halo(ctx, src, w, h, dx, dy, dw, dh, power) {
    if (!haloBufs) haloBufs = [0, 1].map(() => { const c = document.createElement('canvas'); return { c, g: c.getContext('2d') }; });
    const [A, B] = haloBufs;
    const w1 = Math.max(1, Math.ceil(w / 4)), h1 = Math.max(1, Math.ceil(h / 4));
    const w2 = Math.max(1, Math.ceil(w1 / 3)), h2 = Math.max(1, Math.ceil(h1 / 3));
    for (const [Q, qw, qh] of [[A, w1, h1], [B, w2, h2]]) {
      if (Q.c.width < qw || Q.c.height < qh) { Q.c.width = Math.max(Q.c.width, qw); Q.c.height = Math.max(Q.c.height, qh); }
      Q.g.setTransform(1, 0, 0, 1, 0, 0);
      Q.g.globalCompositeOperation = 'copy';
      Q.g.imageSmoothingQuality = 'high';
    }
    A.g.drawImage(src, 0, 0, w, h, 0, 0, w1, h1);
    B.g.drawImage(A.c, 0, 0, w1, h1, 0, 0, w2, h2);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.imageSmoothingQuality = 'high';
    ctx.globalAlpha = 0.85 * (power || 1); ctx.drawImage(A.c, 0, 0, w1, h1, dx, dy, dw, dh);
    ctx.globalAlpha = 0.75 * (power || 1); ctx.drawImage(B.c, 0, 0, w2, h2, dx, dy, dw, dh);
    ctx.restore();
  }

  const HL = {
    last: 'rgba(255, 208, 60, 0.36)', sel: 'rgba(255, 208, 60, 0.62)', dot: 'rgba(10, 10, 10, 0.24)',
    check: 'rgba(235, 30, 30, 0.85)', good: 'rgba(60, 200, 90, 0.5)', bad: 'rgba(230, 50, 50, 0.5)', arrow: 'rgba(40, 170, 80, 0.8)',
    // ходы заранее — синим, ходы фигур соперника — красным
    pre: 'rgba(60, 120, 235, 0.42)', preSel: 'rgba(60, 120, 235, 0.62)', preDot: 'rgba(25, 70, 190, 0.5)',
    foeSel: 'rgba(230, 60, 50, 0.5)', foeDot: 'rgba(200, 30, 30, 0.45)'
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
      this.tmode = 'move';       // что за ходы подсвечены: move — свои, pre — заранее, own — свои для справки, foe — соперника
      this.premoves = [];        // ходы, назначенные заранее: [{ from, to, promo }]
      this.checkSq = -1;
      this.arrows = [];
      this.marks = new Map();
      this.fallen = -1;          // клетка короля, получившего мат: он лежит
      this.fallenSide = 0;       // куда лежит: +1 — к вертикали h, −1 — к a (0 — по цвету: белые к a, чёрные к h)
      this.scenes = [];
      this.cinema = true;        // режиссура боя: камера, затемнение, стоп-кадры
      // свет и эффекты: тени фигур, отражения в блестящей доске (2.5D), ореол ярких частиц, дымка вдали (2.5D)
      // normals — рельеф фигур и доски (только WebGL)
      // lights — светящиеся детали фигур светят вокруг (сумерки и ночь), flicker — огонь мерцает (только WebGL)
      this.fx = { shadows: true, reflections: true, bloom: true, haze: true, normals: true, lights: true, flicker: true };
      this.lightMode = 'auto';
      this.cam = { x: 0, y: 0, z: 1, dim: 0, dx: 0, dy: 0, dr: 0, tilt: 0 };
      this.tilt = false;         // объёмный вид (2.5D)
      this._T0 = null;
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
      // в объёмном виде холст шире, чем высота; плоская доска внутри — всё так же size × size
      const H = this.tilt ? Math.floor(this.canvas.clientHeight || size) : size;
      const dpr = root.devicePixelRatio || 1;
      if (size === this.size && H === this.H && dpr === this.dpr && this.canvas.width === Math.round(size * dpr) && this.canvas.height === Math.round(H * dpr)) return;
      this.dpr = dpr;
      this.size = size;
      this.W = size; this.H = H;
      this.sq = size / 8;
      this.canvas.width = Math.round(size * dpr);
      this.canvas.height = Math.round(H * dpr);
      if (this.cam.z === 1) { this.cam.x = size / 2; this.cam.y = size / 2; }
      this._fit();
      this.render();
    }

    setBoard(src) {
      if (src instanceof LC.Position) this.board.set(src.board);
      else this.board.set(src);
      this.requestRender();
    }

    /** Во сколько раз картинки фигур подробнее клетки: при наезде камеры нужно больше точек,
     *  в объёме ближние фигуры тоже крупнее клетки. */
    get res() {
      let r = this.cam.z > 1.02 ? 1.6 : 1;
      if (this.tilt && this._T0) r *= Math.max(1, Math.round(this._T0.G * FIG * 8) / 8);
      return r;
    }
    pieceImage(type, color) {
      return LC.Sets.image(LC.Sets.current(), color, type, Math.round(this.sq * this.dpr * this.res));
    }
    /** Король после мата, нарисованный набором по-своему, или null (см. LC.Sets.fallenImage). */
    fallenPiece(type, color) {
      return LC.Sets.fallenImage ? LC.Sets.fallenImage(LC.Sets.current(), color, type, Math.round(this.sq * this.dpr * this.res)) : null;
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

    clearSelection() { this.selected = -1; this.targets = []; this.tmode = 'move'; this.requestRender(); }

    /** Доска, как её видит игрок: с ходами, назначенными заранее. Пока идёт анимация, фигуры стоят как есть,
     *  а ходы заранее видны только подсветкой клеток. */
    display() {
      if (!this.premoves.length || this.isAnimating()) return this.board;
      let b = this.board;
      for (const pm of this.premoves) b = LC.Premove.apply(b, pm);
      return b;
    }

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

    /* ----------------------------- Отрисовка: WebGL или Canvas ----------------------------- */
    /** mode: 'webgl' — свет, тени и эффекты на видеокарте (если браузер умеет), 'canvas' — Canvas 2D. */
    setRenderer(mode) {
      const want = mode !== 'canvas' && !!LC.GLRenderer && !this._glFailed;
      if (want && !this.gl) {
        try { this.gl = new LC.GLRenderer(this); }
        catch (e) { console.warn('WebGL недоступен, доска рисуется через Canvas 2D:', e.message || e); this.gl = null; this._glFailed = true; }
      } else if (!want && this.gl) this._dropGL(true);
      this.requestRender();
    }
    /** Освещение (только WebGL): 'auto' — по теме доски (ночная — ночь), 'day', 'dusk' или 'night'. */
    setLight(mode) { this.lightMode = mode || 'auto'; this.requestRender(); }
    get lightMood() { const m = this.lightMode || 'auto'; return m === 'auto' ? (this.themeId === 'night' ? 'night' : 'day') : m; }
    /** Сейчас рисует: 'webgl' или 'canvas'. */
    get renderer() { return this.gl ? 'webgl' : 'canvas'; }
    _dropGL(byUser) {
      if (!this.gl) return;
      try { this.gl.destroy(); } catch (e) { /* уже потерян */ }
      this.gl = null;
      if (!byUser) this._glFailed = true;
    }
    /** Ударная волна от удара в точке доски (только WebGL). */
    shockwave(x, y, power) {
      if (!this.gl) return;
      this.gl.wave(x, y, power);
      this._loop();
    }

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
        // кадр, который следит за боем, пересчитывается каждый кадр
        if (!sc.finished && sc.focus) return (sc.focus.track && sc.focus.track()) || sc.focus;
      }
      return null;
    }
    /** Холст размером с экран для ярких частиц (ореол в плоском виде). */
    _glowLayer() {
      let G = this._glow;
      if (!G) { const c = document.createElement('canvas'); G = this._glow = { c, g: c.getContext('2d') }; }
      if (G.c.width !== this.canvas.width || G.c.height !== this.canvas.height) { G.c.width = this.canvas.width; G.c.height = this.canvas.height; }
      G.g.setTransform(1, 0, 0, 1, 0, 0);
      G.g.globalAlpha = 1; G.g.globalCompositeOperation = 'source-over';
      G.g.clearRect(0, 0, G.c.width, G.c.height);
      return G;
    }
    /** Плавно ведёт камеру к цели; true — камера в покое на всей доске. */
    _camStep(dt) {
      const c = this.cam, f = this._camTarget(), h = this.size / 2;
      const k = 1 - Math.exp(-dt / (f ? 150 : 200));
      const tf = f && this.tilt && f.box ? this._tiltFocus(f) : f;
      const tz = f ? tf.z : 1, tx = f ? tf.x : h, ty = f ? tf.y : h;
      c.z += (tz - c.z) * k; c.x += (tx - c.x) * k; c.y += (ty - c.y) * k;
      c.dim += ((f ? 1 : 0) - c.dim) * k;
      c.tilt += ((f && this.tilt ? 1 : 0) - c.tilt) * k;
      if (f) {
        if (c.dim < 0.05) { c.dx = f.dc.x; c.dy = f.dc.y; c.dr = f.dc.r; }
        else { c.dx += (f.dc.x - c.dx) * k; c.dy += (f.dc.y - c.dy) * k; c.dr += (f.dc.r - c.dr) * k; }
      }
      this.camPunch = this.camPunch > 0.001 ? this.camPunch * Math.exp(-dt / 90) : 0;
      if (!f && Math.abs(c.z - 1) < 0.002 && Math.abs(c.x - h) < 0.5 && Math.abs(c.y - h) < 0.5 && c.dim < 0.01 && c.tilt < 0.01 && !this.camPunch) {
        c.z = 1; c.x = h; c.y = h; c.dim = 0; c.tilt = 0;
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
        if (this.scenes.length || !rest || this.decals.length || (this.gl && this.gl.busy())) requestAnimationFrame(step);
        else this.running = false;
      };
      requestAnimationFrame(step);
    }

    requestRender() {
      if (this.running || this.pending) return;
      this.pending = true;
      requestAnimationFrame(() => this.render());
    }

    /* ---------------------- Объёмный вид (2.5D) ---------------------- */
    /*
     * Доска лежит в перспективе: дальний край меньше ближнего, пол сжат по высоте.
     * Всё, что лежит на полу (клетки, подсветка, следы) и все эффекты рисуются как раньше
     * в плоских координатах доски на внутренний холст, который потом переносится на экран
     * полосками с перспективой. Фигуры и спрайты рисуются отдельно: каждая стоит
     * вертикально на своей опоре и уменьшается с удалением (не сплющивается).
     */
    setTilt(on) {
      on = !!on;
      if (this.tilt === on) return;
      this.tilt = on;
      if (this.canvas.parentElement) this.canvas.parentElement.classList.toggle('tilt', on);
      if (root.document) root.document.body.classList.toggle('view3d', on);
      this.resize();
      this._fit();
      this.requestRender();
      // пол для наезда камеры — заранее, чтобы первое взятие не запнулось
      if (on) setTimeout(() => { if (this.tilt) this._bgImage(this.theme, Math.round(this.size * this.dpr * 2)); }, 600);
    }
    /** Подобрать масштаб и положение доски в перспективе под размер холста. */
    _fit() {
      const n = this.size, S = this.sq, F = S * FRAME;
      this._T = { p: TILT.p, c: TILT.c, G: 1, Xc: 0, Yn: 0, n };
      const near = n + F;
      const w = (n + 2 * F) / this._q(near);
      const yb = this.proj(0, near).y + S * SLAB * this._fs(near) + S * 0.12;
      const g = S * (0.5 + GROUND);
      const yt = Math.min(this.proj(0, -F).y, this.proj(0, g).y - S * 1.02 * this.bscale(g));
      const span = yb - yt;
      const W = this.W || n, H = this.H || n;
      const G = Math.min(0.97 * W / w, 0.96 * H / span);
      this._T0 = { G, Xc: W / 2, Yn: (H - span * G) / 2 - yt * G };
      this._tparams();
    }
    /** Текущие параметры перспективы: во время боя камера опускается ниже. */
    _tparams() {
      if (!this._T0) this._fit();
      const t = this.cam.tilt || 0, T0 = this._T0;
      this._T = { p: TILT.p + (TILT_CAM.p - TILT.p) * t, c: TILT.c + (TILT_CAM.c - TILT.c) * t, G: T0.G, Xc: T0.Xc, Yn: T0.Yn, n: this.size };
    }
    /** Во сколько раз точка на строке y дальше ближнего края. */
    _q(y) { const T = this._T; return Math.max(0.05, 1 + T.p * (1 - y / T.n)); }
    /** Точка пола (координаты плоской доски) → экран (без камеры). */
    proj(x, y) {
      const T = this._T, q = this._q(y);
      return { x: T.Xc + T.G * (x - T.n / 2) / q, y: T.Yn - T.G * T.c * T.n * (1 - 1 / q) / T.p };
    }
    /** Масштаб пола на строке y: точек экрана на единицу доски (без камеры). */
    _fs(y) { return this._T.G / this._q(y); }
    /** Масштаб фигуры, стоящей на строке y: в объёме фигуры в FIG раз крупнее клетки. */
    bscale(y) { return this._fs(y) * FIG; }
    unprojY(Y) {
      const T = this._T;
      const iq = Math.max(0.03, 1 - (T.Yn - Y) * T.p / (T.G * T.c * T.n));
      return T.n * (1 - (1 / iq - 1) / T.p);
    }
    /** Экран (без камеры) → точка пола. */
    unproj(X, Y) {
      const T = this._T, y = this.unprojY(Y);
      return { x: T.n / 2 + (X - T.Xc) * this._q(y) / T.G, y };
    }
    _ground(s) { return { x: s.x + (s.ox || 0), y: s.y + GROUND * this.sq }; }
    /** Точка, нарисованная вместе со спрайтом s → точка доски, которая в объёме окажется там же. */
    lift(s, x, y) {
      if (!this.tilt) return { x, y };
      const gp = this._ground(s), g = this.proj(gp.x, gp.y), K = this.bscale(gp.y);
      return this.unproj(g.x + K * (x - gp.x), g.y + K * (y - gp.y));
    }
    /** Обратно к lift: точка доски → в систему спрайта s. */
    unlift(s, x, y) {
      if (!this.tilt) return { x, y };
      const gp = this._ground(s), g = this.proj(gp.x, gp.y), K = this.bscale(gp.y), p = this.proj(x, y);
      return { x: gp.x + (p.x - g.x) / K, y: gp.y + (p.y - g.y) / K };
    }
    /** Опора спрайта: осколки и частицы с такой опорой рисуются в объёме вместе с ним. */
    anchor(s) { return this.tilt ? this._ground(s) : null; }

    /** Наезд камеры в объёме: место боя (рамка в координатах доски) должно заполнить кадр. */
    _tiltFocus(f) {
      const [x0, y0, x1, y1] = f.box, S = this.sq;
      // опоры фигур — у нижнего края рамки, головы — над дальними опорами на высоту фигуры
      const yf = y0 + S * 1.5, yn = y1 - S * 0.35;
      const a = this.proj(x0, yn), b = this.proj(x1, yn), c = this.proj(x0, yf), d = this.proj(x1, yf);
      const top = Math.min(c.y, d.y) - S * 1.1 * this.bscale(yf), bot = Math.max(a.y, b.y);
      const l = Math.min(a.x, c.x), r = Math.max(b.x, d.x);
      let z = Math.min(f.zmax * 1.45, this.W / (r - l), this.H / (bot - top));
      if (z < 1.12) z = 1;
      const m = this.unproj((l + r) / 2, (top + bot) / 2);
      return { z, x: m.x, y: m.y };
    }
    /** Видимая на экране часть плоской доски и сколько точек холста нужно на единицу доски. */
    _visible() {
      const tc = this._tc, n = this.size, S = this.sq, T = this._T, dpr = this.dpr;
      const X0 = -tc.ox / tc.z, X1 = (this.W - tc.ox) / tc.z, Y0 = -tc.oy / tc.z, Y1 = (this.H - tc.oy) / tc.z;
      const y0 = Math.max(-S * 3, this.unprojY(Y0) - S * 0.1), y1 = Math.min(n + S * 1.2, this.unprojY(Y1) + S * 0.1);
      let x0 = Infinity, x1 = -Infinity;
      for (const y of [y0, y1]) {
        const q = this._q(y);
        for (const X of [X0, X1]) { const x = n / 2 + (X - T.Xc) * q / T.G; x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
      }
      x0 = Math.max(-S * 1.6, x0 - S * 0.1); x1 = Math.min(n + S * 1.6, x1 + S * 0.1);
      if (!(x1 > x0 && y1 > y0)) return null;
      // чётко у ближнего края видимой части; холст не больше 4096 точек
      let r = dpr * tc.z * T.G / this._q(y1);
      r = Math.min(r, 4096 / (x1 - x0), 4096 / (y1 - y0));
      return { x0, y0, x1, y1, r };
    }
    /** Внутренний холст для видимой части плоской доски (растёт, но не сжимается). */
    _flat(name, V) {
      const w = Math.ceil((V.x1 - V.x0) * V.r), h = Math.ceil((V.y1 - V.y0) * V.r);
      const fl = this._flats || (this._flats = {});
      let F = fl[name];
      if (!F) { const c = document.createElement('canvas'); F = fl[name] = { c, g: c.getContext('2d') }; }
      if (F.c.width < w || F.c.height < h) {
        F.c.width = Math.max(F.c.width, Math.ceil(w / 128) * 128);
        F.c.height = Math.max(F.c.height, Math.ceil(h / 128) * 128);
      }
      F.V = V; F.w = w; F.h = h;
      const g = F.g;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      g.clearRect(0, 0, w + 2, h + 2);
      g.setTransform(V.r, 0, 0, V.r, -V.x0 * V.r, -V.y0 * V.r);
      return F;
    }
    /** Перенести внутренний холст на экран полосками по одной точке экрана. */
    _warp(ctx, F, op) {
      const n = this.size, dpr = this.dpr, tc = this._tc, V = F.V, r = V.r, src = F.c, T = this._T;
      const top = this.proj(0, V.y0).y, bot = this.proj(0, V.y1).y;
      const j0 = Math.max(0, Math.floor((top * tc.z + tc.oy) * dpr));
      const j1 = Math.min(this.canvas.height, Math.ceil((bot * tc.z + tc.oy) * dpr));
      if (j1 <= j0) return;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = op || 'source-over';
      const W = F.w, H = F.h, xl0 = V.x0 - n / 2, xr0 = V.x1 - n / 2;
      let ya = this.unprojY((j0 / dpr - tc.oy) / tc.z);
      for (let j = j0; j < j1; j++) {
        const yb = this.unprojY(((j + 1) / dpr - tc.oy) / tc.z);
        let sy = (ya - V.y0) * r, sh = (yb - ya) * r;
        if (sy < 0) { sh += sy; sy = 0; }
        if (sy + sh > H) sh = H - sy;
        if (sh > 0.01) {
          const q = this._q((ya + yb) / 2);
          const xl = ((T.Xc + T.G * xl0 / q) * tc.z + tc.ox) * dpr, xr = ((T.Xc + T.G * xr0 / q) * tc.z + tc.ox) * dpr;
          ctx.drawImage(src, 0, sy, W, sh, xl, j, xr - xl, 1);
        }
        ya = yb;
      }
      ctx.restore();
    }
    /** Рамка вокруг доски (рисуется на полу, в плоских координатах). */
    _frameFlat(g, th) {
      const S = this.sq, n = this.size, F = S * FRAME;
      const lg = g.createLinearGradient(-F, -F, n + F, n + F);
      lg.addColorStop(0, shade(th.frame, 0.34)); lg.addColorStop(0.3, shade(th.frame, 0.1));
      lg.addColorStop(0.65, th.frame); lg.addColorStop(1, shade(th.frame, -0.3));
      g.fillStyle = lg; g.fillRect(-F, -F, n + 2 * F, n + 2 * F);
      if (th.frameTexture === 'sand') {
        // песок дорог в рисовании, а холст в объёме перерисовывается каждый кадр — держим готовую картинку
        // (размер — от плотности экрана, не от масштаба: он меняется с наездом камеры)
        const w = Math.min(2048, Math.ceil((n + 2 * F) * this.dpr * 2)), key = w + '|' + S;
        let c = this._sandFrame;
        if (!c || c.key !== key) {
          const cv = document.createElement('canvas'); cv.width = cv.height = w;
          const q = cv.getContext('2d'); q.scale(w / (n + 2 * F), w / (n + 2 * F)); q.translate(F, F);
          this._frameSand(q, F, S, n);
          c = this._sandFrame = { key, cv };
        }
        g.drawImage(c.cv, -F, -F, n + 2 * F, n + 2 * F);
      }
      const e = S * 0.03;
      g.strokeStyle = shade(th.frame, 0.5, 0.55); g.lineWidth = e;
      g.strokeRect(-F + e / 2, -F + e / 2, n + 2 * F - e, n + 2 * F - e);
      g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = S * 0.05;
      g.strokeRect(-S * 0.025, -S * 0.025, n + S * 0.05, n + S * 0.05);
    }
    /** Песок на рамке: рябь от ветра и песчинки. */
    _frameSand(g, F, S, n) {
      let seed = 4711;
      const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      g.save();
      g.beginPath(); g.rect(-F, -F, n + 2 * F, n + 2 * F); g.rect(0, 0, n, n); g.clip('evenodd');
      g.lineCap = 'round';
      for (const [off, col] of [[0, 'rgba(112,74,24,0.3)'], [-S * 0.018, 'rgba(255,240,200,0.4)']]) {
        g.strokeStyle = col; g.lineWidth = S * 0.018;
        g.beginPath();
        for (let d = -n; d < n * 2; d += S * 0.2) {
          for (let t = -F; t <= n + F; t += S * 0.14) {
            const x = t, y = d + t * 0.35 + Math.sin(t / S * 2.3 + d / S) * S * 0.05 + off;
            t === -F ? g.moveTo(x, y) : g.lineTo(x, y);
          }
        }
        g.stroke();
      }
      for (let i = 0; i < 900; i++) {
        const v = R() < 0.5 ? -F * R() : n + F * R(), along = R() * (n + 2 * F) - F, k = S * (0.006 + R() * 0.007);
        g.fillStyle = R() < 0.5 ? 'rgba(255,244,212,0.5)' : 'rgba(104,68,22,0.38)';
        if (i % 2) g.fillRect(along, v, k, k); else g.fillRect(v, along, k, k);
      }
      g.restore();
    }
    /** Торец доски и её тень на столе (экранные координаты без камеры). */
    _slab(ctx, th) {
      const S = this.sq, n = this.size, F = S * FRAME, tc = this._tc;
      const a = this.proj(-F, -F), b = this.proj(n + F, -F), c = this.proj(n + F, n + F), d = this.proj(-F, n + F);
      const T = S * SLAB * this._fs(n + F);
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.6)';
      ctx.shadowBlur = S * 0.45 * this.dpr * tc.z;
      ctx.shadowOffsetY = S * 0.2 * this.dpr * tc.z;
      ctx.fillStyle = shade(th.frame, -0.5);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y + T); ctx.lineTo(d.x, d.y + T); ctx.closePath(); ctx.fill();
      ctx.restore();
      const g = ctx.createLinearGradient(0, d.y, 0, d.y + T);
      g.addColorStop(0, shade(th.frame, 0.25)); g.addColorStop(0.12, shade(th.frame, -0.05)); g.addColorStop(1, shade(th.frame, -0.6));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(d.x, d.y - 1); ctx.lineTo(c.x, c.y - 1); ctx.lineTo(c.x, c.y + T); ctx.lineTo(d.x, d.y + T); ctx.closePath(); ctx.fill();
    }

    /* --------------------------- Отрисовка --------------------------- */
    _shake() {
      let sh = null;
      for (const sc of this.scenes) { const o = sc.shakeOffset(); if (o) sh = o; }
      return sh;
    }
    _bgImage(th, px) {
      // кэш на два размера: обычный и для наезда камеры
      const bgKey = [th.light, th.dark, th.texture, px].join('|');
      const bc = this._bgs || (this._bgs = new Map());
      let bg = bc.get(bgKey);
      if (!bg) {
        bg = boardBackground(th, px);
        if (bc.size > 3) bc.delete(bc.keys().next().value);
        bc.set(bgKey, bg);
      }
      this._bg = bg;
      if (th.frame !== this._frame && this.canvas.parentElement) {
        this._frame = th.frame;
        this.canvas.parentElement.style.setProperty('--frame', th.frame);
      }
      return this._bg;
    }
    /** Пол: клетки, подсветка, координаты, следы, возможные ходы, тени фигур (items), эффекты под фигурами.
     *  noBg — без клеток (WebGL кладёт их сам, с рельефом и светом). */
    _floor(ctx, th, px, tilt, items, noBg) {
      const S = this.sq, size = this.size;
      const bgc = this._bgImage(th, px);
      if (!noBg) ctx.drawImage(bgc, 0, 0, size, size);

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
      for (const pm of this.premoves) { fillSq(pm.from, th.pre); fillSq(pm.to, th.pre, 'rgba(255,255,255,0.2)'); }
      this.marks.forEach((color, sq) => fillSq(sq, HL[color] || color, 'rgba(255,255,255,0.14)'));
      if (this.selected >= 0) fillSq(this.selected, this.tmode === 'pre' ? th.preSel : this.tmode === 'foe' ? th.foeSel : th.sel, 'rgba(255,255,255,0.3)');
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
        const cc = coordColors(bgc, th);   // клетки внизу и слева одни и те же при любом повороте доски
        for (let i = 0; i < 8; i++) {
          const fileSq = this.flipped ? 7 - i : i;
          const rankSq = this.flipped ? i : 7 - i;
          ctx.fillStyle = cc[i];
          ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
          ctx.fillText('abcdefgh'[fileSq], (i + 1) * S - S * 0.05, size - S * 0.03);
          ctx.fillStyle = cc[8 + i];
          ctx.textAlign = 'left'; ctx.textBaseline = 'top';
          ctx.fillText(String(rankSq + 1), S * 0.05, i * S + S * 0.04);
        }
      }

      if (this.decals.length) this._drawDecals(ctx);

      // возможные ходы (на полу, под фигурами)
      if ((this.showTargets || this.tmode === 'foe') && this.targets.length) {
        const dot = this.tmode === 'pre' ? th.preDot : this.tmode === 'foe' ? th.foeDot : th.dot;
        for (const t of this.targets) {
          const c = this.center(t.to);
          ctx.fillStyle = dot;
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

      if (items) this._shadows(ctx, items, tilt);
      for (const sc of this.scenes) sc.drawEffects(ctx, 'under', tilt ? null : undefined);
    }
    /** Что нужно, чтобы нарисовать тень или отражение элемента списка _items: картинка, опора, масштаб.
     *  null — у элемента их нет (лежит, повёрнут, рисует себя сам, невидим). */
    _look(it, tilt) {
      const S = this.sq;
      if (!it.s) {
        if (it.sq === this.fallen) return null;
        const info = LC.pieceInfo(it.p), c = this.center(it.sq);
        return { img: this.pieceImage(info.type, info.color), x: c.x, y: c.y, kx: 1, ky: 1, ext: 1, live: false, alpha: 1, z: 0 };
      }
      const s = it.s;
      if (!s.visible || s.alpha < 0.05 || s.shadow === false || s.draw || s.clip || Math.abs(s.rot) > 0.35) return null;
      const img = it.sc.spriteImage(s);
      if (!img) return null;
      const ky = s.sy * s.scale;
      // центр картинки спрайта без подъёма z (тень лежит на полу); в объёме ox/oy — сдвиг над опорой
      const y = tilt ? s.y : s.y + s.oy + s.pivotY * S * s.scale * (1 - s.sy);
      return { img, x: s.x + s.ox, y, kx: s.sx * s.scale, ky, ext: 1 + 2 * (s.pad || 0), live: !!s.puppet && !s.image, alpha: s.alpha, z: s.z - (tilt ? s.oy : 0) };
    }
    /** Отражения фигур в блестящей доске (объёмный вид): перевёрнутая картинка под опорой, гаснет вниз. */
    _reflections(ctx, items, th, bill) {
      const gloss = th.gloss !== undefined ? th.gloss : (GLOSS[th.texture] || 0);
      if (!this.fx.reflections || gloss < 0.03) return;
      const S = this.sq, n = this.size;
      ctx.save();
      // только на клетках доски
      const a = this.proj(0, 0), b = this.proj(n, 0), c = this.proj(n, n), d = this.proj(0, n);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath();
      ctx.clip();
      for (const it of items) {
        const L = this._look(it, true);
        if (!L) continue;
        const s = it.s, gx = s ? s.x + s.ox : L.x, gy = (s ? s.y : L.y) + GROUND * S;
        const E = S * L.ext;
        ctx.save();
        ctx.globalAlpha = gloss * Math.min(1, L.alpha);
        bill(gx, gy);
        ctx.translate(0, 2 * gy); ctx.scale(1, -1);   // зеркало относительно пола
        if (s) {
          // как drawSprite: подъём, поворот, масштаб
          const py = s.pivotY * S * s.scale;
          ctx.translate(s.x + s.ox, s.y - s.z + s.oy + py);
          if (s.rot) ctx.rotate(s.rot);
          ctx.scale(s.sx * s.scale, s.sy * s.scale);
          ctx.translate(0, -s.pivotY * S);
          ctx.drawImage(reflection(L.img, L.ext, L.live), -E / 2, -E / 2, E, E);
        } else {
          ctx.drawImage(reflection(L.img, 1, false), L.x - S / 2, L.y - S / 2, S, S);
        }
        ctx.restore();
      }
      ctx.restore();
    }
    /** Тени фигур и спрайтов от общего света: лежат на полу вправо-назад (над клетками, под фигурами). */
    _shadows(ctx, items, tilt) {
      if (!this.fx.shadows) return;
      const S = this.sq, P = tilt ? SHADOW.tilt : SHADOW.flat, foot = (tilt ? GROUND : PIECE_FOOT) * S, big = tilt ? FIG : 1;
      for (const it of items) {
        const L = this._look(it, tilt);
        if (!L) continue;
        const al = P.alpha * Math.min(1, L.alpha) * Math.max(0, 1 - Math.max(0, L.z) / (S * 1.6));
        if (al < 0.01) continue;
        const sil = silhouette(L.img, L.live), E = S * L.ext;
        ctx.save();
        ctx.globalAlpha = al;
        ctx.translate(L.x, L.y + foot * L.ky);
        ctx.transform(1, 0, -P.kx, P.sy, 0, 0);
        ctx.scale(big * L.kx, big * L.ky);
        ctx.drawImage(sil, -E / 2, -E / 2 - foot, E, E);
        ctx.restore();
      }
    }
    /** Фигуры и спрайты анимаций — одним списком сверху вниз: ближняя к зрителю перекрывает дальнюю. */
    _items() {
      const hidden = new Set();
      for (const sc of this.scenes) if (!sc.finished) sc.hidden.forEach(x => hidden.add(x));
      const dragFrom = this.drag && this.drag.started ? this.drag.from : -1;
      const items = [], B = this.display();
      for (let sq = 0; sq < 120; sq++) {
        if (sq & 0x88) { sq += 7; continue; }
        const p = B[sq];
        if (!p || hidden.has(sq) || sq === dragFrom) continue;
        items.push({ layer: 1, y: this.center(sq).y, sq, p, k: 0 });
      }
      for (const sc of this.scenes) for (const s of sc.sprites) items.push({ layer: s.layer, y: s.y, s, sc, k: 1 });
      items.sort((a, b) => (a.layer - b.layer) || (a.y - b.y) || (a.k - b.k));
      return items;
    }
    /** Поворот лежащего короля (вокруг опоры) на экране: от стороны fallenSide с учётом переворота доски. */
    fallenRot(color) {
      const side = this.fallenSide || (color === 'w' ? -1 : 1);
      return side * (this.flipped ? -1 : 1) * 1.35;
    }
    /** Фигура, стоящая на клетке (не спрайт анимации). */
    _drawPiece(ctx, it) {
      const S = this.sq;
      const info = LC.pieceInfo(it.p);
      const img = this.pieceImage(info.type, info.color);
      const c = this.center(it.sq);
      const fi = it.sq === this.fallen ? this.fallenPiece(info.type, info.color) : null;
      if (fi && !fi._lie) {
        // набор нарисовал павшего короля сам (снеговик растаял в лужицу): рисунок стоит на клетке как есть
        ctx.drawImage(fi, c.x - S / 2, c.y - S / 2, S, S);
      } else if (it.sq === this.fallen) {
        // король, получивший мат, лежит прочь от шахующих и посерел (как в конце анимации мата)
        const lie = fi || img;
        ctx.save();
        ctx.translate(c.x, c.y + S * 0.4);
        ctx.rotate(this.fallenRot(info.color));
        ctx.drawImage(LC.Anim && LC.Anim.fallenImage ? LC.Anim.fallenImage(lie) : lie, -S / 2, -S * 0.9, S, S);
        ctx.restore();
      } else if (it.sq === this.selected && LC.Gfx) {
        // выбранная фигура чуть приподнята над доской
        LC.Gfx.softShadow(ctx, c.x + S * 0.05, c.y + S * 0.4, S * 0.34, S * 0.085, 0.3);
        ctx.drawImage(img, c.x - S / 2, c.y - S / 2 - S * 0.06, S, S);
      } else {
        ctx.drawImage(img, c.x - S / 2, c.y - S / 2, S, S);
      }
    }
    _drawDrag(ctx) {
      if (!this.drag || !this.drag.started) return;
      const p = this.display()[this.drag.from];
      if (!p) return;
      const S = this.sq, info = LC.pieceInfo(p);
      const img = this.pieceImage(info.type, info.color);
      const k = S * 1.15;
      ctx.drawImage(img, this.drag.x - k / 2, this.drag.y - k * 0.62, k, k);
    }

    render() {
      this.pending = false;
      if (this.gl) {
        let ok = false;
        try { ok = this.gl.render(); }
        catch (e) { console.error('WebGL: ошибка отрисовки, доска переходит на Canvas 2D', e); this._dropGL(); }
        if (ok) {
          if (this._used2d) { this._used2d = false; this.ctx.setTransform(1, 0, 0, 1, 0, 0); this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height); }
          return;
        }
      }
      this._used2d = true;
      if (this.tilt) { this._renderTilt(); return; }
      const ctx = this.ctx, S = this.sq, th = this.theme, size = this.size;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = th.frame;
      ctx.fillRect(0, 0, size, size);

      const sh = this._shake();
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
      this._tc = null;

      // клетки (текстура, свет и тени — один раз в кэш), тени фигур
      const items = this._items();
      this._floor(ctx, th, Math.round(size * this.dpr), false, items);

      for (const it of items) {
        if (it.s) it.sc.drawSprite(ctx, it.s);
        else this._drawPiece(ctx, it);
      }
      // затемнение доски вокруг места боя
      if (cam.dim > 0.01) {
        const g = ctx.createRadialGradient(cam.dx, cam.dy, cam.dr, cam.dx, cam.dy, cam.dr + S * 1.7);
        g.addColorStop(0, 'rgba(6,5,10,0)'); g.addColorStop(1, `rgba(6,5,10,${(0.58 * cam.dim).toFixed(3)})`);
        ctx.fillStyle = g; ctx.fillRect(-S, -S, size + 2 * S, size + 2 * S);
      }
      for (const sc of this.scenes) sc.drawFrags(ctx);
      for (const sc of this.scenes) sc.drawEffects(ctx, 'over');
      // яркие частицы — на отдельный слой, чтобы вокруг них был ореол
      const glow = this.fx.bloom && this.scenes.some(sc => sc.particles.some(p => p.blend === 'lighter'));
      for (const sc of this.scenes) sc.drawParticles(ctx, glow ? p => p.blend !== 'lighter' : null);
      if (glow) {
        const G = this._glowLayer();
        G.g.setTransform(ctx.getTransform());
        for (const sc of this.scenes) sc.drawParticles(G.g, p => p.blend === 'lighter');
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(G.c, 0, 0);
        halo(ctx, G.c, G.c.width, G.c.height, 0, 0, G.c.width, G.c.height);
        ctx.restore();
      }

      // стрелки
      for (const a of this.arrows) this._arrow(ctx, a.from, a.to, a.color || th.arrow);

      // перетаскиваемая фигура
      this._drawDrag(ctx);
      ctx.restore();
      for (const sc of this.scenes) sc.drawFlashes(ctx, size, size);
    }

    /** Объёмный вид: пол в перспективе, фигуры стоят на нём. */
    _renderTilt() {
      const ctx = this.ctx, S = this.sq, th = this.theme, n = this.size, dpr = this.dpr;
      this._tparams();
      this._vt = null;
      // камера (в экранных координатах): наезд на место боя, толчок и тряска
      const sh = this._shake();
      const cam = this.cam, cz = cam.z * (1 + this.camPunch);
      const W = this.W, H = this.H;
      let z = 1, cx = W / 2, cy = H / 2;
      if (cz > 1.0005) {
        const fp = this.proj(cam.x, cam.y), hw = W / (2 * cz), hh = H / (2 * cz);
        z = cz; cx = Math.min(W - hw, Math.max(hw, fp.x)); cy = Math.min(H - hh, Math.max(hh, fp.y));
      }
      const tc = this._tc = { z, ox: (sh ? sh.x : 0) + W / 2 - cx * z, oy: (sh ? sh.y : 0) + H / 2 - cy * z };
      const base = () => ctx.setTransform(dpr * z, 0, 0, dpr * z, dpr * tc.ox, dpr * tc.oy);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      base();
      this._slab(ctx, th);

      // пол (с тенями фигур)
      const items = this._items();
      const V = this._visible();
      if (V) {
        const FL = this._flat('floor', V);
        this._frameFlat(FL.g, th);
        this._floor(FL.g, th, Math.round(n * dpr * (V.r > dpr * 1.3 ? 2 : 1)), true, items);
        this._warp(ctx, FL);
      }

      // фигуры стоят на своих опорах
      base();
      const bill = (gx, gy) => {
        const p = this.proj(gx, gy), K = this.bscale(gy);
        ctx.translate(p.x, p.y); ctx.scale(K, K); ctx.translate(-gx, -gy);
      };
      this._reflections(ctx, items, th, bill);
      const drawn = new Set();
      for (const it of items) {
        ctx.save();
        if (it.s) {
          const s = it.s, g = this._ground(s);
          bill(g.x, g.y);
          it.sc.drawEffects(ctx, 'under', s);
          it.sc.drawSprite(ctx, s);
          it.sc.drawEffects(ctx, 'over', s);
          drawn.add(s);
        } else {
          const c = this.center(it.sq);
          bill(c.x, c.y + GROUND * S);
          this._drawPiece(ctx, it);
        }
        ctx.restore();
      }
      // слои, привязанные к спрайту, которого уже нет на сцене
      for (const sc of this.scenes) {
        const rest = new Set();
        for (const e of sc.effects) if (e.anchor && !drawn.has(e.anchor)) rest.add(e.anchor);
        for (const s of rest) {
          ctx.save(); const g = this._ground(s); bill(g.x, g.y);
          sc.drawEffects(ctx, 'under', s); sc.drawEffects(ctx, 'over', s);
          ctx.restore();
        }
      }
      // затемнение вокруг места боя
      if (cam.dim > 0.01) {
        const p = this.proj(cam.dx, cam.dy), K = this._fs(cam.dy);
        ctx.save();
        ctx.translate(p.x, p.y); ctx.scale(1, this._T.c);
        const r0 = cam.dr * K, g = ctx.createRadialGradient(0, 0, r0, 0, 0, r0 + S * 1.7 * K);
        g.addColorStop(0, 'rgba(6,5,10,0)'); g.addColorStop(1, `rgba(6,5,10,${(0.58 * cam.dim).toFixed(3)})`);
        ctx.fillStyle = g; ctx.fillRect(-n * 3, -n * 3, n * 6, n * 6);
        ctx.restore();
      }
      // дымка вдали: дальний край доски и фигуры на нём темнее — так видна глубина
      if (this.fx.haze) {
        const top = this.proj(0, -S * FRAME).y, mid = this.proj(0, n * 0.55).y;
        const g = ctx.createLinearGradient(0, top - S * 0.8, 0, mid);
        g.addColorStop(0, 'rgba(14,16,26,0.34)'); g.addColorStop(1, 'rgba(14,16,26,0)');
        ctx.save();
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = g; ctx.fillRect(-n, top - S * 4, n * 3, mid - top + S * 4);
        ctx.restore();
      }

      // эффекты, частицы, осколки и стрелки — на плоской доске, переносятся в перспективу
      if (V && (this.scenes.length || this.arrows.length)) {
        const N = this._flat('over', V), A = this._flat('add', V);
        for (const sc of this.scenes) sc.drawFrags(N.g, f => !f.bb);
        for (const sc of this.scenes) sc.drawEffects(N.g, 'over', null);
        for (const sc of this.scenes) sc.drawParticles(N.g, p => !p.bb && p.blend !== 'lighter');
        const isBright = p => !p.bb && p.blend === 'lighter';
        const bright = this.scenes.some(sc => sc.particles.some(isBright));
        for (const sc of this.scenes) sc.drawParticles(A.g, isBright);
        for (const a of this.arrows) this._arrow(N.g, a.from, a.to, a.color || th.arrow);
        // ореол ярких частиц — прямо на плоском слое, до переноса в перспективу
        if (bright && this.fx.bloom) {
          A.g.save(); A.g.setTransform(1, 0, 0, 1, 0, 0);
          halo(A.g, A.c, A.w, A.h, 0, 0, A.w, A.h);
          A.g.restore();
        }
        this._warp(ctx, N);
        this._warp(ctx, A, 'lighter');
        // осколки и частицы с опорой — в объёме, вместе со спрайтом, из которого вылетели
        base();
        for (const sc of this.scenes) {
          const groups = new Set();
          for (const f of sc.frags) if (f.bb) groups.add(f.bb);
          for (const p of sc.particles) if (p.bb) groups.add(p.bb);
          for (const bb of groups) {
            ctx.save(); bill(bb.x, bb.y);
            sc.drawFrags(ctx, f => f.bb === bb);
            sc.drawParticles(ctx, p => p.bb === bb);
            ctx.restore();
          }
        }
      }

      // перетаскиваемая фигура
      if (this.drag && this.drag.started) {
        base();
        bill(this.drag.x, this.drag.y + GROUND * S);
        this._drawDrag(ctx);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (const sc of this.scenes) sc.drawFlashes(ctx, W, H);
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
      const x = (e.clientX - r.left) * ((this.W || this.size) / r.width), y = (e.clientY - r.top) * ((this.H || this.size) / r.height);
      if (this.tilt && this._tc) {
        const tc = this._tc, X = (x - tc.ox) / tc.z, Y = (y - tc.oy) / tc.z;
        const p = this.unproj(X, Y);
        p.X = X; p.Y = Y;
        return p;
      }
      const v = this._vt;
      if (!v) return { x, y };
      return { x: (x - this.size / 2) / v.z + v.cx, y: (y - this.size / 2) / v.z + v.cy };
    }
    /** Клетка под указателем. В объёме фигура может закрывать головой клетку за собой — тогда выбирается она,
     *  но если фигура уже выбрана, а клетка на полу — её возможный ход, ход важнее чужой головы. */
    _pick(p) {
      const floor = this.sqAt(p.x, p.y);
      if (!this.tilt || p.X === undefined) return floor;
      const S = this.sq, B = this.display();
      let hit = -1, best = -Infinity;
      for (let s = 0; s < 120; s++) {
        if (s & 0x88) { s += 7; continue; }
        if (!B[s]) continue;
        const c = this.center(s), gy = c.y + GROUND * S;
        const g = this.proj(c.x, gy), K = this.bscale(gy) * S;
        if (p.X > g.x - 0.3 * K && p.X < g.x + 0.3 * K && p.Y > g.y - 0.84 * K && p.Y < g.y + 0.04 * K && gy > best) { best = gy; hit = s; }
      }
      const isT = sq => this.targets.some(t => t.to === sq);
      if (this.targets.length) {
        if (hit >= 0 && isT(hit)) return hit;
        if (floor >= 0 && isT(floor)) return floor;
      }
      return hit >= 0 ? hit : floor;
    }
    /** Щелчок по доске. Своя фигура в свою очередь — ход; пока ходит соперник — ход заранее (даже во время
     *  анимации); любая другая фигура — подсказка, куда она может пойти. Щелчок мимо во время анимации ускоряет её. */
    _down(e) {
      const h = this.handlers;
      if (e.button === 2) { this.arrows = []; this.clearSelection(); if (h.cancel) h.cancel(); return; }
      const anim = this.isAnimating();
      if (!anim && !this.interactive) { if (h.blocked) h.blocked(); return; }
      const p = this._xy(e), sq = this._pick(p);
      if (sq < 0) { if (anim) this.fastForward(); return; }
      const moving = this.tmode === 'move' || this.tmode === 'pre';
      if (this.selected >= 0 && sq !== this.selected && moving && this.targets.some(t => t.to === sq)) {
        const from = this.selected, pre = this.tmode === 'pre';
        if (!pre && anim) { this.fastForward(); return; }
        this.clearSelection();
        if (pre) { if (h.premove) h.premove(from, sq); }
        else if (h.move) h.move(from, sq);
        return;
      }
      let mode = null, targets = null;
      if (!anim && h.canSelect && h.canSelect(sq)) { mode = 'move'; targets = h.targets ? h.targets(sq) : []; }
      else if (h.canPremove && h.canPremove(sq)) { mode = 'pre'; targets = h.premoveTargets ? h.premoveTargets(sq) : []; }
      if (mode) {
        const was = this.selected === sq && this.tmode === mode;
        this.selected = sq; this.tmode = mode; this.targets = targets;
        this.drag = { from: sq, x: p.x, y: p.y, started: false, was };
        e.preventDefault();
        this.requestRender();
        return;
      }
      if (anim) {
        // во время анимации щелчок мимо снимает выбор хода заранее, а если выбора нет — ускоряет анимацию
        if (this.selected >= 0) this.clearSelection(); else this.fastForward();
        return;
      }
      // повторный щелчок по той же фигуре убирает подсказку
      const peek = h.peek && sq !== this.selected ? h.peek(sq) : null;
      if (peek) { this.selected = sq; this.tmode = peek.mode; this.targets = peek.targets; }
      else {
        // щелчок по пустой клетке, когда ничего не выбрано, отменяет ходы заранее
        if (this.selected < 0 && !this.display()[sq] && h.cancel) h.cancel();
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
        const p = this._xy(e), sq = this._pick(p);
        const moving = this.selected === d.from && (this.tmode === 'move' || this.tmode === 'pre');
        if (sq >= 0 && sq !== d.from && moving && this.targets.some(t => t.to === sq)) {
          const pre = this.tmode === 'pre', h = this.handlers;
          this.clearSelection();
          if (pre) { if (h.premove) h.premove(d.from, sq); }
          else if (h.move) h.move(d.from, sq);
          return;
        }
        if (sq !== d.from) this.clearSelection();
      } else if (d.was) {
        this.clearSelection();
      }
      this.requestRender();
    }
  }

  BoardView.K = { GROUND, FIG, FRAME, SLAB, SHADOW, PIECE_FOOT, GLOSS };
  LC.BoardView = BoardView;
  LC.THEMES = THEMES;
  LC.BoardTex = { paintSquare, background: boardBackground, kinds: Object.keys(TEX) };
})(typeof window !== 'undefined' ? window : globalThis);
