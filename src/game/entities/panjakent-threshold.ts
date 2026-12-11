import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { drawText } from '../../gfx/font';
import { DialogModal } from '../../ui/dialog';
import { THRESHOLD as T } from '../../world/panjakent-threshold';
import { Entity } from '../entity';
import type { Play } from '../play';
import { prompt } from './items';

const BRASS = '#ffd3a0';
const OPEN = '#92d5b6';
const FRAMES = 44;

export class PanjakentThreshold extends Entity {
  private charge = 0;

  constructor(tx: number, ty: number, private readonly weight: boolean) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
  }

  override update(p: Play): void {
    const f = p.save.flags;
    if (!f['boss:nahang'] && !p.save.bosses.includes('nahang')) return;
    const pl = p.player;
    if (this.weight) {
      if (f[T.lifted]) return;
      if (!pl.onGround || Math.abs(pl.cx - this.cx) > 14 || Math.abs(pl.bottom - this.y - TILE) > 2) {
        this.charge = 0;
        return;
      }
      if (++this.charge < FRAMES) return;
      f[T.lifted] = 1;
      p.autosave();
      sound.sfx('gate');
      p.toastMsg('Противовес сел в паз. Сойди на нижний настил: смотритель ждёт у двери.', OPEN);
      return;
    }
    if (p.modal || f[T.witnessed] || Math.abs(pl.cx - this.cx) >= 28 || Math.abs(pl.cy - this.cy) >= 25 || !p.input.pressed('up')) return;
    p.input.consume();
    if (!f[T.lifted]) {
      p.toastMsg('Дверь прижала ступень. Встань на медную педаль наверху и не сходи, пока не сядет защёлка.', BRASS);
      return;
    }
    p.modal = new DialogModal([
      { who: 'Смотритель Панджакента', text: 'Мы разворачиваем дверь наружу. Раньше после подъёма ждали, пока писарь пересчитает тех, кто уже вышел. А кто оставался внутри, в это число не попадал.' },
      { who: 'hero', text: 'На Ступенях выше написано: «Покинут без потерь».' },
      { who: 'Смотритель Панджакента', text: 'Так было написано и в тот день, когда моя сестра не вышла. С этой стороны я насверлил новые гнёзда. Теперь не придётся ждать отметки, чтобы открыть изнутри.' },
      { who: 'hero', text: 'Оставь защёлку в пазу. Даже если я буду последним, дверь не закрывай.' },
    ], () => {
      f[T.witnessed] = 1;
      p.autosave();
      p.toastMsg('Дверь закреплена открытой. Возвращайся вправо на Ступени и спускайся в Колонный зал.', OPEN);
    });
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const f = p.save.flags;
    const ready = !!f[T.lifted];
    if (this.weight) {
      ctx.fillStyle = '#5e414b';
      ctx.fillRect(x - 11, y + 8, 37, 8);
      ctx.fillStyle = ready ? OPEN : BRASS;
      const fill = ready ? 1 : this.charge / FRAMES;
      ctx.fillRect(x - 10, y + 8 + Math.round(fill * 5), 34, 3);
      if (!ready && Math.abs(p.player.cx - this.cx) < 36 && Math.abs(p.player.cy - this.cy) < 37) {
        drawText(ctx, 'УДЕРЖИ ВЕСОМ', x + 8, y - 20, { align: 'center', color: BRASS });
        ctx.fillRect(x - 10, y - 8, Math.round(fill * 34), 2);
      }
      return;
    }
    ctx.fillStyle = '#3d303e';
    ctx.fillRect(x - 16, y - 43, 49, 57);
    ctx.fillStyle = '#80614c';
    ctx.fillRect(x - 13, y - 38 + (ready ? -12 : 0), 43, ready ? 23 : 48);
    ctx.fillStyle = f[T.witnessed] ? OPEN : BRASS;
    ctx.fillRect(x + 6, y - 26 + (ready ? -12 : 0), 5, 6);
    if (f[T.witnessed]) drawText(ctx, 'НЕ ЗАКРЫВАТЬ', x + 6, y - 58, { align: 'center', color: OPEN });
    else if (Math.abs(p.player.cx - this.cx) < 28 && Math.abs(p.player.cy - this.cy) < 25)
      prompt(p, x + 8, y - 57, 'Поговорить со смотрителем');
  }
}
