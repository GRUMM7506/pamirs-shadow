/** Диалоги: окно с портретом, побуквенный вывод, «голос». */
import { VIEW_H, VIEW_W } from '../config';
import { drawText, wrapText } from '../gfx/font';
import { sound } from '../audio/sound';
import { actionLabel } from '../engine/input';
import type { Play } from '../game/play';
import type { Ability } from '../game/player';
import { ABILITY_INFO } from '../game/entities/items';
import { drawFrame, UI } from './frame';
import type { Modal } from './modal';
import { getPortrait, moodOf } from '../gfx/portraits';

export interface Line {
  who: string;
  text: string;
}

export const SPEAKERS: Record<string, { name: string; color: string; pitch: number }> = {
  hero: { name: 'Курьер', color: '#3fe0d0', pitch: 1.1 },
};

export function registerSpeaker(id: string, name: string, color: string, pitch: number): void {
  SPEAKERS[id] = { name, color, pitch };
}

export class DialogModal implements Modal {
  done = false;
  i = 0;
  shown = 0;
  t = 0;
  lines: string[][] = [];
  constructor(
    readonly script: Line[],
    readonly onEnd?: (p: Play) => void,
  ) {
    this.lines = script.map((l) => wrapText(l.text, VIEW_W - 120));
  }
  update(p: Play): void {
    this.t++;
    const total = this.lines[this.i]!.join(' ').length;
    const inp = p.input;
    const adv = inp.pressed('jump') || inp.pressed('attack') || inp.pressed('confirm') || inp.pressed('up');
    if (this.shown < total) {
      this.shown += inp.down('jump') || inp.down('attack') ? 2 : 0.7;
      const sp = SPEAKERS[this.script[this.i]!.who];
      if (Math.floor(this.shown) % 3 === 0 && this.t % 3 === 0)
        sound.voice(this.script[this.i]!.who.length * 7 + this.i, sp?.pitch ?? 1);
      if (adv && this.t > 8) this.shown = total;
      return;
    }
    if (adv) {
      this.i++;
      this.shown = 0;
      this.t = 0;
      sound.sfx('blip', 1, 0.4);
      if (this.i >= this.script.length) {
        this.done = true;
        p.input.consume();
        this.onEnd?.(p);
      }
    }
  }
  render(ctx: CanvasRenderingContext2D, p: Play): void {
    if (this.i >= this.script.length) return;
    const line = this.script[this.i]!;
    const sp = SPEAKERS[line.who] ?? { name: line.who, color: UI.text, pitch: 1 };
    const h = 70;
    const y = VIEW_H - h - 8;
    drawFrame(ctx, 8, y, VIEW_W - 16, h);
    // портрет говорит, пока бегут буквы, и меняет лицо по настроению реплики
    const portrait = getPortrait(line.who, this.t, this.shown < line.text.length, moodOf(line.text));
    if (portrait) {
      ctx.fillStyle = '#0a0612';
      ctx.fillRect(18, y + 11, 50, 50);
      ctx.drawImage(portrait, 19, y + 12, 48, 48);
      ctx.strokeStyle = UI.goldD;
      ctx.strokeRect(17.5, y + 10.5, 51, 51);
    }
    const tx = portrait ? 80 : 20;
    drawText(ctx, sp.name, tx, y + 9, { color: sp.color });
    let left = Math.floor(this.shown);
    this.lines[this.i]!.forEach((l, k) => {
      if (left <= 0) return;
      const part = l.slice(0, left);
      left -= l.length + 1;
      drawText(ctx, part, tx, y + 23 + k * 11, { color: UI.text });
    });
    const total = this.lines[this.i]!.join(' ').length;
    if (this.shown >= total && Math.floor(this.t / 20) % 2 === 0) {
      drawText(ctx, '▼', VIEW_W - 26, y + h - 18, { color: UI.sel });
    }
    void p;
  }
}

/** Окно новой способности: название, короткая подсказка, кнопка. */
export function abilityModal(p: Play, a: Ability): Modal {
  const info = ABILITY_INFO[a];
  let t = 0;
  return {
    done: false,
    update(pl: Play): void {
      t++;
      if (t > 40 && (pl.input.pressed('jump') || pl.input.pressed('attack') || pl.input.pressed('confirm'))) {
        this.done = true;
        pl.input.consume();
      }
    },
    render(ctx: CanvasRenderingContext2D, pl: Play): void {
      const k = Math.min(1, t / 20);
      ctx.fillStyle = `rgba(7,4,13,${0.6 * k})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      if (t < 10) return;
      const w = 300;
      const h = 92;
      const x = (VIEW_W - w) / 2;
      const y = 70;
      drawFrame(ctx, x, y, w, h);
      drawText(ctx, 'Новая способность', VIEW_W / 2, y + 10, { align: 'center', color: UI.dim });
      drawText(ctx, info.name, VIEW_W / 2, y + 24, { align: 'center', scale: 2, color: UI.sel });
      const lines = wrapText(info.hint, w - 30);
      lines.forEach((l, i) => drawText(ctx, l, VIEW_W / 2, y + 50 + i * 11, { align: 'center' }));
      const key = actionLabel(pl.input, info.action as never);
      drawText(ctx, `Кнопка: ${key}`, VIEW_W / 2, y + h - 16, { align: 'center', color: UI.teal });
    },
  } as Modal;
  void p;
}
