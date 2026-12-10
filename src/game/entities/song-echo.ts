import { TILE } from '../../config';
import { drawText } from '../../gfx/font';
import { SONG } from '../lore';
import { Entity } from '../entity';
import type { Play } from '../play';

/** Третий предвестник на пути из Сердца тьмы: песня указывает огню адресата. */
export class SongEcho extends Entity {
  phase = 0;

  constructor(tx: number, ty: number) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
    this.w = 128;
    this.h = 32;
  }

  visible(p: Play): boolean {
    return !p.rush && (!!p.save.flags['boss:dark'] || p.save.bosses.includes('dark'));
  }

  override update(p: Play): void {
    if (!this.visible(p) || p.modal || Math.abs(p.player.cy - this.y) > 75) return;
    const dx = p.player.cx - this.x;
    if (this.phase === 0 && dx > -55 && dx < 170) this.phase = 1;
    if (this.phase !== 1 || dx < -55 || dx > 70) return;
    this.phase = 2;
    const line = SONG.find((s) => s.id === 'dark')!.line;
    p.toastMsg(`Капель допевает: «${line}» Свет переходит от имени Вахшувара к слову «Сын».`, '#edc98c');
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const active = this.visible(p) && this.phase > 0;
    for (const [dx, name, lit] of [[0, 'СЫН', this.phase === 2], [78, 'ВАХШУВАР', this.phase === 1]] as const) {
      ctx.fillStyle = '#343044';
      ctx.fillRect(x + dx - 8, y - 34, 70, 29);
      ctx.fillStyle = active && lit ? '#e6c28d' : '#807080';
      drawText(ctx, name, x + dx + 27, y - 27, { align: 'center', color: ctx.fillStyle, shadow: null });
      ctx.fillStyle = '#716075';
      ctx.fillRect(x + dx + 7, y - 12, 36, 1);
    }
    const flameX = x + (this.phase === 2 ? 25 : 103);
    if (active) {
      ctx.fillStyle = '#ce8f5b';
      ctx.fillRect(flameX - 5, y - 3, 11, 3);
      ctx.fillStyle = '#ffe7b0';
      ctx.fillRect(flameX - 1, y - 10 + Math.round(Math.sin(p.roomTime * 0.14)), 3, 7);
      ctx.fillStyle = '#fff7d8';
      ctx.fillRect(flameX, y - 7, 1, 4);
    }
  }

  override lights(p: Play): void {
    if (this.visible(p) && this.phase > 0) p.lightLayer.add(this.x + (this.phase === 2 ? 25 : 103), this.y - 6, 40, '#ffda9b', 0.45, 0.08);
  }
}
