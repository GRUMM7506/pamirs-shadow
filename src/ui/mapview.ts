/** Экран карты: весь мир, пройденные и нарисованные картографом комнаты, маркеры, легенда. */
import { VIEW_H, VIEW_W } from '../config';
import { drawText, textWidth } from '../gfx/font';
import type { Play } from '../game/play';
import { ZONE_ORDER, ZONES } from '../world/zones';
import type { Modal } from './modal';
import { drawFrame, UI } from './frame';
import { drawRooms, worldBounds } from './worldmap';
import { completion } from '../game/completion';
import { t } from './i18n';

export class MapView implements Modal {
  done = false;
  t = 0;
  constructor(readonly play: Play) {}
  update(p: Play): void {
    this.t++;
    if (this.t > 4 && (p.input.pressed('map') || p.input.pressed('back') || p.input.pressed('pause'))) {
      this.done = true;
      p.input.consume();
    }
  }
  render(ctx: CanvasRenderingContext2D, p: Play): void {
    ctx.fillStyle = 'rgba(7,4,13,0.92)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    drawFrame(ctx, 6, 6, VIEW_W - 12, VIEW_H - 12, t('Карта'));
    const b = worldBounds();
    const cols = b.x1 - b.x0;
    const rows = b.y1 - b.y0;
    const cw = Math.floor(Math.min((VIEW_W - 40) / cols, 26));
    const ch = Math.floor(Math.min((VIEW_H - 80) / rows, cw * 0.6));
    const ox = Math.round((VIEW_W - cols * cw) / 2) - b.x0 * cw;
    const oy = 22 - b.y0 * ch;
    drawRooms(ctx, p, ox, oy, cw, ch, this.t, true);
    // название текущей комнаты/зоны
    const z = ZONES[p.def.zone];
    drawText(ctx, z.name + (p.def.name ? ' · ' + p.def.name : ''), 16, VIEW_H - 38, { color: z.accent });
    drawText(ctx, `${t('Пройдено')}: ${completion(p.save)}%`, VIEW_W - 16, VIEW_H - 38, { align: 'right', color: UI.dim });
    // легенда
    const ly = VIEW_H - 25;
    let lx = 16;
    const leg = (color: string, label: string): void => {
      ctx.fillStyle = color;
      ctx.fillRect(lx, ly + 3, 4, 3);
      drawText(ctx, label, lx + 7, ly, { color: UI.dim, shadow: null });
      lx += 14 + textWidth(label);
    };
    leg('#ffd46b', 'чайхана');
    leg('#ff3d6b', 'страж');
    leg('#ffb05a', 'лавка');
    leg('#e0c898', 'фреска');
    leg('#fff3c4', 'святилище');
    leg('#c8a0ff', 'потерянные монеты');
    // зоны, отмеченные картографом
    const mapped = ZONE_ORDER.filter((zz) => p.save.flags['map:' + zz]).length;
    if (mapped === 0 && this.t < 400) drawText(ctx, 'Картограф Зухра у озера дорисует остальное.', VIEW_W / 2, VIEW_H - 52, { align: 'center', color: '#8a7aa8' });
  }
}
