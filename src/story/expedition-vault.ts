import type {SaveData} from '../game/save';
import type {Lang} from '../game/settings';
import {VAULT_WORKSHOP_OPEN} from '../world/vault-route';
import {clayPositive} from './expedition-clay';

export {VAULT_WORKSHOP_OPEN};
export const VAULT_EXPOSURE=24;

export function vaultWorkshopOpened(s:Pick<SaveData,'flags'>):boolean{
  return clayPositive(s.flags[VAULT_WORKSHOP_OPEN]);
}

export const VAULT_WORDS={
  ru:{
    paired:'Под пальцами две зарубки на противоположных стенах.',
    marks:'Под настилом потёрты обе стены.',help:'Коснись обеих стен в воздухе и вернись на плиту.',
    unlit:'Плита стоит напротив щели для света.',
    hold:'С этой плиты направь Свет ({light}) влево',
    open:'Створка мастерской поднялась.',
    read:'Рассмотреть инструмент',name:'Курьер',
    tool:'У клина стёрся носок. Мастер поднимал им просевший камень, пока под пяту свода подкладывали пластинку. Так свод выправляли не разбирая.',
  },
  tg:{
    paired:'Зери ангуштон ду нишони сангини деворҳои рӯбарӯ ҳис мешавад.',
    marks:'Зери тахта ҳар ду девор сайқал ёфтаанд.',help:'Дар ҳаво ба ҳар ду девор даст расон, баъд ба рӯйи санг баргард.',
    unlit:'Санг рӯ ба шикофи рӯшноӣ гузошта шудааст.',
    hold:'Аз рӯйи ин санг Нурро ({light}) ба чап равона кун',
    open:'Даричаи устохона боло рафт.',
    read:'Дидани асбоб',name:'Қосид',
    tool:'Нӯги фона фарсудааст. Усто бо он санги нишастаро мебардошт, то зери пояи тоқ тахтача гузоранд. Тоқро ҳамин тавр бе кандан рост мекарданд.',
  },
  en:{
    paired:'Two cuts, on opposite walls.',
    marks:'Both walls under the boards are worn smooth.',help:'Touch both walls in the air, then return to the slab.',
    unlit:'The slab faces a narrow opening for light.',
    hold:'From this slab, aim Light ({light}) left',
    open:'The workshop shutter lifted.',
    read:'Examine the tool',name:'Courier',
    tool:'The wedge is worn at the tip. It lifted a sunken stone just enough to slip a shim under the foot of the arch. They could straighten the arch without taking it apart.',
  },
} as const satisfies Readonly<Record<Lang,Record<string,string>>>;

export const VAULT_QUENCH_NOTE={
  text:'На краю чаши выбоины от щипцов. После закалки воду сливали по желобку в стороне от прохода.',
  textTg:'Лаби тағора аз анбӯр дандона шудааст. Баъди обутоб обро аз ҷӯяк, дуртар аз гузаргоҳ, мерехтанд.',
  textEn:'The tongs nicked the rim. After quenching, the water drained into a groove away from the walkway.',
} as const;
