/** Финал: рассвет над Памиром, текст концовки, титры, итоги. Две версии — обычная и истинная. */
import { markCleared } from '../game/difficulty';
import { VIEW_H, VIEW_W } from '../config';
import { drawText, wrapText } from '../gfx/font';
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
const CREDITS: [string, string][] = [
  ['Тень Памира', ''],
  ['Игра, код, пиксели и музыка', 'сделаны кодом за одну ночь'],
  ['Персонажи', 'Рафик, Бобо Сафар, Ҳамид, Чашма, Бибигул, Зухра, Нанай-вандак, Вадим, Давлат, Мадина, Фарход, страж, Мирзо'],
  ['Стражи', 'Аждаҳо из вывесок, Дев моста, Наҳанг, Бронзовый страж, Сердце тьмы, Дух барса, Тень'],
  ['Спасибо', 'горам, чаю и тебе'],
];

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
    this.text = [...(this.isTrue ? TRUE : PLAIN), ...epilogue(save)].map((l) => wrapText(l, 360));
    for (let i = 0; i < 90; i++) this.stars.push({ x: Math.random() * VIEW_W, y: Math.random() * 150, s: Math.random() });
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
    // рассвет: от ночи к розовому
    const dawn = Math.min(1, this.t / (textEnd + 200));
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    const top = mix('#07040d', this.isTrue ? '#3a2a6a' : '#1a1440', dawn);
    const bot = mix('#1a1030', this.isTrue ? '#ff9a7a' : '#7a4a6a', dawn);
    g.addColorStop(0, top);
    g.addColorStop(1, bot);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    for (const s of this.stars) {
      const tw = 0.5 + 0.5 * Math.sin(this.t * 0.05 + s.s * 10);
      ctx.globalAlpha = (1 - dawn * 0.8) * (0.4 + 0.6 * tw);
      ctx.fillStyle = '#f4ecd8';
      ctx.fillRect(Math.round(s.x), Math.round(s.y), s.s > 0.85 ? 2 : 1, s.s > 0.85 ? 2 : 1);
    }
    ctx.globalAlpha = 1;
    // солнце
    const sunY = 200 - dawn * 70;
    ctx.fillStyle = this.isTrue ? '#ffd46b' : '#ff9a7a';
    ctx.globalAlpha = dawn;
    ctx.beginPath();
    ctx.arc(VIEW_W / 2, sunY, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // горы
    mountains(ctx, 170, 60, mix('#140c26', '#4a2a4a', dawn), 3);
    mountains(ctx, 200, 45, mix('#0d0716', '#2a1a2a', dawn), 7);
    ctx.fillStyle = mix('#07040d', '#1a0e1a', dawn);
    ctx.fillRect(0, 232, VIEW_W, VIEW_H - 232);
    // вершина, на которой стоит курьер
    ctx.fillStyle = mix('#0a0612', '#2a1424', dawn);
    ctx.beginPath();
    ctx.moveTo(VIEW_W / 2 - 90, 240);
    ctx.lineTo(VIEW_W / 2 - 12, 164);
    ctx.lineTo(VIEW_W / 2 + 6, 162);
    ctx.lineTo(VIEW_W / 2 + 20, 170);
    ctx.lineTo(VIEW_W / 2 + 100, 240);
    ctx.fill();
    ctx.fillStyle = mix('#3a2a4a', '#f4ecd8', dawn * 0.7);
    ctx.beginPath();
    ctx.moveTo(VIEW_W / 2 - 30, 182);
    ctx.lineTo(VIEW_W / 2 - 12, 164);
    ctx.lineTo(VIEW_W / 2 + 6, 162);
    ctx.lineTo(VIEW_W / 2 + 20, 170);
    ctx.lineTo(VIEW_W / 2 + 34, 182);
    ctx.lineTo(VIEW_W / 2 + 14, 176);
    ctx.lineTo(VIEW_W / 2 + 2, 180);
    ctx.lineTo(VIEW_W / 2 - 14, 175);
    ctx.fill();
    // курьер с лампой на вершине
    const hx = VIEW_W / 2 - 3;
    ctx.fillStyle = '#0a0612';
    ctx.fillRect(hx, 152, 6, 10);
    ctx.fillRect(hx + 1, 148, 4, 4);
    ctx.fillStyle = '#ffd46b';
    const fl = 0.7 + 0.3 * Math.sin(this.t * 0.2);
    ctx.globalAlpha = fl;
    ctx.fillRect(hx + 7, 154, 3, 3);
    ctx.globalAlpha = 1;
    const rg = ctx.createRadialGradient(hx + 8, 155, 1, hx + 8, 155, 26);
    rg.addColorStop(0, `rgba(255,212,107,${0.35 * fl})`);
    rg.addColorStop(1, 'rgba(255,212,107,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(hx - 20, 127, 56, 56);

    if (this.t < textEnd) {
      const i = Math.floor(this.t / this.per);
      const lt = this.t % this.per;
      const a = lt < 40 ? lt / 40 : lt > this.per - 40 ? (this.per - lt) / 40 : 1;
      ctx.globalAlpha = a;
      const lines = this.text[i]!;
      lines.forEach((l, k) => drawText(ctx, l, VIEW_W / 2, 40 + k * 13, { align: 'center', color: '#f4ecd8' }));
      ctx.globalAlpha = 1;
      return;
    }
    const ct = this.t - textEnd - 120;
    if (ct < 0) return;
    const ci = Math.floor(ct / 160);
    if (ci < CREDITS.length) {
      const lt = ct % 160;
      const a = lt < 30 ? lt / 30 : lt > 130 ? (160 - lt) / 30 : 1;
      ctx.globalAlpha = a;
      const [h, sub] = CREDITS[ci]!;
      drawText(ctx, h, VIEW_W / 2, 36, { align: 'center', scale: ci === 0 ? 2 : 1, color: '#ffd46b' });
      wrapText(sub, 380).forEach((l, k) => drawText(ctx, l, VIEW_W / 2, 58 + k * 12, { align: 'center' }));
      ctx.globalAlpha = 1;
      return;
    }
    // итоги
    const s = this.save;
    const a = Math.min(1, (ct - CREDITS.length * 160) / 40);
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(7,4,13,0.6)';
    ctx.fillRect(VIEW_W / 2 - 120, 24, 240, 112);
    drawText(ctx, this.isTrue ? 'Истинная концовка' : 'Концовка', VIEW_W / 2, 32, { align: 'center', color: '#ffd46b', scale: 2 });
    drawText(ctx, `Время: ${formatTime(s.time)}`, VIEW_W / 2, 60, { align: 'center' });
    drawText(ctx, `Пройдено: ${completion(s)}%`, VIEW_W / 2, 73, { align: 'center' });
    drawText(ctx, `Падений: ${s.deaths}`, VIEW_W / 2, 86, { align: 'center' });
    drawText(ctx, `Фресок: ${s.frescoes.length} из 9`, VIEW_W / 2, 99, { align: 'center', color: this.isTrue ? '#ffd46b' : '#8a7aa8' });
    if (!this.isTrue) drawText(ctx, 'Найди все фрески — увидишь другую концовку.', VIEW_W / 2, 116, { align: 'center', color: '#8a7aa8' });
    else drawText(ctx, 'Открыта Новая игра+ и бой со стражами.', VIEW_W / 2, 116, { align: 'center', color: '#3fe0d0' });
    ctx.globalAlpha = 1;
  }
}

function mountains(ctx: CanvasRenderingContext2D, base: number, amp: number, color: string, seed: number): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, VIEW_H);
  for (let x = 0; x <= VIEW_W; x += 8) {
    const y = base - Math.abs(Math.sin(x * 0.011 + seed)) * amp - Math.sin(x * 0.037 + seed * 2) * amp * 0.25;
    ctx.lineTo(x, x > VIEW_W / 2 - 20 && x < VIEW_W / 2 + 20 && seed === 3 ? Math.min(y, 162) : y);
  }
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.fill();
}

function mix(a: string, b: string, k: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (s: number): number => Math.round(((pa >> s) & 255) * (1 - k) + ((pb >> s) & 255) * k);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}
