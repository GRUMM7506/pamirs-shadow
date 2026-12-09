/** Лавка: амулеты и ячейки за монеты. У каждого торговца свой товар (SHOPS). */
import { lastTap } from './taps';
import { UI_H as VIEW_H, UI_W as VIEW_W } from '../config';
import { drawText, textWidth, wrapText } from '../gfx/font';
import { drawGlow } from '../gfx/light';
import { sound } from '../audio/sound';
import type { Play } from '../game/play';
import { newSave } from '../game/save';
import { AMULETS, SHOPS, type ShopDef } from '../game/amulets';
import { navigate, UI } from './frame';
import { drawDivider, drawFramed, drawHints, drawPanel, drawScrim, drawScroll, drawStar, K, menuItem } from './kit';
import { DIM, drawIcon, icon } from './icons';
import { okOrBack, type Modal } from './modal';
import { getPortrait, moodOf } from '../gfx/portraits';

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
/** Больше ячеек не бывает: свои и по шнурку из каждой лавки. В Новой игре+ ячейки переходят, а лавки открыты заново. */
export const SLOTS_CAP = newSave().slotsMax + SLOT_NAMES.length;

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
        // ячеек уже предел — шнурок не продаётся: платить было бы не за что
        sold: (p: Play) => !!p.save.flags['shop:slot' + i] || p.save.slotsMax >= SLOTS_CAP,
        buy: (p: Play) => {
          p.save.flags['shop:slot' + i] = 1;
          p.save.slotsMax = Math.min(SLOTS_CAP, p.save.slotsMax + 1);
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
  /** Кадр, с которого печатается текущая реплика. */
  sayAt = 0;
  readonly def: ShopDef;
  list: Ware[];
  constructor(readonly shop = 'city') {
    this.def = SHOPS[shop] ?? SHOPS.city!;
    this.list = wares(SHOPS[shop] ? shop : 'city');
    this.say = this.def.greet[Math.floor(Math.random() * this.def.greet.length)]!;
  }
  /** Новая реплика: печатается заново, торговец шевелит губами. */
  speak(text: string): void {
    if (text === this.say && this.t - this.sayAt < 30) return;
    this.say = text;
    this.sayAt = this.t;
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
    if (this.sel >= this.scroll + 8) this.scroll = this.sel - 7;
    if (this.t < 10) return;
    const act = okOrBack(inp, true);
    if (act === 'ok') {
      const w = this.list[this.sel]!;
      if (w.sold(p)) {
        sound.sfx('deny');
        this.speak(this.def.sold);
      } else if (p.save.coins < w.cost) {
        sound.sfx('deny');
        this.speak(this.def.poor);
      } else {
        p.save.coins -= w.cost;
        w.buy(p);
        sound.sfx('chest');
        this.speak(this.def.thanks);
        p.autosave();
      }
    } else if (act === 'back') {
      this.done = true;
      p.input.consume();
    }
  }
  render(ctx: CanvasRenderingContext2D, p: Play): void {
    drawScrim(ctx, 0.6);
    const x = 18;
    const y = 18;
    const w = VIEW_W - 36;
    const h = VIEW_H - 34;
    drawPanel(ctx, x, y, w, h, { title: this.def.title });
    // кошелёк — на кромке справа (на телефоне левее: угол занят кнопкой «‹»)
    const cs = String(p.save.coins);
    const cw = textWidth(cs) + 28;
    const ce = x + w - (p.input.device === 'touch' ? 40 : 14);
    drawPanel(ctx, ce - cw, y - 6, cw, 13, { style: 'glass', accent: K.gold, flat: true });
    drawIcon(ctx, 'coin', ce - cw + 10, y + 1);
    drawText(ctx, cs, ce - cw + 18, y - 4, { color: K.coin });
    // полки с товаром
    const vis = this.list.slice(this.scroll, this.scroll + 8);
    vis.forEach((it, i) => {
      const idx = i + this.scroll;
      const sold = it.sold(p);
      const on = idx === this.sel;
      const ry = y + 18 + i * 22;
      // полка: тёмная доска и золотая кромка
      ctx.fillStyle = on ? 'rgba(63,224,208,0.06)' : 'rgba(255,255,255,0.025)';
      ctx.fillRect(x + 12, ry - 4, 196, 19);
      ctx.fillStyle = 'rgba(216,168,74,0.25)';
      ctx.fillRect(x + 12, ry + 15, 196, 1);
      wareIcon(ctx, it, x + 24, ry + 5, sold);
      menuItem(ctx, it.name, x + 36, ry, on, { disabled: sold, twoStep: true, barW: 0, noStar: true });
      const tap = lastTap();
      if (tap) tap.x1 = x + 204;
      if (on) {
        drawStar(ctx, x + 8, ry + 5);
        ctx.fillStyle = K.sel;
        ctx.fillRect(x + 12, ry - 4, 1, 19);
      }
      if (sold) drawText(ctx, 'продано', x + 204, ry, { align: 'right', color: '#4a3e5a' });
      else {
        const ok = p.save.coins >= it.cost;
        drawText(ctx, String(it.cost), x + 194, ry, { align: 'right', color: ok ? K.coin : '#ff7aa0' });
        drawIcon(ctx, 'coin', x + 201, ry + 5, ok ? undefined : DIM);
      }
    });
    drawScroll(ctx, x + 212, y + 14, 8 * 22 - 4, this.scroll, 8, this.list.length);
    // витрина: навес, ковёр, товар под лучом
    const cur = this.list[this.sel]!;
    const sold = cur.sold(p);
    const rx = x + 224;
    const rw = w - 236;
    const vy = y + 12;
    const vh = 96;
    ctx.fillStyle = K.ink;
    ctx.fillRect(rx - 1, vy - 1, rw + 2, vh + 2);
    const bg = ctx.createLinearGradient(0, vy, 0, vy + vh);
    bg.addColorStop(0, '#1a1030');
    bg.addColorStop(1, '#0d0818');
    ctx.fillStyle = bg;
    ctx.fillRect(rx, vy, rw, vh);
    // луч сверху
    ctx.globalCompositeOperation = 'lighter';
    const beam = ctx.createLinearGradient(0, vy, 0, vy + vh);
    beam.addColorStop(0, 'rgba(255,212,107,0.18)');
    beam.addColorStop(1, 'rgba(255,212,107,0.02)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(rx + rw / 2 - 14, vy + 8);
    ctx.lineTo(rx + rw / 2 + 14, vy + 8);
    ctx.lineTo(rx + rw / 2 + 44, vy + vh - 14);
    ctx.lineTo(rx + rw / 2 - 44, vy + vh - 14);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    // навес с фестонами
    ctx.fillStyle = this.def.awning;
    ctx.fillRect(rx, vy, rw, 6);
    for (let i = 0; i < rw; i += 8) {
      ctx.fillStyle = (i / 8) % 2 ? this.def.awning : '#f4ecd8';
      ctx.fillRect(rx + i, vy, 4, 6);
      ctx.fillStyle = this.def.awning;
      ctx.fillRect(rx + i + 1, vy + 6, 6, 1);
      ctx.fillRect(rx + i + 2, vy + 7, 4, 1);
    }
    // ковёр-подушка
    const cx = rx + rw / 2;
    const cyy = vy + vh - 22;
    ctx.fillStyle = this.def.cloth;
    ctx.beginPath();
    ctx.ellipse(cx, cyy, 30, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(cx - 18, cyy - 4, 36, 1);
    // товар: покачивается, светится
    const bob = Math.round(Math.sin(this.t * 0.06) * 2);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = sold ? 0.1 : 0.35;
    drawGlow(ctx, cur.color, cx, cyy - 20 + bob, 26);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    const big = wareCanvas(cur, sold);
    ctx.drawImage(big, Math.round(cx - big.width * 1.5), Math.round(cyy - 20 - big.height * 1.5 + bob), big.width * 3, big.height * 3);
    if (sold) {
      // печать «продано»
      ctx.save();
      ctx.translate(cx, cyy - 22);
      ctx.rotate(-0.2);
      ctx.fillStyle = 'rgba(184,40,58,0.85)';
      ctx.fillRect(-30, -7, 60, 14);
      drawText(ctx, 'ПРОДАНО', 0, -5, { align: 'center', color: '#ffe0e0', shadow: null });
      ctx.restore();
    }
    // имя, описание, цена
    drawText(ctx, cur.name, rx + 4, vy + vh + 6, { color: UI.sel });
    if (!sold) {
      const ok = p.save.coins >= cur.cost;
      const pw = drawText(ctx, String(cur.cost), rx + rw - 14, vy + vh + 6, { align: 'right', color: ok ? K.coin : '#ff7aa0' });
      void pw;
      drawIcon(ctx, 'coin', rx + rw - 6, vy + vh + 11, ok ? undefined : DIM);
    }
    wrapText(cur.desc, rw - 8)
      .slice(0, 3)
      .forEach((l, i) => drawText(ctx, l, rx + 4, vy + vh + 19 + i * 10, { color: UI.text }));
    // торговец говорит: реплика печатается, пока печатается — шевелит губами
    const shown = Math.max(0, (this.t - this.sayAt) * 1.5);
    const talking = shown < this.say.length;
    const face = getPortrait(this.def.keeper, this.t, talking, moodOf(this.say));
    const by = y + h - 58;
    drawDivider(ctx, rx, by - 6, rw);
    if (face) drawFramed(ctx, face, rx + 2, by, 48, 48);
    let left = Math.floor(shown);
    const lines = wrapText(this.say, rw - 62).slice(0, 4);
    lines.forEach((l, i) => {
      if (left <= 0) return;
      drawText(ctx, left >= l.length ? l : l.slice(0, left), rx + 58, by + 3 + i * 11, { color: '#ffb05a' });
      left -= l.length + 1;
    });
    drawHints(
      ctx,
      p.input,
      [
        ['confirm', 'купить'],
        ['back', 'выйти'],
      ],
      y + h - 21,
      x + 112,
    );
  }
}

/** Значок товара: амулет своего цвета или шнурок-ячейка. */
function wareCanvas(it: Ware, sold: boolean): HTMLCanvasElement {
  const pal = sold ? DIM : it.id.startsWith('slot') ? undefined : { t: it.color, T: it.color };
  return icon(it.id.startsWith('slot') ? 'slotOn' : 'amulet', pal);
}
function wareIcon(ctx: CanvasRenderingContext2D, it: Ware, cx: number, cy: number, sold: boolean): void {
  const c = wareCanvas(it, sold);
  ctx.drawImage(c, Math.round(cx - c.width / 2), Math.round(cy - c.height / 2));
}
