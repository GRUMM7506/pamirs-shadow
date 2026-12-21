import { local } from './lost-address';

export const homeBellName = () => local('Гулчехра', 'Гулчеҳра', 'Gulchehra');
export const homeCourierName = () => local('Курьер', 'Паёмрасон', 'Courier');
export const homeInspect = () => local('Осмотреть полку', 'Рафро аз назар гузарондан', 'Inspect the shelf');
export const homeAccepted = () => local('«Затопленный дом»: калитка слева от звонка открыта.',
  '«Хонаи зери об»: даричаи чапи занг боз аст.', '“The Flooded House”: the gate left of the bell is open.');
export const homeRemembered = () => local('Кухня осмотрена. Обратно к звонку можно выплыть тем же ходом.',
  'Ошхонаро дидӣ. Аз ҳамон роҳ ба назди занг баргашта метавонӣ.', 'Kitchen inspected. The same passage leads back to the bell.');
export const homeSwimFirst = () => local('Гулчехра: «Туда только вплавь. Не спускайся, пока не научишься».',
  'Гулчеҳра: «Ба он ҷо фақат бо шиноварӣ мерасанд. То ёд нагирӣ, поён нарав».',
  'Gulchehra: “You can only get there by swimming. Don’t go down until you know how.”');

export function homeOfferLines() {
  return [
    { who: 'gulchehra', speakerName: homeBellName(), text: local(
      'На кухне мама переворачивала чашки на полке. Одну оставляла прямо. Я думала, она забывает.',
      'Модар дар ошхона пиёлаҳоро болои раф чаппа мегузошт. Яктоашро рост мемонд. Фикр мекардам, ки фаромӯш мекунад.',
      'Mother turned the cups upside down on the kitchen shelf. She always left one upright. I thought she’d forgotten.',
    ) },
    { who: 'hero', speakerName: homeCourierName(), text: local('А теперь как думаешь?', 'Ҳоло чӣ фикр мекунӣ?', 'What do you think now?') },
    { who: 'gulchehra', speakerName: homeBellName(), text: local(
      'Это была моя чашка. За калиткой слева сохранилась сухая ниша. Посмотри на полку, если доберёшься. Ничего не забирай.',
      'Он пиёлаи ман буд. Паси даричаи чап гӯшаи хушк мондааст. Агар бирасӣ, ба раф нигоҳ кун. Чизе нагир.',
      'It was my cup. There’s a dry recess beyond the gate on the left. If you reach it, look at the shelf. Don’t bring anything back.',
    ) },
  ];
}

export function homeKitchenLines() {
  return [
    { who: 'hero', speakerName: homeCourierName(), text: local(
      'На полке светлые круги от перевёрнутых чашек. У края одна стоит прямо.',
      'Дар раф доғҳои равшани пиёлаҳои чаппа мондаанд. Як пиёла дар канор рост истодааст.',
      'Pale rings on the shelf where the cups sat upside down. One still stands upright at the edge.',
    ) },
    { who: 'hero', speakerName: homeCourierName(), text: local(
      'До неё легко дотянуться даже ребёнку. Оставлю её здесь.',
      'Ҳатто дасти кӯдак ба он мерасад. Пиёла ҳамин ҷо мемонад.',
      'Even a child could reach it. I’ll leave it here.',
    ) },
  ];
}

export const homeAfterKitchen = () => local(
  'Значит, она ждала, что я вернусь с улицы. Спасибо, что оставил чашку на месте.',
  'Пас, ӯ интизор буд, ки ман аз кӯча баргардам. Раҳмат, ки пиёларо дар ҷояш мондӣ.',
  'Then she was expecting me home. Thank you for leaving the cup where it was.',
);

export const homeReleasePin = () => local('Отцепить створку', 'Палларо раҳо кардан', 'Release the shutter');
export const homeTakeRubbing = () => local('Снять оттиск', 'Нақшро ба коғаз гирифтан', 'Take a rubbing');
export const homePinReleased = () => local(
  'Скоба отпущена. Дай створке всплыть, потом встань на неё под отметками.',
  'Қулфак кушода шуд. Мон, ки палла боло барояд; баъд болои палла зери нишонаҳо биист.',
  'The catch is free. Let the shutter rise, then stand on it beneath the marks.',
);
export const homeRubbingTaken = () => local(
  'Девять отметок на бумаге. Косяк остался на месте. Вернись к Гулчехре через кухню.',
  'Нӯҳ нишона дар коғаз. Чаҳорчӯба дар ҷояш монд. Аз ошхона назди Гулчеҳра баргард.',
  'Nine marks on the paper. The doorframe stayed in place. Return to Gulchehra through the kitchen.',
);

export function homeReturnLines() {
  return [
    { who: 'hero', speakerName: homeCourierName(), text: local(
      'Косяк остался в доме. На бумаге девять чёрточек. У седьмой — «Гулчехра, в обуви».',
      'Чаҳорчӯба дар хона монд. Дар коғаз нӯҳ хатча ҳаст. Назди ҳафтум — «Гулчеҳра, бо пойафзол».',
      'I left the doorframe in the house. There are nine marks on the paper. Beside the seventh: “Gulchehra, shoes on.”',
    ) },
    { who: 'gulchehra', speakerName: homeBellName(), text: local(
      'Мамин почерк. Вот хитрая: я на цыпочки, а она приписала про туфли.',
      'Хатти модарам. Ман ба нӯги по хеста будам, ӯ бошад «бо пойафзол» навиштааст.',
      'Mother’s handwriting. I stood on tiptoe, and she went and wrote down that I was wearing shoes.',
    ) },
    { who: 'gulchehra', speakerName: homeBellName(), text: local(
      'Перенесу её черту на новую доску. Внучка вечно просит померить её без туфель. Смеюсь: вся в бабушку.',
      'Хатти ӯро ба тахтаи нав мегузаронам. Набераам ҳамеша хоҳиш мекунад, ки қадашро бе кафш чен кунам. Механдаму мегӯям: ба бибиаш рафтааст.',
      'I’ll copy her mark onto a new board. My granddaughter always asks to be measured barefoot. Takes after her grandmother, I tell her.',
    ) },
  ];
}

export const homeCompleteLine = () => local(
  'На новой доске отметка внучки уже выше моей. А ту доску пусть хранит дом.',
  'Дар тахтаи нав хатти набераам аллакай аз хатти ман болотар аст. Тахтаи кӯҳна дар хона бимонад.',
  'My granddaughter’s mark on the new board is already higher than mine. Let the house keep the old one.',
);
export const homeCompletion = (coins: number) => local(
  'Поручение завершено. Доска роста у Гулчехры. +' + coins + ' монет.',
  'Супориш анҷом ёфт. Тахтаи қад назди Гулчеҳра аст. +' + coins + ' танга.',
  'Errand complete. The growth board is beside Gulchehra. +' + coins + ' coins.',
);
