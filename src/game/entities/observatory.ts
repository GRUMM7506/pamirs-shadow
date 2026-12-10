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
      ctx.fillStyle = '#323b4d';
      ctx.fillRect(x - 9, y - 13, 34, 29);
      ctx.fillStyle = '#758598';
      ctx.fillRect(x - 6, y - 10, 28, 2);
      ctx.fillStyle = CLEAR;
      ctx.fillRect(x - 6, y - 6, 8, 4);
      ctx.fillStyle = '#a46355';
      ctx.fillRect(x + 2, y - 6, 20, 4);
      ctx.fillStyle = WARM;
      ctx.fillRect(x - 7 + Math.round((gust - 0.5) * 52), y - 8, 2, 8);
      ctx.strokeStyle = fixed ? CLEAR : WARM;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, y + 11);
      ctx.lineTo(cx + (fixed ? 9 : -8), y + 2);
      ctx.stroke();
      if (!fixed && this.near(p)) prompt(p, cx, y - 24, gust <= CALM ? 'Зафиксировать ставню' : 'Подождать затишья');
      return;
    }

    const lit = !!f[O.beacon];
    const tall = this.part === 'beacon';
    ctx.fillStyle = '#394353';
    ctx.fillRect(cx - 2, y - 6, 4, 22);
    ctx.fillRect(cx - 10, y - 24, 20, 19);
    ctx.fillStyle = lit ? WARM : '#666f87';
    ctx.fillRect(cx - 7, y - 20, 14, 11);
    ctx.fillStyle = '#394353';
    ctx.fillRect(cx - 1, y - 22, 2, 15);
    if (tall) {
      ctx.fillStyle = '#252b3e';
      ctx.fillRect(cx - 16, y + 2, 32, 5);
      ctx.fillStyle = lit ? WARM : CLEAR;
      ctx.fillRect(cx - 15, y + 3, lit ? 30 : Math.floor(30 * this.warm / CHARGE), 3);
      if (this.near(p)) drawText(ctx, lit ? 'ДВА ОТВЕТНЫХ ОГНЯ' : 'ДЕРЖИ ЧАРОҒ', cx, y - 35, { align: 'center', color: WARM });
    }
  }

  override lights(p: Play): void {
    if (this.part !== 'shutter' && p.save.flags[O.beacon])
      p.lightLayer.add(this.cx, this.cy - 22, this.part === 'beacon' ? 114 : 68, WARM, 0.72);
  }
}
