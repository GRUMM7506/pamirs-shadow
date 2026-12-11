import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { drawText } from '../../gfx/font';
import { Entity } from '../entity';
import type { Play } from '../play';
import { prompt } from './items';

const RAW = 'hisor_pressure_seen';
const READ = 'hisor_trace_read';
const WATCH = 'hisor_watch_kept';
const PULSE = 70;
const CHANNEL = 44;
const SHIFT = 78;

export class SealTrial extends Entity {
  pulse = 0;
  charge = 0;
  private requireRelease = false;

  constructor(tx: number, ty: number) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
  }

  private near(p: Play): boolean {
    return Math.hypot(p.player.cx - this.cx, p.player.cy - this.cy) < 33;
  }

  override update(p: Play): void {
    if (p.save.flags[READ] || p.modal) return;
    const near = this.near(p);
    // Постоянный ореол нельзя погасить. Для него отпускание кнопки тоже завершает
    // намеренное удержание луча, а сама демонстрация затвора остаётся обязательной.
    const heldLight = p.lighting && (!p.perk('starjump') || p.input.down('light'));
    if (this.pulse > 0) {
      if (++this.pulse < PULSE) return;
      this.pulse = 0;
      this.requireRelease = heldLight;
      p.save.flags[RAW] = 1;
      p.autosave();
      p.toastMsg('Щель закрылась. Чёрный обод удерживал поток, а не людей. Теперь направь свет в узкую борозду.', '#e5c891');
      return;
    }
    if (!near || !p.lighting) {
      this.charge = Math.max(0, this.charge - 2);
    }
    if (!heldLight) this.requireRelease = false;
    if (!near) return;
    if (p.input.pressed('up') && !p.save.flags[RAW]) {
      p.input.consume();
      this.pulse = 1;
      sound.sfx('gate');
      p.toastMsg('Из пробной щели хлынули голоса. За малой дверцей есть ещё чёрный обод: дальше поток не проходит.', '#b5b6ed');
      return;
    }
    if (!p.save.flags[RAW] || !p.lighting || this.requireRelease) return;
    if (++this.charge < CHANNEL) return;
    p.save.flags[READ] = 1;
    p.autosave();
    sound.sfx('lamp');
    p.toastMsg('Из потока отделился один голос. На ободе вырезано имя Хуршеда: он держал затвор изнутри.', '#f3d49a');
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const read = !!p.save.flags[READ];
    const raw = this.pulse > 0;
    ctx.save();
    ctx.fillStyle = '#272539';
    ctx.fillRect(x - 76, y - 83, 153, 76);
    ctx.fillStyle = '#504454';
    ctx.fillRect(x - 73, y - 81, 147, 3);
    drawText(ctx, 'ПРОБНЫЙ ЗАТВОР', x, y - 74, { align: 'center', color: '#dbc9ad', shadow: null });
    const cx = x - 8;
    const cy = y - 36;
    ctx.strokeStyle = '#88715e';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, 23, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#241d32';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 19, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = raw ? '#e8a2d7' : read ? '#f4d69b' : '#655a77';
    if (raw) {
      // Силуэты бьются об обод, не выходя из наблюдательной ниши.
      for (let i = 0; i < 11; i++) {
        const phase = ((this.pulse + i * 3) % 26) / 26;
        const spread = Math.sin(phase * Math.PI) * 13;
        const dy = ((i * 7) % 24) - 12;
        ctx.fillRect(cx + (i % 2 ? spread : -spread), cy + dy, 2, 6);
      }
    } else {
      const amount = read ? 1 : this.charge / CHANNEL;
      ctx.fillRect(cx - 2, cy - 11, 4, 22);
      ctx.fillStyle = '#a68a79';
      ctx.fillRect(cx + 4, cy + 8, 58, 3);
      ctx.fillStyle = '#f2cf8a';
      ctx.fillRect(cx + 4, cy + 8, Math.round(amount * 58), 2);
      if (read) drawText(ctx, 'ХУРШЕД', x + 43, y - 43, { align: 'center', color: '#f4d69b', shadow: null });
    }
    ctx.fillStyle = '#73635d';
    ctx.fillRect(x - 8, y - 10, 27, 23);
    ctx.fillStyle = '#e0ba85';
    ctx.fillRect(x + (raw ? 13 : -1), y - 13, 4, 13);
    ctx.restore();
    if (!read && !raw && this.near(p) && !p.save.flags[RAW]) prompt(p, x + 6, y - 94, 'Приоткрыть щель');
  }

  override lights(p: Play): void {
    const live = this.pulse > 0 || this.charge > 0 || !!p.save.flags[READ];
    if (live) p.lightLayer.add(this.x - 8, this.y - 36, 65, this.pulse ? '#e6a2d7' : '#f4d69b', 0.55);
  }
}

export class WatchRelief extends Entity {
  shift = 0;

  constructor(tx: number, ty: number) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
  }

  private near(p: Play): boolean {
    return Math.hypot(p.player.cx - this.cx, p.player.cy - this.cy) < 38;
  }

  override update(p: Play): void {
    if (p.save.flags[WATCH] || p.modal) return;
    if (this.shift > 0) {
      if (++this.shift < SHIFT) return;
      p.save.flags[WATCH] = 1;
      p.autosave();
      sound.sfx('gate');
      p.toastMsg('Сафар держит обод обеими руками. «Теперь путь открыт. Только не обещай от моего имени».', '#e9cf9e');
      return;
    }
    if (!this.near(p) || !p.input.pressed('up')) return;
    p.input.consume();
    if (!p.save.flags[READ]) {
      p.toastMsg('Сафар: «Сначала посмотри пробный затвор. Тут нельзя просто выдернуть засов».', '#e9cf9e');
      return;
    }
    this.shift = 1;
    sound.sfx('lever');
    p.toastMsg('Сафар: «Сорок лет боялся встать на его место. Теперь сам подержу. Ты иди, я не уйду».', '#e9cf9e');
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const on = !!p.save.flags[WATCH];
    const progress = on ? 1 : this.shift / SHIFT;
    const sx = x + Math.round(27 - 40 * progress);
    ctx.fillStyle = '#352f45';
    ctx.fillRect(x - 42, y - 38, 50, 54);
    ctx.strokeStyle = on ? '#d2af80' : '#877381';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x - 16, y - 12, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.fillStyle = '#3a7250';
    ctx.fillRect(sx, y - 6, 13, 20);
    ctx.fillStyle = '#22243b';
    ctx.fillRect(sx + 1, y - 18, 11, 4);
    ctx.fillStyle = '#e7c59d';
    ctx.fillRect(sx + 2, y - 14, 9, 9);
    ctx.fillStyle = '#ead8b8';
    ctx.fillRect(sx + 2, y - 7, 7, 7);
    if (on) {
      ctx.fillStyle = '#bd984c';
      ctx.fillRect(sx - 6, y - 3, 12, 3);
      drawText(ctx, 'НА ПОСТУ', x - 16, y - 55, { align: 'center', color: '#f1d39a', shadow: null });
    } else if (this.shift === 0 && this.near(p)) prompt(p, x + 8, y - 54, 'Поговорить с Сафаром');
  }
}
