import type {SaveData} from '../game/save';
import type {Lang} from '../game/settings';
import {clayPositive} from './expedition-clay';

export const LINE_SHADOW_TRACE='r_line_shadow_trace';
export const LINE_EXPOSURE=24;

export function lineTraceKnown(save:Pick<SaveData,'flags'>):boolean{
  return clayPositive(save.flags[LINE_SHADOW_TRACE]);
}

export const LINE_WORDS={
  ru:{
    first:'Открыть заслонку',other:'Перевести заслонку',hold:'Держи Свет ({light}) с этой плиты',
    trace:'Одна тень легла на доску. У неё резкий край.',
    joined:'Края двух теней сошлись. Линию можно прочесть на доске.',
    read:'Рассмотреть линии',name:'Курьер',
    under:'У двух теней один отвес. Им угольщик отметил проход под башней: мешок можно было пронести, не поднимаясь к воротам.',
  },
  tg:{
    first:'Даҳонаро кушодан',other:'Даҳонаро иваз кардан',hold:'Аз рӯйи ҳамин санг Нурро ({light}) нигоҳ дор',
    trace:'Сояе ба тахта афтод. Канорааш равшан ҷудо мешавад.',
    joined:'Канораҳои ду соя ба ҳам расиданд. Хатро аз рӯйи тахта дидан мумкин аст.',
    read:'Дидани хатҳо',name:'Қосид',
    under:'Канораи рости ду соя якест. Ангиштгар бо он гузаргоҳи зери бурҷро нишона кардааст: халтаро бе боло баромадан ба дарвоза мебурданд.',
  },
  en:{
    first:'Open the slit',other:'Switch slits',hold:'Hold Light ({light}) from this slab',
    trace:'One shadow fell across the board. Its edge is sharp.',
    joined:'The edges of both shadows meet. The line is ready to read.',
    read:'Examine the lines',name:'Courier',
    under:'The two shadows share one plumb line. It marks the passage under the tower. The charcoal burner could carry a sack through without climbing to the gate.',
  },
} as const satisfies Readonly<Record<Lang,Record<string,string>>>;
