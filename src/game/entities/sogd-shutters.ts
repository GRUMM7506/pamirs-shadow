import { drawStoryProp } from '../../gfx/story-props';
import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { Entity } from '../entity';
import type { Play } from '../play';
import { prompt } from './items';
import { RAIL_STEPS, SOGD_RAIL, SOGD_SHUTTERS } from '../../world/sogd-shutters';
import { atlas, expedition } from '../../world/expedition-mode';
import { expeditionRailWords } from '../../story/expedition-rail';
import { templeLampSolved } from '../../story/expedition-temple';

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
    const authored = expedition && !atlas && p.def.id === SOGD_RAIL;
    const onRail = !authored || (pl.onGround && Math.abs(pl.bottom - (this.y + TILE)) <= 3 &&
      !p.map.solidRect(pl.cx, this.cy, 1, 1));
    const atStart = Math.abs(offset) < 19 && Math.abs(this.cy - pl.cy) < 14;
    const overRail = offset >= -22 && offset <= RAIL_STEPS * TILE + 18 && Math.abs(this.cy - pl.cy) < 21;
    const lighting = p.lighting && (!authored || (templeLampSolved(p.save) && p.has('light') && p.input.down('light')));
    if (!lighting || !onRail || (this.live && !overRail)) {
      if (this.live) p.toastMsg(authored ? expeditionRailWords.faded() : 'Жилка погасла. Вернись к правой чаше.', '#dcad82');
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
        p.toastMsg(authored ? expeditionRailWords.warmed() : 'Теперь иди влево по жилке, не отпуская {light}.', PALE);
      }
      return;
    }
    this.reached = Math.max(this.reached, Math.floor((offset + 4) / TILE));
    if (this.reached >= RAIL_STEPS)
      latch(p, SOGD_RAIL, authored ? expeditionRailWords.walked() : 'Свет дошёл до конца. Открылась шахта дневного окна.');
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const done = !!p.save.flags[SOGD_RAIL];
    const reached = done ? RAIL_STEPS : this.reached;
    const lit = this.live || done;
    const railY = y + 13, root = x + 8, end = root - RAIL_STEPS * TILE;
    const px = (color: string, x: number, y: number, w: number, h: number) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    };
    // Канавка утоплена в полу; поперечные скобы отмечают пройденный светом участок.
    px('#3c2930', end - 9, railY - 2, root - end + 13, 5);
    px('#ad8061', end - 5, railY + 2, root - end + 10, 1);
    px('#744a3d', end, railY, root - end, 2);
    for (let i = 1; i <= RAIL_STEPS; i++) {
      const sx = root - i * TILE;
      px('#815749', sx - 2, railY - 2, 4, 4);
      px('#c48b60', sx - 1, railY - 1, 2, 1);
      if (lit && i <= reached) px(GOLD, sx, railY, TILE + 1, 1);
    }
    px(done ? GOLD : '#725046', end - 56, railY, 56, 1);
    px(done ? GOLD : '#926344', end - 8, railY - 3, 8, 4);
    px('#49313a', root - 6, y + 7, 12, 6);
    px('#765445', root - 8, y + 11, 16, 3);
    px('#875746', root - 3, y + 1, 6, 10);
    px('#9c6448', root - 8, y - 4, 16, 4);
    px('#bb8c60', root - 11, y - 7, 22, 3);
    px('#54313a', root - 8, y - 7, 16, 1);
    if (this.warm > 0 || lit) {
      const rise = lit ? 8 : Math.ceil(6 * this.warm / IGNITE_FRAMES);
      const flicker = (Math.floor(p.time / 4) % 3) - 1;
      px('#e67743', root - 4, y - 7 - Math.max(2, rise - 2), 8, Math.max(2, rise - 2));
      px(PALE, root - 2 + flicker, y - 7 - rise, 3, rise);
      px(GOLD, root - 6, y - 7, 12, 1);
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
      p.toastMsg('Противовес не поднят. Зажги медную жилку у Храма огня.', '#dcad82');
      return;
    }
    latch(p, SOGD_SHUTTERS, 'Дневная щель открыта. У Стража теперь светятся оба прохода.');
    p.ring(this.cx, this.cy - 18, 68, PALE, 30);
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const done = !!p.save.flags[SOGD_SHUTTERS];
    if (done) {
      const beam = ctx.createLinearGradient(x + 8, y - 60, x + 36, y + 13);
      beam.addColorStop(0, 'rgba(247,188,105,0.39)');
      beam.addColorStop(1, 'rgba(247,188,105,0.02)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(x - 13, y - 49);
      ctx.lineTo(x + 20, y - 49);
      ctx.lineTo(x + 75, y + 16);
      ctx.lineTo(x + 6, y + 16);
      ctx.fill();
    }
    drawStoryProp(ctx, 'daylightFrame', x + 8, y + 16, +done);
    if (!done && this.near(p)) prompt(p, x + 8, y - 32, 'Закрепить противовес');
  }

  override lights(p: Play): void {
    const done = !!p.save.flags[SOGD_SHUTTERS];
    p.lightLayer.add(this.cx, this.cy - 62, done ? 118 : 28, done ? PALE : BRASS, done ? 0.82 : 0.33);
    if (done) p.lightLayer.add(this.cx + 14, this.cy - 4, 72, GOLD, 0.66);
  }
}
