import { TILE } from '../config';
import type { EntDef, RoomDef } from './room';

export const MINE_HATCH_FLAG='k_hatch';
export const MINE_YARD_RULE='all:boss:dark,k_hatch,c_rating_wheel';

export const MINE_HATCH={x:44,y:5} as const;
export const MINE_CACHE={
  letter:{x:54,y:80,id:'let_spelunker'},
  purse:{x:56,y:80,key:'coins:k_exit:23,14',amount:15},
  zone:{x:52,y:79,w:6,h:2,key:'secret:k_exit:18,13'},
} as const;

export const isAuthoredMine = (room:RoomDef):boolean =>
  room.id==='k_exit' && room.x===0 && room.y===7 && room.footprint?.join('/')==='01/01/11/10/11';

export const mineCacheEntered = (hero:Readonly<{cx:number;cy:number}>):boolean => {
  const {x,y,w,h}=MINE_CACHE.zone;
  return hero.cx>=x*TILE && hero.cx<(x+w)*TILE && hero.cy>=y*TILE && hero.cy<(y+h)*TILE;
};


/** Optional return cage on one lower winze segment. No independent story flag. */
export const MINE_COUNTERWEIGHT={
  shaft:[9,45,15,75],upperMouth:[16,45,16,48],lowerMouth:[16,72,16,75],
  high:49,low:76,hoist:{type:'platform',x:12,y:76,w:4,dx:0,dy:-27,period:108,mineCounterweight:true},
  upperDock:[15,15,49],lowerDock:[15,20,76],
  hatch:{type:'gate',x:16,y:45,w:1,h:4,flag:MINE_HATCH_FLAG,style:'bars',mineCounterweightShutter:true},
  callX:22,speed:8,
} as const;
type CounterweightRole='cage'|'shutter';
export function mineCounterweightRole(r:RoomDef|undefined,e:EntDef):CounterweightRole|null{
  if(!r||!isAuthoredMine(r)||r.w!==2||r.h!==5)return null;
  const m=MINE_COUNTERWEIGHT;
  // A copied marker in another world/room is ordinary metadata. Here a marker
  // or its authored coordinate is reserved, including moved/malformed copies.
  const hasMouth=mineCounterweightUpperMouth(r);
  if(e.type==='platform'&&('mineCounterweight' in e||hasMouth&&e.x===m.hoist.x&&e.y===m.hoist.y))return 'cage';
  if(e.type==='gate'&&('mineCounterweightShutter' in e||hasMouth&&e.x===m.hatch.x&&e.y===m.hatch.y))return 'shutter';
  return null;
}
export function mineCounterweightExact(e:EntDef,role:CounterweightRole):boolean{
  const spec=role==='cage'?MINE_COUNTERWEIGHT.hoist:MINE_COUNTERWEIGHT.hatch;
  return Object.keys(e).length===Object.keys(spec).length&&Object.entries(spec).every(([k,v])=>e[k]===v);
}
export function mineCounterweightUpperMouth(r:RoomDef):boolean{
  if(!isAuthoredMine(r)||r.w!==2||r.h!==5)return false;
  const {x,y,h}=MINE_COUNTERWEIGHT.hatch;
  for(let i=0;i<h;i++)if(r.rows[y+i]?.[x]!=='.')return false;
  return true;
}
export function mineCounterweightMounted(r:RoomDef):boolean{
  if(!mineCounterweightUpperMouth(r))return false;
  const m=MINE_COUNTERWEIGHT;
  // No second descriptor may enter through an ASCII legend or a malformed
  // type carrying either reserved private marker.
  if(r.rows[m.hoist.y]?.[m.hoist.x]!=='.')return false;
  if(r.ents?.some(e=>('mineCounterweight' in e||'mineCounterweightShutter' in e)&&!mineCounterweightRole(r,e)))return false;
  if(r.legend&&Object.entries(r.legend).some(([ch,e])=>('mineCounterweight' in e||'mineCounterweightShutter' in e)&&r.rows.some(row=>row.includes(ch))))return false;
  for(const [l,t,rr,b] of [m.shaft,m.upperMouth,m.lowerMouth])for(let y:number=t;y<=b;y++)for(let x:number=l;x<=rr;x++){
    if(y===m.high&&x===15){if(r.rows[y]?.[x]!=='=')return false;}
    else if(r.rows[y]?.[x]!=='.')return false;
  }
  for(const [l,rr,f] of [m.upperDock,m.lowerDock])for(let x=l;x<=rr;x++)if(r.rows[f]?.[x]!=='=')return false;
  const lifts=r.ents?.filter(e=>mineCounterweightRole(r,e)==='cage')??[];
  const gates=r.ents?.filter(e=>mineCounterweightRole(r,e)==='shutter')??[];
  return lifts.length===1&&gates.length===1&&mineCounterweightExact(lifts[0]!,'cage')&&
    mineCounterweightExact(gates[0]!,'shutter');
}

export function mineCounterweightReady(flags:Readonly<Record<string,number>>):boolean{
  const v=flags[MINE_HATCH_FLAG];return typeof v==='number'&&Number.isFinite(v)&&v>0;
}

/** Both new actors share exactly the same mounted/earned proof. */
export function mineCounterweightEnabled(r:RoomDef,flags:Readonly<Record<string,number>>):boolean{
  return mineCounterweightMounted(r)&&mineCounterweightReady(flags);
}
