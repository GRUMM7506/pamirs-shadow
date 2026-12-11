import { TILE } from '../../config';
import { sound } from '../../audio/sound';
import { drawStoryProp } from '../../gfx/story-props';
import { DialogModal } from '../../ui/dialog';
import { Entity } from '../entity';
import type { Play } from '../play';
import { prompt } from './items';

/** Журнал на аварийной полке и стенд, который меняется после его возвращения. */
export class FloodRecord extends Entity {
  constructor(tx: number, ty: number, readonly display: boolean) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
    this.w = 16;
    this.h = 16;
  }

  override onTouch(p: Play): void {
    if (this.display || p.save.flags['qi:flood_record']) return;
    p.save.flags['qi:flood_record'] = 1;
    p.questNote = { head: 'Найден журнал разлива', name: 'Девятая строка', color: '#ffd46b', t: 0 };
    p.toastMsg('Девятая строка зачёркнута. Под красной ниткой имя Ситоры. Отнеси журнал на Пирс.', '#ffd46b');
    sound.sfx('chest');
    p.autosave();
  }

  override update(p: Play): void {
    if (!this.display || !p.save.flags.lake_names_restored || p.modal) return;
    if (Math.abs(p.player.cx - this.cx) > 28 || Math.abs(p.player.cy - this.cy) > 28 || !p.input.pressed('up')) return;
    p.input.consume();
    p.modal = new DialogModal([
      { who: 'hero', text: 'Спасены девять человек. Последней вынесли Ситору, семь лет. На полях другим почерком — «Меҳринисо ждала у окна».' },
      { who: 'hero', text: 'Зачёркнутое имя вписано заново. К бумаге привязана сухая веточка тутовника.' },
    ]);
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    if (!this.display && p.save.flags['qi:flood_record']) return;
    const restored = !!p.save.flags.lake_names_restored;
    if (this.display) {
      drawStoryProp(ctx, 'floodStand', x + 8, y + 16, Number(restored));
      if (restored && Math.abs(p.player.cx - this.cx) < 28) prompt(p, x + 3, y - 23, 'Прочитать имена');
      return;
    }
    drawStoryProp(ctx, 'floodBook', x + 8, y + 16);
  }

  override lights(p: Play): void {
    if (this.display && p.save.flags.lake_names_restored) p.lightLayer.add(this.cx, this.y, 42, '#ffd49a', 0.5);
  }
}
