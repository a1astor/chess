/* ==========================================================================
 *  Система анимаций: сцена, спрайты, твины, частицы, осколки, эффекты.
 *  Анимации взятия пишутся как async-функции, получающие объект API `a`
 *  (см. README.md → «Как сделать свой набор фигур»).
 * ========================================================================== */
(function (root) {
  'use strict';
  const LC = root.LC;

  /* ---------------------------- Сглаживания ---------------------------- */
  const Ease = {
    linear: t => t,
    inQuad: t => t * t,
    outQuad: t => t * (2 - t),
    inOutQuad: t => t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t,
    inCubic: t => t * t * t,
    outCubic: t => (--t) * t * t + 1,
    inOutCubic: t => t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1,
    inSine: t => 1 - Math.cos(t * Math.PI / 2),
    outSine: t => Math.sin(t * Math.PI / 2),
    inOutSine: t => -(Math.cos(Math.PI * t) - 1) / 2,
    inExpo: t => t === 0 ? 0 : Math.pow(2, 10 * t - 10),
    outExpo: t => t === 1 ? 1 : 1 - Math.pow(2, -10 * t),
    inBack: t => { const s = 1.70158; return t * t * ((s + 1) * t - s); },
    outBack: t => { const s = 1.70158; t -= 1; return t * t * ((s + 1) * t + s) + 1; },
    outElastic: t => t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t - 0.075) * (2 * Math.PI) / 0.3) + 1,
    outBounce: t => {
      const n = 7.5625, d = 2.75;
      if (t < 1 / d) return n * t * t;
      if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
      if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
      return n * (t -= 2.625 / d) * t + 0.984375;
    }
  };
  function resolveEase(e) {
    if (!e) return Ease.linear;
    if (typeof e === 'function') return e;
    return Ease[e] || Ease.linear;
  }

  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const rand = (a, b) => a + Math.random() * (b - a);

  /* ------------------------------ Спрайт ------------------------------- */
  class Sprite {
    constructor(o) {
      Object.assign(this, {
        type: 'p', color: 'w', x: 0, y: 0, z: 0, scale: 1, sx: 1, sy: 1, rot: 0, alpha: 1,
        pivotY: 0, tint: null, tintAmount: 0, glow: null, glowSize: 0, visible: true,
        image: null, shadow: true, layer: 1, clip: null, draw: null, ox: 0, oy: 0,
        trail: true, // шлейф при быстром движении
        flash: 0,    // белая вспышка силуэта при ударе (гаснет сама)
        puppet: null, // кукла (LC.Fantasy): рисует кадр из частей и двигает их
        pad: 0       // запас кадра вокруг клетки (доля клетки с каждой стороны): изображение — (1 + 2·pad) клетки
      }, o);
      this._hist = null;
    }
  }

  // шлейф: [запаздывание, мс; прозрачность]
  const TRAIL = [[70, 0.1], [45, 0.17], [22, 0.27]];

  /* ---- мягкие «пятна» для частиц (кэш по цвету) ---- */
  const dotCache = new Map();
  /** Тот же цвет, но прозрачный. */
  function clearOf(g, color) {
    g.fillStyle = '#000'; g.fillStyle = color;
    const s = String(g.fillStyle), m = /^rgba?\(([^)]+)\)/.exec(s);
    const c = m ? m[1].split(',').slice(0, 3).map(Number) : [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
    return `rgba(${c.join(',')},0)`;
  }
  function softDot(color) {
    let c = dotCache.get(color);
    if (c) return c;
    c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, color);
    gr.addColorStop(0.4, color);
    gr.addColorStop(1, clearOf(g, color));   // к прозрачному тому же цвету: к прозрачному чёрному край темнеет
    g.fillStyle = gr;
    g.globalAlpha = 1;
    g.fillRect(0, 0, 64, 64);
    // второй проход с прозрачной серединой для мягкости
    if (dotCache.size > 200) dotCache.clear();
    dotCache.set(color, c);
    return c;
  }

  /* ------------------------------- Сцена ------------------------------- */
  class Scene {
    constructor(view) {
      this.view = view;
      this.time = 0;
      this.speed = 1;
      this.sprites = [];
      this.tweens = [];
      this.particles = [];
      this.frags = [];
      this.effects = [];
      this.flashes = [];
      this.hidden = new Set();
      this.shake = { amp: 0, start: 0, dur: 1 };
      this.warps = [];   // очередь замедлений времени: стоп-кадр удара, слоу-мо
      this.focus = null; // куда смотрит камера во время взятия
      this.finished = false; // основная анимация завершена, догорают частицы
    }

    get unit() { return this.view.sq / 80; }

    addSprite(o) { const s = new Sprite(o); this.sprites.push(s); return s; }
    removeSprite(s) { const i = this.sprites.indexOf(s); if (i >= 0) this.sprites.splice(i, 1); }

    tween(ms, fn, ease) {
      return new Promise(resolve => {
        this.tweens.push({ start: this.time, dur: Math.max(0, +ms || 0), fn: fn || null, ease: resolveEase(ease), resolve });
      });
    }
    wait(ms) { return this.tween(ms); }

    /** anchor — спрайт, вместе с которым рисуется слой (в объёмном виде стоит на его опоре). */
    effect(ms, draw, layer, anchor) {
      return new Promise(resolve => {
        this.effects.push({ start: this.time, dur: Math.max(1, ms), draw, layer: layer || 'over', anchor: anchor || null, resolve });
      });
    }
    layer(draw, layer, anchor) {
      const e = { start: this.time, dur: Infinity, draw, layer: layer || 'over', anchor: anchor || null, resolve() {} };
      this.effects.push(e);
      return () => { const i = this.effects.indexOf(e); if (i >= 0) this.effects.splice(i, 1); };
    }

    addParticle(p) {
      const u = this.unit;
      const q = Object.assign({
        x: 0, y: 0, vx: 0, vy: 0, gravity: 0, drag: 0, life: 800, age: 0, delay: 0,
        size: 3 * u, grow: 0, color: '#fff', alpha: 1, shape: 'circle', blend: 'source-over',
        rot: 0, vr: 0, fadeIn: 0, fadeStart: 0.5, floor: null, bounce: 0.3, len: 0.04
      }, p);
      this.particles.push(q);
      return q;
    }

    get busy() {
      return this.tweens.length || this.particles.length || this.frags.length ||
        this.effects.some(e => e.dur !== Infinity) || this.flashes.length ||
        (this.time < this.shake.start + this.shake.dur && this.shake.amp > 0);
    }

    update(rawDt) {
      const raw = Math.min(rawDt, 50) * this.speed;
      // стоп-кадр и замедление: время сцены идёт медленнее, пока не кончится текущий отрезок очереди
      let scale = 1;
      const w = this.warps[0];
      if (w) { scale = w.scale; w.left -= raw; if (w.left <= 0) this.warps.shift(); }
      const dt = raw * scale;
      for (const sp of this.sprites) if (sp.flash > 0) sp.flash = Math.max(0, sp.flash - raw / 120);
      this.time += dt;
      const now = this.time;

      for (let i = 0; i < this.tweens.length; i++) {
        const tw = this.tweens[i];
        let t = tw.dur <= 0 ? 1 : (now - tw.start) / tw.dur;
        if (t > 1) t = 1;
        if (tw.fn) { try { tw.fn(tw.ease(t), t); } catch (e) { console.error(e); } }
        if (t >= 1) { this.tweens.splice(i--, 1); tw.resolve(); }
      }
      // куклы: шаги, дыхание, пружины — после того как анимации сдвинули спрайты
      for (const sp of this.sprites) if (sp.puppet) { try { sp.puppet.tick(dt); } catch (e) { console.error(e); sp.puppet = null; sp.pad = 0; } }
      for (let i = 0; i < this.effects.length; i++) {
        const e = this.effects[i];
        if (e.dur !== Infinity && now - e.start >= e.dur) { this.effects.splice(i--, 1); e.resolve(); }
      }
      for (let i = 0; i < this.flashes.length; i++) {
        if (now - this.flashes[i].start >= this.flashes[i].dur) this.flashes.splice(i--, 1);
      }

      const s = dt / 1000;
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.age += dt;
        if (p.age >= p.life + p.delay) { this.particles.splice(i, 1); continue; }
        if (p.age < p.delay) continue;
        if (p.update) p.update(p, s);
        p.vy += p.gravity * s;
        if (p.drag) { const k = Math.max(0, 1 - p.drag * s); p.vx *= k; p.vy *= k; }
        p.x += p.vx * s; p.y += p.vy * s; p.rot += p.vr * s;
        if (p.floor !== null && p.y > p.floor) { p.y = p.floor; p.vy *= -p.bounce; p.vx *= 0.6; p.vr *= 0.6; }
      }
      for (let i = this.frags.length - 1; i >= 0; i--) {
        const f = this.frags[i];
        f.age += dt;
        if (f.age >= f.life) {
          this.frags.splice(i, 1);
          if (f.group) { f.group.n--; if (f.group.n <= 0) f.group.resolve(); }
          continue;
        }
        if (f.age < f.delay) continue;
        f.vy += f.gravity * s;
        if (f.drag) { const k = Math.max(0, 1 - f.drag * s); f.vx *= k; f.vy *= k; }
        f.x += f.vx * s; f.y += f.vy * s; f.rot += f.vr * s;
        if (f.floor !== null && f.y > f.floor) {
          f.y = f.floor; f.vy *= -f.bounce; f.vx *= 0.55; f.vr *= 0.5;
          if (Math.abs(f.vy) < 30) f.vy = 0;
        }
      }
      // недавние положения спрайтов — для шлейфа движения
      const jump = this.view.sq * 0.9;
      for (const sp of this.sprites) {
        if (!sp.trail) { sp._hist = null; continue; }
        const h = sp._hist || (sp._hist = []);
        const st = { t: now, x: sp.x + sp.ox, y: sp.y - sp.z + sp.oy, rot: sp.rot, sx: sp.sx, sy: sp.sy, scale: sp.scale, pivotY: sp.pivotY };
        const last = h[h.length - 1];
        if (last && Math.hypot(st.x - last.x, st.y - last.y) > jump) h.length = 0; // телепорт — не размазывать
        h.push(st);
        while (h.length > 2 && now - h[0].t > 110) h.shift();
      }
    }

    shakeOffset() {
      const sh = this.shake, t = (this.time - sh.start) / sh.dur;
      if (t >= 1 || sh.amp <= 0) return null;
      const a = sh.amp * (1 - t);
      if (sh.dir) { // тряска вдоль направления удара
        const m = rand(-1, 1) * a, q = rand(-0.3, 0.3) * a;
        return { x: sh.dir.x * m - sh.dir.y * q, y: sh.dir.y * m + sh.dir.x * q };
      }
      return { x: rand(-a, a), y: rand(-a, a) };
    }

    /* ---------------------------- Отрисовка ---------------------------- */
    /** anchor: не задан — все слои; null — только без привязки; спрайт — только привязанные к нему. */
    drawEffects(ctx, layer, anchor) {
      for (const e of this.effects) {
        if (e.layer !== layer) continue;
        if (anchor !== undefined && e.anchor !== anchor) continue;
        const el = this.time - e.start;
        const t = e.dur === Infinity ? el : clamp(el / e.dur, 0, 1);
        ctx.save();
        try { e.draw(ctx, t, el, this); } catch (err) { console.error(err); }
        ctx.restore();
      }
    }

    /** Изображение спрайта; frozen — копия кадра куклы, которая больше не меняется (для осколков). */
    spriteImage(s, frozen) {
      if (s.image) return s.image;
      if (s.puppet) return s.puppet.frame(frozen);
      return this.view.pieceImage(s.type, s.color);
    }

    drawSprite(ctx, s) {
      if (!s.visible || s.alpha <= 0.001) return;
      const S = this.view.sq;
      const size = S * s.scale;
      if (s.shadow && s.z > 1) {
        const k = clamp(1 - s.z / (S * 2.5), 0.3, 1);
        ctx.save();
        ctx.globalAlpha = 0.28 * k * s.alpha;
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.ellipse(s.x, s.y + S * 0.4, size * 0.3 * k, size * 0.07 * k, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (s.trail && s._hist && s._hist.length > 2 && !s.draw && !s.clip) this.drawTrail(ctx, s, S);
      ctx.save();
      ctx.globalAlpha = clamp(s.alpha, 0, 1);
      const py = s.pivotY * size;
      ctx.translate(s.x + s.ox, s.y - s.z + s.oy + py);
      if (s.rot) ctx.rotate(s.rot);
      ctx.scale(s.sx * s.scale, s.sy * s.scale);
      ctx.translate(0, -s.pivotY * S);
      if (s.clip) { ctx.beginPath(); s.clip(ctx, S); ctx.clip(); }
      if (s.glow && s.glowSize > 0) { ctx.shadowColor = s.glow; ctx.shadowBlur = s.glowSize; }
      if (s.draw) s.draw(ctx, S, s);
      else {
        let img = this.spriteImage(s);
        if (s.tint && s.tintAmount > 0) img = tinted(s, img);
        if (s.flash > 0.01) img = tinted(s, img, '#ffffff', s.flash, '_fc');
        const E = S * (1 + 2 * (s.pad || 0));
        ctx.drawImage(img, -E / 2, -E / 2, E, E);
      }
      ctx.restore();
    }

    /** Полупрозрачные «отпечатки» спрайта на недавних местах, если он движется быстро. */
    drawTrail(ctx, s, S) {
      const h = s._hist, now = this.time;
      const cx = s.x + s.ox, cy = s.y - s.z + s.oy;
      let img = null;
      for (const [lag, al] of TRAIL) {
        let best = null;
        for (const e of h) if (!best || Math.abs(now - lag - e.t) < Math.abs(now - lag - best.t)) best = e;
        const dt = now - best.t;
        if (dt < lag * 0.5) continue;
        const d = Math.hypot(cx - best.x, cy - best.y);
        const speed = d / S / dt * 1000; // клеток в секунду
        const k = clamp((speed - 3) / 4, 0, 1);
        if (k <= 0 || d < S * 0.05) continue;
        if (!img) { img = this.spriteImage(s); if (s.tint && s.tintAmount > 0) img = tinted(s, img); }
        ctx.save();
        ctx.globalAlpha = clamp(s.alpha, 0, 1) * al * k;
        ctx.translate(best.x, best.y + best.pivotY * S * best.scale);
        if (best.rot) ctx.rotate(best.rot);
        ctx.scale(best.sx * best.scale, best.sy * best.scale);
        ctx.translate(0, -best.pivotY * S);
        const E = S * (1 + 2 * (s.pad || 0));
        ctx.drawImage(img, -E / 2, -E / 2, E, E);
        ctx.restore();
      }
    }

    drawFrags(ctx, sel) {
      for (const f of this.frags) {
        if (sel && !sel(f)) continue;
        const k = f.age / f.life;
        const a = k < f.fadeStart ? 1 : 1 - (k - f.fadeStart) / (1 - f.fadeStart);
        if (a <= 0) continue;
        ctx.save();
        ctx.globalAlpha = a * f.alpha;
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rot);
        ctx.beginPath();
        f.poly.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(f.img, -f.w / 2 - f.cx, -f.h / 2 - f.cy, f.w, f.h);
        if (f.edge) { ctx.strokeStyle = f.edge; ctx.lineWidth = 1.2; ctx.stroke(); }
        ctx.restore();
      }
    }

    drawParticles(ctx, sel) {
      for (const p of this.particles) {
        if (p.age < 0) continue;
        if (sel && !sel(p)) continue;
        const live = p.age - p.delay;
        const k = live <= 0 ? 0 : live / p.life;
        let a = p.alpha;
        if (p.fadeIn && k < p.fadeIn) a *= k / p.fadeIn;
        if (k > p.fadeStart) a *= 1 - (k - p.fadeStart) / (1 - p.fadeStart);
        if (a <= 0.003) continue;
        const size = Math.max(0.1, p.size * (1 + p.grow * k));
        ctx.globalAlpha = Math.min(1, a);
        ctx.globalCompositeOperation = p.blend;
        const color = typeof p.color === 'function' ? p.color(k) : p.color;
        switch (p.shape) {
          case 'glow':
          case 'smoke': {
            const img = softDot(color);
            ctx.drawImage(img, p.x - size, p.y - size, size * 2, size * 2);
            break;
          }
          case 'spark': {
            ctx.strokeStyle = color; ctx.lineWidth = size; ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(p.x - p.vx * p.len, p.y - p.vy * p.len);
            ctx.lineTo(p.x, p.y);
            ctx.stroke();
            break;
          }
          case 'square': {
            ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
            ctx.fillStyle = color; ctx.fillRect(-size / 2, -size / 2, size, size);
            ctx.restore();
            break;
          }
          case 'star': {
            ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
            ctx.fillStyle = color; ctx.beginPath();
            for (let i = 0; i < 8; i++) {
              const r = i % 2 ? size * 0.38 : size;
              const an = i * Math.PI / 4;
              ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r);
            }
            ctx.closePath(); ctx.fill(); ctx.restore();
            break;
          }
          case 'shard': {
            ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
            ctx.fillStyle = color; ctx.beginPath();
            ctx.moveTo(0, -size); ctx.lineTo(size * 0.6, size * 0.7); ctx.lineTo(-size * 0.5, size * 0.4);
            ctx.closePath(); ctx.fill(); ctx.restore();
            break;
          }
          case 'leaf': { // лист, лепесток, перо
            ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
            ctx.fillStyle = color; ctx.beginPath();
            ctx.moveTo(0, -size); ctx.quadraticCurveTo(size * 0.6, 0, 0, size); ctx.quadraticCurveTo(-size * 0.6, 0, 0, -size);
            ctx.fill(); ctx.restore();
            break;
          }
          case 'ring': {
            ctx.strokeStyle = color; ctx.lineWidth = Math.max(1, size * 0.15);
            ctx.beginPath(); ctx.arc(p.x, p.y, size, 0, Math.PI * 2); ctx.stroke();
            break;
          }
          case 'text': {
            ctx.fillStyle = color; ctx.font = `bold ${size}px sans-serif`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(p.text || '', p.x, p.y);
            break;
          }
          default: {
            ctx.fillStyle = color; ctx.beginPath(); ctx.arc(p.x, p.y, size, 0, Math.PI * 2); ctx.fill();
          }
        }
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }

    drawFlashes(ctx, w, h) {
      for (const f of this.flashes) {
        const t = (this.time - f.start) / f.dur;
        ctx.globalAlpha = f.alpha * (1 - t);
        ctx.fillStyle = f.color;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.globalAlpha = 1;
    }
  }

  function tinted(s, img, color, amount, key) {
    key = key || '_tc';
    let c = s[key];
    if (!c || c.width !== img.width || c.height !== img.height) {
      c = s[key] = document.createElement('canvas');
      c.width = img.width; c.height = img.height;
    }
    const g = c.getContext('2d');
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    g.clearRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    g.globalAlpha = clamp(amount === undefined ? s.tintAmount : amount, 0, 1);
    g.fillStyle = color || s.tint;
    g.fillRect(0, 0, c.width, c.height);
    return c;
  }

  /* --------- Вспомогательная геометрия для осколков --------- */
  function clipHalf(poly, nx, ny, c) {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length];
      const dp = nx * p[0] + ny * p[1] - c, dq = nx * q[0] + ny * q[1] - c;
      if (dp <= 0) out.push(p);
      if ((dp < 0 && dq > 0) || (dp > 0 && dq < 0)) {
        const t = dp / (dp - dq);
        out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
      }
    }
    return out;
  }
  function centroid(poly) {
    let x = 0, y = 0;
    poly.forEach(p => { x += p[0]; y += p[1]; });
    return [x / poly.length, y / poly.length];
  }
  function alphaSampler(img) {
    try {
      const g = img.getContext ? img.getContext('2d') : null;
      if (!g) return null;
      const d = g.getImageData(0, 0, img.width, img.height).data;
      return { w: img.width, h: img.height, d };
    } catch (e) { return null; }
  }

  /* ======================================================================
   *  API для анимаций взятия/хода. Создаётся для каждой анимации.
   * ====================================================================== */
  /* ------------------- Следы на клетках после взятия ------------------- */
  /** Повторяемый генератор случайных чисел: след рисуется каждый кадр одинаково. */
  function seeded(seed) {
    let t = seed >>> 0;
    return () => {
      t = (t + 0x6D2B79F5) >>> 0;
      let r = Math.imul(t ^ (t >>> 15), 1 | t);
      r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }
  const PI2 = Math.PI * 2, FLAT = 0.6; // следы лежат на полу — сплюснуты по вертикали
  function rgbaHex(h, al) {
    h = String(h);
    if (h.indexOf(',') >= 0) { const n = h.match(/[\d.]+/g); return `rgba(${n[0]},${n[1]},${n[2]},${al})`; } // 'rgb(r,g,b)' или 'r,g,b'
    h = h.replace('#', '');
    if (h.length === 3) h = h.replace(/./g, ch => ch + ch);
    const n = parseInt(h, 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${al})`;
  }
  /** Неровное пятно: замкнутый контур с «дрожащим» радиусом. */
  function blobPath(c, R, rx, ry, k) {
    const n = 14, pts = [];
    for (let i = 0; i < n; i++) { const an = i / n * PI2, q = 1 - k + R() * k * 2; pts.push([Math.cos(an) * rx * q, Math.sin(an) * ry * q]); }
    c.beginPath();
    for (let i = 0; i < n; i++) {
      const p = pts[i], q = pts[(i + 1) % n];
      const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
      if (i === 0) c.moveTo(mx, my); else c.quadraticCurveTo(p[0], p[1], mx, my);
    }
    const p0 = pts[0], p1 = pts[1];
    c.quadraticCurveTo(p0[0], p0[1], (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2);
    c.closePath();
  }
  const Decals = {
    /** Подпалина: взрыв, огонь, молния, выстрел. */
    scorch(c, S, R, o) {
      const r = (o.r || 0.44) * S;
      const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, 'rgba(18,12,8,0.62)'); g.addColorStop(0.55, 'rgba(28,18,10,0.36)'); g.addColorStop(1, 'rgba(28,18,10,0)');
      c.fillStyle = g;
      c.beginPath(); c.ellipse(0, 0, r, r * FLAT, 0, 0, PI2); c.fill();
      c.strokeStyle = 'rgba(14,9,6,0.38)'; c.lineCap = 'round';
      for (let i = 0; i < 11; i++) {
        const an = R() * PI2, l0 = r * 0.25, l1 = r * (0.7 + R() * 0.5);
        c.lineWidth = S * (0.01 + R() * 0.022);
        c.beginPath(); c.moveTo(Math.cos(an) * l0, Math.sin(an) * l0 * FLAT); c.lineTo(Math.cos(an) * l1, Math.sin(an) * l1 * FLAT); c.stroke();
      }
      if (o.ember !== false) {
        c.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 7; i++) {
          const an = R() * PI2, d = R() * r * 0.6;
          c.fillStyle = `rgba(255,${120 + (R() * 80) | 0},40,${0.35 + R() * 0.4})`;
          c.beginPath(); c.arc(Math.cos(an) * d, Math.sin(an) * d * FLAT, S * (0.008 + R() * 0.012), 0, PI2); c.fill();
        }
      }
    },
    /** Трещины в полу: тяжёлый удар, приземление. */
    crack(c, S, R, o) {
      const r = (o.r || 0.46) * S;
      c.fillStyle = 'rgba(0,0,0,0.22)';
      blobPath(c, R, r * 0.34, r * 0.34 * FLAT, 0.25); c.fill();
      const lines = [];
      const n = 6 + ((R() * 3) | 0);
      for (let i = 0; i < n; i++) {
        let an = (i + R() * 0.6) / n * PI2, d = r * 0.12;
        const pts = [[Math.cos(an) * d, Math.sin(an) * d * FLAT]];
        const len = r * (0.65 + R() * 0.45);
        while (d < len) { d += r * (0.12 + R() * 0.1); an += (R() - 0.5) * 0.7; pts.push([Math.cos(an) * d, Math.sin(an) * d * FLAT]); }
        lines.push(pts);
        if (R() < 0.5) { const k = 1 + ((R() * (pts.length - 2)) | 0), b = pts[k], ba = an + (R() < 0.5 ? 0.8 : -0.8); lines.push([b, [b[0] + Math.cos(ba) * r * 0.22, b[1] + Math.sin(ba) * r * 0.22 * FLAT]]); }
      }
      c.lineCap = 'round'; c.lineJoin = 'round';
      for (const [col, w, dy] of [['rgba(255,255,255,0.16)', 0.022, S * 0.008], ['rgba(16,11,8,0.62)', 0.016, 0]]) {
        c.strokeStyle = col; c.lineWidth = S * w;
        c.beginPath();
        for (const pts of lines) pts.forEach((q, i) => i ? c.lineTo(q[0], q[1] + dy) : c.moveTo(q[0], q[1] + dy));
        c.stroke();
      }
      c.fillStyle = o.color || 'rgba(90,78,64,0.75)';
      for (let i = 0; i < 6; i++) { const an = R() * PI2, d = r * (0.3 + R() * 0.6); c.beginPath(); c.arc(Math.cos(an) * d, Math.sin(an) * d * FLAT, S * (0.012 + R() * 0.014), 0, PI2); c.fill(); }
    },
    /** Иней и ледяные кристаллы. */
    ice(c, S, R, o) {
      const r = (o.r || 0.48) * S;
      const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, 'rgba(225,248,255,0.62)'); g.addColorStop(0.7, 'rgba(170,225,250,0.35)'); g.addColorStop(1, 'rgba(170,225,250,0)');
      c.fillStyle = g; blobPath(c, R, r, r * FLAT, 0.18); c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = S * 0.008;
      for (let i = 0; i < 8; i++) {
        const an = R() * PI2, d = r * (0.2 + R() * 0.6), x = Math.cos(an) * d, y = Math.sin(an) * d * FLAT, l = S * (0.02 + R() * 0.03);
        c.beginPath(); c.moveTo(x - l, y); c.lineTo(x + l, y); c.moveTo(x, y - l * 0.7); c.lineTo(x, y + l * 0.7); c.stroke();
      }
      for (let i = 0; i < 5; i++) {
        const an = R() * PI2, d = r * (0.55 + R() * 0.35), x = Math.cos(an) * d, y = Math.sin(an) * d * FLAT;
        const h = S * (0.06 + R() * 0.08), w = S * (0.014 + R() * 0.012), lean = (R() - 0.5) * 0.6;
        c.beginPath(); c.moveTo(x - w, y); c.lineTo(x + lean * h, y - h); c.lineTo(x + w, y); c.closePath();
        c.fillStyle = 'rgba(200,240,255,0.85)'; c.fill();
        c.strokeStyle = 'rgba(40,90,130,0.55)'; c.lineWidth = S * 0.006; c.stroke();
      }
    },
    /** Лужа (o.color). */
    puddle(c, S, R, o) {
      const r = (o.r || 0.42) * S, col = o.color || '#5a8f2a';
      c.fillStyle = rgbaHex(col, 0.78); blobPath(c, R, r, r * FLAT, 0.22); c.fill();
      c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = S * 0.012; c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.28)';
      c.beginPath(); c.ellipse(-r * 0.3, -r * 0.18, r * 0.22, r * 0.06, -0.15, 0, PI2); c.fill();
      for (let i = 0; i < 4; i++) { const an = R() * PI2, d = r * (1.05 + R() * 0.3); c.fillStyle = rgbaHex(col, 0.7); c.beginPath(); c.arc(Math.cos(an) * d, Math.sin(an) * d * FLAT, S * (0.015 + R() * 0.02), 0, PI2); c.fill(); }
    },
    /** Горка праха или пепла. */
    ash(c, S, R, o) {
      const r = (o.r || 0.38) * S, col = o.color || '#6b6670';
      const g = c.createRadialGradient(0, -r * 0.1, 0, 0, 0, r);
      g.addColorStop(0, rgbaHex(col, 0.85)); g.addColorStop(0.6, rgbaHex(col, 0.55)); g.addColorStop(1, rgbaHex(col, 0));
      c.fillStyle = g; blobPath(c, R, r, r * FLAT * 0.8, 0.2); c.fill();
      c.fillStyle = 'rgba(30,26,32,0.35)';
      c.beginPath(); c.ellipse(0, r * 0.08, r * 0.5, r * 0.12, 0, 0, PI2); c.fill();
      for (let i = 0; i < 26; i++) {
        const an = R() * PI2, d = r * Math.sqrt(R()) * 1.25;
        c.fillStyle = R() < 0.5 ? rgbaHex(col, 0.8) : 'rgba(40,36,42,0.6)';
        c.fillRect(Math.cos(an) * d, Math.sin(an) * d * FLAT, S * 0.014, S * 0.014);
      }
    },
    /** Магический круг (o.color). */
    rune(c, S, R, o) {
      const r = (o.r || 0.44) * S, col = o.color || '#9fd3ff';
      c.globalCompositeOperation = 'lighter';
      c.strokeStyle = rgbaHex(col, 0.55); c.lineWidth = S * 0.016;
      c.beginPath(); c.ellipse(0, 0, r, r * FLAT, 0, 0, PI2); c.stroke();
      c.lineWidth = S * 0.009;
      c.beginPath(); c.ellipse(0, 0, r * 0.74, r * 0.74 * FLAT, 0, 0, PI2); c.stroke();
      const n = 8, rot = R() * PI2;
      c.beginPath();
      for (let i = 0; i <= n; i++) { const an = rot + i * 3 / n * PI2; const x = Math.cos(an) * r * 0.74, y = Math.sin(an) * r * 0.74 * FLAT; i ? c.lineTo(x, y) : c.moveTo(x, y); }
      c.stroke();
      c.fillStyle = rgbaHex(col, 0.6);
      for (let i = 0; i < 12; i++) { const an = rot + i / 12 * PI2; c.fillRect(Math.cos(an) * r * 0.87 - S * 0.01, Math.sin(an) * r * 0.87 * FLAT - S * 0.01, S * 0.02, S * 0.02); }
      const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, rgbaHex(col, 0.22)); g.addColorStop(1, rgbaHex(col, 0));
      c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, r, r * FLAT, 0, 0, PI2); c.fill();
    },
    /** Следы клинка: глубокие царапины на полу. */
    slash(c, S, R, o) {
      const r = (o.r || 0.45) * S, an = o.angle === undefined ? -0.45 : o.angle, n = o.n || 3;
      c.save(); c.scale(1, FLAT); c.rotate(an);
      c.lineCap = 'round';
      for (let i = 0; i < n; i++) {
        const off = (i - (n - 1) / 2) * r * 0.26, l = r * (0.8 + R() * 0.3);
        for (const [col, w, d] of [['rgba(255,255,255,0.18)', 0.026, S * 0.012], ['rgba(16,11,8,0.6)', 0.02, 0]]) {
          c.strokeStyle = col; c.lineWidth = S * w;
          c.beginPath(); c.moveTo(-l, off + d); c.quadraticCurveTo(0, off + d + r * 0.08, l, off + d); c.stroke();
        }
      }
      c.restore();
    },
    /** Стрелы, воткнувшиеся в пол (o.color — оперение). */
    arrows(c, S, R, o) {
      const r = (o.r || 0.42) * S, n = o.n || 4;
      const list = [];
      for (let i = 0; i < n; i++) { const an = R() * PI2, d = r * (0.35 + R() * 0.65); list.push({ x: Math.cos(an) * d, y: Math.sin(an) * d * FLAT, lean: (R() - 0.5) * 0.9 + (o.lean || 0) }); }
      list.sort((p, q) => p.y - q.y);
      for (const q of list) {
        const l = S * 0.2, tx = q.x + Math.sin(q.lean) * l, ty = q.y - Math.cos(q.lean) * l;
        c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(q.x, q.y, S * 0.03, S * 0.012, 0, 0, PI2); c.fill();
        c.strokeStyle = '#1e140c'; c.lineWidth = S * 0.022; c.lineCap = 'round';
        c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(tx, ty); c.stroke();
        c.strokeStyle = o.shaft || '#9a7246'; c.lineWidth = S * 0.012;
        c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(tx, ty); c.stroke();
        c.save(); c.translate(tx, ty); c.rotate(q.lean);
        c.fillStyle = o.color || '#e9e2d0'; c.strokeStyle = '#1e140c'; c.lineWidth = S * 0.006;
        c.beginPath(); c.moveTo(0, S * 0.01); c.lineTo(-S * 0.025, -S * 0.02); c.lineTo(0, -S * 0.045); c.lineTo(S * 0.025, -S * 0.02); c.closePath(); c.fill(); c.stroke();
        c.restore();
      }
    },
    /** Рассыпанные листья или лепестки (o.colors). */
    leaves(c, S, R, o) {
      const r = (o.r || 0.48) * S, cols = o.colors || ['#5f9e3a', '#7cbf4a', '#3f7a2c', '#a7c94a'];
      for (let i = 0; i < (o.n || 14); i++) {
        const an = R() * PI2, d = r * Math.sqrt(R()), x = Math.cos(an) * d, y = Math.sin(an) * d * FLAT, rot = R() * PI2, k = S * (0.028 + R() * 0.02);
        c.save(); c.translate(x, y); c.rotate(rot); c.scale(1, 0.7);
        c.fillStyle = cols[(R() * cols.length) | 0]; c.strokeStyle = 'rgba(20,30,10,0.5)'; c.lineWidth = S * 0.005;
        c.beginPath(); c.moveTo(-k, 0); c.quadraticCurveTo(0, -k * 0.7, k, 0); c.quadraticCurveTo(0, k * 0.7, -k, 0); c.fill(); c.stroke();
        c.restore();
      }
    },
    /** Мерцающая звёздная пыль (o.color). */
    stars(c, S, R, o) {
      const r = (o.r || 0.45) * S, col = o.color || '#fff3b0';
      c.globalCompositeOperation = 'lighter';
      const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, rgbaHex(col, 0.25)); g.addColorStop(1, rgbaHex(col, 0));
      c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, r, r * FLAT, 0, 0, PI2); c.fill();
      const tw = (o._t || 0) / 180;
      for (let i = 0; i < 14; i++) {
        const an = R() * PI2, d = r * Math.sqrt(R()), x = Math.cos(an) * d, y = Math.sin(an) * d * FLAT;
        const k = S * (0.012 + R() * 0.02) * (0.6 + 0.4 * Math.sin(tw + i * 1.7));
        c.fillStyle = rgbaHex(col, 0.9);
        c.beginPath(); c.moveTo(x, y - k * 2); c.lineTo(x + k * 0.4, y); c.lineTo(x, y + k * 2); c.lineTo(x - k * 0.4, y); c.closePath();
        c.moveTo(x - k * 2, y); c.lineTo(x, y + k * 0.4); c.lineTo(x + k * 2, y); c.lineTo(x, y - k * 0.4); c.closePath(); c.fill();
      }
    }
  };

  function makeApi(scene, info) {
    const view = scene.view;
    const S = view.sq;
    const u = S / 80;
    const a = {
      scene, view, size: S, unit: u, ease: Ease, Ease,
      move: info.move,
      attacker: info.attacker, victim: info.victim || null, rook: info.rook || null,
      attackerType: info.attacker ? info.attacker.type : null,
      attackerColor: info.attacker ? info.attacker.color : null,
      victimType: info.victim ? info.victim.type : null,
      victimColor: info.victim ? info.victim.color : null,
      from: info.from, to: info.to, victimAt: info.victimAt || info.to,
      rookFrom: info.rookFrom || null, rookTo: info.rookTo || null,
      lerp, clamp, rand,
      randInt: (x, y) => Math.floor(rand(x, y + 1)),
      pick: arr => arr[Math.floor(Math.random() * arr.length)],
      all: (...ps) => Promise.all(ps.flat()),
      tween: (ms, fn, ease) => scene.tween(ms, fn, ease),
      wait: ms => scene.wait(ms),
      sq: name => view.center(LC.sqIndex(name)),
      pieceImage: (type, color) => view.pieceImage(type, color),
      sound: (name, o) => LC.Sound && LC.Sound.play(name, o),
      addSprite: o => scene.addSprite(o),
      removeSprite: s => scene.removeSprite(s),

      /** Точка на отрезке от p к q, отступив gap клеток от q. */
      near(p, q, gap) {
        const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1;
        const g = Math.min(gap * S, d);
        return { x: q.x - dx / d * g, y: q.y - dy / d * g };
      },
      dirTo(p, q) {
        const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1;
        return { x: dx / d, y: dy / d, d, angle: Math.atan2(dy, dx) };
      },

      /** Переместить спрайт; opts.hop — высота «шагов», opts.arc — высота прыжка, opts.steps — число шагов. */
      moveTo(s, x, y, ms, ease, opts) {
        opts = opts || {};
        const x0 = s.x, y0 = s.y, z0 = s.z;
        const steps = opts.steps || Math.max(1, Math.round(Math.hypot(x - x0, y - y0) / (S * 0.5)));
        return scene.tween(ms, (e, t) => {
          s.x = lerp(x0, x, e); s.y = lerp(y0, y, e);
          let z = z0 * (1 - e);
          if (opts.arc) z += Math.sin(Math.PI * e) * opts.arc;
          if (opts.hop) z += Math.abs(Math.sin(Math.PI * t * steps)) * opts.hop;
          s.z = z;
          if (opts.waddle) s.rot = Math.sin(Math.PI * 2 * t * steps / 2) * opts.waddle;
        }, ease || 'inOutQuad').then(() => { if (opts.waddle) s.rot = 0; });
      },
      jump(s, x, y, height, ms, ease) { return a.moveTo(s, x, y, ms, ease || 'linear', { arc: height }); },

      /** Плавно изменить свойства спрайта: a.to_(s, {scale: 2, alpha: 0}, 300). */
      animate(s, props, ms, ease) {
        const start = {};
        for (const k in props) start[k] = s[k];
        return scene.tween(ms, e => { for (const k in props) s[k] = lerp(start[k], props[k], e); }, ease || 'inOutQuad');
      },

      tremble(s, ms, amp) {
        amp = (amp || 2) * u;
        return scene.tween(ms, (e, t) => { s.ox = Math.sin(t * ms * 0.09) * amp * (1 - t * 0.3); })
          .then(() => { s.ox = 0; });
      },

      /** Тряска; dir — {x, y} или угол: трясти вдоль направления удара. */
      shake(amp, ms, dir) {
        if (typeof dir === 'number') dir = { x: Math.cos(dir), y: Math.sin(dir) };
        if (dir) { const d = Math.hypot(dir.x, dir.y) || 1; dir = { x: dir.x / d, y: dir.y / d }; }
        scene.shake = { amp: amp * u, start: scene.time, dur: ms || 300, dir: dir || null };
      },

      /* ------------------------ Режиссура боя ------------------------ */
      get cinema() { return !!view.cinema; },
      /** Стоп-кадр: время сцены почти останавливается на ms. */
      hitStop(ms, scale) { if (view.cinema) scene.warps.push({ left: ms || 80, scale: scale === undefined ? 0.02 : scale }); },
      /** Замедление на ms (scale — во сколько раз медленнее, 0.35 по умолчанию). */
      slowMo(ms, scale) { if (view.cinema) scene.warps.push({ left: ms || 300, scale: scale || 0.35 }); },
      /**
       * Удар: стоп-кадр, белая вспышка жертвы, толчок камеры, тряска вдоль удара и линии удара.
       * o.power — сила (0.5 — лёгкий, 1 — обычный, 2 — сокрушительный); o.dir — направление
       * ({x, y} или угол, по умолчанию от атакующего к точке); o.target — кто вспыхивает
       * (по умолчанию жертва, null — никто); o.slow — мс замедления после стоп-кадра.
       */
      impact(x, y, o) {
        o = o || {};
        const p = o.power === undefined ? 1 : o.power;
        const tgt = o.target === undefined ? a.victim : o.target;
        let dir = o.dir;
        if (dir === undefined && a.attacker) {
          const d = a.dirTo({ x: a.attacker.x, y: a.attacker.y - a.attacker.z }, { x, y });
          dir = d.d > S * 0.1 ? d : null;
        }
        if (tgt && o.flash !== false) tgt.flash = Math.min(1, 0.75 + 0.2 * p);
        if (tgt && tgt.puppet) tgt.puppet.hit(dir === undefined ? null : dir, p);
        a.shake(o.shake === undefined ? 2.5 + 3.5 * p : o.shake, 160 + 100 * p, dir || undefined);
        if (!view.cinema) return;
        scene.warps.length = 0;
        scene.warps.push({ left: o.freeze === undefined ? 30 + 45 * p : o.freeze, scale: 0.02 });
        if (o.slow || p >= 1.6) scene.warps.push({ left: o.slow || 220 + 60 * p, scale: 0.35 });
        view.camPunch = Math.max(view.camPunch || 0, 0.03 * p);
        // ударная волна по кадру (WebGL); o.wave === false — без неё
        if (view.shockwave && o.wave !== false && p >= 0.6) view.shockwave(x, y, p);
        if (p >= 0.8 && o.lines !== false) {
          const rays = [];
          const n = Math.round(7 + 3 * p);
          for (let i = 0; i < n; i++) rays.push({ an: (i + rand(-0.35, 0.35)) / n * Math.PI * 2, l: rand(0.75, 1.25), w: rand(0.6, 1.2) });
          const r0 = S * 0.16, r1 = S * (0.42 + 0.12 * p);
          scene.effect(170, (ctx, t) => {
            ctx.globalAlpha = 0.9 * (1 - t);
            ctx.fillStyle = o.color || '#ffffff';
            for (const r of rays) {
              const a0 = r0 * (1 + t * 0.8), a1 = r1 * r.l * (1 + t * 0.35), hw = S * 0.022 * r.w * (1 - t * 0.6);
              const cs = Math.cos(r.an), sn = Math.sin(r.an);
              ctx.beginPath();
              ctx.moveTo(x + cs * a0 - sn * hw, y + sn * a0 + cs * hw);
              ctx.lineTo(x + cs * a1, y + sn * a1);
              ctx.lineTo(x + cs * a0 + sn * hw, y + sn * a0 - cs * hw);
              ctx.fill();
            }
          }, 'over');
        }
      },
      /**
       * Камера: показать область вокруг точек pts (по умолчанию в начале взятия — откуда, жертва, куда).
       * o.margin — поля в клетках {l, r, t, b}; o.zoom — наибольшее увеличение (1.6).
       */
      focus(pts, o) {
        if (!view.cinema) return;
        const f = frameOf(view, pts, o);
        if (f) scene.focus = f;
      },
      /** Вернуть камеру на всю доску. */
      unfocus() { scene.focus = null; },
      /**
       * След на клетке, который виден ещё несколько секунд после взятия:
       * 'scorch' (подпалина), 'crack' (трещины), 'ice', 'puddle', 'ash', 'rune', 'slash',
       * 'arrows', 'leaves', 'stars' — или своя функция (ctx, S, rnd, o) с центром в (0, 0).
       * x, y — центр клетки; o.r — размер в клетках, o.color, o.life (мс).
       */
      decal(kind, x, y, o) {
        o = o || {};
        const fn = typeof kind === 'function' ? kind : Decals[kind];
        if (!fn || !view.addDecal) return;
        view.addDecal({
          x, y: y + S * (o.dy === undefined ? 0.2 : o.dy),
          draw: (ctx, size, rnd, el) => { o._t = el; fn(ctx, size, rnd, o); },
          life: o.life || 7000, fade: o.fade || 2200, seed: (Math.random() * 1e9) | 0
        });
      },
      flash(color, ms, alpha) { scene.flashes.push({ color: color || '#fff', start: scene.time, dur: ms || 200, alpha: alpha === undefined ? 0.5 : alpha }); },

      effect: (ms, draw, layer, anchor) => scene.effect(ms, draw, layer, anchor),
      layer: (draw, layer, anchor) => scene.layer(draw, layer, anchor),
      /** Опора спрайта для осколков и частиц ({ bb: a.anchor(s) }): в объёмном виде они рисуются вместе со спрайтом. */
      anchor: s => (view.anchor ? view.anchor(s) : null),
      /** Точка, нарисованная вместе со спрайтом s → точка доски для эффектов (в объёмном виде с поправкой на перспективу). */
      lift: (s, x, y) => (view.lift ? view.lift(s, x, y) : { x, y }),

      emit: p => scene.addParticle(p),

      /** Взрыв частиц из точки. */
      burst(x, y, o) {
        o = o || {};
        const n = o.count || 20;
        const colors = [].concat(o.colors || o.color || '#fff');
        const sp = (o.speed || 160) * u;
        const spread = o.spread === undefined ? Math.PI * 2 : o.spread;
        const dir = o.angle === undefined ? 0 : o.angle;
        const out = [];
        for (let i = 0; i < n; i++) {
          const an = dir + (spread >= Math.PI * 2 ? Math.random() * Math.PI * 2 : (Math.random() - 0.5) * spread);
          const v = sp * rand(o.minSpeed === undefined ? 0.35 : o.minSpeed, 1);
          out.push(scene.addParticle({
            x: x + rand(-1, 1) * (o.radius || 0) * u, y: y + rand(-1, 1) * (o.radius || 0) * u,
            vx: Math.cos(an) * v, vy: Math.sin(an) * v,
            gravity: (o.gravity || 0) * u, drag: o.drag || 0,
            life: rand(o.life ? o.life * 0.6 : 400, o.life || 800),
            size: rand(0.6, 1) * (o.size || 3) * u, grow: o.grow || 0,
            color: colors[i % colors.length], shape: o.shape || 'circle', blend: o.blend || 'source-over',
            rot: Math.random() * 6.28, vr: rand(-1, 1) * (o.spin || 0),
            fadeStart: o.fadeStart === undefined ? 0.4 : o.fadeStart, floor: o.floor === undefined ? null : o.floor,
            bounce: o.bounce === undefined ? 0.3 : o.bounce, delay: o.delay ? Math.random() * o.delay : 0,
            len: o.len || 0.04, alpha: o.alpha === undefined ? 1 : o.alpha
          }));
        }
        return out;
      },
      smoke(x, y, o) {
        o = o || {};
        return a.burst(x, y, Object.assign({
          count: 12, colors: ['rgba(120,110,100,0.55)', 'rgba(160,150,140,0.5)'], shape: 'smoke',
          speed: 50, size: 10, grow: 1.6, life: 1100, gravity: -25, drag: 1.5, fadeStart: 0.2
        }, o));
      },
      sparks(x, y, o) {
        o = o || {};
        return a.burst(x, y, Object.assign({
          count: 16, colors: ['#fff6c2', '#ffd24a', '#ff9a2a'], shape: 'spark', speed: 380, size: 1.6,
          life: 380, gravity: 600, blend: 'lighter', len: 0.035
        }, o));
      },
      ring(x, y, o) {
        o = o || {};
        const r0 = (o.from || 4) * u, r1 = (o.to || 40) * u;
        return scene.effect(o.ms || 400, (ctx, t) => {
          ctx.globalAlpha = (1 - t) * (o.alpha || 0.8);
          ctx.strokeStyle = o.color || '#fff';
          ctx.lineWidth = (o.width || 4) * u * (1 - t * 0.7);
          ctx.beginPath();
          if (o.flat) ctx.ellipse(x, y, lerp(r0, r1, Ease.outCubic(t)), lerp(r0, r1, Ease.outCubic(t)) * 0.35, 0, 0, Math.PI * 2);
          else ctx.arc(x, y, lerp(r0, r1, Ease.outCubic(t)), 0, Math.PI * 2);
          ctx.stroke();
        }, o.layer || 'over');
      },

      /** Разбить спрайт на осколки. opts: grid, force, from{x,y}, gravity, life, upward */
      shatter(s, o) {
        o = o || {};
        const img = scene.spriteImage(s, true);
        const ext = 1 + 2 * (s.pad || 0);
        const size = S * s.scale * ext;
        const n = Math.round((o.grid || 4) * ext);
        const cell = size / n;
        const smp = alphaSampler(img);
        const half = size / 2;
        const cx0 = s.x + s.ox, cy0 = s.y - s.z;
        const from = o.from || { x: cx0, y: cy0 + size * 0.15 };
        const force = (o.force || 320) * u;
        const bb = a.anchor(s);
        const group = { n: 0, resolve: null };
        const done = new Promise(r => { group.resolve = r; });
        const pts = [];
        for (let j = 0; j <= n; j++) {
          pts[j] = [];
          for (let i = 0; i <= n; i++) {
            const jitter = (i > 0 && i < n && j > 0 && j < n) ? cell * 0.3 : 0;
            pts[j][i] = [-half + i * cell + rand(-jitter, jitter), -half + j * cell + rand(-jitter, jitter)];
          }
        }
        const opaque = (px, py) => {
          if (!smp) return true;
          const ix = Math.floor((px + half) / size * smp.w), iy = Math.floor((py + half) / size * smp.h);
          if (ix < 0 || iy < 0 || ix >= smp.w || iy >= smp.h) return false;
          return smp.d[(iy * smp.w + ix) * 4 + 3] > 20;
        };
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
          const p00 = pts[j][i], p10 = pts[j][i + 1], p01 = pts[j + 1][i], p11 = pts[j + 1][i + 1];
          const tris = Math.random() < 0.5 ? [[p00, p10, p11], [p00, p11, p01]] : [[p00, p10, p01], [p10, p11, p01]];
          for (const tri of tris) {
            const c = centroid(tri);
            const vis = opaque(c[0], c[1]) || tri.some(p => opaque((p[0] + c[0]) / 2, (p[1] + c[1]) / 2));
            if (!vis) continue;
            const wx = cx0 + c[0] * s.sx, wy = cy0 + c[1] * s.sy;
            const dx = wx - from.x, dy = wy - from.y, d = Math.hypot(dx, dy) || 1;
            const f = force * rand(0.5, 1.15);
            group.n++;
            scene.frags.push({
              img, w: S * s.sx * s.scale * ext, h: S * s.sy * s.scale * ext, cx: c[0] * s.sx, cy: c[1] * s.sy,
              poly: tri.map(p => [(p[0] - c[0]) * s.sx, (p[1] - c[1]) * s.sy]),
              x: wx, y: wy, vx: dx / d * f + rand(-40, 40) * u, vy: dy / d * f - (o.upward === undefined ? 220 : o.upward) * u * rand(0.4, 1),
              rot: s.rot, vr: rand(-12, 12), gravity: (o.gravity === undefined ? 1300 : o.gravity) * u, drag: o.drag || 0,
              floor: o.floor === false ? null : s.y + S * rand(0.25, 0.45), bounce: 0.35,
              age: 0, delay: 0, life: rand(0.75, 1) * (o.life || 1300), fadeStart: 0.6, alpha: s.alpha, group, edge: o.edge || null, bb
            });
          }
        }
        s.visible = false;
        if (!group.n) group.resolve();
        return done;
      },

      /** Разрезать спрайт по линии под углом angle (радианы). */
      slice(s, angle, o) {
        o = o || {};
        const img = scene.spriteImage(s, true);
        const ext = 1 + 2 * (s.pad || 0);
        const size = S * s.scale * ext, half = size / 2;
        const box = [[-half, -half], [half, -half], [half, half], [-half, half]];
        const nx = -Math.sin(angle), ny = Math.cos(angle);
        const off = (o.offset || 0) * size;
        const halves = [clipHalf(box, nx, ny, off), clipHalf(box, -nx, -ny, -off)];
        const group = { n: 0, resolve: null };
        const done = new Promise(r => { group.resolve = r; });
        const cx0 = s.x + s.ox, cy0 = s.y - s.z;
        const sep = (o.separation || 140) * u;
        const bb = a.anchor(s);
        const slide = (o.slide === undefined ? 90 : o.slide) * u;
        halves.forEach((poly, k) => {
          if (poly.length < 3) return;
          const c = centroid(poly);
          const sign = k === 0 ? -1 : 1;
          group.n++;
          scene.frags.push({
            img, w: size, h: size, cx: c[0], cy: c[1],
            poly: poly.map(p => [p[0] - c[0], p[1] - c[1]]),
            x: cx0 + c[0], y: cy0 + c[1],
            vx: nx * sign * sep * 0.5 + Math.cos(angle) * slide * (k === 0 ? 1 : -0.3),
            vy: ny * sign * sep * 0.5 + Math.sin(angle) * slide * (k === 0 ? 1 : -0.3) - 60 * u,
            rot: s.rot, vr: sign * rand(1.5, 3.5), gravity: (o.gravity || 900) * u, drag: 0.5,
            floor: s.y + S * 0.3, bounce: 0.25, age: 0, delay: o.delay || 0,
            life: o.life || 1400, fadeStart: 0.55, alpha: s.alpha, edge: o.edge || null, group, bb
          });
        });
        s.visible = false;
        if (!group.n) group.resolve();
        return done;
      },

      /** Рассыпать спрайт на частицы. opts: color, gravity, speed, sweep ('up'|'down'|'none'), shape, blend, life */
      dissolve(s, o) {
        o = o || {};
        const img = scene.spriteImage(s, true);
        const ext = 1 + 2 * (s.pad || 0);
        const size = S * s.scale * ext;
        const smp = alphaSampler(img);
        const step = o.step || 4.2;
        const cnt = Math.round(80 / step * ext);
        const cx0 = s.x + s.ox, cy0 = s.y - s.z;
        const bb = a.anchor(s);
        let maxDelay = 0;
        for (let j = 0; j < cnt; j++) for (let i = 0; i < cnt; i++) {
          const lx = (i + 0.5) / cnt, ly = (j + 0.5) / cnt;
          let color = o.color, ok = true;
          if (smp) {
            const ix = Math.floor(lx * smp.w), iy = Math.floor(ly * smp.h), k = (iy * smp.w + ix) * 4;
            ok = smp.d[k + 3] > 60;
            if (!color) color = `rgb(${smp.d[k]},${smp.d[k + 1]},${smp.d[k + 2]})`;
          } else {
            ok = Math.hypot(lx - 0.5, ly - 0.5) < 0.35;
          }
          if (!ok) continue;
          color = color || '#ddd';
          const ky = Math.max(0, Math.min(1, (ly - 0.5) * ext + 0.5)); // высота внутри клетки (без запаса кадра)
          const delay = o.sweep === 'none' ? 0 : (o.sweep === 'down' ? ky : 1 - ky) * (o.sweepMs || 500) + Math.random() * 80;
          maxDelay = Math.max(maxDelay, delay);
          const sp = (o.speed || 60) * u;
          const an = o.angle === undefined ? -Math.PI / 2 + rand(-1, 1) * (o.spread || 0.9) : o.angle + rand(-0.4, 0.4);
          scene.addParticle({
            x: cx0 + (lx - 0.5) * size * s.sx, y: cy0 + (ly - 0.5) * size * s.sy,
            vx: Math.cos(an) * sp * rand(0.3, 1), vy: Math.sin(an) * sp * rand(0.3, 1),
            gravity: (o.gravity || 0) * u, drag: o.drag || 0.8, size: o.size ? o.size * u : (size / cnt) * 0.62,
            color: Array.isArray(o.colors) ? o.colors[Math.floor(Math.random() * o.colors.length)] : color,
            shape: o.shape || 'square', blend: o.blend || 'source-over', life: rand(0.6, 1) * (o.life || 900),
            delay, fadeStart: 0.2, grow: o.grow || 0, vr: rand(-4, 4),
            floor: o.floor === undefined ? null : o.floor + rand(-0.04, 0.04) * S, bounce: o.bounce === undefined ? 0.15 : o.bounce, bb
          });
        }
        s.visible = false;
        return scene.wait(maxDelay + (o.life || 900) * 0.7);
      },

      /** Нарисовать фигуру в произвольном месте (для собственных эффектов). */
      drawPiece(ctx, type, color, x, y, size) {
        const img = view.pieceImage(type, color);
        ctx.drawImage(img, x - size / 2, y - size / 2, size, size);
      },

      /** Основной цвет стороны — для частиц. */
      sideColor(c) { return c === 'w' ? '#f4ecd8' : '#2b2730'; }
    };
    return a;
  }

  /* ---------- Стандартные анимации (используются, если набор их не задаёт) ---------- */
  const Defaults = {
    /** Обычный ход: скольжение (конь — прыжок). */
    async move(a) {
      const s = a.attacker;
      const d = Math.hypot(a.to.x - a.from.x, a.to.y - a.from.y) / a.size;
      const ms = Math.min(460, 170 + d * 55);
      const jobs = [];
      if (a.attackerType === 'n') jobs.push(a.moveTo(s, a.to.x, a.to.y, ms + 60, 'inOutQuad', { arc: a.size * 0.45 }));
      else jobs.push(a.moveTo(s, a.to.x, a.to.y, ms, 'inOutCubic'));
      if (a.rook) jobs.push(a.wait(60).then(() => a.moveTo(a.rook, a.rookTo.x, a.rookTo.y, ms, 'inOutCubic', { arc: a.size * 0.25 })));
      a.sound('move');
      await a.all(jobs);
    },
    /** Взятие по умолчанию: подход и «лопающаяся» жертва. */
    async capture(a) {
      const s = a.attacker, v = a.victim;
      const p = a.near(a.from, a.victimAt, 0.55);
      await a.moveTo(s, p.x, p.y, 320, 'inOutQuad');
      a.sound('hit');
      a.burst(v.x, v.y, { count: 18, colors: ['#fff', '#ffd76a'], speed: 200, size: 2.4 });
      await a.all(a.animate(v, { scale: 1.3, alpha: 0 }, 220, 'outQuad'), a.moveTo(s, a.to.x, a.to.y, 220, 'outQuad'));
    },
    /** Превращение пешки. */
    async promote(a, newType) {
      const s = a.attacker;
      a.sound('magic');
      a.burst(s.x, s.y, { count: 30, colors: ['#fff7c2', '#ffe066', '#ffffff'], shape: 'star', speed: 150, size: 4, life: 900, blend: 'lighter', spin: 6 });
      await a.effect(420, (ctx, t) => {
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createLinearGradient(s.x, s.y - a.size * 3, s.x, s.y + a.size * 0.5);
        g.addColorStop(0, 'rgba(255,240,180,0)');
        g.addColorStop(1, `rgba(255,240,180,${0.6 * Math.sin(Math.PI * t)})`);
        ctx.fillStyle = g;
        ctx.fillRect(s.x - a.size * 0.35, s.y - a.size * 3, a.size * 0.7, a.size * 3.5);
        s.scale = 1 + Math.sin(Math.PI * t) * 0.25;
        if (t > 0.5) s.type = newType;
      });
      s.type = newType;
      s.scale = 1;
    },

    /**
     * Мат: гибель короля. a.victim — король, a.attacker — фигура, объявившая мат (a.checkers — все шахующие),
     * a.fallDir — куда король падает на экране (+1 вправо). В конце король лежит так же, как потом на доске:
     * повёрнут на ±1.35 вокруг опоры и посерел (LC.Anim.FALLEN).
     * Можно настроить, не переписывая всё (o): windup(a, k) — своё действие, пока король ждёт удара;
     * fall — звук падения ('thud'); soul — цвет души; afterlife(a, k, dir) — что после смерти вместо души.
     */
    async mate(a, o) {
      o = o || {};
      const S = a.size, u = a.unit, k = a.victim, pp = k.puppet;
      const chk = a.checkers && a.checkers.length ? a.checkers : (a.attacker ? [a.attacker] : []);
      const dir = a.fallDir || (a.victimColor === 'w' ? -1 : 1);
      const src = chk[0] || null;
      a.focus([k].concat(chk), { zoom: 1.9, margin: { t: 2.1, b: 0.8, l: 1.1, r: 1.1 } });

      // 1. Приговор: шахующие фигуры разгораются, от них к королю ползёт красный луч, у короля стучит сердце
      const t0 = a.scene.time;
      let beam = 0, beamAl = 1, beamHot = 0;
      for (const c of chk) { c.glow = '#ff4a2e'; c.glowSize = 0; }
      const offBeam = chk.length ? a.layer(ctx => {
        if (beam <= 0 || beamAl <= 0.01) return;
        const pulse = 0.72 + 0.28 * Math.sin((a.scene.time - t0) / 65);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineCap = 'round';
        for (const c of chk) {
          const x0 = c.x, y0 = c.y + S * 0.28, x1 = lerp(x0, k.x, beam), y1 = lerp(y0, k.y + S * 0.28, beam);
          for (const [w, rgb, al] of [[0.34, '255,40,25', 0.16], [0.15, '255,80,50', 0.4], [0.05, '255,226,205', 0.95]]) {
            ctx.strokeStyle = `rgba(${rgb},${al * beamAl * (beamHot > 0 ? 1 : pulse)})`;
            ctx.lineWidth = S * w * (1 + beamHot * 1.6);
            ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
          }
        }
        ctx.restore();
      }, 'under') : () => {};
      const beat = () => a.tween(170, (e, t) => { k.scale = 1 + 0.05 * Math.sin(Math.PI * t); }, 'linear');
      const heart = () => { a.sound('heartbeat'); a.ring(k.x, k.y + S * 0.33, { to: 36, color: '#ff3b2a', flat: true, alpha: 0.7, layer: 'under' }); return beat().then(() => a.wait(40)).then(beat); };
      await a.all(
        a.tween(950, (e, t) => {
          beam = Ease.outCubic(Math.min(1, t / 0.5));
          for (const c of chk) c.glowSize = 16 * u * Math.min(1, t * 2.5);
          k.ox = Math.sin(t * 950 * 0.12) * (0.3 + 2.4 * t * t) * u;
        }, 'linear'),
        heart().then(() => a.wait(180)).then(heart),
        pp ? pp.to({ head: { r: 0.14 }, body: { r: -0.05 }, armF: { r: 0.35 }, armB: { r: 0.55 } }, 520, 'outQuad') : null,
        o.windup ? o.windup(a, k, dir) : null
      );
      k.ox = 0; k.scale = 1;

      // 2. Удар: стоп-кадр, вспышка, искры; луч вспыхивает и гаснет, камера наезжает на короля
      const hd = src ? a.dirTo(src, k) : { x: dir, y: 0 };
      a.focus([k], { zoom: 1.8, margin: { t: 2.2, b: 0.9, l: 1.4, r: 1.4 } });
      a.impact(k.x, k.y - S * 0.15, { power: 1.7, dir: { x: hd.x, y: hd.y }, target: k, slow: 420, color: '#ffd9cc' });
      a.sound('hit');
      a.sparks(k.x, k.y - S * 0.2, { count: 20, colors: ['#ffffff', '#ffc2ad', '#ff5a36'], angle: Math.atan2(hd.y, hd.x), spread: 2.2 });
      const fade = a.tween(520, (e, t) => {
        beamHot = 1 - t; beamAl = 1 - e;
        for (const c of chk) c.glowSize = 16 * u * (1 - e);
      }, 'inQuad').then(() => { offBeam(); for (const c of chk) { c.glow = null; c.glowSize = 0; } });

      // 3. Падение: качнулся, опрокинулся прочь от удара, ударился о доску; бьёт колокол
      k.pivotY = 0.4;
      await a.tween(210, e => { k.rot = -dir * 0.15 * e; }, 'outQuad');
      if (pp) pp.fall(dir, 760);
      a.sound('whoosh');
      let landed = false;
      await a.tween(760, (e, t) => {
        k.rot = lerp(-dir * 0.15, dir * 1.35, e);
        if (!landed && t > 0.36) {
          landed = true;
          const hx = k.x + dir * S * 0.72, hy = k.y + S * 0.3;
          a.sound(o.fall || 'thud'); a.sound('knell');
          a.shake(7, 340, { x: 0, y: 1 });
          a.smoke(hx, hy, { count: 12, speed: 60, size: 8, colors: ['rgba(140,120,95,0.5)', 'rgba(175,155,125,0.45)'] });
          a.ring(k.x + dir * S * 0.4, k.y + S * 0.36, { to: 70, color: 'rgba(255,255,255,0.55)', flat: true, ms: 600 });
        }
      }, 'outBounce');

      // 4. Смерть: король сереет, кукла обмякает и перестаёт дышать; душа поднимается и тает
      const ash = a.tween(800, e => {
        k.tint = FALLEN.tint; k.tintAmount = FALLEN.amount * e;
        if (pp) pp.life = 1 - e;
      }, 'inOutQuad');
      const limp = pp ? a.wait(250).then(() => pp.rest(900, 'inOutSine')) : null;
      const after = o.afterlife ? o.afterlife(a, k, dir) : soul(a, k, dir, o.soul);
      a.wait(900).then(() => a.unfocus());
      await a.all(ash, limp, after, fade);
      k.tint = FALLEN.tint; k.tintAmount = FALLEN.amount; k.rot = dir * 1.35;
    }
  };

  /** Король, павший от мата: пепельный оттенок (в анимации и потом на доске). */
  const FALLEN = { tint: '#4f4b57', amount: 0.42 };
  const fallenCache = new WeakMap();
  /** Картинка фигуры в оттенке павшего короля (как спрайт с tint FALLEN в конце анимации мата). */
  function fallenImage(img) {
    let c = fallenCache.get(img);
    if (c && c.width === img.width && c.height === img.height) return c;
    c = tinted({}, img, FALLEN.tint, FALLEN.amount);
    fallenCache.set(img, c);
    return c;
  }
  /** Куда падает король, получивший мат: прочь от шахующих фигур. +1 — к вертикали h, −1 — к вертикали a.
   *  Если шахуют с той же вертикали — белые к a, чёрные к h. */
  function fallSide(ksq, checkers, color) {
    let s = 0;
    for (const sq of checkers || []) s += Math.sign((ksq & 7) - (sq & 7));
    return s > 0 ? 1 : s < 0 ? -1 : (color === 'w' ? -1 : 1);
  }

  /** Душа: светлый силуэт встаёт из лежащего тела, поднимается, растёт и тает (невысоко — на последней
   *  горизонтали над королём мало места). */
  function soul(a, k, dir, color) {
    const S = a.size, u = a.unit, col = color || '#e4f1ff';
    const g = a.addSprite({ type: k.type, color: k.color, x: k.x, y: k.y, layer: 3 });
    Object.assign(g, { tint: col, tintAmount: 0.82, alpha: 0, glow: rgbaHex(col, 0.9), glowSize: 14 * u, shadow: false, trail: false, pivotY: 0.4, rot: k.rot });
    a.sound('soul');
    return a.wait(120).then(() => a.tween(1500, (e, t) => {
      g.rot = k.rot * (1 - Ease.outCubic(Math.min(1, t / 0.4)));
      g.z = S * 0.75 * Ease.inOutSine(t);
      g.ox = Math.sin(t * 9) * 3 * u * t;
      g.scale = 1 + 0.22 * Ease.inQuad(t);
      g.alpha = t < 0.2 ? 0.62 * t / 0.2 : 0.62 * (1 - Ease.inQuad((t - 0.2) / 0.8));
      if (Math.random() < 0.35) a.emit({ x: g.x + g.ox + rand(-0.2, 0.2) * S, y: g.y - g.z - rand(0, 0.5) * S, vx: rand(-10, 10) * u, vy: rand(-55, -25) * u, size: rand(1.4, 2.6) * u, color: col, shape: 'glow', blend: 'lighter', life: 700 });
    }, 'linear')).then(() => a.removeSprite(g));
  }

  /* ======================================================================
   *  Проигрывание хода на доске (используется контроллером).
   *  view.board в момент вызова должна содержать позицию ДО хода.
   * ====================================================================== */
  async function playMove(view, m, opts) {
    opts = opts || {};
    const set = LC.Sets.current();
    const scene = view.newScene();
    const { TYPE_CH, WHITE, FLAGS } = LC;
    const white = !!(m.piece & WHITE);
    const color = white ? 'w' : 'b';
    const type = TYPE_CH[m.piece & 7];
    const from = view.center(m.from), to = view.center(m.to);
    scene.hidden.add(m.from);
    const attacker = scene.addSprite({ type, color, x: from.x, y: from.y, layer: 2 });
    let victim = null, victimAt = to, rook = null, rookFrom = null, rookTo = null;
    if (m.captured) {
      const vsq = (m.flags & FLAGS.EP) ? m.to + (white ? -16 : 16) : m.to;
      victimAt = view.center(vsq);
      scene.hidden.add(vsq);
      victim = scene.addSprite({ type: TYPE_CH[m.captured & 7], color: white ? 'b' : 'w', x: victimAt.x, y: victimAt.y, layer: 1 });
    }
    if (m.flags & (FLAGS.KCASTLE | FLAGS.QCASTLE)) {
      const rf = (m.flags & FLAGS.KCASTLE) ? m.to + 1 : m.to - 2;
      const rt = (m.flags & FLAGS.KCASTLE) ? m.to - 1 : m.to + 1;
      rookFrom = view.center(rf); rookTo = view.center(rt);
      scene.hidden.add(rf);
      rook = scene.addSprite({ type: 'r', color, x: rookFrom.x, y: rookFrom.y, layer: 1 });
    }
    view.requestRender();
    const api = makeApi(scene, { move: m, attacker, victim, rook, from, to, victimAt, rookFrom, rookTo });
    if (opts.fast) scene.speed = 3;
    if (opts.speed) scene.speed *= opts.speed;
    const animateCapture = opts.captures !== false;
    if (victim && animateCapture) {
      api.focus([from, victimAt, to]);
      // камера следит за боем: пока атакующий идёт к жертве, кадр сужается и наезд растёт;
      // стрелок, который бьёт издалека, остаётся в кадре. Свой a.focus() в наборе заменяет это.
      if (scene.focus) {
        const n = view.size;
        scene.focus.track = () => {
          const p = attacker.visible
            ? { x: clamp(attacker.x + attacker.ox, 0, n), y: clamp(attacker.y, 0, n) }
            : to;
          return frameOf(view, [p, victimAt, to]);
        };
      }
    }
    try {
      let fn;
      if (victim && animateCapture) fn = LC.Sets.captureFor(set, type, victim.type);
      else if (victim) fn = Defaults.capture;
      else fn = LC.Sets.moveFor(set);
      await withTimeout(Promise.resolve(fn(api)), 20000);
      const dx = attacker.x - to.x, dy = attacker.y - to.y;
      if (attacker.visible && (Math.abs(dx) > 1 || Math.abs(dy) > 1 || attacker.z > 1)) {
        await api.moveTo(attacker, to.x, to.y, 180, 'outQuad');
      }
      if (m.promo) {
        const pfn = LC.Sets.promoteFor(set);
        await withTimeout(Promise.resolve(pfn(api, TYPE_CH[m.promo])), 8000);
      }
    } catch (e) {
      console.error('Ошибка в анимации набора «' + set.id + '»:', e);
    }
    view.finishScene(scene);
  }

  /* ======================================================================
   *  Мат: гибель короля на клетке ksq. view.board — позиция после матующего хода.
   *  opts.checkers — клетки шахующих фигур, opts.speed — скорость.
   *  Набор может задать свою гибель: set.mate = async a => {...} (см. Defaults.mate).
   *  После анимации король лежит: view.fallen = ksq, view.fallenSide = fallSide(...).
   * ====================================================================== */
  async function playMate(view, ksq, opts) {
    opts = opts || {};
    const set = LC.Sets.current();
    const scene = view.newScene();
    const ki = LC.pieceInfo(view.board[ksq]);
    if (!ki) { view.finishScene(scene); return; }
    const kc = view.center(ksq);
    scene.hidden.add(ksq);
    const king = scene.addSprite({ type: ki.type, color: ki.color, x: kc.x, y: kc.y, layer: 1 });
    const checkers = [];
    for (const sq of opts.checkers || []) {
      const ci = LC.pieceInfo(view.board[sq]);
      if (!ci) continue;
      const c = view.center(sq);
      scene.hidden.add(sq);
      checkers.push(scene.addSprite({ type: ci.type, color: ci.color, x: c.x, y: c.y, layer: 2 }));
    }
    const src = checkers[0] || null;
    const from = src ? { x: src.x, y: src.y } : kc;
    const api = makeApi(scene, { move: null, attacker: src, victim: king, from, to: from, victimAt: kc });
    api.checkers = checkers;
    api.fallDir = fallSide(ksq, opts.checkers, ki.color) * (view.flipped ? -1 : 1);
    if (opts.speed) scene.speed = opts.speed;
    view.requestRender();
    try {
      await withTimeout(Promise.resolve(LC.Sets.mateFor(set)(api)), 15000);
    } catch (e) {
      console.error('Ошибка в анимации мата набора «' + set.id + '»:', e);
    }
    view.finishScene(scene);
  }

  /** Кадр камеры, в который помещаются точки pts (o.margin — поля в клетках, o.zoom — наибольшее увеличение). */
  function frameOf(view, pts, o) {
    o = o || {};
    const S = view.sq, m = Object.assign({ l: 0.9, r: 0.9, t: 1.5, b: 0.75 }, o.margin);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const q of pts) {
      if (!q) continue;
      x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y);
    }
    if (x0 === Infinity) return null;
    x0 -= m.l * S; x1 += m.r * S; y0 -= m.t * S; y1 += m.b * S;
    const bw = x1 - x0, bh = y1 - y0, size = view.size;
    let z = Math.min(o.zoom || 1.6, size / bw, size / bh);
    if (z < 1.12) z = 1;
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    return { x: cx, y: cy, z, box: [x0, y0, x1, y1], zmax: o.zoom || 1.6, dc: { x: cx, y: cy + S * 0.25, r: Math.max(S * 0.95, 0.27 * Math.hypot(bw, bh)) } };
  }

  /** Не дольше ms — по времени, пока вкладка видна: в свёрнутой кадры стоят, и анимация ждёт возвращения целой. */
  function withTimeout(p, ms) {
    let iv = 0;
    const limit = new Promise(r => {
      let left = ms, last = performance.now();
      iv = setInterval(() => {
        const now = performance.now();
        // долгий промежуток между тиками — браузер придерживал таймер в фоне: не в счёт
        if (!(root.document && root.document.hidden)) left -= Math.min(now - last, 500);
        last = now;
        if (left <= 0) r();
      }, 250);
    });
    return Promise.race([p, limit]).finally(() => clearInterval(iv));
  }

  LC.Anim = { Ease, Sprite, Scene, makeApi, playMove, playMate, Defaults, Decals, FALLEN, fallenImage, fallSide, soul, seeded, lerp, clamp, rand };
})(typeof window !== 'undefined' ? window : globalThis);
