import {LENS_GATE,LENS_LAYOUT} from './lens-route';
import { TILE } from '../config';
import { build } from './expedition-build';
import { FABRIC_SAIL_ROOM,fabricSailCheckpoint } from './expedition-fabric-sail';
import { STONE_SHELTER_SAIL_GATE } from './expedition-stone-shelter';
import { CELL_H,CELL_W,type EntDef,type RoomDef } from './room';

export const WIND_WHISTLE_ROOM='p_whistle';
export const WIND_WHISTLE_GATE=STONE_SHELTER_SAIL_GATE;
export const WIND_WHISTLE_MASK=['11111','10001','00001'] as const;
export const WIND_WHISTLE_LAYOUT={
  sail:[13,16,0],start:[15,5],entryCatch:[11,18,6],roofStep:[13,16,3],
  cup:[61,9],crosswind:[40,46],draw:[72,78],lookout:[136,44],
  futureBowl:[149,40,44],futureLens:[0,23,27],
} as const;

export function isAuthoredWindWhistle(d:Pick<RoomDef,'id'|'w'|'h'|'footprint'>):boolean {
  return d.id===WIND_WHISTLE_ROOM&&d.w===5&&d.h===3&&d.footprint?.join('/')===WIND_WHISTLE_MASK.join('/');
}

export function windWhistleCheckpoint(save:Parameters<typeof fabricSailCheckpoint>[0]):string {
  const upstream=fabricSailCheckpoint(save);
  return upstream===FABRIC_SAIL_ROOM ? WIND_WHISTLE_ROOM : upstream;
}

/** The two mouths alternate. Positions at the protected stone cup, lip
 * treads and receiving landings do not simulate any pushed idle motion. */
export function whistlePush(time:number,second:boolean):number {
  const phase=((time%240)+240)%240;
  const lane=Math.sin(phase*Math.PI/120);
  return second ? .24*Math.max(0,-lane) : -.34*Math.max(0,lane);
}
export function windWhistleWind(px:number,py:number,time:number):number {
  const x=px/TILE,y=py/TILE,a=WIND_WHISTLE_LAYOUT;
  if(y>=2&&y<14&&x>=a.crosswind[0]&&x<a.crosswind[1])return whistlePush(time,false);
  if(y>=5&&y<14&&x>=a.draw[0]&&x<a.draw[1])return whistlePush(time,true);
  return 0;
}

type Box=[number,number,number,number];
const a=WIND_WHISTLE_LAYOUT;
const chambers:readonly Box[]=[
  [8,1,21,9],[18,4,37,9],[33,3,55,15],[45,2,59,7],[54,3,73,9],
  [69,5,85,15],[80,5,103,9],[97,3,120,9],
  [114,3,139,15],[121,10,144,44],
];

export const WHISTLE_LENS_TREADS=[[8,15,10],[8,11,13],[12,15,16],[8,11,19],[12,15,22],[8,11,25]] as const;
function stoneFor(bowl:boolean,lens:boolean):Box[] {
  const air=[...chambers,...(bowl?[[141,38,148,44] as Box]:[]),
    ...(lens?[[8,10,15,27] as Box,[1,23,15,27] as Box]:[])];
  const stone:Box[]=[];
  for(let y=1;y<3*CELL_H-1;y++){
    const solid=(x:number)=>WIND_WHISTLE_MASK[Math.floor(y/CELL_H)]![Math.floor(x/CELL_W)]==='1'
      && !air.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<5*CELL_W-1;){
      if(!solid(x)){x++;continue;}
      const l=x++;
      while(x<5*CELL_W-1&&solid(x))x++;
      stone.push([l,y,x-1,y]);
    }
  }
  return stone;
}

export function makeWindWhistle(sailLink=false,bowlLink=false,lensLink=false):RoomDef {
  const openings:Box[]=[], ents:EntDef[]=[
    {type:'start',x:a.start[0],y:a.start[1]},
    {type:'sign',x:25,y:9,wall:true,
      text:'К кошме — через люк сверху. У первой щели снег тянет влево. Дождись паузы и прыгни вправо.',
      textTg:'Ба намад аз даричаи боло баргард. Назди шикофи аввал барф ба чап меравад. Таваққуфро интизор шав ва ба рост ҷаҳ.',
      textEn:'The roof hatch returns to the Felt Sail. Snow pulls left at the first slit. Wait for the lull, then jump right.'},
    {type:'windWhistleVeil',x:40,y:6,second:false},
    {type:'windWhistlePost',x:a.cup[0],y:a.cup[1]},
    {type:'windWhistleVeil',x:72,y:7,second:true},
    {type:'sign',x:67,y:9,wall:true,
      text:'Здесь камень гасит ветер. Под вторым свесом сделай короткий прыжок, когда снежная пыль осядет.',
      textTg:'Дар ин ҷо санг бодро бозмедорад. Вақте чанги барф мешинад, зери соябони дуюм кӯтоҳ ҷаҳ.',
      textEn:'The stone breaks the wind here. Let the snow settle before a short hop under the second overhang.'},
    {type:'sign',x:136,y:44,wall:true,
      text:bowlLink?'Справа — чаша. Чтобы вернуться к свистку, поднимись по поперечным скобам.':'Из низины виден наветренный склон. Дальше камень. Возвращайся вверх по поперечным скобам.',
      textTg:bowlLink?'Коса аз рост. Барои бозгашт ба ҳуштак аз чангаҳои паҳлуӣ боло баро.':'Нишеби шамолхӯр аз пастӣ намоён аст. Пеш санг. Аз чангаҳои паҳлуӣ боло баргард.',
      textEn:bowlLink?'The Bowl is right. Use the crosswise braces to climb back to the whistle.':'The windward slope is visible from here. Rock ahead. Climb the crosswise braces to return.'},
  ];
  if(sailLink){
    const [l,r,f]=a.sail;
    openings.push([l,f,r,f]);
    ents.push({type:'gate',x:l,y:f,w:r-l+1,h:1,flag:WIND_WHISTLE_GATE,style:'shutter'});
  }
  if(bowlLink){
    const [x,t,b]=a.futureBowl;
    openings.push([x,t,x,b]);
    ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag:WIND_WHISTLE_GATE,style:'shutter'});
  }
  if(lensLink){
    const [x,t,b]=LENS_LAYOUT.whistle.whistle;
    openings.push([x,t,x,b]);
    ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag:LENS_GATE,style:'shutter'});
  }
  return build(WIND_WHISTLE_ROOM,'Свисток смены',17,-18,[...WIND_WHISTLE_MASK],{
    piers:[],sealBoundaries:true,
    blocks:[...stoneFor(bowlLink,lensLink),[33,10,39,15],[46,8,53,15],[54,10,58,15],[69,10,71,15],[78,10,96,15],[114,10,122,15]],
    steps:[
      [...a.entryCatch],...(sailLink?[[...a.roofStep]] as [number,number,number][]:[]),
      ...(lensLink?WHISTLE_LENS_TREADS.map(([l,r,f]):[number,number,number]=>[l,r,f]):[]),
      [39,42,13],[72,75,13],
      [124,135,14],[132,143,19],[125,135,24],[132,143,29],[125,135,34],[132,143,39],
    ],openings,
  },ents,{
    zone:'pamir',indoor:false,sceneryDensity:.017,platformRating:6,puzzleRating:3,
    note:'Два потока, сухой карман с тремя свистками и скобы наветренного склона.',
  });
}
