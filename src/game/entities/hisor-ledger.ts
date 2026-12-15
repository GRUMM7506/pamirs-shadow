import { drawStoryProp } from '../../gfx/story-props';
import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { drawText } from '../../gfx/font';
import { frameIndex, NPC_CX, NPC_FY, NPC_W, NPC_H, npcDetailFrame, npcSprite } from '../../gfx/npcsprites';
import { DialogModal } from '../../ui/dialog';
import { HISOR_LEDGER as H } from '../../world/hisor-ledger';
import { PAMIR_RETURN } from '../../world/pamir-return';
import { Entity } from '../entity';
import { NPCS } from '../lore';
import type { Play } from '../play';
import { prompt } from './items';

export type LedgerPart = 'duty' | 'receipt' | 'desk';
const PAPER = '#efd1a2';
const TEAL = '#9cddc4';

export class HisorLedger extends Entity {
  get id(): string | undefined { return this.part === 'desk' ? 'guard' : undefined; }
  get talking(): boolean | undefined { return this.part === 'desk' ? false : undefined; }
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
    if (desk) {
      const guard = npcSprite('guard', NPCS.guard!.face);
      const frame = frameIndex(0, Math.floor(p.time / 25) % 2, Number(p.time % 131 >= 125), 0);
      ctx.save();
      ctx.translate(x - 10, y + 16);
      if (p.player.cx < this.x - 10) ctx.scale(-1, 1);
      ctx.drawImage(npcDetailFrame('guard', NPCS.guard!.face, guard, frame), -NPC_CX, -NPC_FY, NPC_W, NPC_H);
      ctx.restore();
    }
    drawStoryProp(ctx, 'ledger', x + 8, y + 16, +complete + (desk ? 4 : this.part === 'receipt' ? 2 : 0));
    if (desk) {
      // Две копии лежат рядом с открытой линией передачи; нет отметки прибытия за другого.
      const papers = [f[H.duty], f[H.receipt]];
      papers.forEach((copied, i) => {
        if (!copied) return;
        const px = x + (i === 0 ? -13 : 23);
        ctx.fillStyle = '#80605a';
        ctx.fillRect(px - 1, y - 3, 9, 7);
        ctx.fillStyle = complete ? TEAL : PAPER;
        ctx.fillRect(px, y - 2, 7, 4);
        ctx.fillStyle = '#8c605a';
        ctx.fillRect(px + 2, y, 4, 1);
      });
      if (complete) drawText(ctx, 'ОГОНЬ ПРИНЯТ', x + 8, y - 38, { color: TEAL, align: 'center' });
    } else {
      drawText(ctx, this.part === 'duty' ? 'ПРИКАЗЫ' : 'ПРИБЫВШИЕ', x + 8, y - 43,
        { color: complete ? TEAL : PAPER, align: 'center' });
    }
    if (this.near(p)) prompt(p, x + 8, y - (desk && complete ? 48 : 30),
      desk ? complete ? 'Открытая строка' : 'Сверить две книги' : this.part === 'duty' ? 'Прочитать приказ' : 'Прочитать свидетельство');
  }

  override lights(p: Play): void {
    if (this.part === 'desk' && p.save.flags[H.done])
      p.lightLayer.add(this.x - 15, this.y - 12, 55, '#ffc077', 0.55);
  }
}
