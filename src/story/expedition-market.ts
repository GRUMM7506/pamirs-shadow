import type { SaveData } from '../game/save';
import { MEASURE, MEASURE_REWARD } from '../world/market-measure';
import type { Line } from '../ui/dialog';
import { local } from './lost-address';

export const SOGD_MARKET = 'r_market';

type Text = [ru: string, tg: string, en: string];
type Entry = [who: 'zarrina' | 'hero', ...text: Text];
const line = ([who, ru, tg, en]: Entry): Line => ({
  who,
  speakerName: who === 'zarrina' ? local('Заррина', 'Заррина', 'Zarrina') : local('Курьер', 'Паёмрасон', 'Courier'),
  text: local(ru, tg, en),
});

export const marketMeasureRoute = {
  waiting: () => local(
    'Эталон у тебя. Мастерская мер пока закрыта; вернись к этой проверке позже.',
    'Меъёр назди туст. Коргоҳи ченакҳо ҳоло баста аст; баъд ба санҷиш баргард.',
    'You have the standard weight. The Measure Workshop is still closed; come back to this later.',
  ),
  took: () => local(
    'Рыночный эталон получен. Оба замера нужно сделать одной гирей.',
    'Меъёри бозор гирифта шуд. Ҳар ду ченро бо як санги тарозу бисанҷ.',
    'Market standard received. Use the same weight on both pans.',
  ),
  returned: () => local(
    '«Вес слова» завершено. Теперь вес можно проверить у прилавка. +' + MEASURE_REWARD + ' монет.',
    '«Вазни сухан» анҷом ёфт. Акнун вазнро назди пештахта санҷидан мумкин. +' + MEASURE_REWARD + ' танга.',
    '“The Weight of a Word” is complete. Check the scales at the stall. +' + MEASURE_REWARD + ' coins.',
  ),
} as const;

export function marketMeasureStage(save: SaveData): 'done' | 'return' | 'active' | 'no-light' | 'offer' {
  const f = save.flags;
  if (f[MEASURE.quest] === 2) return 'done';
  if (f[MEASURE.verified]) return 'return';
  if (f[MEASURE.quest]) return 'active';
  return save.abilities.includes('light') ? 'offer' : 'no-light';
}

export function marketMeasureScene(stage: 'done' | 'return' | 'no-light' | 'offer', workshopBuilt = false): Line[] {
  const scenes: Record<typeof stage, Entry[]> = {
    'no-light': [
      ['zarrina', 'Под балкой не видно меток. Вернись с чароғом, тогда дам тебе рыночную гирю.',
        'Зери болор аломатҳо наменамоянд. Бо чароғ баргард, он гоҳ санги бозорро медиҳам.',
        'You can’t see the marks under the beam. Come back with your charog and I’ll lend you the market weight.'],
    ],
    offer: [
      ['zarrina', 'Вчера старик вернул полпокупки. Сказал, что учитель его обвесил. Только учителя уже месяц нет. За весами стояла я.',
        'Дирӯз пирамард ними харидашро баргардонд. Гуфт, ки устод кам баркашидааст. Аммо устод як моҳ боз нест. Ман баркашида будам.',
        'An old man brought half his purchase back yesterday. Said my teacher shorted him. My teacher’s been away a month. I was at the scales.'],
      ['hero', 'Может, гиря чужая?', 'Шояд санги тарозу аз они каси дигар аст?', 'Could it be the wrong weight?'],
      ['zarrina', workshopBuilt ? 'Вот наш эталон. Одной гирей проверь обе чаши. Мастерская слева от дневного окна.'
        : 'Вот наш эталон. Одной гирей проверь обе чаши, когда откроют мастерскую. Я подожду старика здесь.',
        workshopBuilt ? 'Ин меъёри мост. Ҳар ду палларо бо як санг бисанҷ. Коргоҳ аз чапи равзана аст.'
          : 'Ин меъёри мост. Вақте коргоҳ кушода шуд, ҳар ду палларо бо як санг бисанҷ. Ман пирамардро ҳамин ҷо интизор мешавам.',
        workshopBuilt ? 'Here’s our standard. Test both pans with this one weight. The workshop is left of the daylight window.'
          : 'Here’s our standard. Test both pans with this one weight when the workshop opens. I’ll wait for the old man here.'],
    ],
    return: [
      ['hero', 'Обе чаши проверил. Гиря верная. Как выбил клин под балкой, стрелка встала посередине.',
        'Ҳар ду палларо санҷидам. Санг дуруст аст. Фонакро баровардам ва ақраба ба миёна омад.',
        'I tested both pans. The weight is right. Once I knocked the wedge out, the needle returned to the middle.'],
      ['zarrina', 'Клин мой. За мной стояла очередь, балка качалась. Я хотела её унять. Не заметила, что теперь она кренится и пустая.',
        'Фонак аз ман буд. Навбат дароз, болор меҷунбид. Хостам онро боздорам. Нафаҳмидам, ки он ҳатто холӣ ба як тараф моил аст.',
        'That was my wedge. There was a queue and the beam kept swinging. I wanted it still. I didn’t see it was tilted even empty.'],
      ['zarrina', 'Оставлю эталон на прилавке. Рядом напишу своё имя. Если весы снова соврут, пусть скажут мне.',
        'Меъёрро рӯи пештахта мемонам. Номамро ҳам менависам. Агар тарозу боз хато кунад, бигзор ба ман гӯянд.',
        'I’ll leave the standard on the stall, with my name beside it. If the scales lie again, they can tell me.'],
    ],
    done: [
      ['zarrina', 'Видишь, покупатель сам меняет чаши местами. Раньше я просила верить на слово.',
        'Мебинӣ, харидор худаш паллаҳоро иваз мекунад. Пештар мегуфтам, ки ба суханам бовар кунад.',
        'See? The customer swaps the pans himself. I used to ask him to take my word for it.'],
    ],
  };
  return scenes[stage].map(line);
}
