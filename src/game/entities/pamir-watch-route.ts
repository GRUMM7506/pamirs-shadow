import { drawStoryProp } from '../../gfx/story-props';
import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { drawText } from '../../gfx/font';
import { WATCH_ROUTE as W } from '../../world/pamir-watch-route';
import { Entity, type HitKind } from '../entity';
import type { Play } from '../play';
import { DialogModal } from '../../ui/dialog';
import { prompt } from './items';
import { pamirCable, pamirPulley } from '../../gfx/pamir-architecture';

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
      const ox = x - this.x;
      const oy = y - this.y;
      const gate = p.ents.find((e) => 'flag' in e && e.flag === W.clear);
      const lift = gate && 'open' in gate && typeof gate.open === 'number' ? gate.open : +!!f[W.clear];
      pamirCable(ctx, ox + 216, oy + 54, ox + 431, oy + 54, 0);
      pamirCable(ctx, ox + 216, oy + 54, x + 12, y + 8 - lift * 128, lift ? 0 : 4);
      pamirCable(ctx, ox + 431, oy + 54, ox + 431, oy + 82 + lift * 103, 0);
      pamirPulley(ctx, ox + 216, oy + 54, lift * 5);
      pamirPulley(ctx, ox + 431, oy + 54, -lift * 5);
      const weightY = oy + 82 + Math.round(lift * 103);
      ctx.fillStyle = '#1d2737';
      ctx.fillRect(ox + 423, weightY, 16, 27);
      ctx.fillStyle = '#657088';
      ctx.fillRect(ox + 425, weightY + 1, 12, 24);
      ctx.fillStyle = '#a5b4c2';
      ctx.fillRect(ox + 425, weightY + 1, 12, 2);
      for (let n = 6; n < 24; n += 7) {
        ctx.fillStyle = '#333e54';
        ctx.fillRect(ox + 425, weightY + n, 12, 2);
      }
      drawStoryProp(ctx, 'icePin', x + 12, y + 10, +!!f[W.clear]);
      if (!f[W.clear] && this.near(p)) drawText(ctx, '↓', x + 12, y - 27, { align: 'center', color: PAPER });
      return;
    }
    if (this.part === 'ledger') {
      drawStoryProp(ctx, 'lantern', x - 22, y + 16, 2 + +!!f[W.call]);
      drawStoryProp(ctx, 'watchDesk', x + 8, y + 16, +!!f[W.call]);
      if (f[W.call])
        drawText(ctx, p.save.flags.pamir_relief_done ? 'СМЕНА В СБОРЕ' : 'ЖДЁМ', x + 8, y - 32, {
          align: 'center', color: TEAL,
        });
      if (!f[W.call] && this.near(p)) prompt(p, x + 9, y - 24, 'Вызвать Мадину по трубе');
      return;
    }
    const ox = x - this.x;
    const oy = y - this.y;
    const ready = !!f[W.ready];
    pamirCable(ctx, x + 8, y + 6, x + 8, oy + 58, ready ? 0 : 7, ready);
    pamirCable(ctx, x + 8, oy + 58, ox + 18, oy + 58, ready ? 0 : 7, ready);
    pamirPulley(ctx, x + 8, oy + 58, ready ? 2 : 0);
    ctx.fillStyle = '#192131';
    ctx.fillRect(x + 19, y - 22, 10, 24);
    ctx.fillStyle = '#58687e';
    ctx.fillRect(x + 20, y - 21, 8, 22);
    ctx.fillStyle = ready ? '#a8cbbb' : '#c6a477';
    ctx.fillRect(x + 21, y - (ready ? 19 : 6), 6, 4);
    drawStoryProp(ctx, 'lever', x + 8, y + 16, +ready);
    if (!f[W.ready] && this.near(p)) prompt(p, x + 8, y - 22, 'Открыть верхний проход');
  }

  override lights(p: Play): void {
    if (this.part === 'ledger' && p.save.flags[W.call])
      p.lightLayer.add(this.x - 22, this.y - 12, 48, PAPER, 0.35, 0.04);
  }
}
