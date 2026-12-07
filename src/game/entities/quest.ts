/** Предметы поручений: письма из сумки Рафика, поплавок рыбака и каменные туры под флажки Мадины. */
import { TILE } from '../../config';
import { sound } from '../../audio/sound';
import { Pix } from '../../gfx/pixels';
import { PK } from '../../gfx/particles';
import { Entity } from '../entity';
import type { Play } from '../play';
import { FLAG_SPOTS, flagsPlanted, LETTERS, lettersFound } from '../quests';

const art = new Map<string, HTMLCanvasElement>();
function sprite(kind: 'letter' | 'float' | 'cairn' | 'flag'): HTMLCanvasElement {
  const hit = art.get(kind);
  if (hit) return hit;
  let p: Pix;
  if (kind === 'letter') {
    // конверт с сургучом
    p = new Pix(13, 10);
    p.rect(1, 1, 11, 8, '#f4ecd8');
    p.rect(1, 8, 11, 1, '#c8b89a');
    for (let i = 0; i < 5; i++) {
      p.set(2 + i, 2 + i, '#c8b89a');
      p.set(10 - i, 2 + i, '#c8b89a');
    }
    p.rect(5, 5, 3, 3, '#e8452a');
    p.set(6, 6, '#ff9a7a');
    p.outline('#2a1a14');
  } else if (kind === 'float') {
    // поплавок: красный верх, белый низ, зазубрина
    p = new Pix(9, 14);
    p.rect(4, 0, 1, 3, '#2a1a14');
    p.rect(2, 3, 5, 4, '#e8452a');
    p.rect(3, 2, 3, 1, '#e8452a');
    p.set(3, 4, '#ff9a7a');
    p.rect(2, 7, 5, 3, '#f4ecd8');
    p.rect(3, 10, 3, 1, '#f4ecd8');
    p.set(6, 5, '#7a1a14');
    p.rect(4, 11, 1, 2, '#2a1a14');
    p.outline('#0d0716');
  } else if (kind === 'cairn') {
    // тур: горка плоских камней
    p = new Pix(15, 11);
    p.rect(1, 7, 13, 3, '#6a6478');
    p.rect(3, 4, 9, 3, '#8a8498');
    p.rect(5, 1, 5, 3, '#a8a2b4');
    p.rect(2, 7, 4, 1, '#8a8498');
    p.rect(4, 4, 3, 1, '#a8a2b4');
    p.set(6, 1, '#c8c2d4');
    p.outline('#14101e');
  } else {
    // флажок на древке
    p = new Pix(11, 17);
    p.rect(1, 1, 1, 15, '#c8b89a');
    p.rect(2, 1, 7, 5, '#ff6a8a');
    p.rect(2, 2, 5, 3, '#ff9ab8');
    p.set(8, 3, '#ff6a8a');
    p.outline('#14101e');
  }
  const c = p.toCanvas();
  art.set(kind, c);
  return c;
}

