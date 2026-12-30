import {RUINS_COIN_EXIT_GATE,RUINS_COIN_LAYOUT as C} from './coin-route';
import { build } from './expedition-build';

import { FANN_SCALE_MASK,FANN_SCALE_ROOM } from './fann-scale';
import { FANN_SALT_LIFT_BRAKE } from './fann-salt-lift';
export const SCALE_LAYOUT={
  shaftMouth:[43,46,288],
  bankMouth:[73,76,0],
  coinMouth:[29,108,112],
  start:[49,285],
  pan:[27,159,33,163,169],
  platforms:[[70,282,-52,710],[41,229,-66,860],[13,158,-83,1010],[43,74,-31,540],[69,42,-34,560]],
} as const;

const S=SCALE_LAYOUT;
export function makeFannScale(coinLink=false){
 const room=build(FANN_SCALE_ROOM,'Каменные весы',-35,-7,[...FANN_SCALE_MASK],{
  piers:[[1,88,1]],
  sealBoundaries:true,
  openings:[
    // Bottom landing and first, continuous shaft through the three right cells.
    [41,278,77,284],[41,285,48,287],[43,288,46,288],[68,224,76,282],[40,223,77,229],
    // Drop stations are open through the lift itself, resting ledges to its side.
    [40,156,46,229],
    // Two pans, with a low floor and a way back on the right, not a death drop.
    [12,154,46,158],[26,159,46,162],[28,163,32,168],[12,155,19,159],
    [12,69,19,158],[12,69,48,74],
    ...(coinLink?[[20,108,29,112] as [number,number,number,number]]:[]),
    [41,36,48,74],[41,36,76,42],[68,4,76,42],[63,4,82,8],[73,0,76,3],
  ],
},[
  {type:'start',x:S.start[0],y:S.start[1]-1},
  {type:'gate',x:S.shaftMouth[0],y:S.shaftMouth[2],w:4,h:1,flag:FANN_SALT_LIFT_BRAKE,style:'shutter'},
  {type:'gate',x:S.bankMouth[0],y:S.bankMouth[2],w:4,h:1,flag:FANN_SALT_LIFT_BRAKE,style:'shutter'},
  {type:'sign',x:56,y:284,wall:true,
    text:'Весы наверху. Вставай на клеть у нижней риски. На пересадках можно сойти на камень, на обратном пути — снова дождаться клети.',
    textTg:'Тарозу дар боло аст. Назди нишони поён ба қафас савор шав. Дар истгоҳ ба санг баро ва ҳангоми бозгашт қафасро интизор шав.',
    textEn:'The scales are above. Board at the lower mark. Step off onto solid stone between lifts and wait for each lift again on the way down.'},
  {type:'sign',x:36,y:162,wall:true,
    text:'Левая чаша выше. Сделай второй прыжок у края первой дуги. Промах — на нижнюю полку, от неё обратно к правой чаше.',
    textTg:'Косаи чап баландтар аст. Назди қуллаи ҷаҳиши аввал дубора ҷаҳ. Агар нарасӣ, аз рафи поён ба косаи рост баргард.',
    textEn:'The left pan is higher. Use your second jump near the crest. A miss falls to the lower shelf, which leads back to the right pan.'},
  {type:'sign',x:66,y:8,wall:true,
    text:'К Окнам водомера поднимись по правым доскам. Назад спускайся на клетях; не прыгай мимо посадочной площадки.',
    textTg:'Ба Оинаҳои обсанҷ аз тахтаҳои рост боло баро. Аз қафасҳо поён рав; аз раф нагузар.',
    textEn:'Climb the right boards for the Gauge Windows. Ride the lifts back; do not jump past the landing.'},
  ...(coinLink?[{type:'gate',x:29,y:108,w:1,h:5,flag:RUINS_COIN_EXIT_GATE,style:'stone'}]:[]),
  ...S.platforms.map(([x,y,dy,period])=>({type:'platform',x,y,w:5,dy,period})),
],{zone:'caves',indoor:true,dark:.46,sceneryDensity:.018,platformRating:6,puzzleRating:2,
  note:'Клети и сухие пересадки, взвешивающий траверс с безопасным возвратом через нижнюю полку.'});

// The east face of the rescue pocket is a short backed ladder. The ascent
// has clear body height and never runs across the hop between the two pans.
for(const [l,r,y] of [[29,32,166],[43,46,286],[43,46,283],[73,76,6],[73,76,3]]){
  const row=room.rows[y]!;
  room.rows[y]=row.slice(0,l)+'='.repeat(r-l+1)+row.slice(r+1);
}

 if(coinLink){const [l,r,y]=C.scaleLip;const row=room.rows[y]!;room.rows[y]=row.slice(0,l)+'='.repeat(r-l+1)+row.slice(r+1);}
 return room;
}
export const fannScale=makeFannScale();
