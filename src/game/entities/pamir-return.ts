import { drawStoryProp } from '../../gfx/story-props';
import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { drawText } from '../../gfx/font';
import { DialogModal } from '../../ui/dialog';
import { PAMIR_RETURN as R } from '../../world/pamir-return';
import { Entity } from '../entity';
import type { Play } from '../play';
import { Anchor, prompt } from './items';
import { pamirCable, pamirPulley } from '../../gfx/pamir-architecture';

const LINEN = '#ffe2aa';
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
    drawStoryProp(ctx, 'mast', x + 1, y + 13);
    const raised = !!p.save.flags[R.raised];
    const top = y - (raised ? 58 : 19);
    const width = raised ? 32 : 10;
    const sent = !!p.save.flags[R.sent];
    pamirCable(ctx, x - 5, y - 68, x + 5, y + 4, raised ? 0 : 12, raised);
    pamirCable(ctx, x - 5, y - 68, x - 5, top + 12, 0, raised);
    pamirPulley(ctx, x - 5, y - 68, raised ? 2 : 0);
    ctx.fillStyle = raised ? '#a7bdac' : '#a87760';
    ctx.fillRect(x + 10, y - 4, 3, raised ? 11 : 4);
    // Woven cloth bends in narrow strips; the hem and pale stitched stripe follow the wind.
    for (let i = 0; i < width; i++) {
      const bend = raised ? Math.round(Math.sin(p.time / 9 - i * 0.15) * i / 14) : Math.floor(i / 4);
      const fold = i % 11;
      ctx.fillStyle = sent ? fold < 3 ? '#4e776f' : '#85a798' : fold < 3 ? '#7c443d' : '#b86d53';
      ctx.fillRect(x - 2 + i, top + bend, 1, 14);
      ctx.fillStyle = sent ? '#a7c5ac' : '#dda979';
      ctx.fillRect(x - 2 + i, top + bend, 1, 1);
      ctx.fillStyle = '#dfc99b';
      ctx.fillRect(x - 2 + i, top + bend + 5, 1, 2);
      if (i % 3 === 0) {
        ctx.fillStyle = '#816455';
        ctx.fillRect(x - 2 + i, top + bend + 13, 1, 1);
      }
    }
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
    drawStoryProp(ctx, 'window', x + 8, y + 16, +!!f[R.sent] + (this.hisor ? 2 : 0));
    if (!this.hisor) {
      const raised = !!f[R.raised];
      const sent = !!f[R.sent];
      // A response in the slit, then the corrected sheet on the sill. No premature text.
      ctx.fillStyle = sent ? '#b7cbb3' : raised && p.time % 80 < 12 ? '#dcc08a' : '#52677a';
      ctx.fillRect(x + 12, y - 7, 3, 4);
      ctx.fillStyle = '#c2ad89';
      ctx.fillRect(x + 24, y + (sent ? 9 : 13), sent ? 10 : 5, sent ? 7 : 3);
      if (sent) {
        ctx.fillStyle = '#756956';
        ctx.fillRect(x + 26, y + 11, 5, 1);
        ctx.fillRect(x + 26, y + 13, 4, 1);
        ctx.fillStyle = '#8b6957';
        ctx.fillRect(x + 32, y + 13, 2, 2);
      }
    }
    if (this.hisor) {
      drawText(ctx, 'ПАМИР: ПРИНЯТО', x + 8, y - 38, { align: 'center', color: GREEN });
    } else if (!f[R.sent] && this.near(p)) {
      prompt(p, x + 8, y - 36, 'Посмотреть в оконце');
    }
  }

  override lights(p: Play): void {
    if (!this.hisor && p.save.flags[R.raised])
      p.lightLayer.add(this.cx + 5, this.y - 5, 35, p.save.flags[R.sent] ? GREEN : LINEN, 0.3);
  }
}
