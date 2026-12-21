import type {Talk} from '../game/lore';
import type {Lang} from '../game/settings';

export const PAMIR_CAMP_SIGNS={
  glacier:{
    text:'К Леднику — вниз. Самовар под навесом.',
    textTg:'Роҳи Пирях ба поён аст. Самовор зери соябон.',
    textEn:'The Glacier is below. The samovar is under the shelter.',
  },
  chasm:{
    text:'К Пропасти — с Нитью, после возвращения дозорного и отправки рапорта.',
    textTg:'Ба Ҷар бо Ришта, пас аз бозгашти посбон ва фиристодани гузориш.',
    textEn:'The Chasm needs the Thread, the scout safely back, and the report sent.',
  },
  peak:{
    text:'Верхний люк откроется после победы над Барсом.',
    textTg:'Даричаи боло пас аз ғалаба бар Барс боз мешавад.',
    textEn:'The upper hatch opens once the Leopard is defeated.',
  },
  inside:{
    text:'С этой стороны швы сухие. Снаружи кладку прихватило льдом.',
    textTg:'Аз ин тараф дарзҳо хушканд. Аз берун деворро ях гирифтааст.',
    textEn:'The joints are dry on this side. Outside, ice grips the masonry.',
  },
} as const;

export const CAMP_REST_WORDS={
  ru:{prompt:'Отдохнуть у самовара',saved:'Чай налит. Игра сохранена.',title:'Самовар',amulets:'Амулеты',stay:'Отдохнуть ещё',travel:'В путь',stand:'Встать',
    road:'Тропа чайханщиков',here:'Ты здесь. Чай ещё горячий.',away:'До этой чайханы дорога уже знакома.',go:'В путь',back:'Назад',talk:'Поговорить',hero:'Курьер',madina:'Мадина',bolo:'Зухра'},
  tg:{prompt:'Назди самовор дам гир',saved:'Чой рехта шуд. Бозӣ ҳифз шуд.',title:'Самовор',amulets:'Тӯморҳо',stay:'Боз дам гирифтан',travel:'Ба роҳ',stand:'Бархостан',
    road:'Пайроҳаи чойхонаҳо',here:'Ту ҳамин ҷоӣ. Чой ҳанӯз гарм аст.',away:'Роҳи ин чойхона бароят шинос аст.',go:'Ба роҳ',back:'Бозгашт',talk:'Суҳбат кардан',hero:'Хаткашон',madina:'Мадина',bolo:'Зуҳро'},
  en:{prompt:'Rest by the samovar',saved:'Tea is poured. Game saved.',title:'Samovar',amulets:'Amulets',stay:'Rest a while',travel:'Travel',stand:'Stand up',
    road:'The teahouse trail',here:'You are here. The tea is still hot.',away:'You already know the way to this teahouse.',go:'Travel',back:'Back',talk:'Talk',hero:'Courier',madina:'Madina',bolo:'Zuhra'},
} as const;

const MADINA={
  a1:[
    ['До вершины оставалось восемьдесят метров. Напарнику стало плохо, и я повернула.',
      'То қулла ҳаштод метр монда буд. Ҳамсафарам беҳол шуду ман баргаштам.',
      'Eighty metres below the summit, my partner fell ill. I turned back.'],
    ['Федерация подъём не засчитала. Я всё равно считаю: спустились вдвоём.',
      'Федератсия баромадро ҳисоб накард. Ман ҳисоб мекунам: ҳарду поён фуромадем.',
      'The federation did not count the climb. I count it: we both came down.'],
  ],
  a2:[
    ['О, Нить. Она держит тебя над пропастью. Всё остальное всё ещё придётся решать самому.',
      'О, Ришта. Аз болои ҷар туро нигоҳ медорад. Қарори боқиро худат мегирӣ.',
      'Oh, the Thread. It can hold you over a drop. It cannot decide when to turn back.'],
    ['Дай рукам согреться. Я однажды дёрнула карабин и даже не поняла, что пальцы его не держат.',
      'Дастонатро гарм кун. Боре карабинро кашидам ва нафаҳмидам, ки ангуштонам онро дошта наметавонанд.',
      'Warm your hands. I once pulled on a carabiner without feeling my fingers let go.'],
  ],
  idle:[
    ['Оставь рукавицы у тепла. Не у самой трубы: кожа от жара скукожится.',
      'Дастпӯшакҳоро назди гармӣ мон. На назди худи қубур: пӯст аз гармии зиёд ҷамъ мешавад.',
      'Leave your gloves in the warmth. Not against the pipe, or the leather will shrink.'],
  ],
} as const;

