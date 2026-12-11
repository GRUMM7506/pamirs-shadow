import { drawStoryProp } from '../../gfx/story-props';
import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { drawText } from '../../gfx/font';
import { OBSERVATORY as O } from '../../world/observatory';
import { Entity } from '../entity';
import type { Play } from '../play';
import { windGust } from '../player';
import { prompt } from './items';

export type ObservatoryPart = 'shutter' | 'beacon' | 'marker';
const WARM = '#ffd695';
const CLEAR = '#9eddda';
const CALM = 0.63;
const CHARGE = 30;

export class Observatory extends Entity {
  private warm = 0;

  constructor(tx: number, ty: number, readonly part: ObservatoryPart) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
  }

  private near(p: Play): boolean {
    return Math.abs(this.cx - p.player.cx) < 29 && Math.abs(this.cy - p.player.cy) < 23;
  }

  private set(p: Play, flag: string, line: string): void {
    p.save.flags[flag] = 1;
    p.autosave();
    sound.sfx('lever');
    p.toastMsg(line, CLEAR);
  }

  override update(p: Play): void {
    const f = p.save.flags;
    if (this.part === 'marker' || f[O[this.part]]) return;
    const near = this.near(p);
    if (this.part === 'shutter') {
      if (!near || !p.input.pressed('up')) return;
      p.input.consume();
      if (!f[O.quest] || !p.has('hook')) {
        p.toastMsg('Спроси Фархода у телескопа, прежде чем трогать ставню.', WARM);
      } else if (windGust(p.time) > CALM) {
        p.toastMsg('Ветер держит створку. Подожди, пока бирюзовый сектор совпадёт со стрелкой.', WARM);
      } else {
        this.set(p, O.shutter, 'Ставня закреплена. Проход к сигнальной лампе открыт.');
      }
      return;
    }

    // Уйти с площадки или отпустить чароғ — сбросить только незавершённый нагрев.
    this.warm = f[O.shutter] && near && p.player.onGround && p.lighting ? this.warm + 1 : 0;
    if (this.warm >= CHARGE) this.set(p, O.beacon, 'За перевалом появился тёплый огонь. Внизу ответили двумя вспышками.');
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const f = p.save.flags;
    const cx = x + 8;
    if (this.part === 'shutter') {
      const gust = windGust(p.time);
      const fixed = !!f[O.shutter];
      drawStoryProp(ctx, 'winch', cx, y + 16, +fixed);
      // The wind scale is an enamel dial in a brass housing; only its needle moves.
      const needle = cx - 8 + Math.round(Math.max(0, Math.min(1, (gust - 0.5) * 2)) * 16);
      ctx.fillStyle = '#352e36';
      ctx.fillRect(needle, y - 10, 1, 8);
      ctx.fillStyle = WARM;
      ctx.fillRect(needle, y - 10, 1, 2);
      if (!fixed && this.near(p)) prompt(p, cx, y - 26, gust <= CALM ? 'Зафиксировать ставню' : 'Подождать затишья');
      return;
    }
    const lit = !!f[O.beacon];
    const tall = this.part === 'beacon';
    drawStoryProp(ctx, 'lantern', cx, y + 16, +lit + (tall ? 0 : 2));
    if (tall) {
      if (!lit && this.warm > 0) {
        ctx.fillStyle = '#574a43';
        ctx.fillRect(cx - 7, y + 5, 14, 3);
        ctx.fillStyle = WARM;
        ctx.fillRect(cx - 6, y + 6, Math.floor(12 * this.warm / CHARGE), 1);
      }
      if (this.near(p)) drawText(ctx, lit ? 'ДВА ОТВЕТНЫХ ОГНЯ' : 'ДЕРЖИ ЧАРОҒ', cx, y - 44, { align: 'center', color: WARM });
    }
  }

  override lights(p: Play): void {
    if (this.part !== 'shutter' && p.save.flags[O.beacon])
      p.lightLayer.add(this.cx, this.cy - 22, this.part === 'beacon' ? 114 : 68, WARM, 0.72);
  }
}
