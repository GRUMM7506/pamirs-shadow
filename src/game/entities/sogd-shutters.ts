import { drawStoryProp } from '../../gfx/story-props';
import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { Entity } from '../entity';
import type { Play } from '../play';
import { prompt } from './items';
import { RAIL_STEPS, SOGD_DAYLIGHT, SOGD_RAIL, SOGD_SHUTTERS } from '../../world/sogd-shutters';
import { atlas, expedition } from '../../world/expedition-mode';
import { expeditionRailWords } from '../../story/expedition-rail';
import { daylightWords } from '../../story/expedition-daylight';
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
const DAYLIGHT_RELEASE = 36;

export class SogdDaylight extends Entity {
  private releaseFrames = 0;

  constructor(tx: number, ty: number) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
  }

  private authored(p: Play): boolean {
    return expedition && !atlas && p.def.id === SOGD_DAYLIGHT;
  }

  private near(p: Play): boolean {
    const pl = p.player, dx = this.cx - pl.cx, dy = this.cy - pl.cy;
    if (Math.hypot(dx, dy) >= 29) return false;
    if (!this.authored(p)) return true;
    if (!pl.onGround) return false;
    for (let t = .2; t < 1; t += .2)
      if (p.map.solidRect(pl.cx + dx * t, pl.cy + dy * t, 1, 1)) return false;
    return true;
  }

  private openness(done: boolean): number {
    if (!done) return 0;
    const progress = 1 - this.releaseFrames / DAYLIGHT_RELEASE;
    return progress * progress * (3 - 2 * progress);
  }

  override update(p: Play): void {
    if (this.releaseFrames > 0) this.releaseFrames--;
    if (p.modal || !this.near(p) || !p.input.pressed('up') || p.save.flags[SOGD_SHUTTERS]) return;
    p.input.consume();
    const authored = this.authored(p);
    if (!p.save.flags[SOGD_RAIL]) {
      p.toastMsg(authored ? daylightWords.prime() : 'Противовес не поднят. Зажги медную жилку у Храма огня.', '#dcad82');
      return;
    }
    if (authored) this.releaseFrames = DAYLIGHT_RELEASE;
    latch(p, SOGD_SHUTTERS, authored ? daylightWords.finished() : 'Дневная щель открыта. У Стража теперь светятся оба прохода.');
    p.ring(this.cx, this.cy - 18, 68, PALE, 30);
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const done = !!p.save.flags[SOGD_SHUTTERS];
    const authored = this.authored(p);
    const open = authored ? this.openness(done) : +done;
    if (open > 0) {
      const beam = ctx.createLinearGradient(x + 8, y - 60, x + 36, y + 13);
      beam.addColorStop(0, `rgba(247,188,105,${0.39 * open})`);
      beam.addColorStop(1, `rgba(247,188,105,${0.02 * open})`);
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(x - 13, y - 49);
      ctx.lineTo(x + 20, y - 49);
      ctx.lineTo(x + 75, y + 16);
      ctx.lineTo(x + 6, y + 16);
      ctx.fill();
    }
    if (authored) {
      const wx = x - 15, top = y - 45, wy = top + 6 + Math.round(open * 35);
      ctx.fillStyle = BRASS;
      ctx.fillRect(wx + 5, top, 2, wy - top);
      ctx.fillStyle = '#5e4738';
      ctx.fillRect(wx, wy, 12, 10);
      ctx.fillStyle = '#ac8869';
      ctx.fillRect(wx + 1, wy, 10, 2);
      ctx.fillStyle = '#372c29';
      ctx.fillRect(wx + 2, wy + 7, 8, 2);
    }
    drawStoryProp(ctx, 'daylightFrame', x + 8, y + 16, +(open >= .6));
    if (!done && this.near(p)) prompt(p, x + 8, y - 32, authored ? daylightWords.release() : 'Закрепить противовес');
  }

  override lights(p: Play): void {
    const done = !!p.save.flags[SOGD_SHUTTERS];
    const open = this.authored(p) ? this.openness(done) : +done;
    p.lightLayer.add(this.cx, this.cy - 62, 28 + 90 * open, open > 0 ? PALE : BRASS, .33 + .49 * open);
    if (open > 0) p.lightLayer.add(this.cx + 14, this.cy - 4, 72, GOLD, .66 * open);
  }
}
