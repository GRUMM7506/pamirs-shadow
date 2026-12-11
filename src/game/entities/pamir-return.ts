import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { drawText } from '../../gfx/font';
import { DialogModal } from '../../ui/dialog';
import { PAMIR_RETURN as R } from '../../world/pamir-return';
import { Entity } from '../entity';
import type { Play } from '../play';
import { Anchor, prompt } from './items';

const LINEN = '#ffe2aa';
const RED = '#de775f';
const GREEN = '#9fe1d0';

export class ReturnVane extends Anchor {
  override update(p: Play): void {
    const pl = p.player;
    if (p.save.flags[R.raised] || !p.save.flags.pamir_relief_done || pl.state !== 'hook' ||
        pl.hookTarget?.x !== this.cx || pl.hookTarget.y !== this.cy ||
        Math.hypot(pl.cx - this.cx, pl.cy - this.cy) >= 27) return;
    p.save.flags[R.raised] = 1;
    p.autosave();
    sound.sfx('lever');
    p.toastMsg('Полотно на ветру. Теперь поднимись к оконцу и проверь, видит ли его Хисор.', LINEN);
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    ctx.fillStyle = '#653c34';
    ctx.fillRect(x - 5, y - 60, 3, 70);
    const raised = !!p.save.flags[R.raised];
    const top = y - (raised ? 58 : 19);
    const tail = raised ? Math.floor(Math.sin(p.time / 9) * 3) : 0;
    ctx.fillStyle = p.save.flags[R.sent] ? GREEN : RED;
    ctx.beginPath();
    ctx.moveTo(x - 2, top);
    ctx.lineTo(x + (raised ? 33 : 10), top + tail);
    ctx.lineTo(x + (raised ? 28 : 8), top + 13);
    ctx.lineTo(x - 2, top + 15);
    ctx.fill();
    ctx.fillStyle = LINEN;
    ctx.fillRect(x - 2, top + 5, raised ? 22 : 7, 2);
    super.render(ctx, p, x, y);
  }
}

/** В Хисор передают показание, не «всё в порядке» по одному звону. */
export class ReturnWindow extends Entity {
  constructor(tx: number, ty: number, private readonly hisor = false) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
  }

  private near(p: Play): boolean {
    return Math.abs(p.player.cx - this.cx) < 28 && Math.abs(p.player.cy - this.cy) < 27;
  }

  override update(p: Play): void {
    const f = p.save.flags;
    if (this.hisor || f[R.sent] || p.modal || !this.near(p) || !p.input.pressed('up')) return;
    p.input.consume();
    if (!f[R.raised]) {
      p.toastMsg('Полотна не видно. Потяни красное кольцо нитью света.', LINEN);
      return;
    }
    p.modal = new DialogModal([
      { who: 'alpinist', text: 'Хисор видит полотно. В их копии уже стоит «вернулся» и время: три удара назад. Моя отметка дошла туда раньше человека.' },
      { who: 'hero', text: 'Не стирай старое время. Пусть рядом будет видно, сколько он ждал.' },
      { who: 'alpinist', text: 'Пишу: «В Укрытии. Жив. Извлечён после закрытия смены». И своё имя. Пусть копия уйдёт такой.' },
      { who: 'hero', text: 'Если у ворот спросят, кто видел, пусть спрашивают меня. Я был там.' },
    ], () => {
      f[R.sent] = 1;
      p.autosave();
      sound.sfx('gate');
      p.toastMsg('Хисор принял исправление. Иди влево через станцию и укрытие. Подъём к Пику открыт.', GREEN);
    });
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const f = p.save.flags;
    if (this.hisor && !f[R.sent]) return;
    ctx.fillStyle = '#453a44';
    ctx.fillRect(x - 14, y - 25, 43, 39);
    ctx.fillStyle = this.hisor ? '#856244' : '#7597ad';
    ctx.fillRect(x - 10, y - 21, 35, 25);
    ctx.fillStyle = f[R.sent] ? GREEN : LINEN;
    ctx.fillRect(x - 5, y - 2, 25, 3);
    if (this.hisor) {
      drawText(ctx, 'ПАМИР: ПРИНЯТО', x + 8, y - 38, { align: 'center', color: GREEN });
    } else if (!f[R.sent] && this.near(p)) {
      prompt(p, x + 8, y - 36, 'Посмотреть в оконце');
    }
  }
}
