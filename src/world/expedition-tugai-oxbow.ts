import {WILLOW_GATE,WILLOW_LAYOUT} from './willow-route';
import {OXBOW_BANK_NOTE} from '../story/expedition-tugai-oxbow';
import {build} from './expedition-build';
import {CELL_H,CELL_W,type RoomDef} from './room';
import {TUGAI_OXBOW_COINS,TUGAI_OXBOW_LAYOUT as a,TUGAI_OXBOW_MASK as MASK,TUGAI_OXBOW_ROOM as ROOM,TUGAI_OXBOW_SECRET,TUGAI_OXBOW_VESSEL} from './tugai-oxbow-route';

type Box=[number,number,number,number];
type Span=[number,number,number];
export const TUGAI_OXBOW_TREADS:readonly Span[]=[
  [13,16,2],[12,17,5],[12,17,8],[12,17,11],[12,18,14],[12,18,17],[12,19,20],[12,20,23],
  [27,43,26],[51,57,26],[63,73,28],[72,82,30],
  [93,102,31],[97,106,34],[98,108,37],[99,109,40],[100,109,43],[100,109,46],
];
const air:readonly Box[]=[
  [11,1,21,25],[17,20,68,25],[27,26,57,32],
  [61,22,82,29],[76,24,99,29],[91,22,112,30],
  [93,28,112,46],
];
export const TUGAI_OXBOW_HEART_TREAD=[92,111,28] as const;
function earth(heartLink:boolean,willowLink:boolean):Box[]{
  const rock:Box[]=[],[wl,wr,wy]=WILLOW_LAYOUT.oxbow.oxbow;
  const cuts=[...air,...(heartLink?[[87,22,118,27] as Box]:[]),...(willowLink?[[wl,46,wr,wy-1] as Box]:[])];
  for(let y=1;y<3*CELL_H-1;y++){
    const solid=(x:number)=>MASK[Math.floor(y/CELL_H)]![Math.floor(x/CELL_W)]==='1'&&
      !cuts.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<4*CELL_W-1;){
      if(!solid(x)){x++;continue;}
      const l=x++;
      while(x<4*CELL_W-1&&solid(x))x++;
      rock.push([l,y,x-1,y]);
    }
  }
  return rock;
}
export function makeTugaiOxbow(groveLink=false,heartLink=false,willowLink=false):RoomDef{
  const [sx,ex,y]=a.grove,[x0,t,x1,b]=a.blind;
  const [wl,wr,wy]=WILLOW_LAYOUT.oxbow.oxbow;
  return build(ROOM,'Старица',11,12,[...MASK],{
    piers:[],sealBoundaries:true,openings:[...(groveLink?[[sx,y,ex,y] as Box]:[]),...(heartLink?[[119,23,119,27] as Box]:[]),...(willowLink?[[wl,wy,wr,wy] as Box]:[])],
    blocks:[...earth(heartLink,willowLink),...(heartLink?[[112,28,118,28] as Box]:[]),[44,26,50,26],[45,30,50,33],[26,28,26,32],[58,28,58,32],[109,42,115,42]],
    steps:[...TUGAI_OXBOW_TREADS,...(heartLink?[TUGAI_OXBOW_HEART_TREAD]:[]),...(willowLink?[WILLOW_LAYOUT.oxbowBoard]:[])].map(s=>[...s]),
    water:[[...a.leftWater],[...a.rightWater]],pockets:[[...a.blind]],
  },[
    {type:'start',x:a.start[0],y:a.start[1]},
    ...(willowLink?[{type:'gate',x:wl,y:wy,w:wr-wl+1,h:1,style:'shutter',flag:WILLOW_GATE}]:[]),
    {type:'sign',x:a.surveySign[0],y:a.surveySign[1],wall:true,...OXBOW_BANK_NOTE},
    {type:'enemy',kind:'fish',x:a.fish[0],y:a.fish[1]},
    {type:'vessel',x:a.vessel[0],y:a.vessel[1],key:TUGAI_OXBOW_VESSEL,concealed:true},
    {type:'secret',x:x0,y:t,w:x1-x0+1,h:b-t+1,key:TUGAI_OXBOW_SECRET,concealSense:true},
    {type:'coins',x:a.purse[0],y:a.purse[1],key:TUGAI_OXBOW_COINS,amount:40,purse:true,concealed:true},
  ],{zone:'tugai',indoor:false,sceneryDensity:0,platformRating:4,puzzleRating:2,
    note:'Старая протока: настил остаётся сухим, а размытый берег даёт воздух тем, кто свернул под него.'});
}
