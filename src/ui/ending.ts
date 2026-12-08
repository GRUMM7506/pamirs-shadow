/** Финал: рассвет над Памиром, текст концовки, титры, итоги. Две версии — обычная и истинная. */
import { markCleared } from '../game/difficulty';
import { FRAME, UI_H as VIEW_H, UI_W as VIEW_W, VIEW_MAX_W, VIEW_W as FULL_W } from '../config';
import { fillFrame, fillRow } from './viewframe';
import { drawText, textWidth, wrapText } from '../gfx/font';
import { drawGlow } from '../gfx/light';
import { UI } from './frame';
import { drawDivider, drawFramed, drawPanel, K, neonText, statRow } from './kit';
import { DIM, drawIcon, type IconName } from './icons';
import { getPortrait } from '../gfx/portraits';
import { drawLogo, drawOrnament, logoSize } from './titleart';
import { sound } from '../audio/sound';
import type { Game, Scene } from '../game/game';
import type { SaveData } from '../game/save';
import { writeSlot } from '../game/save';
import { completion, formatTime } from '../game/completion';

const PLAIN = [
  'Тень рассыпалась искрами, и горы вздохнули.',
  'Чароғ светит ровно. Шесть стражей спят. Город внизу снова видит звёзды.',
  'Но лампа всё ещё зовёт тени. Однажды кто-то снова поднимется сюда.',
  'Может, ты. Может, Рафик. Скорее ты.',
];
const TRUE = [
  'Тень не рассыпалась. Она выпрямилась и стала старым хранителем в бронзе и шёлке.',
  '«Ты назвал все девять звёзд», — сказал он. — «Песня вернулась. Можно больше не стеречь».',
  'Курьер запел — не очень умело, но горы подхватили.',
  'Свет перестал звать тени. Тени ушли домой. Рассвет над Памиром был розовый, как вывеска на рынке.',
  'В посылке «Хранителю вершины» был чай. Хранитель выпил пиалу и сказал, что сорок лет выдержки пошли ему на пользу.',
];
/** Эпилог: что стало с теми, кто шёл рядом. Зависит от того, собрана ли песня. */
function epilogue(s: SaveData): string[] {
  return [
    s.flags['song:all']
      ? 'У ворот Хисора пели семеро: родник, пекарша, купец, спелеолог, пастух, астроном и чайханщик. Фальшивили все, кроме родника.'
      : 'У ворот ждал Сафар с чайником. Песню до конца так никто и не вспомнил: не хватило строчек. Их знают люди по дороге.',
    'Ҳамид дочинил пирс. Мадина оставила на вершине флажок. Зухра закрасила последнее белое пятно на карте. Вадим так и варит чай.',
    'Бобо Сафар остался в крепости — стеречь, но уже не один: Рафик носит ему почту. Вовремя. Почти. Шапку от Бибигул так и не нашли.',
  ];
}
/** Титры: заголовок и строка, или ряд портретов (id жителя и короткое имя), или стражи. */
type Credit = { h: string; sub: string } | { h: string; cast: [string, string][] } | { h: string; guards: true };
const CREDITS: Credit[] = [
  { h: 'Тень Памира', sub: '' },
  { h: 'Игра, код, пиксели и музыка', sub: 'сделаны кодом за одну ночь' },
  {
    h: 'Персонажи',
    cast: [
      ['rafik', 'Рафик'],
      ['bobo', 'Бобо Сафар'],
      ['kampir', 'Бибигул'],
      ['chashma', 'Чашма'],
      ['baliqchi', 'Ҳамид'],
      ['bolo', 'Зухра'],
      ['merchant', 'Мирзо'],
    ],
  },
  {
    h: 'В пути',
    cast: [
      ['sogdian', 'Нанай-вандак'],
      ['spelunker', 'Вадим'],
      ['chopon', 'Давлат'],
      ['safar', 'Сафар'],
      ['umed', 'Умед'],
      ['alpinist', 'Мадина'],
    ],
  },
  {
    h: 'И ещё',
    cast: [
      ['astronom', 'Фарход'],
      ['m_lake', 'Саодат'],
      ['m_ruins', 'Вагиз'],
      ['m_pamir', 'Гулбек'],
      ['khurshed', 'Хуршед'],
      ['guard', 'Страж'],
    ],
  },
  { h: 'Стражи', guards: true },
  { h: 'Спасибо', sub: 'горам, чаю и тебе' },
];
/** Стражи песни и те, что вне её. */
const GUARDS = ['Аждаҳо из вывесок', 'Дев моста', 'Наҳанг', 'Бронзовый страж', 'Сердце тьмы', 'Дух барса', 'Тень'];
const GUARDS_ASIDE = ['Секач', 'Албасты', 'Хуршед'];

