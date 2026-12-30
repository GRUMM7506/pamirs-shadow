import type {SaveData} from '../game/save';
import type {Lang} from '../game/settings';
import {clayPositive} from './expedition-clay';

export const DYE_LINING_COPY='r_dye_lining_copy';

export function dyeCopyKnown(save:Pick<SaveData,'flags'>):boolean {
  return clayPositive(save.flags[DYE_LINING_COPY]);
}

export const DYE_WORDS={
  ru:{
    dampen:'Смочить лоскут',damp:'Лоскут пропитался водой. Теперь он мягче.',
    press:'Приложить лоскут',smooth:'С этой стороны рама гладкая. На ткани ничего не осталось.',
    dry:'Сухой лоскут не облегает рубцы. Оттиска нет.',
    made:'На лоскуте остался двойной шов. Копия висит у рамы.',
    read:'Рассмотреть копию',name:'Курьер',
    seam:'Вот зачем здесь двойной шов: край подкладки прятали внутрь, чтобы он не натирал плечо. Оригинал остался на раме.',
    westOpen:'Западный проход ведёт к Столу красильщика.',
    westClosed:'Западный проход закрыт.',
  },
  tg:{
    dampen:'Тар кардани порчаи матоъ',damp:'Порча обро ҷаббид ва нармтар шуд.',
    press:'Гузоштани порча ба чорчӯба',smooth:'Ин тарафи чорчӯба ҳамвор аст. Дар матоъ нақше намонд.',
    dry:'Порчаи хушк ба дарзҳо намечаспад. Нақше намонд.',
    made:'Дар порча нақши ду дарз монд. Нусха назди чорчӯба овезон аст.',
    read:'Дидани нусха',name:'Қосид',
    seam:'Ду дарз барои ҳамин буд: лаби астарро ба дарун медӯхтанд, то китфро насояд. Асли матоъ дар чорчӯба монд.',
    westOpen:'Роҳи ғарбӣ ба Мизи рангрез мебарад.',
    westClosed:'Роҳи ғарбӣ баста аст.',
  },
  en:{
    dampen:'Wet the scrap',damp:'The scrap has soaked up water. It is softer now.',
    press:'Press the scrap',smooth:'This side of the frame is smooth. It left no impression.',
    dry:'Dry cloth will not take the stitching. No impression.',
    made:'The scrap took the double seam. The copy hangs by the frame.',
    read:'Examine the copy',name:'Courier',
    seam:'That is what the double seam was for. They tucked the lining edge in so it would not chafe the shoulder. The original is still on the frame.',
    westOpen:"The west passage leads to the dyer's table.",
    westClosed:'The west passage is closed.',
  },
} as const satisfies Readonly<Record<Lang,Record<string,string>>>;
