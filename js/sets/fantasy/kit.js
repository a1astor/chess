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
  function grad(c, col) {
    const g = c.createLinearGradient(-0.3, -0.46, 0.3, 0.42);
    g.addColorStop(0, tone(col, 0.38)); g.addColorStop(0.5, col); g.addColorStop(1, tone(col, -0.42));
    return g;
  }
  /** Залить контур с объёмной заливкой и обвести.
   *  o: flat, line (цвет или false), lw, evenodd, bevel (false — без кромок света/тени, число — ширина). */
  function paint(c, col, build, o) {
    o = o || {};
    const rule = o.evenodd ? 'evenodd' : 'nonzero';
    const flat = o.flat || col[0] !== '#';
    const fill = flat ? col : grad(c, col);
    c.beginPath(); build(c);
    c.fillStyle = fill;
    c.fill(rule);
    if (!flat && o.bevel !== false && K.bevel) {
      LC.Gfx.bevel(c, build, fill, { rule, d: typeof o.bevel === 'number' ? o.bevel : 0.02 });
      c.beginPath(); build(c);
    }
    if (o.line !== false) { c.strokeStyle = o.line || OUT; c.lineWidth = o.lw || LW; c.stroke(); }
  }
  function stroke(c, col, w, build) {
    c.beginPath(); build(c);
    c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round';
    c.stroke();
  }
  /** Толстая линия с контуром (руки, ноги, древки). */
  function limb(c, col, w, pts) {
    const b = x => sh.line(x, pts);
    stroke(c, OUT, w + LW * 1.6, b);
    stroke(c, col, w, b);
    if (K.bevel && col[0] === '#') {
      const h = LC.Gfx.lightShift(c, w * 0.27);
      if (h) {
        const a0 = c.globalAlpha;
        c.save(); c.translate(h[0], h[1]); c.globalAlpha = a0 * 0.5; stroke(c, tone(col, -0.5), w * 0.32, b); c.restore();
        c.save(); c.translate(-h[0], -h[1]); c.globalAlpha = a0 * 0.6; stroke(c, tone(col, 0.5), w * 0.28, b); c.restore();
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
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, PI * 2); c.fill();
    c.globalAlpha = prev;
  }

  /* --------------------------- Части тела --------------------------- */
  const part = {
    legs(c, col, boot, o) {
      o = o || {};
      const y0 = o.y0 || 0.17, g = o.gap || 0.022, w = o.w || 0.06;
      paint(c, col, q => { sh.rrect(q, -g - w, y0, -g, 0.31, 0.02); sh.rrect(q, g, y0, g + w, 0.31, 0.02); });
      if (boot) paint(c, boot, q => { sh.rrect(q, -g - w - 0.012, 0.27, -g + 0.006, 0.345, 0.02); sh.rrect(q, g - 0.006, 0.27, g + w + 0.012, 0.345, 0.02); });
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
    }
  };

  /* ---------------- Оружие: рукоять в (0,0), направлено вверх ---------------- */
  const W = {
    sword(c, len, o) {
      o = o || {};
      const bw = o.width || 0.024;
      paint(c, o.blade || '#dde3ea', q => sh.poly(q, [-bw, -0.05, -bw, -len + bw * 2.2, 0, -len, bw, -len + bw * 2.2, bw, -0.05]), { lw: 0.015 });
      if (o.runes) {
        for (let i = 0; i < 4; i++) glow(c, 0, -0.1 - i * (len - 0.15) / 4, 0.03, o.runes, 0.9);
        stroke(c, tone(o.runes, 0.5), 0.008, q => sh.line(q, [0, -0.08, 0, -len + 0.06]));
      } else {
        stroke(c, 'rgba(255,255,255,0.6)', 0.007, q => sh.line(q, [-bw * 0.35, -0.07, -bw * 0.35, -len + bw * 2.6]));
      }
      paint(c, o.guard || '#d4a63a', q => sh.rrect(q, -0.072, -0.062, 0.072, -0.036, 0.012), { lw: 0.014 });
      paint(c, o.grip || '#5a391d', q => sh.rect(q, -0.015, -0.036, 0.015, 0.045), { lw: 0.013 });
      paint(c, o.guard || '#d4a63a', q => sh.circle(q, 0, 0.056, 0.021), { lw: 0.013 });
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
      if (o.wrap) paint(c, o.wrap, q => sh.rect(q, -0.022, -0.04, 0.022, 0.03), { lw: 0.012 });
    },
    hammer(c, len, o) {
      o = o || {};
      paint(c, o.haft || '#6a4424', q => sh.rrect(q, -0.018, -len + 0.04, 0.018, 0.08, 0.015), { lw: 0.015 });
      const hy = -len;
      paint(c, o.head || '#c9d0d8', q => sh.rrect(q, -0.11, hy - 0.065, 0.11, hy + 0.07, 0.025), { lw: 0.017 });
      paint(c, o.trim || '#e0b040', q => { sh.rect(q, -0.08, hy - 0.065, -0.05, hy + 0.07); sh.rect(q, 0.05, hy - 0.065, 0.08, hy + 0.07); }, { lw: 0.012 });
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
      stroke(c, OUT, 0.026 + LW * 1.4, b);
      stroke(c, o.wood || '#8a6236', 0.026, b);
      stroke(c, o.trim || '#d8b24a', 0.008, q => { q.moveTo(0.02, -t + 0.02); q.quadraticCurveTo(-0.08, -t * 0.45, -0.045, -0.04); });
      stroke(c, '#f4ecd8', 0.008, q => sh.line(q, [0.03, -t, 0.03 + (pull || 0), 0, 0.03, t]));
      paint(c, o.grip || '#4a3020', q => sh.rect(q, -0.068, -0.03, -0.03, 0.03), { lw: 0.012 });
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
    const Wt = side === 'w';
    const TOP = Wt ? '#efe6d1' : '#4b4553', SIDE = Wt ? '#a89878' : '#1d1a22';
    LC.Gfx.softShadow(c, 0.045, 0.392, 0.37, 0.095, 0.5);
    // боковина: цилиндр, освещённый слева
    const sg = c.createLinearGradient(-0.3, 0, 0.3, 0);
    sg.addColorStop(0, tone(SIDE, 0.35)); sg.addColorStop(0.45, SIDE); sg.addColorStop(1, tone(SIDE, -0.45));
    c.beginPath();
    c.moveTo(-0.3, 0.35); c.lineTo(-0.3, 0.374); c.ellipse(0, 0.374, 0.3, 0.064, 0, PI, 0, true); c.lineTo(0.3, 0.35); c.closePath();
    c.fillStyle = sg; c.fill();
    c.strokeStyle = OUT; c.lineWidth = LW; c.stroke();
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
        if (fn) return fn(a, K);
        return LC.Sets.captureFor(classic(), t, a.victimType)(a);
      });
    });
    const list = f => LC.Sets.TYPES.map(t => f.units[t].name.toLowerCase()).join(', ');
    return LC.Sets.register({
      id: def.id,
      name: def.name,
      author: def.author || 'Живые шахматы',
      extends: 'classic',
      description: def.description || `Белые — ${FW.name.toLowerCase()} (${list(FW)}). Чёрные — ${FB.name.toLowerCase()} (${list(FB)}). У каждого юнита своё взятие.`,
      sides,
      drawPiece(ctx, type, color, size) { drawUnit(sides[color], ctx, type, color, size); },
      captures,
      move: async a => {
        prepare(a);
        const m = a.fac.move && (a.fac.move[a.attackerType] || a.fac.move['*']);
        if (m) return wrap(m)(a, K);
        return LC.Sets.moveFor(classic())(a);
      },
      boardTheme: def.boardTheme
    });
  }

  /** Возвращает спрайт атакующего в обычное состояние после анимации. */
  function wrap(fn) {
    return async (a, k) => {
      try { await fn(a, k); } finally {
        const s = a.attacker;
        if (s) Object.assign(s, { image: null, sx: 1, sy: 1, rot: 0, glow: null, glowSize: 0, tintAmount: 0, alpha: 1, clip: null, ox: 0, oy: 0, pivotY: 0, scale: 1 });
      }
    };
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

  /** Слой, рисующий в системе координат юнита (единичные координаты рисунка). */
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
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      fn(ctx);
    }, o.layer || 'over');
  }

  /** Точка рисунка юнита → координаты доски. */
  function world(a, s, ux, uy) {
    const fig = figOf(a, s), S = a.size;
    let x = ux * fig * S, y = ((uy - 0.35) * fig + 0.35) * S - s.pivotY * S;
    x *= s.sx * s.scale; y *= s.sy * s.scale;
    const cs = Math.cos(s.rot), sn = Math.sin(s.rot);
    return { x: s.x + s.ox + x * cs - y * sn, y: s.y - s.z + s.oy + s.pivotY * S * s.scale + x * sn + y * cs };
  }
  /** Координаты доски → точка рисунка юнита. */
  function local(a, s, wx, wy) {
    const fig = figOf(a, s), S = a.size;
    const dx = wx - (s.x + s.ox), dy = wy - (s.y - s.z + s.oy + s.pivotY * S * s.scale);
    const cs = Math.cos(-s.rot), sn = Math.sin(-s.rot);
    let x = (dx * cs - dy * sn) / (s.sx * s.scale || 1), y = (dx * sn + dy * cs) / (s.sy * s.scale || 1);
    y += s.pivotY * S;
    return { x: x / S / fig, y: (y / S - 0.35) / fig + 0.35 };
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
    return a.moveTo(s, x, y, ms, o.ease || 'linear', { hop: (o.hop === undefined ? 4 : o.hop) * a.unit, waddle: o.waddle === undefined ? 0.06 : o.waddle, steps });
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
    return a.tween(o.ms || 800, (e, t) => {
      v.x = x0 + dx * t; v.y = y0 + dy * t;
      v.z = z0 * (1 - t) + 4 * h * t * (1 - t);
      v.rot = r0 + spin * t;
      if (o.fade !== false && t > 0.7) v.alpha = 1 - (t - 0.7) / 0.3;
    }, 'linear');
  }
  /** Обуглиться и осыпаться пеплом. */
  async function ash(a, v, o) {
    o = o || {};
    const S = a.size, u = a.unit;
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
    bevel: true, // кромки света и тени у деталей (выключите для плоской заливки)
    OUT, LW, PI, tone, rgba, sh, paint, stroke, limb, glow, part, W, base,
    factions, faction, makeSet, drawUnit, wrap,
    bare, attach, world, local, tip, aim, face, faceDir, unface, stand, walk, finish, dirSign,
    dust, knockBack, launch, ash, hit, leaves, bolt, drawBolt, skull, horn
  };
  LC.Fantasy = K;
  defineSounds();
})(typeof window !== 'undefined' ? window : globalThis);
