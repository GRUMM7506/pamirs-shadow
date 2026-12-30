import {TILE,MOVE} from '../config';
import {BIT} from '../engine/input';
import type {Player} from '../game/player';
import type {RimEchoEndTrial} from '../game/entities/rim-echo-end';
import {riverRoadDryController} from './river-road-input';
type Driver={player:Player;actor:RimEchoEndTrial;step(mask:number):boolean;attackReady():boolean};
export function runEchoEndCombat({player:q,actor:a,step,attackReady}:Driver, firstStageOnly=false){
 const c=riverRoadDryController({player:q,step}),{x,g,many,until,fine,steer}=c;
 const hook=(dir:number,ring:number)=>step(dir|BIT.dash)&&q.state==='hook'&&q.hookTarget?.x===(ring+.5)*TILE&&q.hookTarget.y===25.5*TILE&&until(()=>q.state==='normal'&&q.body.vy===-MOVE.hookPop,65,dir);
 const cross=(right:boolean)=>{
  const dir=right?BIT.right:BIT.left,near=right?39.5:49.5,far=right?53.5:35.5;
  return fine(near,31)&&many(0,2)&&hook(dir,right?41:47)&&hook(dir,right?47:41)&&until(()=>right?x()>=far:x()<=far,120,dir)&&until(()=>g(31),120,()=>steer(far,.4))&&fine(far,31);
 };
 const strike=()=>{
  for(let i=0;i<220&&a.phase==='open';i++){
   const d=(a.cx-q.cx)/TILE;let mask=0;
   if(Math.abs(d)>1.6)mask=d>0?BIT.right:BIT.left;
   else if(Math.abs(d)<.35)mask=d>0?BIT.left:BIT.right;
   else if(q.facing!==Math.sign(d))mask=d>0?BIT.right:BIT.left;
   else if(attackReady())mask=BIT.attack;
   if(!step(mask))return false;
  }
  return a.phase!=='open';
 };
 if(!c.many(0,4)||!fine(18.5,31)||!step(BIT.up)||!a.active)return false;
 // First real recorded ground run and deliberately different position.
 if(!until(()=>a.phase==='tell',150,BIT.right)||!fine(37.5,31)||!until(()=>a.phase==='open',240)||!strike())return false;
 // In Normal one window should suffice; if HP remains, another real same-mode recording.
 for(let repeat=0;a.stage===1&&repeat<3;repeat++){
  if(!fine(24.5,31)||!until(()=>a.phase==='record',120)||!until(()=>a.phase==='tell',150,BIT.right)||!fine(37.5,31)||!until(()=>a.phase==='open',240)||!strike())return false;
 }
 if(a.stage!==2)return false;
 if(firstStageOnly)return true;
 for(let repeat=0;!a.earned&&repeat<4;repeat++){
  const right=x()<40;
  // Actual new capture or tell/replay phase before Hook. Starting near lip gives
  // time to visibly record the route before the other bank is reached.
  if(!fine(right?38.5:50.5,31)||!until(()=>['record','tell','replay'].includes(a.phase),150)||!cross(right))return false;
  if(!a.hookCrossed||!fine(right?61.5:25.5,31)||!until(()=>a.phase==='open',300)||!strike())return false;
 }
 if(!a.earned||a.completedCycles<2||a.actualHits<=0)return false;
 if(x()<40&&!cross(true))return false;
 return fine(80.5,31)&&step(BIT.up)&&a.claimed;
}
