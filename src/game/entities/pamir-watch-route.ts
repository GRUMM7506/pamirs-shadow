import { ICE_GULLY_ROOM, isAuthoredIceGully } from '../../world/expedition-ice-gully';
import { getRoom } from '../../world/world';
import { drawStoryProp } from '../../gfx/story-props';
import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { drawText } from '../../gfx/font';
import { WATCH_ROUTE as W } from '../../world/pamir-watch-route';
import { Entity, type HitKind } from '../entity';
import type { Play } from '../play';
import { DialogModal } from '../../ui/dialog';
import { getLang } from '../../ui/i18n';
import { isAuthoredWatchBoard } from '../../world/expedition-watch-board';
import { prompt } from './items';

type WatchPart = 'pin' | 'ledger' | 'handle';
const PAPER = '#ffe6b5';
const TEAL = '#9fe1d0';
const expeditionLines = {
  tg: [
    'Аз қубур маро мешунавӣ? Дар дафтар навиштаанд: «Баъди зарбаи сеюм навбатро бандед». Се зарба шуд, вале дастпӯшакҳои посбон ҳоло ҳам дар механд.',
    'Ӯ бе ин дастпӯшакҳо ба сармо намебаромад. Кӣ дар дафтар қайд кард?',
    'Ман. Аломатро шунидам, ҷавобро интизор нашудам. Ба сардорон сатри холиро супурдам, ба мардум гуфтам, ки ҳама баргаштанд.',
    'Роҳи болоро кушо. То ӯро меҷӯям, ҷои маро дар рӯйхат холӣ мон. На аз рӯйи занг. То маро набинӣ.',
  ],
  en: [
    'Can you hear me through the tube? The ledger says to close the watch on the third knock. We heard three. His mittens are still on the peg.',
    'He wouldn’t go out in that cold without them. Who marked him down?',
    'I did. I heard the signal and didn’t wait for an answer. I handed the bosses a blank line and told everyone he was back.',
    'Open the climb. While I look for him, leave my line blank. Not until a ring. Until you see me.',
  ],
} as const;
const say = (authored: boolean, ru: string, tg: string, en: string): string => {
  const lang = authored ? getLang() : 'ru';
  return lang === 'tg' ? tg : lang === 'en' ? en : ru;
};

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
    p.toastMsg(say(!!p.def&&isAuthoredIceGully(p.def), 'Лёд откололся, противовес опустился. Путь к дежурному открыт.',
      'Ях ҷудо шуд, вазна поён фаромад. Роҳ ба посгоҳ боз аст.',
      'The ice broke and the counterweight dropped. The way back to the watch is open.'), TEAL);
    return true;
  }

  override update(p: Play): void {
    const f = p.save.flags;
    if (this.part === 'pin' || !this.near(p) || !p.input.pressed('up') || p.modal) return;
    const authored = isAuthoredWatchBoard(p.def);
    if (authored && !p.player.onGround) return;
    if (this.part === 'ledger') {
      if (f[W.call]) return;
      if (!f[W.clear]) {
        if (authored) {
          p.input.consume();
          p.toastMsg(say(true, 'Труба молчит. Стопор в желобе всё ещё во льду.',
            'Қубур хомӯш аст. Бандаки ҷӯяк ҳанӯз дар ях аст.',
            'The tube is silent. The gully pin is still frozen.'), PAPER);
        }
        return;
      }
      p.input.consume();
      const base = [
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
      ];
      const lang = authored ? getLang() : 'ru';
      const script = lang === 'ru' ? base : base.map((line, i) => ({
        ...line, text: expeditionLines[lang][i] ?? line.text,
        ...(line.who === 'alpinist' ? { speakerName: lang === 'en' ? 'Madina' : 'Мадина' } : {}),
      }));
      p.modal = new DialogModal(script, () => {
        f[W.call] = 1;
        p.autosave();
        p.toastMsg(say(authored, 'Мадина ждёт тебя. Подними ручную заслонку над постом.',
            'Мадина туро интизор аст. Пардаи дастиро дар болои посгоҳ бардор.',
            'Madina will wait. Lift the hand shutter above the post.'), PAPER);
      });
      return;
    }
    if (f[W.ready]) return;
    p.input.consume();
    if (!f[W.call]) {
      p.toastMsg(say(authored, 'Прежде чем открывать верхний проход, поговори с Мадиной у журнала внизу.',
        'Пеш аз кушодани роҳи боло назди дафтар бо Мадина гап зан.',
        'Speak to Madina at the ledger below before opening the upper passage.'), PAPER);
      return;
    }
    f[W.ready] = 1;
    p.autosave();
    sound.sfx('lever');
    const gully=authored ? getRoom(ICE_GULLY_ROOM) : undefined;
    const windLinked=gully?.rows[57]?.startsWith('.') && !!getRoom('p_wind');
    p.toastMsg(authored && !windLinked
      ? say(true, 'Заслонка поднята. Ветреный уступ пока за породой. Вернись на площадку справа.',
        'Пардаро бардоштӣ. Лабаи бодхӯр ҳоло паси санг аст. Ба майдонча ба рост рав.',
        'The shutter is raised. Rock still seals the Windy Ledge. Return to the platform on the right.')
      : say(authored, 'Подъём открыт. Вернись влево на Ветреный уступ и поднимись к святилищу.',
        'Роҳи боло кушода шуд. Аз чап ба лаби бодхӯр баргард ва ба зиёратгоҳ баро.',
        'The climb is open. Return left to the Windy Ledge and climb to the shrine.'), TEAL);
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const f = p.save.flags;
    if (this.part === 'pin') {
      drawStoryProp(ctx, 'icePin', x + 12, y + 10, +!!f[W.clear]);
      if (!f[W.clear] && this.near(p)) drawText(ctx, '↓', x + 12, y - 27, { align: 'center', color: PAPER });
      return;
    }
    const authored = isAuthoredWatchBoard(p.def);
    if (this.part === 'ledger') {
      drawStoryProp(ctx, 'watchDesk', x + 8, y + 16, +!!f[W.call]);
      if (f[W.call])
        drawText(ctx, p.save.flags.pamir_relief_done
          ? say(authored, 'СМЕНА В СБОРЕ', 'ҲАМА ОМАДАНД', 'WATCH COMPLETE')
          : say(authored, 'ЖДЁМ', 'ИНТИЗОРЕМ', 'WAITING'), x + 8, y - 32, {
          align: 'center', color: TEAL,
        });
      if (!f[W.call] && this.near(p)) prompt(p, x + 9, y - 24,
        say(authored, 'Вызвать Мадину по трубе', 'Мадинаро аз қубур ҷеғ зан', 'Call Madina on the tube'));
      return;
    }
    drawStoryProp(ctx, 'lever', x + 8, y + 16, +!!f[W.ready]);
    if (!f[W.ready] && this.near(p)) prompt(p, x + 8, y - 22,
      say(authored, 'Открыть верхний проход', 'Роҳи болоро кушо', 'Open the upper passage'));
  }
}
