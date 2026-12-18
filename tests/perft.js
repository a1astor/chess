// Проверка генератора ходов по эталонным значениям perft.
// Запуск: node tests/perft.js
require('../js/core/chess.js');
const { Position } = globalThis.LC;

function perft(pos, depth) {
  if (depth === 0) return 1;
  const moves = pos.legalMoves();
  if (depth === 1) return moves.length;
  let n = 0;
  for (const m of moves) { pos.make(m); n += perft(pos, depth - 1); pos.unmake(); }
  return n;
}

const cases = [
  ['rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', [20, 400, 8902, 197281]],
  ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', [48, 2039, 97862]],
  ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', [14, 191, 2812, 43238]],
  ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', [6, 264, 9467]],
  ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', [44, 1486, 62379]],
];

let ok = true;
for (const [fen, expected] of cases) {
  const pos = new Position(fen);
  expected.forEach((exp, i) => {
    const t = Date.now();
    const got = perft(pos, i + 1);
    const pass = got === exp;
    ok = ok && pass;
    console.log(`${pass ? 'OK  ' : 'FAIL'} d${i + 1} ${got} (ожидалось ${exp}) ${Date.now() - t}мс  ${fen.slice(0, 30)}`);
  });
}
// Ходы фигуры не в свою очередь и ходы заранее
const { Premove, sqIndex: I, sqName: N } = globalThis.LC;
const names = list => list.map(N).sort().join(' ');
const expect = (what, got, exp) => { const pass = got === exp; ok = ok && pass; console.log(`${pass ? 'OK  ' : 'FAIL'} ${what}: ${got}${pass ? '' : ' (ожидалось ' + exp + ')'}`); };
{
  const pos = new Position('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1');
  expect('ходы коня g1, когда очередь чёрных', names(pos.movesOf(I('g1')).map(m => m.to)), 'e2 f3 h3');
  expect('ходы пешки e7 в свою очередь', names(pos.movesOf(I('e7')).map(m => m.to)), 'e5 e6');
  expect('очередь в позиции не изменилась', pos.turnColor(), 'b');
  const b = pos.board;
  expect('заранее: ферзь d1 (свои фигуры — стоп)', names(Premove.targets(b, I('d1'), pos.castling)), 'c1 c2 d2 e1 e2 f3 g4 h5');
  expect('заранее: пешка d2', names(Premove.targets(b, I('d2'), pos.castling)), 'c3 d3 d4 e3');
  const c = new Position('r3k2r/8/8/8/8/8/8/R3K1NR w KQkq - 0 1');
  expect('заранее: король e1 (рокировка в короткую закрыта конём)', names(Premove.targets(c.board, I('e1'), c.castling)), 'c1 d1 d2 e2 f1 f2');
  const after = Premove.apply(Premove.apply(c.board, { from: I('g1'), to: I('f3') }), { from: I('e1'), to: I('g1') });
  expect('показ рокировки заранее', [after[I('g1')], after[I('f1')], after[I('h1')]].join(','), [8 | 6, 8 | 4, 0].join(','));
  const p = new Position('8/4P3/8/8/8/8/8/k6K w - - 0 1');
  expect('превращение заранее — в ферзя', Premove.promo(p.board, I('e7'), I('e8')), 5);
}
// Кто шахует короля (для анимации мата)
{
  const mate = new Position('r1bqkb1r/pppp1Qpp/2n2n2/4p3/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 0 4');   // детский мат
  expect('детский мат: шахует ферзь f7', names(mate.checkers()), 'f7');
  const dbl = new Position('4k3/8/8/1B6/8/8/8/4R1K1 b - - 0 1');
  expect('двойной шах: ладья e1 и слон b5', names(dbl.checkers()), 'b5 e1');
  const pn = new Position('8/8/8/3k4/2P2N2/8/8/6K1 b - - 0 1');
  expect('шах пешкой и конём', names(pn.checkers()), 'c4 f4');
  const blocked = new Position('4k3/4p3/8/8/8/8/8/4R1K1 b - - 0 1');
  expect('закрытая линия — шаха нет', names(blocked.checkers()), '');
}
process.exit(ok ? 0 : 1);
