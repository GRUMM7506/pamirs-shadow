import { local } from '../../story/lost-address';
import { HISOR_OPEN_LEDGER_ROOM } from '../../world/expedition-hisor-ledger';
import { HISOR_SEAL_TRIAL_READ } from '../../world/expedition-hisor-seal-test';
import { HISOR_WATCH_CHANGE_KEPT } from '../../world/expedition-hisor-watch-change';
import { drawStoryProp } from '../../gfx/story-props';
import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { drawText } from '../../gfx/font';
import { frameIndex, NPC_CX, NPC_FY, NPC_W, NPC_H, npcDetailFrame, npcSprite } from '../../gfx/npcsprites';
import { HisorLedgerEntry } from '../../ui/hisor-ledger-entry';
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
  constructor(tx: number, ty: number, private readonly part: LedgerPart,private readonly authored=false) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
  }

  private near(p: Play): boolean {
    return Math.abs(this.cx - p.player.cx) < 28 && Math.abs(this.cy - p.player.cy) < 26;
  }

  override update(p: Play): void {
    if (p.modal || !this.near(p) || !p.input.pressed('up')) return;
    if(this.authored&&(!p.player.onGround||p.player.body.vy<0||p.player.state!=='normal'))return;
    const f = p.save.flags;
    p.input.consume();
    if(this.authored){this.readAuthored(p);return;}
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

  private readAuthored(p:Play):void {
    const f=p.save.flags;
    const has=(key:string)=>(f[key]??0)>0;
    if(this.part==='duty'){
      if(!has(H.duty)){f[H.duty]=1;p.autosave();}
      p.toastMsg(local(
        'Книга приказов: «Сменщик назначен». Подпись есть; графа прибытия под сургучом.',
        'Китоби фармонҳо: «Ивазкунанда таъйин шуд». Имзо ҳаст; сутуни омадан зери муҳри мум аст.',
        'Orders: “Relief assigned.” There is a signature; the arrival column is covered by wax.'
      ),PAPER);
      return;
    }
    if(this.part==='receipt'){
      if(!has(H.receipt)){f[H.receipt]=1;p.autosave();}
      p.toastMsg(has(PAMIR_RETURN.sent)?local(
        'После приказа нет подписи прибывшего. На вложении Мадина оставила оба времени.',
        'Баъд аз фармон имзои расида нест. Мадина дар варақаи ҳамроҳ ҳар ду вақтро гузоштааст.',
        'No arrival is signed after the order. Madina kept both times on the enclosed note.'
      ):local(
        'Книга приёма: после приказа нет подписи прибывшего. Никто не принял огонь у дежурного.',
        'Китоби қабул: баъд аз фармон имзои расида нест. Ҳеҷ кас оташро аз навбатдор нагирифт.',
        'Arrivals: no one signed after the order. No one took the fire from the guard.'
      ),PAPER);
      return;
    }
    if(has(H.done)){
      p.toastMsg(local(
        'Книги сверены. Фонарь передан на время спуска, строка постоянной смены открыта.',
        'Китобҳо муқоиса шуданд. Чароғ барои фуромадан дода шуд; сатри навбати доимӣ холӣ монд.',
        'The books agree on one thing: the lamp was lent for the descent. The permanent watch is still unsigned.'
      ),TEAL);
      return;
    }
    if(!has(H.duty)||!has(H.receipt)){
      p.toastMsg(local(
        'Для сверки нужны обе книги. Приказы наверху, книга приёма справа в читальном зале.',
        'Барои муқоиса ҳар ду китоб лозиманд. Фармонҳо боло, китоби қабул дар рости толори хониш аст.',
        'Check both books first: orders upstairs, arrivals to the right in the reading room.'
      ),PAPER);
      return;
    }
    if(!has(HISOR_WATCH_CHANGE_KEPT)){
      p.toastMsg(local(
        'Сафар ещё не принял вспомогательный пост. Не станем расписываться за него.',
        'Сафар ҳанӯз навбати посгоҳи ёрирасонро қабул накардааст. Аз номи ӯ имзо намегузорем.',
        'Safar hasn’t taken the auxiliary watch. We’re not signing his name for him.'
      ),PAPER);
      return;
    }
    if(!has(HISOR_SEAL_TRIAL_READ)){
      p.toastMsg(local(
        'Сначала прочти след у пробного затвора.',
        'Аввал пайро назди оббанди озмоишӣ бихон.',
        'Read the trace at the trial seal first.'
      ),PAPER);
      return;
    }
    if (!p.rush) {
      p.modal = new HisorLedgerEntry(() => {
        if (p.save.flags!==f || p.def.id!==HISOR_OPEN_LEDGER_ROOM || has(H.done) || !has(H.duty) ||
            !has(H.receipt) || !has(HISOR_WATCH_CHANGE_KEPT) || !has(HISOR_SEAL_TRIAL_READ)) return;
        this.witness(p);
      });
    } else this.witness(p);
  }

  private witness(p:Play):void {
    const f=p.save.flags;
    const has=(key:string)=>(f[key]??0)>0;
    p.modal=new DialogModal([
      {who:'guard',text:local(
        'Я ставил огонь у ступени, чтобы сменщик нашёл дверь. Думал, он просто забыл расписаться. Но в книге приёма его нет.',
        'Оташро назди зина мегузоштам, то ивазкунанда дарро ёбад. Гумон доштам, ки имзо карданро фаромӯш кардааст. Аммо дар китоби қабул нест.',
        'I left the fire by the step so the relief could find the door. I thought he’d just forgotten to sign. But he isn’t in the arrivals book.'
      )},
      {who:'hero',text:has(PAMIR_RETURN.sent)?local(
        'На Памире отметка тоже опередила человека. Мадина оставила оба времени, чтобы было видно, сколько он ждал.',
        'Дар Помир ҳам қайд аз одам пеш гузашт. Мадина ҳар ду вақтро монд, то маълум шавад, ки ӯ чӣ қадар интизор шуд.',
        'In Pamir the entry beat the man too. Madina kept both times so we could see how long he waited.'
      ):local(
        'Назначить человека и увидеть, как он принял огонь, не одно и то же.',
        'Таъйин кардани кас ва дидани он ки оташро қабул кард, як чиз нест.',
        'Assigning someone isn’t the same as seeing them take the fire.'
      )},
      {who:'guard',text:local(
        'Вот записка Сафара: «Я держу вспомогательный пост. Фонарь передай на время спуска. За меня строку не заполняй».',
        'Ин номаи Сафар: «Посгоҳи ёрирасонро ман медорам. Чароғро барои фуромадан деҳ. Аз номи ман сатрро пур накун».',
        'Here’s Safar’s note: “I’m holding the auxiliary post. Lend the lamp for the descent. Leave my line blank.”'
      )},
      {who:'guard',text:local(
        'Запишу только то, что видел: «Огонь передан. Время возвращения не известно».',
        'Танҳо он чиро, ки дидам, менависам: «Оташ дода шуд. Вақти бозгашт маълум нест».',
        'I’ll write only what I saw: “The fire was passed. The time of return is unknown.”'
      )},
    ],()=>{
      if(p.save.flags!==f||p.def.id!==HISOR_OPEN_LEDGER_ROOM||has(H.done)||!has(H.duty)||!has(H.receipt)||!has(HISOR_WATCH_CHANGE_KEPT)||!has(HISOR_SEAL_TRIAL_READ))return;
      f[H.done]=1;
      p.autosave();
      sound.sfx('lever');
      p.toastMsg(local(
        'Свидетельство записано. Строку оставили открытой.',
        'Шаҳодат сабт шуд. Сатрро холӣ монданд.',
        'Witnessed. The line was left open.'
      ),TEAL);
    });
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
      if (complete) drawText(ctx,this.authored
        ?local('СТРОКА ОТКРЫТА','САТР ХОЛӢ АСТ','LINE LEFT OPEN'):'ОГОНЬ ПРИНЯТ',
      x + 8, y - 38, { color: TEAL, align: 'center' });
    } else {
      drawText(ctx,this.part==='duty'
        ?this.authored?local('ПРИКАЗЫ','ФАРМОНҲО','ORDERS'):'ПРИКАЗЫ'
        :this.authored?local('ПРИБЫВШИЕ','РАСИДАГОН','ARRIVALS'):'ПРИБЫВШИЕ',x+8,y-43,
        { color: complete ? TEAL : PAPER, align: 'center' });
    }
    if (this.near(p)) prompt(p,x+8,y-(desk&&complete?48:30),this.authored
      ?desk?complete?local('Открытая строка','Сатри холӣ','Open line'):local('Сверить книги','Китобҳоро муқоиса кун','Compare the books')
        :this.part==='duty'?local('Прочитать приказ','Фармонро бихон','Read the order'):local('Прочитать книгу приёма','Китоби қабулро бихон','Read the arrivals book')
      :desk?complete?'Открытая строка':'Сверить две книги':this.part==='duty'?'Прочитать приказ':'Прочитать свидетельство');
  }

  override lights(p: Play): void {
    if (this.part === 'desk' && p.save.flags[H.done])
      p.lightLayer.add(this.x - 15, this.y - 12, 55, '#ffc077', 0.55);
  }
}
