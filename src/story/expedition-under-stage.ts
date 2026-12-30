import type {SaveData} from '../game/save';
import type {Lang} from '../game/settings';

export const UNDER_STAGE_WIN='boss:tigran';

/** The old list is a real victory record; the false ending and overtime conversation are not. */
export function underStageWon(s:Pick<SaveData,'flags'|'bosses'>):boolean {
  const receipt=s.flags[UNDER_STAGE_WIN];
  return typeof receipt==='number'&&Number.isFinite(receipt)&&receipt>0||s.bosses.includes('tigran');
}

type Voice=readonly ['tigran'|'hero',string];
interface StageWords {
  challenge:string;
  challengeTouch:string;
  roundNames:readonly string[];
  roundLines:readonly string[];
  first:readonly Voice[];
  again:readonly Voice[];
  victory:string;
  interlude:string;
}

export const UNDER_STAGE_WORDS:Record<Lang,StageWords>={
  ru:{
    challenge:'Принять вызов',
    challengeTouch:'Стик вверх: принять вызов',
    roundNames:['Раунд первый','Раунд второй','Раунд третий','Овертайм'],
    roundLines:['Свет гаснет не сразу. Сначала — в глазах.','Я строил из слов. Ты пришёл с фонарём.','Ниже карты нет дна. Есть только я.','Слова кончились. Остался счёт.'],
    first:[
      ['tigran','Три раунда. Ты слушал лучше, чем те, кто хлопал.'],
      ['tigran','Думаешь, я упал? Я поклонился. Это разные вещи.'],
      ['hero','Мне нечего тебе доставить. Я просто провалился.'],
      ['tigran','Сюда все просто проваливаются. Остаются не все.'],
      ['tigran','Слова я потратил. Остался мяч. Он не рифмуется — он попадает.'],
      ['tigran','Овертайм.'],
    ],
    again:[['tigran','Снова ты. Тогда без предисловий.'],['tigran','Овертайм.']],
    victory:'Занавес',
    interlude:'Поклон',
  },
  tg:{
    challenge:'Қабул кардани даъват',
    challengeTouch:'Фишанг боло: даъватро қабул кун',
    roundNames:['Даври якум','Даври дуюм','Даври сеюм','Вақти изофӣ'],
    roundLines:['Рӯшноӣ якбора хомӯш намешавад. Аввал дар чашм.','Ман аз сухан сохтам. Ту бо чароғ омадӣ.','Зери харита қаъре нест. Танҳо ман ҳастам.','Сухан тамом шуд. Ҳисоб монд.'],
    first:[
      ['tigran','Се давр. Ту аз кафкӯбҳо беҳтар гӯш додӣ.'],
      ['tigran','Гумон кардӣ, ки афтодам? Ман таъзим кардам. Ин ду чизи дигар аст.'],
      ['hero','Бароят чизе наовардаам. Фақат ба ин ҷо афтодам.'],
      ['tigran','Ҳама ба ин ҷо меафтанд. На ҳама мемонанд.'],
      ['tigran','Суханам тамом шуд. Тӯб монд. Қофия намесозад, ба ҳадаф мерасад.'],
      ['tigran','Вақти изофӣ.'],
    ],
    again:[['tigran','Боз ту. Пас, бе муқаддима.'],['tigran','Вақти изофӣ.']],
    victory:'Пардаи саҳна',
    interlude:'Таъзим',
  },
  en:{
    challenge:'Accept the challenge',
    challengeTouch:'Stick up: accept the challenge',
    roundNames:['Round One','Round Two','Round Three','Overtime'],
    roundLines:['The light does not go out all at once. First it leaves your eyes.','I built with words. You came with a lantern.','Below the map there is no bottom. There is only me.','I am out of words. Only the score remains.'],
    first:[
      ['tigran','Three rounds. You listened better than the ones who clapped.'],
      ['tigran','You thought I fell? I took a bow. Not the same thing.'],
      ['hero','I have nothing to deliver. I just fell down here.'],
      ['tigran','Everyone falls down here. Not everyone stays.'],
      ['tigran','I am out of words. The ball is all I have left. It does not rhyme. It hits.'],
      ['tigran','Overtime.'],
    ],
    again:[['tigran','You again. Then let us skip the introduction.'],['tigran','Overtime.']],
    victory:'Curtain',
    interlude:'A bow',
  },
};
