import type {SaveData} from '../game/save';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {FANN_CHAIN_ROOM,FANN_CHAIN_LAYOUT as L,isAuthoredFannChain} from '../world/fann-chain';
import {FANN_BUCKET_ROOM,bucketCheckpoint,isAuthoredFannBucket} from '../world/fann-bucket';

type Archive=Pick<SaveData,'abilities'|'flags'|'bosses'|'visited'>;
type Face=readonly[number,number,number];
export function chainPair(a:RoomDef,b:RoomDef):boolean{
  return a.id===FANN_BUCKET_ROOM&&b.id===FANN_CHAIN_ROOM||a.id===FANN_CHAIN_ROOM&&b.id===FANN_BUCKET_ROOM;
}
function dryFace(room:RoomDef,[x,t,b]:Face,inward:1|-1):boolean{
  for(let y=t;y<=b;y++)if(room.rows[y]?.[x]!=='.'||room.rows[y]?.[x+inward]!=='.')return false;
  if(room.rows[b+1]?.[x]!=='#'||room.rows[b+1]?.[x+inward]!=='#'||room.rows[t-1]?.[x]!=='#')return false;
  // This authored pair has no requirement at all. Do not interpret a
  // fabricated lock/metadata record as an ungated atlas edge.
  return !room.ents?.some(e=>e.type==='gate'&&e.x<=x&&e.x+(typeof e.w==='number'?e.w:1)>x&&
    e.y<=b&&e.y+(typeof e.h==='number'?e.h:1)>t);
}
export function chainLinked(chain?:RoomDef,bucket?:RoomDef):boolean{
  if(!chain||!bucket||!isAuthoredFannChain(chain)||!isAuthoredFannBucket(bucket)||bucket.x!==-34||bucket.y!==18)return false;
  const a=L.bucket,b=L.east;
  return chain.x*CELL_W+b[0]+1===bucket.x*CELL_W+a[0]&&
    chain.y*CELL_H+b[1]===bucket.y*CELL_H+a[1]&&a[2]-a[1]===b[2]-b[1]&&
    dryFace(chain,b,-1)&&dryFace(bucket,a,1);
}
export function chainCrossing(from:RoomDef,to:RoomDef,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
  if(!chainPair(from,to))return false;
  const leaving=from.id===FANN_CHAIN_ROOM;
  if(!chainLinked(leaving?from:to,leaving?to:from))return false;
  const [e,t,b]=leaving?L.east:L.bucket;
  return dir===(leaving?'r':'l')&&y>=t&&y<=b&&(x===e||x===e+(leaving?1:-1));
}
function dryStart(chain:RoomDef):boolean{
  const [x,y]=L.start,starts=chain.ents?.filter(e=>e.type==='start')??[];
  return starts.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&chain.rows[y-1]?.[x]==='.'&&
    chain.rows[y]?.[x]==='.'&&chain.rows[y+1]?.[x]==='#';
}
export function chainCheckpoint(s:Archive,chain?:RoomDef,bucket?:RoomDef,prior?:RoomDef):string{
  const visited=Array.isArray(s.visited)?s.visited:[];
  const root=Array.isArray(s.abilities)&&Array.isArray(s.bosses)?bucketCheckpoint(s):
    bucketCheckpoint({...s,abilities:[],bosses:Array.isArray(s.bosses)?s.bosses:[]});
  if(chain&&root===FANN_BUCKET_ROOM&&visited.includes(FANN_CHAIN_ROOM)&&visited.includes(FANN_BUCKET_ROOM)&&
    chainLinked(chain,bucket)&&dryStart(chain))return FANN_CHAIN_ROOM;
  if(prior&&prior.id!==FANN_CHAIN_ROOM&&visited.includes(prior.id)&&prior.ents?.some(e=>e.type==='save'))return prior.id;
  return root;
}
