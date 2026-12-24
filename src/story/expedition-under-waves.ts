import type {SaveData} from '../game/save';
import type {Lang} from '../game/settings';
import {UNDER_WAVES_ROOM} from '../world/under-waves-route';

export const UNDER_WAVES_COMPLETED='x_waves_completed';
export function underWavesCompleted(s:Pick<SaveData,'flags'|'visited'>):boolean{
  return s.flags[UNDER_WAVES_COMPLETED]===1&&Array.isArray(s.visited)&&s.visited.includes(UNDER_WAVES_ROOM);
}
export const UNDER_WAVES_TIMING={warning:72,replay:[42,54,66],lungeTell:32,lungeTicks:16,recover:30} as const;
export const UNDER_WAVES_WORDS={
  ru:{start:'Начать показ',cancel:'Прервать показ',again:'Повторить показ',
    first:'Один силуэт. Покажу ему движение.',second:'Два силуэта. Они повторяют прыжок с задержкой.',third:'Три силуэта. Последний дубль.',
    abort:'Хлопушка закрыта. Показ можно начать заново.',done:'Последняя тень замерла. Одно место в зале больше не пустует.'},
  tg:{start:'Оғози намоиш',cancel:'Қатъи намоиш',again:'Такрори намоиш',
    first:'Як силуэт. Ба ӯ ҳаракат нишон медиҳам.',second:'Ду силуэт. Онҳо ҷаҳишро бо таъхир такрор мекунанд.',third:'Се силуэт. Намоиши охирин.',
    abort:'Тахтача баста шуд. Намоишро аз нав сар кардан мумкин.',done:'Сояи охирин ором шуд. Як ҷойи толор дигар холӣ нест.'},
  en:{start:'Start the show',cancel:'Stop the show',again:'Repeat the show',
    first:'One shadow. I will show it a movement.',second:'Two shadows. They repeat a jump after a delay.',third:'Three shadows. The final take.',
    abort:'The clapper is shut. The show can begin again.',done:'The last shadow grew still. One seat is no longer empty.'},
} as const satisfies Readonly<Record<Lang,Record<'start'|'cancel'|'again'|'first'|'second'|'third'|'abort'|'done',string>>>;
