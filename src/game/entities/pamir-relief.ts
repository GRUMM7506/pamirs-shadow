import { getLang } from '../../ui/i18n';
import { isAuthoredReliefLedge, RELIEF_LEDGE_LAYOUT } from '../../world/expedition-relief-ledge';
import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { drawStoryProp } from '../../gfx/story-props';
import { DialogModal } from '../../ui/dialog';
import { Entity } from '../entity';
import type { Play } from '../play';
import { Anchor, prompt } from './items';

const ROPE = 'pamir_rope_set';
const RELIEF = 'pamir_relief_done';
const PULL_FRAMES = 84;

function cable(ctx: CanvasRenderingContext2D, x: number, y: number, toX: number, toY: number, sag: number): void {
  ctx.strokeStyle = sag ? '#99867d' : '#e6c596';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo((x + toX) / 2, (y + toY) / 2 + sag, toX, toY);
  ctx.stroke();
  ctx.lineWidth = 1;
}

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
    const [left,right,y]=RELIEF_LEDGE_LAYOUT.windlass;
    const authored=p.def&&isAuthoredReliefLedge(p.def);
    const open=authored&&p.def.rows[y]?.slice(left,right+1)==='.'.repeat(right-left+1);
    const copy=authored?({
      ru:open?'Страховка закреплена. К лебёдке — через верхний люк.':'Страховка закреплена. Верхний люк к лебёдке пока в породе.',
      tg:open?'Таноб маҳкам шуд. Ба ғарғара аз даричаи боло рав.':'Таноб маҳкам шуд. Даричаи болои ғарғара ҳоло дар санг аст.',
      en:open?'The safety line is secured. Take the roof hatch to the winch.':'The safety line is secured. Rock still seals the hatch to the winch.',
    })[getLang()]:'Страховка защёлкнулась. Теперь наверх, к лебёдке.';
    p.toastMsg(copy,'#ffe0a2');
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const fixed = !!p.save.flags[ROPE];
    cable(ctx, x + 4, y + 4, x + 118, y - 23, fixed ? 0 : 64);
    cable(ctx, x + 4, y + 4, x - 9, y - 48, fixed ? 0 : 25);
    ctx.strokeStyle = fixed ? '#9fd4b8' : '#e0b46e';
    ctx.strokeRect(x - 3, y - 3, 14, 14);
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
    const travel = done ? 1 : this.travel / PULL_FRAMES;
    const progress = travel * travel * (3 - 2 * travel);
    const drumX = x + 8;
    const floor = y + 16;
    const pulleyX = x + 103;
    const pulleyY = y - 134;
    const cartFloor = floor - 7 - Math.round(progress * 89);
    const fixed = !!p.save.flags[ROPE];
    cable(ctx, drumX + 11, floor - 32, pulleyX, pulleyY, fixed ? 0 : 38);
    cable(ctx, pulleyX, pulleyY, pulleyX - 3, cartFloor - 27, fixed ? 0 : 34);
    drawStoryProp(ctx, 'rescueDrum', drumX, floor);
    const arm = this.travel / 3;
    ctx.strokeStyle = '#d7b78a';
    ctx.beginPath();
    ctx.moveTo(drumX - 12, floor - 27);
    ctx.lineTo(drumX - 12 + Math.round(Math.cos(arm) * 9), floor - 27 + Math.round(Math.sin(arm) * 9));
    ctx.stroke();
    drawStoryProp(ctx, 'rescueSled', pulleyX - 3, cartFloor, done ? 0 : 1);
    if (!done && this.travel === 0 && this.near(p)) prompt(p, drumX, y - 44, 'Поднять дозорного');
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
    const floor = y + 16;
    drawStoryProp(ctx, 'shelterStove', x + 34, floor, +warm);
    if (!warm) return;
    drawStoryProp(ctx, 'shelterGuard', x - 10, floor);
    if (this.near(p)) prompt(p, x + 8, y - 52, 'Прочитать записку Сафара');
  }

  override lights(p: Play): void {
    if (p.save.flags[RELIEF]) p.lightLayer.add(this.x + 34, this.y - 3, 95, '#ffb066', 0.66, 0.09);
  }
}
