// Проверка записи незаконченной партии (LC.Resume): партия и часы возвращаются как были, испорченная запись не ломает запуск.
// Запуск: node tests/resume.js
const mem = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; };
// каждая вкладка — свой sessionStorage и свой экземпляр модуля, localStorage общий
const fs = require('fs'), path = require('path');
const shared = mem();
function openTab(session) {
  const w = { localStorage: shared, sessionStorage: session || mem() };
  for (const f of ['core/chess.js', 'core/ai.js', 'core/clock.js', 'app/resume.js'])
    new Function('window', fs.readFileSync(path.join(__dirname, '../js', f), 'utf8'))(w);
  return { LC: w.LC, session: w.sessionStorage };
}
let failed = 0;
function expect(name, got, want) {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  console.log((ok ? 'OK   ' : 'FAIL ') + name + (ok ? '' : ': ' + JSON.stringify(got) + ', а нужно ' + JSON.stringify(want)));
  if (!ok) failed++;
}

const A = openTab(), LC = A.LC;
const start = (L, moves, extra) => {
  const game = new L.Game(); for (const m of moves) game.move(m);
  game.headers.White = 'Игрок';
  return Object.assign({ id: 'g1', game, kind: 'ai', players: { w: 'human', b: 'ai' }, level: 3, flipped: false, clock: null }, extra);
};

expect('пустое хранилище — продолжать нечего', LC.Resume.load(), null);

let time = 0;
const clock = new LC.Clock({ base: 300, inc: 3 }, () => time, 'w');
const g = start(LC, ['e4', 'e5', 'Nf3'], { clock, flipped: true });
clock.press('w'); clock.run(); time = 10000; clock.press('b'); clock.run(); time = 15000; clock.press('w'); clock.run(); time = 17500;
LC.Resume.save(g);

const again = openTab(A.session).LC.Resume.load();   // перезагрузка той же вкладки
expect('ходы на месте', again.game.sans(), ['e4', 'e5', 'Nf3']);
expect('игроки, уровень, вид доски', [again.players, again.level, again.flipped, again.kind], [{ w: 'human', b: 'ai' }, 3, true, 'ai']);
expect('заголовки', again.game.headers.White, 'Игрок');
expect('часы: остаток с идущим отрезком', [again.clock.remaining('w'), again.clock.remaining('b')], [301000, 290500]);
expect('часы стоят, пока их не пустят', [again.clock.running, again.clock.started, again.clock.turn], [false, true, 'b']);
again.clock.rewind(1, 'b');
expect('отмена хода возвращает время', [again.clock.remaining('w'), again.clock.remaining('b')], [303000, 300000]);

// повторения помнятся: история партии восстановлена целиком
const rep = start(LC, ['Nf3', 'Nf6', 'Ng1', 'Ng8', 'Nf3', 'Nf6', 'Ng1']);
const back = LC.Resume.unpack(LC.Resume.pack(rep)); back.game.move('Ng8');
expect('троекратное повторение после восстановления', back.game.status().reason, 'repetition');

// вторая вкладка
const B = openTab(), copy = B.LC.Resume.load();
expect('новая вкладка подхватывает последнюю партию', copy.game.ply, 3);
g.game.move('Nc6'); LC.Resume.save(g);
B.LC.Resume.save(copy);   // вкладку просто свернули, хода в ней не было
expect('без хода она не затирает партию первой вкладки', JSON.parse(shared.getItem('livingchess.game')).moves.length, 4);
B.LC.Resume.clear('другая');
expect('чужую запись не стирает', shared.getItem('livingchess.game') !== null, true);
LC.Resume.clear('g1');
expect('законченная партия не предлагается', openTab(A.session).LC.Resume.load(), null);

const good = LC.Resume.pack(start(LC, ['e4']));
const bad = { 'не та версия': { v: 99 }, 'невозможный ход': { moves: ['e2e5'] }, 'нет ходов': { moves: [] }, 'чужой игрок': { players: { w: 'remote', b: 'human' } },
  'кривая позиция': { fen: 'мусор' }, 'часы без остатка': { clock: { base: 1 } }, 'ходы не список': { moves: 'e2e4' } };
for (const k in bad) expect('испорченная запись: ' + k, LC.Resume.unpack(Object.assign({}, good, bad[k])), null);
expect('мат на доске — играть нечего', LC.Resume.unpack(LC.Resume.pack(start(LC, ['f3', 'e5', 'g4', 'Qh4']))), null);

console.log(failed ? `Провалено: ${failed}` : 'Все проверки пройдены');
process.exitCode = failed ? 1 : 0;
