import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { drawText } from '../../gfx/font';
import { DialogModal } from '../../ui/dialog';
import { formatTime } from '../completion';
import { Entity } from '../entity';
import type { Play } from '../play';
import { prompt } from './items';

const DASH = 'c_dispatch_dash';
const SIGNAL = 'c_dispatch_signal';
const CALLED = 'c_dispatch_called';
const DONE = 'c_dispatch_done';
const START = 'c_dispatch_start_frame';
const LAP = 'c_dispatch_lap_frames';
const WINDOW = 121;
const RECEIVER_TILES = 12;

function closeTo(e: Entity, p: Play, radius: number): boolean {
  return Math.hypot(e.cx - p.player.cx, e.cy - p.player.cy) < radius;
}

function latch(p: Play, flag: string, line: string): void {
  p.save.flags[flag] = 1;
  p.autosave();
  sound.sfx('lever');
  p.toastMsg(line, '#ace4d3');
}

function frame(ctx: CanvasRenderingContext2D, x: number, y: number, color: string): void {
  ctx.fillStyle = '#272337';
  ctx.fillRect(x - 7, y - 22, 31, 38);
  ctx.fillStyle = color;
  ctx.fillRect(x - 5, y - 19, 3, 33);
  ctx.fillRect(x + 19, y - 19, 3, 33);
  ctx.fillRect(x - 5, y - 19, 27, 2);
  ctx.fillRect(x + 2, y + 12, 13, 2);
}

/** Первая рамка не бьёт и не закрывается. Она учит именно рывку, а не прыжку над опасностью. */
export class DispatchPad extends Entity {
  constructor(tx: number, ty: number) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
  }

  override update(p: Play): void {
    if (!p.save.flags[DASH] && p.player.state === 'dash' && closeTo(this, p, 17))
      latch(p, DASH, 'Рамка запомнила рывок. Заслонка открыта.');
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const ok = !!p.save.flags[DASH];
    frame(ctx, x, y, ok ? '#6dd7bc' : '#d4aa81');
    drawText(ctx, ok ? 'ПРОЙДЕНО' : 'РЫВОК', x + 8, y - 33, { align: 'center', color: ok ? '#b5edde' : '#f1cc96', shadow: null });
  }
}

/** Короткая связь между пускателем и приёмником. Тайм-аут безопасен и не мешает повторить попытку. */
export class DispatchSprint extends Entity {
  remaining = 0;

  constructor(tx: number, ty: number) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
  }

  override update(p: Play): void {
    if (p.save.flags[SIGNAL] || p.modal) return;
    if (closeTo(this, p, 29) && p.input.pressed('up')) {
      p.input.consume();
      this.remaining = WINDOW;
      sound.sfx('neon_on');
    }
    if (this.remaining <= 0) return;
    const cx = this.cx + RECEIVER_TILES * TILE;
    const pl = p.player;
    if (pl.state === 'dash' && Math.hypot(pl.cx - cx, pl.cy - this.cy) < 19) {
      this.remaining = 0;
      latch(p, SIGNAL, 'Приёмник ответил. Провода к коммутатору ожили.');
      return;
    }
    if (--this.remaining === 0) p.toastMsg('Сигнал погас. Вернись к пускателю, чтобы попробовать снова.', '#ddbc9b');
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const ok = !!p.save.flags[SIGNAL];
    const live = this.remaining > 0;
    const dx = RECEIVER_TILES * TILE;
    const col = ok || live ? '#78e1c4' : '#80687a';
    frame(ctx, x + dx, y, col);
    ctx.fillStyle = '#332739';
    ctx.fillRect(x - 5, y - 11, 25, 24);
    ctx.fillStyle = col;
    ctx.fillRect(x, y - 6, 14, 5);
    ctx.fillRect(x + 8, y - 43, dx, 1);
    ctx.fillRect(x + 8, y - 43, 1, 30);
    ctx.fillRect(x + 8 + dx, y - 43, 1, 23);
    if (live) {
      ctx.fillStyle = '#f2c389';
      ctx.fillRect(x + 8 + dx - Math.round(dx * this.remaining / WINDOW), y - 44, 6, 3);
      ctx.fillStyle = '#934f5d';
      ctx.fillRect(x - 3, y - 25, 22, 3);
      ctx.fillStyle = '#9ce6d2';
      ctx.fillRect(x - 3, y - 25, Math.round(22 * this.remaining / WINDOW), 3);
    }
    if (!ok && closeTo(this, p, 29)) prompt(p, x + 7, y - 59, live ? 'Перезапустить сигнал' : 'Запустить сигнал');
  }

  override lights(p: Play): void {
    if (this.remaining > 0 || p.save.flags[SIGNAL]) p.lightLayer.add(this.cx + RECEIVER_TILES * TILE, this.cy - 5, 42, '#86e0c4', 0.56);
  }
}

