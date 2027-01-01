import { build } from './expedition-build';
import { SOGD_CLOTH } from './sogd-cloth';
import { SOGD_EDICT } from './sogd-edict';
import { SOGD_PUBLIC } from './sogd-evacuation';

export const NAMES_LAYOUT={
  floor:28,
  seamTop:23,
  oldStart:7,
  witness:[24,27],
  barrier:[29,22,6],
  gateFlag:`all:${SOGD_EDICT.flag},${SOGD_CLOTH.flag}`,
  galleryFloor:22,
  gallery:[41,63],
  lamp:[53,21],
  lampKey:'lamp:r_sogd_names:23,14',
  receivingFloor:40,
  receivingTreads:[[72,81,28],[73,81,31],[72,80,34],[71,79,37]],
} as const;

const h=NAMES_LAYOUT;
export const names=build('r_sogd_names','Зал имён',-22,9,['010','111','011'],{
  sealBoundaries:true,piers:[],
  blocks:[
    [1,28,71,33],[82,28,88,33],[29,17,29,21],[88,17,88,22],
    [h.gallery[0],22,h.gallery[1],24],
    [61,34,69,39],[82,34,88,39],[61,40,88,49],
    [31,34,60,49], // solid bedrock under the hall, not a sealed cellar
  ],
  steps:[
    [35,40,25],
    ...h.receivingTreads.map(([l,r,f]):[number,number,number]=>[l,r,f]),
  ],
  openings:[[0,h.seamTop,0,h.floor-1],[89,h.seamTop,89,h.floor-1]],
},[
  {type:'start',x:h.oldStart,y:h.floor-1},
  {type:'sogdMemory',x:h.witness[0],y:h.witness[1],panel:'witnessGate'},
  {type:'gate',x:h.barrier[0],y:h.barrier[1],h:h.barrier[2],flag:h.gateFlag,style:'light'},
  {type:'sogdMemory',x:h.lamp[0],y:h.lamp[1],panel:'names'},
  {type:'lamp',x:h.lamp[0],y:h.lamp[1],flag:'sogd_public',need:1,requires:[SOGD_EDICT.flag,SOGD_CLOTH.flag],
    requiresLight:true,persist:true,legacyKey:h.lampKey},
  {type:'sign',x:8,y:27,wall:true,
    text:'Двор водоносов остался слева. Возвращаться можно в любое время.',
    textTg:'Ҳавлии обкашон аз чап аст. Ҳар вақт баргаштан мумкин.',
    textEn:"The water carriers' court is to the left. You can return at any time."},
  {type:'sign',x:33,y:27,wall:true,
    text:'К лампе поднимись по полке слева от возвышения.',
    textTg:'Ба назди чароғ аз зинаи чапи суфа боло баро.',
    textEn:'Take the step to the left of the dais to reach the lamp.'},
  {type:'gate',x:88,y:h.seamTop,h:5,flag:SOGD_PUBLIC,style:'shutter'},
  {type:'sign',x:86,y:27,wall:true,unlessFlag:SOGD_PUBLIC,
    text:'Восточная решётка откроется после оглашения имён. Приёмная площадка ниже.',
    textTg:'Панҷараи шарқӣ пас аз эълони номҳо кушода мешавад. Саҳни қабул поён аст.',
    textEn:'The east grille opens after the names are read. The receiving floor is below.'},
  {type:'sign',x:86,y:27,wall:true,afterFlag:SOGD_PUBLIC,
    text:'Восточная решётка ведёт к самовару у входа в Фаны.',
    textTg:'Панҷараи шарқӣ ба самовори назди даромадгоҳи Фон мебарад.',
    textEn:'The east grille leads to a samovar at the entrance to the Fann Caves.'},
  {type:'sign',x:80,y:39,wall:true,
    text:'Здесь ждали тех, кто шёл последним. Назад можно подняться по доскам.',
    textTg:'Дар ин ҷо охирин раҳгузаронро интизор мешуданд. Аз тахтаҳо боло баргард.',
    textEn:'People waited here for the last arrivals. Take the boards back up.'},
],{
  zone:'ruins',indoor:true,dark:.43,sceneryDensity:.016,platformRating:5,
  note:'Две отдельные записи открывают решётку прогулочной галереи. Свет у лампы оглашает имена; восточный проход открывается только после оглашения.',
});
