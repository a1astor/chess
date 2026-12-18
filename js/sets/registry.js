/* ==========================================================================
 *  Реестр наборов фигур.
 *
 *  LC.Sets.register({
 *    id: 'myset', name: 'Мой набор', author: 'Я', extends: 'classic',
 *    drawPiece(ctx, type, color, size) { ... },   // или images: {...}
 *    captures: { p: async a => {...}, n: ..., 'q>k': ..., '*': ... },
 *    move: async a => {...},        // обычный ход (необязательно)
 *    promote: async (a, newType) => {...}, // превращение (необязательно)
 *    mate: async a => {...},        // мат: гибель короля (необязательно, a.victim — король)
 *    boardTheme: { light: '#..', dark: '#..', frame: '#..' } // необязательно
 *  })
 *
 *  Поиск анимации взятия: «атакующий>жертва» → «атакующий» → «*»,
 *  затем то же самое у родителя (extends) и, наконец, стандартная.
 * ========================================================================== */
(function (root) {
  'use strict';
  const LC = root.LC;

  const sets = new Map();
  const cache = new Map();
  const listeners = [];
  let currentId = 'classic';

  const TYPES = ['p', 'n', 'b', 'r', 'q', 'k'];

  function emit() { listeners.forEach(fn => { try { fn(); } catch (e) { console.error(e); } }); }

  function chain(set) {
    const out = [];
    const seen = new Set();
    let s = set;
    while (s && !seen.has(s.id)) {
      out.push(s); seen.add(s.id);
      s = s.extends ? sets.get(s.extends) : null;
    }
    return out;
  }

  function loadImages(set) {
    const spec = set.images;
    const urls = {};
    for (const c of ['w', 'b']) for (const t of TYPES) {
      const key = c + t.toUpperCase();
      if (spec[key]) urls[key] = spec[key];
      else if (spec.base) urls[key] = spec.base + (spec.pattern ? spec.pattern.replace('{color}', c).replace('{type}', t).replace('{TYPE}', t.toUpperCase()) : key) + (spec.ext || '.png');
    }
    set._img = {};
    let left = Object.keys(urls).length;
    Object.entries(urls).forEach(([key, url]) => {
      const im = new Image();
      im.onload = im.onerror = () => {
        if (im.naturalWidth) set._img[key] = im;
        else console.warn('Набор «' + set.id + '»: не удалось загрузить ' + url);
        if (--left === 0) { clearCache(set.id); emit(); }
      };
      im.src = url;
    });
  }

  function clearCache(id) {
    for (const k of Array.from(cache.keys())) if (!id || k.startsWith(id + '|')) cache.delete(k);
  }

  /** Нарисовать фигуру набора в квадрат size×size. */
  function drawInto(set, ctx, type, color, size) {
    for (const s of chain(set)) {
      if (s._img) {
        const im = s._img[color + type.toUpperCase()];
        if (im) {
          const k = Math.min(size / im.naturalWidth, size / im.naturalHeight) * (s.imageScale || 1);
          const w = im.naturalWidth * k, h = im.naturalHeight * k;
          ctx.drawImage(im, (size - w) / 2, (size - h) / 2 + (s.imageOffsetY || 0) * size, w, h);
          return;
        }
        if (s.images && !s.drawPiece) continue;
      }
      if (s.drawPiece) { s.drawPiece(ctx, type, color, size); return; }
    }
  }

  const Sets = {
    TYPES,
    register(def) {
      if (!def || !def.id) throw new Error('Набор фигур должен иметь id');
      const set = Object.assign({ name: def.id, captures: {} }, def);
      sets.set(set.id, set);
      clearCache(set.id);
      if (set.images) loadImages(set);
      emit();
      return set;
    },
    unregister(id) {
      if (id === 'classic') return;
      sets.delete(id);
      clearCache(id);
      if (currentId === id) currentId = 'classic';
      emit();
    },
    get(id) { return sets.get(id) || null; },
    list() { return Array.from(sets.values()); },
    current() { return sets.get(currentId) || sets.get('classic') || sets.values().next().value; },
    use(id) { if (sets.has(id)) { currentId = id; emit(); } },
    onChange(fn) { listeners.push(fn); },
    chain,

    captureFor(set, at, vt) {
      for (const s of chain(set)) {
        const c = s.captures || {};
        if (c[at + '>' + vt]) return c[at + '>' + vt];
        if (c[at]) return c[at];
        if (c['*']) return c['*'];
      }
      return LC.Anim.Defaults.capture;
    },
    moveFor(set) {
      for (const s of chain(set)) if (s.move) return s.move;
      return LC.Anim.Defaults.move;
    },
    promoteFor(set) {
      for (const s of chain(set)) if (s.promote) return s.promote;
      return LC.Anim.Defaults.promote;
    },
    mateFor(set) {
      for (const s of chain(set)) if (s.mate) return s.mate;
      return LC.Anim.Defaults.mate;
    },
    boardTheme(set) {
      for (const s of chain(set)) if (s.boardTheme) return s.boardTheme;
      return null;
    },

    /** Кэшированное изображение фигуры (canvas) размером px×px. */
    image(set, color, type, px) {
      px = Math.max(8, Math.round(px));
      const key = set.id + '|' + color + type + '|' + px;
      let c = cache.get(key);
      if (c) return c;
      c = document.createElement('canvas');
      c.width = c.height = px;
      const g = c.getContext('2d');
      try { drawInto(set, g, type, color, px); } catch (e) { console.error('Ошибка рисования фигуры', set.id, e); }
      if (cache.size > 400) cache.clear();
      cache.set(key, c);
      return c;
    },

    /** Загрузить набор из текста JS-файла (выполняет код набора). */
    loadFromCode(code, sourceName) {
      const before = new Set(sets.keys());
      // eslint-disable-next-line no-new-func
      new Function('LC', code + '\n//# sourceURL=' + (sourceName || 'user-set.js'))(LC);
      return Array.from(sets.keys()).filter(k => !before.has(k));
    }
  };

  LC.Sets = Sets;
})(typeof window !== 'undefined' ? window : globalThis);
