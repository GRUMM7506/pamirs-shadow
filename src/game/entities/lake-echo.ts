import { TILE } from '../../config';
import { Entity } from '../entity';
import type { Play } from '../play';

/** После победы в воде проступает целое окно, у которого здешние давно не ждут. */
export class LakeEcho extends Entity {
  turned = false;

  constructor(tx: number, ty: number) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
  }

  visible(p: Play): boolean {
    return !p.rush && (!!p.save.flags['boss:nahang'] || p.save.bosses.includes('nahang'));
  }

  override update(p: Play): void {
    if (this.turned || !this.visible(p)) return;
    const { cx, cy } = p.player;
    if (cx < this.x - 80 || cx > this.x + 45 || cy > this.y + 12) return;
    this.turned = true;
    p.toastMsg(
      p.save.flags.lake_names_restored
        ? 'Смотрительница смотрит на воду. «Меҳринисо. Теперь могу произнести. Спасибо за журнал».'
        : 'Смотрительница отворачивается. «Наше окно. Я ведь сама просила его заколотить».',
      '#b4dded',
    );
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    // Смотрительница у каменной кромки, выше отражения.
    const sx = x - 63;
    const sy = y - 36;
    ctx.fillStyle = '#683e59';
    ctx.fillRect(sx + 1, sy + 7, 8, 12);
    ctx.fillRect(sx, sy + 13, 10, 7);
    ctx.fillStyle = '#b76e78';
    ctx.fillRect(sx + 1, sy + 1, 8, 7);
    ctx.fillRect(sx + (this.turned ? 8 : 0), sy + 7, 2, 6);
    ctx.fillStyle = '#eac4a5';
    ctx.fillRect(sx + (this.turned ? 1 : 6), sy + 3, 3, 4);
    ctx.fillStyle = '#302337';
    ctx.fillRect(sx + 1, sy + 19, 3, 2);
    ctx.fillRect(sx + 6, sy + 19, 3, 2);

    if (!this.visible(p)) return;
    // По строкам, как отражение в воде: рама цела, от движения воды её края дрожат.
    for (let row = 0; row < 24; row++) {
      const rx = x + Math.round(Math.sin(p.roomTime * 0.065 + row * 0.34) * (1 + row / 12));
      const ry = y + 7 + row;
      ctx.fillStyle = row < 2 || row > 21 || row === 10 || row === 11 ? '#8eccdc' : '#294e6f';
      ctx.fillRect(rx, ry, 24, 1);
      if (row < 2 || row > 21 || row === 10 || row === 11) continue;
      ctx.fillStyle = '#f8be79';
      ctx.fillRect(rx + 3, ry, 8, 1);
      ctx.fillRect(rx + 13, ry, 8, 1);
      ctx.fillStyle = '#8eccdc';
      ctx.fillRect(rx + 11, ry, 2, 1);
    }
  }

  override lights(p: Play): void {
    if (this.visible(p)) p.lightLayer.add(this.x + 12, this.y + 19, 25, '#99daeb', 0.33, 0.15);
  }
}
