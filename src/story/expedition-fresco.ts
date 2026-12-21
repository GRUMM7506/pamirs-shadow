import { FRESCO_IDS, type FrescoDef } from '../game/lore';
import type { RoomDef } from '../world/room';
import { local } from './lost-address';

const transcriptions = {
  ruins_hall_a: {
    titleTg: 'Устои чароғсоз', titleEn: 'The Lamp-Maker',
    textTg: 'Усто Вахшувар писарашро, ки бо корвон мерафт, интизор буд. Барои тиреза чароғ рехт ва суруде аз ҳафт сатр сохт, то нур донад киро бихонад.',
    textEn: 'Vakhshuvar the lamp-maker waited for his son to return with the caravan. He cast a charog, a flame for the window, and wrote it a song in seven lines so the light would know whom to call.',
  },
  ruins_hall_b: {
    titleTg: 'Шаби бесуруд', titleEn: 'A Night Without Song',
    textTg: 'Сурудро мисли мерос тақсим карданд: ба яке як сатр, ба дигаре ду сатр. Баъд сатрҳо гум шуданд. Нур ҳамаро даъват кардан гирифт.',
    textEn: 'They divided the song like an inheritance: a line to one, two to another. In time they lost the lines, and the light began to call to anyone at all.',
  },
  caves_glow: {
    titleTg:'Бекасон', titleEn:'The Unclaimed',
    textTg:'Онҳое, ки касе онҳоро интизор набуд, ба поён рафтанду ба як дил ҷамъ шуданд. Бо ҳам дард камтар буд.',
    textEn:'Those no one was waiting for went below and gathered into a single heart. Together, it hurt less.',
  },
} as const;

export function isFrescoPairId(id: string): id is 'ruins_hall_a'|'ruins_hall_b' {
  return id === 'ruins_hall_a' || id === 'ruins_hall_b';
}
export function isExpeditionFrescoId(id:string):id is keyof typeof transcriptions {
  return isFrescoPairId(id)||id==='caves_glow';
}
export function isAuthoredFrescoHall(r: Pick<RoomDef, 'id' | 'x' | 'y' | 'w' | 'h' | 'footprint'>): boolean {
  return r.id === 'r_frescoes' && r.x === -21 && r.y === 3 && r.w === 3 && r.h === 2 &&
    r.footprint?.join('/') === '111/100';
}
export function frescoTranscription(id: string, base: FrescoDef, scoped: boolean): FrescoDef {
  if (!scoped || !isExpeditionFrescoId(id)) return base;
  const t = transcriptions[id];
  return { ...base, title: local(base.title, t.titleTg, t.titleEn), text: local(base.text, t.textTg, t.textEn) };
}

export const frescoPrompt = (have: boolean) => have
  ? local('Рассмотреть', 'Аз нав дидан', 'Look again')
  : local('Изучить фреску', 'Нақши деворро омӯхтан', 'Study the fresco');
export const frescoWindow = (fresh: boolean) => fresh
  ? local('Найдена фреска', 'Нақши деворӣ ёфт шуд', 'Fresco discovered')
  : local('Фреска', 'Нақши деворӣ', 'Fresco');
export const frescoCount = (ids: readonly string[]) => FRESCO_IDS.filter(id => ids.includes(id)).length;
export const frescoProgress = (ids: readonly string[]) => {
  const n = frescoCount(ids), total = FRESCO_IDS.length;
  return local(`Фресок: ${n} из ${total}`, `Нақшҳо: ${n} аз ${total}`, `Frescoes: ${n} of ${total}`);
};
export const frescoUnknown = () => local('— не найдена —', '— ёфт нашудааст —', '— undiscovered —');
export const frescoReadMenu = () => local('Выбор — прочитать', 'Интихоб — хондан', 'Select to read');
export const frescoSearch = () => local('Ищи на стенах старых мест.', 'Дар деворҳои ҷойҳои қадим ҷӯй.', 'Look on the walls of old places.');
export const frescoClose = () => local('Закрыть', 'Пӯшидан', 'Close');
