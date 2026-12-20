/* ==========================================================================
 *  Погода над доской (LC.Weather): пока — снегопад.
 *
 *  Идёт, если у темы доски набора фигур weather: 'snow', тема набора включена
 *  в настройках и включена «Погода набора». Рисуется на своём прозрачном холсте
 *  поверх доски (щелчки проходят сквозь него) примерно 30 кадров в секунду —
 *  доску ради снега перерисовывать не нужно. В свёрнутой вкладке и при системной
 *  настройке «уменьшить движение» снег не идёт.
 * ========================================================================== */
(function (root) {
  'use strict';
  const LC = root.LC;
  const LAYERS = [0.45, 0.72, 1];   // глубина: дальние снежинки мельче, медленнее и прозрачнее

  class Weather {
    constructor(view) {
      this.view = view;
      this.enabled = true;   // настройка «Погода набора»
      this.kind = null;      // что идёт сейчас: 'snow' или null
      this.flakes = [];
      this.cv = null; this.g = null;
      this.raf = 0; this.last = 0; this.time = 0;
      this.reduce = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : null;
      const upd = () => this.update();
      if (LC.Sets && LC.Sets.onChange) LC.Sets.onChange(upd);
      document.addEventListener('visibilitychange', upd);
      if (this.reduce && this.reduce.addEventListener) this.reduce.addEventListener('change', upd);
      this.update();
    }

    /** Какая погода должна быть сейчас: по теме набора и настройкам. */
    want() {
      const v = this.view;
      if (!this.enabled || !v.useSetTheme || document.hidden || (this.reduce && this.reduce.matches)) return null;
      const th = LC.Sets.boardTheme(LC.Sets.current());
      return th && th.weather === 'snow' ? 'snow' : null;
    }
    update() {
      const k = this.want();
      if (k === this.kind) return;
      // вкладку свернули — снежинки остаются на местах; сменили набор — снег начнётся заново
      if (!k && !document.hidden) this.flakes = [];
      this.kind = k;
      if (k) this.start(); else this.stop();
    }

    start() {
      if (!this.cv) {
        const wrap = this.view.canvas.parentElement;
        if (!wrap) return;
        this.cv = document.createElement('canvas');
        this.cv.className = 'board-weather';
        this.cv.setAttribute('aria-hidden', 'true');
        wrap.insertBefore(this.cv, this.view.canvas.nextSibling);
        this.g = this.cv.getContext('2d');
      }
      this.cv.style.display = '';
      this.last = 0;
      if (!this.raf) this.raf = requestAnimationFrame(t => this.frame(t));
    }
    stop() {
      if (this.raf) cancelAnimationFrame(this.raf);
      this.raf = 0;
      if (this.cv) { this.cv.style.display = 'none'; this.g.clearRect(0, 0, this.cv.width, this.cv.height); }
    }

    frame(now) {
      this.raf = 0;
      if (!this.kind) return;
      this.raf = requestAnimationFrame(t => this.frame(t));
      if (this.last && now - this.last < 30) return;   // ~30 кадров в секунду
      const dt = this.last ? Math.min(0.1, (now - this.last) / 1000) : 0;
      this.last = now;
      if (!this.fit()) return;
      this.step(dt);
      this.draw();
    }

    /** Размер холста по размеру доски; число снежинок — по площади. */
    fit() {
      const cv = this.cv, w = cv.clientWidth, h = cv.clientHeight;
      if (!w || !h) return false;
      const dpr = Math.min(2, root.devicePixelRatio || 1);
      const W = Math.round(w * dpr), H = Math.round(h * dpr);
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      this.w = w; this.h = h; this.dpr = dpr;
      const n = Math.min(170, Math.round(w * h / 2400));
      while (this.flakes.length < n) this.flakes.push(this.flake(Math.random()));
      if (this.flakes.length > n) this.flakes.length = n;
      return true;
    }
    flake(y) {
      return { x: Math.random(), y, z: LAYERS[Math.floor(Math.random() * LAYERS.length)], ph: Math.random() * 6.28, fr: 0.6 + Math.random() * 0.8, k: 0.8 + Math.random() * 0.4 };
    }

    step(dt) {
      this.time += dt;
      const wind = 0.012 * Math.sin(this.time * 0.13);   // ветер то слева, то справа
      for (const f of this.flakes) {
        f.y += (0.045 + 0.075 * f.z) * f.k * dt;
        f.x += wind * f.z * dt;
        if (f.y > 1.03) { Object.assign(f, this.flake(-0.03)); }
        if (f.x < -0.03) f.x += 1.06; else if (f.x > 1.03) f.x -= 1.06;
      }
    }

    draw() {
      const g = this.g, w = this.w, h = this.h, s = Math.max(0.6, w / 520);
      g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      for (const z of LAYERS) {
        const pts = [];
        for (const f of this.flakes) {
          if (f.z !== z) continue;
          const x = (f.x + Math.sin(this.time * f.fr + f.ph) * 0.012 * z) * w, y = f.y * h, r = (0.9 + 2.3 * z * z) * f.k * s;
          pts.push(x, y, r);
        }
        // тень снизу-справа — чтобы снежинку было видно и над белым снегом
        g.fillStyle = `rgba(50,85,130,${0.22 * z})`;
        g.beginPath();
        for (let i = 0; i < pts.length; i += 3) { const r = pts[i + 2]; g.moveTo(pts[i] + r * 0.35 + r, pts[i + 1] + r * 0.45); g.arc(pts[i] + r * 0.35, pts[i + 1] + r * 0.45, r, 0, Math.PI * 2); }
        g.fill();
        g.fillStyle = `rgba(255,255,255,${0.45 + 0.5 * z})`;
        g.beginPath();
        for (let i = 0; i < pts.length; i += 3) { const r = pts[i + 2]; g.moveTo(pts[i] + r, pts[i + 1]); g.arc(pts[i], pts[i + 1], r, 0, Math.PI * 2); }
        g.fill();
      }
    }
  }

  LC.Weather = Weather;
})(typeof window !== 'undefined' ? window : globalThis);
