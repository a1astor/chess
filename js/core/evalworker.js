/* ==========================================================================
 *  Движок в фоновом потоке (Web Worker): анимации не дёргаются, пока он считает.
 *  Оценка для шкалы перевеса (js/app/evalbar.js): { id, fen, timeMs, depth } → { id, fen, cp, mate, depth, best };
 *  новый запрос отменяет старый: оценка ненужной позиции бросается.
 *  Ход компьютера-соперника (js/core/brain.js): { id, think: true, fen, past, timeMs, depth, endgame, noise } → { id, best }.
 * ========================================================================== */
'use strict';
importScripts('chess.js', 'ai.js');

let job = null, running = false;

onmessage = e => { job = e.data; if (!running) run(); };

async function run() {
  running = true;
  try {
    while (job) {
      const j = job; job = null;
      let r;
      try {
        if (j.think) {
          const m = await LC.AI.think(new LC.Position(j.fen), {
            past: j.past, timeMs: j.timeMs, depth: j.depth, endgame: j.endgame, noise: j.noise, yieldMs: 100
          });
          postMessage({ id: j.id, best: LC.uci(m) });
          continue;
        }
        r = await LC.AI.analyse(new LC.Position(j.fen), { timeMs: j.timeMs, depth: j.depth, cancel: () => job !== null });
      } catch (err) {
        postMessage({ id: j.id, fen: j.fen, error: String(err && err.message || err) });
        continue;
      }
      if (!r.cancelled) postMessage(Object.assign({ id: j.id, fen: j.fen }, r));
    }
  } finally { running = false; }
}
