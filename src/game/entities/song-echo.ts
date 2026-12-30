import { TILE } from '../../config';
import { atlas, expedition } from '../../world/expedition-mode';
import { isAuthoredFannRoots } from '../../world/fann-roots';
import { rootsEcho } from '../../story/expedition-roots';
import { drawText } from '../../gfx/font';
import { SONG } from '../lore';
import { Entity } from '../entity';
import type { Play } from '../play';

/** Третий предвестник на пути из Сердца тьмы: песня указывает огню адресата. */
export class SongEcho extends Entity {
  phase = 0;
  private firstBeat = 0;

  constructor(tx: number, ty: number) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
    this.w = 128;
    this.h = 32;
  }

  visible(p: Play): boolean {
    const dark = p.save.flags['boss:dark'] ?? 0;
    return !p.rush && ((this.authored(p) ? dark > 0 : !!dark) || p.save.bosses.includes('dark'));
  }

  private authored(p: Play): boolean {
    return expedition && !atlas && isAuthoredFannRoots(p.def);
  }

  override update(p: Play): void {
    if (!this.visible(p) || p.modal || Math.abs(p.player.cy - this.y) > 75) return;
    const dx = p.player.cx - this.x;
    if (this.authored(p)) {
      if (this.phase === 0 && dx > -55 && dx < 170) {
        this.phase = 1;
        this.firstBeat = p.roomTime;
        return;
      }
      if (this.phase !== 1 || p.roomTime - this.firstBeat < 24) return;
      this.phase = 2;
      p.toastMsg(rootsEcho[p.game.settings.lang].echo, '#edc98c');
      return;
    }
    if (this.phase === 0 && dx > -55 && dx < 170) this.phase = 1;
    if (this.phase !== 1 || dx < -55 || dx > 70) return;
    this.phase = 2;
    const line = SONG.find((s) => s.id === 'dark')!.line;
    p.toastMsg(`Капель допевает: «${line}» Свет переходит от имени Вахшувара к слову «Сын».`, '#edc98c');
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const authored = this.authored(p);
    const seen = this.visible(p);
    const active = seen && this.phase > 0;
    const word = authored ? rootsEcho[p.game.settings.lang] : { son: 'СЫН', maker: 'ВАХШУВАР' };
    for (const [dx, name, lit] of [[0, word.son, this.phase === 2], [78, word.maker, this.phase === 1]] as const) {
      ctx.fillStyle = '#343044';
      if (authored) {
        ctx.fillRect(x + dx - 5, y - 34, 64, 1);
        ctx.fillRect(x + dx - 8, y - 33, 70, 25);
        ctx.fillRect(x + dx - 5, y - 8, 64, 3);
        ctx.fillStyle = '#4d4253';
        ctx.fillRect(x + dx - 5, y - 33, 64, 1);
        ctx.fillRect(x + dx - 5, y - 32, 1, 25);
      } else ctx.fillRect(x + dx - 8, y - 34, 70, 29);
      ctx.fillStyle = active && lit ? '#e6c28d' : '#807080';
      if (!authored || seen) drawText(ctx, name, x + dx + 27, y - 27, { align: 'center', color: ctx.fillStyle, shadow: null });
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
