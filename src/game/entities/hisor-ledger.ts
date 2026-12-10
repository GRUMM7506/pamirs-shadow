import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { drawText } from '../../gfx/font';
import { DialogModal } from '../../ui/dialog';
import { HISOR_LEDGER as H } from '../../world/hisor-ledger';
import { PAMIR_RETURN } from '../../world/pamir-return';
import { Entity } from '../entity';
import type { Play } from '../play';
import { prompt } from './items';

export type LedgerPart = 'duty' | 'receipt' | 'desk';
const PAPER = '#efd1a2';
const INK = '#473748';
const TEAL = '#9cddc4';

export class HisorLedger extends Entity {
  constructor(tx: number, ty: number, private readonly part: LedgerPart) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
  }

  private near(p: Play): boolean {
    return Math.abs(this.cx - p.player.cx) < 28 && Math.abs(this.cy - p.player.cy) < 26;
  }

  override update(p: Play): void {
    if (p.modal || !this.near(p) || !p.input.pressed('up')) return;
    const f = p.save.flags;
    p.input.consume();
    if (this.part === 'duty') {
      if (!f[H.duty]) {
        f[H.duty] = 1;
        p.autosave();
      }
      p.toastMsg('Книга приказов: «Сменщик назначен». Подпись есть. Графу прибытия залили сургучом.', PAPER);
    } else if (this.part === 'receipt') {
      if (!f[H.receipt]) {
        f[H.receipt] = 1;
        p.autosave();
      }
      p.toastMsg(f[PAMIR_RETURN.sent]
        ? 'Копия Мадины: «Время исправлено со слов очевидца». Внизу её подпись и отметка о приёме.'
        : 'Книга прибывших: после приказа нет ни одной подписи. Никто не принял огонь из рук дежурного.', PAPER);
    } else {
      if (f[H.done]) {
        p.toastMsg('Фонарь передан только на время спуска. Строка постоянной смены остаётся открытой.', TEAL);
      } else if (!f[H.duty] || !f[H.receipt]) {
        p.toastMsg('Для сверки нужны обе книги. Приказы на верхней полке, свидетельства у нижней арки.', PAPER);
      } else if (!f.hisor_watch_kept) {
        p.toastMsg('У стола никого. Сафар ещё не принял вспомогательный пост над воротами.', PAPER);
      } else {
        p.modal = new DialogModal([
          { who: 'guard', text: 'По приказу сменщик был назначен. По книге прибывших его так и не было. Я верил той книге, где стояла печать.' },
          { who: 'hero', text: f[PAMIR_RETURN.sent]
            ? 'На Памире печать тоже опередила человека. Мадина оставила обе отметки, чтобы было видно, сколько он ждал.'
            : 'Назначить человека и увидеть, как он взял огонь, не одно и то же. Не ставь вторую отметку за него.' },
          { who: 'bobo', text: 'Оставь строку пустой. Я на посту над стеной. Теперь ты можешь передать курьеру свой фонарь. Только на время спуска. За остальное я отвечу сам.' },
          { who: 'guard', text: 'Так и запишу. «Огонь передан. Время возвращения не известно». Ни одного слова за тебя.' },
        ], () => {
          f[H.done] = 1;
          p.autosave();
          sound.sfx('lever');
          p.toastMsg('Книгу оставили открытой. Вернись вправо в Тёмный зал. Восточная решётка отпущена.', TEAL);
        });
      }
    }
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const f = p.save.flags;
    const desk = this.part === 'desk';
    const complete = !!f[desk ? H.done : this.part === 'duty' ? H.duty : H.receipt];
    ctx.fillStyle = desk ? '#4d333b' : '#5e4650';
    ctx.fillRect(x - 17, y + 3, 51, 14);
    ctx.fillStyle = PAPER;
    ctx.fillRect(x - 10, y - 5, 34, 10);
    ctx.fillRect(x + 6, y - 9, 18, 4);
    ctx.fillStyle = INK;
    ctx.fillRect(x + 6, y - 4, 2, 9);
    ctx.fillRect(x - 6, y - 2, 9, 1);
    ctx.fillStyle = complete ? TEAL : '#aa604c';
    ctx.fillRect(x + 12, y - 3, 8, 2);
    if (desk) {
      ctx.fillStyle = complete ? '#ffd183' : '#996248';
      ctx.fillRect(x - 17, y - 14, 4, 8);
      if (complete) drawText(ctx, 'ОГОНЬ ПРИНЯТ', x + 8, y - 29, { color: TEAL, align: 'center' });
    }
    if (this.near(p)) prompt(p, x + 8, y - (desk && complete ? 48 : 30),
      desk ? 'Сверить две книги' : this.part === 'duty' ? 'Прочитать приказ' : 'Прочитать свидетельство');
  }

  override lights(p: Play): void {
    if (this.part === 'desk' && p.save.flags[H.done])
      p.lightLayer.add(this.x - 15, this.y - 12, 55, '#ffc077', 0.55);
  }
}
