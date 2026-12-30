import type {SaveData} from '../game/save';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {PAMIR_TRACK_ROOM,PAMIR_TRACK_LAYOUT,isAuthoredPamirTrack} from '../world/pamir-track-route';
import {PAMIR_TRACK10_ROOM,PAMIR_TRACK10_LAYOUT,isAuthoredPamirTrack10} from '../world/pamir-track10-route';
import {PAMIR_ROPE_ROOM,PAMIR_ROPE_GATE,PAMIR_ROPE_LAYOUT as L,isAuthoredPamirRope} from '../world/pamir-rope-route';
import {trackAllows,type TrackNeighbors} from './expedition-pamir-track-route';
import {trackTenCheckpoint,trackSnowReleased} from './expedition-pamir-track-ten-route';

type Neighbor=RoomDef|undefined;
type Face=readonly[number,number,number];
type Progress=Pick<SaveData,'flags'|'bosses'|'abilities'>;
type Archive=Parameters<typeof trackTenCheckpoint>[0];
export type RopeTrailBranch='snow'|'sled';
export function ropeTrailAllows(s:Progress):boolean{return trackAllows(s)&&trackSnowReleased(s);}
function hatch(r:RoomDef,[l,h,y]:Face,inward:1|-1,lip='.'):boolean{
 for(let x=l;x<=h;x++)if(r.rows[y]?.[x]!=='.'||r.rows[y+inward]?.[x]!==lip)return false;
 const gates=r.ents?.filter(e=>e.type==='gate'&&e.x===l&&e.y===y)??[];
 return gates.length===1&&gates[0]?.w===h-l+1&&gates[0]?.h===1&&gates[0]?.flag===PAMIR_ROPE_GATE;
}
export function ropeTrailPair(a:RoomDef,b:RoomDef):RopeTrailBranch|undefined{
 const neighbor=a.id===PAMIR_ROPE_ROOM?b.id:b.id===PAMIR_ROPE_ROOM?a.id:undefined;
 return neighbor===PAMIR_TRACK10_ROOM?'snow':neighbor===PAMIR_TRACK_ROOM?'sled':undefined;
}
export function ropeTrailLinked(rope:Neighbor,neighbor:Neighbor,branch:RopeTrailBranch):boolean{
 if(!rope||!neighbor||!isAuthoredPamirRope(rope))return false;
 if(branch==='snow'?!isAuthoredPamirTrack10(neighbor):!isAuthoredPamirTrack(neighbor))return false;
 const upper=branch==='snow'?rope:neighbor,lower=branch==='snow'?neighbor:rope;
 const topFace=branch==='snow'?L.bottom:PAMIR_TRACK_LAYOUT.rope,lowerFace=branch==='snow'?PAMIR_TRACK10_LAYOUT.future:L.roof;
 return upper.x*CELL_W+topFace[0]===lower.x*CELL_W+lowerFace[0]&&upper.y*CELL_H+topFace[2]+1===lower.y*CELL_H+lowerFace[2]&&
  topFace[1]-topFace[0]===lowerFace[1]-lowerFace[0]&&hatch(upper,topFace,-1,branch==='sled'?'=':'.')&&hatch(lower,lowerFace,1);
}
export function ropeTrailCrossing(from:RoomDef,to:RoomDef,branch:RopeTrailBranch,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
 if(ropeTrailPair(from,to)!==branch)return false;
 const fromRope=from.id===PAMIR_ROPE_ROOM;
 if(!ropeTrailLinked(fromRope?from:to,fromRope?to:from,branch))return false;
 const upper=branch==='snow'?fromRope:!fromRope;
 const [l,h,edge]=fromRope?(branch==='snow'?L.bottom:L.roof):(branch==='snow'?PAMIR_TRACK10_LAYOUT.future:PAMIR_TRACK_LAYOUT.rope);
 return dir===(upper?'d':'u')&&x>=l&&x<=h&&(y===edge||y===edge+(upper?1:-1));
}
export function ropeTrailGateFace(room:RoomDef,at:readonly[number,number],rope:Neighbor,snow:Neighbor,sled:Neighbor):boolean|undefined{
 if(room.id===PAMIR_ROPE_ROOM&&at[0]===L.bottom[0]&&at[1]===L.bottom[2])return ropeTrailLinked(room,snow,'snow');
 if(room.id===PAMIR_ROPE_ROOM&&at[0]===L.roof[0]&&at[1]===L.roof[2])return ropeTrailLinked(room,sled,'sled');
 if(room.id===PAMIR_TRACK10_ROOM&&at[0]===PAMIR_TRACK10_LAYOUT.future[0]&&at[1]===PAMIR_TRACK10_LAYOUT.future[2])return ropeTrailLinked(rope,room,'snow');
 if(room.id===PAMIR_TRACK_ROOM&&at[0]===PAMIR_TRACK_LAYOUT.rope[0]&&at[1]===PAMIR_TRACK_LAYOUT.rope[2])return ropeTrailLinked(rope,room,'sled');
}
export function ropeTrailGateProof(room:RoomDef,s:Progress,at:readonly[number,number]|undefined,rope:Neighbor,snow:Neighbor,sled:Neighbor):boolean{
 if(!ropeTrailAllows(s))return false;
 if(at)return ropeTrailGateFace(room,at,rope,snow,sled)===true;
 // AdjacentCells asks for the composite flag without a tile coordinate.
 // Its separate pair callback still validates the specific neighbor.
 return room.id===PAMIR_ROPE_ROOM?(ropeTrailLinked(room,snow,'snow')||ropeTrailLinked(room,sled,'sled')):
   room.id===PAMIR_TRACK10_ROOM?ropeTrailLinked(rope,room,'snow'):
   room.id===PAMIR_TRACK_ROOM?ropeTrailLinked(rope,room,'sled'):false;
}
export function ropeTrailCheckpoint(s:Archive,n:TrackNeighbors,two:Neighbor,three:Neighbor,four:Neighbor,five:Neighbor,six:Neighbor,seven:Neighbor,eight:Neighbor,nine:Neighbor,ten:Neighbor,rope:Neighbor):string{
 const prior=trackTenCheckpoint(s,n,two,three,four,five,six,seven,eight,nine,ten);
 if(prior!==PAMIR_TRACK10_ROOM||!ropeTrailAllows(s)||!s.visited.includes(PAMIR_ROPE_ROOM)||!rope||!ropeTrailLinked(rope,ten,'snow')||!ropeTrailLinked(rope,n.track,'sled'))return prior;
 const [x,y]=L.start,starts=rope.ents?.filter(e=>e.type==='start')??[];
 return starts.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&rope.rows[y-1]?.[x]==='.'&&rope.rows[y]?.[x]==='.'&&rope.rows[y+1]?.[x]==='#'?PAMIR_ROPE_ROOM:prior;
}
