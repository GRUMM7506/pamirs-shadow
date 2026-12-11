import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import type { Solid } from '../../engine/tilemap';
import { CAVE_BRACE as FLAG, CAVE_BRACE_W } from '../../world/cave-brace';
import { Entity } from '../entity';
import type { Play } from '../play';
import { prompt } from './items';

const HOLD = 38;
const WOOD = '#8f694f';
const BRASS = '#dca977';
const LIT = '#9dd9b1';
const WARM = '#ffe2ac';

/** На обоих берегах один и тот же вал. Удержание нужнее, чем ещё одна дверь с ключом. */
export class CaveBrace extends Entity {
  private crank = 0;
  private winding = false;
  private spread: number;
  private readonly deck: Solid | null;

  constructor(p: Play, tx: number, ty: number, readonly span: boolean) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
    this.spread = p.save.flags[FLAG] ? 1 : 0;
    this.deck = span
      ? { x: this.x, y: this.y, w: CAVE_BRACE_W * TILE, h: 5, oneWay: true, active: this.spread === 1, dx: 0, dy: 0 }
      : null;
    if (this.deck) {
      this.w = this.deck.w;
      this.h = 5;
      p.map.solids.push(this.deck);
    }
  }

  private near(p: Play): boolean {
    const pl = p.player;
    return pl.onGround && Math.abs(pl.cx - this.cx) < 24 && Math.abs(pl.bottom - this.y - TILE) < 8;
  }

  override update(p: Play): void {
    if (this.deck) {
      if (p.save.flags[FLAG] && this.spread < 1) this.spread = Math.min(1, this.spread + 1 / 16);
      this.deck.active = this.spread === 1;
      return;
    }
    const ready = !!p.save.flags[FLAG];
    const near = this.near(p);
    if (!near || !p.input.down('up') || p.modal) this.winding = false;
    if (!this.winding) this.crank = Math.max(0, this.crank - 3);
    if (!near || p.modal) return;
    if (ready) {
      if (!p.input.pressed('up')) return;
      p.input.consume();
      p.toastMsg('На скобе два почерка: «Я перепрыгнул. Не жди». Ниже: «Я дождалась, чтоб и ты мог вернуться».', LIT);
      return;
    }
    if (p.input.pressed('up')) this.winding = true;
    if (!this.winding || ++this.crank < HOLD) return;
    this.winding = false;
    this.crank = 0;
    p.save.flags[FLAG] = 1;
    sound.sfx('lever', 0.8);
    p.ring(this.cx, this.cy, 22, LIT, 12);
    p.toastMsg('Решётка ловит камни, доски сошлись над шипами. Теперь можно пройти и вернуться.', LIT);
    p.autosave();
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const px = (c: string, a: number, b: number, w: number, h: number) => {
      ctx.fillStyle = c;
      ctx.fillRect(Math.round(a), Math.round(b), w, h);
    };
    if (this.deck) {
      // Две встречные секции соединяют существующие опоры над шипами.
      const w = this.deck.w;
      const n = Math.max(5, Math.round(this.spread * w / 2));
      for (const [a, k] of [[x - 1, 1], [x + w + 1, -1]] as const) {
        const start = a + (k === 1 ? 0 : -n);
        px('#333441', start, y, n, 7);
        px(WOOD, start, y + 1, n, 3);
        px(BRASS, start, y, n, 1);
        for (let j = 3; j < n; j += 6) {
          px('#533e46', start + j, y + 2, 1, 4);
          px('#b38766', start + j + 2, y + 2, 2, 1);
        }
      }
      if (this.deck.active) {
        px('#d1a479', x + 1, y, w - 2, 1);
        px(LIT, x + w / 2 - 2, y + 1, 4, 3);
      }

      // Поперечина и скользящая решётка над щелью, откуда падали камни.
      const ceiling = y - (CAVE_BRACE_W + 8) * TILE;
      const rockX = x - 3 * TILE;
      const len = 8 * TILE;
      px('#353a48', rockX - 5, ceiling + 1, 6, 13);
      px('#7f685c', rockX - 4, ceiling + 2, 2, 9);
      px('#353a48', rockX + len - 1, ceiling + 1, 6, 13);
      px('#7f685c', rockX + len, ceiling + 2, 2, 9);
      px('#59474a', rockX - 2, ceiling + 7, len + 4, 3);
      const panels = Math.max(2, Math.round(this.spread * len / 2));
      for (const x0 of [rockX, rockX + len - panels]) {
        px('#252d3c', x0, ceiling + 4, panels, 6);
        px('#a48572', x0, ceiling + 4, panels, 1);
        for (let j = 2; j < panels; j += 6) px('#596471', x0 + j, ceiling + 5, 1, 5);
      }
      if (this.deck.active) px(LIT, rockX + len / 2 - 2, ceiling + 6, 4, 2);
      return;
    }

    const done = !!p.save.flags[FLAG];
    const cx = x + 8;
    const cy = y + 2;
    const a = done ? Math.PI * 1.8 : this.crank / HOLD * Math.PI * 1.8;
    // Ворот на двух подпорках, рычаг движется за удержанием, шестерня видна в проёме.
    for (const s of [-1, 1]) {
      px('#382f39', cx + s * 10 - 3, y + 1, 6, 15);
      px(WOOD, cx + s * 10 - 2, y + 2, 3, 13);
      px('#c99367', cx + s * 10 - 2, y + 3, 1, 11);
    }
    px('#63484a', cx - 13, y + 12, 26, 4);
    px('#a47758', cx - 13, y + 12, 26, 1);
    ctx.strokeStyle = '#392f39';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(Math.round(cx), Math.round(cy), 8, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = done ? LIT : BRASS;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(Math.round(cx), Math.round(cy), 7, 5, 0, 0, Math.PI * 2);
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.round(Math.cos(a) * 7), cy + Math.round(Math.sin(a) * 5));
    ctx.stroke();
    px(done ? LIT : WARM, cx + Math.cos(a) * 7 - 1, cy + Math.sin(a) * 5 - 1, 3, 3);
    if (this.near(p) && !p.modal) {
      const hold = p.game.input.device === 'touch' ? 'Стик вверх: подтянуть настил' : 'Удерживай: подтянуть настил';
      prompt(p, cx, y - 15, done ? 'Прочитать зарубки' : hold);
    }
  }
}
