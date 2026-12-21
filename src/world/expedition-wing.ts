import { build } from './expedition-build';
import { SOGD_PUBLIC } from './sogd-evacuation';

export const WING_LAYOUT={
  mouth:13,
  shutter:1,
  upper:[12,17],
  upperTreads:[2,5,8],
  floor:11,
  mazeMouth:[0,6,10],
  glowMouth:[89,6,10],
  start:[21,10],
  dais:[25,9,35,10],
  shrine:[30,8],
  crystal:[6,10],
  practice:[54,61,5],
  launch:[47,51,11],
  service:[68,76],
  serviceTreads:[11,14,17,20,23,26],
  serviceFloor:29,
} as const;

const w=WING_LAYOUT;

export const wingShrine=build('k_shrine','Святилище крыльев',-11,14,['111','001'],{
  sealBoundaries:true,piers:[],
  blocks:[
    [0,11,67,16],[77,11,88,13],[61,29,88,32],
    [9,1,11,4],[18,1,20,4],[1,1,8,2],[79,1,88,3],
    [...w.dais],
  ],
  steps:[
    ...w.upperTreads.map((f):[number,number,number]=>[...w.upper,f]),
    [...w.practice],
    ...w.serviceTreads.map((f):[number,number,number]=>[...w.service,f]),
  ],
  openings:[[w.mouth,0,w.mouth+3,0],[w.mazeMouth[0],w.mazeMouth[1],w.mazeMouth[0],w.mazeMouth[2]],[w.glowMouth[0],w.glowMouth[1],w.glowMouth[0],w.glowMouth[2]]],
},[
  {type:'start',x:w.start[0],y:w.start[1]},
  {type:'gate',x:w.mouth,y:w.shutter,w:4,h:1,flag:SOGD_PUBLIC,style:'shutter'},
  {type:'shrine',x:w.shrine[0],y:w.shrine[1],ability:'double',need:SOGD_PUBLIC},
  {type:'crystal',x:w.crystal[0],y:w.crystal[1]},
  {type:'hint',x:w.mouth,y:0,w:4,h:2,
    text:'Удерживай {down}, чтобы спуститься с настила.',
    textTg:'Барои фуромадан аз тахта {down}-ро нигоҳ дор.',
    textEn:'Hold {down} to drop through the boards.'},
  {type:'sign',x:3,y:10,wall:true,
    text:'Налево — Развилка. Вернуться можно той же тропой.',
    textTg:'Ба чап — Дуроҳа. Аз ҳамон роҳ баргаштан мумкин.',
    textEn:'The Fork is left. You can return by the same path.'},
  {type:'sign',x:13,y:10,wall:true,
    text:'В Кристальный ход — вверх по этим настилам.',
    textTg:'Аз ҳамин тахтаҳо ба Гузаргоҳи булӯр боло баро.',
    textEn:'Climb these boards to return to the Crystal Passage.'},
  {type:'hint',x:46,y:8,w:6,h:3,need:'double',
    text:'У вершины прыжка нажми {jump} ещё раз. Снизу безопасно.',
    textTg:'Дар баландии ҷаҳиш {jump}-ро боз пахш кун. Поён бехатар аст.',
    textEn:'Press {jump} again near the top of your jump. Below is safe.'},
],{
  zone:'caves',indoor:true,dark:.38,sceneryDensity:.021,platformRating:7,
  note:'Святилище на каменном возвышении. Низ верхней полки открыт для безопасной попытки второго прыжка и обычного возвращения.',
});
