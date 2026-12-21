import type {Talk} from '../game/lore';
import type {Lang} from '../game/settings';

export const PAMIR_ROAD_SIGNS={
  tower:{
    text:'За восточной аркой — Памирский тракт. Проход требует двойного прыжка.',
    textTg:'Паси тоқрави шарқӣ роҳи Помир аст. Барои гузаштан ҷаҳиши дубора лозим.',
    textEn:'The Pamir Tract lies beyond the east arch. The crossing requires Double Jump.',
  },
  kishlak:{
    text:'Тракт на востоке, за высоким порогом. К самовару поднимайся по настилам.',
    textTg:'Роҳи Помир дар шарқ, паси остонаи баланд аст. Ба самовор аз тахтаҳо боло баро.',
    textEn:'The Tract is east, beyond the high threshold. Take the boards up to the samovar.',
  },
  truck:{
    text:'У машины нет двери. Ветер заметает старую колею.',
    textTg:'Мошин дар надорад. Шамол пайи чархҳоро бо барф мепӯшонад.',
    textEn:'A door is missing. Wind fills the old ruts with snow.',
  },
  road:{
    text:'Назад — Старая башня. По верхним настилам — в Мургаб.',
    textTg:'Роҳи бозгашт ба Бурҷи кӯҳна. Тахтаҳои боло ба Мурғоб мебаранд.',
    textEn:'Back to the Old Tower. The upper boards lead to Murghab.',
  },
} as const;

export const MADINA_LETTER_WORDS={
  ru:{
    found:'Письмо для альпинистки Мадины. На конверте печать федерации.',
    cache:'Найдена укрытая ниша.',
    give:'Отдать письмо Мадине',hero:'Курьер',name:'Мадина',
  },
  tg:{
    found:'Мактуб барои кӯҳнавард Мадина. Дар лифофа муҳри федератсия аст.',
    cache:'Паноҳи пинҳонӣ ёфт шуд.',
    give:'Мактубро ба Мадина деҳ',hero:'Хаткашон',name:'Мадина',
  },
  en:{
    found:'A letter for Madina the climber, sealed by the federation.',
    cache:'A sheltered recess, hidden from the road.',
    give:'Give Madina her letter',hero:'Courier',name:'Madina',
  },
} as const;

export function madinaLetterLines(lang:Lang,canonical:Talk):Talk {
  if(lang==='tg')return [
    ['hero','Мактуб аз федератсияи кӯҳнавардӣ.'],
    ['alpinist','«Баромадани шумо тасдиқ шуд. Муҳлати иҷозат соли гузашта буд».'],
    ['alpinist','Кӯҳ бештар интизор шуд. Федератсия ҳам мунтазир шавад. Раҳмат: акнун медонам, ки он вақт иҷозат доштаам.'],
  ];
  if(lang==='en')return [
    ['hero','A letter from the mountaineering federation.'],
    ['alpinist','"Your ascent is approved. Valid until last year."'],
    ['alpinist','The mountain waited longer. The federation can wait too. Thank you. Now I know I had permission after all.'],
  ];
  return canonical;
}
