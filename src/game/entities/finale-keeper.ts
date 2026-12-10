import { TILE } from '../../config';
import { drawText } from '../../gfx/font';
import { FinaleChoice } from '../../ui/finale-choice';
import { Entity } from '../entity';
import type { Play } from '../play';
import { isPriceEnding, priceEndingPending, PRICE_FINALE } from '../price-ending';
import { prompt } from './items';

/** После боя Сафар и Хуршед остаются у обода; сохранённый исход меняет эту сцену. */
export class FinaleKeeper extends Entity {
  constructor(tx: number, ty: number) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
  }

  private near(p: Play): boolean {
    return Math.hypot(p.player.cx - this.cx, p.player.cy - this.cy) < 40;
  }

  override update(p: Play): void {
    if (p.rush || p.modal || p.endingT || !this.near(p) || !p.input.pressed('up')) return;
    p.input.consume();
    if (priceEndingPending(p.save)) p.modal = new FinaleChoice();
    else if (isPriceEnding(p.save.ending)) p.replayPriceEnding();
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const end = p.save.ending;
    const bright = end === 'dawn';
    const closed = end === 'defer';
    const accent = bright ? '#f9d698' : closed ? '#977783' : '#c9ac83';
    ctx.fillStyle = '#302638';
    ctx.fillRect(x - 21, y - 68, 58, 83);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(x + 8, y - 40, 19, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1;
    if (closed) {
      ctx.fillStyle = '#4f4059';
      ctx.fillRect(x - 8, y - 55, 32, 31);
    } else {
      ctx.fillStyle = accent;
      const flames = bright ? 4 : 1;
      for (let i = 0; i < flames; i++) {
        const dx = bright ? [-15, -5, 6, 16][i]! : 0;
        ctx.fillRect(x + 6 + dx, y - 42 - Math.round(Math.sin(p.roomTime * 0.12 + i) * 3), 4, 9);
      }
    }
    for (const [dx, color, height] of [
      [end === 'duty' ? 18 : -48, '#4b7250', 23],
      [bright ? 59 : 45, '#765870', closed || bright ? 19 : 25],
    ] as const) {
      ctx.fillStyle = color;
      ctx.fillRect(x + dx, y + 16 - height, 12, height);
      ctx.fillStyle = '#e5c49f';
      ctx.fillRect(x + dx + 2, y + 9 - height, 8, 8);
    }
    if (isPriceEnding(end)) drawText(ctx, PRICE_FINALE[end].name, x + 8, y - 85, { align: 'center', color: accent, shadow: null });
    if (!p.endingT && !p.modal && this.near(p)) prompt(p, x + 8, y - 103, isPriceEnding(end) ? 'Повторить эпилог' : 'Подойти к Сафару');
  }

  override lights(p: Play): void {
    const end = p.save.ending;
    if (end !== 'defer') p.lightLayer.add(this.cx, this.y - 40, end === 'dawn' ? 116 : 55, '#efbb7c', end === 'dawn' ? 0.66 : 0.32);
  }
}
