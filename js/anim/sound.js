/* ==========================================================================
 *  Звуки, синтезируемые через WebAudio (без файлов).
 *  Имена: move, capture, hit, thud, whoosh, slash, boom, zap, laser, magic,
 *         shatter, spark, check, error, success, win, lose, click,
 *         heartbeat, knell, soul (мат: стук сердца, погребальный колокол, душа)
 *  Свой звук: LC.Sound.define('имя', (ctx, out, opts) => { ... })
 * ========================================================================== */
(function (root) {
  'use strict';
  const LC = root.LC;

  let ctx = null, master = null, noiseBuf = null;

  function ensure() {
    if (!ctx) {
      const AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = Sound.volume;
      master.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function env(g, t, a, peak, d) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }

  function noise(c, out, o) {
    const t = c.currentTime + (o.delay || 0);
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    const f = c.createBiquadFilter();
    f.type = o.filter || 'lowpass';
    f.frequency.setValueAtTime(o.f0 || 1000, t);
    if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t + (o.sweep || o.dur || 0.2));
    f.Q.value = o.q || 1;
    const g = c.createGain();
    env(g, t, o.attack || 0.005, o.gain || 0.5, o.dur || 0.2);
    src.connect(f); f.connect(g); g.connect(out);
    src.start(t, Math.random() * 0.5);
    src.stop(t + (o.attack || 0.005) + (o.dur || 0.2) + 0.05);
  }

  function tone(c, out, o) {
    const t = c.currentTime + (o.delay || 0);
    const osc = c.createOscillator();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f0 || 440, t);
    if (o.f1) osc.frequency.exponentialRampToValueAtTime(o.f1, t + (o.sweep || o.dur || 0.2));
    const g = c.createGain();
    env(g, t, o.attack || 0.005, o.gain || 0.3, o.dur || 0.2);
    osc.connect(g); g.connect(out);
    osc.start(t);
    osc.stop(t + (o.attack || 0.005) + (o.dur || 0.2) + 0.05);
  }

  const SFX = {
    click: (c, o) => tone(c, o, { f0: 1200, dur: 0.03, gain: 0.08, type: 'square' }),
    move: (c, o) => { noise(c, o, { f0: 900, dur: 0.07, gain: 0.35 }); tone(c, o, { f0: 180, f1: 90, dur: 0.08, gain: 0.25 }); },
    capture: (c, o) => { noise(c, o, { f0: 1400, dur: 0.1, gain: 0.5 }); tone(c, o, { f0: 220, f1: 70, dur: 0.15, gain: 0.35 }); },
    hit: (c, o) => { noise(c, o, { f0: 1800, f1: 400, dur: 0.09, gain: 0.6 }); tone(c, o, { f0: 140, f1: 55, dur: 0.18, gain: 0.45 }); },
    thud: (c, o) => { noise(c, o, { f0: 350, dur: 0.25, gain: 0.7 }); tone(c, o, { f0: 90, f1: 40, dur: 0.3, gain: 0.6 }); },
    whoosh: (c, o) => noise(c, o, { filter: 'bandpass', f0: 300, f1: 2400, sweep: 0.28, dur: 0.3, attack: 0.08, gain: 0.45, q: 2 }),
    slash: (c, o) => {
      noise(c, o, { filter: 'highpass', f0: 1500, f1: 6000, sweep: 0.12, dur: 0.14, gain: 0.5 });
      tone(c, o, { f0: 2500, dur: 0.4, gain: 0.06, type: 'triangle', delay: 0.04 });
      tone(c, o, { f0: 3700, dur: 0.3, gain: 0.04, type: 'sine', delay: 0.04 });
    },
    boom: (c, o) => {
      noise(c, o, { f0: 600, f1: 80, sweep: 0.9, dur: 1.0, gain: 0.9, attack: 0.01 });
      tone(c, o, { f0: 80, f1: 28, dur: 0.8, gain: 0.7 });
    },
    zap: (c, o) => { tone(c, o, { f0: 1600, f1: 180, dur: 0.28, gain: 0.12, type: 'sawtooth' }); noise(c, o, { filter: 'bandpass', f0: 3000, dur: 0.2, gain: 0.2, q: 4 }); },
    laser: (c, o) => tone(c, o, { f0: 2200, f1: 260, dur: 0.16, gain: 0.12, type: 'square' }),
    magic: (c, o) => {
      [1046, 1318, 1568, 2093, 2637].forEach((f, i) => tone(c, o, { f0: f, dur: 0.5, gain: 0.08, type: 'triangle', delay: i * 0.06 }));
      noise(c, o, { filter: 'highpass', f0: 5000, dur: 0.5, gain: 0.06, attack: 0.1 });
    },
    shatter: (c, o) => {
      for (let i = 0; i < 7; i++) noise(c, o, { filter: 'highpass', f0: 2500 + Math.random() * 3000, dur: 0.06 + Math.random() * 0.08, gain: 0.3, delay: Math.random() * 0.25 });
      tone(c, o, { f0: 120, f1: 60, dur: 0.2, gain: 0.3 });
    },
    spark: (c, o) => noise(c, o, { filter: 'highpass', f0: 4000, dur: 0.05, gain: 0.25 }),
    check: (c, o) => { tone(c, o, { f0: 660, dur: 0.12, gain: 0.12, type: 'triangle' }); tone(c, o, { f0: 880, dur: 0.2, gain: 0.12, type: 'triangle', delay: 0.11 }); },
    error: (c, o) => tone(c, o, { f0: 170, dur: 0.18, gain: 0.12, type: 'square' }),
    success: (c, o) => [784, 988, 1175, 1568].forEach((f, i) => tone(c, o, { f0: f, dur: 0.25, gain: 0.1, type: 'triangle', delay: i * 0.07 })),
    win: (c, o) => [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(c, o, { f0: f, dur: i === 5 ? 0.6 : 0.18, gain: 0.12, type: 'triangle', delay: i * 0.13 })),
    lose: (c, o) => [392, 349, 311, 262].forEach((f, i) => tone(c, o, { f0: f, dur: 0.3, gain: 0.1, type: 'triangle', delay: i * 0.18 })),
    // мат: стук сердца («тук-тук»), погребальный колокол (низкий гул с негармоническими обертонами
    // и долгим затуханием) и вздох улетающей души
    heartbeat: (c, o) => {
      tone(c, o, { f0: 64, f1: 42, dur: 0.16, gain: 0.6 }); noise(c, o, { f0: 170, dur: 0.09, gain: 0.3 });
      tone(c, o, { f0: 58, f1: 38, dur: 0.2, gain: 0.45, delay: 0.21 }); noise(c, o, { f0: 150, dur: 0.11, gain: 0.22, delay: 0.21 });
    },
    knell: (c, o) => {
      [[0.5, 0.12, 3.4], [1, 0.16, 2.8], [1.19, 0.08, 2.2], [1.5, 0.055, 1.7], [2, 0.07, 1.9], [2.52, 0.03, 1.3], [3.01, 0.022, 1.0]]
        .forEach(([k, g, d]) => tone(c, o, { f0: 147 * k, dur: d, gain: g, attack: 0.004 }));
      noise(c, o, { filter: 'bandpass', f0: 1700, dur: 0.06, gain: 0.14, q: 3 });
    },
    soul: (c, o) => {
      noise(c, o, { filter: 'bandpass', f0: 420, f1: 2600, sweep: 1.3, dur: 1.3, attack: 0.35, gain: 0.16, q: 5 });
      tone(c, o, { f0: 523, f1: 1046, sweep: 1.4, dur: 1.4, gain: 0.025, attack: 0.4 });
      tone(c, o, { f0: 659, f1: 1318, sweep: 1.4, dur: 1.4, gain: 0.02, attack: 0.5 });
    }
  };

  const Sound = {
    enabled: true,
    volume: 0.6,
    play(name, opts) {
      if (!this.enabled) return;
      const fn = SFX[name];
      if (!fn) return;
      const c = ensure();
      if (!c) return;
      try { fn(c, master, opts || {}); } catch (e) { /* звук не критичен */ }
    },
    setVolume(v) { this.volume = v; if (master) master.gain.value = v; },
    define(name, fn) { SFX[name] = (c, out, o) => fn(c, out, o, { noise: (x) => noise(c, out, x), tone: (x) => tone(c, out, x) }); },
    names() { return Object.keys(SFX); },
    unlock() { ensure(); }
  };

  LC.Sound = Sound;
})(typeof window !== 'undefined' ? window : globalThis);
