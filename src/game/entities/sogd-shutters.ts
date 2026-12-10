import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { Entity } from '../entity';
import type { Play } from '../play';
import { prompt } from './items';
import { RAIL_STEPS, SOGD_RAIL, SOGD_SHUTTERS } from '../../world/sogd-shutters';

const IGNITE_FRAMES = 24;
const GOLD = '#ffc66d';
const BRASS = '#956c43';
const PALE = '#ffe8a7';

function latch(p: Play, flag: string, text: string): void {
  p.save.flags[flag] = 1;
  p.autosave();
  sound.sfx('lever');
  p.toastMsg(text, PALE);
}

/** Пусковая чаша и секции одной дорожки: пламя нельзя подхватить посередине. */
export class SogdRail extends Entity {
  private warm = 0;
  private live = false;
  private reached = 0;

  constructor(tx: number, ty: number) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
  }

  override update(p: Play): void {
    if (p.save.flags[SOGD_RAIL]) return;
    const pl = p.player;
    const offset = this.cx - pl.cx;
    const atStart = Math.abs(offset) < 19 && Math.abs(this.cy - pl.cy) < 14;
    const overRail = offset >= -22 && offset <= RAIL_STEPS * TILE + 18 && Math.abs(this.cy - pl.cy) < 21;
    if (!p.lighting || (this.live && !overRail)) {
      if (this.live) p.toastMsg('Жилка погасла. Вернись к правой чаше.', '#dcad82');
      this.live = false;
      this.warm = 0;
      this.reached = 0;
      return;
    }
    if (!this.live) {
      this.warm = atStart ? this.warm + 1 : 0;
      if (this.warm === IGNITE_FRAMES) {
        this.live = true;
        sound.sfx('lamp');
        p.toastMsg('Теперь иди влево по жилке, не отпуская {light}.', PALE);
      }
      return;
    }
    this.reached = Math.max(this.reached, Math.floor((offset + 4) / TILE));
    if (this.reached >= RAIL_STEPS) latch(p, SOGD_RAIL, 'Свет дошёл до конца. Открылась шахта противовесов.');
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const done = !!p.save.flags[SOGD_RAIL];
    const reached = done ? RAIL_STEPS : this.reached;
    const railY = y + 13;
    ctx.fillStyle = '#47303a';
    ctx.fillRect(x + 8 - RAIL_STEPS * TILE, railY - 2, RAIL_STEPS * TILE, 5);
    for (let i = 0; i <= RAIL_STEPS; i++) {
      const sx = x + 8 - i * TILE;
      ctx.fillStyle = done || (this.live && i <= reached) ? GOLD : BRASS;
      ctx.fillRect(sx - 3, railY - 2, 6, 4);
      ctx.fillRect(sx, railY, 14, 1);
    }
    ctx.fillStyle = '#493044';
    ctx.fillRect(x + 2, y - 6, 12, 15);
    ctx.fillStyle = done || this.live ? GOLD : BRASS;
    ctx.fillRect(x - 1, y - 9, 18, 4);
    ctx.fillRect(x + 2, y - 5, 12, 2);
    if (this.warm > 0 && !this.live && !done) {
      ctx.fillStyle = PALE;
      ctx.fillRect(x + 1, y - 14, Math.ceil(14 * this.warm / IGNITE_FRAMES), 2);
    }
  }

  override lights(p: Play): void {
    if (this.live || p.save.flags[SOGD_RAIL]) {
      const step = p.save.flags[SOGD_RAIL] ? RAIL_STEPS : this.reached;
      p.lightLayer.add(this.cx - step * TILE, this.cy, 62, GOLD, 0.61, 0.08);
    } else p.lightLayer.add(this.cx, this.cy - 9, 28, BRASS, 0.45);
  }
}

/** Дневное окно можно оставить открытым: противовес не питается из запаса героя. */
export class SogdDaylight extends Entity {
  constructor(tx: number, ty: number) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
  }

  private near(p: Play): boolean {
    return Math.hypot(p.player.cx - this.cx, p.player.cy - this.cy) < 29;
  }

  override update(p: Play): void {
    if (p.modal || !this.near(p) || !p.input.pressed('up') || p.save.flags[SOGD_SHUTTERS]) return;
    p.input.consume();
    if (!p.save.flags[SOGD_RAIL]) {
      p.toastMsg('Противовес не поднят. Желоб начинается у Храма огня.', '#dcad82');
      return;
    }
    latch(p, SOGD_SHUTTERS, 'Дневная щель открыта. У Стража теперь светятся оба прохода.');
    p.ring(this.cx, this.cy - 18, 68, PALE, 30);
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const done = !!p.save.flags[SOGD_SHUTTERS];
    ctx.fillStyle = '#362c43';
    ctx.fillRect(x - 27, y - 86, 69, 86);
    ctx.fillStyle = done ? PALE : '#514052';
    ctx.fillRect(x - 18, y - 79, 51, 19);
    ctx.fillStyle = BRASS;
    for (let i = -16; i <= 32; i += 12) ctx.fillRect(x + i, y - 79, 2, 19);
    if (done) {
      ctx.fillStyle = '#ffcf6842';
      ctx.beginPath();
      ctx.moveTo(x - 18, y - 59);
      ctx.lineTo(x + 33, y - 59);
      ctx.lineTo(x + 70, y + 15);
      ctx.lineTo(x - 16, y + 15);
      ctx.fill();
    }
    ctx.fillStyle = '#392637';
    ctx.fillRect(x - 8, y - 10, 31, 26);
    ctx.strokeStyle = done ? GOLD : BRASS;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x + 8, y, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = done ? PALE : BRASS;
    ctx.fillRect(x + 6, y - 8, 4, 16);
    if (!done && this.near(p)) prompt(p, x + 8, y - 24, 'Закрепить противовес');
  }

  override lights(p: Play): void {
    const done = !!p.save.flags[SOGD_SHUTTERS];
    p.lightLayer.add(this.cx, this.cy - 62, done ? 118 : 28, done ? PALE : BRASS, done ? 0.82 : 0.33);
    if (done) p.lightLayer.add(this.cx + 14, this.cy - 4, 72, GOLD, 0.66);
  }
}
