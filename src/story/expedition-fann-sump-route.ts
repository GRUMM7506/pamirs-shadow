import type {SaveData} from '../game/save';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {FANN_BELLOWS_ROOM,bellowsCheckpoint,isAuthoredFannBellows} from '../world/fann-bellows';
import {FANN_SUMP_ROOM,FANN_SUMP_GATE,FANN_SUMP_LAYOUT as L,isAuthoredFannSump} from '../world/fann-sump';

type Progress=Pick<SaveData,'abilities'>;
type Archive=Pick<SaveData,'abilities'|'flags'|'bosses'|'visited'>;
type Face=readonly[number,number,number];
export function sumpAllows(s:Progress):boolean{return Array.isArray(s.abilities)&&s.abilities.includes('swim');}
export function sumpPair(a:RoomDef,b:RoomDef):boolean{
  return a.id===FANN_BELLOWS_ROOM&&b.id===FANN_SUMP_ROOM||a.id===FANN_SUMP_ROOM&&b.id===FANN_BELLOWS_ROOM;
}
function authoredBellows(r:RoomDef):boolean{return isAuthoredFannBellows(r)&&r.x===-31&&r.y===24;}
function gate(room:RoomDef,x:number,y:number,w:number,h:number):boolean{
  const gates=room.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y)??[];
  return gates.length===1&&(gates[0]?.w??1)===w&&gates[0]?.h===h&&gates[0]?.flag===FANN_SUMP_GATE;
}
function wetHatch(room:RoomDef,[l,r,y]:Face,inward:1|-1):boolean{
  for(let x=l;x<=r;x++)if(room.rows[y]?.[x]!=='~'||room.rows[y+inward]?.[x]!=='~')return false;
  return gate(room,l,y,r-l+1,1);
}
function intake(room:RoomDef):boolean{
  const [l,r,y]=L.intake;
  // The cold dry catch prevents an unauthorized descent into deep
  // water. Its own shutter uses Swim, never the old membrane/Siphon gate.
  for(let x=l;x<=r;x++)if(room.rows[y]?.[x]!=='.'||room.rows[y-1]?.[x]!=='='||room.rows[y+1]?.[x]!=='~')return false;
  return gate(room,l,y,r-l+1,1);
}
export function sumpLinked(sump?:RoomDef,bellows?:RoomDef):boolean{
  if(!sump||!bellows||!isAuthoredFannSump(sump)||!authoredBellows(bellows))return false;
  const b=L.bellows,s=L.roof;
  return bellows.x*CELL_W+b[0]===sump.x*CELL_W+s[0]&&bellows.y*CELL_H+b[2]+1===sump.y*CELL_H+s[2]&&
    b[1]-b[0]===s[1]-s[0]&&wetHatch(bellows,b,-1)&&wetHatch(sump,s,1)&&intake(bellows);
}
export function sumpCrossing(from:RoomDef,to:RoomDef,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
  if(!sumpPair(from,to))return false;
  const leaving=from.id===FANN_SUMP_ROOM;
  if(!sumpLinked(leaving?from:to,leaving?to:from))return false;
  const [l,r,e]=leaving?L.roof:L.bellows;
  return dir===(leaving?'u':'d')&&x>=l&&x<=r&&(y===e||y===e+(leaving?-1:1));
}
export function sumpGateProof(room:RoomDef,flag:string,s:Progress,at?:readonly[number,number]):boolean|undefined{
  if(!at||flag!==FANN_SUMP_GATE)return;
  const matches=([l,,y]:Face)=>at[0]===l&&at[1]===y;
  if(authoredBellows(room)){
    if(matches(L.intake))return sumpAllows(s)&&intake(room);
    if(matches(L.bellows))return sumpAllows(s)&&wetHatch(room,L.bellows,-1)&&intake(room);
  }
  if(isAuthoredFannSump(room)&&matches(L.roof))return sumpAllows(s)&&wetHatch(room,L.roof,1);
  return undefined;
}
function dryStart(sump:RoomDef):boolean{
  const [x,y]=L.start,starts=sump.ents?.filter(e=>e.type==='start')??[];
  return starts.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&sump.rows[y-1]?.[x]==='.'&&
    sump.rows[y]?.[x]==='.'&&sump.rows[y+1]?.[x]==='#';
}
/** The first built approach remains rooted in the already legal Bellows;
 * an isolated Swim flag or a fabricated downstream address cannot replace
 * its old progression. The actual two way passage itself needs only Swim. */
export function sumpCheckpoint(s:Archive,sump?:RoomDef,bellows?:RoomDef,prior?:RoomDef):string{
  const visited=Array.isArray(s.visited)?s.visited:[];
  const root=Array.isArray(s.abilities)&&Array.isArray(s.bosses)
    ?bellowsCheckpoint(s):bellowsCheckpoint({...s,abilities:[],bosses:Array.isArray(s.bosses)?s.bosses:[]});
  if(sump&&visited.includes(FANN_SUMP_ROOM)&&visited.includes(FANN_BELLOWS_ROOM)&&root===FANN_BELLOWS_ROOM&&
    sumpAllows(s)&&sumpLinked(sump,bellows)&&dryStart(sump))return FANN_SUMP_ROOM;
  // Keep a genuine old samovar rather than treating the new dry niche as
  // an invented save point. Do not alter other rooms' existing recovery.
  if(prior&&prior.id!==FANN_SUMP_ROOM&&visited.includes(prior.id)&&prior.ents?.some(e=>e.type==='save'))return prior.id;
  return root;
}