/** Предмет поручения. `id` — имя флага `qi:<id>`: `let_<кому>` — письмо, `float` — поплавок. */
export class QuestItem extends Entity {
  private readonly kind: 'letter' | 'float';
  constructor(
    tx: number,
    ty: number,
    readonly id: string,
  ) {
    super();
    this.kind = id.startsWith('let_') ? 'letter' : 'float';
    this.w = 12;
    this.h = 12;
    this.x = tx * TILE + 2;
    this.y = ty * TILE + 3;
  }
  override update(p: Play): void {
    if (this.t % 26 === 0) p.parts.spawn(this.cx + p.vrng.range(-6, 6), this.cy + p.vrng.range(-5, 5), 0, -0.25, 34, this.kind === 'letter' ? '#fff4d8' : '#ff9a7a', 1, 0, PK.GLOW, 0.98);
  }
  override onTouch(p: Play): void {
    if (this.dead) return;
    this.dead = true;
    p.save.flags['qi:' + this.id] = 1;
    sound.sfx('chest');
    p.ring(this.cx, this.cy, 26, this.kind === 'letter' ? '#fff4d8' : '#ff9a7a', 20);
    p.parts.burst(this.cx, this.cy, 14, this.kind === 'letter' ? '#fff4d8' : '#ff9a7a', 1.8, p.rng, 34, 0, 1, PK.GLOW);
    if (this.kind === 'letter') {
      const l = LETTERS.find((x) => 'let_' + x.to === this.id);
      p.toastMsg(`Письмо (${lettersFound(p.save)} из ${LETTERS.length}): ${l?.who ?? '?'} — ${l?.from ?? ''}. Отнеси адресату.`, '#fff4d8');
    } else p.toastMsg('Счастливый поплавок! Красный, с зазубриной. Отнеси рыбаку Ҳамиду.', '#ff9a7a');
    p.autosave();
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    const bob = Math.round(Math.sin(this.t * 0.07) * 2);
    const s = sprite(this.kind);
    ctx.drawImage(s, Math.round(x + this.w / 2 - s.width / 2), Math.round(y + this.h / 2 - s.height / 2) + bob);
  }
  override lights(p: Play): void {
    p.lightLayer.add(this.cx, this.cy, 34, this.kind === 'letter' ? '#fff4d8' : '#ff7a5a', 0.45, 0.2);
  }
}

/** Каменный тур на высоте: с поручением Мадины на нём можно поставить флажок — и он останется насовсем. */
export class FlagSpot extends Entity {
  private raise = 0;
  private told = false;
  constructor(
    tx: number,
    ty: number,
    readonly id: string,
  ) {
    super();
    this.w = 16;
    this.h = 16;
    this.x = tx * TILE;
    this.y = ty * TILE;
    this.z = -1;
  }
  planted(p: Play): boolean {
    return !!p.save.flags['qi:flag_' + this.id];
  }
  override update(p: Play): void {
    if (this.planted(p) && this.raise < 16) this.raise++;
  }
  override onTouch(p: Play): void {
    if (this.planted(p)) return;
    if (p.save.flags['q:flags'] !== 1) {
      if (!this.told) p.toastMsg('Каменный тур. Кто-то отметил высоту — а флажка нет.', '#bff8ff');
      this.told = true;
      return;
    }
    p.save.flags['qi:flag_' + this.id] = 1;
    const n = flagsPlanted(p.save);
    sound.sfx('secret');
    p.ring(this.cx, this.cy, 34, '#ff9ab8', 24);
    p.parts.burst(this.cx, this.y, 16, '#ff9ab8', 2, p.rng, 40, 0, 1, PK.GLOW);
    p.toastMsg(n >= FLAG_SPOTS.length ? 'Третий флажок! Мадина видит все три в бинокль.' : `Флажок поставлен: ${n} из ${FLAG_SPOTS.length}`, '#ff9ab8');
    p.autosave();
  }
  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const c = sprite('cairn');
    const bx = Math.round(x + 8 - c.width / 2);
    const by = Math.round(y + 16 - c.height);
    if (this.planted(p)) {
      const f = sprite('flag');
      // флажок вырастает из тура и полощется
      const h = Math.round((f.height * this.raise) / 16);
      const sway = Math.round(Math.sin(this.t * 0.12) * 1);
      ctx.drawImage(f, 0, 0, f.width, h, bx + 6 + (h > 8 ? sway : 0), by - h + 3, f.width, h);
    } else if (p.save.flags['q:flags'] === 1) {
      // «сюда»
      const b = Math.round(Math.sin(this.t * 0.1));
      ctx.fillStyle = '#ff9ab8';
      ctx.fillRect(bx + 7, by - 10 + b, 2, 4);
      ctx.fillRect(bx + 7, by - 5 + b, 2, 1);
    }
    ctx.drawImage(c, bx, by);
  }
}
