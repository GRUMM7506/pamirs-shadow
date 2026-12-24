import type {SaveData} from '../game/save';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {LAKE_HORN_ROOM,LAKE_HORN_GATE,LAKE_HORN_LAYOUT as L,isAuthoredLakeHorn} from '../world/lake-horn-route';
import {BIRD_ROOM,isAuthoredBird} from '../world/bird-route';
import {BEACH_OVERLOOK_ROOM,BEACH_OVERLOOK_LAYOUT,beachOverlookCheckpoint,isAuthoredBeachOverlook} from '../world/expedition-beach-overlook';
import {CLOUD_WHEEL_ROOM,CLOUD_WHEEL_LAYOUT,cloudWheelCheckpoint,isAuthoredCloudWheel} from '../world/expedition-cloud-wheel';
import {UPPER_PIER_ROOM,UPPER_PIER_LAYOUT,UPPER_PIER_NET} from '../world/expedition-upper-pier';
import {birdCheckpoint,birdCheckpointFallback} from './expedition-bird-route';
import {spyNetReady} from './expedition-spy-checkpoint';

export type LakeHornBranch='beach'|'bird'|'wheel';
export type LakeHornNeighbors=Readonly<Partial<Record<LakeHornBranch,RoomDef|undefined>>>;
type Progress=Pick<SaveData,'flags'>;
type Archive=Pick<SaveData,'flags'|'abilities'|'visited'|'bosses'>;
type Face=readonly[number,number,number];
type Stand=readonly[number,number];
export const LAKE_HORN_WHEEL_ENTERED='lake_horn_wheel_entered';

