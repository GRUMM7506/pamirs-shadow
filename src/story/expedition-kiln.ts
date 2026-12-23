import type {SaveData} from '../game/save';
import type {Lang} from '../game/settings';

export const KILN_STAMP='r_kiln_fired_stamp';

export function kilnStampKnown(s:Pick<SaveData,'flags'>):boolean{return s.flags[KILN_STAMP]===1;}

type Key='gong'|'cancel'|'stamp'|'first'|'intermission'|'second'|'abort'|'earned'|'read';

export const KILN_WORDS={
  ru:{gong:'Ударить в гонг',cancel:'Опустить рычаг отмены',stamp:'Рассмотреть клеймо',
    first:'1/2. В темноте следи за движением у самого пола.',
    intermission:'Утихло. Есть время отдышаться, пока зажигаются лампы.',
    second:'2/2. При лампах виден жук. Он стреляет низко.',
    abort:'Проба остановлена. Гонг начнёт её заново.',
    earned:'Обе волны стихли. У гонга можно рассмотреть обожжённое клеймо.',
    read:'На клейме сумки короткий оттиск: «Тем, кто донёс глину целой».'},
  tg:{gong:'Ба гонг задан',cancel:'Фишанги қатъро поён кардан',stamp:'Муҳрро дидан',
    first:'1/2. Дар торикӣ ба ҳаракати рӯи фарш нигоҳ кун.',
    intermission:'Ором шуд. То фурӯзон шудани чароғҳо дам гир.',
    second:'2/2. Дар рӯшноӣ гамбуск намоён аст. Тираш аз поён мегузарад.',
    abort:'Озмоиш қатъ шуд. Бо зарби гонг аз нав сар мешавад.',
    earned:'Ҳар ду мавҷ ором шуданд. Муҳри пухтаро назди гонг бин.',
    read:'Дар муҳри халта навиштааст: «Ба касоне, ки гилро солим расонданд».'},
  en:{gong:'Strike the gong',cancel:'Lower the stop lever',stamp:'Inspect the stamp',
    first:'1/2. In the dark, watch for movement close to the floor.',
    intermission:'Quiet for a moment. Catch your breath while the lamps come on.',
    second:'2/2. In the lamplight, the beetle is visible. Its bolt stays low.',
    abort:'Trial stopped. Strike the gong to start over.',
    earned:'Both waves have passed. Inspect the fired stamp by the gong.',
    read:'The bag stamp reads: "For those who brought the clay home whole."'},
} as const satisfies Readonly<Record<Lang,Record<Key,string>>>;
