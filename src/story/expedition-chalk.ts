import type {Lang} from '../game/settings';
export const CHALK_CUE={period:120,first:12,firstEnd:30,second:66,secondEnd:84,quietMin:36} as const;
export const CHALK_WORDS={
  ru:{observe:'Наблюдать за мелом',choose:'Проверить настил',read:'Осмотреть контур',
    wait:'На мелу остаётся первый шаг. Дождусь повторения.',ready:'Второй след проступил. Теперь видна разница.',
    need:'Сначала постою у меловой метки между шагами.',noisy:'Этот настил отозвался снова. Вернусь к метке.',
    silent:'Здесь ответного шага нет. За кулисой проступил старый контур сцены.',contour:'Старый контур: пустая рама над низкой площадкой.'},
  tg:{observe:'Ба нишонаи бӯр нигоҳ кардан',choose:'Тахтаҳоро санҷидан',read:'Ба нақш нигаристан',
    wait:'Аз қадами аввал дар бӯр нишона мемонад. Такрорро интизор мешавам.',ready:'Нишонаи дуюм пайдо шуд. Акнун фарқашон намоён аст.',
    need:'Аввал назди нишонаи бӯр байни қадамҳо меистам.',noisy:'Ин тахтаҳо боз садо доданд. Ба нишона бармегардам.',
    silent:'Дар ин ҷо қадами ҷавобӣ нест. Паси парда нақши кӯҳнаи саҳна пайдо шуд.',contour:'Нақши кӯҳна: чаҳорчӯбаи холӣ болои суфаи паст.'},
  en:{observe:'Watch the chalk',choose:'Test the boards',read:'Look at the outline',
    wait:'The chalk keeps the first step. I will wait for the repeat.',ready:'The second trace appeared. Now the difference is visible.',
    need:'First I should stand by the chalk between steps.',noisy:'These boards answered again. Back to the chalk mark.',
    silent:'No answering step here. The old stage outline appears behind the curtain.',contour:'The old outline: an empty frame above a low platform.'},
} as const satisfies Readonly<Record<Lang,Record<'observe'|'choose'|'read'|'wait'|'ready'|'need'|'noisy'|'silent'|'contour',string>>>;
