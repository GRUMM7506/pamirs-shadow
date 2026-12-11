import { TILE } from '../../config';
import { sound } from '../../audio/sound';
import { drawText } from '../../gfx/font';
import { Entity } from '../entity';
import type { Play } from '../play';
import { actionLabel } from '../../engine/input';
import { promptLabel } from '../../ui/labels';

export const ECHO_FLAG = 'fann_echo_addressed';
const CHARGE = 38;
const AWAITED = 2;
const TARGETS = [
  { name: 'ЗВАВШИЙ', echo: 'Ответ вернулся к тому, кто держал огонь. На тропе по-прежнему темно.' },
  { name: 'СТОРОЖИХА', echo: 'Отозвалась дверь сторожихи. Она и так знала дорогу.' },
  { name: 'ПУТНИК', echo: 'Та же сила, другой путь. На дальней стене загораются следы путника, и решётка поднимается.' },
] as const;

/** Один источник света; поворот колеса меняет не мощность, а адресата. */
export class EchoDial extends Entity {
  selected = 0;
  charge = 0;
  answered = false;

  constructor(tx: number, ty: number) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
  }

  private near(p: Play): boolean {
    return Math.hypot(p.player.cx - this.cx, p.player.cy - this.cy) < 33;
  }

  private solved(p: Play): boolean {
    return (p.save.flags[ECHO_FLAG] ?? 0) > 0;
  }

  override update(p: Play): void {
    if (p.modal || this.solved(p)) return;
    const near = this.near(p);
    if (near && p.input.pressed('up')) {
      this.selected = (this.selected + 1) % TARGETS.length;
      this.charge = 0;
      this.answered = false;
      p.input.consume();
      sound.sfx('lever');
      return;
    }
    if (!p.lighting || !near) {
      this.charge = Math.max(0, this.charge - 2);
      this.answered = false;
      return;
    }
    if (this.answered || !p.has('double')) return;
    this.charge = Math.min(CHARGE, this.charge + 1);
    if (this.charge < CHARGE) return;
    this.answered = true;
    const target = TARGETS[this.selected]!;
    if (this.selected === AWAITED) {
      p.save.flags[ECHO_FLAG] = 1;
      p.autosave();
      sound.sfx('lamp');
    }
    p.toastMsg(target.echo, '#d1ece9');
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const solved = this.solved(p);
    const selected = solved ? AWAITED : this.selected;
    const strength = solved ? 1 : this.charge / CHARGE;
    ctx.save();
    // Три дорожки на стене от одного резонатора; яркость каждой одинакова при выборе.
    for (let i = 0; i < TARGETS.length; i++) {
      const tx = x + 8 + (i - 1) * 101;
      ctx.fillStyle = '#22253f';
      ctx.fillRect(tx - 37, y - 79, 74, 31);
      ctx.fillStyle = i === selected ? '#98aabe' : '#46445f';
      ctx.fillRect(tx - 37, y - 79, 74, 2);
      ctx.fillRect(tx - 37, y - 50, 74, 2);
      drawText(ctx, TARGETS[i]!.name, tx, y - 67, { align: 'center', color: i === selected ? '#f7eebc' : '#b0b5c8', shadow: null });
      if (i === selected) {
        ctx.globalAlpha = 0.28 + strength * 0.62;
        ctx.strokeStyle = '#a0e6e2';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 8, y - 17);
        ctx.lineTo(x + 8, y - 31);
        ctx.lineTo(tx, y - 38);
        ctx.lineTo(tx, y - 49);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
    ctx.fillStyle = '#30364b';
    ctx.fillRect(x - 6, y - 17, 28, 32);
    ctx.fillStyle = '#728298';
    ctx.fillRect(x - 3, y - 14, 22, 19);
    ctx.fillStyle = '#28304a';
    ctx.fillRect(x + 1, y - 10, 14, 11);
    ctx.fillStyle = solved ? '#b0ede1' : '#ebe4c1';
    ctx.fillRect(x + 1 + selected * 5, y - 8, 4, 7);
    ctx.fillStyle = '#9fece4';
    ctx.fillRect(x - 3, y + 9, Math.round(22 * strength), 2);
    if (solved) {
      for (let i = 0; i < 8; i++) ctx.fillRect(x + 28 + i * 17, y + 10 - (i % 2) * 3, 4, 2);
    }
    ctx.restore();
    if (!solved && this.near(p) && !p.modal) {
      const input = p.input;
      const up = input.device === 'touch' ? 'Стик ↑' : actionLabel(input, 'up');
      const charge = p.perk('starjump') ? 'стой рядом' : `держи ${actionLabel(input, 'light')}`;
      const text = p.has('double') ? `${up}: выбор · ${charge}` : 'Сначала освой второй прыжок';
      promptLabel(p, x + 8, y - 94, text, null);
    }
  }

  override lights(p: Play): void {
    const solved = this.solved(p);
    const fraction = solved ? 1 : this.charge / CHARGE;
    if (fraction > 0) p.lightLayer.add(this.x + 8 + ((solved ? AWAITED : this.selected) - 1) * 101, this.y - 60, 39, '#92ded8', fraction * 0.45);
  }
}
