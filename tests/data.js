// Проверка данных: дебютные линии, образцы партий, PGN туда-обратно, ИИ.
// Запуск: node tests/data.js
globalThis.performance = globalThis.performance || require('perf_hooks').performance;
const store = {};
globalThis.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
require('../js/core/chess.js');
require('../js/core/pgn.js');
require('../js/core/ai.js');
require('../js/db/storage.js');
require('../js/db/samples.js');
require('../js/openings/data.js');
require('../js/openings/book.js');
const LC = globalThis.LC;

let fails = 0;
const check = (cond, msg) => { if (!cond) { fails++; console.log('FAIL ' + msg); } };

// 1. Дебюты
LC.Book.build();
check(LC.Book.errors.length === 0, 'ошибки в дебютах: ' + JSON.stringify(LC.Book.errors));
const nLines = LC.Book.families.reduce((s, f) => s + f.lines.length, 0);
console.log(`Дебюты: ${LC.Book.families.length} семейств, ${nLines} линий, ${LC.Book.named.size} названных позиций, ${LC.Book.tree.size} книжных узлов`);

// 2. Образцы партий
const raws = LC.PGN.parse(LC.SAMPLE_PGN);
check(raws.length === 4, 'ожидалось 4 партии, получено ' + raws.length);
for (const r of raws) {
  const g = LC.PGN.toGame(r);
  const st = g.status();
  check(!g.error, `${r.headers.Event}: ${g.error}`);
  check(st.result === r.result, `${r.headers.Event}: результат ${st.result} (${st.reason}) вместо ${r.result}`);
  const name = LC.Book.nameAt(g);
  console.log(`  ${r.headers.Event}: ${g.ply} полуходов, ${st.reason || st.result}, дебют: ${name ? name.name : '—'}`);
  // туда-обратно
  const again = LC.PGN.toGame(LC.PGN.parse(LC.PGN.write(g))[0]);
  check(again.sans().join(' ') === g.sans().join(' '), r.headers.Event + ': PGN туда-обратно');
}

// 3. Тренажёр
const fam = LC.Book.family('sicilian');
const tr = new LC.Trainer(fam, 'b');
const path = [];
let guard = 0;
while (!tr.isComplete(path) && guard++ < 60) {
  const san = tr.userTurn(path) ? tr.hint(path) : tr.opponentMove(path);
  if (tr.userTurn(path)) check(tr.check(path, san).ok, 'тренажёр принял книжный ход ' + san);
  path.push(san);
}
const res = tr.complete(path);
check(res.line && res.line.sans.length === path.length, 'тренажёр дошёл до конца линии');
console.log('  Тренажёр: пройдена линия «' + res.line.name + '»');

// 4. ИИ: мат в 1 и отказ от зевка
(async () => {
  const p = new LC.Position('6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1');
  const m = await LC.AI.think(p, { depth: 3, timeMs: 2000 });
  check(LC.uci(m) === 'a1a8', 'ИИ должен найти мат Ra8, нашёл ' + LC.uci(m));
  const p2 = new LC.Position('rnb1kbnr/pppp1ppp/8/4p3/5PPq/8/PPPPP2P/RNBQKBNR w KQkq - 1 3');
  check(p2.isCheckmate(), 'детский мат распознан');
  const t = Date.now();
  const p3 = new LC.Position();
  const m3 = await LC.AI.think(p3, { depth: 4, timeMs: 1500 });
  console.log(`  ИИ: ход из начальной позиции ${LC.uci(m3)} за ${Date.now() - t} мс`);
  console.log(fails ? `\n${fails} ошибок` : '\nВсе проверки пройдены');
  process.exit(fails ? 1 : 0);
})();
