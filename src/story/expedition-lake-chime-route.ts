import type {SaveData} from '../game/save';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {BIRD_ROOM,BIRD_LAYOUT,isAuthoredBird} from '../world/bird-route';
import {LAKE_HORN_ROOM,LAKE_HORN_LAYOUT,isAuthoredLakeHorn} from '../world/lake-horn-route';
import {LAKE_CHIME_ROOM,LAKE_CHIME_GATE,LAKE_CHIME_LAYOUT as L,isAuthoredLakeChime} from '../world/lake-chime-route';
import {birdCheckpoint} from './expedition-bird-route';
import {lakeHornCheckpoint,lakeHornCheckpointFallback,type LakeHornNeighbors} from './expedition-lake-horn-route';
import {spyNetReady} from './expedition-spy-checkpoint';

type Neighbor=RoomDef|undefined;
type Face=readonly[number,number,number];
type Stand=readonly[number,number];
type Progress=Pick<SaveData,'flags'>;
type Archive=Parameters<typeof birdCheckpoint>[0];
export type LakeChimeBranch='bird'|'horn';
type Address=typeof LAKE_CHIME_ROOM|typeof BIRD_ROOM|typeof LAKE_HORN_ROOM;
export type ChimeAddresses=Readonly<Partial<Record<Address,Stand>>>;
export function lakeChimeAllows(s:Progress):boolean{return spyNetReady(s.flags);}
function hatch(r:RoomDef,[l,h,y]:Face,inward:1|-1):boolean{
  for(let x=l;x<=h;x++)if(r.rows[y]?.[x]!=='.'||r.rows[y+inward]?.[x]!=='.')return false;
  const gates=r.ents?.filter(e=>e.type==='gate'&&e.x===l&&e.y===y)??[];
  return gates.length===1&&gates[0]?.w===h-l+1&&gates[0]?.h===1&&gates[0]?.flag===LAKE_CHIME_GATE;
}
export function lakeChimePair(a:RoomDef,b:RoomDef):LakeChimeBranch|undefined{
  const other=a.id===LAKE_CHIME_ROOM?b.id:b.id===LAKE_CHIME_ROOM?a.id:'';
  return other===BIRD_ROOM?'bird':other===LAKE_HORN_ROOM?'horn':undefined;
}
export function lakeChimeLinked(chime:Neighbor,other:Neighbor,branch:LakeChimeBranch):boolean{
  if(!chime||!other||!isAuthoredLakeChime(chime)||!(branch==='bird'?isAuthoredBird(other):isAuthoredLakeHorn(other)))return false;
  const a=branch==='bird'?L.birdFloor:L.hornFloor,b=branch==='bird'?BIRD_LAYOUT.chime:LAKE_HORN_LAYOUT.chime;
  return chime.x*CELL_W+a[0]===other.x*CELL_W+b[0]&&chime.y*CELL_H+a[2]+1===other.y*CELL_H+b[2]&&a[1]-a[0]===b[1]-b[0]&&hatch(chime,a,-1)&&hatch(other,b,1);
}
export function lakeChimeCrossing(from:RoomDef,to:RoomDef,branch:LakeChimeBranch,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
  if(lakeChimePair(from,to)!==branch)return false;
  const leaving=from.id===LAKE_CHIME_ROOM;
  if(!lakeChimeLinked(leaving?from:to,leaving?to:from,branch))return false;
  const [l,r,edge]=branch==='bird'?(leaving?L.birdFloor:BIRD_LAYOUT.chime):(leaving?L.hornFloor:LAKE_HORN_LAYOUT.chime);
  return dir===(leaving?'d':'u')&&x>=l&&x<=r&&(y===edge||y===edge+(leaving?1:-1));
}
export type ChimeNeighbors={chime:Neighbor;bird:Neighbor;horn:Neighbor;crown:Neighbor;threads:Neighbor;hornNeighbors:LakeHornNeighbors};
export function lakeChimeHatch(room:RoomDef,at:readonly[number,number],n:ChimeNeighbors):boolean|undefined{
  const same=(f:Face)=>at[0]===f[0]&&at[1]===f[2];
  if(room.id===LAKE_CHIME_ROOM){
    if(same(L.birdFloor))return lakeChimeLinked(room,n.bird,'bird');
    if(same(L.hornFloor))return lakeChimeLinked(room,n.horn,'horn');
  }
  if(room.id===BIRD_ROOM&&same(BIRD_LAYOUT.chime))return lakeChimeLinked(n.chime,room,'bird');
  if(room.id===LAKE_HORN_ROOM&&same(LAKE_HORN_LAYOUT.chime))return lakeChimeLinked(n.chime,room,'horn');
}
export function lakeChimeGateProof(room:RoomDef,flag:string,s:Progress,at:readonly[number,number]|undefined,n:ChimeNeighbors):boolean|undefined{
  if(flag!==LAKE_CHIME_GATE||!at)return;
  const linked=lakeChimeHatch(room,at,n);
  return linked===undefined?undefined:lakeChimeAllows(s)&&linked;
}
function start(r:Neighbor,[x,y]:Stand):boolean{
  const starts=r?.ents?.filter(e=>e.type==='start')??[];
  return starts.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&r?.rows[y-1]?.[x]==='.'&&r.rows[y]?.[x]==='.'&&r.rows[y+1]?.[x]==='#';
}
/** Preserve both independent historical roots. The new visited loop cannot seed itself. */
export function lakeChimeCheckpoints(s:Archive,n:ChimeNeighbors):ChimeAddresses{
  const known=(id:string)=>Array.isArray(s.visited)&&s.visited.includes(id);
  const out:Partial<Record<Address,Stand>>={};
  const bird=birdCheckpoint(s,n.crown,n.bird,n.threads),horn=lakeHornCheckpoint(s,n.horn,n.hornNeighbors,n.crown,n.threads);
  if(bird)out[BIRD_ROOM]=bird;
  if(horn)out[LAKE_HORN_ROOM]=horn;
  if(!lakeChimeAllows(s))return out;
  const b=lakeChimeLinked(n.chime,n.bird,'bird'),h=lakeChimeLinked(n.chime,n.horn,'horn');
  if(known(LAKE_CHIME_ROOM)&&start(n.chime,L.start)&&(b&&bird||h&&horn))out[LAKE_CHIME_ROOM]=L.start;
  if(out[LAKE_CHIME_ROOM]){
    if(!bird&&b&&known(BIRD_ROOM)&&start(n.bird,BIRD_LAYOUT.start))out[BIRD_ROOM]=BIRD_LAYOUT.start;
    if(!horn&&h&&known(LAKE_HORN_ROOM)&&start(n.horn,LAKE_HORN_LAYOUT.start))out[LAKE_HORN_ROOM]=LAKE_HORN_LAYOUT.start;
  }
  return out;
}
export function lakeChimeFallback(s:Archive,prior:Neighbor,n:ChimeNeighbors):string{
  const a=lakeChimeCheckpoints(s,n);
  if(prior&&prior.id!==LAKE_CHIME_ROOM&&s.visited.includes(prior.id)&&prior.ents?.some(e=>e.type==='save'))return prior.id;
  if(a[BIRD_ROOM])return BIRD_ROOM;
  if(a[LAKE_HORN_ROOM])return LAKE_HORN_ROOM;
  return lakeHornCheckpointFallback(s,prior,n.horn,n.hornNeighbors,n.crown,n.threads);
}