export type DispatchPart = 'start' | 'switch' | 'end';

/** Разговор не заменяет действие, а связывает найденный голос, доступ к площади и решение курьера. */
export class DispatchBoard extends Entity {
  constructor(tx: number, ty: number, readonly part: DispatchPart) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
  }

  override update(p: Play): void {
    if (p.modal || !closeTo(this, p, 38)) return;
    const f = p.save.flags;
    if (this.part === 'start' && !f[START] && !f[DONE]) {
      // Локальные игровые кадры, без телеметрии; +1 оставляет ноль признаком отсутствия замера.
      f[START] = p.save.time + 1;
      p.autosave();
    }
    if (!p.input.pressed('up')) return;
    p.input.consume();
    if (this.part === 'start') {
      p.modal = new DialogModal([
        { who: 'Седа', text: f[DONE] ? 'Выход на площадь снова принимает вызовы. Там тебя услышат.' : 'Звонок с площади пропал. Из подземной будки стучат в трубу, а табло пишет, что там никого.' },
        { who: 'hero', text: f[DONE] ? 'Не выключайте, пока я спускаюсь.' : 'Я найду коммутатор. Не вычёркивайте вызов, пока я не вернусь.' },
      ]);
      return;
    }
    if (this.part === 'switch') {
      if (!f[SIGNAL]) {
        p.toastMsg('Провод молчит. Вернись к сигнальному реле.', '#e8c39d');
        return;
      }
      if (!f[CALLED]) latch(p, CALLED, 'В трубке: «Я здесь. Не отмечай, что меня не нашли». Голос ушёл в соседнее окно.');
      else p.toastMsg('Линия занята вызовом. Дежурная в соседнем окне.', '#ace4d3');
      return;
    }
    if (f[DONE]) {
      const lap = f[LAP];
      const duration = lap === undefined ? '' : ' Игровое время на маршруте: ' + formatTime(lap) + '.';
      p.toastMsg('Седа: «Площадь снова на связи. Тебя ждут внизу».' + duration, '#ace4d3');
      return;
    }
    if (!f[CALLED]) {
      p.toastMsg('Седа: «Сначала прими вызов в коммутаторе».', '#e8c39d');
      return;
    }
    p.modal = new DialogModal([
      { who: 'Седа', text: 'Теперь и я его слышу. В ведомости строка пустая. Кому записывать вызов?' },
      { who: 'hero', text: 'Запиши, что я иду. Я сам сидел у закрытого подъезда: знал, что меня ждут, а в приложении уже стояло «не найден».' },
      { who: 'Седа', text: 'Тогда не ставлю точку. Зажигаю вход на площадь, и в будке поймут, что ты идёшь.' },
    ], (scene) => {
      const flags = scene.save.flags;
      if (flags[START]) flags[LAP] = Math.max(0, scene.save.time - (flags[START]! - 1));
      latch(scene, DONE, 'Вызов принят. Открыты спуск во двор и проход на Площадь вывесок.');
    });
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const done = !!p.save.flags[DONE];
    const lit = this.part === 'switch' ? !!p.save.flags[CALLED] : done;
    ctx.fillStyle = '#2f293b';
    ctx.fillRect(x - 41, y - 39, 99, 52);
    ctx.fillStyle = '#67485c';
    ctx.fillRect(x - 37, y - 35, 91, 40);
    ctx.fillStyle = '#312239';
    ctx.fillRect(x - 33, y - 31, 83, 25);
    ctx.fillStyle = '#d6ae94';
    for (let i = 0; i < 6; i++) ctx.fillRect(x - 31 + 13 * i, y - 5, 5, 2);
    if (this.part !== 'switch') {
      ctx.fillStyle = '#925f78';
      ctx.fillRect(x + 39, y - 17, 12, 22);
      ctx.fillStyle = '#eac5a2';
      ctx.fillRect(x + 41, y - 24, 8, 10);
    }
    drawText(ctx, lit ? 'НА СВЯЗИ' : this.part === 'switch' ? 'ВЫЗОВ' : 'ДЕЖУРНАЯ', x + 4, y - 23, { align: 'center', color: lit ? '#ade8d4' : '#d9ae9c', shadow: null });
    if (closeTo(this, p, 38)) prompt(p, x + 7, y - 54, this.part === 'switch' ? 'Принять вызов' : 'Поговорить с Седой');
  }

  override lights(p: Play): void {
    if (p.save.flags[DONE]) p.lightLayer.add(this.cx, this.cy - 24, 52, '#88d9c5', 0.48, 0.08);
  }
}