export class Ending implements Scene {
  readonly id = 'Ending';
  t = 0;
  stage = 0;
  stars: { x: number; y: number; s: number }[] = [];
  readonly text: string[][];
  readonly isTrue: boolean;
  constructor(
    readonly game: Game,
    readonly save: SaveData,
    readonly slot: number,
  ) {
    this.isTrue = save.ending === 'true';
    // портреты жителей для титров: в концовку могли прийти, не встретив никого в этой сессии
    void import('../game/entities/npcs').then((m) => m.registerCast());
    this.text = [...(this.isTrue ? TRUE : PLAIN), ...epilogue(save)].map((l) => wrapText(l, 360));
    for (let i = 0; i < 90; i++) this.stars.push({ x: Math.random() * VIEW_W, y: Math.random() * 150, s: Math.random() });
    // звёзды для полей широкого кадра (слева и справа от опорного)
    const side = (VIEW_MAX_W - VIEW_W) / 2;
    for (let i = 0; i < 30; i++) this.stars.push({ x: i % 2 ? -Math.random() * side : VIEW_W + Math.random() * side, y: Math.random() * 150, s: Math.random() });
    if (!save.flags['ending:' + save.ending]) save.flags['ending:' + save.ending] = 1;
    save.flags.cleared = 1;
    // прохождение помнит устройство, а не слот: хардкор остаётся открытым, даже если слот сотрут
    if (slot >= 0) markCleared();
    if (slot >= 0) writeSlot(slot, save);
  }
  enter(): void {
    sound.music(this.isTrue ? 'ending_true' : 'ending');
  }
  /** Кадры на абзац. */
  private readonly per = 280;
  update(): void {
    this.t++;
    const inp = this.game.input;
    const total = this.text.length * this.per + 120 + CREDITS.length * 160 + 60;
    if (this.t > 60 && (inp.pressed('confirm') || inp.pressed('jump') || inp.pressed('attack'))) {
      // ускорить: перейти к следующему абзацу
      if (this.t < total) this.t = Math.min(total, (Math.floor(this.t / this.per) + 1) * this.per);
      else this.finish();
    }
    if (this.t > total + 900) this.finish();
  }
  private done = false;
  finish(): void {
    if (this.done) return;
    this.done = true;
    void import('./title').then((m) => this.game.setScene(new m.Title(this.game), 60));
  }
  render(ctx: CanvasRenderingContext2D): void {
    const textEnd = this.text.length * this.per;
    const t = this.t;
    // рассвет: от ночи к розовому
    const dawn = Math.min(1, t / (textEnd + 200));
    const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    sky.addColorStop(0, mix('#07040d', this.isTrue ? '#2a2060' : '#1a1440', dawn));
    sky.addColorStop(0.55, mix('#120a24', this.isTrue ? '#a04a8a' : '#5a3a6a', dawn));
    sky.addColorStop(0.8, mix('#1a1030', this.isTrue ? '#ff9a7a' : '#a85a6a', dawn));
    sky.addColorStop(1, mix('#1a1030', this.isTrue ? '#ffd08a' : '#c87a6a', dawn));
    ctx.fillStyle = sky;
    fillFrame(ctx);
    // звёзды гаснут с рассветом; изредка падает одна
    for (const s of this.stars) {
      const tw = 0.5 + 0.5 * Math.sin(t * 0.05 + s.s * 10);
      ctx.globalAlpha = (1 - dawn * 0.85) * (0.4 + 0.6 * tw);
      ctx.fillStyle = '#f4ecd8';
      const sz = s.s > 0.85 ? 1.5 : 0.75;
      ctx.fillRect(s.x, s.y, sz, sz);
    }
    const sh = t % 420;
    if (sh < 26 && dawn < 0.7) {
      const k = sh / 26;
      const sx = 80 + ((Math.floor(t / 420) * 97) % 300) + k * 70;
      const sy = 24 + k * 26;
      const g = ctx.createLinearGradient(sx - 22, sy - 8, sx, sy);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(1, `rgba(255,255,255,${0.9 * (1 - k)})`);
      ctx.strokeStyle = g;
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(sx - 22, sy - 8);
      ctx.lineTo(sx, sy);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // истинная концовка: девять звёзд собираются в созвездие
    if (this.isTrue) this.constellation(ctx, Math.min(1, t / (textEnd * 0.7)));
    // солнце встаёт: ореол, лучи, диск
    const sunY = 214 - dawn * 82;
    const cx = VIEW_W / 2 + 40;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.5 * dawn;
    drawGlow(ctx, this.isTrue ? '#ffb070' : '#ff7a7a', cx, sunY, 150);
    ctx.globalAlpha = 0.6 * dawn;
    drawGlow(ctx, '#ffe0a0', cx, sunY, 60);
    // лучи
    ctx.globalAlpha = 0.07 * dawn;
    ctx.fillStyle = '#ffe9c0';
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI / 2 + (i - 4) * 0.28 + Math.sin(t * 0.004 + i) * 0.04;
      ctx.beginPath();
      ctx.moveTo(cx, sunY);
      ctx.lineTo(cx + Math.cos(a - 0.05) * 320, sunY + Math.sin(a - 0.05) * 320);
      ctx.lineTo(cx + Math.cos(a + 0.05) * 320, sunY + Math.sin(a + 0.05) * 320);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = dawn;
    ctx.fillStyle = this.isTrue ? '#ffe7a0' : '#ffb59a';
    ctx.beginPath();
    ctx.arc(cx, sunY, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // горы в три плана; дальние чуть плывут
    mountains(ctx, 160, 64, mix('#1a1030', this.isTrue ? '#8a5a8a' : '#5a3a5a', dawn), 3, t * 0.02, mix('#2a1a40', '#ffd0e0', dawn * 0.8));
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.18 + 0.2 * dawn;
    const mist = ctx.createLinearGradient(0, 160, 0, 200);
    mist.addColorStop(0, 'rgba(255,190,200,0)');
    mist.addColorStop(0.6, 'rgba(255,190,200,0.35)');
    mist.addColorStop(1, 'rgba(255,190,200,0)');
    ctx.fillStyle = mist;
    fillRow(ctx, 160, 40);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    mountains(ctx, 196, 46, mix('#120a20', this.isTrue ? '#4a2a4a' : '#3a2030', dawn), 7, t * 0.05, null);
    ctx.fillStyle = mix('#07040d', '#1a0e1a', dawn);
    fillRow(ctx, 232, VIEW_H - 232 + FRAME.oy);
    // птицы на рассвете
    if (dawn > 0.35) {
      ctx.fillStyle = mix('#07040d', '#3a1a30', dawn);
      ctx.globalAlpha = Math.min(1, (dawn - 0.35) * 4);
      for (let i = 0; i < 5; i++) {
        const bx = ((t * (0.25 + i * 0.03) + i * 90) % (FULL_W + 60)) - 30 - FRAME.ox;
        const by = 92 + i * 7 + Math.sin(t * 0.02 + i) * 4;
        const flap = Math.floor(t / 10 + i) % 2;
        ctx.fillRect(Math.round(bx) - 2, Math.round(by) - flap, 2, 1);
        ctx.fillRect(Math.round(bx) + 1, Math.round(by) - flap, 2, 1);
        ctx.fillRect(Math.round(bx), Math.round(by), 1, 1);
      }
      ctx.globalAlpha = 1;
    }
    // вершина, на которой стоит курьер
    const px = VIEW_W / 2;
    ctx.fillStyle = mix('#0a0612', '#2a1424', dawn);
    ctx.beginPath();
    ctx.moveTo(px - 110, 250);
    ctx.lineTo(px - 12, 164);
    ctx.lineTo(px + 6, 162);
    ctx.lineTo(px + 20, 170);
    ctx.lineTo(px + 120, 250);
    ctx.fill();
    ctx.fillStyle = mix('#3a2a4a', '#ffe8f0', dawn * 0.75);
    ctx.beginPath();
    ctx.moveTo(px - 30, 182);
    ctx.lineTo(px - 12, 164);
    ctx.lineTo(px + 6, 162);
    ctx.lineTo(px + 20, 170);
    ctx.lineTo(px + 34, 182);
    ctx.lineTo(px + 14, 176);
    ctx.lineTo(px + 2, 180);
    ctx.lineTo(px - 14, 175);
    ctx.fill();
    // курьер: силуэт, шарф по ветру, лампа
    const hx = Math.round(px - 3);
    ctx.fillStyle = '#0a0612';
    ctx.fillRect(hx, 152, 6, 10);
    ctx.fillRect(hx + 1, 148, 4, 4);
    ctx.fillStyle = '#c8283a';
    const wv = Math.floor(t / 8) % 3;
    ctx.fillRect(hx - 3, 152 + (wv === 1 ? 1 : 0), 3, 1);
    ctx.fillRect(hx - 6, 152 + (wv === 2 ? 1 : 0), 3, 1);
    ctx.fillRect(hx - 8, 153 - (wv === 0 ? 1 : 0), 2, 1);
    const fl = 0.7 + 0.3 * Math.sin(t * 0.2);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.6 * fl;
    drawGlow(ctx, '#ffd46b', hx + 8, 155, 22);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = fl;
    ctx.fillStyle = '#ffd46b';
    ctx.fillRect(hx + 7, 154, 3, 3);
    ctx.globalAlpha = 1;
    // кинорамка
    const bar = Math.round(18 * Math.min(1, t / 50));
    ctx.fillStyle = '#000000';
    fillRow(ctx, -FRAME.oy, bar + FRAME.oy);
    fillRow(ctx, VIEW_H - bar, bar + FRAME.oy);

    if (t < textEnd) {
      const i = Math.floor(t / this.per);
      const lt = t % this.per;
      const a = lt < 40 ? lt / 40 : lt > this.per - 40 ? (this.per - lt) / 40 : 1;
      const rise = (1 - Math.min(1, lt / 40)) * 4;
      const lines = this.text[i]!;
      ctx.globalAlpha = a * 0.55;
      const bh = lines.length * 13 + 10;
      const g = ctx.createLinearGradient(0, 30, 0, 30 + bh);
      g.addColorStop(0, 'rgba(7,4,13,0)');
      g.addColorStop(0.5, 'rgba(7,4,13,0.6)');
      g.addColorStop(1, 'rgba(7,4,13,0)');
      ctx.fillStyle = g;
      ctx.fillRect(40, 28, VIEW_W - 80, bh);
      ctx.globalAlpha = a;
      lines.forEach((l, k) => drawText(ctx, l, VIEW_W / 2, 34 + k * 13 + rise, { align: 'center', color: '#f4ecd8' }));
      // номер абзаца — точками
      for (let k = 0; k < this.text.length; k++) {
        ctx.fillStyle = k === i ? K.sel : 'rgba(244,236,216,0.25)';
        ctx.fillRect(VIEW_W / 2 - this.text.length * 3 + k * 6, VIEW_H - 11, 2, 2);
      }
      ctx.globalAlpha = 1;
      return;
    }
    const ct = t - textEnd - 120;
    if (ct < 0) return;
    const ci = Math.floor(ct / 160);
    if (ci < CREDITS.length) {
      const lt = ct % 160;
      const a = lt < 30 ? lt / 30 : lt > 130 ? (160 - lt) / 30 : 1;
      const rise = (1 - Math.min(1, lt / 30)) * 5;
      ctx.globalAlpha = a;
      const c = CREDITS[ci]!;
      if (ci === 0) {
        drawLogo(ctx, VIEW_W / 2, 30 + rise, a, t);
        drawOrnament(ctx, VIEW_W / 2, 30 + logoSize().h + 4 + rise, a);
        drawText(ctx, 'игра, сделанная кодом', VIEW_W / 2, 84 + rise, { align: 'center', color: '#bffff6' });
      } else {
        neonText(ctx, c.h, VIEW_W / 2, 34 + rise, K.sel, '#ff9a5a', 0.25, 'center');
        drawDivider(ctx, VIEW_W / 2 - 60, 48 + rise, 120);
        if ('sub' in c) wrapText(c.sub, 380).forEach((l, k) => drawText(ctx, l, VIEW_W / 2, 56 + k * 12 + rise, { align: 'center' }));
        else if ('cast' in c) this.cast(ctx, c.cast, lt, a, rise);
        else this.guards(ctx, lt, a, rise);
      }
      ctx.globalAlpha = 1;
      return;
    }
    // итоги
    const s = this.save;
    const a = Math.min(1, (ct - CREDITS.length * 160) / 40);
    ctx.globalAlpha = a;
    const w = 250;
    const x = VIEW_W / 2 - w / 2;
    drawPanel(ctx, x, 28, w, 118, { title: this.isTrue ? 'Истинная концовка' : 'Концовка' });
    const rows: [IconName, string, string, string?][] = [
      ['time', 'Время', formatTime(s.time)],
      ['star', 'Пройдено', `${completion(s)}%`, K.sel],
      ['heart', 'Падений', String(s.deaths), '#ff9ab0'],
      ['fresco', 'Фресок', `${s.frescoes.length} из 9`, this.isTrue ? K.sel : UI.dim],
    ];
    rows.forEach(([ic, l, v, c], i) => statRow(ctx, ic, l, v, x + 20, 44 + i * 14, w - 40, c));
    drawDivider(ctx, x + 14, 104, w - 28);
    if (!this.isTrue) drawText(ctx, 'Найди все фрески — увидишь другую концовку.', VIEW_W / 2, 112, { align: 'center', color: UI.dim });
    else drawText(ctx, 'Открыта Новая игра+ и бой со стражами.', VIEW_W / 2, 112, { align: 'center', color: UI.teal });
    if (Math.floor(t / 30) % 2 === 0) drawText(ctx, 'Дальше', VIEW_W / 2, 127, { align: 'center', color: K.sel });
    ctx.globalAlpha = 1;
  }
  /** Мягкая тёмная лента под титрами: небо светлеет, буквам нужна опора. */
  private band(ctx: CanvasRenderingContext2D, y: number, h: number, a: number): void {
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, 'rgba(7,4,13,0)');
    g.addColorStop(0.5, 'rgba(7,4,13,0.5)');
    g.addColorStop(1, 'rgba(7,4,13,0)');
    ctx.globalAlpha = a;
    ctx.fillStyle = g;
    ctx.fillRect(30, y, VIEW_W - 60, h);
  }
  /** Ряд портретов: выходят по одному слева направо, улыбаются; имя — под рамкой. */
  private cast(ctx: CanvasRenderingContext2D, list: [string, string][], lt: number, a: number, rise: number): void {
    this.band(ctx, 52, 76, a);
    const step = list.length > 6 ? 60 : 64;
    const x0 = Math.round(VIEW_W / 2 - (list.length * step - 10) / 2);
    list.forEach(([id, name], i) => {
      const k = Math.max(0, Math.min(1, (lt - 6 - i * 5) / 14));
      if (k <= 0) return;
      const face = getPortrait(id, this.t + i * 37, false, 'happy');
      if (!face) return;
      const x = x0 + i * step;
      const y = Math.round(60 + rise + (1 - k) * 6);
      ctx.globalAlpha = a * k;
      drawFramed(ctx, face, x, y, 48, 48);
      drawText(ctx, name, x + 24, y + 55, { align: 'center', color: '#ffe7c0', outline: K.ink });
    });
    ctx.globalAlpha = a;
  }
  /** Стражи: семь печатей песни в два столбца и трое вне её. */
  private guards(ctx: CanvasRenderingContext2D, lt: number, a: number, rise: number): void {
    this.band(ctx, 52, 96, a);
    const row = (name: string, x: number, y: number, i: number, aside: boolean): void => {
      const k = Math.max(0, Math.min(1, (lt - 6 - i * 4) / 12));
      if (k <= 0) return;
      ctx.globalAlpha = a * k;
      drawIcon(ctx, 'boss', x + 5, y + 5, aside ? DIM : undefined);
      drawText(ctx, name, x + 14, y, { color: aside ? '#bfb0d8' : '#ffe7c0', outline: K.ink });
    };
    // два столбца по центру: ширина — по самому длинному имени в каждом
    const colW = (list: string[]): number => 14 + Math.max(...list.map((g) => textWidth(g)));
    const w1 = colW(GUARDS.slice(0, 4));
    const w2 = colW(GUARDS.slice(4));
    const x1 = Math.round(VIEW_W / 2 - (w1 + 36 + w2) / 2);
    GUARDS.forEach((g, i) => row(g, i < 4 ? x1 : x1 + w1 + 36, 58 + rise + (i % 4) * 13, i, false));
    drawText(ctx, 'вне песни', VIEW_W / 2, 114 + rise, { align: 'center', color: UI.dim, outline: K.ink });
    const aw = GUARDS_ASIDE.reduce((acc, g) => acc + 14 + textWidth(g), 0) + 30 * (GUARDS_ASIDE.length - 1);
    let ax = Math.round(VIEW_W / 2 - aw / 2);
    GUARDS_ASIDE.forEach((g, i) => {
      row(g, ax, 128 + rise, 7 + i, true);
      ax += 14 + textWidth(g) + 30;
    });
    ctx.globalAlpha = a;
  }
  /** Девять звёзд: по одной загораются и соединяются нитями. */
  private constellation(ctx: CanvasRenderingContext2D, k: number): void {
    const n = Math.floor(k * 9.99);
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(160,220,255,0.35)';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    for (let i = 1; i < n && i < NINE.length; i++) {
      ctx.moveTo(NINE[i - 1]![0], NINE[i - 1]![1]);
      ctx.lineTo(NINE[i]![0], NINE[i]![1]);
    }
    ctx.stroke();
    for (let i = 0; i < n && i < NINE.length; i++) {
      const [x, y] = NINE[i]!;
      ctx.globalAlpha = 0.6 + 0.4 * Math.sin(this.t * 0.06 + i);
      drawGlow(ctx, '#9ae8ff', x, y, 9);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - 0.75, y - 0.75, 1.5, 1.5);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
}

/** Созвездие «Девять звёзд»: курьер с лампой, если присмотреться. */
const NINE: [number, number][] = [
  [92, 70],
  [110, 58],
  [131, 64],
  [146, 82],
  [168, 76],
  [330, 60],
  [352, 72],
  [372, 66],
  [392, 84],
];

function mountains(ctx: CanvasRenderingContext2D, base: number, amp: number, color: string, seed: number, off: number, rim: string | null): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  // хребет идёт через весь видимый кадр, а не только через опорный
  const x0 = -Math.ceil(FRAME.ox / 6) * 6;
  const x1 = VIEW_W - x0;
  const bottom = VIEW_H + FRAME.oy;
  ctx.moveTo(x0, bottom);
  const ys: number[] = TMP;
  let k = 0;
  for (let x = x0; x <= x1; x += 6) {
    const xx = x + off;
    const y = base - Math.abs(Math.sin(xx * 0.011 + seed)) * amp - Math.sin(xx * 0.037 + seed * 2) * amp * 0.25;
    ys[k++] = y;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(x1, bottom);
  ctx.fill();
  if (!rim) return;
  // кромка гор подсвечена зарёй
  ctx.strokeStyle = rim;
  ctx.lineWidth = 0.75;
  ctx.globalAlpha = 0.6;
  ctx.beginPath();
  for (let i = 0; i < k; i++) {
    if (i === 0) ctx.moveTo(x0, ys[0]!);
    else ctx.lineTo(x0 + i * 6, ys[i]!);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
}
const TMP: number[] = [];

function mix(a: string, b: string, k: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (s: number): number => Math.round(((pa >> s) & 255) * (1 - k) + ((pb >> s) & 255) * k);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}
