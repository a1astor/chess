/* ==========================================================================
 *  ШАБЛОН НАБОРА ФИГУР — скопируйте этот файл и меняйте под себя.
 *
 *  Подключить набор можно двумя способами:
 *   1) Вкладка «Фигуры» → «Загрузить набор (.js)» — файл сохранится в браузере.
 *   2) Добавить строку в index.html после classic.js:
 *        <script src="js/sets/мой-набор.js"></script>
 *
 *  Всё, чего нет в наборе, берётся у родителя (extends), а затем — стандартное.
 *  Подробное описание API анимаций — в README.md.
 * ========================================================================== */
(function () {
  'use strict';
  const LC = window.LC;

  /* ---------- 1. Внешний вид фигур ----------
   * drawPiece(ctx, type, color, size) рисует фигуру в квадрат size×size.
   *   type:  'p' пешка, 'n' конь, 'b' слон, 'r' ладья, 'q' ферзь, 'k' король
   *   color: 'w' или 'b'
   * Здесь мы берём силуэты «Классики» и красим их в золото и рубин.
   * Вместо рисования можно указать картинки (см. ниже, поле images). */
  const COLORS = {
    w: { hi: '#fff4c4', lo: '#c9952a', line: '#5a3d06' },
    b: { hi: '#ff8a9a', lo: '#7a0f24', line: '#2a0008' }
  };

  function drawPiece(ctx, type, color, size) {
    const c = COLORS[color];
    ctx.save();
    ctx.translate(size / 2, size / 2);
    ctx.scale(size, size);                // дальше рисуем в координатах -0.5..0.5
    ctx.lineJoin = 'round';
    const g = ctx.createLinearGradient(-0.3, -0.4, 0.3, 0.4);
    g.addColorStop(0, c.hi);
    g.addColorStop(1, c.lo);
    for (const part of LC.Classic.SHAPES[type]) {
      ctx.beginPath();
      part(ctx);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = c.line;
      ctx.lineWidth = 0.03;
      ctx.stroke();
    }
    ctx.restore();
  }

  /* ---------- 2. Анимации взятия ----------
   * Функция получает объект `a` и должна вернуть Promise (async-функция).
   * Главное:  a.attacker — бьющая фигура, a.victim — жертва (спрайты:
   *           x, y, z (высота), scale, sx, sy, rot, alpha, tint, tintAmount…)
   *           a.from, a.to, a.victimAt — центры клеток {x, y}; a.size — размер клетки
   * Движение: a.moveTo(спрайт, x, y, мс, сглаживание, {arc, hop}), a.animate(спрайт, {свойства}, мс)
   *           a.tween(мс, (e, t) => {...}), a.wait(мс), a.all(p1, p2)
   * Эффекты:  a.burst / a.sparks / a.smoke / a.ring / a.shatter / a.slice / a.dissolve
   *           a.shake(сила, мс), a.flash(цвет, мс), a.effect(мс, (ctx, t) => рисование)
   * Режиссура: a.impact(x, y, { power }) — удар со стоп-кадром; a.decal('scorch', x, y) — след на клетке;
   *           a.focus([точки]) — куда смотрит камера (по умолчанию — на место боя)
   *           a.sound('boom' | 'hit' | 'slash' | 'magic' | 'zap' | 'whoosh' | …)
   */

  // Пример: пешка подпрыгивает и разбивает жертву, как стекло.
  async function pawnCapture(a) {
    const s = a.attacker, v = a.victim;
    const near = a.near(a.from, a.victimAt, 0.6);            // точка перед жертвой
    await a.moveTo(s, near.x, near.y, 300, 'inOutQuad', { hop: a.size * 0.06 });
    a.tremble(v, 300);                                        // жертва дрожит
    await a.jump(s, v.x, v.y - a.size * 0.1, a.size * 0.5, 320, 'inQuad');
    a.sound('shatter');
    a.impact(v.x, v.y, { power: 1.2 });         // стоп-кадр, вспышка жертвы, тряска
    a.decal('crack', a.victimAt.x, a.victimAt.y); // трещины на клетке
    a.sparks(v.x, v.y, { colors: ['#fff', '#ffe08a'] });
    const shards = a.shatter(v, { grid: 5, force: 300 });    // осколки
    await a.moveTo(s, a.to.x, a.to.y, 200, 'outQuad');
    await shards;
  }

  // Особая комбинация «конь бьёт ферзя» (ключ 'атакующий>жертва').
  async function knightTakesQueen(a) {
    const s = a.attacker, v = a.victim;
    a.sound('magic');
    await a.animate(v, { tintAmount: 1 }, 1);                // мгновенно…
    v.tint = '#ffd700';
    await a.all(
      a.jump(s, a.to.x, a.to.y, a.size * 0.8, 600),
      a.animate(v, { scale: 0, rot: Math.PI * 4 }, 600, 'inBack')
    );
    a.burst(a.to.x, a.to.y, { count: 30, colors: ['#ffd700', '#fff'], shape: 'star', speed: 200, size: 4 });
  }

  /* ---------- 3. Регистрация ---------- */
  LC.Sets.register({
    id: 'my-set',                       // уникальный id
    name: 'Золото и рубин (шаблон)',    // название в интерфейсе
    author: 'Вы',
    description: 'Пример своего набора: пешка разбивает жертву, конь превращает ферзя в звёзды.',
    extends: 'classic',                 // недостающее берётся у «Классики»: ход и простое взятие без эффектов
    drawPiece,
    // images: { base: 'sets/myset/', ext: '.png' },  // вместо drawPiece: файлы wP.png, bK.png…
    captures: {
      p: pawnCapture,                   // анимация для пешки
      'n>q': knightTakesQueen           // только когда конь бьёт ферзя
      // n, b, r, q, k — не заданы: берут простое взятие «Классики»
      // '*': любаяФункция — анимация по умолчанию для всех фигур набора
    }
    // move: async a => {...},          // свой обычный ход
    // promote: async (a, newType) => {...},  // своё превращение пешки
    // boardTheme: { light: '#..', dark: '#..', frame: '#..' }
  });
})();
