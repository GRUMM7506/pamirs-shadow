import type {SaveData} from '../game/save';
import type {Lang} from '../game/settings';

export const WOOL_CANOPY='a_wool_canopy';

export function woolCanopyDone(s:Pick<SaveData,'flags'>):boolean{return s.flags[WOOL_CANOPY]===1;}

type Key='take'|'wait'|'loom'|'weave'|'stakeAction'|'stake'|'loose'|'collected'|'gathered'|'done'|'already';

export const WOOL_WORDS={
  ru:{take:'Поднять пряжу',wait:'Дождаться затишья',loom:'Осмотреть порванный полог',weave:'Переплести полог',
    stakeAction:'Осмотреть кол',stake:'Кол отмечает край обрыва. Ступени в сухом углу ведут наверх.',
    loose:'Полог сорвало. Два мотка зацепились наверху по ветру, третий сбило к колу внизу.',
    collected:'Моток поднят:',gathered:'Все три мотка собраны. Вернись к раме полога.',
    done:'Полог снова держится. Теперь шерсть под ним не намокнет.',
    already:'Полог натянут. Узлы больше не расходятся.'},
  tg:{take:'Риштаро гирифтан',wait:'То ором шудани бод сабр кардан',loom:'Соябони даридаро дидан',weave:'Соябонро аз нав бофтан',
    stakeAction:'Мехро дидан',stake:'Мех лаби ҷариро нишон медиҳад. Аз зинаҳои кунҷи хушк боло баро.',
    loose:'Бод соябонро кандааст. Ду калоба дар боло дармондаанд, сеюмӣ назди мехи поён афтодааст.',
    collected:'Калоба гирифта шуд:',gathered:'Ҳар се калоба ёфт шуданд. Ба чорчӯбаи соябон баргард.',
    done:'Соябон боз устувор аст. Акнун пашми зери он тар намешавад.',
    already:'Соябон таранг аст. Гиреҳҳо дигар кушода намешаванд.'},
  en:{take:'Pick up the yarn',wait:'Wait for the gust to pass',loom:'Inspect the torn canopy',weave:'Rethread the canopy',
    stakeAction:'Inspect the stake',stake:'The stake marks the drop. The dry steps in the corner take you back up.',
    loose:'The canopy tore loose. Two skeins snagged along the upper walk; the third fell by the stake below.',
    collected:'Skein collected:',gathered:'All three skeins found. Return to the canopy frame.',
    done:'The canopy holds again. The wool beneath it will stay dry.',
    already:'The canopy is taut. Its knots are holding.'},
} as const satisfies Readonly<Record<Lang,Record<Key,string>>>;
