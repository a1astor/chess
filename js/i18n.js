/* ==========================================================================
 *  Языки интерфейса: русский (исходный), английский, немецкий.
 *    LC.t('ключ', {переменные})    — строка на текущем языке
 *    LC.I18N.tx('ключ', запасной)  — перевод, если он есть, иначе запасной текст
 *                                    (названия наборов, фракций, юнитов)
 *    LC.I18N.set('en')             — сменить язык; LC.I18N.onChange(fn) — подписка
 *  В разметке: data-i18n (текст), data-i18n-title, data-i18n-ph (placeholder),
 *  data-i18n-html (разметка с <code>).
 *  Значение может быть функцией (n) => строка — для чисел и падежей.
 * ========================================================================== */
(function (root) {
  'use strict';
  const LC = root.LC = root.LC || {};
  const LANGS = { ru: 'Русский', en: 'English', de: 'Deutsch' };
  const KEY = 'livingchess.lang';
  const dict = { ru: {}, en: {}, de: {} };
  const listeners = [];

  function detect() {
    try {
      const s = root.localStorage && root.localStorage.getItem(KEY);
      if (s && LANGS[JSON.parse(s)]) return JSON.parse(s);
      // кто уже играл до появления языков, остаётся на русском
      if (root.localStorage && root.localStorage.getItem('livingchess.settings')) return 'ru';
    } catch (e) { /* нет хранилища */ }
    const nav = root.navigator && ((root.navigator.languages && root.navigator.languages[0]) || root.navigator.language);
    if (!nav) return 'ru';
    const l = String(nav).toLowerCase().slice(0, 2);
    if (l === 'de') return 'de';
    if (l === 'ru' || l === 'uk' || l === 'be' || l === 'kk') return 'ru';
    return 'en';
  }
  let lang = detect();

  const fill = (s, v) => v ? s.replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m)) : s;
  const out = (x, v) => typeof x === 'function' ? x(v || {}) : fill(x, v);

  function t(key, v) {
    let x = dict[lang][key];
    if (x === undefined) x = dict.ru[key];
    return x === undefined ? key : out(x, v);
  }
  function tx(key, fallback, v) {
    const x = dict[lang][key];
    return x === undefined ? fallback : out(x, v);
  }

  function apply(el) {
    el = el || root.document;
    if (!el || !el.querySelectorAll) return;
    el.querySelectorAll('[data-i18n]').forEach(e => { e.textContent = t(e.dataset.i18n); });
    el.querySelectorAll('[data-i18n-html]').forEach(e => { e.innerHTML = t(e.dataset.i18nHtml); });
    el.querySelectorAll('[data-i18n-title]').forEach(e => { e.title = t(e.dataset.i18nTitle); });
    el.querySelectorAll('[data-i18n-ph]').forEach(e => { e.placeholder = t(e.dataset.i18nPh); });
    if (el === root.document) { el.documentElement.lang = lang; el.title = t('app.title'); }
  }

  function set(l) {
    if (!LANGS[l] || l === lang) return;
    lang = l;
    try { root.localStorage.setItem(KEY, JSON.stringify(l)); } catch (e) { /* */ }
    if (root.document) apply(root.document);
    listeners.forEach(fn => { try { fn(lang); } catch (e) { console.error(e); } });
  }

  LC.I18N = {
    LANGS, dict, t, tx, apply, set,
    get lang() { return lang; },
    add(l, entries) { Object.assign(dict[l], entries); },
    onChange(fn) { listeners.push(fn); },
    /** Название в кавычках, принятых в языке. */
    quote(s) { return t('q', { x: s }); }
  };
  LC.t = t;

  /* =============================== Русский =============================== */
  LC.I18N.add('ru', {
    'app.title': 'Живые шахматы', 'q': '«{x}»',
    'top.sound': 'Звук вкл/выкл', 'top.flip': 'Перевернуть доску (F)', 'top.lang': 'Язык',
    'nav.start': 'В начало (Home)', 'nav.prev': 'Назад (←)', 'nav.play': 'Автопроигрывание с анимациями',
    'nav.next': 'Вперёд (→)', 'nav.end': 'В конец (End)', 'nav.auto': '▶ Авто', 'nav.pause': '⏸ Пауза',
    'nav.pace': 'Скорость анимации: {pace}',
    'tab.game': 'Партия', 'tab.db': 'База', 'tab.openings': 'Дебюты', 'tab.sets': 'Фигуры', 'tab.settings': 'Настройки',
    'ng.mode': 'Режим', 'mode.ai': 'Против компьютера', 'mode.human': 'Два игрока',
    'ng.color': 'Цвет', 'color.w': 'Белые', 'color.b': 'Чёрные', 'color.r': 'Случайно',
    'ng.level': 'Уровень', 'ng.new': 'Новая партия', 'ng.time': 'Контроль времени',
    'tc.none': 'Без часов', 'tc.custom': 'Своё…', 'tc.minutes': 'Минуты', 'tc.increment': 'Добавка за ход, с',
    'tc.bullet': 'Пуля', 'tc.blitz': 'Блиц', 'tc.rapid': 'Рапид', 'tc.classical': 'Классика', 'clock.title': 'Оставшееся время',
    'level.0': 'Новичок', 'level.1': 'Любитель', 'level.2': 'Клубный', 'level.3': 'Сильный', 'level.4': 'Мастер',
    'btn.review': '🔍 Разбор партии', 'rv.progress': 'Разбираю партию… {p}%', 'rv.fail': 'Разбор не удался', 'rv.chart': 'Шансы белых', 'rv.accuracy': 'Точность', 'rv.inaccuracy': 'Неточность', 'rv.mistake': 'Ошибка', 'rv.blunder': 'Зевок', 'rv.next': 'Показать следующий', 'rv.missed': 'Упущен мат в {n}', 'rv.better': 'Лучше {san}', 'rv.engine': 'Движок выбрал бы {san}', 'rv.best': 'Лучший ход', 'rv.good': 'Хороший ход', 'rv.book': 'Ход из дебютной книги', 'rv.tip': 'Щёлкните по графику, чтобы перейти к ходу',
    'btn.undo': '↶ Отменить ход', 'btn.hint': '💡 Подсказка', 'btn.draw': '½ Ничья', 'btn.resign': '⚑ Сдаться',
    'btn.save': '💾 В базу', 'btn.addLine': '＋ В репертуар', 'btn.playFrom': '▶ Играть отсюда',
    'ui.cancel': 'Отмена', 'ui.yes': 'Да', 'ui.close': 'Закрыть', 'ui.delete': 'Удалить', 'ui.all': 'Все', 'ui.error': 'Ошибка: {msg}',
    'piece.p': 'Пешка', 'piece.n': 'Конь', 'piece.b': 'Слон', 'piece.r': 'Ладья', 'piece.q': 'Ферзь', 'piece.k': 'Король',

    // партия
    'result.1-0': 'Победа белых', 'result.0-1': 'Победа чёрных', 'result.1/2-1/2': 'Ничья', 'result.*': 'Партия не окончена',
    'reason.checkmate': 'мат', 'reason.stalemate': 'пат', 'reason.material': 'недостаточно материала',
    'reason.fifty': 'правило 50 ходов', 'reason.repetition': 'троекратное повторение', 'reason.resign': 'сдача',
    'reason.agreement': 'ничья по соглашению', 'reason.timeout': 'время истекло',
    'reason.timeoutMaterial': 'время истекло, но у соперника не хватает фигур для мата',
    'player': 'Игрок', 'computer': 'Компьютер ({level})',
    'hdr.vsAi': 'Партия с компьютером', 'hdr.twoPlayers': 'Партия двух игроков', 'hdr.game': 'Партия', 'hdr.continued': '{event} (продолжение)',
    'toast.drawDeclined': 'Компьютер отклонил ничью', 'toast.searching': 'Ищу хороший ход…', 'toast.resumed': 'Продолжаем незаконченную партию',
    'mode.online': 'С другом по ссылке', 'hdr.online': 'Партия по сети',
    'online.title': 'Игра по ссылке', 'online.friend': 'Друг', 'online.you': 'Вы',
    'online.st.waiting': 'ждём друга', 'online.st.connecting': 'соединяемся…', 'online.st.connected': 'друг на связи',
    'online.st.lost': 'связь прервалась, переподключаемся…', 'online.st.offline': 'нет интернета или серверы для поиска друга недоступны',
    'online.st.left': 'друг вышел из игры',
    'online.link': 'Ссылка для друга', 'online.copy': 'Копировать', 'online.share': 'Поделиться',
    'online.copied': 'Ссылка скопирована', 'online.copyFail': 'Не удалось скопировать: выделите ссылку и скопируйте её сами',
    'online.shareText': 'Сыграем в шахматы? Открой ссылку:',
    'online.inviteTitle': 'Пригласите друга',
    'online.inviteText': 'Отправьте другу эту ссылку. Когда он её откроет, браузеры соединятся напрямую и партия начнётся.',
    'online.privacy': 'Ходы идут напрямую между браузерами. Чтобы найти друг друга, браузеры обращаются к публичным WebTorrent-трекерам: те видят только зашифрованные данные и IP-адреса.',
    'online.leave': 'Выйти из игры по сети', 'online.leaveTitle': 'Выйти из игры по сети?',
    'online.leaveText': 'Связь с другом прервётся, и в эту партию уже не вернуться.', 'online.leaveOk': 'Выйти',
    'online.left': 'Вы вышли из игры по сети', 'online.peerLeft': 'Друг вышел из игры', 'online.peerResigned': 'Друг сдался',
    'online.asW': 'Вы играете белыми', 'online.asB': 'Вы играете чёрными',
    'online.noLink': 'Нет связи с другом', 'online.unsupported': 'Этот браузер не умеет соединяться напрямую (WebRTC)',
    'online.accept': 'Принять', 'online.decline': 'Отклонить',
    'online.drawSent': 'Предложение ничьей отправлено', 'online.drawWait': 'Ждём ответа на предложение ничьей',
    'online.drawTitle': 'Ничья?', 'online.drawText': '{name} предлагает ничью.', 'online.drawNo': 'Друг отклонил ничью',
    'online.rematch': 'Реванш', 'online.rematchSent': 'Предложение реванша отправлено', 'online.rematchWait': 'Ждём ответа на реванш',
    'online.rematchTitle': 'Реванш?', 'online.rematchText': '{name} предлагает сыграть ещё раз. Цвета поменяются.',
    'online.rematchNo': 'Друг отказался от реванша',
    'banner.mate': 'Мат! {result}', 'banner.kingDown': 'Король повержен',
    'toast.savedAuto': 'Партия сохранена в базу', 'toast.saved': 'Сохранено в базу', 'toast.saveFail': 'Не удалось сохранить: {msg}',
    'status.thinking': 'Компьютер думает…', 'status.white': 'Ход белых', 'status.black': 'Ход чёрных', 'status.check': ' — шах!',
    'status.premove': 'Премув: {moves} (Esc — отменить)',
    'title.yourMove': 'Ваш ход',
    'status.view': 'Просмотр: полуход {ply} из {total}. ',
    'mode.view': 'Просмотр партии', 'mode.study': 'Изучение дебюта', 'mode.train': 'Тренировка дебюта',
    'start.pos': 'Начальная позиция', 'moves.none': 'Ходов пока нет', 'fx.croak': 'Ква!', 'fx.snap': 'Цап!', 'fx.boing': 'Бзынь!', 'fx.clink': 'Дзынь!', 'fx.splat': 'Шмяк!', 'fx.pew': 'Пиу-пиу!', 'fx.pop': 'Пок!', 'fx.beep': 'Бип-бип!', 'fx.zzz': 'Хр-р-р…', 'fx.sizzle': 'Пшшш!', 'fx.crunch': 'Хрусть!', 'fx.chomp': 'Хрум!', 'fx.liftoff': 'Пуск!', 'bar.thinking': 'думает…', 'bar.diff': 'Перевес по материалу: +{n}', 'st.eval': 'Шкала перевеса', 'st.eval.engine': 'По оценке движка', 'st.eval.material': 'По материалу', 'st.eval.off': 'Не показывать', 'eval.engine': 'Оценка движка: {v} (глубина {d})', 'eval.material': 'Перевес по материалу: {v}', 'eval.mate.w': 'Мат в {n} (ставят белые)', 'eval.mate.b': 'Мат в {n} (ставят чёрные)', 'eval.won.w': 'Белые победили', 'eval.won.b': 'Чёрные победили', 'eval.draw': 'Ничья',
    'resign.title': 'Сдаться?', 'resign.text': 'Партия будет записана как поражение.', 'resign.ok': 'Сдаться',
    'pgn.title': 'Запись партии', 'pgn.game': 'PGN партии', 'pgn.fen': 'FEN текущей позиции',
    'pgn.copy': 'Скопировать PGN', 'pgn.download': 'Скачать .pgn', 'pgn.copied': 'PGN скопирован', 'pgn.copyFail': 'Не удалось скопировать',
    'pgn.badFen': 'Неверный FEN в заголовке', 'pgn.badMove': 'Недопустимый ход «{san}» (полуход {n})',
    'file.game': 'partiya.pgn', 'file.db': 'baza-partiy.pgn', 'file.backup': 'zhivye-shakhmaty-backup.json',
    'playFrom.title': 'Играть с этой позиции',
    'playFrom.text': 'Партия продолжится с текущего хода. Последующие ходы будут отброшены (в базе партия не изменится).',

    // тренировка
    'train.event': 'Тренировка: {name}', 'train.you': 'Вы', 'train.theory': 'Теория',
    'train.noLines': 'В этом дебюте нет линий для тренировки.',
    'train.yourMove': 'Ваш ход.', 'train.oppStarts': 'Соперник начинает…', 'train.oppMove': 'Ход соперника…',
    'train.yourMoveN': v => `Ваш ход — по теории здесь ${v.n} ${v.n >= 5 ? 'продолжений' : 'продолжения'}, подойдёт любое.`,
    'train.wrong': '{san} — не по теории. Ошибок: {n}.', 'train.seeArrow': ' Смотрите подсказку на доске.',
    'train.hint': 'Подсказка: {san}',
    'train.clean': 'Линия {name} пройдена без ошибок!', 'train.done': 'Линия {name} пройдена. Ошибок: {m}, подсказок: {h}.',
    'study.position': 'Позиция варианта {name}.',
    'train.youW': 'вы белыми', 'train.youB': 'вы чёрными',
    'train.stats': 'Линий в тренировке: {n}. Ошибок: {m}, подсказок: {h}.',
    'train.next': '▶ Следующая линия', 'train.again': '↻ Заново', 'train.finish': 'Завершить',

    // база
    'db.search': 'Поиск: игрок, турнир, дебют, год…', 'db.result': 'Результат',
    'db.import': '📂 Импорт PGN', 'db.paste': 'Вставить PGN', 'db.export': '⬇ Экспорт', 'db.clear': 'Очистить',
    'db.count': 'Партий в базе: {n}', 'db.found': ', найдено: {n}', 'db.none': 'Ничего не найдено',
    'db.empty': 'База пуста. Сыграйте партию или импортируйте PGN.', 'db.moves': '{n} ход.',
    'db.more': 'Показать ещё ({n})', 'db.readFail': 'Не удалось прочитать партию', 'db.delTitle': 'Удалить партию?',
    'db.noGames': 'В файле нет партий', 'db.progress': 'Импорт: {i} / {n}', 'db.writeErr': 'Ошибка записи: {msg}',
    'db.imported': 'Импортировано партий: {n}', 'db.skipped': ', пропущено с ошибками: {n}',
    'db.addToDb': 'Добавить в базу', 'db.openNoSave': 'Открыть без сохранения', 'db.notRecognized': 'Партия не распознана',
    'db.nothingExport': 'Нечего экспортировать', 'db.clearTitle': 'Очистить базу?',
    'db.clearText': 'Будут удалены все партии ({n}). Сначала можно сделать экспорт.', 'db.clearOk': 'Удалить всё',
    'db.unavailable': 'База недоступна: {msg}', 'db.samples': 'классика',

    // дебюты
    'op.search': 'Поиск дебюта или варианта…', 'op.forW': 'За белых', 'op.forB': 'За чёрных', 'op.mine': 'Мой репертуар',
    'op.help': '«Изучить» — просмотр линии с пояснениями. «Тренировать» — вы играете за свою сторону, программа отвечает по теории. Линии, пройденные без ошибок, повторяются реже.',
    'op.importRep': 'Импорт PGN в репертуар',
    'op.emptyMine': 'Ваш репертуар пока пуст. Сыграйте ходы на доске и нажмите «В репертуар» на вкладке «Партия».',
    'side.w': 'белыми', 'side.b': 'чёрными', 'side.forW': 'за белых', 'side.forB': 'за чёрных',
    'op.sub': '{eco} · линий: {n} · освоено: {m}', 'op.level': 'Уровень освоения: {n} из 5', 'op.lineErr': 'Ошибка в линии: {err}',
    'op.study': '📖 Изучить', 'op.train': '🎯 Тренировать', 'op.allLines': '🎯 Все линии ({side})',
    'rep.needMoves': 'Сначала сделайте ходы на доске', 'rep.needStart': 'Линия должна начинаться с начальной позиции',
    'rep.newSection': '— новый раздел —', 'rep.examplePh': 'Например: Мои дебюты за белых', 'rep.lineName': 'Название линии',
    'rep.myLine': 'Моя линия', 'rep.iPlayW': 'Я играю белыми', 'rep.iPlayB': 'Я играю чёрными',
    'rep.newName': 'Название нового раздела', 'rep.section': 'Раздел репертуара', 'rep.side': 'Сторона',
    'rep.addTitle': 'Добавить в мой репертуар', 'rep.add': 'Добавить', 'rep.own': 'свой', 'rep.ownIdea': 'Ваши собственные линии.',
    'rep.lineN': 'Линия {n}', 'rep.added': 'Линия добавлена в репертуар',
    'rep.importPh': 'Вставьте PGN: каждая партия станет линией (берутся первые 30 полуходов)',
    'rep.imported': 'Импортированный репертуар', 'rep.file': 'Файл PGN', 'rep.sectionName': 'Название раздела',
    'rep.importOk': 'Импортировать', 'rep.repertoire': 'Репертуар', 'rep.importedIdea': 'Импортированные линии.',
    'rep.noLines': 'Линии не найдены', 'rep.addedN': 'Добавлено линий: {n}',

    // наборы
    'sets.demoTitle': 'Просмотр анимаций взятия', 'sets.victim': 'Жертва', 'sets.attacker': 'Атакуют',
    'sets.white': 'белые', 'sets.black': 'чёрные', 'sets.demoAll': '▶ Показать все анимации подряд', 'sets.demoMate': '♚ Мат: гибель короля',
    'sets.ownTitle': 'Свой набор фигур',
    'sets.ownHelp': 'Набор — это JS-файл, который вызывает <code>LC.Sets.register({...})</code>: рисует фигуры (или подгружает картинки) и задаёт анимации взятия для каждой фигуры. Шаблон — <code>js/sets/_template.js</code>, подробности — в README.md.',
    'sets.load': '📂 Загрузить набор (.js)',
    'sets.own': 'Своя анимация', 'sets.inherited': 'Унаследована', 'sets.remove': 'Удалить набор', 'sets.captures': '{piece} бьёт',
    'sets.notSaved': 'Набор загружен, но не сохранён (мало места)', 'sets.loaded': 'Загружен набор: {names}',
    'sets.noneRegistered': 'Файл выполнен, но новых наборов не зарегистрировано', 'sets.error': 'Ошибка в наборе «{name}»: {msg}',
    'fantasy.desc': 'Белые — {w} ({wu}). Чёрные — {b} ({bu}). У каждого юнита своё взятие.',

    // настройки
    'st.board': 'Доска', 'st.theme': 'Тема доски', 'st.board3d': 'Объёмная доска (2.5D): перспектива, фигуры стоят на доске',
    'st.render': 'Отрисовка', 'st.render.webgl': 'WebGL: свет, тени, отражения, свечение', 'st.render.canvas': 'Canvas: проще, для слабых устройств',
    'st.render.fail': 'WebGL в этом браузере не заработал: доска рисуется через Canvas.',
    'st.light': 'Освещение', 'st.light.auto': 'По теме доски', 'st.light.day': 'День',
    'st.light.dusk': 'Вечер: тёплый низкий свет', 'st.light.night': 'Ночь: светятся факелы, руны и магия',
    'st.weather': 'Погода набора: снегопад над доской', 'st.useSetTheme': 'Использовать тему набора фигур (если есть)', 'st.coords': 'Показывать координаты',
    'st.targets': 'Показывать возможные ходы своих фигур', 'st.autoQueen': 'Автоматически превращать пешку в ферзя',
    'st.enemyMoves': 'Показывать ходы фигур соперника по щелчку', 'st.premoves': 'Ходы заранее (премувы), пока думает компьютер',
    'st.movesHelp': 'Щелчок по фигуре соперника подсвечивает красным, куда она может пойти. Пока компьютер думает или идёт анимация, свои ходы можно назначить заранее: они подсвечиваются синим и играются, как только наступит ваша очередь. Отменить их — Esc, правая кнопка мыши или щелчок по пустой клетке.',
    'st.anims': 'Анимации', 'st.animCaptures': 'Анимации взятия', 'st.animCinema': 'Режиссура боя: камера, затемнение, стоп-кадр удара',
    'st.animMoves': 'Анимация обычных ходов', 'st.animReplay': 'Анимации при просмотре партий',
    'st.pace': 'Скорость анимации', 'pace.normal': 'Нормально', 'pace.fast': 'Быстро', 'pace.instant': 'Мгновенно',
    'st.speedHelp': '«Быстро» — анимации вдвое быстрее, «Мгновенно» — без анимаций: ход сразу появляется на доске. Переключать скорость можно и кнопкой под доской. Щелчок по доске или пробел во время анимации — ускорить.',
    'st.sound': 'Звук', 'st.sfx': 'Звуковые эффекты', 'st.volume': 'Громкость',
    'st.player': 'Игрок', 'st.name': 'Ваше имя (для базы партий)', 'st.data': 'Данные', 'st.lang': 'Язык',
    'st.backup': 'Резервная копия', 'st.restore': 'Восстановить', 'st.resetTraining': 'Сбросить прогресс дебютов',
    'st.dataHelp': 'Данные хранятся в этом браузере. Резервная копия включает базу партий, репертуар, прогресс и свои наборы.',
    'restore.title': 'Восстановить из копии?', 'restore.text': 'Текущая база партий и настройки будут заменены.',
    'restore.done': 'Данные восстановлены, перезагрузка…',
    'reset.title': 'Сбросить прогресс?', 'reset.text': 'Статистика тренировок всех дебютов будет обнулена.',
    'reset.ok': 'Сбросить', 'reset.done': 'Прогресс сброшен',
    'theme.wood': 'Дерево', 'theme.green': 'Турнирная', 'theme.blue': 'Лёд', 'theme.stone': 'Камень', 'theme.night': 'Ночь'
  });

  /* =============================== English =============================== */
  LC.I18N.add('en', {
    'app.title': 'Living Chess', 'q': '“{x}”',
    'top.sound': 'Sound on/off', 'top.flip': 'Flip the board (F)', 'top.lang': 'Language',
    'nav.start': 'To the start (Home)', 'nav.prev': 'Back (←)', 'nav.play': 'Autoplay with animations',
    'nav.next': 'Forward (→)', 'nav.end': 'To the end (End)', 'nav.auto': '▶ Auto', 'nav.pause': '⏸ Pause',
    'nav.pace': 'Animation speed: {pace}',
    'tab.game': 'Game', 'tab.db': 'Database', 'tab.openings': 'Openings', 'tab.sets': 'Pieces', 'tab.settings': 'Settings',
    'ng.mode': 'Mode', 'mode.ai': 'Against the computer', 'mode.human': 'Two players',
    'ng.color': 'Color', 'color.w': 'White', 'color.b': 'Black', 'color.r': 'Random',
    'ng.level': 'Level', 'ng.new': 'New game', 'ng.time': 'Time control',
    'tc.none': 'No clock', 'tc.custom': 'Custom…', 'tc.minutes': 'Minutes', 'tc.increment': 'Increment, s',
    'tc.bullet': 'Bullet', 'tc.blitz': 'Blitz', 'tc.rapid': 'Rapid', 'tc.classical': 'Classical', 'clock.title': 'Time left',
    'level.0': 'Beginner', 'level.1': 'Amateur', 'level.2': 'Club player', 'level.3': 'Strong', 'level.4': 'Master',
    'btn.review': '🔍 Game review', 'rv.progress': 'Reviewing the game… {p}%', 'rv.fail': 'The review failed', 'rv.chart': 'White’s winning chances', 'rv.accuracy': 'Accuracy', 'rv.inaccuracy': 'Inaccuracy', 'rv.mistake': 'Mistake', 'rv.blunder': 'Blunder', 'rv.next': 'Show the next one', 'rv.missed': 'Missed mate in {n}', 'rv.better': '{san} was better', 'rv.engine': 'The engine prefers {san}', 'rv.best': 'Best move', 'rv.good': 'Good move', 'rv.book': 'Opening book move', 'rv.tip': 'Click the graph to jump to a move',
    'btn.undo': '↶ Take back', 'btn.hint': '💡 Hint', 'btn.draw': '½ Draw', 'btn.resign': '⚑ Resign',
    'btn.save': '💾 Save', 'btn.addLine': '＋ To repertoire', 'btn.playFrom': '▶ Play from here',
    'ui.cancel': 'Cancel', 'ui.yes': 'Yes', 'ui.close': 'Close', 'ui.delete': 'Delete', 'ui.all': 'All', 'ui.error': 'Error: {msg}',
    'piece.p': 'Pawn', 'piece.n': 'Knight', 'piece.b': 'Bishop', 'piece.r': 'Rook', 'piece.q': 'Queen', 'piece.k': 'King',

    'result.1-0': 'White wins', 'result.0-1': 'Black wins', 'result.1/2-1/2': 'Draw', 'result.*': 'Game not finished',
    'reason.checkmate': 'checkmate', 'reason.stalemate': 'stalemate', 'reason.material': 'insufficient material',
    'reason.fifty': '50-move rule', 'reason.repetition': 'threefold repetition', 'reason.resign': 'resignation',
    'reason.agreement': 'draw by agreement', 'reason.timeout': 'time out',
    'reason.timeoutMaterial': 'time out, but the opponent cannot checkmate',
    'player': 'Player', 'computer': 'Computer ({level})',
    'hdr.vsAi': 'Game against the computer', 'hdr.twoPlayers': 'Two-player game', 'hdr.game': 'Game', 'hdr.continued': '{event} (continued)',
    'toast.drawDeclined': 'The computer declined the draw', 'toast.searching': 'Looking for a good move…', 'toast.resumed': 'Continuing your unfinished game',
    'mode.online': 'With a friend via link', 'hdr.online': 'Online game',
    'online.title': 'Game via link', 'online.friend': 'Friend', 'online.you': 'You',
    'online.st.waiting': 'waiting for your friend', 'online.st.connecting': 'connecting…', 'online.st.connected': 'friend connected',
    'online.st.lost': 'connection lost, reconnecting…', 'online.st.offline': 'no internet, or the servers that help find your friend are unreachable',
    'online.st.left': 'your friend left the game',
    'online.link': 'Link for your friend', 'online.copy': 'Copy', 'online.share': 'Share',
    'online.copied': 'Link copied', 'online.copyFail': 'Could not copy: select the link and copy it yourself',
    'online.shareText': 'Fancy a game of chess? Open the link:',
    'online.inviteTitle': 'Invite a friend',
    'online.inviteText': 'Send this link to your friend. When they open it, the two browsers connect directly and the game begins.',
    'online.privacy': 'Moves go straight from browser to browser. To find each other, the browsers use public WebTorrent trackers, which see only encrypted data and IP addresses.',
    'online.leave': 'Leave the online game', 'online.leaveTitle': 'Leave the online game?',
    'online.leaveText': 'The connection to your friend will close, and you cannot return to this game.', 'online.leaveOk': 'Leave',
    'online.left': 'You left the online game', 'online.peerLeft': 'Your friend left the game', 'online.peerResigned': 'Your friend resigned',
    'online.asW': 'You play White', 'online.asB': 'You play Black',
    'online.noLink': 'No connection to your friend', 'online.unsupported': 'This browser cannot connect directly (WebRTC)',
    'online.accept': 'Accept', 'online.decline': 'Decline',
    'online.drawSent': 'Draw offer sent', 'online.drawWait': 'Waiting for an answer to your draw offer',
    'online.drawTitle': 'Draw?', 'online.drawText': '{name} offers a draw.', 'online.drawNo': 'Your friend declined the draw',
    'online.rematch': 'Rematch', 'online.rematchSent': 'Rematch offer sent', 'online.rematchWait': 'Waiting for an answer to your rematch offer',
    'online.rematchTitle': 'Rematch?', 'online.rematchText': '{name} wants to play again. Colours will swap.',
    'online.rematchNo': 'Your friend declined the rematch',
    'banner.mate': 'Checkmate! {result}', 'banner.kingDown': 'The king has fallen',
    'toast.savedAuto': 'Game saved to the database', 'toast.saved': 'Saved to the database', 'toast.saveFail': 'Could not save: {msg}',
    'status.thinking': 'The computer is thinking…', 'status.white': 'White to move', 'status.black': 'Black to move', 'status.check': ' — check!',
    'status.premove': 'Premove: {moves} (Esc to cancel)',
    'title.yourMove': 'Your move',
    'status.view': 'Viewing: half-move {ply} of {total}. ',
    'mode.view': 'Game review', 'mode.study': 'Opening study', 'mode.train': 'Opening training',
    'start.pos': 'Starting position', 'moves.none': 'No moves yet', 'fx.croak': 'Ribbit!', 'fx.snap': 'Snap!', 'fx.boing': 'Boing!', 'fx.clink': 'Clink!', 'fx.splat': 'Splat!', 'fx.pew': 'Pew-pew!', 'fx.pop': 'Pop!', 'fx.beep': 'Beep-beep!', 'fx.zzz': 'Zzz…', 'fx.sizzle': 'Sizzle!', 'fx.crunch': 'Crunch!', 'fx.chomp': 'Chomp!', 'fx.liftoff': 'Liftoff!', 'bar.thinking': 'thinking…', 'bar.diff': 'Material edge: +{n}', 'st.eval': 'Advantage bar', 'st.eval.engine': 'Engine evaluation', 'st.eval.material': 'Material only', 'st.eval.off': 'Hidden', 'eval.engine': 'Engine: {v} (depth {d})', 'eval.material': 'Material: {v}', 'eval.mate.w': 'Mate in {n} for White', 'eval.mate.b': 'Mate in {n} for Black', 'eval.won.w': 'White won', 'eval.won.b': 'Black won', 'eval.draw': 'Draw',
    'resign.title': 'Resign?', 'resign.text': 'The game will be recorded as a loss.', 'resign.ok': 'Resign',
    'pgn.title': 'Game record', 'pgn.game': 'Game PGN', 'pgn.fen': 'FEN of the current position',
    'pgn.copy': 'Copy PGN', 'pgn.download': 'Download .pgn', 'pgn.copied': 'PGN copied', 'pgn.copyFail': 'Could not copy',
    'pgn.badFen': 'Invalid FEN in the header', 'pgn.badMove': 'Illegal move “{san}” (half-move {n})',
    'file.game': 'game.pgn', 'file.db': 'games.pgn', 'file.backup': 'living-chess-backup.json',
    'playFrom.title': 'Play from this position',
    'playFrom.text': 'The game continues from the current move. Later moves are discarded (the game in the database does not change).',

    'train.event': 'Training: {name}', 'train.you': 'You', 'train.theory': 'Theory',
    'train.noLines': 'This opening has no lines to train.',
    'train.yourMove': 'Your move.', 'train.oppStarts': 'The opponent starts…', 'train.oppMove': "Opponent's move…",
    'train.yourMoveN': 'Your move. Theory knows {n} continuations here, any of them will do.',
    'train.wrong': '{san} is not in the book. Mistakes: {n}.', 'train.seeArrow': ' See the hint on the board.',
    'train.hint': 'Hint: {san}',
    'train.clean': 'Line {name} completed without mistakes!', 'train.done': 'Line {name} completed. Mistakes: {m}, hints: {h}.',
    'study.position': 'Position of the line {name}.',
    'train.youW': 'you play White', 'train.youB': 'you play Black',
    'train.stats': 'Lines in training: {n}. Mistakes: {m}, hints: {h}.',
    'train.next': '▶ Next line', 'train.again': '↻ Restart', 'train.finish': 'Finish',

    'db.search': 'Search: player, event, opening, year…', 'db.result': 'Result',
    'db.import': '📂 Import PGN', 'db.paste': 'Paste PGN', 'db.export': '⬇ Export', 'db.clear': 'Clear',
    'db.count': 'Games in the database: {n}', 'db.found': ', found: {n}', 'db.none': 'Nothing found',
    'db.empty': 'The database is empty. Play a game or import PGN.', 'db.moves': v => v.n === 1 ? '1 move' : v.n + ' moves',
    'db.more': 'Show more ({n})', 'db.readFail': 'Could not read the game', 'db.delTitle': 'Delete this game?',
    'db.noGames': 'No games in the file', 'db.progress': 'Import: {i} / {n}', 'db.writeErr': 'Write error: {msg}',
    'db.imported': 'Games imported: {n}', 'db.skipped': ', skipped with errors: {n}',
    'db.addToDb': 'Add to database', 'db.openNoSave': 'Open without saving', 'db.notRecognized': 'Game not recognized',
    'db.nothingExport': 'Nothing to export', 'db.clearTitle': 'Clear the database?',
    'db.clearText': 'All games ({n}) will be deleted. You can export them first.', 'db.clearOk': 'Delete all',
    'db.unavailable': 'Database unavailable: {msg}', 'db.samples': 'classics',

    'op.search': 'Search for an opening or variation…', 'op.forW': 'For White', 'op.forB': 'For Black', 'op.mine': 'My repertoire',
    'op.help': '“Study” shows a line with explanations. “Train” lets you play your side while the program answers by the book. Lines you complete without mistakes come up less often.',
    'op.importRep': 'Import PGN into repertoire',
    'op.emptyMine': 'Your repertoire is empty so far. Play moves on the board and press “To repertoire” on the “Game” tab.',
    'side.w': 'as White', 'side.b': 'as Black', 'side.forW': 'for White', 'side.forB': 'for Black',
    'op.sub': '{eco} · lines: {n} · mastered: {m}', 'op.level': 'Mastery: {n} of 5', 'op.lineErr': 'Error in the line: {err}',
    'op.study': '📖 Study', 'op.train': '🎯 Train', 'op.allLines': '🎯 All lines ({side})',
    'rep.needMoves': 'Make some moves on the board first', 'rep.needStart': 'The line must start from the initial position',
    'rep.newSection': '— new section —', 'rep.examplePh': 'For example: My openings as White', 'rep.lineName': 'Line name',
    'rep.myLine': 'My line', 'rep.iPlayW': 'I play White', 'rep.iPlayB': 'I play Black',
    'rep.newName': 'Name of the new section', 'rep.section': 'Repertoire section', 'rep.side': 'Side',
    'rep.addTitle': 'Add to my repertoire', 'rep.add': 'Add', 'rep.own': 'own', 'rep.ownIdea': 'Your own lines.',
    'rep.lineN': 'Line {n}', 'rep.added': 'Line added to the repertoire',
    'rep.importPh': 'Paste PGN: each game becomes a line (the first 30 half-moves are used)',
    'rep.imported': 'Imported repertoire', 'rep.file': 'PGN file', 'rep.sectionName': 'Section name',
    'rep.importOk': 'Import', 'rep.repertoire': 'Repertoire', 'rep.importedIdea': 'Imported lines.',
    'rep.noLines': 'No lines found', 'rep.addedN': 'Lines added: {n}',

    'sets.demoTitle': 'Capture animations', 'sets.victim': 'Victim', 'sets.attacker': 'Attacking',
    'sets.white': 'White', 'sets.black': 'Black', 'sets.demoAll': '▶ Play all animations in a row', 'sets.demoMate': '♚ Checkmate: death of the king',
    'sets.ownTitle': 'Your own piece set',
    'sets.ownHelp': 'A set is a JS file that calls <code>LC.Sets.register({...})</code>: it draws the pieces (or loads pictures) and defines a capture animation for each piece. The template is <code>js/sets/_template.js</code>, details are in README.md.',
    'sets.load': '📂 Load a set (.js)',
    'sets.own': 'Own animation', 'sets.inherited': 'Inherited', 'sets.remove': 'Delete set', 'sets.captures': '{piece} captures',
    'sets.notSaved': 'The set is loaded but not saved (not enough space)', 'sets.loaded': 'Set loaded: {names}',
    'sets.noneRegistered': 'The file ran, but no new sets were registered', 'sets.error': 'Error in the set “{name}”: {msg}',
    'fantasy.desc': 'White: {w} ({wu}). Black: {b} ({bu}). Every unit has its own capture.',

    'st.board': 'Board', 'st.theme': 'Board theme', 'st.board3d': '2.5D board: perspective, pieces stand on the board',
    'st.render': 'Rendering', 'st.render.webgl': 'WebGL: light, shadows, reflections, glow', 'st.render.canvas': 'Canvas: simpler, for low-end devices',
    'st.render.fail': 'WebGL did not start in this browser, so the board is drawn with Canvas.',
    'st.light': 'Lighting', 'st.light.auto': 'Match the board theme', 'st.light.day': 'Day',
    'st.light.dusk': 'Evening: warm low light', 'st.light.night': 'Night: torches, runes and magic glow',
    'st.weather': "The set's weather: snow over the board", 'st.useSetTheme': "Use the piece set's board theme (if any)", 'st.coords': 'Show coordinates',
    'st.targets': 'Show possible moves of your pieces', 'st.autoQueen': 'Always promote a pawn to a queen',
    'st.enemyMoves': "Show the opponent's moves when you click a piece", 'st.premoves': 'Premoves while the computer is thinking',
    'st.movesHelp': "Click an opponent's piece to see in red where it can go. While the computer is thinking or an animation is playing, you can queue your own moves in advance: they are shown in blue and played as soon as it is your turn. To cancel them, press Esc, right-click or click an empty square.",
    'st.anims': 'Animations', 'st.animCaptures': 'Capture animations', 'st.animCinema': 'Battle direction: camera, dimming, freeze frame on impact',
    'st.animMoves': 'Animate ordinary moves', 'st.animReplay': 'Animations when replaying games',
    'st.pace': 'Animation speed', 'pace.normal': 'Normal', 'pace.fast': 'Fast', 'pace.instant': 'Instant',
    'st.speedHelp': '“Fast” plays animations twice as fast, “Instant” skips them: the move appears on the board right away. You can also switch the speed with the button below the board. Click the board or press Space during an animation to speed it up.',
    'st.sound': 'Sound', 'st.sfx': 'Sound effects', 'st.volume': 'Volume',
    'st.player': 'Player', 'st.name': 'Your name (for the game database)', 'st.data': 'Data', 'st.lang': 'Language',
    'st.backup': 'Backup', 'st.restore': 'Restore', 'st.resetTraining': 'Reset opening progress',
    'st.dataHelp': 'Data is stored in this browser. A backup includes the game database, repertoire, progress and your own sets.',
    'restore.title': 'Restore from backup?', 'restore.text': 'The current game database and settings will be replaced.',
    'restore.done': 'Data restored, reloading…',
    'reset.title': 'Reset progress?', 'reset.text': 'Training statistics for all openings will be cleared.',
    'reset.ok': 'Reset', 'reset.done': 'Progress reset',
    'theme.wood': 'Wood', 'theme.green': 'Tournament', 'theme.blue': 'Ice', 'theme.stone': 'Stone', 'theme.night': 'Night',

    // наборы фигур, фракции и юниты
    'set.classic.name': 'Classic',
    'set.classic.desc': 'Ordinary pieces without capture animations: a piece simply takes the square.',
    'set.humans-orcs.name': 'Humans vs. Orcs', 'set.elves-undead.name': 'Elves vs. Undead', 'set.tin-toys.name': 'Wind-up Tin Toys', 'set.winter.name': 'Snowmen vs. Gingerbread Men', 'set.gods.name': 'Gods of the Ancient World: Greece vs. Egypt',
    'faction.greeks': 'Greece', 'faction.egyptians': 'Egypt',
    'unit.greeks.p': 'Hoplite', 'unit.greeks.n': 'Pegasus', 'unit.greeks.b': 'Oracle', 'unit.greeks.r': 'Temple', 'unit.greeks.q': 'Athena', 'unit.greeks.k': 'Zeus',
    'unit.egyptians.p': 'Mummy', 'unit.egyptians.n': 'Sphinx', 'unit.egyptians.b': 'Priest of Anubis', 'unit.egyptians.r': 'Pyramid', 'unit.egyptians.q': 'Queen of the Nile', 'unit.egyptians.k': 'Pharaoh',
    'faction.snowmen': 'Snowmen', 'faction.gingerbread': 'Gingerbread Men',
    'unit.snowmen.p': 'Snow Kid', 'unit.snowmen.n': 'Sleigh Snowman', 'unit.snowmen.b': 'Snowman with a Broom', 'unit.snowmen.r': 'Ice Fortress', 'unit.snowmen.q': 'Snow Queen', 'unit.snowmen.k': 'Grandpa Snowman',
    'unit.gingerbread.p': 'Gingerbread Man', 'unit.gingerbread.n': 'Gingerbread Rocking Horse', 'unit.gingerbread.b': 'Caramel Mage', 'unit.gingerbread.r': 'Gingerbread Tower', 'unit.gingerbread.q': 'Candy Princess', 'unit.gingerbread.k': 'Gingerbread King',
    'faction.tinpatrol': 'Star Patrol', 'faction.tinmars': 'Martians',
    'unit.tinpatrol.p': 'Wind-up Trooper', 'unit.tinpatrol.n': 'Pogo Bot', 'unit.tinpatrol.b': 'Ray Gunner', 'unit.tinpatrol.r': 'Tin Tank', 'unit.tinpatrol.q': 'Rocket Bot', 'unit.tinpatrol.k': 'Commander Bot',
    'unit.tinmars.p': 'Little Martian', 'unit.tinmars.n': 'Flying Saucer', 'unit.tinmars.b': 'Hypno Bot', 'unit.tinmars.r': 'Walking Tower', 'unit.tinmars.q': 'Octobot', 'unit.tinmars.k': 'Brain in a Jar',
    'faction.humans': 'Humans', 'faction.orcs': 'Orcs', 'faction.elves': 'Elves', 'faction.undead': 'Undead',
    'unit.humans.p': 'Footman', 'unit.humans.n': 'Knight', 'unit.humans.b': 'Priest', 'unit.humans.r': 'Tower', 'unit.humans.q': 'Sorceress', 'unit.humans.k': 'King',
    'unit.orcs.p': 'Grunt', 'unit.orcs.n': 'Wolf rider', 'unit.orcs.b': 'Shaman', 'unit.orcs.r': 'War tower', 'unit.orcs.q': 'Warlock', 'unit.orcs.k': 'Chieftain',
    'unit.elves.p': 'Archer', 'unit.elves.n': 'Stag rider', 'unit.elves.b': 'Druid', 'unit.elves.r': 'Treant', 'unit.elves.q': 'Moon priestess', 'unit.elves.k': 'Forest king',
    'unit.undead.p': 'Skeleton', 'unit.undead.n': 'Death knight', 'unit.undead.b': 'Necromancer', 'unit.undead.r': 'Crypt', 'unit.undead.q': 'Banshee', 'unit.undead.k': 'Lich king'
  });

  /* =============================== Deutsch =============================== */
  LC.I18N.add('de', {
    'app.title': 'Lebendiges Schach', 'q': '„{x}“',
    'top.sound': 'Ton an/aus', 'top.flip': 'Brett drehen (F)', 'top.lang': 'Sprache',
    'nav.start': 'Zum Anfang (Pos1)', 'nav.prev': 'Zurück (←)', 'nav.play': 'Automatisch abspielen mit Animationen',
    'nav.next': 'Vor (→)', 'nav.end': 'Zum Ende (Ende)', 'nav.auto': '▶ Auto', 'nav.pause': '⏸ Pause',
    'nav.pace': 'Animationstempo: {pace}',
    'tab.game': 'Partie', 'tab.db': 'Datenbank', 'tab.openings': 'Eröffnungen', 'tab.sets': 'Figuren', 'tab.settings': 'Einstellungen',
    'ng.mode': 'Modus', 'mode.ai': 'Gegen den Computer', 'mode.human': 'Zwei Spieler',
    'ng.color': 'Farbe', 'color.w': 'Weiß', 'color.b': 'Schwarz', 'color.r': 'Zufällig',
    'ng.level': 'Stufe', 'ng.new': 'Neue Partie', 'ng.time': 'Bedenkzeit',
    'tc.none': 'Ohne Uhr', 'tc.custom': 'Eigene…', 'tc.minutes': 'Minuten', 'tc.increment': 'Zeitbonus pro Zug, s',
    'tc.bullet': 'Bullet', 'tc.blitz': 'Blitz', 'tc.rapid': 'Schnellschach', 'tc.classical': 'Klassisch', 'clock.title': 'Restzeit',
    'level.0': 'Anfänger', 'level.1': 'Hobbyspieler', 'level.2': 'Vereinsspieler', 'level.3': 'Stark', 'level.4': 'Meister',
    'btn.review': '🔍 Partieanalyse', 'rv.progress': 'Partie wird analysiert… {p}%', 'rv.fail': 'Die Analyse ist fehlgeschlagen', 'rv.chart': 'Gewinnchancen von Weiß', 'rv.accuracy': 'Genauigkeit', 'rv.inaccuracy': 'Ungenauigkeit', 'rv.mistake': 'Fehler', 'rv.blunder': 'Patzer', 'rv.next': 'Nächsten Zug dieser Art zeigen', 'rv.missed': 'Matt in {n} verpasst', 'rv.better': 'Besser war {san}', 'rv.engine': 'Die Engine bevorzugt {san}', 'rv.best': 'Bester Zug', 'rv.good': 'Guter Zug', 'rv.book': 'Zug aus dem Eröffnungsbuch', 'rv.tip': 'Klicken Sie auf die Kurve, um zu einem Zug zu springen',
    'btn.undo': '↶ Zug zurück', 'btn.hint': '💡 Tipp', 'btn.draw': '½ Remis', 'btn.resign': '⚑ Aufgeben',
    'btn.save': '💾 Speichern', 'btn.addLine': '＋ Ins Repertoire', 'btn.playFrom': '▶ Von hier spielen',
    'ui.cancel': 'Abbrechen', 'ui.yes': 'Ja', 'ui.close': 'Schließen', 'ui.delete': 'Löschen', 'ui.all': 'Alle', 'ui.error': 'Fehler: {msg}',
    'piece.p': 'Bauer', 'piece.n': 'Springer', 'piece.b': 'Läufer', 'piece.r': 'Turm', 'piece.q': 'Dame', 'piece.k': 'König',

    'result.1-0': 'Weiß gewinnt', 'result.0-1': 'Schwarz gewinnt', 'result.1/2-1/2': 'Remis', 'result.*': 'Partie nicht beendet',
    'reason.checkmate': 'Schachmatt', 'reason.stalemate': 'Patt', 'reason.material': 'ungenügendes Material',
    'reason.fifty': '50-Züge-Regel', 'reason.repetition': 'dreifache Stellungswiederholung', 'reason.resign': 'Aufgabe',
    'reason.agreement': 'Remis durch Einigung', 'reason.timeout': 'Zeit abgelaufen',
    'reason.timeoutMaterial': 'Zeit abgelaufen, aber der Gegner kann nicht mattsetzen',
    'player': 'Spieler', 'computer': 'Computer ({level})',
    'hdr.vsAi': 'Partie gegen den Computer', 'hdr.twoPlayers': 'Partie zu zweit', 'hdr.game': 'Partie', 'hdr.continued': '{event} (Fortsetzung)',
    'toast.drawDeclined': 'Der Computer lehnt das Remis ab', 'toast.searching': 'Suche einen guten Zug…', 'toast.resumed': 'Die angefangene Partie geht weiter',
    'mode.online': 'Mit Freund per Link', 'hdr.online': 'Online-Partie',
    'online.title': 'Spiel per Link', 'online.friend': 'Freund', 'online.you': 'Du',
    'online.st.waiting': 'warte auf deinen Freund', 'online.st.connecting': 'verbinde…', 'online.st.connected': 'Freund ist verbunden',
    'online.st.lost': 'Verbindung unterbrochen, verbinde neu…', 'online.st.offline': 'kein Internet, oder die Server zum Finden des Freundes sind nicht erreichbar',
    'online.st.left': 'dein Freund hat das Spiel verlassen',
    'online.link': 'Link für deinen Freund', 'online.copy': 'Kopieren', 'online.share': 'Teilen',
    'online.copied': 'Link kopiert', 'online.copyFail': 'Kopieren fehlgeschlagen: Link markieren und selbst kopieren',
    'online.shareText': 'Lust auf eine Partie Schach? Öffne den Link:',
    'online.inviteTitle': 'Freund einladen',
    'online.inviteText': 'Schick diesen Link an deinen Freund. Sobald er ihn öffnet, verbinden sich die Browser direkt und die Partie beginnt.',
    'online.privacy': 'Die Züge gehen direkt von Browser zu Browser. Um sich zu finden, nutzen die Browser öffentliche WebTorrent-Tracker; diese sehen nur verschlüsselte Daten und IP-Adressen.',
    'online.leave': 'Online-Spiel verlassen', 'online.leaveTitle': 'Online-Spiel verlassen?',
    'online.leaveText': 'Die Verbindung zu deinem Freund wird getrennt, zu dieser Partie gibt es kein Zurück.', 'online.leaveOk': 'Verlassen',
    'online.left': 'Du hast das Online-Spiel verlassen', 'online.peerLeft': 'Dein Freund hat das Spiel verlassen', 'online.peerResigned': 'Dein Freund hat aufgegeben',
    'online.asW': 'Du spielst Weiß', 'online.asB': 'Du spielst Schwarz',
    'online.noLink': 'Keine Verbindung zu deinem Freund', 'online.unsupported': 'Dieser Browser kann keine direkte Verbindung aufbauen (WebRTC)',
    'online.accept': 'Annehmen', 'online.decline': 'Ablehnen',
    'online.drawSent': 'Remisangebot gesendet', 'online.drawWait': 'Warte auf Antwort auf dein Remisangebot',
    'online.drawTitle': 'Remis?', 'online.drawText': '{name} bietet Remis an.', 'online.drawNo': 'Dein Freund lehnt das Remis ab',
    'online.rematch': 'Revanche', 'online.rematchSent': 'Revanche angeboten', 'online.rematchWait': 'Warte auf Antwort zur Revanche',
    'online.rematchTitle': 'Revanche?', 'online.rematchText': '{name} möchte noch einmal spielen. Die Farben werden getauscht.',
    'online.rematchNo': 'Dein Freund lehnt die Revanche ab',
    'banner.mate': 'Schachmatt! {result}', 'banner.kingDown': 'Der König ist gefallen',
    'toast.savedAuto': 'Partie in der Datenbank gespeichert', 'toast.saved': 'In der Datenbank gespeichert', 'toast.saveFail': 'Speichern fehlgeschlagen: {msg}',
    'status.thinking': 'Der Computer denkt nach…', 'status.white': 'Weiß am Zug', 'status.black': 'Schwarz am Zug', 'status.check': ' — Schach!',
    'status.premove': 'Vorauszug: {moves} (Esc bricht ab)',
    'title.yourMove': 'Du bist am Zug',
    'status.view': 'Ansicht: Halbzug {ply} von {total}. ',
    'mode.view': 'Partie ansehen', 'mode.study': 'Eröffnung studieren', 'mode.train': 'Eröffnungstraining',
    'start.pos': 'Ausgangsstellung', 'moves.none': 'Noch keine Züge', 'fx.croak': 'Quak!', 'fx.snap': 'Schnapp!', 'fx.boing': 'Boing!', 'fx.clink': 'Kling!', 'fx.splat': 'Platsch!', 'fx.pew': 'Piu-piu!', 'fx.pop': 'Plopp!', 'fx.beep': 'Piep-piep!', 'fx.zzz': 'Zzz…', 'fx.sizzle': 'Zisch!', 'fx.crunch': 'Knirsch!', 'fx.chomp': 'Mampf!', 'fx.liftoff': 'Start!', 'bar.thinking': 'denkt…', 'bar.diff': 'Materialvorteil: +{n}', 'st.eval': 'Vorteilsbalken', 'st.eval.engine': 'Bewertung der Engine', 'st.eval.material': 'Nur Material', 'st.eval.off': 'Ausblenden', 'eval.engine': 'Engine: {v} (Tiefe {d})', 'eval.material': 'Material: {v}', 'eval.mate.w': 'Matt in {n} für Weiß', 'eval.mate.b': 'Matt in {n} für Schwarz', 'eval.won.w': 'Weiß hat gewonnen', 'eval.won.b': 'Schwarz hat gewonnen', 'eval.draw': 'Remis',
    'resign.title': 'Aufgeben?', 'resign.text': 'Die Partie wird als Niederlage gewertet.', 'resign.ok': 'Aufgeben',
    'pgn.title': 'Partienotation', 'pgn.game': 'PGN der Partie', 'pgn.fen': 'FEN der aktuellen Stellung',
    'pgn.copy': 'PGN kopieren', 'pgn.download': '.pgn herunterladen', 'pgn.copied': 'PGN kopiert', 'pgn.copyFail': 'Kopieren fehlgeschlagen',
    'pgn.badFen': 'Ungültiger FEN im Kopf der Partie', 'pgn.badMove': 'Unzulässiger Zug „{san}“ (Halbzug {n})',
    'file.game': 'partie.pgn', 'file.db': 'partien.pgn', 'file.backup': 'lebendiges-schach-sicherung.json',
    'playFrom.title': 'Von dieser Stellung spielen',
    'playFrom.text': 'Die Partie geht ab dem aktuellen Zug weiter. Spätere Züge werden verworfen (die Partie in der Datenbank bleibt unverändert).',

    'train.event': 'Training: {name}', 'train.you': 'Du', 'train.theory': 'Theorie',
    'train.noLines': 'Diese Eröffnung hat keine Linien zum Trainieren.',
    'train.yourMove': 'Du bist am Zug.', 'train.oppStarts': 'Der Gegner beginnt…', 'train.oppMove': 'Zug des Gegners…',
    'train.yourMoveN': 'Du bist am Zug. Die Theorie kennt hier {n} Fortsetzungen, jede davon zählt.',
    'train.wrong': '{san} entspricht nicht der Theorie. Fehler: {n}.', 'train.seeArrow': ' Sieh dir den Tipp auf dem Brett an.',
    'train.hint': 'Tipp: {san}',
    'train.clean': 'Linie {name} fehlerfrei geschafft!', 'train.done': 'Linie {name} geschafft. Fehler: {m}, Tipps: {h}.',
    'study.position': 'Stellung der Variante {name}.',
    'train.youW': 'du spielst Weiß', 'train.youB': 'du spielst Schwarz',
    'train.stats': 'Linien im Training: {n}. Fehler: {m}, Tipps: {h}.',
    'train.next': '▶ Nächste Linie', 'train.again': '↻ Neu starten', 'train.finish': 'Beenden',

    'db.search': 'Suche: Spieler, Turnier, Eröffnung, Jahr…', 'db.result': 'Ergebnis',
    'db.import': '📂 PGN importieren', 'db.paste': 'PGN einfügen', 'db.export': '⬇ Exportieren', 'db.clear': 'Leeren',
    'db.count': 'Partien in der Datenbank: {n}', 'db.found': ', gefunden: {n}', 'db.none': 'Nichts gefunden',
    'db.empty': 'Die Datenbank ist leer. Spiele eine Partie oder importiere PGN.', 'db.moves': v => v.n === 1 ? '1 Zug' : v.n + ' Züge',
    'db.more': 'Mehr anzeigen ({n})', 'db.readFail': 'Partie konnte nicht gelesen werden', 'db.delTitle': 'Partie löschen?',
    'db.noGames': 'Keine Partien in der Datei', 'db.progress': 'Import: {i} / {n}', 'db.writeErr': 'Schreibfehler: {msg}',
    'db.imported': 'Importierte Partien: {n}', 'db.skipped': ', mit Fehlern übersprungen: {n}',
    'db.addToDb': 'Zur Datenbank hinzufügen', 'db.openNoSave': 'Ohne Speichern öffnen', 'db.notRecognized': 'Partie nicht erkannt',
    'db.nothingExport': 'Nichts zu exportieren', 'db.clearTitle': 'Datenbank leeren?',
    'db.clearText': 'Alle Partien ({n}) werden gelöscht. Du kannst sie vorher exportieren.', 'db.clearOk': 'Alle löschen',
    'db.unavailable': 'Datenbank nicht verfügbar: {msg}', 'db.samples': 'Klassiker',

    'op.search': 'Eröffnung oder Variante suchen…', 'op.forW': 'Für Weiß', 'op.forB': 'Für Schwarz', 'op.mine': 'Mein Repertoire',
    'op.help': '„Studieren“ zeigt eine Linie mit Erklärungen. „Trainieren“: Du spielst deine Seite, das Programm antwortet nach der Theorie. Fehlerfrei gespielte Linien kommen seltener dran.',
    'op.importRep': 'PGN ins Repertoire importieren',
    'op.emptyMine': 'Dein Repertoire ist noch leer. Spiele Züge auf dem Brett und drücke „Ins Repertoire“ im Tab „Partie“.',
    'side.w': 'mit Weiß', 'side.b': 'mit Schwarz', 'side.forW': 'für Weiß', 'side.forB': 'für Schwarz',
    'op.sub': '{eco} · Linien: {n} · gelernt: {m}', 'op.level': 'Beherrschung: {n} von 5', 'op.lineErr': 'Fehler in der Linie: {err}',
    'op.study': '📖 Studieren', 'op.train': '🎯 Trainieren', 'op.allLines': '🎯 Alle Linien ({side})',
    'rep.needMoves': 'Mach zuerst Züge auf dem Brett', 'rep.needStart': 'Die Linie muss in der Ausgangsstellung beginnen',
    'rep.newSection': '— neuer Abschnitt —', 'rep.examplePh': 'Zum Beispiel: Meine Eröffnungen mit Weiß', 'rep.lineName': 'Name der Linie',
    'rep.myLine': 'Meine Linie', 'rep.iPlayW': 'Ich spiele Weiß', 'rep.iPlayB': 'Ich spiele Schwarz',
    'rep.newName': 'Name des neuen Abschnitts', 'rep.section': 'Abschnitt im Repertoire', 'rep.side': 'Seite',
    'rep.addTitle': 'Zu meinem Repertoire hinzufügen', 'rep.add': 'Hinzufügen', 'rep.own': 'eigen', 'rep.ownIdea': 'Deine eigenen Linien.',
    'rep.lineN': 'Linie {n}', 'rep.added': 'Linie zum Repertoire hinzugefügt',
    'rep.importPh': 'PGN einfügen: Jede Partie wird zu einer Linie (die ersten 30 Halbzüge)',
    'rep.imported': 'Importiertes Repertoire', 'rep.file': 'PGN-Datei', 'rep.sectionName': 'Name des Abschnitts',
    'rep.importOk': 'Importieren', 'rep.repertoire': 'Repertoire', 'rep.importedIdea': 'Importierte Linien.',
    'rep.noLines': 'Keine Linien gefunden', 'rep.addedN': 'Hinzugefügte Linien: {n}',

    'sets.demoTitle': 'Schlaganimationen', 'sets.victim': 'Opfer', 'sets.attacker': 'Angreifer',
    'sets.white': 'Weiß', 'sets.black': 'Schwarz', 'sets.demoAll': '▶ Alle Animationen nacheinander', 'sets.demoMate': '♚ Schachmatt: Tod des Königs',
    'sets.ownTitle': 'Eigenes Figurenset',
    'sets.ownHelp': 'Ein Set ist eine JS-Datei, die <code>LC.Sets.register({...})</code> aufruft: Sie zeichnet die Figuren (oder lädt Bilder) und legt für jede Figur eine Schlaganimation fest. Die Vorlage ist <code>js/sets/_template.js</code>, Details stehen in README.md.',
    'sets.load': '📂 Set laden (.js)',
    'sets.own': 'Eigene Animation', 'sets.inherited': 'Geerbt', 'sets.remove': 'Set löschen', 'sets.captures': '{piece} schlägt',
    'sets.notSaved': 'Set geladen, aber nicht gespeichert (zu wenig Speicher)', 'sets.loaded': 'Set geladen: {names}',
    'sets.noneRegistered': 'Die Datei wurde ausgeführt, aber kein neues Set registriert', 'sets.error': 'Fehler im Set „{name}“: {msg}',
    'fantasy.desc': 'Weiß: {w} ({wu}). Schwarz: {b} ({bu}). Jede Einheit hat ihren eigenen Schlag.',

    'st.board': 'Brett', 'st.theme': 'Brettdesign', 'st.board3d': '2,5D-Brett: Perspektive, Figuren stehen auf dem Brett',
    'st.render': 'Darstellung', 'st.render.webgl': 'WebGL: Licht, Schatten, Spiegelungen, Leuchten', 'st.render.canvas': 'Canvas: einfacher, für schwächere Geräte',
    'st.render.fail': 'WebGL ließ sich in diesem Browser nicht starten, das Brett wird mit Canvas gezeichnet.',
    'st.light': 'Beleuchtung', 'st.light.auto': 'Wie das Brettthema', 'st.light.day': 'Tag',
    'st.light.dusk': 'Abend: warmes, tiefes Licht', 'st.light.night': 'Nacht: Fackeln, Runen und Magie leuchten',
    'st.weather': 'Wetter des Figurensets: Schneefall über dem Brett', 'st.useSetTheme': 'Brettdesign des Figurensets verwenden (falls vorhanden)', 'st.coords': 'Koordinaten anzeigen',
    'st.targets': 'Mögliche Züge der eigenen Figuren anzeigen', 'st.autoQueen': 'Bauern automatisch in eine Dame umwandeln',
    'st.enemyMoves': 'Züge gegnerischer Figuren per Klick anzeigen', 'st.premoves': 'Vorauszüge, während der Computer nachdenkt',
    'st.movesHelp': 'Ein Klick auf eine gegnerische Figur zeigt rot, wohin sie ziehen kann. Während der Computer nachdenkt oder eine Animation läuft, können Sie eigene Züge im Voraus festlegen: Sie werden blau markiert und ausgeführt, sobald Sie am Zug sind. Abbrechen mit Esc, Rechtsklick oder einem Klick auf ein leeres Feld.',
    'st.anims': 'Animationen', 'st.animCaptures': 'Schlaganimationen', 'st.animCinema': 'Kampfregie: Kamera, Abdunkeln, Standbild beim Treffer',
    'st.animMoves': 'Normale Züge animieren', 'st.animReplay': 'Animationen beim Nachspielen von Partien',
    'st.pace': 'Animationstempo', 'pace.normal': 'Normal', 'pace.fast': 'Schnell', 'pace.instant': 'Sofort',
    'st.speedHelp': '„Schnell“ spielt Animationen doppelt so schnell ab, „Sofort“ lässt sie weg: Der Zug steht gleich auf dem Brett. Umschalten lässt sich das Tempo auch mit der Schaltfläche unter dem Brett. Klick aufs Brett oder die Leertaste während einer Animation beschleunigt sie.',
    'st.sound': 'Ton', 'st.sfx': 'Soundeffekte', 'st.volume': 'Lautstärke',
    'st.player': 'Spieler', 'st.name': 'Dein Name (für die Partiendatenbank)', 'st.data': 'Daten', 'st.lang': 'Sprache',
    'st.backup': 'Sicherung', 'st.restore': 'Wiederherstellen', 'st.resetTraining': 'Eröffnungsfortschritt zurücksetzen',
    'st.dataHelp': 'Die Daten werden in diesem Browser gespeichert. Eine Sicherung enthält Partiendatenbank, Repertoire, Fortschritt und eigene Sets.',
    'restore.title': 'Aus der Sicherung wiederherstellen?', 'restore.text': 'Die aktuelle Partiendatenbank und die Einstellungen werden ersetzt.',
    'restore.done': 'Daten wiederhergestellt, Seite wird neu geladen…',
    'reset.title': 'Fortschritt zurücksetzen?', 'reset.text': 'Die Trainingsstatistik aller Eröffnungen wird gelöscht.',
    'reset.ok': 'Zurücksetzen', 'reset.done': 'Fortschritt zurückgesetzt',
    'theme.wood': 'Holz', 'theme.green': 'Turnier', 'theme.blue': 'Eis', 'theme.stone': 'Stein', 'theme.night': 'Nacht',

    'set.classic.name': 'Klassisch',
    'set.classic.desc': 'Normale Figuren ohne Schlaganimationen: Die Figur zieht einfach auf das Feld.',
    'set.humans-orcs.name': 'Menschen gegen Orks', 'set.elves-undead.name': 'Elfen gegen Untote', 'set.tin-toys.name': 'Blechroboter zum Aufziehen', 'set.winter.name': 'Schneemänner gegen Lebkuchenmänner', 'set.gods.name': 'Götter der Antike: Griechenland gegen Ägypten',
    'faction.greeks': 'Griechenland', 'faction.egyptians': 'Ägypten',
    'unit.greeks.p': 'Hoplit', 'unit.greeks.n': 'Pegasus', 'unit.greeks.b': 'Orakel', 'unit.greeks.r': 'Tempel', 'unit.greeks.q': 'Athene', 'unit.greeks.k': 'Zeus',
    'unit.egyptians.p': 'Mumie', 'unit.egyptians.n': 'Sphinx', 'unit.egyptians.b': 'Anubispriester', 'unit.egyptians.r': 'Pyramide', 'unit.egyptians.q': 'Königin des Nils', 'unit.egyptians.k': 'Pharao',
    'faction.snowmen': 'Schneemänner', 'faction.gingerbread': 'Lebkuchenmänner',
    'unit.snowmen.p': 'Schneekind', 'unit.snowmen.n': 'Schneemann auf dem Schlitten', 'unit.snowmen.b': 'Schneemann mit Besen', 'unit.snowmen.r': 'Eisfestung', 'unit.snowmen.q': 'Schneekönigin', 'unit.snowmen.k': 'Opa Schneemann',
    'unit.gingerbread.p': 'Lebkuchenmann', 'unit.gingerbread.n': 'Lebkuchen-Schaukelpferd', 'unit.gingerbread.b': 'Karamellmagier', 'unit.gingerbread.r': 'Lebkuchenturm', 'unit.gingerbread.q': 'Zuckerprinzessin', 'unit.gingerbread.k': 'Lebkuchenkönig',
    'faction.tinpatrol': 'Sternenpatrouille', 'faction.tinmars': 'Marsianer',
    'unit.tinpatrol.p': 'Aufzieh-Soldat', 'unit.tinpatrol.n': 'Hüpfroboter', 'unit.tinpatrol.b': 'Strahlenschütze', 'unit.tinpatrol.r': 'Blechpanzer', 'unit.tinpatrol.q': 'Raketenroboter', 'unit.tinpatrol.k': 'Kommandoroboter',
    'unit.tinmars.p': 'Marsmännchen', 'unit.tinmars.n': 'Fliegende Untertasse', 'unit.tinmars.b': 'Hypnoroboter', 'unit.tinmars.r': 'Laufturm', 'unit.tinmars.q': 'Krakenroboter', 'unit.tinmars.k': 'Hirn im Glas',
    'faction.humans': 'Menschen', 'faction.orcs': 'Orks', 'faction.elves': 'Elfen', 'faction.undead': 'Untote',
    'unit.humans.p': 'Fußsoldat', 'unit.humans.n': 'Ritter', 'unit.humans.b': 'Priester', 'unit.humans.r': 'Turm', 'unit.humans.q': 'Zauberin', 'unit.humans.k': 'König',
    'unit.orcs.p': 'Haudrauf', 'unit.orcs.n': 'Wolfsreiter', 'unit.orcs.b': 'Schamane', 'unit.orcs.r': 'Kriegsturm', 'unit.orcs.q': 'Hexenmeisterin', 'unit.orcs.k': 'Häuptling',
    'unit.elves.p': 'Bogenschützin', 'unit.elves.n': 'Hirschreiter', 'unit.elves.b': 'Druide', 'unit.elves.r': 'Baumwächter', 'unit.elves.q': 'Mondpriesterin', 'unit.elves.k': 'Waldkönig',
    'unit.undead.p': 'Skelett', 'unit.undead.n': 'Todesritter', 'unit.undead.b': 'Nekromant', 'unit.undead.r': 'Gruft', 'unit.undead.q': 'Banshee', 'unit.undead.k': 'Lichkönig'
  });
})(typeof window !== 'undefined' ? window : globalThis);
