import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { DialogModal } from '../../ui/dialog';
import { Entity } from '../entity';
import type { Play } from '../play';
import { Anchor, prompt } from './items';
import { drawPamirWatchman, pamirCable, pamirPulley } from '../../gfx/pamir-architecture';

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
    const set = !!p.save.flags[ROPE];
    const ox = x - this.x;
    const oy = y - this.y;
    pamirCable(ctx, ox + 248, oy + 31, x + 4, y + 4, set ? 0 : 13, set);
    pamirCable(ctx, x + 4, y + 4, set ? ox + 248 : ox + 296, set ? oy + 5 : oy + 201, set ? 0 : 24, set);
    pamirPulley(ctx, ox + 248, oy + 31);
    ctx.fillStyle = '#17202f';
    ctx.fillRect(x - 6, y - 6, 20, 20);
    ctx.strokeStyle = set ? '#9bbcaf' : '#d3b97d';
    ctx.strokeRect(x - 5, y - 5, 18, 18);
    // The latch closes around the ring, independently of halo quality.
    ctx.fillStyle = set ? '#b4c9bf' : '#bfa476';
    ctx.fillRect(x + (set ? 4 : 12), y - 6, 4, 7);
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
    const taut = !!p.save.flags[ROPE];
    const ox = x - this.x;
    const oy = y - this.y;
    // The sled rises from the actual shaft, then comes onto the left landing.
    const cartX = x + Math.round(104 - progress * 62);
    const cartY = y + Math.round(37 - progress * 23);
    pamirCable(ctx, x + 8, y - 13, ox + 248, oy + 98, taut ? 0 : 24, taut);
    pamirCable(ctx, ox + 248, oy + 98, cartX, cartY - 29, taut ? 0 : 30, taut);
    pamirPulley(ctx, ox + 248, oy + 98, progress * Math.PI * 6);
    ctx.fillStyle = '#17202e';
    ctx.fillRect(x - 10, y - 22, 37, 37);
    ctx.fillStyle = '#586275';
    ctx.fillRect(x - 8, y - 20, 33, 30);
    ctx.fillStyle = '#8896a4';
    ctx.fillRect(x - 8, y - 20, 33, 2);
    ctx.fillStyle = '#263348';
    ctx.fillRect(x - 4, y - 16, 25, 24);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? '#aaac97' : '#727e7b';
      ctx.fillRect(x - 2 + i * 4, y - 10, 3, 14);
    }
    pamirPulley(ctx, x + 8, y - 5, progress * Math.PI * 8);
    ctx.fillStyle = '#d4b981';
    const turn = progress * Math.PI * 8;
    ctx.fillRect(x + 7 + Math.round(Math.cos(turn) * 10), y - 7 + Math.round(Math.sin(turn) * 10), 4, 5);
    ctx.fillStyle = '#343d50';
    ctx.fillRect(cartX - 17, cartY - 1, 34, 4);
    ctx.fillStyle = '#ac9a81';
    ctx.fillRect(cartX - 16, cartY - 2, 32, 2);
    ctx.fillStyle = '#606b7a';
    ctx.fillRect(cartX - 15, cartY + 3, 30, 2);
    drawPamirWatchman(ctx, cartX, cartY - 2, p.time, done);
    pamirCable(ctx, cartX, cartY - 29, cartX - 14, cartY - 1);
    pamirCable(ctx, cartX, cartY - 29, cartX + 14, cartY - 1);
    ctx.fillStyle = done ? '#a8c8b7' : taut ? '#e1c28e' : '#6a6a79';
    ctx.fillRect(x + 19, y + 4, 4, 4);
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
    ctx.fillStyle = '#202936';
    ctx.fillRect(x + 20, y - 93, 11, 72);
    ctx.fillStyle = '#566171';
    ctx.fillRect(x + 22, y - 92, 6, 70);
    ctx.fillStyle = '#8a939f';
    ctx.fillRect(x + 22, y - 92, 1, 69);
    for (const yy of [-79, -52]) {
      ctx.fillStyle = '#a39e92';
      ctx.fillRect(x + 20, y + yy, 10, 3);
    }
    ctx.fillStyle = '#171e2c';
    ctx.fillRect(x + 12, y - 29, 29, 43);
    ctx.fillStyle = '#5a5862';
    ctx.fillRect(x + 14, y - 27, 25, 35);
    ctx.fillStyle = '#9a8d80';
    ctx.fillRect(x + 12, y - 29, 29, 3);
    ctx.fillStyle = '#242936';
    ctx.fillRect(x + 18, y - 20, 17, 23);
    ctx.fillStyle = warm ? '#a95f43' : '#34394a';
    ctx.fillRect(x + 20, y - 18, 13, 16);
    if (warm) {
      ctx.fillStyle = '#d59959';
      ctx.fillRect(x + 22, y - 12, 9, 9);
      ctx.fillStyle = '#efd19b';
      ctx.fillRect(x + 25, y - 10 - Math.floor(p.time / 7) % 3, 3, 7);
    }
    ctx.fillStyle = '#aba390';
    ctx.fillRect(x + 34, y - 13, 3, 2);
    ctx.fillStyle = '#454957';
    ctx.fillRect(x + 15, y + 8, 4, 8);
    ctx.fillRect(x + 34, y + 8, 4, 8);
    // The dry paper and empty gloves remain, without giving away the written admission.
    ctx.fillStyle = '#c4b598';
    ctx.fillRect(x - 38, y - 7, 10, 5);
    ctx.fillStyle = '#75695b';
    ctx.fillRect(x - 36, y - 5, 5, 1);
    if (!warm) return;
    drawPamirWatchman(ctx, x - 17, y + 16, p.time, true);
    ctx.fillStyle = '#b9c4c6';
    const breath = Math.floor(p.time / 8) % 9;
    ctx.fillRect(x - 10 + Math.floor(breath / 3), y - 11 - Math.floor(breath / 3), 2, 1);
    if (this.near(p)) prompt(p, x + 8, y - 50, 'Прочитать записку Сафара');
  }

  override lights(p: Play): void {
    if (p.save.flags[RELIEF]) p.lightLayer.add(this.x + 25, this.y, 72, '#ffb066', 0.58, 0.09);
  }
}
