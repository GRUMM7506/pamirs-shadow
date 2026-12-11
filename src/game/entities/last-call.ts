import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { drawText } from '../../gfx/font';
import { DialogModal } from '../../ui/dialog';
import { LAST_CALL as C } from '../../world/last-call';
import { Entity } from '../entity';
import type { Play } from '../play';
import { prompt } from './items';

const AMBER = '#f6cb99';
const GREEN = '#9fe0c9';

export class LastCall extends Entity {
  constructor(tx: number, ty: number, private readonly crank: boolean) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
  }

  private near(p: Play): boolean {
    return Math.abs(p.player.cx - this.cx) < 27 && Math.abs(p.player.cy - this.cy) < 26;
  }

  override update(p: Play): void {
    if (p.modal || !this.near(p) || !p.input.pressed('up')) return;
    const f = p.save.flags;
    p.input.consume();
    if (!f.c_dispatch_done) return;
    if (this.crank) {
      if (!f[C.open]) {
        f[C.open] = 1;
        p.autosave();
        sound.sfx('lever');
      }
      p.toastMsg('Тяга подняла заслонку. Спустись сквозь настил и пройди влево под стеллажом.', AMBER);
    } else if (f[C.met]) {
      p.toastMsg('Мастер у лестницы. Теперь ему слышно даже тех, кто зовёт с площади.', GREEN);
    } else if (!f[C.open]) {
      p.toastMsg('Через ставню слышно стук. Подними наружную тягу на правом настиле.', AMBER);
    } else {
      p.modal = new DialogModal([
        { who: 'Мастер вывесок', text: 'Думал, опять ответит табло. Оно поставило «никого нет», а я весь вечер держал здесь пружину. Отпусти я её, ставня бы захлопнулась.' },
        { who: 'hero', text: 'Отпускай. Я подпер тягу снаружи. Можешь убрать руку и идти к лестнице.' },
        { who: 'Мастер вывесок', text: 'Тогда вот что: на площади не верь стрелке «выход». Она сегодня трижды повернулась к стене. Иди на шаги, не на стрелку.' },
        { who: 'hero', text: 'Седа, слышишь? Он у лестницы. Графу «не найден» не заполняй.' },
      ], () => {
        f[C.met] = 1;
        p.autosave();
        sound.sfx('gate');
        p.toastMsg('Мастер вышел сам. Вернись влево через Коммутатор, затем через двор реле. Дорога к Площади открыта.', GREEN);
      });
    }
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const f = p.save.flags;
    if (this.crank) {
      ctx.fillStyle = '#77535b';
      ctx.fillRect(x, y - 28, 4, 37);
      ctx.fillStyle = f[C.open] ? GREEN : AMBER;
      ctx.fillRect(x - (f[C.open] ? 1 : 8), y - (f[C.open] ? 21 : 4), 22, 4);
    } else {
      ctx.fillStyle = '#51364c';
      ctx.fillRect(x - 20, y - 41, 56, 56);
      ctx.fillStyle = f[C.open] ? '#876c68' : '#392837';
      ctx.fillRect(x - 15, y - 35, 47, 37);
      ctx.fillStyle = f[C.met] ? GREEN : AMBER;
      ctx.fillRect(x + 3, y - 23, 10, 8);
      if (f[C.met]) drawText(ctx, 'МАСТЕР ВЫШЕЛ', x + 8, y - 54, { align: 'center', color: GREEN });
    }
    if (this.near(p)) prompt(p, x + 8, y - (this.crank ? 39 : 62),
      this.crank ? 'Поднять тягу' : 'Ответить на стук');
  }
}
