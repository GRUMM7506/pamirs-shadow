import type {SaveData} from '../game/save';
import {CELL_W,CELL_H,type RoomDef} from '../world/room';
import {CAVE_MOUTH_ROOM,isAuthoredCaveMouth,caveMouthCheckpoint} from '../world/cave-mouth';
import {HISOR_OPEN_LEDGER_ROOM,isAuthoredHisorOpenLedger} from '../world/expedition-hisor-ledger';
import {hisorSixWon} from '../world/expedition-hisor-gate';
import {HISOR_SEAL_TRIAL_READ} from '../world/expedition-hisor-seal-test';
import {HISOR_WATCH_CHANGE_KEPT} from '../world/expedition-hisor-watch-change';
import {HISOR_LEDGER} from '../world/hisor-ledger';
import {trackLeopardWon} from './expedition-pamir-track-route';
import {FANN_PAPER_ROOM,FANN_PAPER_ENTRY_GATE,FANN_PAPER_EXIT_GATE,FANN_PAPER_LAYOUT as L,isAuthoredFannPaper} from '../world/paper-route';
type Neighbor=RoomDef|undefined;
type Face=readonly[number,number,number];
type Progress=Pick<SaveData,'flags'|'bosses'|'abilities'>;
type Archive=Progress&Pick<SaveData,'visited'>;
export type PaperBranch='cave'|'ledger';
export const PAPER_DISCOVERY=FANN_PAPER_EXIT_GATE;
const positive=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)&&v>0;
export function paperDiscovered(s:Pick<SaveData,'flags'>):boolean{return s.flags[PAPER_DISCOVERY]===1;}
export function paperAllows(branch:PaperBranch,s:Progress):boolean{return branch==='cave'?trackLeopardWon(s)&&positive(s.flags[HISOR_WATCH_CHANGE_KEPT])&&positive(s.flags[HISOR_LEDGER.done]):paperDiscovered(s);}
function gate(r:RoomDef,x:number,y:number,w:number,h:number,flag:string):boolean{
 const g=r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y)??[];
 return g.length===1&&(g[0]?.w??1)===w&&g[0]?.h===h&&g[0]?.flag===flag;
}
function hatch(r:RoomDef,[l,h,y]:Face,inward:1|-1,lip:string):boolean{
 for(let x=l;x<=h;x++)if(r.rows[y]?.[x]!=='.'||r.rows[y+inward]?.[x]!==lip)return false;
 return gate(r,l,y,h-l+1,1,FANN_PAPER_ENTRY_GATE);
}
function side(r:RoomDef,[x,t,b]:Face,inward:1|-1):boolean{
 for(let y=t;y<=b;y++)if(r.rows[y]?.[x]!=='.'||r.rows[y]?.[x+inward]!=='.')return false;
 return r.rows[b+1]?.[x]==='#'&&r.rows[b+1]?.[x+inward]==='#'&&gate(r,x,t,1,b-t+1,FANN_PAPER_EXIT_GATE);
}
function caveAuthored(r:RoomDef):boolean{return isAuthoredCaveMouth(r)&&r.x===-19&&r.y===10;}
export function paperPair(a:RoomDef,b:RoomDef):PaperBranch|undefined{
 const other=a.id===FANN_PAPER_ROOM?b.id:b.id===FANN_PAPER_ROOM?a.id:undefined;
 return other===CAVE_MOUTH_ROOM?'cave':other===HISOR_OPEN_LEDGER_ROOM?'ledger':undefined;
}
export function paperLinked(paper:Neighbor,other:Neighbor,branch:PaperBranch):boolean{
 if(!paper||!other||!isAuthoredFannPaper(paper)||paper.secret!==true)return false;
 if(branch==='cave'){
  const a=L.bottom,b=L.cave;return caveAuthored(other)&&paper.x*CELL_W+a[0]===other.x*CELL_W+b[0]&&paper.y*CELL_H+a[2]+1===other.y*CELL_H+b[2]&&a[1]-a[0]===b[1]-b[0]&&hatch(paper,a,-1,'=')&&hatch(other,b,1,'.');
 }
 const a=L.east,b=L.ledger;return isAuthoredHisorOpenLedger(other)&&paper.x*CELL_W+a[0]+1===other.x*CELL_W+b[0]&&paper.y*CELL_H+a[1]===other.y*CELL_H+b[1]&&a[2]-a[1]===b[2]-b[1]&&side(paper,a,-1)&&side(other,b,1);
}
export function paperCrossing(from:RoomDef,to:RoomDef,branch:PaperBranch,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
 if(paperPair(from,to)!==branch)return false;const local=from.id===FANN_PAPER_ROOM;
 if(!paperLinked(local?from:to,local?to:from,branch))return false;
 if(branch==='ledger'){const [e,t,b]=local?L.east:L.ledger;return dir===(local?'r':'l')&&y>=t&&y<=b&&(x===e||x===e+(local?1:-1));}
 const [l,r,e]=local?L.bottom:L.cave;return dir===(local?'d':'u')&&x>=l&&x<=r&&(y===e||y===e+(local?1:-1));
}
export function paperGateFace(room:RoomDef,at:readonly[number,number],paper:Neighbor,cave:Neighbor,ledger:Neighbor):boolean|undefined{
 if(room.id===FANN_PAPER_ROOM&&at[0]===L.bottom[0]&&at[1]===L.bottom[2])return paperLinked(room,cave,'cave');
 if(room.id===FANN_PAPER_ROOM&&at[0]===L.east[0]&&at[1]===L.east[1])return paperLinked(room,ledger,'ledger');
 if(room.id===CAVE_MOUTH_ROOM&&at[0]===L.cave[0]&&at[1]===L.cave[2])return paperLinked(paper,room,'cave');
 if(room.id===HISOR_OPEN_LEDGER_ROOM&&at[0]===L.ledger[0]&&at[1]===L.ledger[1])return paperLinked(paper,room,'ledger');
}
export function paperGateProof(room:RoomDef,flag:string,s:Progress,at:readonly[number,number]|undefined,paper:Neighbor,cave:Neighbor,ledger:Neighbor):boolean|undefined{
 const branch=flag===FANN_PAPER_ENTRY_GATE?'cave':flag===FANN_PAPER_EXIT_GATE?'ledger':undefined;if(!branch)return;
 const face:readonly[number,number]|undefined=branch==='cave'?(room.id===FANN_PAPER_ROOM?[L.bottom[0],L.bottom[2]]:room.id===CAVE_MOUTH_ROOM?[L.cave[0],L.cave[2]]:undefined):
 room.id===FANN_PAPER_ROOM?[L.east[0],L.east[1]]:room.id===HISOR_OPEN_LEDGER_ROOM?[L.ledger[0],L.ledger[1]]:undefined;
 if(!face||at&&(at[0]!==face[0]||at[1]!==face[1]))return false;
 return paperAllows(branch,s)&&paperGateFace(room,face,paper,cave,ledger)===true;
}
export type PaperNeighbors={paper:Neighbor;cave:Neighbor;ledger:Neighbor};
function dryStand(r:Neighbor,[x,y]:readonly[number,number]):boolean{return !!r&&r.rows[y-1]?.[x]==='.'&&r.rows[y]?.[x]==='.'&&r.rows[y+1]?.[x]==='#';}
export function paperCheckpoint(s:Archive,n:PaperNeighbors):string{
 const caveFallback=caveMouthCheckpoint(s.flags);
 if(!Array.isArray(s.abilities)||!Array.isArray(s.bosses)||!Array.isArray(s.visited))return caveFallback;
 const caveRoot=caveFallback===CAVE_MOUTH_ROOM&&s.visited.includes(CAVE_MOUTH_ROOM)&&!!n.cave&&caveAuthored(n.cave);
 const ledgerRoot=s.visited.includes(HISOR_OPEN_LEDGER_ROOM)&&!!n.ledger&&isAuthoredHisorOpenLedger(n.ledger)&&hisorSixWon(s.flags,s.bosses)&&positive(s.flags[HISOR_SEAL_TRIAL_READ])&&positive(s.flags[HISOR_WATCH_CHANGE_KEPT]);
 const starts=n.paper?.ents?.filter(e=>e.type==='start')??[],actual=starts.length===1&&starts[0]?.x===L.start[0]&&starts[0]?.y===L.start[1]&&dryStand(n.paper,L.start);
 if(s.visited.includes(FANN_PAPER_ROOM)&&actual&&((caveRoot&&paperAllows('cave',s)&&paperLinked(n.paper,n.cave,'cave'))||(ledgerRoot&&paperAllows('ledger',s)&&paperLinked(n.paper,n.ledger,'ledger'))))return FANN_PAPER_ROOM;
 if(caveRoot)return CAVE_MOUTH_ROOM;if(ledgerRoot)return HISOR_OPEN_LEDGER_ROOM;return caveFallback;
}
