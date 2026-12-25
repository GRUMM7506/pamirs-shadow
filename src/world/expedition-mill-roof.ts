import {VARZOB_LINEN_EXIT_GATE,VARZOB_LINEN_LAYOUT as L} from './linen-route';
import { CLOUD_WHEEL_ROOM,cloudWheelCheckpoint } from './expedition-cloud-wheel';
import { build } from './expedition-build';
import { CELL_H,CELL_W,type EntDef,type RoomDef } from './room';

export const MILL_ROOF_ROOM='v_roof';
export const MILL_ROOF_WHEEL_GATE='all:ab:wall,ab:swim';
export const MILL_ROOF_MASK=['11111','10001'] as const;
export const MILL_ROOF_LAYOUT={
  wheel:[0,6,10], entry:[5,10], belt:[48,11], launch:[60,11],
  catch:[61,70,16], gear:[71,77,8], linen:[82,96,10], outlook:[120,126,11],
  ribs:[149,6,10], futureSecret:[133,136,33],
} as const;

export function isAuthoredMillRoof(d:Pick<RoomDef,'id'|'w'|'h'|'footprint'>):boolean {
  return d.id===MILL_ROOF_ROOM&&d.w===5&&d.h===2&&d.footprint?.join('/')===MILL_ROOF_MASK.join('/');
}

export function millRoofCheckpoint(save:Parameters<typeof cloudWheelCheckpoint>[0]):string {
  if(!save.abilities.includes('wall'))return 'v_wall';
  if(!save.abilities.includes('swim'))return 'l_cave';
  const upstream=cloudWheelCheckpoint(save);
  return upstream===CLOUD_WHEEL_ROOM ? MILL_ROOF_ROOM : upstream;
}

type Box=[number,number,number,number];
const a=MILL_ROOF_LAYOUT;
const chambers:readonly Box[]=[
  [1,5,26,10],[23,4,43,10],[40,4,62,10],[57,2,72,15],
  [70,2,79,7],[77,3,92,15],[89,4,108,9],[104,5,126,10],
];
function stoneFor(ribs:boolean,linen:boolean):Box[] {
  const voids=[...chambers,...(ribs?[[123,5,148,10] as Box]:[]),...(linen?[[133,5,136,32] as Box,[137,28,140,31] as Box]:[])];
  const stone:Box[]=[];
  for(let y=1;y<2*CELL_H-1;y++){
    const solid=(x:number)=>MILL_ROOF_MASK[Math.floor(y/CELL_H)]![Math.floor(x/CELL_W)]==='1'
      && !voids.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<5*CELL_W-1;){
      if(!solid(x)){x++;continue;}
      const l=x++;
      while(x<5*CELL_W-1&&solid(x))x++;
      stone.push([l,y,x-1,y]);
    }
  }
  return stone;
}

export function makeMillRoof(wheelLink=false,ribsLink=false,linenLink=false):RoomDef {
  const openings:Box[]=[], ents:EntDef[]=[
    {type:'start',x:a.entry[0],y:a.entry[1]},
    {type:'sign',x:18,y:10,wall:true,
      text:'Колесо осталось на западе. Впереди верхний настил над старой передачей.',
      textTg:'Чарх дар ғарб монд. Пеш чӯбфарши болои тасмаи кӯҳна аст.',
      textEn:'The Wheel is west. Ahead is the upper deck above the old drive.'},
    {type:'millRoofRig',x:54,y:9,part:'belt'},
    {type:'sign',x:57,y:10,wall:true,
      text:'Перепрыгни ремни к неподвижной шестерне. Прыгни ещё раз после рывка; срыв примет нижняя страховка.',
      textTg:'Аз тасмаҳо ба чархи дандонадори беҳаракат ҷаҳ. Баъди ҷаст боз ҷаҳ; такягоҳи поён намегузорад афтӣ.',
      textEn:'Clear the belts to the idle gear. Jump again after the dash; the lower brace will catch a miss.'},
    {type:'millRoofRig',x:61,y:13,part:'rim'},
    {type:'millRoofRig',x:73,y:8,part:'gear'},
    {type:'millRoofRig',x:85,y:10,part:'linen'},
    {type:'sign',x:91,y:9,wall:true,
      text:'На ткани притормози. С этой стороны видно, где ремень тёрся о зуб. В цех спускаться не нужно.',
      textTg:'Рӯи матоъ ист. Аз ин тараф ҷое дида мешавад, ки тасма ба дандон мемолид. Ба коргоҳ фуромадан шарт нест.',
      textEn:'Stop on the canvas. From here you can see where the belt rubbed a tooth. No need to enter the workshop.'},
    {type:'sign',x:121,y:10,wall:true,
      text:ribsLink?'К Рёбрам — направо. Возврат к Колесу по верхнему настилу.':'Дальше порода; от края видно ущелье. К Колесу — обратно по верхнему настилу.',
      textTg:ribsLink?'Ба Қабурғаҳо — рост. Ба Чарх аз чӯбфарши боло баргард.':'Пеш санг аст; аз канор дара намоён. Ба Чарх аз чӯбфарши боло баргард.',
      textEn:ribsLink?'The Ribs are right. Take the upper deck back to the Wheel.':'Rock ahead; the gorge is visible from the edge. Take the upper deck back to the Wheel.'},
  ];
  for(const [connected,[x,t,b]] of [[wheelLink,a.wheel],[ribsLink,a.ribs]] as const){
    if(!connected)continue;
    openings.push([x,t,x,b]);
    ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag:MILL_ROOF_WHEEL_GATE,style:'shutter'});
  }
  if(linenLink){openings.push([133,33,136,33]);ents.push({type:'gate',x:133,y:33,w:4,h:1,flag:VARZOB_LINEN_EXIT_GATE,style:'stone'});}
  return build(MILL_ROOF_ROOM,'Над жерновами',-1,-22,[...MILL_ROOF_MASK],{
    piers:[],sealBoundaries:true,
    blocks:[...stoneFor(ribsLink,linenLink),[53,11,60,15],[71,8,77,15],[82,10,93,15]],
    steps:[[60,63,13],[79,83,13],...(linenLink?L.roofSteps.map((f):[number,number,number]=>[133,136,f]):[])],openings,
  },ents,{zone:'varzob',indoor:false,platformRating:6,puzzleRating:2,
    sceneryDensity:.025,wind:.08,note:'Старый ремень, тихая шестерня и смотровая над жерновами.'});
}
