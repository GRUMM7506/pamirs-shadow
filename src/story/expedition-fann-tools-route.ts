import type {SaveData} from '../game/save';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {FANN_SUMP_ROOM,isAuthoredFannSump} from '../world/fann-sump';
import {FANN_TOOLS_ROOM,FANN_TOOLS_GATE,FANN_TOOLS_LAYOUT as L,isAuthoredFannTools} from '../world/fann-tools';
import {sumpAllows,sumpCheckpoint} from './expedition-fann-sump-route';

type Progress=Pick<SaveData,'abilities'>;
type Archive=Pick<SaveData,'abilities'|'flags'|'bosses'|'visited'>;
type Face=readonly[number,number,number];
export const toolsAllows=sumpAllows;
export function toolsPair(a:RoomDef,b:RoomDef):boolean{
  return a.id===FANN_SUMP_ROOM&&b.id===FANN_TOOLS_ROOM||a.id===FANN_TOOLS_ROOM&&b.id===FANN_SUMP_ROOM;
}
function dryFace(room:RoomDef,[x,t,b]:Face,inward:1|-1):boolean{
  // True dry two-column doorway and hard collar, not merely a gate
  // metadata record in a wall.
  for(let y=t;y<=b;y++)if(room.rows[y]?.[x]!=='.'||room.rows[y]?.[x+inward]!=='.')return false;
  if(room.rows[b+1]?.[x]!=='#'||room.rows[b+1]?.[x+inward]!=='#'||room.rows[t-1]?.[x]!=='#')return false;
  const gates=room.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===t)??[];
  return gates.length===1&&(gates[0]?.w??1)===1&&gates[0]?.h===b-t+1&&gates[0]?.flag===FANN_TOOLS_GATE;
}
export function toolsLinked(tools?:RoomDef,sump?:RoomDef):boolean{
  if(!tools||!sump||!isAuthoredFannTools(tools)||!isAuthoredFannSump(sump))return false;
  const a=L.sump,b=L.west;
  return sump.x*CELL_W+a[0]+1===tools.x*CELL_W+b[0]&&
    sump.y*CELL_H+a[1]===tools.y*CELL_H+b[1]&&a[2]-a[1]===b[2]-b[1]&&
    dryFace(sump,a,-1)&&dryFace(tools,b,1);
}
export function toolsCrossing(from:RoomDef,to:RoomDef,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
  if(!toolsPair(from,to))return false;
  const leaving=from.id===FANN_TOOLS_ROOM;
  if(!toolsLinked(leaving?from:to,leaving?to:from))return false;
  const [e,t,b]=leaving?L.west:L.sump;
  return dir===(leaving?'l':'r')&&y>=t&&y<=b&&(x===e||x===e+(leaving?-1:1));
}
export function toolsGateProof(room:RoomDef,flag:string,s:Progress,at?:readonly[number,number],neighbor?:RoomDef):boolean|undefined{
  if(!at||flag!==FANN_TOOLS_GATE)return;
  if(room.id===FANN_SUMP_ROOM&&at[0]===L.sump[0]&&at[1]===L.sump[1])
    return toolsAllows(s)&&toolsLinked(neighbor,room);
  if(room.id===FANN_TOOLS_ROOM&&at[0]===L.west[0]&&at[1]===L.west[1])
    return toolsAllows(s)&&toolsLinked(room,neighbor);
  return undefined;
}
function dryStart(tools:RoomDef):boolean{
  const [x,y]=L.start,starts=tools.ents?.filter(e=>e.type==='start')??[];
  return starts.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&tools.rows[y-1]?.[x]==='.'&&
    tools.rows[y]?.[x]==='.'&&tools.rows[y+1]?.[x]==='#';
}
export function toolsCheckpoint(s:Archive,tools?:RoomDef,sump?:RoomDef,bellows?:RoomDef,prior?:RoomDef):string{
  const visited=Array.isArray(s.visited)?s.visited:[];
  const root=sumpCheckpoint(s,sump,bellows,prior);
  if(tools&&visited.includes(FANN_TOOLS_ROOM)&&root===FANN_SUMP_ROOM&&toolsAllows(s)&&
    toolsLinked(tools,sump)&&dryStart(tools))return FANN_TOOLS_ROOM;
  if(prior&&prior.id!==FANN_TOOLS_ROOM&&prior.id!==FANN_SUMP_ROOM&&visited.includes(prior.id)&&prior.ents?.some(e=>e.type==='save'))return prior.id;
  return root;
}
