import {ASHT_ORCHARD_FIELD_NOTE} from '../story/expedition-asht-orchard';
import {build} from './expedition-build';
import {CELL_H,CELL_W,type RoomDef} from './room';
import {ASHT_ORCHARD_LAYOUT as a,ASHT_ORCHARD_MASK as MASK,ASHT_ORCHARD_PURSES,ASHT_ORCHARD_ROOM as ROOM} from './asht-orchard-route';

type Box=[number,number,number,number];
type Span=[number,number,number];
const air:readonly Box[]=[
  [15,9,71,13],[68,5,85,10],[33,10,54,42],
  [21,39,55,42],[13,45,22,49],[13,42,26,46],
];
export const ASHT_ORCHARD_TREADS:readonly Span[]=[
  [13,16,49],[15,23,46],[21,27,43],
  [38,48,40],[41,51,37],[37,46,34],[41,51,31],[37,46,28],
  [41,51,25],[37,46,22],[41,51,19],[37,44,16],
  [...a.ramRefuge],
];
// Go over the old pocket’s real cap; its left retaining wall stays solid so
// the gate approach can never reveal the hidden purse from the other side.
const foldAir:readonly Box[]=[[1,6,7,10],[7,4,18,7],[15,6,19,12]];
export const ASHT_ORCHARD_FOLD_TREADS:readonly Span[]=[[15,19,10]];
function earth(foldLink:boolean):Box[]{
  const rock:Box[]=[],cuts=foldLink?[...air,...foldAir]:air;
  for(let y=1;y<3*CELL_H-1;y++){
    const solid=(x:number)=>MASK[Math.floor(y/CELL_H)]![Math.floor(x/CELL_W)]==='1'&&
      !cuts.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<3*CELL_W-1;){
      if(!solid(x)){x++;continue;}
      const l=x++;
      while(x<3*CELL_W-1&&solid(x))x++;
      rock.push([l,y,x-1,y]);
    }
  }
  return rock;
}
export function makeAshtOrchard(pastureLink=false,foldLink=false):RoomDef{
  const [l,r,y]=a.pasture,[wx,wt,wb]=a.fold;
  return build(ROOM,'Урюковый сад',-22,-14,[...MASK],{
    piers:[],sealBoundaries:true,openings:[...(pastureLink?[[l,y,r,y] as Box]:[]),...(foldLink?[[wx,wt,wx,wb] as Box]:[])],
    blocks:[...earth(foldLink),...(foldLink?[[7,9,7,12] as Box]:[]),[8,8,14,8],[8,13,18,13],[19,14,36,14],[44,14,71,14],[72,11,85,13],[28,43,55,43],[7,44,12,44]],
    steps:[...ASHT_ORCHARD_TREADS,...(foldLink?ASHT_ORCHARD_FOLD_TREADS:[])].map(s=>[...s]),pockets:ASHT_ORCHARD_PURSES.map(c=>[...c.blind]),
  },[
    {type:'start',x:a.start[0],y:a.start[1]},
    {type:'sign',x:a.note[0],y:a.note[1],wall:true,...ASHT_ORCHARD_FIELD_NOTE},
    ...a.sheep.map(([x,y])=>({type:'sheep',x,y})),
    {type:'lamb',id:'orchard',x:a.lamb[0],y:a.lamb[1]},
    {type:'enemy',kind:'ram',x:a.ram[0],y:a.ram[1]},
    ...ASHT_ORCHARD_PURSES.map(({key,x,y})=>({type:'coins',key,x,y,amount:5,purse:true,concealed:true})),
  ],{zone:'asht',secret:true,indoor:false,sceneryDensity:0,platformRating:4,puzzleRating:1,
    note:'Снизу тихая терраса с отарой. Сухие подпорки ведут выше, вдоль старых урюков.'});
}
