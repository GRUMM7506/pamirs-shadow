import { build } from './expedition-build';
import { FANN_DRAIN_LATCH } from './fann-drain';
import {ROOTS_DROP_FACE,veilUnderDropFace} from './under-drop-route';

export const ROOTS_LAYOUT={
  roof:[103,106,0],
  ascentMouth:[0,23,27],
  roofTreads:[2,5,8,11,14,17,20,23,26],
  roofSides:[101,109],
  floor:28,
  rest:[91,27],
  song:[58,27],
  rise:[72,26,79,33],
  vessel:[140,8],
  vesselFoot:[135,9,148,16],
  west:[21,26],
  westTreads:[28,31,34,37,40,43],
  westFloor:46,
  cbug:[8,45],
  east:[128,135],
  eastTreads:[28,31,34,37,40,43,46],
  eastFloor:48,
  lurker:[123,47],
  niche:[139,43,143,44],
  purse:[141,44],
  darkMouth:[149,23,27],
  darkGate:148,
  bolt:[13,16,50],boltTreads:[46,48],drop:ROOTS_DROP_FACE,
} as const;

const r=ROOTS_LAYOUT;
export function makeFannRoots(dropLink=false) {
const [dropL,dropR,dropY]=ROOTS_DROP_FACE;
const room=build('k_root','Корни гор',-16,16,['00011','11111','10001'],{
  sealBoundaries:true,piers:[],
  blocks:[
    [91,1,96,5],[113,1,119,6],[136,1,148,3],[148,17,148,22],
    [90,11,100,16],[110,11,134,16],[...r.vesselFoot],
    [0,28,20,33],[27,28,71,33],[...r.rise],[80,28,127,33],[136,28,149,33],
    [1,46,12,49],[17,46,28,49],
    ...(dropLink?[[121,48,dropL-1,49],[dropR+1,48,148,49]] as [number,number,number,number][]:[[121,48,148,49] as [number,number,number,number]]),
    [137,45,148,47],[137,38,148,42],[144,43,148,44],
  ],
  steps:[
    ...(dropLink?[[dropL,dropR,48] as [number,number,number]]:[]),    ...r.boltTreads.map((f):[number,number,number]=>[r.bolt[0],r.bolt[1],f]),
    ...r.roofTreads.map((f):[number,number,number]=>[...r.roofSides,f]),
    ...r.westTreads.map((f):[number,number,number]=>[...r.west,f]),
    ...r.eastTreads.map((f):[number,number,number]=>[...r.east,f]),
  ],
  pockets:[[...r.niche]],
  openings:[...(dropLink?[[dropL,dropY,dropR,dropY] as [number,number,number,number]]:[]),[r.roof[0],r.roof[2],r.roof[1],r.roof[2]],
    [r.ascentMouth[0],r.ascentMouth[1],r.ascentMouth[0],r.ascentMouth[2]],
    [r.darkMouth[0],r.darkMouth[1],r.darkMouth[0],r.darkMouth[2]], [r.bolt[0],r.bolt[2],r.bolt[1],r.bolt[2]]],
},[
  {type:'start',x:r.rest[0],y:r.rest[1]},
  {type:'save',x:r.rest[0],y:r.rest[1]},
  {type:'gate',x:r.darkGate,y:r.darkMouth[1],h:r.darkMouth[2]-r.darkMouth[1]+1,flag:'fann_echo_addressed',style:'light'},
  {type:'gate',x:r.bolt[0],y:r.bolt[2]-1,w:4,h:1,flag:FANN_DRAIN_LATCH,style:'bars'},
  {type:'songEcho',x:r.song[0],y:r.song[1],afterBoss:'dark'},
  {type:'vessel',x:r.vessel[0],y:r.vessel[1],key:'vessel:k_root:39,8'},
  {type:'enemy',kind:'cbug',x:r.cbug[0],y:r.cbug[1]},
  {type:'enemy',kind:'lurker',x:r.lurker[0],y:r.lurker[1]},
  {type:'secret',x:r.niche[0],y:r.niche[1],w:5,h:2,key:'secret:k_root:31,13'},
  {type:'coins',x:r.purse[0],y:r.purse[1],amount:30,purse:true,key:'coins:k_root:31,14'},
  {type:'hint',x:103,y:0,w:4,h:2,
    text:'Удерживай {down}, чтобы спуститься с настила.',
    textTg:'Барои фуромадан аз тахта {down}-ро нигоҳ дор.',
    textEn:'Hold {down} to drop through the boards.'},
  {type:'sign',x:99,y:27,wall:true,
    text:'К Развилке — вверх по настилам. Самовар слева.',
    textTg:'Аз тахтаҳо ба Дуроҳа баро. Самовор аз чап аст.',
    textEn:'Climb the boards to the Fork. The samovar is to the left.'},
  {type:'sign',x:116,y:27,wall:true,
    text:'Сердце тьмы — справа за решёткой отклика. Старая выработка внизу.',
    textTg:'Дили торикӣ аз рост, паси панҷараи акси садост. Нақби кӯҳна дар поён аст.',
    textEn:'The Heart of Darkness is right, beyond the echo grille. The old workings are below.'},
  {type:'sign',x:35,y:27,wall:true,
    text:'Старики говорили: отзвук возвращался из галереи за старой шахтой.',
    textTg:'Пирон мегуфтанд: акси садо аз галереяи паси нақби кӯҳна бармегашт.',
    textEn:'The elders said the echo returned from the gallery beyond the old shaft.'},
  {type:'sign',x:5,y:27,wall:true,
    text:'Налево — Шахта сломанного трапа. Назад можно пройти той же тропой.',
    textTg:'Аз чап Нақби нардбони шикаста аст. Аз ҳамон роҳ баргаштан мумкин.',
    textEn:'The Broken Ladder Shaft is left. Return along the same path.'},
  {type:'sign',x:18,y:27,wall:true,
    text:'Снизу шуршит жук. Тихая тропа идёт поверху.',
    textTg:'Дар поён гамбуск садо мекунад. Роҳи ором аз болост.',
    textEn:'A beetle rustles below. The quiet path stays above.'},
  {type:'sign',x:127,y:47,wall:true,
    text:'В глубине прячется тень. Обратные настилы справа.',
    textTg:'Дар чуқурӣ соя пинҳон аст. Тахтаҳои бозгашт аз ростанд.',
    textEn:'A shadow hides in the depths. The return boards are to the right.'},
],{
  zone:'caves',indoor:true,dark:.50,sceneryDensity:.022,platformRating:7,
  note:'Корни держат сухую галерею, служебный люк ведёт назад на Развилку. Самовар и обход отделены от двух старых выработок.',
});

if(dropLink)veilUnderDropFace(room.rows,ROOTS_DROP_FACE);
return room;
}
export const roots=makeFannRoots();
