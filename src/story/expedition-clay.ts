import type {SaveData} from '../game/save';
import type {Lang} from '../game/settings';

export const CLAY_IMPRINT='r_clay_imprint';

export function clayPositive(v:unknown):boolean{
  return v===true||typeof v==='number'&&Number.isFinite(v)&&v>0;
}

export function clayImprintKnown(s:Pick<SaveData,'flags'>):boolean{
  return clayPositive(s.flags[CLAY_IMPRINT]);
}

export const CLAY_TRACE={
  text:'Под облицовкой старая зарубка. Так гончар отмечал чаши, которые лопнули у печи.',
  textTg:'Зери рӯйпӯш хатти кӯҳнаест. Кулол косаҳои назди кӯра кафидаро ҳамин тавр нишон мекард.',
  textEn:'There is an old notch beneath the facing. The potter marked bowls that cracked by the kiln this way.',
} as const;

export const CLAY_WORDS={
  ru:{turn:'Повернуть матрицу',heat:'В трещине видна кромка. Подержи {light}.',
    done:'На глине проступил узор двух ладоней.',inspect:'Две ладони сходятся по краям чаши.'},
  tg:{turn:'Қолабро гардондан',heat:'Дар тарқиш лаба намудор аст. {light}-ро нигоҳ дор.',
    done:'Дар гил нақши ду кафи даст падид омад.',inspect:'Ду кафи даст дар ду канори коса ба ҳам мерасанд.'},
  en:{turn:'Turn the mold',heat:'The rim shows through the crack. Hold {light}.',
    done:'Two handprints appeared in the clay.',inspect:'Two palms meet at the edges of the bowl.'},
} as const satisfies Readonly<Record<Lang,Record<'turn'|'heat'|'done'|'inspect',string>>>;
