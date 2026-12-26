import {TILE} from '../config';
import {BIT} from '../engine/input';
import type {Player} from '../game/player';
import type {RimShiftCacheSeam} from '../game/entities/rim-shift-cache';
type Driver={player:Player;step(mask:number):boolean};
export function shiftCacheController({player:q,step}:Driver){
 const x=()=>q.cx/TILE,f=()=>q.bottom/TILE,g=(n:number)=>q.onGround&&q.body.vy>=0&&f()===n;
 const many=(m=0,n=1)=>{for(let i=0;i<n;i++)if(!step(m))return false;return true;};
 const until=(ok:()=>boolean,n:number,m=0)=>{for(let i=0;i<n&&!ok();i++)if(!step(m))return false;return ok();};
 const fine=(target:number,floor:number)=>{for(let i=0;i<700;i++){if(Math.abs(x()-target)<.125&&g(floor)&&Math.abs(q.body.vx)<.3)return many(0,3);if(!step(Math.abs(x()-target)<.125?0:x()<target?BIT.right:BIT.left))return false;}return false;};
 const jump=(target:number,floor:number)=>{if(!many(0,2))return false;for(let i=0;i<120;i++){if(i>0&&g(floor)&&Math.abs(x()-target)<.26)return many(0,3);if(!step((Math.abs(x()-target)<.2?0:x()<target?BIT.right:BIT.left)|(i<24?BIT.jump:0)))return false;}return false;};
 const drop=(floor:number)=>many(0,2)&&step(BIT.down|BIT.jump)&&until(()=>g(floor),100)&&many(0,3);
 const inspect=(a:RimShiftCacheSeam)=>fine(80.5,13)&&step(BIT.left)&&many(0,4)&&step(BIT.up)&&until(()=>a.heardCount===2,25)&&until(()=>a.phase==='lit',20,BIT.light);
 const high=(a:RimShiftCacheSeam)=>{
  if(!many(0,6)||!many(BIT.left|BIT.jump,17)||!step(BIT.left)||!step(BIT.left|BIT.jump))return false;
  for(let i=0;i<90&&!a.gateReady;i++)if(!step((i<24?BIT.jump:0)|(x()>78.7?BIT.left:x()<78.3?BIT.right:0)))return false;
  return a.gateReady&&fine(78.5,8);
 };
 return {x,f,g,many,until,fine,jump,drop,inspect,high};
}
