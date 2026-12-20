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
 *    drawFallen(ctx, type, color, size) // необязательно: король после мата, 'lie' или 'stand' (см. fallenImage)
 *    boardTheme: { light: '#..', dark: '#..', frame: '#..' } // необязательно
 *    material: { w: [блик, гладкость], b: [...] }  // необязательно: материал фигур для WebGL (0..1)
 *    drawMaterial(ctx, type, color, size)          // необязательно: карта материалов (R — блик, G — гладкость, B — свечение)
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
  /** Набор из цепочки, который рисует эту фигуру (своей картинкой или drawPiece). */
  function drawerOf(set, type, color) {
    for (const s of chain(set)) {
      if (s._img && s._img[color + type.toUpperCase()]) return s;
      if (s.images && !s.drawPiece) continue;
      if (s.drawPiece) return s;
    }
    return null;
  }
  // материал фигуры без карты материалов: [блик, гладкость, свечение]
  const MAT_DEFAULT = [0.2, 0.35, 0];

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
      // для WebGL: карта материалов (рисуется, когда понадобится) и материал по умолчанию
      const d = drawerOf(set, type, color);
      const md = d && d.material;
      c._md = md ? (md[color] || md.w || md) : MAT_DEFAULT;
      if (d && d.drawMaterial && !(d._img && d._img[color + type.toUpperCase()])) {
        c._mat = () => {
          if (c._mc === undefined) {
            const m = document.createElement('canvas');
            m.width = m.height = px;
            try { d.drawMaterial(m.getContext('2d'), type, color, px); c._mc = m; } catch (e) { console.error('Карта материалов', set.id, e); c._mc = null; }
          }
          return c._mc;
        };
      }
      if (cache.size > 400) cache.clear();
      cache.set(key, c);
      return c;
    },

    /**
     * Король после мата, если набор рисует его по-своему (set.drawFallen(ctx, type, color, size) возвращает
     * 'lie' или 'stand'): холст px×px или null — тогда лежит обычная фигура. У холста _lie: true — фигура,
     * которая лежит (доска поворачивает её и делает пепельной), false — рисунок остаётся как есть (лужица).
     */
    fallenImage(set, color, type, px) {
      const d = chain(set).find(s => s.drawFallen);
      if (!d) return null;
      px = Math.max(8, Math.round(px));
      const key = 'fallen|' + set.id + '|' + color + type + '|' + px;
      if (cache.has(key)) return cache.get(key);
      let c = document.createElement('canvas');
      c.width = c.height = px;
      let how = false;
      try { how = d.drawFallen(c.getContext('2d'), type, color, px); } catch (e) { console.error('Павший король', set.id, e); }
      if (how === 'lie' || how === 'stand') {
        c._lie = how === 'lie';
        const md = d.material;
        c._md = md ? (md[color] || md.w || md) : MAT_DEFAULT;
        if (d.drawFallenMaterial) {
          c._mat = () => {
            if (c._mc === undefined) {
              const m = document.createElement('canvas');
              m.width = m.height = px;
              try { d.drawFallenMaterial(m.getContext('2d'), type, color, px); c._mc = m; } catch (e) { console.error('Карта материалов', set.id, e); c._mc = null; }
            }
            return c._mc;
          };
        }
      } else c = null;
      if (cache.size > 400) cache.clear();
      cache.set(key, c);
      return c;
    },

    /** Карта материалов картинки фигуры или кадра куклы (для WebGL): холст того же размера
     *  или null. Каналы: R — сила блика, G — гладкость, B — свечение. */
    materialOf(cv) {
      const m = cv && cv._mat;
      if (!m) return null;
      return typeof m === 'function' ? m() : m;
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
