import { drawStoryProp } from '../../gfx/story-props';
import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { drawText, textWidth } from '../../gfx/font';
import { DialogModal } from '../../ui/dialog';
import { AFTERWATCH as A, afterwatchCopy, afterwatchView, canSeeAfterwatch } from '../afterwatch';
import { Entity } from '../entity';
import type { Play } from '../play';
import { isPriceEnding } from '../price-ending';
import { prompt } from './items';

const PALE = '#f0d39f';
/** A playable coda with no new ending, reward, or unlock. */
export class HisorAfterwatch extends Entity {
  constructor(tx: number, ty: number, private readonly frame: boolean) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
  }

  private near(p: Play): boolean {
    return Math.abs(this.cx - p.player.cx) < 24 && Math.abs(this.cy - p.player.cy) < 24;
  }

  override update(p: Play): void {
    const end = p.save.ending;
    if (!isPriceEnding(end) || !canSeeAfterwatch(p.save) || p.modal || !this.near(p) || !p.input.pressed('up')) return;
    const f = p.save.flags;
    const lang = p.game.settings.lang;
    const view = afterwatchView(end, lang);
    const copy = (key: Parameters<typeof afterwatchCopy>[0]) => afterwatchCopy(key, lang);
    p.input.consume();
    if (!this.frame) {
      if (f[A.cloth] || f[A.done]) {
        p.toastMsg(copy(f[A.done] ? 'empty' : 'ascent'), PALE);
        return;
      }
      p.modal = new DialogModal([
        { who: 'guard', speakerName: copy('guard'), text: view.request },
        { who: 'hero', speakerName: copy('hero'), text: copy('ask') },
      ], current => {
        if (!canSeeAfterwatch(current.save) || current.save.ending !== end ||
          current.save.flags[A.cloth] || current.save.flags[A.done]) return;
        current.save.flags[A.cloth] = 1;
        current.autosave();
        current.toastMsg(copy('granted'), PALE);
      });
      return;
    }
    if (!f[A.cloth] && !f[A.done]) {
      p.toastMsg(copy('missing'), PALE);
      return;
    }
    if (!f[A.done]) {
      f[A.done] = 1;
      p.autosave();
      sound.sfx('lever');
    }
    p.modal = new DialogModal([{ who: 'hero', speakerName: copy('hero'), text: view.reply }]);
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const end = p.save.ending;
    if (!isPriceEnding(end) || !canSeeAfterwatch(p.save)) return;
    const f = p.save.flags;
    const lang = p.game.settings.lang;
    const v = afterwatchView(end, lang);
    if (!this.frame) {
      drawStoryProp(ctx, 'clothBench', x + 8, y + 16, +!!(f[A.cloth] || f[A.done]));
    } else {
      const state = !f[A.done] ? 0 : end === 'duty' ? 1 : end === 'defer' ? 2 : 3;
      drawStoryProp(ctx, 'afterWindow', x + 8, y + 16, state);
      if (f[A.done]) {
        if (v.lit && Math.sin(p.roomTime / 9) > 0.3) {
          ctx.fillStyle = '#fff0bc';
          for (let i = 0; i < v.lit; i++) ctx.fillRect(x + 9 + i * 6, y - 5, 1, 1);
        }
        drawText(ctx, v.mark, x + 7, y - 36, { align: 'center', color: v.color, scale: Math.min(1, 148 / Math.max(1, textWidth(v.mark))) });
      }
    }
    if (this.near(p) && !p.modal)
      prompt(p, x + 8, y - (this.frame ? 49 : 26),
        this.frame ? f[A.done] ? afterwatchCopy('seeTrail', lang) : f[A.cloth] ? v.action : afterwatchCopy('seeFrame', lang)
          : afterwatchCopy(f[A.cloth] || f[A.done] ? 'seeTable' : 'askSign', lang));
  }

  override lights(p: Play): void {
    const end = p.save.ending;
    if (!this.frame || !p.save.flags[A.done] || !isPriceEnding(end) || !canSeeAfterwatch(p.save)) return;
    const v = afterwatchView(end, p.game.settings.lang);
    if (v.lit) p.lightLayer.add(this.x + 11, this.y - 11, v.lit === 1 ? 46 : 77, v.color, 0.5);
  }
}
