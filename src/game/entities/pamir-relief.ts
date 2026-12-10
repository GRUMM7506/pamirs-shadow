import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { drawText } from '../../gfx/font';
import { DialogModal } from '../../ui/dialog';
import { Entity } from '../entity';
import type { Play } from '../play';
import { Anchor, prompt } from './items';

const ROPE = 'pamir_rope_set';
const RELIEF = 'pamir_relief_done';
const PULL_FRAMES = 84;

/** Защёлка срабатывает именно на подходе крюком, не от удара или касания. */
export class RescueAnchor extends Anchor {
  override update(p: Play): void {
    const pl = p.player;
    const t = pl.hookTarget;
    if (p.save.flags[ROPE] || pl.state !== 'hook' || t?.x !== this.cx || t.y !== this.cy) return;
    if (Math.hypot(pl.cx - this.cx, pl.cy - this.cy) > 27) return;
    p.save.flags[ROPE] = 1;
    p.autosave();
    sound.sfx('lever');
    p.toastMsg('Страховка защёлкнулась. Теперь наверх, к лебёдке.', '#ffe0a2');
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    ctx.strokeStyle = p.save.flags[ROPE] ? '#8dcbb6' : '#f4c370';
    ctx.strokeRect(x - 4, y - 4, 16, 16);
    if (p.save.flags[ROPE]) {
      ctx.fillStyle = '#caab77';
      ctx.fillRect(x + 3, 0, 2, Math.max(0, y));
    }
    super.render(ctx, p, x, y);
  }
}

/** Салазки везут живого человека; выход открывается в конце подъёма, а не от самого нажатия. */
export class RescueWinch extends Entity {
  travel = 0;

  constructor(tx: number, ty: number) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
  }

  private near(p: Play): boolean {
    return Math.hypot(p.player.cx - this.cx, p.player.cy - this.cy) < 30;
  }

  override update(p: Play): void {
    if (p.save.flags[RELIEF]) return;
    if (this.travel > 0) {
      if (++this.travel < PULL_FRAMES) return;
      p.save.flags[RELIEF] = 1;
      p.autosave();
      sound.sfx('gate');
      p.toastMsg('Дозорный на площадке. Он дойдёт до печки. Извести Хисор с выступа справа.', '#f5d3a1');
      return;
    }
    if (p.modal || !this.near(p) || !p.input.pressed('up')) return;
    p.input.consume();
    if (!p.save.flags[ROPE]) {
      p.toastMsg('Канат провис. Сперва зацепи кольцо на карнизе.', '#f5d3a1');
      return;
    }
    this.travel = 1;
    sound.sfx('lever');
    p.toastMsg('Из метели: «Не бросай. Я держусь».', '#c9e3ee');
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const done = !!p.save.flags[RELIEF];
    const progress = done ? 1 : this.travel / PULL_FRAMES;
    const cartX = x + Math.round(181 - progress * 140);
    const cartY = y + Math.round(-3 + (1 - progress) * 15);
    ctx.strokeStyle = p.save.flags[ROPE] ? '#cbb784' : '#777086';
    ctx.beginPath();
    ctx.moveTo(x + 6, y - 16);
    ctx.lineTo(cartX + 4, cartY + 4);
    ctx.stroke();
    ctx.fillStyle = '#443347';
    ctx.fillRect(x - 4, y - 16, 24, 30);
    ctx.fillStyle = '#8c7485';
    ctx.fillRect(x - 1, y - 13, 18, 18);
    ctx.fillStyle = '#cfab77';
    ctx.fillRect(x + 4, y - 8, 8, 8);
    const hand = this.travel && !done ? Math.floor(this.travel / 5) % 3 : 0;
    ctx.fillStyle = '#343047';
    ctx.fillRect(x + 6 + hand * 3, y - 12 + hand * 3, 2, 11);
    ctx.fillStyle = '#92756b';
    ctx.fillRect(cartX - 4, cartY + 9, 28, 4);
    ctx.fillStyle = '#5a516b';
    ctx.fillRect(cartX + 2, cartY + 3, 16, 7);
    ctx.fillStyle = '#b05b62';
    ctx.fillRect(cartX + 6, cartY - 5, 8, 10);
    ctx.fillStyle = '#e3ad8a';
    ctx.fillRect(cartX + 9, cartY - 7, 4, 5);
    if (!done && this.travel === 0 && this.near(p)) prompt(p, x + 8, y - 35, 'Поднять дозорного');
  }
}

/** После спасения дозорный находится у печки, а записка закрепляет признание Сафара. */
export class RescueShelter extends Entity {
  announced = false;

  constructor(tx: number, ty: number) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
  }

  private near(p: Play): boolean {
    return Math.hypot(p.player.cx - this.cx, p.player.cy - this.cy) < 42;
  }

  override update(p: Play): void {
    if (!p.save.flags[RELIEF] || p.modal || !this.near(p)) return;
    if (!this.announced) {
      this.announced = true;
      p.toastMsg('Дозорный снимает рукавицы у печки. «Я думал, смена опять не придёт».', '#f8d49c');
    }
    if (!p.input.pressed('up')) return;
    p.input.consume();
    p.modal = new DialogModal([
      { who: 'hero', text: 'В журнале старая записка рукой Сафара: «Я обещал, что на тропе будет свет. Но оставил чароғ на крыше».' },
      { who: 'bobo', text: '«Я боялся занять место учителя. А тот, кого я оставил ждать, не знал, чего я боюсь. Для него я просто не пришёл».' },
      { who: 'hero', text: 'Под запиской новая строка, ещё мокрая: «Дозорный вернулся. Огонь не гасить, пока не придёт смена».' },
    ]);
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const warm = !!p.save.flags[RELIEF];
    ctx.fillStyle = '#4f3b4e';
    ctx.fillRect(x - 53, y - 32, 102, 45);
    ctx.fillStyle = '#272535';
    ctx.fillRect(x - 48, y - 27, 92, 37);
    drawText(ctx, 'СМЕНА', x - 2, y - 26, { align: 'center', color: warm ? '#f4d2a6' : '#aaa3b7', shadow: null });
    ctx.fillStyle = '#68565b';
    ctx.fillRect(x + 16, y - 11, 20, 26);
    ctx.fillStyle = warm ? '#fdb56b' : '#3c374b';
    ctx.fillRect(x + 21, y - 5, 10, 12);
    if (!warm) return;
    ctx.fillStyle = '#924c62';
    ctx.fillRect(x - 24, y - 3, 12, 18);
    ctx.fillStyle = '#d8ad8e';
    ctx.fillRect(x - 25, y - 10, 10, 9);
    ctx.fillStyle = '#645471';
    ctx.fillRect(x - 26, y - 13, 11, 5);
    if (this.near(p)) prompt(p, x + 8, y - 50, 'Прочитать записку Сафара');
  }

  override lights(p: Play): void {
    if (p.save.flags[RELIEF]) p.lightLayer.add(this.x + 25, this.y, 72, '#ffb066', 0.58, 0.09);
  }
}
