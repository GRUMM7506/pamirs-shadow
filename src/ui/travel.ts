/** Тропа чайханщиков: быстрый путь между чайханами, где герой уже бывал. */
import { VIEW_H, VIEW_W } from '../config';
import { drawText } from '../gfx/font';
import { sound } from '../audio/sound';
import type { Play } from '../game/play';
import type { RoomDef } from '../world/room';
import { ZONES } from '../world/zones';
import { drawFrame, drawItem, navigate, UI } from './frame';
import type { Modal } from './modal';
import { drawRooms, travelStops, worldBounds } from './worldmap';

export class TravelView implements Modal {
  done = false;
  t = 0;
  sel: number;
  private readonly stops: RoomDef[];
  constructor(
    p: Play,
    private readonly back: () => void,
  ) {
    this.stops = travelStops(p.save.visited);
    this.sel = Math.max(
      0,
      this.stops.findIndex((d) => d.id === p.def.id),
    );
  }
  update(p: Play): void {
    this.t++;
    const inp = p.input;
    const ns = navigate(this.sel, this.stops.length, inp.pressed('up'), inp.pressed('down'));
    if (ns !== this.sel) {
      this.sel = ns;
      sound.sfx('blip', 1.2, 0.3);
    }
    if (this.t < 10) return;
    if (inp.pressed('confirm') || inp.pressed('jump') || inp.pressed('attack')) {
      const to = this.stops[this.sel]!;
      if (to.id === p.def.id) {
        sound.sfx('deny');
        return;
      }
      this.done = true;
      p.input.consume();
      p.travel(to.id);
    } else if (inp.pressed('back')) {
      p.input.consume();
      this.back();
    }
  }
  render(ctx: CanvasRenderingContext2D, p: Play): void {
    ctx.fillStyle = 'rgba(7,4,13,0.92)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    drawFrame(ctx, 6, 6, VIEW_W - 12, VIEW_H - 12, 'Тропа чайханщиков');
    // карта слева: видно, куда едем
    const b = worldBounds();
    const cols = b.x1 - b.x0;
    const rows = b.y1 - b.y0;
    const mw = 292;
    const cw = Math.floor(mw / cols);
    const ch = Math.floor(Math.min(150 / rows, cw * 0.6));
    const ox = 18 + Math.round((mw - cols * cw) / 2) - b.x0 * cw;
    const oy = 52 - b.y0 * ch;
    drawRooms(ctx, p, ox, oy, cw, ch, this.t, true);
    const to = this.stops[this.sel]!;
    // рамка вокруг выбранной чайханы
    if (Math.floor(this.t / 12) % 2 === 0) {
      const x = Math.round(ox + to.x * cw) - 1;
      const y = Math.round(oy + to.y * ch) - 1;
      const w = to.w * cw + 2;
      const h = to.h * ch + 2;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x, y, w, 1);
      ctx.fillRect(x, y + h - 1, w, 1);
      ctx.fillRect(x, y, 1, h);
      ctx.fillRect(x + w - 1, y, 1, h);
    }
    // список справа
    const lx = 336;
    const ly = 46;
    this.stops.forEach((d, i) => drawItem(ctx, d.name ?? d.id, lx, ly + i * 14, i === this.sel, d.id === p.def.id));
    const z = ZONES[to.zone];
    drawText(ctx, z.name, 18, VIEW_H - 40, { color: z.accent });
    drawText(ctx, to.id === p.def.id ? 'Ты здесь. Чай ещё горячий.' : 'Чайханщик знает короткую дорогу.', 18, VIEW_H - 26, { color: UI.dim });
  }
}
