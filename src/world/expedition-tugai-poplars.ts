import {reworkTugai} from './tugai-rework';
import {build} from './expedition-build';
import {TUGAI_POPLARS_LAYOUT as a,TUGAI_POPLARS_MASK as MASK,TUGAI_POPLARS_ROOM as ROOM,TUGAI_POPLAR_PURSES} from './tugai-poplar-route';
import {CELL_H,CELL_W,type RoomDef} from './room';

type Box=[number,number,number,number];
const clear:readonly Box[]=[
  [71,1,77,7],[65,6,81,10],[54,7,92,10], // arrival and exposed canopy view
  [44,8,65,13],[38,11,58,22],[41,15,56,25],[44,23,58,31], // full central spine
  [14,23,43,27],[34,20,49,27], // one quiet western ledge, no doorway to unfinished Den
  [36,27,55,31],[40,29,55,31],
];
export const TUGAI_POPLARS_TREADS=[
  [73,76,2],[71,77,5],[68,78,8],[54,63,11],[47,55,14],[44,53,17],[42,50,20],[39,47,23],[40,54,26],
] as const;
export const TUGAI_POPLARS_DEN_CUT=[[8,19,41,22],[1,19,9,27]] as const;
export const TUGAI_POPLARS_EAST_CUT=[89,6,118,10] as const;
export const TUGAI_POPLARS_OXBOW_TREADS=[
  [34,38,28],[35,40,31],[34,41,34],[34,42,37],[35,43,40],[36,46,43],[42,47,46],[43,46,49],
] as const;
const oxbowCut=[[34,27,39,32],[33,32,43,43],[39,40,48,49]] as const;
function earth(swampLink:boolean,denLink:boolean,oxbowLink:boolean):Box[]{
  const out:Box[]=[];
  for(let y=1;y<MASK.length*CELL_H-1;y++){
    const solid=(x:number)=>MASK[Math.floor(y/CELL_H)]![Math.floor(x/CELL_W)]==='1'&&
      ![...clear,...(swampLink?[TUGAI_POPLARS_EAST_CUT]:[]),...(denLink?TUGAI_POPLARS_DEN_CUT:[]),...(oxbowLink?oxbowCut:[])].some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<4*CELL_W-1;){
      if(!solid(x)){x++;continue;}
      const left=x++;
      while(x<4*CELL_W-1&&solid(x))x++;
      out.push([left,y,x-1,y]);
    }
  }
  return out;
}
const [l,r,roof]=a.reeds;
export function makeTugaiPoplars(reedsLink=false,swampLink=false,denLink=false,oxbowLink=false):RoomDef{
  return reworkTugai(build(ROOM,'Туранговая роща',10,9,[...MASK],{
    piers:[],sealBoundaries:true,
    blocks:[
      ...earth(swampLink,denLink,oxbowLink),...(denLink?[[8,23,38,23],[1,28,13,28]] as Box[]:[]),...(oxbowLink?[[14,28,33,32],[39,28,42,32]] as Box[]:[[14,28,42,32] as Box]),[43,30,43,32],[64,11,92,13],[54,30,54,32],[55,28,58,32],
      [14,23,24,23], // top of the pocket; not a silhouette suggesting the cache
    ],
    steps:[...TUGAI_POPLARS_TREADS,...(denLink?[[2,7,25] as const]:[]),...(oxbowLink?TUGAI_POPLARS_OXBOW_TREADS:[])].map(s=>[...s]),
    pockets:[[...a.blind]],
    water:[[a.mud[0],a.mud[2],a.mud[1],a.mud[2]]],
    openings:[...(reedsLink?[[l,roof,r,roof] as Box]:[]),...(swampLink?[[119,6,119,10] as Box]:[]),...(denLink?[[0,23,0,27] as Box]:[]),...(oxbowLink?[[43,50,46,50] as Box]:[])],
  },[
    {type:'start',x:a.start[0],y:a.start[1]},
    {type:'enemy',kind:'hopper',x:a.hopper[0],y:a.hopper[1],patrol:5},
    ...TUGAI_POPLAR_PURSES.map(p=>({type:'coins',...p,purse:true,concealed:true})),
  ],{
    zone:'tugai',indoor:false,sceneryDensity:0,platformRating:4,puzzleRating:1,
    note:'Сухие корни над мелкой грязью; под сводом шорох слышно раньше прыжка.',
  }));
}
