import { SONG, songCount, trueEnding } from './lore';
import type { SaveData } from './save';

export const PRICE_ENDINGS = ['duty', 'defer', 'dawn'] as const;
export type PriceEnding = (typeof PRICE_ENDINGS)[number];

export function isPriceEnding(value: unknown): value is PriceEnding {
  return PRICE_ENDINGS.some((id) => id === value);
}

/** Только новый путь после действительного опыта с печатью. Старые финалы остаются неизменными. */
export function priceEndingPending(s: SaveData): boolean {
  return !s.ending && !!s.flags['boss:shadow'] && !!s.flags.hisor_watch_kept;
}

export function priceEndingReadiness(s: SaveData) {
  const lines = songCount(s);
  const painted = trueEnding(s);
  const testified = !!(s.flags['sogd_public:open'] && s.flags.lake_names_restored);
  const witness = painted || testified;
  return { lines, total: SONG.length, painted, testified, witness, ready: lines === SONG.length && witness };
}

export function canChoosePriceEnding(s: SaveData, id: PriceEnding): boolean {
  return isPriceEnding(id) && priceEndingPending(s) && (id !== 'dawn' || priceEndingReadiness(s).ready);
}

export function isBrightEnding(s: Pick<SaveData, 'ending'>): boolean {
  return s.ending === 'true' || s.ending === 'dawn';
}

/** У главного обода, только после боя. Это объяснение не требует ни одной строки песни. */
export const PRICE_REVEAL = [
  'Сафар: Я думал, ты не хотел отдавать свет.',
  'Хуршед: Без песни свет ломится в каждый дом. Я держал обод.',
] as const;

export const PRICE_FINALE = {
  duty: {
    name: 'Выполненный долг',
    action: 'Передать лампу Сафару',
    consequence: 'Сафар останется на посту. Печать устоит, но память вернётся не ко всем.',
    lines: [
      'Курьер положил чароғ рядом с накладной. «Эту я могу вручить. Остальное решайте вы».',
      'Сафар расписался своим именем. «Я останусь на посту. А когда приду к тебе на чай, смена будет знать, кого ждёт». Хуршед передал ему обод и впервые позволил себе сесть.',
      'В Душанбе чинили пирс и меняли вывески. Некоторые имена так и не вспомнили. У ворот, однако, больше не дежурили в одиночку.',
    ],
  },
  defer: {
    name: 'Ещё одно «потом»',
    action: 'Закрыть створку и уйти',
    consequence: 'Свет останется за печатью. Сегодня никто не сменит Хуршеда.',
    lines: [
      'Курьер убрал руку с лампы. Створка закрылась, и шум за ободом стал похож на снег за окном.',
      '«Я останусь, пока не смогу отпустить его, — сказал Сафар. — Но это снова не смена». Он поставил вторую пиалу перед Хуршедом, не снимая печати.',
      'К утру город работал как прежде. Одни двери открылись, другие так и не узнали, кто стучал. В накладной осталось пустое место.',
    ],
  },
  dawn: {
    name: 'Рассвет',
    action: 'Спеть вместе',
    consequence: 'Песня и свидетельства помогут вернуть память тем, кто готов её принять.',
    lines: [
      'Курьер поставил лампу на камень и начал песню. На последней строке к нему присоединился Сафар: «Ты долго ждал. Иди домой. Я тут».',
      'Хуршед разжал пальцы. Через обод пошли не все голоса сразу, а отдельные, каждый к своему окну. Кто хотел, открыл. Никто не тронул закрытую дверь Дарьиной матери.',
      'На Пирсе стали называть людей по имени. В Хисоре двое пили чай. Впервые за сорок лет пост был не единственным местом, куда мог вернуться Хуршед.',
    ],
  },
} as const;
