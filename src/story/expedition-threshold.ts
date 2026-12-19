import type { SaveData } from '../game/save';
import type { Lang } from '../game/settings';
import type { Line } from '../ui/dialog';
import { THRESHOLD } from '../world/panjakent-threshold';
import { local } from './lost-address';

export const THRESHOLD_KEEPER = 'panjakent_keeper';
const roles = [
  THRESHOLD_KEEPER, THRESHOLD_KEEPER, 'hero', THRESHOLD_KEEPER, 'hero',
] as const;

const scenes = {
  ru: [
    'Писарь считал только тех, кто уже вышел. Поэтому на табличке у башни и написали: «Покинут без потерь».',
    'Моя сестра осталась внутри. Я стоял вот здесь и ждал отметки, вместо того чтобы открыть дверь.',
    'А теперь её можно открыть изнутри?',
    'Я переставил петли. Сейчас закреплю защёлку, чтобы створку не закусило.',
    'Оставь открытой. Если там ещё кто-то есть, пусть выйдет сам.',
  ],
  tg: [
    'Мирзо танҳо онҳоеро мешумурд, ки берун баромада буданд. Барои ҳамин назди бурҷ навиштанд: «Бе талафот тарк шуд».',
    'Хоҳарам дарун монд. Ман ҳамин ҷо ба ҷойи кушодани дар мунтазири аломати мирзо истодам.',
    'Акнун дарро аз дарун кушодан мумкин?',
    'Ман ҳалқаҳои дарро кӯчондам. Ҳоло маҳкамкунакро устувор мекунам, то дар банд намонад.',
    'Кушода мон. Агар дарун боз касе бошад, бигзор худаш барояд.',
  ],
  en: [
    'The clerk only counted the people who got out. That is why the sign by the tower says “Abandoned without loss.”',
    'My sister was still inside. I stood right here waiting for the clerk’s mark instead of opening the door.',
    'Can someone open it from the inside now?',
    'I moved the hinges. I’ll set the catch so the door won’t jam.',
    'Leave it open. If anyone is still in there, let them walk out on their own.',
  ],
} as const;

export function thresholdWitnessLines(lang: Lang): Line[] {
  return scenes[lang].map((text, i) => {
    const who = roles[i]!;
    return { who, text, speakerName: who === 'hero' ? thresholdWords[lang].courier : thresholdWords[lang].keeper };
  });
}

export const thresholdWords = {
  ru: {
    keeper: 'Смотритель', courier: 'Курьер', lift: 'Створка поднялась. Теперь поговори со смотрителем у двери.',
    before: 'Встань на медную педаль и стой, пока створка не поднимется.',
    finish: 'Защёлка закреплена. Верхняя решётка к Колокольне открыта.',
    hold: 'СТОЙ НА ПЕДАЛИ', latch: 'НЕ ЗАКРЫВАТЬ', talk: 'Поговорить со смотрителем',
  },
  tg: {
    keeper: 'Посбон', courier: 'Паёмрасон', lift: 'Дар боло рафт. Акнун назди дар бо посбон суҳбат кун.',
    before: 'Рӯи педали мисин ист, то дар боло равад.',
    finish: 'Маҳкамкунак устувор шуд. Панҷараи боло ба Зангхона боз аст.',
    hold: 'РӮИ ПЕДАЛ ИСТ', latch: 'НАБАНДЕД', talk: 'Бо посбон суҳбат кун',
  },
  en: {
    keeper: 'Watchkeeper', courier: 'Courier', lift: 'The door is up. Speak to the watchkeeper by the door.',
    before: 'Stand on the copper pedal until the door rises.',
    finish: 'The catch is set. The upper grate to the Bell Chamber is open.',
    hold: 'STAND ON THE PEDAL', latch: 'LEAVE OPEN', talk: 'Speak to the watchkeeper',
  },
} as const;

const yardGoal = (room: string, ru: string, tg: string, en: string) =>
  ({ zone: 'ruins' as const, room, text: local(ru, tg, en) });

export function expeditionThresholdGoal(s: SaveData, room: string | undefined, yardBuilt: boolean, hallBuilt: boolean) {
  if (!yardBuilt) return null;
  if (room === 'r_watch') return yardGoal('r_threshold_yard',
    'Во Двор порога ведёт нижний выход слева. Фреска осталась на верхней галерее.',
    'Ба Ҳавлии остона аз баромади чапи поён рав. Деворнигора дар гузаргоҳи боло аст.',
    'Take the lower left exit to the Threshold Court. The mural is on the upper gallery.');
  if (room !== 'r_threshold_yard') return null;
  const f = s.flags;
  if (!(f['boss:nahang'] > 0 || s.bosses.includes('nahang'))) return yardGoal('r_watch',
    'Противовес ждёт победы над Наҳангом. Вправо можно вернуться в башню.',
    'Санги тарозу пас аз пирӯзӣ бар Наҳанг кор мекунад. Ба бурҷ аз рост баргард.',
    'The counterweight needs Nahang defeated. You can return to the tower on the right.');
  if (!f[THRESHOLD.lifted]) return yardGoal('r_threshold_yard',
    'Встань на медную педаль. Не сходи, пока створка не поднимется.',
    'Рӯи педали мисин ист. То дар боло наравад, поён нафаро.',
    'Stand on the copper pedal. Stay on it until the door rises.');
  if (!f[THRESHOLD.witnessed]) return yardGoal('r_threshold_yard',
    'Створка поднята. Подойди к двери и поговори со смотрителем.',
    'Дар боло рафт. Ба назди дар бираву бо посбон суҳбат кун.',
    'The door is up. Go to the door and speak to the watchkeeper.');
  if (hallBuilt) return null;
  return yardGoal('r_watch',
    'К Колокольне — через верхнюю решётку. В башню — направо. Зал пока закрыт.',
    'Ба Зангхона аз панҷараи боло рав. Бурҷ аз рост аст. Толор ҳоло баста аст.',
    'The upper grate leads to the Bell Chamber. The tower is to the right. The hall is still closed.');
}
