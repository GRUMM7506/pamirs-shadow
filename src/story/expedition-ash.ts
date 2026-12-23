import type {SaveData} from '../game/save';
import type {Lang} from '../game/settings';

export const ASH_POTTER_MARK='r_ash_potter_mark';

export function ashStampKnown(s:Pick<SaveData,'flags'>):boolean{
  const value:unknown=s.flags[ASH_POTTER_MARK];
  return value===true||value===1||value===2;
}

export function ashReturnKnown(s:Pick<SaveData,'flags'>):boolean{
  return s.flags[ASH_POTTER_MARK]===2;
}

export const ASH_WORDS={
  ru:{stamp:'Проверить печать',wrong:'Печать рассыпалась вместе с золой. Под ней обгоревшие волокна.',
    marked:'Серая глина удержала оттиск. Видна бороздка от шнура.',saved:'На черепке уже есть оттиск.',
    read:'Рассмотреть оттиск',name:'Курьер',
    hands:'Две ладони на чаше: одна держит её, другая наливает воду. Так поили тех, кто пришёл с дороги.',
    cord:'Бороздка от шнура уцелела. Такой меткой отмечали общий кувшин: из него поили тех, кто пришёл с дороги.'},
  tg:{stamp:'Санҷидани муҳр',wrong:'Муҳр бо хокистар пош хӯрд. Дар зераш торҳои сӯхта ҳастанд.',
    marked:'Гили хокистарӣ нақши муҳрро нигоҳ дошт. Изи ресмон аён аст.',saved:'Дар шикастапора аллакай нақши муҳр ҳаст.',
    read:'Дидани нақши муҳр',name:'Хаткашон',
    hands:'Ду кафи даст дар коса: яке косаро медорад, дигаре об мерезад. Ҳамин тавр ба роҳгузарон об медоданд.',
    cord:'Изи ресмон боқӣ мондааст. Кӯзаи умумиро бо ҳамин нишон мешинохтанд: аз он ба роҳгузарон об медоданд.'},
  en:{stamp:'Try the seal',wrong:'The impression crumbles with the ash. Burnt fibers lie underneath.',
    marked:'The gray clay held the seal. The cord groove is visible.',saved:'The sherd already bears the seal.',
    read:'Examine the seal',name:'Courier',
    hands:'Two palms on the bowl: one holds it, the other pours water. This was how they offered a drink to travelers.',
    cord:'The cord groove survived. This mark was for the shared jug, used to offer water to travelers.'},
} as const satisfies Readonly<Record<Lang,Record<'stamp'|'wrong'|'marked'|'saved'|'read'|'name'|'hands'|'cord',string>>>;
