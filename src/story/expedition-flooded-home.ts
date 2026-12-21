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