export function lakeHornAllows(s:Progress):boolean{return spyNetReady(s.flags);}
export function lakeHornPair(from:RoomDef,to:RoomDef):LakeHornBranch|undefined{
  const other=from.id===LAKE_HORN_ROOM?to.id:to.id===LAKE_HORN_ROOM?from.id:'';
  return other===BEACH_OVERLOOK_ROOM?'beach':other===BIRD_ROOM?'bird':other===CLOUD_WHEEL_ROOM?'wheel':undefined;
}
function hatch(room:RoomDef,[l,r,y]:Face,inside:1|-1):boolean{
  for(let x=l;x<=r;x++)if(room.rows[y]?.[x]!=='.'||room.rows[y+inside]?.[x]!=='.')return false;
  const gates=room.ents?.filter(e=>e.type==='gate'&&e.x===l&&e.y===y)??[];
  return gates.length===1&&gates[0]?.w===r-l+1&&gates[0]?.h===1&&gates[0]?.flag===LAKE_HORN_GATE;
}
function lane(room:RoomDef,[x,t,b]:Face,inside:1|-1,flag=LAKE_HORN_GATE,strict=true):boolean{
  for(let y=t;y<=b;y++)if(room.rows[y]?.[x]!=='.'||strict&&room.rows[y]?.[x+inside]!=='.')return false;
  if(room.rows[b+1]?.[x]!=='#'||strict&&room.rows[b+1]?.[x+inside]!=='#')return false;
  const gates=room.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===t)??[];
  return gates.length===1&&(gates[0]?.w??1)===1&&gates[0]?.h===b-t+1&&gates[0]?.flag===flag;
}
function sideLink(west:RoomDef,east:RoomDef,w:Face,e:Face,strict=true):boolean{
  const offset=(east.y-west.y)*CELL_H;
  return west.x*CELL_W+w[0]+1===east.x*CELL_W+e[0]&&w[1]===e[1]+offset&&w[2]===e[2]+offset&&
    lane(west,w,-1,UPPER_PIER_NET,strict)&&lane(east,e,1,UPPER_PIER_NET,strict);
}
export function lakeHornLinked(horn?:RoomDef,neighbor?:RoomDef,branch:LakeHornBranch='beach'):boolean{
  if(!horn||!neighbor||!isAuthoredLakeHorn(horn))return false;
  if(branch==='bird')return isAuthoredBird(neighbor)&&sideLink(neighbor,horn,L.bird,L.hornBird);
  if(branch==='wheel')return isAuthoredCloudWheel(neighbor)&&sideLink(horn,neighbor,L.hornWheel,L.wheel);
  const h=L.hornBeach,n=L.beach;
  return isAuthoredBeachOverlook(neighbor)&&horn.x*CELL_W+h[0]===neighbor.x*CELL_W+n[0]&&
    horn.y*CELL_H+h[2]+1===neighbor.y*CELL_H+n[2]&&h[1]-h[0]===n[1]-n[0]&&
    hatch(horn,h,-1)&&hatch(neighbor,n,1);
}
export function lakeHornCrossing(from:RoomDef,to:RoomDef,branch:LakeHornBranch,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
  const leaving=from.id===LAKE_HORN_ROOM;
  if(!lakeHornLinked(leaving?from:to,leaving?to:from,branch))return false;
  if(branch==='beach'){
    const [l,r,edge]=leaving?L.hornBeach:L.beach;
    return dir===(leaving?'d':'u')&&x>=l&&x<=r&&(y===edge||y===edge+(leaving?1:-1));
  }
  const right=branch==='wheel'?leaving:!leaving;
  const [edge,t,b]=branch==='wheel'?(leaving?L.hornWheel:L.wheel):(leaving?L.hornBird:L.bird);
  return dir===(right?'r':'l')&&(x===edge||x===edge+(right?1:-1))&&y>=t&&y<=b;
}
export function lakeHornGateProof(room:RoomDef,flag:string,s:Progress,at?:readonly[number,number]):boolean|undefined{
  if(!at||flag!==LAKE_HORN_GATE)return;
  const match=(x:number,y:number)=>at[0]===x&&at[1]===y;
  if(isAuthoredLakeHorn(room)){
    if(match(L.hornBeach[0],L.hornBeach[2]))return lakeHornAllows(s)&&hatch(room,L.hornBeach,-1);
    if(match(L.hornBird[0],L.hornBird[1]))return lakeHornAllows(s)&&lane(room,L.hornBird,1);
    if(match(L.hornWheel[0],L.hornWheel[1]))return lakeHornAllows(s)&&lane(room,L.hornWheel,-1);
  }
  if(isAuthoredBeachOverlook(room)&&match(L.beach[0],L.beach[2]))return lakeHornAllows(s)&&hatch(room,L.beach,1);
  if(isAuthoredBird(room)&&match(L.bird[0],L.bird[1]))return lakeHornAllows(s)&&lane(room,L.bird,-1);
  if(isAuthoredCloudWheel(room)&&match(L.wheel[0],L.wheel[1]))return lakeHornAllows(s)&&lane(room,L.wheel,1);
  return undefined;
}
function stand(room:RoomDef,[x,y]:Stand,board=false):boolean{
  return room.rows[y-1]?.[x]==='.'&&room.rows[y]?.[x]==='.'&&(room.rows[y+1]?.[x]==='#'||board&&room.rows[y+1]?.[x]==='=');
}
function start(room:RoomDef,at:Stand,board=false):boolean{
  const starts=room.ents?.filter(e=>e.type==='start')??[];
  return starts.length===1&&starts[0]?.x===at[0]&&starts[0]?.y===at[1]&&stand(room,at,board);
}

/** Real additional west arrival only; never substitutes for the cage's
 * historic checkpoint, the flume-drive receipt or any prior story flag. */
export function lakeHornWheelArrival(s:Archive,horn?:RoomDef,wheel?:RoomDef):Stand|undefined{
  if(!wheel||cloudWheelCheckpoint(s)===CLOUD_WHEEL_ROOM||
    !s.visited.includes(LAKE_HORN_ROOM)||!s.visited.includes(CLOUD_WHEEL_ROOM)||!lakeHornAllows(s)||
    !lakeHornLinked(horn,wheel,'wheel')||!stand(wheel,L.wheelResume))return;
  return L.wheelResume;
}
export function lakeHornWheelResume(s:Archive,horn?:RoomDef,wheel?:RoomDef):Stand|undefined{
  return s.flags[LAKE_HORN_WHEEL_ENTERED]===1?lakeHornWheelArrival(s,horn,wheel):undefined;
}

