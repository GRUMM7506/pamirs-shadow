import {build} from './expedition-build';
import {WATCH_SADDLE_SIGNS} from '../story/expedition-watch-saddle';
import {WATCH_SADDLE_ROOM as ROOM,WATCH_SADDLE_MASK as MASK,WATCH_SADDLE_LAYOUT as a,
  WATCH_SADDLE_BAG_GATE} from './watch-saddle-route';
import {CELL_W,CELL_H,type RoomDef} from './room';

type Box=[number,number,number,number];
export const WATCH_SADDLE_TREADS=[
  [13,16,28],[13,16,31], // guarded service hatch, not in the combat lane
  [21,29,25],[30,40,22],[42,49,24],
] as const;
const air:readonly Box[]=[
  [1,21,10,27],[9,19,20,27],
  [19,15,44,27],[31,12,51,24],[44,17,53,27],
];
function stone(turnLink:boolean):Box[]{
  const cuts=[...air,...(turnLink?[[13,27,16,32] as Box]:[])];
  const out:Box[]=[];
  for(let y=1;y<MASK.length*CELL_H-1;y++){
    const solid=(x:number)=>MASK[Math.floor(y/CELL_H)]![Math.floor(x/CELL_W)]==='1'&&
      !cuts.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<2*CELL_W-1;){
      if(!solid(x)){x++;continue;}
      const l=x++;
      while(x<2*CELL_W-1&&solid(x))x++;
      out.push([l,y,x-1,y]);
    }
  }
  return out;
}
export function makeWatchSaddle(vaneLink=false,turnLink=false):RoomDef{
  const [vx,vt,vb]=a.vane,[tl,tr,tf]=a.turn;
  return build(ROOM,'Дозорное седло',23,-8,[...MASK],{
    piers:[],sealBoundaries:true,
    blocks:[...stone(turnLink),[49,25,53,28],[34,13,34,13]],
    steps:WATCH_SADDLE_TREADS.filter((_,i)=>turnLink||i>1).map(row=>[...row]),
    openings:[...(vaneLink?[[vx,vt,vx,vb] as Box]:[]),...(turnLink?[[tl,tf,tr,tf] as Box]:[])],
  },[
    {type:'start',x:a.start[0],y:a.start[1]},
    {type:'watchSaddle',x:a.watch[0],y:a.watch[1]},
    {type:'anchor',x:a.ring[0],y:a.ring[1]},
    {type:'sign',x:7,y:27,wall:true,...WATCH_SADDLE_SIGNS.retreat},
    ...(turnLink?[{type:'watchSaddleBasket',x:a.basket[0],y:a.basket[1]},
      {type:'gate',x:tl,y:tf,w:tr-tl+1,h:1,flag:WATCH_SADDLE_BAG_GATE,style:'shutter'}]:[]),
  ],{
    zone:'pamir',wind:0,sceneryDensity:0,platformRating:5,puzzleRating:2,
    note:'Необязательный дозор у двух фонарей. Сухой выход влево всегда открыт.',
  });
}
