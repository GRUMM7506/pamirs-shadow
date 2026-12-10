import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { drawText } from '../../gfx/font';
import { Entity } from '../entity';
import type { Play } from '../play';
import { YARD_ADDRESS_FLAG, YARD_ADDRESS_REWARD } from '../quests';
import { prompt } from './items';

const PLATES: Readonly<Record<number, { blue: boolean; pomegranate: boolean }>> = {
  12: { blue: true, pomegranate: false },
  14: { blue: false, pomegranate: true },
  18: { blue: true, pomegranate: true },
};
const YARD_NUMBER = 18;

/** Табличка на складе или место для неё у ворот Ночного двора. */
export class AddressPlate extends Entity {
  constructor(tx: number, ty: number, readonly number: number | null) {
    super();
    this.w = 28;
    this.h = 13;
    this.x = tx * TILE + (TILE - this.w) / 2;
    this.y = (ty + 1) * TILE - 23;
  }

  private near(p: Play): boolean {
    return Math.abs(p.player.cx - this.cx) < 26 && Math.abs(p.player.bottom - this.y - 23) < 12;
  }

  override update(p: Play): void {
    const stage = p.save.flags[YARD_ADDRESS_FLAG] ?? 0;
    if (this.number !== null && stage > 0) return;
    if (p.modal || !p.player.onGround || p.player.state !== 'normal' || !this.near(p) || !p.input.pressed('up')) return;
    p.input.consume();
    if (this.number === null) {
      if (stage === 0) {
        p.toastMsg('У ворот остались только крепления. Табличку ищи на складе.', '#9ae8ff');
        return;
      }
      if (stage === 2) {
        p.toastMsg('Двор у тутовника. Теперь письма носят прямо к воротам.', '#ffd46b');
        return;
      }
      p.save.flags[YARD_ADDRESS_FLAG] = 2;
      p.save.coins += YARD_ADDRESS_REWARD;
      p.toastMsg(`Двор у тутовника снова принимает письма. +${YARD_ADDRESS_REWARD} монет за доставку.`, '#ffd46b');
    } else {
      if (this.number !== YARD_NUMBER) {
        p.toastMsg('Эта табличка для другого двора. Сверь цвет и печать.', '#ffbb92');
        return;
      }
      p.save.flags[YARD_ADDRESS_FLAG] = 1;
      p.toastMsg('Номер восстановлен. Отнеси табличку к воротам Ночного двора.', '#ffd46b');
    }
    sound.sfx('upgrade');
    p.autosave();
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const stage = p.save.flags[YARD_ADDRESS_FLAG] ?? 0;
    const number = this.number ?? (stage === 2 ? YARD_NUMBER : null);
    if (this.number === YARD_NUMBER && stage > 0) return;
    ctx.fillStyle = '#312638';
    ctx.fillRect(x, y, this.w, this.h);
    ctx.fillStyle = '#ab9987';
    ctx.fillRect(x + 2, y + 2, 1, 1);
    ctx.fillRect(x + this.w - 3, y + 2, 1, 1);
    const plate = number === null ? undefined : PLATES[number];
    if (plate) {
      ctx.fillStyle = plate.blue ? '#225997' : '#973f4b';
      ctx.fillRect(x + 3, y + 2, this.w - 6, this.h - 4);
      drawText(ctx, String(number), x + 5, y + 3, { color: '#fff2d1', shadow: null });
      ctx.fillStyle = '#ffd59a';
      ctx.fillRect(x + 21, y + 4, 1, 5);
      ctx.fillRect(x + 19, y + 6, 5, plate.pomegranate ? 3 : 1);
      if (plate.pomegranate) ctx.fillRect(x + 20, y + 9, 3, 1);
    }
    if (!this.near(p)) return;
    if (this.number === null) {
      prompt(p, x + this.w / 2 - 5, y - 2, stage === 1 ? 'Повесить табличку' : stage === 2 ? 'Двор у тутовника' : 'Осмотреть крепления');
    } else if (stage === 0 && plate) {
      prompt(p, x + this.w / 2 - 5, y - 2, `№ ${number} · ${plate.blue ? 'синяя' : 'красная'} · ${plate.pomegranate ? 'гранат' : 'цветок'}`);
    }
  }
}