function oldBeachReturn(s:Archive,beach?:RoomDef,crown?:RoomDef,threads?:RoomDef):boolean{
  return !!beach&&!!crown&&isAuthoredBeachOverlook(beach)&&lakeHornAllows(s)&&
    birdCheckpointFallback(s,undefined,crown,threads)===UPPER_PIER_ROOM&&
    beachOverlookCheckpoint(s)===BEACH_OVERLOOK_ROOM&&start(beach,BEACH_OVERLOOK_LAYOUT.entry)&&
    sideLink(crown,beach,UPPER_PIER_LAYOUT.futureBeach,BEACH_OVERLOOK_LAYOUT.crown,false);
}
function oldWheelReturn(s:Archive,wheel?:RoomDef,beach?:RoomDef,crown?:RoomDef,threads?:RoomDef):boolean{
  return !!wheel&&!!beach&&isAuthoredCloudWheel(wheel)&&oldBeachReturn(s,beach,crown,threads)&&
    cloudWheelCheckpoint(s)===CLOUD_WHEEL_ROOM&&start(wheel,CLOUD_WHEEL_LAYOUT.start,true)&&
    sideLink(beach,wheel,BEACH_OVERLOOK_LAYOUT.futureWheel,CLOUD_WHEEL_LAYOUT.beach,false);
}
function knownBranch(s:Archive,horn?:RoomDef,neighbors:LakeHornNeighbors={},crown?:RoomDef,threads?:RoomDef):LakeHornBranch|undefined{
  if(lakeHornWheelResume(s,horn,neighbors.wheel))return 'wheel';
  if(s.visited.includes(BEACH_OVERLOOK_ROOM)&&oldBeachReturn(s,neighbors.beach,crown,threads)&&lakeHornLinked(horn,neighbors.beach,'beach'))return 'beach';
  if(birdCheckpoint(s,crown,neighbors.bird,threads)&&lakeHornLinked(horn,neighbors.bird,'bird'))return 'bird';
  if(s.visited.includes(CLOUD_WHEEL_ROOM)&&oldWheelReturn(s,neighbors.wheel,neighbors.beach,crown,threads)&&lakeHornLinked(horn,neighbors.wheel,'wheel'))return 'wheel';
  return undefined;
}
export function lakeHornCheckpoint(s:Archive,horn?:RoomDef,neighbors:LakeHornNeighbors={},crown?:RoomDef,threads?:RoomDef):Stand|undefined{
  if(!horn||!isAuthoredLakeHorn(horn)||!s.visited.includes(LAKE_HORN_ROOM)||!lakeHornAllows(s)||!start(horn,L.start)||
    !knownBranch(s,horn,neighbors,crown,threads))return;
  return L.start;
}
export function lakeHornCheckpointFallback(s:Archive,prior?:RoomDef,horn?:RoomDef,neighbors:LakeHornNeighbors={},crown?:RoomDef,threads?:RoomDef):string{
  if(prior&&prior.id!==LAKE_HORN_ROOM&&s.visited.includes(prior.id)&&prior.ents?.some(e=>e.type==='save'))return prior.id;
  if(s.visited.includes(BEACH_OVERLOOK_ROOM)&&oldBeachReturn(s,neighbors.beach,crown,threads))return BEACH_OVERLOOK_ROOM;
  if(birdCheckpoint(s,crown,neighbors.bird,threads))return BIRD_ROOM;
  if(lakeHornWheelResume(s,horn,neighbors.wheel)||s.visited.includes(CLOUD_WHEEL_ROOM)&&oldWheelReturn(s,neighbors.wheel,neighbors.beach,crown,threads))return CLOUD_WHEEL_ROOM;
  return birdCheckpointFallback(s,prior?.id===LAKE_HORN_ROOM?undefined:prior,crown,threads);
}
