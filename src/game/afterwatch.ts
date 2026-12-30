import { getLang } from '../ui/i18n';
import { hisorShadowWon } from '../world/hisor-throne-combat';
import { isPriceEnding, type PriceEnding } from './price-ending';
import type { SaveData } from './save';
import type { Lang } from './settings';

export const AFTERWATCH = {
  cloth: 'h_afterwatch_cloth',
  done: 'h_afterwatch_posted',
} as const;

export function canSeeAfterwatch(s: SaveData): boolean {
  // v2 imports may record Shadow in bosses without the later receipt flag.
  // Read the same victory evidence as the throne; never manufacture a flag.
  return isPriceEnding(s.ending) && hisorShadowWon(s);
}

type Words = readonly [ru: string, tg: string, en: string];
const word = (w: Words, lang: Lang) => w[lang === 'tg' ? 1 : lang === 'en' ? 2 : 0];

type View = { mark: Words; request: Words; action: Words; reply: Words; color: string; lit: number };
const views: Record<PriceEnding, View> = {
  duty: {
    color: '#edb76e', lit: 1,
    mark: ['ЗДЕСЬ ЖДУТ СМЕНУ', 'ИН ҶО НАВБАТДОРРО ИНТИЗОРАНД', 'RELIEF EXPECTED'],
    request: [
      'Сафар принял пост. Оставь в верхней раме знак для того, кто придёт ему на смену.',
      'Сафар навбатро қабул кард. Дар чорчӯбаи боло барои навбатдори оянда нишона гузор.',
      'Safar took the watch. Leave a sign in the upper frame for the person who will relieve him.',
    ],
    action: ['Повесить знак сменщика', 'Нишонаи навбатдорро овезон кун', 'Hang the watch sign'],
    reply: [
      'Один огонь горит со стороны тропы. «Когда придёшь, я выйду к тебе сам», — написал Сафар на обороте.',
      'Аз тарафи пайроҳа як чароғ фурӯзон аст. Дар пушташ Сафар навиштааст: «Вақте биёӣ, худам пешвозат мебароям».',
      'A single light faces the trail. Safar wrote on the back: "When you arrive, I shall meet you myself."',
    ],
  },
  defer: {
    color: '#b7a5ba', lit: 0,
    mark: ['ЗОВА НЕТ', 'КАСЕРО НАМЕХОНАНД', 'NO CALL'],
    request: [
      'У Хуршеда створка всё ещё закрыта. Оставь наверху знак без огня, чтобы никто не ждал ответа.',
      'Дарича ҳанӯз баста аст. Дар боло нишонаи беоташ гузор, то касе интизори ҷавоб намонад.',
      'The shutter is still closed. Leave an unlit sign above so nobody waits for an answer.',
    ],
    action: ['Закрыть раму и оставить отметку', 'Чорчӯбаро банду нишона гузор', 'Close the frame and leave a sign'],
    reply: [
      'Я закрыл ставню. На тропе видна надпись, но не огонь. Никто не примет её за обещание, что створка уже открыта.',
      'Даричаро бастам. Аз пайроҳа навишта намоён аст, аммо чароғ намесӯзад. Касе гумон намекунад, ки дарича кушодааст.',
      'I closed the shutter. From the trail the sign is legible without light. Nobody will mistake it for an open shutter.',
    ],
  },
  dawn: {
    color: '#ffda99', lit: 3,
    mark: ['СВЕТ ДЛЯ ТЕХ, КТО ЖДЁТ', 'НУР БАРОИ ИНТИЗОРОН', 'LIGHT FOR THOSE WHO WAIT'],
    request: [
      'Из Переулка плохо видно. Подними знак повыше. Кто захочет услышать, сам откроет своё окно.',
      'Аз Кӯча хуб дида намешавад. Нишонаро болотар бардор. Ҳар кӣ хоҳад, тирезаашро худаш мекушояд.',
      'It is hard to see from the Alley. Raise the sign. Let each household decide whether to open its window.',
    ],
    action: ['Открыть раму к Переулку', 'Чорчӯбаро ба сӯи Кӯча кушо', 'Open the frame towards the Alley'],
    reply: [
      'Три огонька. За воротами ответили два окна. Третье я оставлю в покое.',
      'Се чароғ. Ду тиреза аз паси дарвоза ҷавоб доданд. Сеюмиро ба ҳоли худ мегузорам.',
      'Three lights. Two windows beyond the Gate answered. I\'ll leave the third in peace.',
    ],
  },
};

