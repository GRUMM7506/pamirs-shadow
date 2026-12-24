import type {Lang} from '../game/settings';
import {UNDER_STAGE_WORDS} from './expedition-under-stage';

/** Empty frame inscription, not a victory record or a new challenge. */
export const FRAME_WORDS={
  ru:{upper:'Осмотреть раму',lower:'Прочесть подпись',
    empty:'Сверху видна пустая рама. Нижняя планка теряется в тени.',
    signed:'Тигран: '+UNDER_STAGE_WORDS.ru.roundLines[0]!},
  tg:{upper:'Ба чаҳорчӯба нигаристан',lower:'Навиштаро хондан',
    empty:'Аз боло чаҳорчӯбаи холӣ менамояд. Тахтаи поёнӣ дар соя мондааст.',
    signed:'Тигран: '+UNDER_STAGE_WORDS.tg.roundLines[0]!},
  en:{upper:'Look at the frame',lower:'Read the signature',
    empty:'From above the frame is empty. Its lower edge disappears in shadow.',
    signed:'Tigran: '+UNDER_STAGE_WORDS.en.roundLines[0]!},
} as const satisfies Readonly<Record<Lang,Record<'upper'|'lower'|'empty'|'signed',string>>>;
