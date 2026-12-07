/** Меню чайханы: амулеты, дорога к другой чайхане, встать. */
import { VIEW_W } from '../config';
import { drawText } from '../gfx/font';
import { sound } from '../audio/sound';
import type { Play } from '../game/play';
import type { SavePoint } from '../game/entities/items';
import { drawFrame, drawItem, navigate, UI } from './frame';
import type { Modal } from './modal';
import { TravelView } from './travel';
import { travelStops } from './worldmap';

export class ChaykhanaMenu implements Modal {
  done = false;
  sel = 0;
  t = 0;
  constructor(readonly sp: SavePoint) {}
  items(p: Play): string[] {
    const out = ['Отдохнуть ещё'];
    if (p.save.amulets.length > 0) out.unshift('Амулеты');
    // дорога открывается, когда есть куда ехать
    if (travelStops(p.save.visited).length > 1) out.push('В путь');
    out.push('Встать');
    return out;
  }
  update(p: Play): void {
    this.t++;
    const items = this.items(p);
    const inp = p.input;
    const ns = navigate(this.sel, items.length, inp.pressed('up'), inp.pressed('down'));
    if (ns !== this.sel) {
      this.sel = ns;
      sound.sfx('blip', 1.2, 0.3);
    }
    if (this.t < 10) return;
    if (inp.pressed('confirm') || inp.pressed('jump') || inp.pressed('attack')) {
      const it = items[this.sel];
      sound.sfx('menu');
      if (it === 'Амулеты') {
        void import('./amuletsview').then((m) => {
          p.modal = new m.AmuletView(() => {
            p.modal = this;
          });
        });
      } else if (it === 'В путь') {
        p.modal = new TravelView(p, () => {
          p.modal = this;
        });
      } else if (it === 'Встать') {
        this.done = true;
        this.sp.standUp(p);
        p.input.consume();
      } else {
        this.done = true;
        p.input.consume();
      }
    } else if (inp.pressed('back')) {
      this.done = true;
      this.sp.standUp(p);
      p.input.consume();
    }
  }
  render(ctx: CanvasRenderingContext2D, p: Play): void {
    const items = this.items(p);
    const w = 150;
    const h = 28 + items.length * 14;
    const x = VIEW_W - w - 14;
    const y = 50;
    drawFrame(ctx, x, y, w, h, 'Чайхана');
    items.forEach((it, i) => drawItem(ctx, it, x + 22, y + 22 + i * 14, i === this.sel));
    drawText(ctx, `Монеты: ${p.save.coins}`, x + w / 2, y + h + 4, { align: 'center', color: UI.dim });
  }
}
