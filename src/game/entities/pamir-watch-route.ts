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
      ctx.fillStyle = '#55464b';
      ctx.fillRect(x - 3, y + 5, 30, 5);
      ctx.fillStyle = f[W.clear] ? TEAL : '#95c5eb';
      ctx.fillRect(x + 1, y + (f[W.clear] ? 6 : 0), 23, f[W.clear] ? 2 : 7);
      if (!f[W.clear]) {
        ctx.fillStyle = '#d7f6ff';
        ctx.fillRect(x + 4, y - 2, 13, 2);
        if (this.near(p)) drawText(ctx, '↓', x + 12, y - 27, { align: 'center', color: PAPER });
      }
      return;
    }
    if (this.part === 'ledger') {
      ctx.strokeStyle = '#a77557';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x + 10, y - 13);
      ctx.lineTo(x + 18, y - 26);
      ctx.lineTo(x + 18, y - 68);
      ctx.lineTo(x - 37, y - 68);
      ctx.stroke();
      ctx.fillStyle = '#d19e65';
      ctx.fillRect(x + 5, y - 15, 11, 5);
      ctx.fillStyle = '#4a3843';
      ctx.fillRect(x - 10, y + 5, 36, 11);
      ctx.fillStyle = '#b7997c';
      ctx.fillRect(x - 3, y + 2, 25, 6);
      ctx.fillStyle = f[W.call] ? TEAL : PAPER;
      ctx.fillRect(x + (f[W.call] ? 3 : -3), y + 1, f[W.call] ? 12 : 24, 3);
      if (f[W.call])
        drawText(ctx, p.save.flags.pamir_relief_done ? 'СМЕНА В СБОРЕ' : 'ЖДЁМ', x + 8, y - 32, {
          align: 'center',
          color: TEAL,
        });
      if (!f[W.call] && this.near(p)) prompt(p, x + 9, y - 24, 'Вызвать Мадину по трубе');
      return;
    }
    ctx.fillStyle = '#3b4350';
    ctx.fillRect(x - 7, y - 12, 29, 24);
    ctx.strokeStyle = f[W.ready] ? TEAL : PAPER;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 7);
    ctx.lineTo(x + (f[W.ready] ? 15 : 0), y - 7);
    ctx.stroke();
    if (!f[W.ready] && this.near(p)) prompt(p, x + 8, y - 22, 'Открыть верхний проход');
  }
}
