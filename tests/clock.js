// Проверка контроля времени: разбор пресетов, формат табло, часы с поддельным временем.
// Запуск: node tests/clock.js
require('../js/core/chess.js');
require('../js/core/clock.js');
const { Position, TimeControl: TC, TimeControls, Clock } = globalThis.LC;

let ok = true;
const show = v => (typeof v === 'string' ? v : JSON.stringify(v));
const expect = (what, got, exp) => {
  const pass = show(got) === show(exp);
  ok = ok && pass;
  console.log(`${pass ? 'OK  ' : 'FAIL'} ${what}: ${show(got)}${pass ? '' : ' (ожидалось ' + show(exp) + ')'}`);
};

// Разбор пресетов
expect('parse 5+3', TC.parse('5+3'), { base: 300, inc: 3 });
expect('parse 1+0', TC.parse('1+0'), { base: 60, inc: 0 });
expect('parse 60+0', TC.parse('60+0'), { base: 3600, inc: 0 });
expect('parse none', TC.parse('none'), null);
expect('parse custom', TC.parse('custom'), null);
expect('parse null', TC.parse(null), null);
expect('parse мусор', TC.parse('abc'), null);
expect('parse 5+', TC.parse('5+'), null);
expect('parse 0+0', TC.parse('0+0'), null);
expect('все пресеты, кроме none/custom, разбираются',
  TimeControls.filter(id => !TC.parse(id)).join(','), 'none,custom');

// Свой контроль
expect('make 5, 3', TC.make(5, 3), { base: 300, inc: 3 });
expect('make строки', TC.make('7', '2'), { base: 420, inc: 2 });
expect('make округление', TC.make(2.6, 1.4), { base: 180, inc: 1 });
expect('make нижние границы', TC.make(0, -5), { base: 60, inc: 0 });
expect('make верхние границы', TC.make(999, 999), { base: 10800, inc: 60 });
expect('make NaN', TC.make(NaN, NaN), { base: 600, inc: 0 });
expect('make пусто', TC.make('', undefined), { base: 600, inc: 0 });

// Подписи и категории
expect('label 5+3', TC.label({ base: 300, inc: 3 }), '5 + 3');
expect('label 60+0', TC.label({ base: 3600, inc: 0 }), '60 + 0');
expect('label 30 секунд', TC.label({ base: 30, inc: 0 }), '0:30 + 0');
expect('label 90 секунд', TC.label({ base: 90, inc: 2 }), '1:30 + 2');
const cat = id => TC.category(TC.parse(id));
expect('category пресетов', ['1+0', '2+1', '3+0', '3+2', '5+0', '5+3', '10+0', '10+5', '15+10', '30+0', '60+0'].map(cat).join(' '),
  'bullet bullet blitz blitz blitz blitz rapid rapid rapid classical classical');
expect('category границы 179/180', [TC.category({ base: 179, inc: 0 }), TC.category({ base: 180, inc: 0 })].join(' '), 'bullet blitz');
expect('category границы 1499/1500', [TC.category({ base: 1499, inc: 0 }), TC.category({ base: 1500, inc: 0 })].join(' '), 'rapid classical');

// Тег PGN
expect('pgnTag 5+3', TC.pgnTag({ base: 300, inc: 3 }), '300+3');
expect('pgnTag 10+0', TC.pgnTag({ base: 600, inc: 0 }), '600+0');
expect('pgnTag null', TC.pgnTag(null), '-');
expect('fromPgnTag 300+3', TC.fromPgnTag('300+3'), { base: 300, inc: 3 });
expect('fromPgnTag 600', TC.fromPgnTag('600'), { base: 600, inc: 0 });
expect('fromPgnTag с пробелами', TC.fromPgnTag(' 180+2 '), { base: 180, inc: 2 });
expect('fromPgnTag - ? пусто мусор', ['-', '?', '', 'abc', '40/9000', '0', null].map(TC.fromPgnTag), [null, null, null, null, null, null, null]);
expect('pgnTag туда и обратно', TC.fromPgnTag(TC.pgnTag(TC.parse('15+10'))), { base: 900, inc: 10 });

