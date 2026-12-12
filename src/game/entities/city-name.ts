import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { drawText } from '../../gfx/font';
import { CITY_NAME } from '../../world/city-name';
import { Entity } from '../entity';
import type { Play } from '../play';
import { prompt } from './items';

type Part = 'square' | 'press' | 'wall';
const brass = '#d9ac75';
const ink = '#282439';
const paper = '#f2d6a2';

// Enamel frame, screwed corners and rollers from the original destination board.
function enamel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.fillStyle = '#262234';
  ctx.fillRect(x + 2, y + 3, w - 4, h);
  ctx.fillRect(x, y + 1, w, h);
  ctx.fillStyle = '#76515a';
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  ctx.fillStyle = '#ae7a6b';
  ctx.fillRect(x + 4, y, w - 8, 2);
  ctx.fillStyle = ink;
  ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
  ctx.fillStyle = brass;
  for (const a of [2, w - 3]) for (const b of [3, h - 4]) ctx.fillRect(x + a, y + b, 1, 1);
  if (w > 60) {
    for (const dir of [-1, 1]) {
      const cx = x + (dir < 0 ? 8 : w - 9);
      const cy = y + (h >> 1);
      for (let i = -3; i <= 3; i++)
        ctx.fillRect(cx - (3 - Math.abs(i)), cy + i, 7 - 2 * Math.abs(i), 1);
      ctx.fillStyle = '#ceb0a0';
      ctx.fillRect(cx, cy, 1, 1);
      ctx.fillStyle = brass;
    }
    ctx.fillStyle = '#9a6762';
    ctx.fillRect(x + 5, y + h - 3, w - 10, 1);
  }
}

export class CityName extends Entity {
  constructor(tx: number, ty: number, readonly part: Part) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
  }

  private won(p: Play): boolean {
    return !!p.save.flags['boss:serpent'] || p.save.bosses.includes('serpent');
  }

  private reachable(p: Play): boolean {
    return p.player.onGround && Math.abs(p.player.bottom - (this.y + TILE)) < 1
      && Math.abs(p.player.cx - this.cx) < 23;
  }

  override update(p: Play): void {
    if (this.part !== 'press' || !this.won(p) || p.save.flags[CITY_NAME]
      || p.modal || !this.reachable(p) || !p.input.pressed('up')) return;
    p.input.consume();
    p.save.flags[CITY_NAME] = 1;
    p.autosave();
    sound.sfx('lever');
    p.toastMsg('Оттиск на ленте. Бумага пошла к табло у выхода.', paper);
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const won = this.won(p);
    const printed = !!p.save.flags[CITY_NAME];
    if (this.part === 'press') {
      // A footed iron frame, two rollers and a proper crank, rather than a button on a wall.
      ctx.fillStyle = '#443644';
      ctx.fillRect(x - 9, y + 10, 4, 6);
      ctx.fillRect(x + 19, y + 10, 5, 6);
      enamel(ctx, x - 13, y - 9, 42, 24);
      ctx.fillStyle = '#a87964';
      ctx.fillRect(x - 8, y + 7, 32, 2);
      ctx.fillRect(x - 8, y + 11, 32, 2);
      ctx.fillStyle = won ? paper : '#685363';
      ctx.fillRect(x - 3, y + (printed ? 4 : 8), 23, printed ? 11 : 3);
      if (printed) {
        ctx.fillStyle = '#83635b';
        for (let i = 0; i < 4; i++) ctx.fillRect(x + i * 4, y + 7, 2, 3);
      }
      ctx.fillStyle = '#b58b73';
      ctx.fillRect(x + 20, y + 2, 9, 3);
      const knobY = y + (printed ? 10 : -3);
      ctx.fillRect(x + 27, Math.min(y + 2, knobY), 2, Math.abs(knobY - y - 2) + 1);
      ctx.fillStyle = '#d4a278';
      ctx.fillRect(x + 26, knobY - 1, 5, 3);
      ctx.fillStyle = '#573f47';
      ctx.fillRect(x - 9, y - 3, 8, 5);
      ctx.fillStyle = '#e19e68';
      ctx.fillRect(x - 7, y - 1, 4, 1);
      if (won && !printed && this.reachable(p)) prompt(p, x + 8, y - 21, 'Снять оттиск');
      return;
    }

    const square = this.part === 'square';
    const w = square ? 69 : 91;
    const h = square ? 26 : 31;
    const bx = Math.round(x + 8 - w / 2);
    const by = y - (square ? 42 : 27);
    const revealed = square ? won : printed;
    // The two hanging brackets share the board's outline; the lettering itself is the light source.
    ctx.fillStyle = '#634c59';
    ctx.fillRect(bx + 9, by - 7, 2, 8);
    ctx.fillRect(bx + w - 11, by - 7, 2, 8);
    enamel(ctx, bx, by, w, h);
    drawText(ctx, square ? (won ? 'МАНИЖА' : 'РЕКЛАМА') : (printed ? 'МАНИЖА' : 'ТАБЛО'), x + 8, by + 7,
      { align: 'center', color: revealed ? paper : '#b28583', shadow: null });
    drawText(ctx, square ? (won ? '•  •  •' : 'ДУШАНБЕ') : (printed ? 'ПЕРВЫЙ РЕЙС' : 'НЕТ ЛЕНТЫ'), x + 8, by + 16,
      { align: 'center', color: revealed ? brass : '#b28583', shadow: null });
  }
}
