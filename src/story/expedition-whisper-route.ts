import type {SaveData} from '../game/save';
import {CELL_W,CELL_H,type RoomDef} from '../world/room';
import {REED_SEA_ROOM,isAuthoredReedSea,reedSeaCheckpoint} from '../world/expedition-reed-sea';
import {TUGAI_CAMP_ROOM,isAuthoredTugaiCamp} from '../world/expedition-tugai-camp';
import {tugaiCampCheckpoint} from '../world/survey-camp-seam';
import {TUGAI_SWAMP_ROOM,isAuthoredTugaiSwamp} from '../world/tugai-swamp-route';
import {TUGAI_WHISPER_ROOM,TUGAI_WHISPER_ENTRY_GATE,TUGAI_WHISPER_EXIT_GATE,TUGAI_WHISPER_CAMP_GATE,TUGAI_WHISPER_LAYOUT as L,isAuthoredTugaiWhisper} from '../world/whisper-route';
type Neighbor=RoomDef|undefined;
type Face=readonly[number,number,number];
type Progress=Pick<SaveData,'flags'|'abilities'>;
type Archive=Progress&Pick<SaveData,'visited'|'bosses'>;
export type WhisperBranch='reeds'|'swamp'|'camp';
export const WHISPER_DISCOVERY=TUGAI_WHISPER_EXIT_GATE;
export function whisperDiscovered(s:Pick<SaveData,'flags'>):boolean{return s.flags[WHISPER_DISCOVERY]===1;}
export function whisperAllows(branch:WhisperBranch,s:Progress):boolean{
 const swim=Array.isArray(s.abilities)&&s.abilities.includes('swim');
 return branch==='reeds'?swim&&s.abilities.includes('double'):branch==='camp'?swim&&whisperDiscovered(s):whisperDiscovered(s);
}
function gate(r:RoomDef,x:number,y:number,w:number,h:number,flag:string):boolean{
 const gates=r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y)??[];
 return gates.length===1&&(gates[0]?.w??1)===w&&gates[0]?.h===h&&gates[0]?.flag===flag;
}
function side(r:RoomDef,[x,t,b]:Face,inward:1|-1):boolean{
 for(let y=t;y<=b;y++)if(r.rows[y]?.[x]!=='.'||r.rows[y]?.[x+inward]!=='.')return false;
 return r.rows[b+1]?.[x]==='#'&&r.rows[b+1]?.[x+inward]==='#'&&gate(r,x,t,1,b-t+1,TUGAI_WHISPER_ENTRY_GATE);
}
function hatch(r:RoomDef,[l,h,y]:Face,inward:1|-1,flag:string,lip='.'):boolean{
 for(let x=l;x<=h;x++)if(r.rows[y]?.[x]!=='.'||r.rows[y+inward]?.[x]!==lip)return false;
 return gate(r,l,y,h-l+1,1,flag);
}
function reedsAuthored(r:RoomDef):boolean{return isAuthoredReedSea(r)&&r.x===9&&r.y===5;}
function campAuthored(r:RoomDef):boolean{return isAuthoredTugaiCamp(r)&&r.x===14&&r.y===6;}
export function whisperPair(a:RoomDef,b:RoomDef):WhisperBranch|undefined{
 const other=a.id===TUGAI_WHISPER_ROOM?b.id:b.id===TUGAI_WHISPER_ROOM?a.id:undefined;
 return other===REED_SEA_ROOM?'reeds':other===TUGAI_SWAMP_ROOM?'swamp':other===TUGAI_CAMP_ROOM?'camp':undefined;
}
export function whisperLinked(whisper:Neighbor,other:Neighbor,branch:WhisperBranch):boolean{
 if(!whisper||!other||!isAuthoredTugaiWhisper(whisper)||whisper.secret!==true)return false;
 if(branch==='reeds'){
  const a=L.reed,b=L.west;
  return reedsAuthored(other)&&other.x*CELL_W+a[0]+1===whisper.x*CELL_W+b[0]&&other.y*CELL_H+a[1]===whisper.y*CELL_H+b[1]&&a[2]-a[1]===b[2]-b[1]&&side(other,a,-1)&&side(whisper,b,1);
 }
 if(branch==='camp'?!campAuthored(other):!isAuthoredTugaiSwamp(other))return false;
 const upper=branch==='camp'?other:whisper,lower=branch==='camp'?whisper:other,a=branch==='camp'?L.camp:L.bottom,b=branch==='camp'?L.roof:L.swamp;
 const flag=branch==='camp'?TUGAI_WHISPER_CAMP_GATE:TUGAI_WHISPER_EXIT_GATE;
 return upper.x*CELL_W+a[0]===lower.x*CELL_W+b[0]&&upper.y*CELL_H+a[2]+1===lower.y*CELL_H+b[2]&&a[1]-a[0]===b[1]-b[0]&&hatch(upper,a,-1,flag,'=')&&hatch(lower,b,1,flag);
}
export function whisperCrossing(from:RoomDef,to:RoomDef,branch:WhisperBranch,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
 if(whisperPair(from,to)!==branch)return false;const local=from.id===TUGAI_WHISPER_ROOM;
 if(!whisperLinked(local?from:to,local?to:from,branch))return false;
 if(branch==='reeds'){const [e,t,b]=local?L.west:L.reed;return dir===(local?'l':'r')&&y>=t&&y<=b&&(x===e||x===e+(local?-1:1));}
 const upper=branch==='camp'?!local:local,[l,r,e]=local?(branch==='camp'?L.roof:L.bottom):(branch==='camp'?L.camp:L.swamp);
 return dir===(upper?'d':'u')&&x>=l&&x<=r&&(y===e||y===e+(upper?1:-1));
}
export function whisperGateFace(room:RoomDef,at:readonly[number,number],whisper:Neighbor,reeds:Neighbor,swamp:Neighbor,camp:Neighbor):boolean|undefined{
 if(room.id===TUGAI_WHISPER_ROOM&&at[0]===L.west[0]&&at[1]===L.west[1])return whisperLinked(room,reeds,'reeds');
 if(room.id===TUGAI_WHISPER_ROOM&&at[0]===L.bottom[0]&&at[1]===L.bottom[2])return whisperLinked(room,swamp,'swamp');
 if(room.id===TUGAI_WHISPER_ROOM&&at[0]===L.roof[0]&&at[1]===L.roof[2])return whisperLinked(room,camp,'camp');
 if(room.id===REED_SEA_ROOM&&at[0]===L.reed[0]&&at[1]===L.reed[1])return whisperLinked(whisper,room,'reeds');
 if(room.id===TUGAI_SWAMP_ROOM&&at[0]===L.swamp[0]&&at[1]===L.swamp[2])return whisperLinked(whisper,room,'swamp');
 if(room.id===TUGAI_CAMP_ROOM&&at[0]===L.camp[0]&&at[1]===L.camp[2])return whisperLinked(whisper,room,'camp');
}
export function whisperGateProof(room:RoomDef,flag:string,s:Progress,at:readonly[number,number]|undefined,whisper:Neighbor,reeds:Neighbor,swamp:Neighbor,camp:Neighbor):boolean|undefined{
 const branch=flag===TUGAI_WHISPER_ENTRY_GATE?'reeds':flag===TUGAI_WHISPER_EXIT_GATE?'swamp':flag===TUGAI_WHISPER_CAMP_GATE?'camp':undefined;if(!branch)return;
 const face:readonly[number,number]|undefined=branch==='reeds'?(room.id===TUGAI_WHISPER_ROOM?[L.west[0],L.west[1]]:room.id===REED_SEA_ROOM?[L.reed[0],L.reed[1]]:undefined):
 branch==='swamp'?(room.id===TUGAI_WHISPER_ROOM?[L.bottom[0],L.bottom[2]]:room.id===TUGAI_SWAMP_ROOM?[L.swamp[0],L.swamp[2]]:undefined):
 room.id===TUGAI_WHISPER_ROOM?[L.roof[0],L.roof[2]]:room.id===TUGAI_CAMP_ROOM?[L.camp[0],L.camp[2]]:undefined;
 if(!face||at&&(at[0]!==face[0]||at[1]!==face[1]))return branch==='reeds'?undefined:false;
 return whisperAllows(branch,s)&&whisperGateFace(room,face,whisper,reeds,swamp,camp)===true;
}
export type WhisperNeighbors={whisper:Neighbor;reeds:Neighbor;swamp:Neighbor;camp:Neighbor};
function dryStand(r:Neighbor,[x,y]:readonly[number,number]):boolean{return !!r&&r.rows[y-1]?.[x]==='.'&&r.rows[y]?.[x]==='.'&&r.rows[y+1]?.[x]==='#';}
export function whisperCheckpoint(s:Archive,n:WhisperNeighbors):string{
 if(!Array.isArray(s.abilities)||!Array.isArray(s.bosses)||!Array.isArray(s.visited))return tugaiCampCheckpoint({...s,abilities:[],bosses:[]});
 const campLegal=tugaiCampCheckpoint(s)===TUGAI_CAMP_ROOM,reedsLegal=reedSeaCheckpoint(s)===REED_SEA_ROOM;
 const reedsRoot=reedsLegal&&s.visited.includes(REED_SEA_ROOM)&&!!n.reeds&&reedsAuthored(n.reeds);
 const swampRoot=(campLegal||reedsLegal)&&s.visited.includes(TUGAI_SWAMP_ROOM)&&!!n.swamp&&isAuthoredTugaiSwamp(n.swamp);
 const campRoot=campLegal&&s.visited.includes(TUGAI_CAMP_ROOM)&&!!n.camp&&campAuthored(n.camp);
 const starts=n.whisper?.ents?.filter(e=>e.type==='start')??[],actual=starts.length===1&&starts[0]?.x===L.start[0]&&starts[0]?.y===L.start[1]&&dryStand(n.whisper,L.start);
 if(s.visited.includes(TUGAI_WHISPER_ROOM)&&actual&&((reedsRoot&&whisperAllows('reeds',s)&&whisperLinked(n.whisper,n.reeds,'reeds'))||
 (swampRoot&&whisperAllows('swamp',s)&&whisperLinked(n.whisper,n.swamp,'swamp'))||(campRoot&&whisperAllows('camp',s)&&whisperLinked(n.whisper,n.camp,'camp'))))return TUGAI_WHISPER_ROOM;
 if(reedsRoot)return REED_SEA_ROOM;if(swampRoot)return TUGAI_SWAMP_ROOM;if(campRoot)return TUGAI_CAMP_ROOM;
 return tugaiCampCheckpoint(s);
}
