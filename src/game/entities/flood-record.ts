import { TILE } from '../../config';
import { sound } from '../../audio/sound';
import { drawText } from '../../gfx/font';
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
      ctx.fillStyle = '#362a37';
      ctx.fillRect(x - 12, y - 17, 40, 30);
      ctx.fillStyle = restored ? '#d8c99e' : '#66576a';
      ctx.fillRect(x - 9, y - 14, 34, 24);
      drawText(ctx, restored ? '9' : '?', x + 2, y - 12, { color: '#3e3342', shadow: null });
      if (restored) {
        for (let row = 0; row < 4; row++) {
          ctx.fillStyle = '#72635b';
          ctx.fillRect(x - 5, y + row * 3, 23 - row * 2, 1);
        }
        ctx.fillStyle = '#c87171';
        ctx.fillRect(x + 23, y - 5, 2, 18);
      }
      if (restored && Math.abs(p.player.cx - this.cx) < 28) prompt(p, x + 3, y - 23, 'Прочитать имена');
      return;
    }
    ctx.fillStyle = '#473c50';
    ctx.fillRect(x - 1, y + 1, 18, 15);
    ctx.fillStyle = '#e4d2a8';
    ctx.fillRect(x + 1, y, 14, 13);
    ctx.fillStyle = '#786351';
    for (let row = 0; row < 4; row++) ctx.fillRect(x + 3, y + 2 + row * 3, 10, 1);
    ctx.fillStyle = '#be525c';
    ctx.fillRect(x + 9, y - 1, 2, 16);
  }

  override lights(p: Play): void {
    if (this.display && p.save.flags.lake_names_restored) p.lightLayer.add(this.cx, this.y, 42, '#ffd49a', 0.5);
  }
}
