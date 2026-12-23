import type {SaveData} from '../game/save';
import type {Lang} from '../game/settings';

export const WAVES_PATTERN='t_waves_belt_pattern';

export function wavesPatternKnown(s:Pick<SaveData,'flags'>):boolean{
  const v:unknown=s.flags[WAVES_PATTERN];
  return v===true||typeof v==='number'&&Number.isFinite(v)&&v>0;
}

export const WAVES_WORDS={
  ru:{gong:'Ударить в гонг',rope:'Потянуть белый канат',
    first:'1/2. Движение у западного берега.',
    second:'2/2. Теперь движение с восточного берега.',
    abort:'Проба остановлена. Гонг начнёт её заново.',
    done:'Оба берега тихи. На стойке виден узор ремня.',
    pattern:'Узор ремня: две волны сходятся у одной петли.'},
  tg:{gong:'Ба гонг задан',rope:'Таноби сафедро кашидан',
    first:'1/2. Дар соҳили ғарбӣ ҳаракат сар шуд.',
    second:'2/2. Акнун ҳаракат аз соҳили шарқӣ сар шуд.',
    abort:'Озмоиш қатъ шуд. Бо садои гонг аз нав сар мешавад.',
    done:'Ҳар ду соҳил ороманд. Нақши тасма дар поя намудор аст.',
    pattern:'Нақши тасма: ду мавҷ назди як ҳалқа ба ҳам мерасанд.'},
  en:{gong:'Strike the gong',rope:'Pull the white rope',
    first:'1/2. Movement on the west bank.',
    second:'2/2. Movement on the east bank.',
    abort:'Trial stopped. Strike the gong to start over.',
    done:'Both banks are quiet. The belt pattern is visible on the stand.',
    pattern:'Belt pattern: two waves meet at one loop.'},
} as const satisfies Readonly<Record<Lang,Record<'gong'|'rope'|'first'|'second'|'abort'|'done'|'pattern',string>>>;