// Табло
const fmt = [0, -5, NaN, 50, 100, 9450, 9999, 10000, 59999, 60000, 600000, 3599999, 3600000, 3725000];
expect('format', fmt.map(TC.format).join(' '),
  '0:00.0 0:00.0 0:00.0 0:00.0 0:00.1 0:09.4 0:09.9 0:10 0:59 1:00 10:00 59:59 1:00:00 1:02:05');

// Хватает ли материала для мата
const mate = fen => { const p = new Position(fen); return TC.canMate(p, 'w') + '/' + TC.canMate(p, 'b'); };
expect('canMate голые короли', mate('4k3/8/8/8/8/8/8/4K3 w - - 0 1'), 'false/false');
expect('canMate K+N против K', mate('4k3/8/8/8/8/8/8/4KN2 w - - 0 1'), 'false/false');
expect('canMate K+B против K', mate('4k3/8/8/8/8/8/8/4KB2 w - - 0 1'), 'false/false');
expect('canMate K+2N против K', mate('4k3/8/8/8/8/8/8/3NKN2 w - - 0 1'), 'true/false');
expect('canMate K+P против K', mate('4k3/8/8/8/8/8/4P3/4K3 w - - 0 1'), 'true/false');
expect('canMate K+R против K', mate('4k3/8/8/8/8/8/8/R3K3 w - - 0 1'), 'true/false');
expect('canMate K против K+Q', mate('3qk3/8/8/8/8/8/8/4K3 w - - 0 1'), 'false/true');
expect('canMate K+N против K+B+N', mate('2bnk3/8/8/8/8/8/8/4KN2 b - - 0 1'), 'false/true');
expect('canMate K+B против K+p', mate('4k3/4p3/8/8/8/8/8/4KB2 w - - 0 1'), 'false/true');
expect('canMate начальная позиция', mate(globalThis.LC.START_FEN), 'true/true');

// Время на обдумывание компьютера
expect('thinkBudget много времени — потолок уровня', TC.thinkBudget(300000, 0, 3500), 3500);
expect('thinkBudget минута — 1/30', TC.thinkBudget(60000, 0, 3500), 2000);
expect('thinkBudget с добавлением', TC.thinkBudget(60000, 2000, 5000), 3600);
expect('thinkBudget меньше 10 с', TC.thinkBudget(8000, 0, 3500), 267);
expect('thinkBudget меньше 10 с — не больше половины', TC.thinkBudget(8000, 5000, 9000), 4000);
expect('thinkBudget не меньше 50', [TC.thinkBudget(500, 0, 3500), TC.thinkBudget(0, 0, 3500), TC.thinkBudget(60000, 0, 10)], [50, 50, 50]);
expect('thinkBudget целое', Number.isInteger(TC.thinkBudget(12345, 678, 99999)), true);

