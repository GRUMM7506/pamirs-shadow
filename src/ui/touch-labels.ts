import type {Action} from '../engine/input';
import type {Lang} from '../game/settings';

/** One presentation vocabulary for the touch overlay and contextual key hints.
 * Direction arrows describe the stick. Confirm is a tap on menu/dialog content,
 * not an additional physical button. Actual Pause/Map/Back icons stay unchanged. */
const LABELS={
  ru:{jump:'Прыжок',attack:'Удар',dash:'Рывок',light:'Свет',cast:'Луч',heal:'Вдох',
    map:'Карта',pause:'Пауза',confirm:'Касание',back:'Назад',left:'←',right:'→',up:'↑',down:'↓'},
  tg:{jump:'Ҷаҳиш',attack:'Зарба',dash:'Ҷаст',light:'Нур',cast:'Шуоъ',heal:'Шифо',
    map:'Харита',pause:'Таваққуф',confirm:'Ламс',back:'Бозгашт',left:'←',right:'→',up:'↑',down:'↓'},
  en:{jump:'Jump',attack:'Attack',dash:'Dash',light:'Light',cast:'Beam',heal:'Heal',
    map:'Map',pause:'Pause',confirm:'Tap',back:'Back',left:'←',right:'→',up:'↑',down:'↓'},
} as const satisfies Record<Lang,Record<Action,string>>;

/** Missing/malformed old preferences and lightweight fixtures stay Russian. */
export function touchLocale(value:unknown):Lang{
  return value==='tg'||value==='en'?value:'ru';
}
export function touchLabels(value:unknown):Readonly<Record<Action,string>>{
  return LABELS[touchLocale(value)];
}
