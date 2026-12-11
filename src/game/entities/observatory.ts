import { drawStoryProp } from '../../gfx/story-props';
import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { drawText } from '../../gfx/font';
import { OBSERVATORY as O } from '../../world/observatory';
import { Entity } from '../entity';
import type { Play } from '../play';
import { windGust } from '../player';
import { prompt } from './items';
import { pamirCable, pamirPulley } from '../../gfx/pamir-architecture';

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
      const ox = x - this.x;
      const oy = y - this.y;
      pamirCable(ctx, cx, y + 7, cx, oy + 53, fixed ? 0 : 8 + gust * 4, fixed);
      pamirCable(ctx, cx, oy + 53, ox + 456, oy + 53, fixed ? 0 : 4 + gust * 5, fixed);
      pamirCable(ctx, ox + 456, oy + 53, ox + 456, oy + 18, 0, fixed);
      pamirPulley(ctx, cx, oy + 53, fixed ? 2 : gust * 0.3);
      pamirPulley(ctx, ox + 456, oy + 53, fixed ? -2 : -gust * 0.3);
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
    const charge = lit ? 1 : Math.min(1, this.warm / CHARGE);
    if (tall && charge > 0) {
      // A restrained reflected beam belongs to the lens; it is not a quality-dependent halo.
      ctx.save();
      ctx.globalAlpha = 0.06 + charge * 0.08;
      ctx.fillStyle = '#f1cb88';
      ctx.beginPath();
      ctx.moveTo(cx - 11, y - 25);
      ctx.lineTo(cx - 11, y - 6);
      ctx.lineTo(cx - 125, y + 2);
      ctx.lineTo(cx - 125, y - 45);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    drawStoryProp(ctx, 'lantern', cx, y + 16, +lit + (tall ? 0 : 2));
    if (tall) {
      // Frost recedes through the concentric lens rings as the continuous hold completes.
      const glass = charge > 0.66 ? '#f4d49b' : charge > 0.33 ? '#bba880' : '#7795aa';
      ctx.strokeStyle = glass;
      for (let i = 0; i < 3; i++) ctx.strokeRect(cx - 7 + i * 2, y - 26 + i * 2, 14 - i * 4, 17 - i * 4);
      ctx.fillStyle = charge > 0.85 ? '#fff0bc' : '#9fb6c4';
      ctx.fillRect(cx - 4, y - 24, 2, 3);
      if (lit) {
        const ox = x - this.x;
        const oy = y - this.y;
        const phase = p.time % 162;
        const answering = phase < 9 || (phase >= 27 && phase < 36);
        for (const [ax, ay] of [[110, 115], [153, 105]]) {
          ctx.fillStyle = answering ? '#ffe3a2' : '#9c805d';
          ctx.fillRect(ox + ax - 1, oy + ay - 1, 3, 3);
          if (answering) {
            ctx.fillRect(ox + ax, oy + ay - 3, 1, 7);
            ctx.fillRect(ox + ax - 3, oy + ay, 7, 1);
          }
        }
      }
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
    else if (this.part === 'beacon' && this.warm > 0)
      p.lightLayer.add(this.cx, this.cy - 22, 35 + this.warm, WARM, 0.3 * this.warm / CHARGE);
  }
}