const copy = {
  guard: ['Страж', 'Посбон', 'Guard'],
  hero: ['Курьер', 'Хаткаш', 'Courier'],
  ask: ['Дай полотно. Хочу сам увидеть, куда дошёл знак.', 'Матоъро деҳ. Мехоҳам худам бинам, ки нишона то куҷо мерасад.', 'Pass me the cloth. I want to see how far the sign reaches.'],
  empty: ['Стол опустел. Знак в верхней раме.', 'Миз холӣ аст. Нишона дар чорчӯбаи боло аст.', 'The table is empty. The sign is in the upper frame.'],
  ascent: ['Полотно у тебя. Поднимись по настилам к верхней раме.', 'Матоъ назди туст. Аз рӯи тахтаҳо ба чорчӯбаи боло баро.', 'You have the cloth. Climb the platforms to the upper frame.'],
  granted: ['Полотно получено. Поднимись к верхней раме.', 'Матоъро гирифтӣ. Ба чорчӯбаи боло баро.', 'Cloth received. Climb to the upper frame.'],
  missing: ['Полотно внизу на столе. Сначала спроси у стража.', 'Матоъ дар поён рӯи миз аст. Аввал аз посбон пурс.', 'The cloth is on the table below. Ask the guard first.'],
  seeTrail: ['Посмотреть на тропу', 'Ба пайроҳа нигар', 'Look towards the trail'],
  seeFrame: ['Осмотреть раму', 'Чорчӯбаро аз назар гузарон', 'Inspect the frame'],
  seeTable: ['Осмотреть стол', 'Мизро аз назар гузарон', 'Inspect the table'],
  askSign: ['Спросить о новом знаке', 'Дар бораи нишонаи нав пурс', 'Ask about the sign'],
  table: ['Подойди к столу стража внизу у Ворот Хисора.', 'Назди Дарвозаи Ҳисор ба мизи посбон дар поён рав.', 'Go to the guard\'s table on the lower level of Hisor Gate.'],
  frame: ['Поднимись по настилам к верхней раме.', 'Аз рӯи тахтаҳо ба чорчӯбаи боло баро.', 'Climb the platforms to the upper frame.'],
  gateTable: ['Вернись к Воротам Хисора, к столу стража внизу.', 'Ба Дарвозаи Ҳисор, назди мизи посбон дар поён баргард.', 'Return to Hisor Gate and the guard\'s table downstairs.'],
  gateFrame: ['Вернись к Воротам Хисора и поднимись к верхней раме.', 'Ба Дарвозаи Ҳисор баргарду ба чорчӯбаи боло баро.', 'Return to Hisor Gate and climb to the upper frame.'],
  finished: ['Знак оставлен. Можно возвращаться в город или исследовать мир.', 'Нишона гузошта шуд. Ба шаҳр баргард ё ҷаҳонро сайр кун.', 'The sign is in place. Return to the city or explore the world.'],
} as const satisfies Record<string, Words>;

export function afterwatchCopy(key: keyof typeof copy, lang: Lang): string {
  return word(copy[key], lang);
}

export function afterwatchView(end: PriceEnding, lang: Lang) {
  const { color, lit, mark, request, action, reply } = views[end];
  return { color, lit, mark: word(mark, lang), request: word(request, lang), action: word(action, lang), reply: word(reply, lang) };
}

export function afterwatchGoal(s: SaveData, here = s.room, lang = getLang()): string | null {
  if (!canSeeAfterwatch(s) || s.flags[AFTERWATCH.done]) return null;
  const carrying = !!s.flags[AFTERWATCH.cloth];
  return afterwatchCopy(here === 'h_gate' ? carrying ? 'frame' : 'table' : carrying ? 'gateFrame' : 'gateTable', lang);
}
