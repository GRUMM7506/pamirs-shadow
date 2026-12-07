/** Лавка: амулеты и ячейки за монеты. У каждого торговца свой товар (SHOPS). */
import { lastTap } from './taps';
import { VIEW_H, VIEW_W } from '../config';
import { drawText, wrapText } from '../gfx/font';
import { sound } from '../audio/sound';
import type { Play } from '../game/play';
import { AMULETS, SHOPS, type ShopDef } from '../game/amulets';
import { drawFrame, drawItem, navigate, UI } from './frame';
import type { Modal } from './modal';
import { getPortrait } from '../gfx/portraits';

interface Ware {
  id: string;
  name: string;
  desc: string;
  cost: number;
  color: string;
  sold: (p: Play) => boolean;
  buy: (p: Play) => void;
}

/** Шнурки-ячейки: по одному в каждой лавке, каждый следующий дороже. */
const SLOT_NAMES = ['Шёлковый шнурок', 'Золотой шнурок', 'Бирюзовый шнурок', 'Шнурок из ячьей шерсти'];

export function wares(shop = 'city'): Ware[] {
  const out: Ware[] = [];
  for (const id of SHOPS[shop]!.stock) {
    const a = AMULETS.find((x) => x.id === id);
    if (a) {
      out.push({
        id: a.id,
        name: a.name,
        desc: `${a.desc} Ячеек: ${a.slots}.`,
        cost: a.cost,
        color: a.color,
        sold: (p: Play) => p.save.amulets.includes(a.id),
        buy: (p: Play) => {
          p.save.amulets.push(a.id);
        },
      });
    } else {
      const i = Number(id.slice(4)) || 0;
      out.push({
        id: 'slot' + i,
        name: SLOT_NAMES[i] ?? 'Шнурок',
        desc: 'Ещё одна ячейка для амулетов.',
        cost: 140 + i * 120,
        color: '#ffd46b',
        sold: (p: Play) => !!p.save.flags['shop:slot' + i],
        buy: (p: Play) => {
          p.save.flags['shop:slot' + i] = 1;
          p.save.slotsMax++;
        },
      });
    }
  }
  return out;
}

export class ShopModal implements Modal {
  done = false;
  sel = 0;
  scroll = 0;
  t = 0;
  say: string;
  readonly def: ShopDef;
  list: Ware[];
  constructor(readonly shop = 'city') {
    this.def = SHOPS[shop] ?? SHOPS.city!;
    this.list = wares(SHOPS[shop] ? shop : 'city');
    this.say = this.def.greet[Math.floor(Math.random() * this.def.greet.length)]!;
  }
  update(p: Play): void {
    this.t++;
    const inp = p.input;
    const n = this.list.length;
    const ns = navigate(this.sel, n, inp.pressed('up'), inp.pressed('down'));
    if (ns !== this.sel) {
      this.sel = ns;
      sound.sfx('blip', 1.2, 0.3);
    }
    if (this.sel < this.scroll) this.scroll = this.sel;
    if (this.sel >= this.scroll + 9) this.scroll = this.sel - 8;
    if (this.t < 10) return;
    if (inp.pressed('confirm') || inp.pressed('jump') || inp.pressed('attack')) {
      const w = this.list[this.sel]!;
      if (w.sold(p)) {
        sound.sfx('deny');
        this.say = this.def.sold;
      } else if (p.save.coins < w.cost) {
        sound.sfx('deny');
        this.say = this.def.poor;
      } else {
        p.save.coins -= w.cost;
        w.buy(p);
        sound.sfx('chest');
        this.say = this.def.thanks;
        p.autosave();
      }
    } else if (inp.pressed('back') || inp.pressed('pause')) {
      this.done = true;
      p.input.consume();
    }
  }
  render(ctx: CanvasRenderingContext2D, p: Play): void {
    ctx.fillStyle = 'rgba(7,4,13,0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const x = 24;
    const y = 18;
    const w = VIEW_W - 48;
    const h = VIEW_H - 36;
    drawFrame(ctx, x, y, w, h, this.def.title);
    drawText(ctx, `Монеты: ${p.save.coins}`, x + w - 14, y + 9, { align: 'right', color: '#ffe9a8' });
    const vis = this.list.slice(this.scroll, this.scroll + 9);
    vis.forEach((it, i) => {
      const idx = i + this.scroll;
      const sold = it.sold(p);
      ctx.fillStyle = it.color;
      ctx.fillRect(x + 18, y + 28 + i * 14, 6, 6);
      drawItem(ctx, it.name, x + 32, y + 26 + i * 14, idx === this.sel, sold);
      const tap = lastTap();
      if (tap) {
        tap.twoStep = true;
        tap.x1 = x + 210;
      }
      drawText(ctx, sold ? '—' : String(it.cost), x + 210, y + 26 + i * 14, { align: 'right', color: sold ? '#4a3e5a' : p.save.coins >= it.cost ? '#ffe9a8' : '#ff7aa0' });
    });
    const cur = this.list[this.sel]!;
    const rx = x + 228;
    drawText(ctx, cur.name, rx, y + 26, { color: UI.sel });
    wrapText(cur.desc, w - 240).forEach((l, i) => drawText(ctx, l, rx, y + 40 + i * 11));
    // торговец говорит
    const face = getPortrait(this.def.keeper);
    const by = y + h - 70;
    if (face) ctx.drawImage(face, rx, by, 48, 48);
    wrapText(this.say, w - 240 - 56).forEach((l, i) => drawText(ctx, l, rx + 54, by + 4 + i * 11, { color: '#ffb05a' }));
    drawText(ctx, 'Выйти — назад', x + w / 2, y + h - 14, { align: 'center', color: UI.dim });
  }
}
