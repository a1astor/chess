// Проверка оценки позиции для шкалы перевеса (LC.AI.analyse).
// Запуск: node tests/eval.js
require('../js/core/chess.js');
require('../js/core/ai.js');
const { Position, AI } = globalThis.LC;

let failed = 0;
function expect(name, ok, got) {
  console.log((ok ? 'OK   ' : 'FAIL ') + name + ': ' + JSON.stringify(got));
  if (!ok) failed++;
}

(async () => {
  const run = (fen, o) => AI.analyse(new Position(fen), Object.assign({ timeMs: 400 }, o));

  let r = await run('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
  expect('начальная позиция — около равенства', Math.abs(r.cp) < 60 && !r.mate, r);

  r = await run('rnbqkb1r/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
  expect('у белых лишний конь — плюс белым', r.cp > 200, r.cp);

  // оценка всегда с точки зрения белых, кто бы ни ходил
  r = await run('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/1NBQKBNR b Kkq - 0 1');
  expect('у чёрных лишняя ладья, ход чёрных — минус', r.cp < -350, r.cp);

  r = await run('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1');
  expect('белые ставят мат в 1', r.mate === 1 && r.best === 'a1a8', r);

  r = await run('r5k1/8/8/8/8/8/5PPP/6K1 b - - 0 1');
  expect('чёрные ставят мат в 1', r.mate === -1 && r.best === 'a8a1', r);

  // «лесенка» двумя ладьями: 1. Rb7 Kf8 (Kh8) 2. Ra8#
  r = await run('6k1/8/8/8/8/8/1R6/R5K1 w - - 0 1', { timeMs: 1500 });
  expect('мат в 2 у белых', r.mate === 2, r);

  r = await run('R5k1/5ppp/8/8/8/8/8/6K1 b - - 0 1');
  expect('мат уже на доске — оценивать нечего', r.over === true, r);

  let calls = 0;
  r = await run('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', { timeMs: 3000, yieldMs: 0, cancel: () => ++calls > 3 });
  expect('ненужный анализ прерывается', r.cancelled === true, { cancelled: r.cancelled, calls });

  console.log(failed ? `Провалено: ${failed}` : 'Все проверки пройдены');
  process.exitCode = failed ? 1 : 0;
})();
