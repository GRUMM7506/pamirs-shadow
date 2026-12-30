import { getLang } from '../../ui/i18n';
import { reliefShelterCopy } from '../../story/expedition-relief-shelter';
import { atlas,expedition } from '../../world/expedition-mode';
import { isAuthoredReliefShelter } from '../../world/expedition-relief-shelter';
import { isAuthoredReliefLedge, RELIEF_LEDGE_LAYOUT } from '../../world/expedition-relief-ledge';
import {
  isAuthoredReliefWinch, RELIEF_DONE_FLAG, RELIEF_PULL_FRAMES, RELIEF_WINCH_LAYOUT, reliefSledRise,
} from '../../world/expedition-relief-winch';
import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { drawStoryProp } from '../../gfx/story-props';
import { DialogModal } from '../../ui/dialog';
import { Entity } from '../entity';
import type { Play } from '../play';
import { Anchor, prompt } from './items';

const ROPE = 'pamir_rope_set';
const RELIEF = RELIEF_DONE_FLAG;
const PULL_FRAMES = RELIEF_PULL_FRAMES;
const RELIEF_PAPER = '#f5d3a1';
const localWinch = (authored: boolean, ru: string, tg: string, en: string): string => {
  const lang = authored ? getLang() : 'ru';
  return lang === 'tg' ? tg : lang === 'en' ? en : ru;
};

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
  returning = false;

  constructor(tx: number, ty: number) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
  }

  private near(p: Play): boolean {
    return Math.hypot(p.player.cx - this.cx, p.player.cy - this.cy) < 30;
  }

  override update(p: Play): void {
    const authored = !!p.def && isAuthoredReliefWinch(p.def);
    const flags = p.save.flags;
    const done = authored ? (flags[RELIEF] ?? 0) > 0 : !!flags[RELIEF];
    if (done) return;
    const fixed = authored ? (flags[ROPE] ?? 0) > 0 : !!flags[ROPE];
    if (this.returning) {
      this.travel = Math.max(0, this.travel - 2);
      this.returning = this.travel > 0;
      return;
    }
    if (this.travel > 0) {
      if (authored && (!fixed || Math.hypot(p.player.cx - this.cx, p.player.cy - this.cy) > 90)) {
        this.returning = true;
        p.toastMsg(localWinch(true, 'Тормоз опускает салазки. Вернись к вороту, чтобы повторить подъём.',
          'Тормоз чанаро оҳиста поён мефарорад. Барои аз нав бардоштан назди ғарғара баргард.',
          'The brake is lowering the sled. Return to the drum to start the lift again.'), RELIEF_PAPER);
        return;
      }
      if (++this.travel < PULL_FRAMES) return;
      flags[RELIEF] = 1;
      p.autosave();
      sound.sfx('gate');
      const [right,t] = RELIEF_WINCH_LAYOUT.vane;
      const vane = p.def?.rows[t]?.[right] === '.';
      const [shelterX,shelterY]=RELIEF_WINCH_LAYOUT.shelter;
      const shelter=p.def?.rows[shelterY]?.[shelterX]==='.';
      p.toastMsg(authored && !vane
        ? localWinch(true, 'Дозорный на площадке, он в безопасности. К карнизу можно вернуться через нижний люк.',
          'Посбон ба майдонча расид, акнун дар амон аст. Ба лаба аз даричаи поён баргард.',
          'The guard is safe on the deck. The lower hatch leads back to the ledge.')
        : authored && !shelter
          ? localWinch(true, 'Дозорный на площадке. Передай время спасения с выступа справа.',
              'Посбон дар майдонча аст. Вақти наҷотро аз лабаи рост хабар деҳ.',
              'The watchman is safe on the deck. Report the time from the ledge to the right.')
          : localWinch(authored, 'Дозорный на площадке. Он дойдёт до печки. Извести Хисор с выступа справа.',
          'Посбон дар майдонча аст. Ӯ ба назди бухорӣ мерасад. Ба Ҳисор аз лабаи рост хабар деҳ.',
          'The guard is on the deck. He can reach the stove. Signal Hisor from the ledge to the right.'), RELIEF_PAPER);
      return;
    }
    if (p.modal || !this.near(p) || !p.input.pressed('up') || (authored && (!p.player.onGround || p.player.body.vy < 0))) return;
    p.input.consume();
    if (!fixed) {
      p.toastMsg(localWinch(authored, 'Канат провис. Сперва зацепи кольцо на карнизе.',
        'Таноб овезон аст. Аввал ҳалқаи лабаро бо чангак бигир.',
        'The rope hangs slack. Hook the ring out on the ledge first.'), RELIEF_PAPER);
      return;
    }
    this.travel = 1;
    sound.sfx('lever');
    p.toastMsg(localWinch(authored, 'Из метели: «Не бросай. Я держусь».',
      'Аз миёни барф: «Маро напарто. Дошта истодаам».',
      'From the blowing snow: “Don’t let go. I’m holding on.”'), '#c9e3ee');
  }

  /** Pixel floor of the drawn sled, in world coordinates. The saved state and
   * the animation finish at the same tread; before that, progress is local. */
  sledFloor(done: boolean, exactDock = true): number {
    return this.y + 9 - reliefSledRise(done ? PULL_FRAMES : this.travel, exactDock);
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const authored = !!p.def && isAuthoredReliefWinch(p.def);
    const done = authored ? (p.save.flags[RELIEF] ?? 0) > 0 : !!p.save.flags[RELIEF];
    const drumX = x + 8;
    const floor = y + 16;
    const pulleyX = x + 103;
    const pulleyY = y - 134;
    const cartFloor = y - this.y + this.sledFloor(done, authored);
    const fixed = authored ? (p.save.flags[ROPE] ?? 0) > 0 : !!p.save.flags[ROPE];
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
    const [left,t] = RELIEF_WINCH_LAYOUT.shelter;
    if (authored && done && p.def.rows[t]?.[left] !== '.')
      drawStoryProp(ctx, 'shelterGuard', pulleyX + 37, cartFloor);
    if (!done && this.travel === 0 && this.near(p)) prompt(p, drumX, y - 44,
      localWinch(authored, 'Поднять дозорного', 'Посбонро бардор', 'Raise the watchman'));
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
    const authored=expedition&&!atlas&&!p.rush&&p.def&&isAuthoredReliefShelter(p.def);
    if (!p.save.flags[RELIEF] || p.modal || !this.near(p) || (authored&&!p.player.onGround)) return;
    const copy=authored?reliefShelterCopy(getLang()):null;
    if (!this.announced) {
      this.announced = true;
      p.toastMsg(copy?.greeting??'Дозорный снимает рукавицы у печки. «Я думал, смена опять не придёт».', '#f8d49c');
    }
    if (!p.input.pressed('up')) return;
    p.input.consume();
    p.modal = new DialogModal(copy?.note??[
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
    if (this.near(p)) prompt(p, x + 8, y - 52, expedition&&!atlas&&!p.rush&&p.def&&isAuthoredReliefShelter(p.def)
      ? reliefShelterCopy(getLang()).prompt : 'Прочитать записку Сафара');
  }

  override lights(p: Play): void {
    if (p.save.flags[RELIEF]) p.lightLayer.add(this.x + 34, this.y - 3, 95, '#ffb066', 0.66, 0.09);
  }
}
