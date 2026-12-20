/* ==========================================================================
 *  Хранилище: настройки (localStorage) и база партий (IndexedDB,
 *  с запасным вариантом через localStorage).
 * ========================================================================== */
(function (root) {
  'use strict';
  const LC = root.LC;
  const PREFIX = 'livingchess.';

  const KV = {
    get(key, def) {
      try { const v = localStorage.getItem(PREFIX + key); return v === null ? def : JSON.parse(v); }
      catch (e) { return def; }
    },
    set(key, val) {
      try { localStorage.setItem(PREFIX + key, JSON.stringify(val)); return true; }
      catch (e) { console.warn('Не удалось сохранить', key, e); return false; }
    },
    remove(key) { try { localStorage.removeItem(PREFIX + key); } catch (e) { /* */ } }
  };

  const DEFAULT_SETTINGS = {
    pieceSet: 'classic', theme: 'wood', useSetTheme: true, weather: true, coords: true, showTargets: true,
    board3d: false,
    renderer: 'webgl',
    light: 'auto',       // освещение (WebGL): auto — по теме доски | day | dusk — вечер | night — ночь, светятся факелы и руны
    evalBar: 'engine',   // шкала перевеса у доски: engine — оценка движка | material — по материалу | off
    animCaptures: true, animCinema: true, animMoves: true, animReplay: true, sound: true, volume: 0.6,
    animPace: 'normal',  // темп анимации: normal (×1) | fast (×2) | instant (без анимации)
    animSpeed: 1,        // старый ползунок скорости: больше не используется, нужен только для перевода в animPace
    autoQueen: false, premoves: true, enemyMoves: true, aiLevel: 2, playerName: '',  // пустое имя — «Игрок» на языке интерфейса
    timeControl: 'none',         // контроль времени новой партии: id из LC.TimeControls
    tcCustom: { min: 10, inc: 5 }  // «своё»: минуты на партию и добавка за ход в секундах
  };
  const PACES = ['normal', 'fast', 'instant'];

  /** Сохранённые настройки поверх значений по умолчанию. Темпа ещё нет — он один раз выводится
   *  из старого ползунка animSpeed (от ×1.5 — «быстро») и сразу записывается. */
  function loadSettings() {
    let stored = KV.get('settings', {});
    if (!stored || typeof stored !== 'object') stored = {};
    const data = Object.assign({}, DEFAULT_SETTINGS, stored);
    if (!PACES.includes(stored.animPace)) {
      data.animPace = stored.animPace === undefined && +stored.animSpeed >= 1.5 ? 'fast' : 'normal';
      if (Object.keys(stored).length) KV.set('settings', data);   // новичку ничего не пишем
    }
    return data;
  }

  const Settings = {
    PACES,
    data: loadSettings(),
    get(k) { return this.data[k]; },
    set(k, v) { this.data[k] = v; KV.set('settings', this.data); }
  };

  /* -------------------------- База партий -------------------------- */
  const DB_NAME = 'living-chess', STORE = 'games';
  let dbp = null;

  function openDB() {
    if (dbp) return dbp;
    dbp = new Promise((resolve) => {
      if (!root.indexedDB) return resolve(null);
      let req;
      try { req = indexedDB.open(DB_NAME, 1); } catch (e) { return resolve(null); }
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => { console.warn('IndexedDB недоступна, используется localStorage'); resolve(null); };
    });
    return dbp;
  }

  function tx(db, mode, fn) {
    return new Promise((resolve, reject) => {
      const t = db.transaction(STORE, mode);
      const st = t.objectStore(STORE);
      let result;
      Promise.resolve(fn(st, r => { result = r; })).catch(reject);
      t.oncomplete = () => resolve(result);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error);
    });
  }

  // запасной вариант
  const Fallback = {
    load() { return KV.get('games', []); },
    save(list) { return KV.set('games', list); },
    nextId(list) { return list.reduce((m, g) => Math.max(m, g.id), 0) + 1; }
  };

  const GameStore = {
    async all() {
      const db = await openDB();
      if (!db) return Fallback.load();
      return tx(db, 'readonly', (st, done) => {
        const r = st.getAll();
        r.onsuccess = () => done(r.result);
      });
    },
    async get(id) {
      const db = await openDB();
      if (!db) return Fallback.load().find(g => g.id === id) || null;
      return tx(db, 'readonly', (st, done) => { const r = st.get(id); r.onsuccess = () => done(r.result || null); });
    },
    async add(rec) { const ids = await this.addMany([rec]); return ids[0]; },
    async addMany(recs) {
      const db = await openDB();
      if (!db) {
        const list = Fallback.load();
        const ids = [];
        recs.forEach(r => { const g = Object.assign({}, r, { id: Fallback.nextId(list) }); list.push(g); ids.push(g.id); });
        if (!Fallback.save(list)) throw new Error('Недостаточно места в localStorage');
        return ids;
      }
      return tx(db, 'readwrite', (st, done) => {
        const ids = [];
        recs.forEach(r => {
          const copy = Object.assign({}, r); delete copy.id;
          const q = st.add(copy);
          q.onsuccess = () => ids.push(q.result);
        });
        done(ids);
      });
    },
    async put(rec) {
      const db = await openDB();
      if (!db) {
        const list = Fallback.load();
        const i = list.findIndex(g => g.id === rec.id);
        if (i >= 0) list[i] = rec; else list.push(rec);
        Fallback.save(list);
        return rec.id;
      }
      return tx(db, 'readwrite', (st, done) => { const q = st.put(rec); q.onsuccess = () => done(q.result); });
    },
    async remove(id) {
      const db = await openDB();
      if (!db) { Fallback.save(Fallback.load().filter(g => g.id !== id)); return; }
      return tx(db, 'readwrite', st => { st.delete(id); });
    },
    async clear() {
      const db = await openDB();
      if (!db) { Fallback.save([]); return; }
      return tx(db, 'readwrite', st => { st.clear(); });
    }
  };

  LC.KV = KV;
  LC.Settings = Settings;
  LC.GameStore = GameStore;
})(typeof window !== 'undefined' ? window : globalThis);
