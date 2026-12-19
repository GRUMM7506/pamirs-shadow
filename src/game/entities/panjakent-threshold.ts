import { drawStoryProp } from '../../gfx/story-props';
import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { drawText } from '../../gfx/font';
import { frameIndex, NPC_CX, NPC_FY, npcSprite } from '../../gfx/npcsprites';
import { registerFace, type FaceDef } from '../../gfx/portraits';
import { DialogModal, registerSpeaker } from '../../ui/dialog';
import { THRESHOLD as T } from '../../world/panjakent-threshold';
import { atlas, expedition } from '../../world/expedition-mode';
import { getRoom } from '../../world/world';
import { THRESHOLD_KEEPER as KEEPER, thresholdWitnessLines, thresholdWords } from '../../story/expedition-threshold';
import { Entity } from '../entity';
import type { Play } from '../play';
import { prompt } from './items';

const BRASS = '#ffd3a0';
const OPEN = '#92d5b6';
const FRAMES = 44;
const FACE: FaceDef = {
  skin: '#bd8d70', hair: '#615257', hat: 'tubeteika', hatColor: '#594445',
  hatColor2: '#d4a27a', cloth: '#82716a', cloth2: '#cb9c72', beard: 'short', beardColor: '#9f9286', old: true,
};

export class PanjakentThreshold extends Entity {
  private charge = 0;
  get id(): string | undefined { return this.weight ? undefined : KEEPER; }
  get talking(): boolean | undefined { return this.weight ? undefined : false; }

  constructor(tx: number, ty: number, private readonly weight: boolean) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
    if (!weight) {
      registerSpeaker(KEEPER, 'Смотритель Панджакента', BRASS, 0.86);
      registerFace(KEEPER, FACE, BRASS);
    }
  }

  override update(p: Play): void {
    const f = p.save.flags;
    if (!f['boss:nahang'] && !p.save.bosses.includes('nahang')) return;
    const pl = p.player;
    const lang = expedition && !atlas ? p.game.settings.lang : null;
    const word = lang ? thresholdWords[lang] : null;
    if (this.weight) {
      if (f[T.lifted]) return;
      if (!pl.onGround || Math.abs(pl.cx - this.cx) > 14 || Math.abs(pl.bottom - this.y - TILE) > 2) {
        this.charge = 0;
        return;
      }
      if (++this.charge < FRAMES) return;
      f[T.lifted] = 1;
      p.autosave();
      sound.sfx('gate');
      p.toastMsg(word?.lift ?? 'Дверь поднялась. Смотритель ждёт у порога.', OPEN);
      return;
    }
    if (p.modal || f[T.witnessed] || Math.abs(pl.cx - this.cx) >= 28 || Math.abs(pl.cy - this.cy) >= 25 || !p.input.pressed('up')) return;
    p.input.consume();
    if (!f[T.lifted]) {
      p.toastMsg(word?.before ?? 'Встань на медную педаль наверху. Держи вес, пока дверь не поднимется.', BRASS);
      return;
    }
    p.modal = new DialogModal(lang ? thresholdWitnessLines(lang) : [
      { who: KEEPER, text: 'Мы разворачиваем дверь наружу. Раньше после подъёма ждали, пока писарь пересчитает тех, кто уже вышел. А кто оставался внутри, в это число не попадал.' },
      { who: 'hero', text: 'На Ступенях выше написано: «Покинут без потерь».' },
      { who: KEEPER, text: 'Так было написано и в тот день, когда моя сестра не вышла. С этой стороны я насверлил новые гнёзда. Теперь не придётся ждать отметки, чтобы открыть изнутри.' },
      { who: 'hero', text: 'Оставь защёлку в пазу. Даже если я буду последним, дверь не закрывай.' },
    ], () => {
      f[T.witnessed] = 1;
      p.autosave();
      const hint = word && (getRoom('r_court') ? word.courtFinish : getRoom('r_hall1') ? word.hallFinish : word.finish);
      p.toastMsg(hint ?? 'Дверь закреплена открытой. Возвращайся вправо на Ступени и спускайся в Колонный зал.', OPEN);
    });
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const f = p.save.flags;
    const word = expedition && !atlas ? thresholdWords[p.game.settings.lang] : null;
    const ready = !!f[T.lifted];
    const active = !!f['boss:nahang'] || p.save.bosses.includes('nahang');
    if (this.weight) {
      const fill = ready ? 1 : this.charge / FRAMES;
      const drop = Math.round(fill * 9);
      // Медная тяга идёт от педали к шкиву над дверью; движется под ногами.
      ctx.fillStyle = '#483a39';
      ctx.fillRect(x - 105, y + 16, 113, 3);
      ctx.fillRect(x - 105, y + 16, 3, 25 + drop);
      ctx.fillStyle = '#9f7856';
      ctx.fillRect(x - 105, y + 16, 113, 1);
      ctx.fillRect(x - 105, y + 16, 1, 25 + drop);
      drawStoryProp(ctx, 'pedal', x + 8, y + 16, Math.round(fill * 4));
      if (active && !ready && Math.abs(p.player.cx - this.cx) < 36 && Math.abs(p.player.cy - this.cy) < 37) {
        drawText(ctx, word?.hold ?? 'УДЕРЖИ ВЕСОМ', x + 8, y - 20, { align: 'center', color: BRASS });
        if (this.charge > 0) {
          ctx.fillStyle = '#e2bd7c';
          ctx.fillRect(x - 8, y - 8, Math.round(fill * 30), 1);
        }
      }
      return;
    }
    drawStoryProp(ctx, 'threshold', x + 8, y + 16, +ready + (f[T.witnessed] ? 2 : 0));
    const look = npcSprite(KEEPER, FACE);
    const blink = Number(p.time % 157 >= 151);
    const idle = frameIndex(0, Math.floor(p.time / 28) % 2, blink, 0);
    ctx.save();
    ctx.translate(x + 32, y + 16);
    if (p.player.cx < this.cx + 24) ctx.scale(-1, 1);
    ctx.drawImage(look.frames[idle]!, -NPC_CX, -NPC_FY);
    ctx.restore();
    if (f[T.witnessed]) drawText(ctx, word?.latch ?? 'НЕ ЗАКРЫВАТЬ', x + 6, y - 58, { align: 'center', color: OPEN });
    else if (active && Math.abs(p.player.cx - this.cx) < 28 && Math.abs(p.player.cy - this.cy) < 25)
      prompt(p, x + 8, y - 57, word?.talk ?? 'Поговорить со смотрителем');
  }
}
