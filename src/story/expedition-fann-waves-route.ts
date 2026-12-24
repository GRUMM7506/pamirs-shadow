import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {FANN_WAVES_ROOM,FANN_WAVES_LAYOUT as L,isAuthoredFannWaves} from '../world/fann-waves';
import {FANN_CHAIN_ROOM,isAuthoredFannChain} from '../world/fann-chain';
import {FANN_SUMP_ROOM,isAuthoredFannSump} from '../world/fann-sump';

type Face=readonly[number,number,number];
export type FannWavesBranch='chain'|'sump';
export function fannWavesPair(a:RoomDef,b:RoomDef):FannWavesBranch|undefined{
  const id=a.id===FANN_WAVES_ROOM?b.id:b.id===FANN_WAVES_ROOM?a.id:'';
  return id===FANN_CHAIN_ROOM?'chain':id===FANN_SUMP_ROOM?'sump':undefined;
}
function dryFace(room:RoomDef,[x,t,b]:Face,inward:1|-1):boolean{
  for(let y=t;y<=b;y++)if(room.rows[y]?.[x]!=='.'||room.rows[y]?.[x+inward]!=='.')return false;
  if(room.rows[b+1]?.[x]!=='#'||room.rows[b+1]?.[x+inward]!=='#'||room.rows[t-1]?.[x]!=='#')return false;
  return !room.ents?.some(e=>e.type==='gate'&&e.x<=x&&e.x+(typeof e.w==='number'?e.w:1)>x&&
    e.y<=b&&e.y+(typeof e.h==='number'?e.h:1)>t);
}
export function fannWavesLinked(waves?:RoomDef,other?:RoomDef,branch?:FannWavesBranch):boolean{
  if(!waves||!other||!isAuthoredFannWaves(waves))return false;
  branch??=other.id===FANN_CHAIN_ROOM?'chain':other.id===FANN_SUMP_ROOM?'sump':undefined;
  if(branch==='chain'&&isAuthoredFannChain(other)){
    const a=L.chain,b=L.west;
    return other.x*CELL_W+a[0]+1===waves.x*CELL_W+b[0]&&other.y*CELL_H+a[1]===waves.y*CELL_H+b[1]&&
      a[2]-a[1]===b[2]-b[1]&&dryFace(other,a,-1)&&dryFace(waves,b,1);
  }
  if(branch==='sump'&&isAuthoredFannSump(other)){
    const a=L.east,b=L.sump;
    return waves.x*CELL_W+a[0]+1===other.x*CELL_W+b[0]&&waves.y*CELL_H+a[1]===other.y*CELL_H+b[1]&&
      a[2]-a[1]===b[2]-b[1]&&dryFace(waves,a,-1)&&dryFace(other,b,1);
  }
  return false;
}
export function fannWavesCrossing(from:RoomDef,to:RoomDef,branch:FannWavesBranch,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
  if(fannWavesPair(from,to)!==branch)return false;
  const leaving=from.id===FANN_WAVES_ROOM;
  if(!fannWavesLinked(leaving?from:to,leaving?to:from,branch))return false;
  const [e,t,b]=branch==='chain'?(leaving?L.west:L.chain):(leaving?L.east:L.sump);
  const d=branch==='chain'?(leaving?'l':'r'):(leaving?'r':'l');
  return dir===d&&y>=t&&y<=b&&(x===e||x===e+(d==='l'?-1:1));
}