const ZUHRA={
  z1:[
    ['Не ставь кружку на карту! Хотя вот это белое пятно можешь прижать.',
      'Пиёларо ба рӯи харита нагузор! Лекин ин ҷойи сафедро бо пиёла пахш кардан мумкин.',
      'Do not set your cup on the map! That blank spot is all right, though.'],
    ['Вот город, Варзоб и озеро. Ты прошёл их ногами. Сверь, не переврала ли я.',
      'Ин шаҳр, Варзоб ва кӯл. Ту онҳоро пиёда гузаштаӣ. Бубин, хато накардаам?',
      'Here are the city, Varzob and the lake. You have walked them. Check my work.'],
  ],
  z2:[
    ['Ты вернулся из руин и пещер. Подожди, прижму лист: ветер уже унёс одну гору.',
      'Аз харобаҳо ва ғорҳо баргаштӣ. Ист, қоғазро пахш кунам: шамол аллакай як кӯҳро бурд.',
      'Back from ruins and caves? Hold the sheet. The wind already took one mountain.'],
    ['Вот руины, пещеры и Памир. Памир пока больше со слов других.',
      'Ин харобаҳо, ғорҳо ва Помир. Помирро ҳоло бештар аз гуфтаи дигарон кашидаам.',
      'Ruins, caves and the Pamir. I still drew most of the Pamir from what others told me.'],
  ],
  z3:[
    ['Я слышала пустоту за камнем, но боялась постучать. Отмечу только то, что успела проверить.',
      'Паси санг садои холӣ шунидам, вале аз задан тарсидам. Фақат ҷойҳои санҷидаамро нишон медиҳам.',
      'I heard hollow stone and was afraid to knock. I will mark only what I could check.'],
  ],
  z4:[
    ['Мадина дотащила меня до лагеря. Всю дорогу я смотрела под ноги.',
      'Мадина маро то бошишгоҳ расонд. Тамоми роҳ ба зери по менигаристам.',
      'Madina got me to camp. I stared at my feet the whole way.'],
    ['Здесь подняла глаза: Хисор как на ладони. Держи, я наконец дорисовала.',
      'Ин ҷо сар бардоштам: Ҳисор равшан менамуд. Бигир, ниҳоят харитаро пур кардам.',
      'Here I looked up and saw Hisor laid out below. Take this. I finally finished the map.'],
  ],
  idle:[
    ['Пустое место на карте — ещё не доказательство, что там ничего нет.',
      'Ҷойи холӣ дар харита ҳанӯз далели он нест, ки он ҷо ҳеҷ чиз нест.',
      'A blank part of the map does not mean there is nothing there.'],
  ],
} as const;

const at=(lang:Lang)=>lang==='tg'?1:lang==='en'?2:0;
export function campMadinaTalk(track:keyof typeof MADINA,lang:Lang):Talk {
  return MADINA[track].map(line=>['alpinist',line[at(lang)]]);
}
export function campZuhraTalk(track:string,lang:Lang):Talk|null {
  if(!Object.hasOwn(ZUHRA,track))return null;
  return ZUHRA[track as keyof typeof ZUHRA].map(line=>['bolo',line[at(lang)]]);
}
