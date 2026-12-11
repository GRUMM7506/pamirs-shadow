import { drawStoryProp } from '../../gfx/story-props';
import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { drawText } from '../../gfx/font';
import { WATCH_ROUTE as W } from '../../world/pamir-watch-route';
import { Entity, type HitKind } from '../entity';
import type { Play } from '../play';
import { DialogModal } from '../../ui/dialog';
import { prompt } from './items';

type WatchPart = 'pin' | 'ledger' | 'handle';
const PAPER = '#ffe6b5';
const TEAL = '#9fe1d0';

export class PamirWatchRoute extends Entity {
  constructor(
    tx: number,
    ty: number,
    readonly part: WatchPart,
  ) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
    if (part === 'pin') {
      this.x -= 4;
      this.y += 6;
      this.w = 24;
      this.h = 10;
      this.hittable = this.solidHit = true;
    }
  }

  private near(p: Play): boolean {
    return Math.abs(this.cx - p.player.cx) < 28 && Math.abs(this.cy - p.player.cy) < 27;
  }

  override onHit(p: Play, _d: number, _dir: number, kind: HitKind): boolean {
    if (this.part !== 'pin' || p.save.flags[W.clear] || kind !== 'pogo' || !p.has('pogo')) return false;
    p.save.flags[W.clear] = 1;
    p.autosave();
    p.toastMsg('Лёд откололся, противовес опустился. Путь к дежурному открыт.', TEAL);
    return true;
  }

  override update(p: Play): void {
    const f = p.save.flags;
    if (this.part === 'pin' || !this.near(p) || !p.input.pressed('up') || p.modal) return;
    if (this.part === 'ledger') {
      if (f[W.call] || !f[W.clear]) return;
      p.input.consume();
      p.modal = new DialogModal(
        [
          {
            who: 'alpinist',
            text: 'Слышишь меня по трубе? В журнале пишут: «Смену закрыть по третьему удару». Три удара уже были. Только рукавицы дозорного всё ещё на крючке.',
          },
          { who: 'hero', text: 'Он бы не ушёл на мороз без них. Кто поставил отметку?' },
          {
            who: 'alpinist',
            text: 'Я. Услышала сигнал, не дождалась ответа. Начальству сдала пустую строку, а людям сказала, что все вернулись.',
          },
          {
            who: 'hero',
            text: 'Открой подъём. Пока я ищу его, оставь моё место в списке пустым. Не по звонку. Пока не увидишь меня.',
          },
        ],
        () => {
          f[W.call] = 1;
          p.autosave();
          p.toastMsg('Мадина ждёт тебя. Подними ручную заслонку над постом.', PAPER);
        },
      );
      return;
    }
    if (f[W.ready]) return;
    p.input.consume();
    if (!f[W.call]) {
      p.toastMsg('Прежде чем открывать верхний проход, поговори с Мадиной у журнала внизу.', PAPER);
      return;
    }
    f[W.ready] = 1;
    p.autosave();
    sound.sfx('lever');
    p.toastMsg('Подъём открыт. Вернись влево на Ветреный уступ и поднимись к святилищу.', TEAL);
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const f = p.save.flags;
    if (this.part === 'pin') {
      drawStoryProp(ctx, 'icePin', x + 12, y + 10, +!!f[W.clear]);
      if (!f[W.clear] && this.near(p)) drawText(ctx, '↓', x + 12, y - 27, { align: 'center', color: PAPER });
      return;
    }
    if (this.part === 'ledger') {
      drawStoryProp(ctx, 'watchDesk', x + 8, y + 16, +!!f[W.call]);
      if (f[W.call])
        drawText(ctx, p.save.flags.pamir_relief_done ? 'СМЕНА В СБОРЕ' : 'ЖДЁМ', x + 8, y - 32, {
          align: 'center', color: TEAL,
        });
      if (!f[W.call] && this.near(p)) prompt(p, x + 9, y - 24, 'Вызвать Мадину по трубе');
      return;
    }
    drawStoryProp(ctx, 'lever', x + 8, y + 16, +!!f[W.ready]);
    if (!f[W.ready] && this.near(p)) prompt(p, x + 8, y - 22, 'Открыть верхний проход');
  }
}
