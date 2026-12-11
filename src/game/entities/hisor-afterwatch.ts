import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { drawText } from '../../gfx/font';
import { DialogModal } from '../../ui/dialog';
import { AFTERWATCH as A } from '../afterwatch';
import { Entity } from '../entity';
import type { Play } from '../play';
import { isPriceEnding } from '../price-ending';
import { prompt } from './items';

const PALE = '#f0d39f';
const VIEWS = {
  duty: {
    mark: 'ЗДЕСЬ ЖДУТ СМЕНУ', color: '#edb76e', lit: 1,
    request: 'Бобо остался внизу. Повесь у верхней рамы знак для того, кто придёт ему на смену. Не для всех прохожих, для одного человека.',
    action: 'Повесить знак сменщика',
    reply: 'Один огонь горит со стороны тропы. «Когда придёшь, я выйду к тебе сам», — написал Сафар на обороте.',
  },
  defer: {
    mark: 'ЗОВА НЕТ', color: '#b7a5ba', lit: 0,
    request: 'Внизу поставили вторую пиалу, но створка всё ещё закрыта. Отметь это наверху. Не хочу, чтобы кто-то ждал ответа у тёмной рамы.',
    action: 'Закрыть раму и оставить отметку',
    reply: 'Курьер закрыл ставню. На тропе видно надпись, но не огонь. Никто не примет этот знак за обещание, что створка уже открыта.',
  },
  dawn: {
    mark: 'СВЕТ ДЛЯ ТЕХ, КТО ЖДЁТ', color: '#ffda99', lit: 3,
    request: 'В Переулке просят оставить знак повыше. Кто захочет услышать, откроет своё окно. Кто не захочет, не должен ничего объяснять.',
    action: 'Открыть раму к Переулку',
    reply: 'С этой стороны зажглось три огонька. За воротами ответили два окна; третье осталось закрытым. Курьер не стал ждать, пока откроют и его.',
  },
} as const;

/** A playable coda with no new ending, reward, or unlock. */
export class HisorAfterwatch extends Entity {
  constructor(tx: number, ty: number, private readonly frame: boolean) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
  }

  private near(p: Play): boolean {
    return Math.abs(this.cx - p.player.cx) < 24 && Math.abs(this.cy - p.player.cy) < 24;
  }

  override update(p: Play): void {
    const end = p.save.ending;
    if (!isPriceEnding(end) || p.modal || !this.near(p) || !p.input.pressed('up')) return;
    const f = p.save.flags;
    const view = VIEWS[end];
    p.input.consume();
    if (!this.frame) {
      if (f[A.cloth]) {
        p.toastMsg(f[A.done] ? 'Стол опустел. Знак остаётся в верхней раме.' : 'Поднимись по настилам к раме. Знак у тебя.', PALE);
        return;
      }
      p.modal = new DialogModal([
        { who: 'guard', text: view.request },
        { who: 'hero', text: 'Дай полотно. На этот раз я сам увижу, куда дошёл знак.' },
      ], () => {
        f[A.cloth] = 1;
        p.autosave();
        p.toastMsg('Полотно получено. Поднимись на средний настил под верхней рамой.', PALE);
      });
      return;
    }
    if (!f[A.cloth]) {
      p.toastMsg('Новое полотно внизу на столе. Сначала спроси у стража.', PALE);
      return;
    }
    if (!f[A.done]) {
      f[A.done] = 1;
      p.autosave();
      sound.sfx('lever');
    }
    p.modal = new DialogModal([{ who: 'hero', text: view.reply }]);
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const end = p.save.ending;
    if (!isPriceEnding(end)) return;
    const f = p.save.flags;
    const v = VIEWS[end];
    if (!this.frame) {
      ctx.fillStyle = '#5d3c45';
      ctx.fillRect(x - 14, y + 4, 43, 5);
      ctx.fillRect(x - 9, y + 8, 4, 7);
      ctx.fillRect(x + 20, y + 8, 4, 7);
      if (!f[A.cloth]) {
        ctx.fillStyle = PALE;
        ctx.fillRect(x - 5, y - 4, 25, 8);
        ctx.fillStyle = '#9e514a';
        ctx.fillRect(x - 3, y, 21, 2);
      }
    } else {
      ctx.fillStyle = '#624a54';
      ctx.fillRect(x - 14, y - 25, 44, 29);
      ctx.fillStyle = '#2b2238';
      ctx.fillRect(x - 10, y - 21, 36, 22);
      if (f[A.done]) {
        ctx.fillStyle = end === 'defer' ? '#877184' : '#925a52';
        ctx.fillRect(x - 8, y - 18, end === 'defer' ? 32 : 13, 16);
        ctx.fillStyle = v.color;
        for (let i = 0; i < v.lit; i++)
          ctx.fillRect(x + 9 + i * 5, y - 12 - Math.round(Math.sin(p.roomTime / 9 + i)), 3, 6);
        drawText(ctx, v.mark, x + 7, y - 36, { align: 'center', color: v.color });
      }
    }
    if (this.near(p) && !p.modal)
      prompt(p, x + 8, y - (this.frame ? 49 : 26),
        this.frame ? f[A.done] ? 'Посмотреть на тропу' : f[A.cloth] ? v.action : 'Осмотреть раму'
          : f[A.cloth] ? 'Осмотреть стол' : 'Спросить о новом знаке');
  }

  override lights(p: Play): void {
    const end = p.save.ending;
    if (!this.frame || !p.save.flags[A.done] || !isPriceEnding(end)) return;
    const v = VIEWS[end];
    if (v.lit) p.lightLayer.add(this.x + 11, this.y - 11, v.lit === 1 ? 46 : 77, v.color, 0.5);
  }
}
