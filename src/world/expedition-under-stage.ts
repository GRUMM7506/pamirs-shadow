import {build} from './expedition-build';
import {CELL_H,CELL_W,type EntDef,type RoomDef} from './room';
import {RETAKE_LAYOUT as R,RETAKE_STAGE_GATE,RETAKE_STAGE_NEED} from './retake-route';
import {UNDER_STAGE_LAYOUT as a,UNDER_STAGE_MASK as MASK,UNDER_STAGE_ROOM as ROOM} from './under-stage-route';

type Box=[number,number,number,number];
const air:readonly Box[]=[
  [1,5,24,10],[19,7,27,14],[28,4,88,14],
];
function earth(retakeLink:boolean):Box[]{
  const cut:readonly Box[]=retakeLink?[...air,[89,8,110,14],[103,15,106,32]]:air;
  const rock:Box[]=[];
  for(let y=1;y<2*CELL_H-1;y++){
    const solid=(x:number)=>MASK[Math.floor(y/CELL_H)]![Math.floor(x/CELL_W)]==='1'&&
      !cut.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<4*CELL_W-1;){
      if(!solid(x)){x++;continue;}
      const l=x++;
      while(x<4*CELL_W-1&&solid(x))x++;
      rock.push([l,y,x-1,y]);
    }
  }
  return rock;
}
export function makeUnderStage(hallLink=false,retakeLink=false):RoomDef{
  const [x,t,b]=a.hall,[gx,gt,gb]=a.retreat;
  const [cl,cr,cy]=R.stage,[cx,ct,cb]=R.curtain;
  const openings:Box[]=hallLink?[[x,t,x,b]]:[];
  const retakeGates:EntDef[]=[];
  if(retakeLink){
    openings.push([cl,cy,cr,cy]);
    retakeGates.push({type:'gate',x:cl,y:cy,w:cr-cl+1,h:1,flag:RETAKE_STAGE_GATE,need:RETAKE_STAGE_NEED,style:'stone'},
      {type:'gate',x:cx,y:ct,w:1,h:cb-ct+1,flag:RETAKE_STAGE_GATE,need:RETAKE_STAGE_NEED,style:'stone'});
  }
  return build(ROOM,'Сцена',-6,20,[...MASK],{
    piers:[],sealBoundaries:true,
    openings,
    steps:retakeLink?R.stageTreads.map(f=>[cl,cr,f]):[],
    // The two real aprons are room for an ordinary retreat, not part of
    // the attack lane. Through the shutter the stage is entirely level.
    blocks:[...earth(retakeLink),[1,11,21,14],[22,13,25,14]],
  },[
    {type:'start',x:a.start[0],y:a.start[1]},
    {type:'boss',boss:'tigran',x:a.boss[0],y:a.boss[1]},
    {type:'gate',flag:'boss:tigran',style:'shutter',x:gx,y:gt,h:gb-gt+1},
    ...retakeGates,
  ],{zone:'under',boss:'tigran',music:'boss10',secret:true,indoor:true,sceneryDensity:0,platformRating:3,puzzleRating:1,
    note:'Высокий порог оставляет обратный путь к самовару. Граница поединка находится дальше, на ровном настиле.'});
}
