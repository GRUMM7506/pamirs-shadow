import {UNDER_HALL_WALL_NOTE} from '../story/expedition-under-hall';
import {FRAME_GATE,FRAME_LAYOUT as F} from './frame-route';
import {build} from './expedition-build';
import {CELL_H,CELL_W,type RoomDef} from './room';
import {UNDER_HALL_LAYOUT as a,UNDER_HALL_MASK as MASK,UNDER_HALL_PURSE,UNDER_HALL_CACHE_SKIN,UNDER_HALL_ROOM as ROOM} from './under-hall-route';

type Box=[number,number,number,number];
type Span=[number,number,number];
const air:readonly Box[]=[
  [1,5,29,10],[11,10,18,22],
  [24,5,45,13],[39,5,74,13],[66,4,91,10],
  [86,6,100,12],[96,5,108,10],
];
export const UNDER_HALL_TREADS:readonly Span[]=[
  [11,15,11],[12,17,14],[11,16,17],[12,17,20],
  [46,51,11],[57,63,11],
];
function earth(stageLink:boolean,frameLink:boolean):Box[]{
  const cuts:readonly Box[]=[...air,...(stageLink?[[109,6,118,10] as Box]:[]),
    ...(frameLink?[[F.hall[0],23,F.hall[1],32] as Box]:[])];
  const rock:Box[]=[];
  for(let y=1;y<2*CELL_H-1;y++){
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
export function makeUnderHall(dropLink=false,stageLink=false,frameLink=false):RoomDef{
  const [x,t,b]=a.drop,[ex,et,eb]=a.stage,[fl,fr,fy]=F.hall;
  const hall=build(ROOM,'Недописанный зал',-10,20,[...MASK],{
    piers:[],sealBoundaries:true,openings:[...(dropLink?[[x,t,x,b] as Box]:[]),...(stageLink?[[ex,et,ex,eb] as Box]:[]),...(frameLink?[[fl,fy,fr,fy] as Box]:[])],
    // The catch lies only three tiles below either real bank. No earlier
    // landing commits a visitor to combat or to a non-returnable descent.
    blocks:[...earth(stageLink,frameLink),[16,11,24,13],[31,11,40,13],[71,11,86,13],[97,11,108,12],[5,19,10,19]],
    steps:[...UNDER_HALL_TREADS.map((s):Span=>[...s]),...(frameLink?F.hallTreads.map((v):Span=>[fl,fr,v]):[])],pockets:[[...a.blind]],
  },[
    {type:'start',x:a.start[0],y:a.start[1]},
    ...(frameLink?[{type:'gate',x:fl,y:fy,w:fr-fl+1,h:1,flag:FRAME_GATE,style:'stone'}]:[]),
    {type:'save',x:a.save[0],y:a.save[1]},
    {type:'sign',x:a.note[0],y:a.note[1],wall:true,...UNDER_HALL_WALL_NOTE},
    {type:'enemy',kind:'echo',x:a.echo[0],y:a.echo[1]},
    {type:'coins',x:a.purse[0],y:a.purse[1],key:UNDER_HALL_PURSE,amount:15,purse:true,concealed:true},
  ],{zone:'under',secret:true,indoor:true,sceneryDensity:0,platformRating:4,puzzleRating:1,
    note:'На первой сухой полке можно отдохнуть. Дальше под разорванными штрихами остаются настоящие опоры.'});
  const {x:skinX,top,bottom}=UNDER_HALL_CACHE_SKIN;
  for(let y=top;y<=bottom;y++)hall.rows[y]=hall.rows[y]!.slice(0,skinX)+'%'+hall.rows[y]!.slice(skinX+1);
  return hall;
}
