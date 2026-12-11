import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { drawText } from '../../gfx/font';
import { drawStoryProp } from '../../gfx/story-props';
import { DialogModal } from '../../ui/dialog';
import { RATING as Q, RATING_REWARD, WHEEL_END_TILE } from '../../world/rafik-rating';
import { Entity } from '../entity';
import type { Play } from '../play';
import { prompt } from './items';
import { registerCast } from './npcs';

export type RatingPart = 'phone' | 'receipt' | 'wheel' | 'route';
const GOLD = '#ffd393';
const TEAL = '#9ee8d7';

function record(p: Play, key: string, line: string): void {
  p.save.flags[key] = 1;
  p.autosave();
  p.toastMsg(line, TEAL);
  sound.sfx('lever');
}

export class RafikRating extends Entity {
  readonly end = WHEEL_END_TILE * TILE + 8;
  constructor(tx: number, ty: number, readonly part: RatingPart, p: Play) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
    if (part === 'phone') void registerCast();
    if (part === 'wheel' && p.save.flags[Q.wheel]) this.x = this.end - this.w / 2;
  }

  private near(p: Play): boolean {
    return Math.hypot(p.player.cx - this.cx, p.player.cy - this.cy) < 30;
  }

  override update(p: Play): void {
    const f = p.save.flags;
    if (this.part === 'wheel') {
      const pl = p.player;
      const limit = f[Q.gate] ? this.end : 16 * TILE - 15;
      // Колесо идёт только по прямой наземной дорожке. Прыжок и рывок позволяют обогнать его, но не толкают.
      const gap = this.cx - pl.cx;
      if (!f[Q.report] || f[Q.wheel] || !pl.onGround || pl.state !== 'normal' || Math.abs(this.cy - pl.cy) >= 13 ||
        p.input.axisX() <= 0 || gap < 0 || gap > 26) return;
      const dx = Math.min(3.6, limit - this.cx, 14 - gap);
      if (dx > 0) this.x += dx;
      if (this.cx >= this.end) record(p, Q.wheel, 'Колесо прошло до конца. Верхний люк открыт. Отнеси фактический маршрут к переговорнику.');
      return;
    }
    if (this.part === 'route' || p.modal || !p.input.pressed('up') || !this.near(p)) return;
    p.input.consume();
    if (this.part === 'receipt') {
      if (!f[Q.quest]) {
        p.toastMsg('Журнал проверок ищи у переговорника в Ночном дворе.', GOLD);
      } else if (!f[Q.report]) {
        record(p, Q.report, 'Отчёт рисует прямой путь. Здесь ступени через разрыв. Измерительное колесо ждёт справа.');
      } else p.toastMsg('Прыжок через разрыв не делает лестницу обычным проходом.', GOLD);
      return;
    }
    if (f[Q.quest] === 2) {
      p.modal = new DialogModal([{ who: 'rafik', text: 'Срок пересчитали. Пять звёзд так и не поставили. Зато утром соседка проехала сама, без моей помощи.' }]);
    } else if (f[Q.wheel]) {
      p.modal = new DialogModal([
        { who: 'hero', text: 'Колесо прошло по нижней дорожке от начала до конца. Это не тот путь, что считает приложение.' },
        { who: 'rafik', text: 'Я понял это ещё вчера. Попросил Нилу спуститься за заказом: если «вручено» у лестницы, успею на пятёрку. Она сказала, что сама не спустится.' },
        { who: 'rafik', text: 'Я черновик трижды удалял. Теперь отправлю: «Ошибся я. Не адрес». И подпишу своим именем. Срок пусть меняют, а не оценку.' },
      ], (scene) => {
        if (scene.save.flags[Q.quest] === 2) return;
        scene.save.coins += RATING_REWARD;
        scene.save.flags[Q.quest] = 2;
        scene.autosave();
        sound.sfx('chest');
        scene.toastMsg('«Пятый рейтинг» завершено. В Ночном дворе вывешен исправленный путь. +' + RATING_REWARD + ' монет.', TEAL);
      });
    } else if (f[Q.quest]) {
      p.toastMsg(f[Q.report] ? 'Рафик: «Провези колесо по низу. Не перепрыгивай то, чего не сможет перепрыгнуть другой».' : 'Рафик: «Под двором сравни старый турникет с тем, что система рисует на карте».', GOLD);
    } else {
      p.modal = new DialogModal([
        { who: 'rafik', text: 'Алло, это Рафик. На Ночной двор приложение даёт четыре минуты: якобы от турникета сплошная дорожка. Я сквозь неё один раз прыгнул. Теперь считает, что так и ходят.' },
        { who: 'rafik', text: 'Хочу написать жалобу, но на табло пока моя фамилия и «сам виноват». Посмотри на турникете, что там записано. Возьми факты, а не мою звёздочку.' },
      ], (scene) => record(scene, Q.quest, 'Справа настил: {down} + {jump}. Под двором найди старый турникет.'));
    }
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const f = p.save.flags;
    const done = f[Q.quest] === 2;
    if (this.part === 'wheel') {
      drawStoryProp(ctx, 'wheelFrame', x + 8, y + 16, +!!f[Q.wheel]);
      ctx.lineWidth = 1;
      ctx.strokeStyle = f[Q.wheel] ? '#85bba9' : '#b5976a';
      for (let i = 0; i < 4; i++) {
        const a = this.x / 10 + i * Math.PI / 2;
        ctx.beginPath();
        ctx.moveTo(x + 8, y + 6);
        ctx.lineTo(x + 8 + Math.cos(a) * 8, y + 6 + Math.sin(a) * 8);
        ctx.stroke();
      }
      if (!f[Q.wheel] && this.near(p)) drawText(ctx, 'ТОЛКАЙ ШАГОМ', x + 8, y - 31, { align: 'center', color: GOLD });
      return;
    }
    if (this.part === 'route' && !done) return;
    if (this.part === 'phone') drawStoryProp(ctx, 'courierPhone', x + 8, y + 16, +done);
    else drawStoryProp(ctx, 'routeRegister', x + 8, y + 16, this.part === 'route' ? 2 : +!!f[Q.report]);
    if (this.part !== 'route' && this.near(p)) prompt(p, x + 7, y - 54, this.part === 'phone' ? 'Позвать Рафика' : 'Сверить с отчётом');
  }

  override lights(p: Play): void {
    if (this.part === 'phone' || this.part === 'route' && p.save.flags[Q.quest] === 2)
      p.lightLayer.add(this.cx, this.cy - 23, 49, p.save.flags[Q.quest] === 2 ? TEAL : GOLD, 0.52);
  }
}
