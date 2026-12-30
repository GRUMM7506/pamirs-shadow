import {UNDER_DROP_RETURN_SIGN} from '../story/expedition-under-drop';
import {build} from './expedition-build';
import {CELL_H,CELL_W,type RoomDef} from './room';
import {UNDER_DROP_LAYOUT as a,UNDER_DROP_MASK as MASK,UNDER_DROP_ROOM as ROOM,veilUnderDropFace} from './under-drop-route';

type Box=[number,number,number,number];
type Span=[number,number,number];
const air:readonly Box[]=[
  [39,1,51,6],[37,4,54,13],[37,11,54,18],[40,16,57,22],
  [52,18,68,26],[59,17,78,26],
];
export const UNDER_DROP_TREADS:readonly Span[]=[
  [43,46,2],[42,49,5],[39,47,8],[42,50,11],
  [38,47,14],[42,50,17],[43,51,20],
];
function earth(hallLink:boolean):Box[]{
  const cuts:readonly Box[]=hallLink?[...air,[79,23,88,27]]:air;
  const rock:Box[]=[];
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
export function makeUnderDrop(rootsLink=false,hallLink=false):RoomDef{
  const [l,r,y]=a.roof,[ex,et,eb]=a.hall;
  const room=build(ROOM,'Ниже карты',-13,19,[...MASK],{
    piers:[],sealBoundaries:true,openings:[...(rootsLink?[[l,y,r,y] as Box]:[]),...(hallLink?[[ex,et,ex,eb] as Box]:[])],
    // The familiar dry walk dislocates at the second floor. Both banks
    // remain standable at normal jump height; only the far bank has foes.
    blocks:[...earth(hallLink),[40,23,53,26],[54,25,57,26],[58,27,78,30]],
    steps:UNDER_DROP_TREADS.map(s=>[...s]),
  },[
    {type:'start',x:a.start[0],y:a.start[1]},
    {type:'sign',x:a.sign[0],y:a.sign[1],wall:true,...UNDER_DROP_RETURN_SIGN},
    {type:'enemy',kind:'static',x:a.still[0],y:a.still[1]},
    {type:'enemy',kind:'pixel',x:a.pixel[0],y:a.pixel[1]},
  ],{zone:'under',secret:true,indoor:true,sceneryDensity:0,platformRating:3,puzzleRating:2,
    note:'У второго сухого дна красный шов отмечает прежнюю стену; сверху остаётся путь в Корни гор.'});
  if(rootsLink)veilUnderDropFace(room.rows,a.roof);
  return room;
}
