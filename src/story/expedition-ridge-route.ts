import type {SaveData} from '../game/save';
import {CELL_W,CELL_H,type RoomDef} from '../world/room';
import {AVALANCHE_RIBS_ROOM,isAuthoredAvalancheRibs,avalancheRibsCheckpoint} from '../world/expedition-avalanche-ribs';
import {RIM_RIDGE_ROOM,RIM_RIDGE_GATE,RIM_RIDGE_APPROACH,RIM_RIDGE_LAYOUT as L,isAuthoredRimRidge} from '../world/ridge-route';
type Progress=Pick<SaveData,'abilities'|'bosses'|'flags'>;
type Face=readonly[number,number,number];
export function ridgeAllows(s:Progress):boolean{
 const v:unknown=s.flags['boss:dev'];return Array.isArray(s.abilities)&&s.abilities.includes('wall')&&Array.isArray(s.bosses)&&(v===true||typeof v==='number'&&Number.isFinite(v)&&v>0||s.bosses.includes('dev'));
}
export const ridgeEarned=(s:Pick<SaveData,'flags'>):boolean=>s.flags[RIM_RIDGE_APPROACH]===1;
function hatch(r:RoomDef,[l,h,y]:Face,inward:1|-1,lip:string):boolean{for(let x=l;x<=h;x++)if(r.rows[y]?.[x]!=='.'||r.rows[y+inward]?.[x]!==lip)return false;return true;}
function gates(r:RoomDef,[l,h,y]:Face){return (r.ents??[]).filter(e=>e.type==='gate'&&e.y===y&&e.x<=h&&e.x+((e.w as number|undefined)??1)>l);}
export function ridgePair(a:RoomDef,b:RoomDef):boolean{return a.id===RIM_RIDGE_ROOM&&b.id===AVALANCHE_RIBS_ROOM||b.id===RIM_RIDGE_ROOM&&a.id===AVALANCHE_RIBS_ROOM;}
export function ridgeLinked(road?:RoomDef,ribs?:RoomDef):boolean{
 if(!road||!ribs||!isAuthoredRimRidge(road)||!isAuthoredAvalancheRibs(ribs))return false;
 const a=L.bottom,b=L.ribs,g=gates(ribs,b);
 return road.x*CELL_W+a[0]===ribs.x*CELL_W+b[0]&&road.y*CELL_H+a[2]+1===ribs.y*CELL_H+b[2]&&a[1]-a[0]===b[1]-b[0]&&hatch(road,a,-1,'=')&&hatch(ribs,b,1,'.')&&gates(road,a).length===0&&g.length===1&&g[0]?.x===b[0]&&g[0]?.w===4&&g[0]?.h===1&&g[0]?.flag===RIM_RIDGE_GATE;
}
export function ridgeTraversal(from:RoomDef,to:RoomDef,s:Progress):boolean{const out=from.id===AVALANCHE_RIBS_ROOM;return ridgePair(from,to)&&ridgeLinked(out?to:from,out?from:to)&&(!out||ridgeAllows(s));}
export function ridgeCrossing(from:RoomDef,to:RoomDef,s:Progress,dir:'u'|'d'|'l'|'r',x:number,y:number):boolean{
 if(!ridgeTraversal(from,to,s))return false;const out=from.id===AVALANCHE_RIBS_ROOM,[l,r,e]=out?L.ribs:L.bottom;return dir===(out?'u':'d')&&x>=l&&x<=r&&(y===e||y===e+(out?-1:1));
}
export function ridgeGateFace(room:RoomDef,at:readonly[number,number],road?:RoomDef):boolean|undefined{if(room.id===AVALANCHE_RIBS_ROOM&&at[0]===L.ribs[0]&&at[1]===L.ribs[2])return ridgeLinked(road,room);}
export function ridgeGateProof(room:RoomDef,s:Progress,at:readonly[number,number]|undefined,road?:RoomDef,ribs?:RoomDef,inbound=false):boolean|undefined{
 const face=[L.ribs[0],L.ribs[2]] as const;if(!at&&room.id===RIM_RIDGE_ROOM)return ridgeLinked(room,ribs);
 if(room.id!==AVALANCHE_RIBS_ROOM||at&&(at[0]!==face[0]||at[1]!==face[1]))return undefined;
 return ridgeGateFace(room,face,road)===true&&(inbound||ridgeAllows(s));
}
export function ridgeArchive(s:SaveData,road?:RoomDef,ribs?:RoomDef):boolean{
 if(!Array.isArray(s.visited)||!s.visited.includes(AVALANCHE_RIBS_ROOM)||!s.visited.includes(RIM_RIDGE_ROOM)||!ridgeAllows(s)||avalancheRibsCheckpoint(s)!==AVALANCHE_RIBS_ROOM||!ridgeLinked(road,ribs))return false;
 const [x,y]=L.start,a=road?.ents?.filter(e=>e.type==='start')??[];return a.length===1&&a[0]?.x===x&&a[0]?.y===y&&road?.rows[y-1]?.[x]==='.'&&road.rows[y]?.[x]==='.'&&road.rows[y+1]?.[x]==='#';
}
export function ridgeFallback(s:SaveData,ribs?:RoomDef):string{
 if(ribs&&isAuthoredAvalancheRibs(ribs)&&Array.isArray(s.visited)&&s.visited.includes(AVALANCHE_RIBS_ROOM)&&avalancheRibsCheckpoint(s)===AVALANCHE_RIBS_ROOM)return AVALANCHE_RIBS_ROOM;
 if(!Array.isArray(s.abilities)||!Array.isArray(s.visited))return 'c_roof';
 const lawful=avalancheRibsCheckpoint(s);if(lawful!==AVALANCHE_RIBS_ROOM)return lawful;
 for(const earlier of ['v_roof','v_camp','v_foot','l_cave'])if(s.visited.includes(earlier)||s.saveId===earlier)return earlier;
 return 'c_roof';
}
