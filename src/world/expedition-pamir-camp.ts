import {PAMIR_CAMP_SIGNS} from '../story/expedition-pamir-camp';
import { build } from './expedition-build';
import { PAMIR_CHASM_PEAK_GATE } from './expedition-pamir-chasm';
import { PAMIR_PEAK_VICTORY } from './expedition-pamir-peak';
import { CAMP_LEDGE_SEAL, PAMIR_CAMP_MASK, PAMIR_CAMP_ROOM } from './pamir-camp-route';
import { CELL_H,CELL_W } from './room';

type Box=[number,number,number,number];
type Span=[number,number,number];
export const PAMIR_CAMP_LAYOUT={
  glacier:[13,16,50],ledge:[0,40,44],peak:[13,16,0],chasm:[59,23,27],
  rest:[18,37],madina:[23,37],bolo:[26,37],
} as const;
const air:readonly Box[]=[
  [10,1,19,15], [7,8,22,21], [8,17,25,30], [11,26,34,37],
  [31,20,58,27], [25,25,37,29],
  [5,32,28,44], [1,40,7,44], [12,43,18,49],
];

function stone():Box[]{
  const out:Box[]=[];
  for(let y=1;y<PAMIR_CAMP_MASK.length*CELL_H-1;y++){
    const solid=(x:number)=>PAMIR_CAMP_MASK[Math.floor(y/CELL_H)]![Math.floor(x/CELL_W)]==='1'&&
      !air.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<2*CELL_W-1;){
      if(!solid(x)){x++;continue;}
      const l=x++;
      while(x<2*CELL_W-1&&solid(x))x++;
      out.push([l,y,x-1,y]);
    }
  }
  return out;
}

export const PAMIR_CAMP_TREADS:readonly Span[]=[
  [12,18,48], [10,18,45], [9,17,42], [11,19,40], [8,12,38], [13,19,38],
  [12,19,35], [12,19,32], [11,18,29], [10,16,26], [11,17,23],
  [8,15,20], [9,16,17], [10,17,14], [11,18,11], [10,16,8], [12,17,5], [13,16,2],
  [21,27,35], [24,29,32], [28,33,29],
];

const a=PAMIR_CAMP_LAYOUT,s=CAMP_LEDGE_SEAL;
const body=build(PAMIR_CAMP_ROOM,'Лагерь',10,-8,[...PAMIR_CAMP_MASK],{
  piers:[],sealBoundaries:true,
  blocks:[
    ...stone(), [20,38,28,39], [12,38,12,39], // foundation below the sheltered seating
    [19,45,28,47], [1,45,8,49], [34,28,58,33],
    [41,20,45,21], [49,27,52,27], // roof lip and a shallow bank on the Chasm approach
  ],
  steps:PAMIR_CAMP_TREADS.map(row=>[...row]),
  openings:[
    [a.glacier[0],a.glacier[2],a.glacier[1],a.glacier[2]],
    [a.peak[0],a.peak[2],a.peak[1],a.peak[2]],
    [a.chasm[0],a.chasm[1],a.chasm[0],a.chasm[2]],
    [a.ledge[0],a.ledge[1],a.ledge[0],a.ledge[2]],
  ],
},[
  {type:'start',x:a.rest[0],y:a.rest[1]},
  {type:'save',id:PAMIR_CAMP_ROOM,x:a.rest[0],y:a.rest[1]},
  {type:'npc',id:'alpinist',x:a.madina[0],y:a.madina[1]},
  {type:'pamirCampCloth',x:20,y:34,w:7},
  {type:'sign',x:18,y:47,wall:true,...PAMIR_CAMP_SIGNS.glacier},
  {type:'sign',x:8,y:44,wall:true,...PAMIR_CAMP_SIGNS.inside},
  {type:'sign',x:56,y:26,wall:true,...PAMIR_CAMP_SIGNS.chasm},
  {type:'sign',x:17,y:4,wall:true,...PAMIR_CAMP_SIGNS.peak},
  {type:'seal',x:s.x,y:s.y,w:1,h:s.h,side:'right',need:'ab:double'},
  {type:'gate',x:a.peak[0],y:a.peak[2],w:a.peak[1]-a.peak[0]+1,h:1,flag:PAMIR_PEAK_VICTORY,style:'bars'},
  {type:'gate',x:a.chasm[0],y:a.chasm[1],h:a.chasm[2]-a.chasm[1]+1,flag:PAMIR_CHASM_PEAK_GATE,style:'shutter'},
],{
  zone:'pamir',wind:0,sceneryDensity:0,platformRating:5,puzzleRating:2,
  note:'Сухая стоянка между ледником и горной дорогой дозора.',
});

export const pamirCamp={...body,rows:body.rows.map((r,y)=>y>=s.y&&y<s.y+s.h?'%'+r.slice(1):r)};
