/* ==========================================================================
 *  Фоновая оценка позиции для шкалы перевеса (Web Worker).
 *  Тот же движок, что у компьютера-соперника, но в своём потоке: анимации не дёргаются.
 *  Запрос: { id, fen, timeMs, depth }. Ответ: { id, fen, cp, mate, depth, best }.
 *  Новый запрос отменяет старый: оценка ненужной позиции бросается.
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
        r = await LC.AI.analyse(new LC.Position(j.fen), { timeMs: j.timeMs, depth: j.depth, cancel: () => job !== null });
      } catch (err) {
        postMessage({ id: j.id, fen: j.fen, error: String(err && err.message || err) });
        continue;
      }
      if (!r.cancelled) postMessage(Object.assign({ id: j.id, fen: j.fen }, r));
    }
  } finally { running = false; }
}
