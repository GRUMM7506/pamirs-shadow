import type {TugaiReworkPart} from '../world/tugai-rework';

type Lang='ru'|'tg'|'en';
export type TugaiFindWords={look:string;title:string;story:readonly [string,string];paid:string};
/** Находки не трогают поручения Арзу и Зухры, семь строк песни и имена стражей. */
export const TUGAI_FIND_WORDS:Readonly<Record<TugaiReworkPart,Readonly<Record<Lang,TugaiFindWords>>>>={
  edge:{
    ru:{look:'Осмотреть логово',title:'Пустое логово',paid:'Верёвка держит. +50 монет.',story:[
      'Тигров нет. А корень исцарапан на уровне моей груди, и шерсть в трещине рыжая.',
      'На жестянке гвоздём: «Видел. Не стрелял. Молчал тридцать лет». Рядом моток верёвки. Протяну её над колючкой.']},
    tg:{look:'Лонаро дидан',title:'Лонаи холӣ',paid:'Ресмон нигоҳ медорад. +50 танга.',story:[
      'Бабр нест. Аммо реша то баробари синаам харошида шудааст, дар тарқиш мӯи сурх мондааст.',
      'Дар тунука бо мех навиштаанд: «Дидам. Напаррондам. Сӣ сол хомӯш будам». Паҳлӯяш ресмон аст. Онро аз болои хор мекашам.']},
    en:{look:'Search the den',title:'An empty den',paid:'The rope holds. +50 coins.',story:[
      'No tigers. Yet the root is clawed as high as my chest, and the hair in the crack is red.',
      'Scratched on a tin tag: “Saw it. Did not shoot. Kept quiet for thirty years.” A coil of rope lies beside it. I will string it over the thorns.']},
  },
  reeds:{
    ru:{look:'Осмотреть помост',title:'Помост большой воды',paid:'Под настилом сухой свёрток. +45 монет.',story:[
      'Семь зарубок, семь паводков. Верхняя выше моей головы, а подо мной сейчас сухая тропа.',
      'У каждой зарубки по два имени. Под седьмой второе имя вырезано другой рукой.']},
    tg:{look:'Сӯфаро дидан',title:'Сӯфаи оби калон',paid:'Зери тахта бастаи хушк. +45 танга.',story:[
      'Ҳафт нишона, ҳафт обхезӣ. Болоияш аз сари ман баландтар аст, ҳоло зери поям пайраҳаи хушк.',
      'Назди ҳар нишона ду ном ҳаст. Зери ҳафтум номи дуюмро дасти дигар кандааст.']},
    en:{look:'Search the platform',title:'High-water platform',paid:'A dry bundle under the boards. +45 coins.',story:[
      'Seven notches, seven floods. The top one is above my head, and there is a dry path below me now.',
      'Each notch has two names. Under the seventh, the second name was cut by a different hand.']},
  },
  poplars:{
    ru:{look:'Осмотреть дупло',title:'Детское дупло',paid:'В жестянке копилка. +60 монет.',story:[
      'Рогатка, пробка, половина карты балки. Крестик стоит прямо здесь.',
      '«Кто дошёл, тому половина. Вторая половина нам». Оставлю им половину и опущу старый корень, чтобы было как вернуться.']},
    tg:{look:'Ковокиро дидан',title:'Ковокии бачагон',paid:'Дар қуттӣ танга буд. +60 танга.',story:[
      'Палахмон, пӯк, нисфи харитаи дара. Аломат маҳз дар ҳамин ҷост.',
      '«Кӣ расид, нисфаш аз ӯст. Нисфи дигар аз мост». Нисфашро мегузорам ва решаи кӯҳнаро мефарорам, то роҳи бозгашт бошад.']},
    en:{look:'Search the hollow',title:'The children’s hollow',paid:'A tin money box. +60 coins.',story:[
      'A slingshot, a cork, half a map of the hollow. The cross marks this very spot.',
      '“Whoever makes it gets half. The other half is ours.” I will leave them half, and lower the old root so there is a way back.']},
  },
  nest:{
    ru:{look:'Осмотреть подпол',title:'Перекушенная петля',paid:'В мешке браконьера +45 монет.',story:[
      'Стальная петля, перекушенная пополам. Кабан здесь жил раньше ловца.',
      'Мешок бросили на бегу. Сверху снова топот: хозяин проверяет, ушёл ли я.']},
    tg:{look:'Таҳхонаро дидан',title:'Домаи газида',paid:'Дар халтаи шикорчии дузд +45 танга.',story:[
      'Домаи пӯлодин, аз миён газида. Гуроз дар ин ҷо пеш аз шикорчӣ зиндагӣ мекард.',
      'Халтаро давон-давон партофтаанд. Аз боло боз садои сум: соҳибхона месанҷад, ки рафтам ё не.']},
    en:{look:'Search the cellar',title:'A bitten snare',paid:'The poacher’s sack: +45 coins.',story:[
      'A steel snare, bitten clean in two. The boar lived here before the trapper did.',
      'The sack was dropped on the run. Hooves again overhead: the owner is checking whether I have left.']},
  },
  willow:{
    ru:{look:'Осмотреть полку',title:'То, что уносит омут',paid:'Среди камней старые деньги. +60 монет.',story:[
      'Гребень, пуговица, детская сандалия, ложка. Всё, что уронили с ивы, вода сложила сюда.',
      'Сандалий две, и разного размера. Значит, младший прыгнул за старшим. Мокрые следы на полке ведут обратно.']},
    tg:{look:'Рафро дидан',title:'Он чи гирдоб мебарад',paid:'Миёни сангҳо пули кӯҳна. +60 танга.',story:[
      'Шона, тугма, чаплаки кӯдакона, қошуқ. Ҳар чи аз бед афтод, об дар ин ҷо чидааст.',
      'Чаплак дуто ва андозааш ҳархела. Пас хурдӣ аз паси калонӣ ҷаст. Изи тар дар раф ба қафо мебарад.']},
    en:{look:'Search the shelf',title:'What the pool takes',paid:'Old money among the stones. +60 coins.',story:[
      'A comb, a button, a child’s sandal, a spoon. Whatever fell from the willow, the water laid out here.',
      'Two sandals, two sizes. So the younger one jumped in after the elder. The wet prints on the shelf lead back.']},
  },
  lookout:{
    ru:{look:'Подойти тихо',title:'Гнездо зимородка',paid:'Птица не улетела. +50 монет.',story:[
      'Птица смотрит на меня и не улетает. Под ней четыре яйца, а край гнезда подбит синей почтовой ниткой.',
      'Рядом чья-то засечка: «Не записывай на карту». Не запишу.']},
    tg:{look:'Оҳиста наздик шудан',title:'Лонаи моҳихӯрак',paid:'Паранда напарид. +50 танга.',story:[
      'Паранда ба ман менигарад ва намепарад. Зераш чор тухм, канори лона бо риштаи кабуди почта баста.',
      'Паҳлӯяш касе кандааст: «Ба харита нанавис». Наменависам.']},
    en:{look:'Approach quietly',title:'A kingfisher’s nest',paid:'The bird stayed. +50 coins.',story:[
      'The bird watches me and stays. Four eggs beneath it, and the rim is stitched with blue postal thread.',
      'Someone has carved beside it: “Keep this off the map.” I will.']},
  },
};
export const TUGAI_REWORK_WORDS={
  ru:{stump:'Сабля лишь царапает пень. Нужен кто-то тяжелее.',crack:'Пень треснул. Ещё один такой удар.',open:'Пень провалился. Под ямой пусто.',
    scared:'Птица вспорхнула на шум.',empty:'Гнездо закрыто травой. Птица ждёт, пока внизу стихнет.',surge:'Омут потянул. Прячься за корень.'},
  tg:{stump:'Шамшер кундаро танҳо мехарошад. Касе вазнинтар лозим.',crack:'Кунда кафид. Боз як чунин зарба.',open:'Кунда фурӯ рафт. Зери чуқурӣ холист.',
    scared:'Паранда аз садо парид.',empty:'Лона бо алаф пӯшида аст. Паранда мунтазир аст, ки поён ором шавад.',surge:'Гирдоб кашид. Паси реша пинҳон шав.'},
  en:{stump:'The blade only scratches the stump. It needs something heavier.',crack:'The stump cracked. One more hit like that.',open:'The stump gave way. It is hollow below.',
    scared:'The bird startled at the noise.',empty:'Grass covers the nest. The bird is waiting for quiet below.',surge:'The pool pulls. Hide behind a root.'},
} as const;
