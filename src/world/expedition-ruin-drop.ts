import { build,cache } from './expedition-build';
import { RUIN_DROP_GATE, RUIN_DROP_ROOM } from './bronze-route';
import { SOGD_PUBLIC } from './sogd-evacuation';

export const RUIN_DROP_LAYOUT={
  hallMouth:133,
  roomMouth:13,
  hallTreads:[12,15,18,21,24,27,30],
  roomTreads:[2,5,8],
  gate:RUIN_DROP_GATE,
  heart:'heart:r_deep:5,3',
  caveHatch:[73,76,33],
  cache:'r_deep:3,12',
} as const;

const d=RUIN_DROP_LAYOUT;
export const ruinDrop=build(RUIN_DROP_ROOM,'Провал',-20,8,['111','001'],{
  sealBoundaries:true,piers:[],
  blocks:[
    [1,11,67,16],[12,1,12,1],[17,1,17,1],
    [61,17,67,28],[78,11,88,20],[61,29,72,32],[77,29,88,32],[85,27,88,28],
  ],
  steps:[
    ...d.roomTreads.map((y):[number,number,number]=>[12,18,y]),
    [43,48,9],[49,56,7],[d.caveHatch[0],d.caveHatch[1],29],[d.caveHatch[0],d.caveHatch[1],31],
    ...[11,14,17,20,23,26].map((y):[number,number,number]=>[68,77,y]),
  ],
  pockets:[[79,27,84,28]],
  openings:[[d.roomMouth,0,d.roomMouth+3,0],[0,6,0,10],[d.caveHatch[0],d.caveHatch[2],d.caveHatch[1],d.caveHatch[2]]],
},[
  {type:'start',x:21,y:10},
  {type:'gate',x:d.roomMouth,y:1,w:4,h:1,flag:d.gate,style:'shutter'},
  {type:'heart',x:52,y:6,key:d.heart},
  {type:'enemy',kind:'bat',x:82,y:22},
  {type:'sign',x:3,y:10,wall:true,
    text:'По списку вышли все. На полке остались две невостребованные чаши.',
    textTg:'Дар рӯйхат ҳама баромадаанд. Дар раф ду косаи соҳибнаёфта мондааст.',
    textEn:'The list says everyone got out. Two unclaimed bowls are still on the shelf.'},
  {type:'sign',x:8,y:10,wall:true,
    text:'За западной дверью — Палата печатей. Там сохранился официальный приказ.',
    textTg:'Паси дари ғарбӣ Толори муҳрҳост. Фармони расмӣ он ҷо боқӣ мондааст.',
    textEn:'The Hall of Seals is through the west door. The official order is kept there.'},
  {type:'sign',x:19,y:10,wall:true,
    text:'Чтобы вернуться к Стражу, поднимись по доскам и прыгни в люк.',
    textTg:'Барои бозгашт назди Посбон аз тахтаҳо боло баро ва ба дарича ҷаҳ.',
    textEn:'To return to the Guardian Hall, climb the boards and jump through the hatch.'},
  {type:'sign',x:64,y:10,wall:true,
    text:'Дальше ниже гнездятся летучие мыши. В зал ведут настилы слева.',
    textTg:'Поёнтар кӯршапаракҳо лона доранд. Ба Толор аз тахтаҳои чап баргард.',
    textEn:'Bats roost below. The boards to your left lead back to the hall.'},
  {type:'gate',x:d.caveHatch[0],y:32,w:4,h:1,flag:SOGD_PUBLIC,style:'shutter'},
  {type:'sign',x:74,y:28,wall:true,unlessFlag:SOGD_PUBLIC,
    text:'Нижний проём запечатан. К записям поднимись по настилам и иди налево.',
    textTg:'Роҳи поён мӯҳр шудааст. Барои навиштаҳо аз тахтаҳо баромада ба чап рав.',
    textEn:'The lower opening is sealed. Climb back up and head west for the records.'},
  {type:'sign',x:74,y:28,wall:true,afterFlag:SOGD_PUBLIC,
    text:'Люк открыт. Удерживай вниз над средними досками, чтобы спуститься к самовару в пещерах.',
    textTg:'Дарича боз аст. Дар тахтаҳои миёна «поён»-ро нигоҳ дор, то ба самовори ғорҳо фуроӣ.',
    textEn:'The hatch is open. Hold Down on the middle boards to reach the cave samovar.'},
  ...cache(d.cache,79,28,6,30),
],{
  zone:'ruins',indoor:true,dark:.54,sceneryDensity:.016,platformRating:6,
  note:'К западным записям ведёт сухая верхняя галерея. В старой выработке отдельная нижняя ниша; обратимый ход в пещеры открывается после оглашения имён.',
});
