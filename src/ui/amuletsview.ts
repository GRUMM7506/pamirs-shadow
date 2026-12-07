/** Экран амулетов: надеть/снять (ограниченные слоты). */
import { VIEW_H, VIEW_W } from '../config';
import { drawText, wrapText } from '../gfx/font';
import { sound } from '../audio/sound';
import type { Play } from '../game/play';
import { AMULETS, usedSlots } from '../game/amulets';
import { drawFrame, drawItem, navigate, UI } from './frame';
import type { Modal } from './modal';

export class AmuletView implements Modal {
  done = false;
  sel = 0;
  constructor(readonly back: () => void) {}
  update(p: Play): void {
    const owned = AMULETS.filter((a) => p.save.amulets.includes(a.id));
    if (owned.length === 0) {
      this.back();
      return;
    }
    const inp = p.input;
    this.sel = navigate(this.sel, owned.length, inp.pressed('up'), inp.pressed('down'));
    if (inp.pressed('confirm') || inp.pressed('jump') || inp.pressed('attack')) {
      const a = owned[this.sel]!;
      const eq = p.save.equipped;
      if (eq.includes(a.id)) {
        eq.splice(eq.indexOf(a.id), 1);
        sound.sfx('blip', 0.8);
      } else if (usedSlots(eq) + a.slots <= p.save.slotsMax) {
        eq.push(a.id);
        sound.sfx('equip');
      } else {
        sound.sfx('deny');
        p.toastMsg('Не хватает ячеек. Сними что-нибудь.', '#ff7aa0');
      }
    } else if (inp.pressed('back') || inp.pressed('pause')) {
      p.input.consume();
      this.back();
    }
  }
  render(ctx: CanvasRenderingContext2D, p: Play): void {
    const owned = AMULETS.filter((a) => p.save.amulets.includes(a.id));
    drawFrame(ctx, 40, 24, VIEW_W - 80, VIEW_H - 48, 'Амулеты');
    const used = usedSlots(p.save.equipped);
    drawText(ctx, `Ячейки: ${used}/${p.save.slotsMax}`, VIEW_W - 60, 38, { align: 'right', color: UI.teal });
    for (let i = 0; i < p.save.slotsMax; i++) {
      ctx.fillStyle = i < used ? UI.sel : '#3a2e4a';
      ctx.fillRect(60 + i * 10, 40, 7, 7);
    }
    // длинный список сжимается, чтобы уместиться в рамку
    const step = owned.length > 13 ? 12 : 14;
    owned.forEach((a, i) => {
      const on = p.save.equipped.includes(a.id);
      ctx.fillStyle = a.color;
      ctx.fillRect(62, 60 + i * step, 6, 6);
      drawItem(ctx, `${on ? '● ' : ''}${a.name} (${a.slots})`, 76, 58 + i * step, i === this.sel);
    });
    const a = owned[this.sel];
    if (a) {
      const lines = wrapText(a.desc, 150);
      lines.forEach((l, i) => drawText(ctx, l, 270, 60 + i * 11, { color: UI.text }));
    }
  }
}
