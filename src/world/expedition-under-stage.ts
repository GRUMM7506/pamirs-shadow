import {build} from './expedition-build';
import {CELL_H,CELL_W,type RoomDef} from './room';
import {UNDER_STAGE_LAYOUT as a,UNDER_STAGE_MASK as MASK,UNDER_STAGE_ROOM as ROOM} from './under-stage-route';

type Box=[number,number,number,number];
const air:readonly Box[]=[
  [1,5,24,10],[19,7,27,14],[28,4,88,14],
];
function earth():Box[]{
  const rock:Box[]=[];
  for(let y=1;y<2*CELL_H-1;y++){
    const solid=(x:number)=>MASK[Math.floor(y/CELL_H)]![Math.floor(x/CELL_W)]==='1'&&
      !air.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<4*CELL_W-1;){
      if(!solid(x)){x++;continue;}
      const l=x++;
      while(x<4*CELL_W-1&&solid(x))x++;
      rock.push([l,y,x-1,y]);
    }
  }
  return rock;
}
export function makeUnderStage(hallLink=false):RoomDef{
  const [x,t,b]=a.hall,[gx,gt,gb]=a.retreat;
  return build(ROOM,'Сцена',-6,20,[...MASK],{
    piers:[],sealBoundaries:true,
    openings:hallLink?[[x,t,x,b]]:[],
    // The two real aprons are room for an ordinary retreat, not part of
    // the attack lane. Through the shutter the stage is entirely level.
    blocks:[...earth(),[1,11,21,14],[22,13,25,14]],
  },[
    {type:'start',x:a.start[0],y:a.start[1]},
    {type:'boss',boss:'tigran',x:a.boss[0],y:a.boss[1]},
    {type:'gate',flag:'boss:tigran',style:'shutter',x:gx,y:gt,h:gb-gt+1},
  ],{zone:'under',boss:'tigran',music:'boss10',secret:true,indoor:true,sceneryDensity:0,platformRating:3,puzzleRating:1,
    note:'Высокий порог оставляет обратный путь к самовару. Граница поединка находится дальше, на ровном настиле.'});
}
