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
        trail: true // шлейф при быстром движении
      }, o);
      this._hist = null;
    }
  }

  // шлейф: [запаздывание, мс; прозрачность]
  const TRAIL = [[70, 0.1], [45, 0.17], [22, 0.27]];

  /* ---- мягкие «пятна» для частиц (кэш по цвету) ---- */
  const dotCache = new Map();
  function softDot(color) {
    let c = dotCache.get(color);
    if (c) return c;
    c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, color);
    gr.addColorStop(0.4, color);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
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

    effect(ms, draw, layer) {
      return new Promise(resolve => {
        this.effects.push({ start: this.time, dur: Math.max(1, ms), draw, layer: layer || 'over', resolve });
      });
    }
    layer(draw, layer) {
      const e = { start: this.time, dur: Infinity, draw, layer: layer || 'over', resolve() {} };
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
      const dt = Math.min(rawDt, 50) * this.speed;
      this.time += dt;
      const now = this.time;

      for (let i = 0; i < this.tweens.length; i++) {
        const tw = this.tweens[i];
        let t = tw.dur <= 0 ? 1 : (now - tw.start) / tw.dur;
        if (t > 1) t = 1;
        if (tw.fn) { try { tw.fn(tw.ease(t), t); } catch (e) { console.error(e); } }
        if (t >= 1) { this.tweens.splice(i--, 1); tw.resolve(); }
      }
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
      return { x: rand(-a, a), y: rand(-a, a) };
    }

    /* ---------------------------- Отрисовка ---------------------------- */
    drawEffects(ctx, layer) {
      for (const e of this.effects) {
        if (e.layer !== layer) continue;
        const el = this.time - e.start;
        const t = e.dur === Infinity ? el : clamp(el / e.dur, 0, 1);
        ctx.save();
        try { e.draw(ctx, t, el, this); } catch (err) { console.error(err); }
        ctx.restore();
      }
    }

    spriteImage(s) {
      return s.image || this.view.pieceImage(s.type, s.color);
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
        ctx.drawImage(img, -S / 2, -S / 2, S, S);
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
        ctx.drawImage(img, -S / 2, -S / 2, S, S);
        ctx.restore();
      }
    }

    drawFrags(ctx) {
      for (const f of this.frags) {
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

    drawParticles(ctx) {
      for (const p of this.particles) {
        if (p.age < 0) continue;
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

  function tinted(s, img) {
    let c = s._tc;
    if (!c || c.width !== img.width || c.height !== img.height) {
      c = s._tc = document.createElement('canvas');
      c.width = img.width; c.height = img.height;
    }
    const g = c.getContext('2d');
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    g.clearRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    g.globalAlpha = clamp(s.tintAmount, 0, 1);
    g.fillStyle = s.tint;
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

      shake(amp, ms) { scene.shake = { amp: amp * u, start: scene.time, dur: ms || 300 }; },
      flash(color, ms, alpha) { scene.flashes.push({ color: color || '#fff', start: scene.time, dur: ms || 200, alpha: alpha === undefined ? 0.5 : alpha }); },

      effect: (ms, draw, layer) => scene.effect(ms, draw, layer),
      layer: (draw, layer) => scene.layer(draw, layer),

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
        const img = scene.spriteImage(s);
        const size = S * s.scale;
        const n = o.grid || 4;
        const cell = size / n;
        const smp = alphaSampler(img);
        const half = size / 2;
        const cx0 = s.x + s.ox, cy0 = s.y - s.z;
        const from = o.from || { x: cx0, y: cy0 + size * 0.15 };
        const force = (o.force || 320) * u;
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
              img, w: S * s.sx * s.scale, h: S * s.sy * s.scale, cx: c[0] * s.sx, cy: c[1] * s.sy,
              poly: tri.map(p => [(p[0] - c[0]) * s.sx, (p[1] - c[1]) * s.sy]),
              x: wx, y: wy, vx: dx / d * f + rand(-40, 40) * u, vy: dy / d * f - (o.upward === undefined ? 220 : o.upward) * u * rand(0.4, 1),
              rot: s.rot, vr: rand(-12, 12), gravity: (o.gravity === undefined ? 1300 : o.gravity) * u, drag: o.drag || 0,
              floor: o.floor === false ? null : s.y + S * rand(0.25, 0.45), bounce: 0.35,
              age: 0, delay: 0, life: rand(0.75, 1) * (o.life || 1300), fadeStart: 0.6, alpha: s.alpha, group, edge: o.edge || null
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
        const img = scene.spriteImage(s);
        const size = S * s.scale, half = size / 2;
        const box = [[-half, -half], [half, -half], [half, half], [-half, half]];
        const nx = -Math.sin(angle), ny = Math.cos(angle);
        const off = (o.offset || 0) * size;
        const halves = [clipHalf(box, nx, ny, off), clipHalf(box, -nx, -ny, -off)];
        const group = { n: 0, resolve: null };
        const done = new Promise(r => { group.resolve = r; });
        const cx0 = s.x + s.ox, cy0 = s.y - s.z;
        const sep = (o.separation || 140) * u;
        const slide = (o.slide === undefined ? 90 : o.slide) * u;
        halves.forEach((poly, k) => {
          if (poly.length < 3) return;
          const c = centroid(poly);
          const sign = k === 0 ? -1 : 1;
          group.n++;
          scene.frags.push({
            img, w: S * s.scale, h: S * s.scale, cx: c[0], cy: c[1],
            poly: poly.map(p => [p[0] - c[0], p[1] - c[1]]),
            x: cx0 + c[0], y: cy0 + c[1],
            vx: nx * sign * sep * 0.5 + Math.cos(angle) * slide * (k === 0 ? 1 : -0.3),
            vy: ny * sign * sep * 0.5 + Math.sin(angle) * slide * (k === 0 ? 1 : -0.3) - 60 * u,
            rot: s.rot, vr: sign * rand(1.5, 3.5), gravity: (o.gravity || 900) * u, drag: 0.5,
            floor: s.y + S * 0.3, bounce: 0.25, age: 0, delay: o.delay || 0,
            life: o.life || 1400, fadeStart: 0.55, alpha: s.alpha, edge: o.edge || null, group
          });
        });
        s.visible = false;
        if (!group.n) group.resolve();
        return done;
      },

      /** Рассыпать спрайт на частицы. opts: color, gravity, speed, sweep ('up'|'down'|'none'), shape, blend, life */
      dissolve(s, o) {
        o = o || {};
        const img = scene.spriteImage(s);
        const size = S * s.scale;
        const smp = alphaSampler(img);
        const step = o.step || 4.2;
        const cnt = Math.round(80 / step);
        const cx0 = s.x + s.ox, cy0 = s.y - s.z;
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
          const delay = o.sweep === 'none' ? 0 : (o.sweep === 'down' ? ly : 1 - ly) * (o.sweepMs || 500) + Math.random() * 80;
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
            floor: o.floor === undefined ? null : o.floor + rand(-0.04, 0.04) * S, bounce: o.bounce === undefined ? 0.15 : o.bounce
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
    }
  };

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

  function withTimeout(p, ms) {
    return Promise.race([p, new Promise(r => setTimeout(r, ms))]);
  }

  LC.Anim = { Ease, Sprite, Scene, makeApi, playMove, Defaults, lerp, clamp, rand };
})(typeof window !== 'undefined' ? window : globalThis);
