import type {SaveData} from '../game/save';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {STAIRS_ROOM,isAuthoredHomeStairs} from '../world/expedition-home-stairs';
import {HOME} from '../world/flooded-home';
import {ASHT_SALT_ROOM,isAuthoredAshtSalt} from '../world/asht-salt-route';
import {ASHT_CLOSET_ROOM,ASHT_CLOSET_ENTRY_GATE,ASHT_CLOSET_EXIT_GATE,ASHT_CLOSET_LAYOUT as L,isAuthoredAshtCloset} from '../world/asht-closet-route';
import {lakeDoorPositive} from './expedition-lake-door-route';

type Neighbor=RoomDef|undefined;
type Face=readonly[number,number,number];
type Progress=Pick<SaveData,'flags'|'abilities'>;
type Archive=Pick<SaveData,'flags'|'abilities'|'visited'|'bosses'|'collected'>;
export type ClosetBranch='stairs'|'salt';
export const CLOSET_DISCOVERY=ASHT_CLOSET_EXIT_GATE;
export function closetDiscovered(s:Pick<SaveData,'flags'>):boolean{return s.flags[CLOSET_DISCOVERY]===1;}
export function closetAllows(branch:ClosetBranch,s:Progress):boolean{return branch==='stairs'?(lakeDoorPositive(s.flags[HOME.kitchen])&&s.abilities.includes('light')):closetDiscovered(s);}
function hatch(r:RoomDef,[l,h,y]:Face,inward:1|-1,flag:string,lip='.'):boolean{
 for(let x=l;x<=h;x++)if(r.rows[y]?.[x]!=='.'||r.rows[y+inward]?.[x]!==lip)return false;
 const gates=r.ents?.filter(e=>e.type==='gate'&&e.x===l&&e.y===y)??[];
 return gates.length===1&&gates[0]?.w===h-l+1&&gates[0]?.h===1&&gates[0]?.flag===flag;
}
export function closetPair(a:RoomDef,b:RoomDef):ClosetBranch|undefined{
 const id=a.id===ASHT_CLOSET_ROOM?b.id:b.id===ASHT_CLOSET_ROOM?a.id:undefined;
 return id===STAIRS_ROOM?'stairs':id===ASHT_SALT_ROOM?'salt':undefined;
}
export function closetLinked(closet:Neighbor,neighbor:Neighbor,branch:ClosetBranch):boolean{
 if(!closet||!neighbor||!isAuthoredAshtCloset(closet)||closet.secret!==true)return false;
 if(branch==='stairs'?!isAuthoredHomeStairs(neighbor):!isAuthoredAshtSalt(neighbor))return false;
 const upper=branch==='stairs'?closet:neighbor,lower=branch==='stairs'?neighbor:closet;
 const a=branch==='stairs'?L.bottom:L.salt,b=branch==='stairs'?L.stairs:L.roof;
 const flag=branch==='stairs'?ASHT_CLOSET_ENTRY_GATE:ASHT_CLOSET_EXIT_GATE;
 return upper.x*CELL_W+a[0]===lower.x*CELL_W+b[0]&&upper.y*CELL_H+a[2]+1===lower.y*CELL_H+b[2]&&a[1]-a[0]===b[1]-b[0]&&
  hatch(upper,a,-1,flag,branch==='salt'?'=':'.')&&hatch(lower,b,1,flag);
}
export function closetCrossing(from:RoomDef,to:RoomDef,branch:ClosetBranch,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
 if(closetPair(from,to)!==branch)return false;
 const local=from.id===ASHT_CLOSET_ROOM;
 if(!closetLinked(local?from:to,local?to:from,branch))return false;
 const upper=branch==='stairs'?local:!local;
 const [l,r,edge]=local?(branch==='stairs'?L.bottom:L.roof):(branch==='stairs'?L.stairs:L.salt);
 return dir===(upper?'d':'u')&&x>=l&&x<=r&&(y===edge||y===edge+(upper?1:-1));
}
export function closetGateFace(room:RoomDef,at:readonly[number,number],closet:Neighbor,drying:Neighbor,roof:Neighbor):boolean|undefined{
 if(room.id===ASHT_CLOSET_ROOM&&at[0]===L.bottom[0]&&at[1]===L.bottom[2])return closetLinked(room,drying,'stairs');
 if(room.id===ASHT_CLOSET_ROOM&&at[0]===L.roof[0]&&at[1]===L.roof[2])return closetLinked(room,roof,'salt');
 if(room.id===STAIRS_ROOM&&at[0]===L.stairs[0]&&at[1]===L.stairs[2])return closetLinked(closet,room,'stairs');
 if(room.id===ASHT_SALT_ROOM&&at[0]===L.salt[0]&&at[1]===L.salt[2])return closetLinked(closet,room,'salt');
}
export function closetGateProof(room:RoomDef,flag:string,s:Progress,at:readonly[number,number]|undefined,closet:Neighbor,drying:Neighbor,roof:Neighbor):boolean|undefined{
 const branch=flag===ASHT_CLOSET_ENTRY_GATE?'stairs':flag===ASHT_CLOSET_EXIT_GATE?'salt':undefined;
 if(!branch)return;
 if(!closetAllows(branch,s))return false;
 const face=room.id===ASHT_CLOSET_ROOM?(branch==='stairs'?L.bottom:L.roof):branch==='stairs'&&room.id===STAIRS_ROOM?L.stairs:
  branch==='salt'&&room.id===ASHT_SALT_ROOM?L.salt:undefined;
 if(!face||at&&(at[0]!==face[0]||at[1]!==face[2]))return false;
 return closetGateFace(room,[face[0],face[2]],closet,drying,roof)===true;
}
export type ClosetNeighbors={closet:Neighbor;stairs:Neighbor;salt:Neighbor};
function dryStand(r:Neighbor,[x,y]:readonly[number,number]):boolean{
 return !!r&&r.rows[y-1]?.[x]==='.'&&r.rows[y]?.[x]==='.'&&r.rows[y+1]?.[x]==='#';
}
function stairsRoot(s:Archive,n:ClosetNeighbors):boolean{return s.visited.includes(STAIRS_ROOM)&&!!n.stairs&&isAuthoredHomeStairs(n.stairs)&&s.abilities.includes('swim')&&lakeDoorPositive(s.flags[HOME.quest])&&lakeDoorPositive(s.flags[HOME.kitchen]);}
export function closetCheckpoint(s:Archive,n:ClosetNeighbors):string{
 const rooted=stairsRoot(s,n),visited=s.visited.includes(ASHT_CLOSET_ROOM),starts=n.closet?.ents?.filter(e=>e.type==='start')??[];
 const actualStart=starts.length===1&&starts[0]?.x===L.start[0]&&starts[0]?.y===L.start[1]&&dryStand(n.closet,L.start);
 if(visited&&actualStart&&rooted&&closetAllows('stairs',s)&&closetLinked(n.closet,n.stairs,'stairs'))return ASHT_CLOSET_ROOM;
 return rooted?STAIRS_ROOM:'l_cave';
}
