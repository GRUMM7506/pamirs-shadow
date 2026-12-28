import type {Lang} from '../game/settings';

export const CUT_PLAY_TICKS=108;
// All three recordings have three genuine visible steps. Only the central
// recording contains a step before the actor enters the aperture; the third
// contains an extra step after he has left. The render and choice share data.
export const CUT_RECORDINGS=[
  {heroStart:18,heroEnd:94,steps:[35,64,89]},
  {heroStart:45,heroEnd:94,steps:[17,66,85]},
  {heroStart:10,heroEnd:64,steps:[31,50,78]},
] as const;
export const cutHasEarlyStep=(index:number):boolean=>{
  const record=CUT_RECORDINGS[index];
  return !!record&&record.steps.some(step=>step<record.heroStart);
};
export const CUT_WORDS={
  ru:{
    watch:'Смотреть запись',watching:'Досмотреть запись',repeat:'Повторить запись',choose:'Выбрать запись',compare:'Сопоставить записи',
    read:'Осмотреть отпечаток',start:'Три записи. Где след появился раньше героя?',
    watched:'Запись закончилась. Можно посмотреть ещё раз.',
    need:'Сначала досмотри все три записи.',
    selecting:'Какая запись началась с чужого шага? Сравни дорожки.',
    wrong:'В этой записи герой успел появиться. Сравни порядок следов ещё раз.',
    solved:'Лишний шаг остался до появления героя. Внизу проступил его отпечаток.',
    closed:'На нижней рамке пока ничего не различить.',
    cue:'Отпечаток уже был в первом кадре. Свет показывает след, но не того, кто его оставил.',
  },
  tg:{
    watch:'Наворро дидан',watching:'Наворро то охир дидан',repeat:'Наворро боз дидан',choose:'Наворро интихоб кардан',compare:'Наворҳоро муқоиса кардан',
    read:'Ба из нигоҳ кардан',start:'Се навор. Дар кадомаш из пеш аз қаҳрамон пайдо шуд?',
    watched:'Навор ба охир расид. Боз дидан мумкин аст.',
    need:'Аввал ҳар се наворро то охир бин.',
    selecting:'Кадом навор аз қадами бегона сар шуд? Хатҳоро муқоиса кун.',
    wrong:'Дар ин навор қаҳрамон аввал пайдо шуд. Тартиби изҳоро боз муқоиса кун.',
    solved:'Қадами зиёдатӣ пеш аз қаҳрамон буд. Дар поён изи он пайдо шуд.',
    closed:'Ҳоло дар чаҳорчӯбаи поёнӣ чизе намоён нест.',
    cue:'Из аллакай дар кадри аввал буд. Рӯшноӣ изро нишон медиҳад, аммо на касеро, ки онро гузоштааст.',
  },
  en:{
    watch:'Watch recording',watching:'Watch to the end',repeat:'Replay recording',choose:'Choose recording',compare:'Compare recordings',
    read:'Look at the footprint',start:'Three recordings. Which shows a step before the hero appears?',
    watched:'Recording finished. You can watch it again.',
    need:'Watch all three recordings to the end first.',
    selecting:'Which begins with an unseen step? Compare the tracks.',
    wrong:'The hero was already there in this recording. Compare the sequence again.',
    solved:'The extra step came before the hero. Its footprint appeared below.',
    closed:'There is nothing discernible on the lower frame yet.',
    cue:'The footprint was already there in the first shot. Light reveals the mark, not who left it.',
  },
} as const satisfies Readonly<Record<Lang,Record<
  'watch'|'watching'|'repeat'|'choose'|'compare'|'read'|'start'|'watched'|'need'|'selecting'|'wrong'|'solved'|'closed'|'cue',string>>>;
