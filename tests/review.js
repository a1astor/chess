// Проверка разбора партии (LC.Review): зевки помечаются, хорошие ходы — нет, запись в базу читается обратно.
// Запуск: node tests/review.js
require('../js/core/chess.js');
require('../js/core/ai.js');
require('../js/core/review.js');
const LC = globalThis.LC, R = LC.Review;
let failed = 0;
function expect(name, ok, got) { console.log((ok ? 'OK   ' : 'FAIL ') + name + (ok ? '' : ': ' + JSON.stringify(got))); if (!ok) failed++; }
const play = (text, fen) => { const g = new LC.Game(fen); for (const m of text.split(' ')) if (!g.move(m)) throw new Error('ход ' + m); return g; };

(async () => {
  expect('шансы: равенство, мат, итог', R.chance({ cp: 0, mate: 0 }) === 50 && R.chance({ cp: 0, mate: -2 }) === 0 && R.chance({ end: 100 }) === 100);
  expect('точность: без потерь 100, зевок мало', R.accuracy(0) > 99.9 && R.accuracy(60) < 10);

  // 3… Nf6?? пропускает детский мат; 4. Qxf7# ставит его
  const g = play('e4 e5 Bc4 Nc6 Qh5 Nf6 Qxf7#');
  let steps = 0, share = 0;
  const evals = await R.run(g, null, p => { steps++; share = p; }, {});
  expect('оценены все позиции, ход дошёл до конца', evals.length === 8 && evals.every(Boolean) && steps >= 7 && share === 1, [evals.length, steps, share]);
  const j = R.judge(g, evals, null);
  expect('3… Nf6 — зевок', j.moves[5].mark === 'blunder' && j.moves[5].side === 'b', j.moves[5]);
  expect('мат — не ошибка', j.moves[6].mark === '' && j.moves[6].loss === 0, j.moves[6]);
  expect('первые ходы без пометок', !j.moves[0].mark && !j.moves[1].mark, j.moves.slice(0, 2));
  expect('у белых точность выше', j.sides.w.accuracy > j.sides.b.accuracy && j.sides.b.blunder === 1, j.sides);
  const book = evals.slice(); book[0] = Object.assign({}, evals[0], { best: 'd2d4' }); book[1] = Object.assign({}, evals[1], { cp: -130, mate: 0 });
  expect('книжный ход не помечается, без книги — пометка', R.judge(g, book, i => i === 1).moves[0].mark === '' && R.judge(g, book, null).moves[0].mark !== '');
  expect('зевок из книжной ловушки помечается', R.judge(g, evals, i => i === 6).moves[5].mark === 'blunder');

  // упущенный мат в 1 при выигранной позиции
  const miss = play('Rb1', '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1'), me = await R.run(miss, null, () => {}, {});
  const mm = R.judge(miss, me, null).moves[0];
  expect('упущенный мат помечен', mm.missedMate === 1 && !!mm.mark && mm.best === 'a1a8', mm);

  // первыми ходят чёрные: стороны не перепутаны
  const black = play('Qh4#', 'rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2');
  const be = await R.run(black, null, () => {}, {});
  expect('ход чёрных с первого хода', R.judge(black, be, null).moves[0].side === 'b' && be[1].end === 0, be);

  const back = R.load(JSON.parse(JSON.stringify(R.dump(evals))), g);
  expect('запись и чтение', JSON.stringify(back) === JSON.stringify(evals), back);
  expect('чужая или испорченная запись отвергается', R.load(R.dump(evals.slice(1)), g) === null && R.load({ v: 1, evals: [1] }, g) === null && R.load(null, g) === null);

  const signal = {}; const p = R.run(play('e4 e5 Nf3 Nc6 Bb5 a6'), null, () => { signal.stop(); }, signal);
  expect('отмена', await p === null);
  console.log(failed ? `Провалено: ${failed}` : 'Все проверки пройдены');
  process.exitCode = failed ? 1 : 0;
})();
