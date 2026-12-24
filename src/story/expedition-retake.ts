import type {Lang} from '../game/settings';
// The visible mark goes left slowly, rests, then returns right. The returning
// body has a physical intersection with a real, opposite horizontal dash.
export const RETAKE_CUE={period:144,outStart:8,outEnd:48,backStart:76,backEnd:116} as const;
export const RETAKE_WORDS={
  ru:{read:'Осмотреть отражение',watch:'Осмотреть след',need:'След возвращается. Внизу ещё цела страховочная сетка.',ready:'След разошёлся. Внизу проступило отражение.',closed:'В пустой раме пока только тень.',signed:'Первый дубль был Тиграна. Знакомые три надреза и его подпись.'},
  tg:{read:'Ба инъикос нигаристан',watch:'Ба нишона нигаристан',need:'Нишона бармегардад. Тӯри муҳофизатӣ ҳанӯз солим аст.',ready:'Нишона ҷудо шуд. Дар поён инъикос пайдо шуд.',closed:'Дар чаҳорчӯбаи холӣ ҳоло фақат соя аст.',signed:'Намоиши аввал аз они Тигран буд. Се хатти шинос ва имзои ӯ.'},
  en:{read:'Look at the reflection',watch:'Look at the trace',need:'The trace returns. The safety net below is still intact.',ready:'The trace parted. A reflection appeared below.',closed:'Only shadow in the empty frame, for now.',signed:"The first take was Tigran's. Three familiar cuts and his signature."},
} as const satisfies Readonly<Record<Lang,Record<'read'|'watch'|'need'|'ready'|'closed'|'signed',string>>>;
