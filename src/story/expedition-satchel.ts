import type {SaveData} from '../game/save';
import type {Lang} from '../game/settings';

export const SATCHEL_FREED='a_satchel_freed';

export function satchelFreed(s:Pick<SaveData,'flags'>):boolean{return s.flags[SATCHEL_FREED]===1;}

export const SATCHEL_WORDS={
  ru:{free:'Освободить сумку',inspect:'Осмотреть сумку',
    freed:'Лямку зашили синей ниткой. Оставлю сумку на полке, где пастух её заметит.',
    note:'Сумка на сухой полке. Синяя нитка на лямке выцвела почти добела.'},
  tg:{free:'Халтаро раҳо кардан',inspect:'Халтаро дидан',
    freed:'Тасмаро бо риштаи кабуд дӯхтаанд. Халтаро рӯи санг мемонам, то чӯпон онро бинад.',
    note:'Халта рӯи санги хушк аст. Риштаи кабуди тасма қариб сафед шудааст.'},
  en:{free:'Free the satchel',inspect:'Look at the satchel',
    freed:"Someone mended the strap with blue thread. I'll leave it where the shepherd can see it.",
    note:'The satchel is on the dry shelf. The blue thread has faded almost white.'},
} as const satisfies Readonly<Record<Lang,Record<'free'|'inspect'|'freed'|'note',string>>>;
