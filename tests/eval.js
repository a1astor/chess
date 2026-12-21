// Проверка оценки позиции для шкалы перевеса (LC.AI.analyse).
// Запуск: node tests/eval.js
require('../js/core/chess.js');
require('../js/core/ai.js');
const { Position, Game, AI, uci, WHITE } = globalThis.LC;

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

  // симметрия: та же позиция с переставленными цветами оценивается одинаково
  const a = AI.evaluate(new Position('r1bqkb1r/pp3ppp/2n1pn2/2pp4/3P1B2/2P1PN2/PP1N1PPP/R2QKB1R b KQkq - 0 6'));
  const b = AI.evaluate(new Position('r2qkb1r/pp1n1ppp/2p1pn2/3p1b2/2PP4/2N1PN2/PP3PPP/R1BQKB1R w KQkq - 0 6'));
  expect('оценка не зависит от цвета', a === b, [a, b]);

  // повторения: выигрывая, лучший ход, который вернёт прежнюю позицию, больше не лучший
  const won = '8/8/8/4k3/8/8/8/3QK3 w - - 10 1';
  const first = await AI.think(new Position(won), { depth: 4, timeMs: 2000 });
  const seen = new Position(won); seen.make(first);
  // та же позиция уже была ходом раньше: между ними — ход туда и обратно
  const other = await AI.think(new Position(won), { depth: 4, timeMs: 2000, past: [seen.fen(), won, won] });
  expect('выигрывая, компьютер не повторяет позицию', uci(first) !== uci(other), [uci(first), uci(other)]);

  const g = new Game();
  for (const m of ['e4', 'e5', 'Nf3', 'Nc6', 'Ng1']) g.move(m);
  expect('для повторений берутся позиции после хода пешкой', AI.past(g).length === 3 && AI.past(g)[0] === g.fenAt(2), AI.past(g).length);

  // выигранные эндшпили доводятся до мата, а не до ничьей
  for (const [name, fen] of [['ладья', '8/8/8/4k3/8/8/8/R3K3 w - - 0 1'], ['пешка', '8/8/4k3/8/4K3/8/4P3/8 w - - 0 1'], ['два слона', '8/8/4k3/8/8/8/8/2B1KB2 w - - 0 1']]) {
    const e = new Game(fen);
    for (let i = 0; i < 160 && !e.status().over; i++) e.move(await AI.think(e.pos, { depth: e.pos.turn === WHITE ? 11 : 4, timeMs: 5000, past: AI.past(e), yieldMs: 100 }));
    expect('король и ' + name + ' против короля — мат', e.status().reason === 'checkmate', [e.status().reason, e.ply]);
  }

  console.log(failed ? `Провалено: ${failed}` : 'Все проверки пройдены');
  process.exitCode = failed ? 1 : 0;
})();