// Часы с поддельным временем
let t = 1000;
const now = () => t;
{
  const c = new Clock({ base: 60, inc: 2 }, now);
  expect('часы: начальное состояние', [c.base, c.inc, c.turn, c.running, c.started], [60000, 2000, 'w', false, false]);
  expect('часы: history[0]', c.history, [{ w: 60000, b: 60000 }]);
  c.run();
  t += 5000;
  expect('до первого хода часы не идут', [c.running, c.remaining('w'), c.flagged()], [false, 60000, null]);
  c.press('w');
  expect('первый ход: добавление белым, очередь чёрных', [c.remaining('w'), c.remaining('b'), c.turn, c.started, c.running, c.history.length],
    [62000, 60000, 'b', true, false, 2]);
  t += 1000;
  expect('press не запускает часы соперника', c.remaining('b'), 60000);
  c.run();
  t += 3000;
  expect('run: идут часы чёрных', [c.running, c.remaining('b'), c.remaining('w')], [true, 57000, 62000]);
  c.pause();
  t += 10000;
  expect('pause замораживает время', [c.running, c.remaining('b')], [false, 57000]);
  c.pause();
  expect('повторная pause — без изменений', c.remaining('b'), 57000);
  c.run(); t += 1000; c.run(); t += 1000;
  expect('повторный run не сбрасывает отсчёт', c.remaining('b'), 55000);
  c.press('b');
  expect('ход чёрных: списано время и добавление', [c.remaining('b'), c.turn, c.running], [57000, 'w', false]);
  expect('история после двух полуходов', c.history, [{ w: 60000, b: 60000 }, { w: 62000, b: 60000 }, { w: 62000, b: 57000 }]);
  c.run(); t += 4000;
  c.press('w');
  expect('press на идущих часах списывает время', c.remaining('w'), 60000);
  c.run(); t += 1500;
  const snap = c.snapshot();
  snap.b = 1;
  expect('snapshot — копия с живым временем', c.snapshot(), { w: 60000, b: 55500 });
  c.pause();

  c.rewind(1);
  expect('rewind(1): время, история, очередь', [c.remaining('w'), c.remaining('b'), c.history.length, c.turn, c.started, c.running],
    [62000, 60000, 2, 'b', true, false]);
  c.run(); t += 2000; c.press('b');
  expect('после отката история пишется заново, старые записи целы', c.history, [{ w: 60000, b: 60000 }, { w: 62000, b: 60000 }, { w: 62000, b: 60000 }]);
  c.rewind(99);
  expect('rewind за конец — последний полуход', [c.history.length, c.turn], [3, 'w']);
  c.rewind(1, 'w');
  expect('rewind с явной очередью', c.turn, 'w');
  c.rewind(0);
  expect('rewind(0): часы снова не запущены', [c.started, c.turn, c.history.length, c.remaining('w'), c.remaining('b')], [false, 'w', 1, 60000, 60000]);
  c.run(); t += 5000;
  expect('после rewind(0) run ничего не делает', [c.running, c.remaining('w')], [false, 60000]);
  c.rewind(-3);
  expect('rewind(-3) — как rewind(0)', c.history.length, 1);
}
{
  const c = new Clock({ base: 10, inc: 5 }, now);
  c.press('w');
  c.run();
  t += 9000;
  expect('флажок ещё не упал', [c.flagged(), c.remaining('b')], [null, 1000]);
  t += 2000;
  expect('флажок упал у чёрных, время не отрицательное', [c.flagged(), c.remaining('b'), c.snapshot().b], ['b', 0, 0]);
  c.pause();
  expect('после pause остаток 0', [c.remaining('b'), c.flagged()], [0, 'b']);
  c.run();
  expect('run при упавшем флажке не запускает часы', c.running, false);
  c.press('b');
  expect('упавшему флажку добавление не начисляется', [c.remaining('b'), c.flagged(), c.turn], [0, 'b', 'w']);
  t += 100000;
  expect('флажок белых не упал, пока их часы стоят', c.remaining('w'), 15000);
}
{
  const c = new Clock({ base: 3, inc: 0 }, now);
  c.press('w'); c.run(); t += 1000; c.press('b'); c.run(); t += 10000;
  expect('флажок у белых (без добавления)', [c.flagged(), c.remaining('w'), c.remaining('b')], ['w', 0, 2000]);
}
{
  const c = new Clock({ base: 60, inc: 1 }, now, 'b');
  expect('первыми ходят чёрные', c.turn, 'b');
  c.press('b');
  expect('после хода чёрных очередь белых', [c.turn, c.remaining('b')], ['w', 61000]);
  c.rewind(0);
  expect('rewind(0) возвращает очередь чёрным', c.turn, 'b');
}
{
  const c = new Clock({ base: 1, inc: 0 });
  expect('источник времени по умолчанию', [c.remaining('w'), typeof c.now()], [1000, 'number']);
}

process.exit(ok ? 0 : 1);
