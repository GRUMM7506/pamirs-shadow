import { UI_W as VIEW_W } from '../config';
import { sound } from '../audio/sound';
import type { Play } from '../game/play';
import { canChoosePriceEnding, PRICE_ENDINGS, PRICE_FINALE, PRICE_REVEAL, priceEndingReadiness } from '../game/price-ending';
import { drawText, wrapText } from '../gfx/font';
import { navigate } from './frame';
import { drawHints, drawPanel, drawScrim, K, menuItem } from './kit';
import { okOrBack, type Modal } from './modal';

/** Два шага: посмотреть последствия действия, затем явно подтвердить. */
export class FinaleChoice implements Modal {
  done = false;
  selected = 0;
  confirming = false;
  confirmSel = 0;
  age = 0;

  update(p: Play): void {
    if (++this.age < 8) return;
    const input = p.input;
    const act = okOrBack(input, true);
    if (act === 'back') {
      if (this.confirming) this.confirming = false;
      else this.done = true;
      input.consume();
      return;
    }
    if (this.confirming) {
      this.confirmSel = navigate(this.confirmSel, 2, input.pressed('up'), input.pressed('down'));
    } else {
      const next = navigate(this.selected, PRICE_ENDINGS.length, input.pressed('up'), input.pressed('down'));
      if (next !== this.selected) {
        this.selected = next;
        sound.sfx('blip', 1.1, 0.3);
      }
    }
    if (act !== 'ok') return;
    const id = PRICE_ENDINGS[this.selected]!;
    input.consume();
    if (this.confirming && this.confirmSel === 1) {
      this.confirming = false;
      return;
    }
    if (!canChoosePriceEnding(p.save, id)) {
      this.confirming = false;
      sound.sfx('deny');
      return;
    }
    if (!this.confirming) {
      this.confirming = true;
      this.confirmSel = 0;
      this.age = 0;
      return;
    }
    this.done = true;
    p.startEnding(id);
  }

  render(ctx: CanvasRenderingContext2D, p: Play): void {
    drawScrim(ctx, 0.9);
    const id = PRICE_ENDINGS[this.selected]!;
    const option = PRICE_FINALE[id];
    const ready = priceEndingReadiness(p.save);
    drawPanel(ctx, 24, 20, VIEW_W - 48, 220, { title: this.confirming ? option.action + '?' : 'У главной печати' });
    if (!this.confirming) {
      PRICE_REVEAL.forEach((line, i) => drawText(ctx, line, 47, 34 + 12 * i, {
        color: i === 0 ? '#c6b3c9' : '#efe0cf',
      }));
      PRICE_ENDINGS.forEach((key, i) =>
        menuItem(ctx, PRICE_FINALE[key].action, 47, 61 + i * 23, i === this.selected, { barW: VIEW_W - 94, disabled: !canChoosePriceEnding(p.save, key) }),
      );
      const status = 'Песня: ' + ready.lines + '/' + ready.total + '    Свидетельства: ' + (ready.witness ? 'есть' : 'не хватает');
      drawText(ctx, status, 47, 150, { color: ready.ready ? '#b8dcae' : '#c6b3c9' });
      const text = id === 'dawn' && !ready.ready
        ? 'Нужны семь строк и либо девять фресок, либо оба свидетельства: из Зала имён и журнала Ситоры.'
        : option.consequence;
      wrapText(text, VIEW_W - 96).forEach((s, i) => drawText(ctx, s, 47, 170 + i * 11, { color: '#efe0cf' }));
    } else {
      wrapText(option.consequence, VIEW_W - 96).forEach((s, i) => drawText(ctx, s, 47, 80 + i * 12, { color: '#efe0cf' }));
      drawText(ctx, 'Подтверждение сохранит этот финал.', 47, 139, { color: K.sel });
      menuItem(ctx, 'Подтвердить', 47, 163, this.confirmSel === 0, { barW: VIEW_W - 94 });
      menuItem(ctx, 'К решениям', 47, 187, this.confirmSel === 1, { barW: VIEW_W - 94 });
    }
    drawHints(ctx, p.input, [['confirm', this.confirming ? 'Подтвердить' : 'Рассмотреть'], ['back', this.confirming ? 'К решениям' : 'В игру']], 219);
  }
}
