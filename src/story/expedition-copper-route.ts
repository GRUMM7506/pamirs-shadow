import type {SaveData} from '../game/save';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {OBSERVATORY} from '../world/observatory';
import {OBSERVATORY_SHUTTER_ROOM,isAuthoredObservatoryShutter} from '../world/observatory-shutter-route';
import {observatoryShutterCheckpoint} from '../world/expedition-observatory-shutter';
import {RETURN_VANE_ROOM,isAuthoredReturnVane,returnVaneCheckpoint} from '../world/expedition-return-vane';
import {PAMIR_COPPER_ROOM,PAMIR_COPPER_ENTRY_GATE,PAMIR_COPPER_EXIT_GATE,PAMIR_COPPER_LAYOUT as L,isAuthoredPamirCopper} from '../world/copper-route';
import {trackLeopardWon} from './expedition-pamir-track-route';
type Neighbor=RoomDef|undefined;
type Face=readonly[number,number,number];
type Progress=Pick<SaveData,'flags'|'abilities'|'bosses'>;
type Archive=Progress&Pick<SaveData,'visited'>;
export type CopperBranch='shutter'|'vane';
export const COPPER_DISCOVERY=PAMIR_COPPER_EXIT_GATE;
export function copperDiscovered(s:Pick<SaveData,'flags'>):boolean{return s.flags[COPPER_DISCOVERY]===1;}
export function copperAllows(branch:CopperBranch,s:Progress):boolean{return branch==='shutter'?trackLeopardWon(s)&&Number.isFinite(s.flags[OBSERVATORY.shutter])&&(s.flags[OBSERVATORY.shutter]??0)>0:copperDiscovered(s);}
export function copperTrialAllows(s:Progress):boolean{return copperAllows('shutter',s)&&Array.isArray(s.abilities)&&s.abilities.includes('hook');}
function hatch(r:RoomDef,[l,h,y]:Face,inward:1|-1,flag:string,lip='.'):boolean{
 for(let x=l;x<=h;x++)if(r.rows[y]?.[x]!=='.'||r.rows[y+inward]?.[x]!==lip)return false;
 const gates=r.ents?.filter(e=>e.type==='gate'&&e.x===l&&e.y===y)??[];
 return gates.length===1&&gates[0]?.w===h-l+1&&gates[0]?.h===1&&gates[0]?.flag===flag;
}
export function copperPair(a:RoomDef,b:RoomDef):CopperBranch|undefined{
 const other=a.id===PAMIR_COPPER_ROOM?b.id:b.id===PAMIR_COPPER_ROOM?a.id:undefined;
 return other===OBSERVATORY_SHUTTER_ROOM?'shutter':other===RETURN_VANE_ROOM?'vane':undefined;
}
export function copperLinked(copper:Neighbor,other:Neighbor,branch:CopperBranch):boolean{
 if(!copper||!other||!isAuthoredPamirCopper(copper)||copper.secret!==true)return false;
 if(branch==='shutter'?!isAuthoredObservatoryShutter(other):!isAuthoredReturnVane(other)||other.x!==19||other.y!==-7)return false;
 const upper=branch==='shutter'?other:copper,lower=branch==='shutter'?copper:other,a=branch==='shutter'?L.shutter:L.bottom,b=branch==='shutter'?L.roof:L.vane;
 const flag=branch==='shutter'?PAMIR_COPPER_ENTRY_GATE:PAMIR_COPPER_EXIT_GATE;
 return upper.x*CELL_W+a[0]===lower.x*CELL_W+b[0]&&upper.y*CELL_H+a[2]+1===lower.y*CELL_H+b[2]&&a[1]-a[0]===b[1]-b[0]&&
  hatch(upper,a,-1,flag)&&hatch(lower,b,1,flag);
}
export function copperCrossing(from:RoomDef,to:RoomDef,branch:CopperBranch,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
 if(copperPair(from,to)!==branch)return false;const local=from.id===PAMIR_COPPER_ROOM;
 if(!copperLinked(local?from:to,local?to:from,branch))return false;
 const upper=branch==='shutter'?!local:local,[l,r,e]=local?(branch==='shutter'?L.roof:L.bottom):(branch==='shutter'?L.shutter:L.vane);
 return dir===(upper?'d':'u')&&x>=l&&x<=r&&(y===e||y===e+(upper?1:-1));
}
export function copperGateFace(room:RoomDef,at:readonly[number,number],copper:Neighbor,shutter:Neighbor,vane:Neighbor):boolean|undefined{
 if(room.id===PAMIR_COPPER_ROOM&&at[0]===L.roof[0]&&at[1]===L.roof[2])return copperLinked(room,shutter,'shutter');
 if(room.id===PAMIR_COPPER_ROOM&&at[0]===L.bottom[0]&&at[1]===L.bottom[2])return copperLinked(room,vane,'vane');
 if(room.id===OBSERVATORY_SHUTTER_ROOM&&at[0]===L.shutter[0]&&at[1]===L.shutter[2])return copperLinked(copper,room,'shutter');
 if(room.id===RETURN_VANE_ROOM&&at[0]===L.vane[0]&&at[1]===L.vane[2])return copperLinked(copper,room,'vane');
}
export function copperGateProof(room:RoomDef,flag:string,s:Progress,at:readonly[number,number]|undefined,copper:Neighbor,shutter:Neighbor,vane:Neighbor):boolean|undefined{
 const branch=flag===PAMIR_COPPER_ENTRY_GATE?'shutter':flag===PAMIR_COPPER_EXIT_GATE?'vane':undefined;if(!branch)return;
 const face=room.id===PAMIR_COPPER_ROOM?(branch==='shutter'?L.roof:L.bottom):branch==='shutter'&&room.id===OBSERVATORY_SHUTTER_ROOM?L.shutter:branch==='vane'&&room.id===RETURN_VANE_ROOM?L.vane:undefined;
 // The old Beacon aperture shares this composite key. Its historical
 // gate reader without a coordinate remains unaffected; Copper's exact
 // neighbor callback separately checks both actual faces and strict proof.
 if(branch==='shutter'&&room.id===OBSERVATORY_SHUTTER_ROOM&&!at)return undefined;
 if(!face||at&&(at[0]!==face[0]||at[1]!==face[2]))return branch==='vane'?false:undefined;
 return copperAllows(branch,s)&&copperGateFace(room,[face[0],face[2]],copper,shutter,vane)===true;
}
export type CopperNeighbors={copper:Neighbor;shutter:Neighbor;vane:Neighbor};
function dryStand(r:Neighbor,[x,y]:readonly[number,number]):boolean{return !!r&&r.rows[y-1]?.[x]==='.'&&r.rows[y]?.[x]==='.'&&r.rows[y+1]?.[x]==='#';}
export function copperCheckpoint(s:Archive,n:CopperNeighbors):string{
 // Old checkpoint policies remain the authority: never create upstream
 // victory, relief, shutter or reply history from this alternate aperture.
 if(!Array.isArray(s.abilities)||!Array.isArray(s.bosses)||!Array.isArray(s.visited))return returnVaneCheckpoint({...s,abilities:[],bosses:[]});
 const shutterRoot=s.visited.includes(OBSERVATORY_SHUTTER_ROOM)&&!!n.shutter&&isAuthoredObservatoryShutter(n.shutter)&&observatoryShutterCheckpoint(s)===OBSERVATORY_SHUTTER_ROOM&&copperAllows('shutter',s);
 const vaneRoot=s.visited.includes(RETURN_VANE_ROOM)&&!!n.vane&&isAuthoredReturnVane(n.vane)&&returnVaneCheckpoint(s)===RETURN_VANE_ROOM;
 const starts=n.copper?.ents?.filter(e=>e.type==='start')??[],actual=starts.length===1&&starts[0]?.x===L.start[0]&&starts[0]?.y===L.start[1]&&dryStand(n.copper,L.start);
 if(s.visited.includes(PAMIR_COPPER_ROOM)&&actual&&((shutterRoot&&copperLinked(n.copper,n.shutter,'shutter'))||(vaneRoot&&copperDiscovered(s)&&copperLinked(n.copper,n.vane,'vane'))))return PAMIR_COPPER_ROOM;
 if(shutterRoot)return OBSERVATORY_SHUTTER_ROOM;
 if(vaneRoot)return RETURN_VANE_ROOM;
 const old=observatoryShutterCheckpoint(s);return old===OBSERVATORY_SHUTTER_ROOM?returnVaneCheckpoint(s):old;
}
