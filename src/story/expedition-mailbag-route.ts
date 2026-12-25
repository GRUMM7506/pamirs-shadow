import type {SaveData} from '../game/save';
import {CELL_W,CELL_H,type RoomDef} from '../world/room';
import {WATCH_BOARD_ROOM,isAuthoredWatchBoard,watchBoardCheckpoint} from '../world/expedition-watch-board';
import {PAMIR_SCREE_ROOM,isAuthoredPamirScree,pamirScreeCheckpoint} from '../world/expedition-pamir-scree';
import {PAMIR_MAILBAG_ROOM,PAMIR_MAILBAG_ENTRY_GATE,PAMIR_MAILBAG_EXIT_GATE,PAMIR_MAILBAG_LAYOUT as L,isAuthoredPamirMailbag} from '../world/mailbag-route';
import {trackAllows} from './expedition-pamir-track-route';
type Neighbor=RoomDef|undefined;
type Face=readonly[number,number,number];
type Progress=Pick<SaveData,'flags'|'abilities'|'bosses'>;
type Archive=Progress&Pick<SaveData,'visited'>;
export type MailbagBranch='board'|'scree';
export const MAILBAG_DISCOVERY=PAMIR_MAILBAG_EXIT_GATE;
export function mailbagDiscovered(s:Pick<SaveData,'flags'>):boolean{return s.flags[MAILBAG_DISCOVERY]===1;}
export function mailbagAllows(branch:MailbagBranch,s:Progress):boolean{return branch==='board'?trackAllows(s):mailbagDiscovered(s);}
function gate(r:RoomDef,x:number,y:number,w:number,h:number,flag:string):boolean{
 const gates=r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y)??[];
 return gates.length===1&&(gates[0]?.w??1)===w&&gates[0]?.h===h&&gates[0]?.flag===flag;
}
function side(r:RoomDef,[x,t,b]:Face,inward:1|-1):boolean{
 for(let y=t;y<=b;y++)if(r.rows[y]?.[x]!=='.'||r.rows[y]?.[x+inward]!=='.')return false;
 return r.rows[b+1]?.[x]==='#'&&r.rows[b+1]?.[x+inward]==='#'&&gate(r,x,t,1,b-t+1,PAMIR_MAILBAG_ENTRY_GATE);
}
function hatch(r:RoomDef,[l,h,y]:Face,inward:1|-1,lip='.'):boolean{
 for(let x=l;x<=h;x++)if(r.rows[y]?.[x]!=='.'||r.rows[y+inward]?.[x]!==lip)return false;
 return gate(r,l,y,h-l+1,1,PAMIR_MAILBAG_EXIT_GATE);
}
export function mailbagPair(a:RoomDef,b:RoomDef):MailbagBranch|undefined{
 const other=a.id===PAMIR_MAILBAG_ROOM?b.id:b.id===PAMIR_MAILBAG_ROOM?a.id:undefined;
 return other===WATCH_BOARD_ROOM?'board':other===PAMIR_SCREE_ROOM?'scree':undefined;
}
function boardAuthored(r:RoomDef):boolean{return isAuthoredWatchBoard(r)&&r.x===19&&r.y===-4&&r.w===2&&r.h===5;}
function screeAuthored(r:RoomDef):boolean{return isAuthoredPamirScree(r)&&r.x===22&&r.y===0;}
export function mailbagLinked(mailbag:Neighbor,other:Neighbor,branch:MailbagBranch):boolean{
 if(!mailbag||!other||!isAuthoredPamirMailbag(mailbag)||mailbag.secret!==true)return false;
 if(branch==='board'){
  const a=L.board,b=L.west;
  return boardAuthored(other)&&other.x*CELL_W+a[0]+1===mailbag.x*CELL_W+b[0]&&other.y*CELL_H+a[1]===mailbag.y*CELL_H+b[1]&&a[2]-a[1]===b[2]-b[1]&&side(other,a,-1)&&side(mailbag,b,1);
 }
 const a=L.bottom,b=L.scree;
 return screeAuthored(other)&&mailbag.x*CELL_W+a[0]===other.x*CELL_W+b[0]&&mailbag.y*CELL_H+a[2]+1===other.y*CELL_H+b[2]&&a[1]-a[0]===b[1]-b[0]&&hatch(mailbag,a,-1,'=')&&hatch(other,b,1);
}
export function mailbagCrossing(from:RoomDef,to:RoomDef,branch:MailbagBranch,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
 if(mailbagPair(from,to)!==branch)return false;const local=from.id===PAMIR_MAILBAG_ROOM;
 if(!mailbagLinked(local?from:to,local?to:from,branch))return false;
 if(branch==='board'){const [e,t,b]=local?L.west:L.board;return dir===(local?'l':'r')&&y>=t&&y<=b&&(x===e||x===e+(local?-1:1));}
 const [l,r,e]=local?L.bottom:L.scree;return dir===(local?'d':'u')&&x>=l&&x<=r&&(y===e||y===e+(local?1:-1));
}
export function mailbagGateFace(room:RoomDef,at:readonly[number,number],mailbag:Neighbor,board:Neighbor,scree:Neighbor):boolean|undefined{
 if(room.id===PAMIR_MAILBAG_ROOM&&at[0]===L.west[0]&&at[1]===L.west[1])return mailbagLinked(room,board,'board');
 if(room.id===PAMIR_MAILBAG_ROOM&&at[0]===L.bottom[0]&&at[1]===L.bottom[2])return mailbagLinked(room,scree,'scree');
 if(room.id===WATCH_BOARD_ROOM&&at[0]===L.board[0]&&at[1]===L.board[1])return mailbagLinked(mailbag,room,'board');
 if(room.id===PAMIR_SCREE_ROOM&&at[0]===L.scree[0]&&at[1]===L.scree[2])return mailbagLinked(mailbag,room,'scree');
}
export function mailbagGateProof(room:RoomDef,flag:string,s:Progress,at:readonly[number,number]|undefined,mailbag:Neighbor,board:Neighbor,scree:Neighbor):boolean|undefined{
 const branch=flag===PAMIR_MAILBAG_ENTRY_GATE?'board':flag===PAMIR_MAILBAG_EXIT_GATE?'scree':undefined;if(!branch)return;
 const face:readonly[number,number]|undefined=branch==='board'?(room.id===PAMIR_MAILBAG_ROOM?[L.west[0],L.west[1]]:room.id===WATCH_BOARD_ROOM?[L.board[0],L.board[1]]:undefined):
 room.id===PAMIR_MAILBAG_ROOM?[L.bottom[0],L.bottom[2]]:room.id===PAMIR_SCREE_ROOM?[L.scree[0],L.scree[2]]:undefined;
 if(!face||at&&(at[0]!==face[0]||at[1]!==face[1]))return branch==='scree'?false:undefined;
 return mailbagAllows(branch,s)&&mailbagGateFace(room,face,mailbag,board,scree)===true;
}
export type MailbagNeighbors={mailbag:Neighbor;board:Neighbor;scree:Neighbor};
function dryStand(r:Neighbor,[x,y]:readonly[number,number]):boolean{return !!r&&r.rows[y-1]?.[x]==='.'&&r.rows[y]?.[x]==='.'&&r.rows[y+1]?.[x]==='#';}
export function mailbagCheckpoint(s:Archive,n:MailbagNeighbors):string{
 // Never infer the old watch ledger, Rear turn, or Scree proof from a new
 // postal address. Existing archived addresses and their helpers stay intact.
 if(!Array.isArray(s.abilities)||!Array.isArray(s.bosses)||!Array.isArray(s.visited))return watchBoardCheckpoint({...s,abilities:[],bosses:[]});
 const boardRoot=s.visited.includes(WATCH_BOARD_ROOM)&&!!n.board&&boardAuthored(n.board)&&watchBoardCheckpoint(s)===WATCH_BOARD_ROOM;
 const screeRoot=s.visited.includes(PAMIR_SCREE_ROOM)&&!!n.scree&&screeAuthored(n.scree)&&pamirScreeCheckpoint(s)===PAMIR_SCREE_ROOM&&mailbagAllows('board',s);
 const starts=n.mailbag?.ents?.filter(e=>e.type==='start')??[],actual=starts.length===1&&starts[0]?.x===L.start[0]&&starts[0]?.y===L.start[1]&&dryStand(n.mailbag,L.start);
 if(s.visited.includes(PAMIR_MAILBAG_ROOM)&&actual&&((boardRoot&&mailbagAllows('board',s)&&mailbagLinked(n.mailbag,n.board,'board'))||(screeRoot&&mailbagDiscovered(s)&&mailbagLinked(n.mailbag,n.scree,'scree'))))return PAMIR_MAILBAG_ROOM;
 if(boardRoot)return WATCH_BOARD_ROOM;
 if(screeRoot)return PAMIR_SCREE_ROOM;
 const old=watchBoardCheckpoint(s);return old===WATCH_BOARD_ROOM?'p_turn':old;
}
