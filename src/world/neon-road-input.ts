import {TILE} from '../config';
import {BIT} from '../engine/input';
import type {Player} from '../game/player';
import type {RimNeonRoadTrial} from '../game/entities/rim-neon-road';
import {riverRoadDryController} from './river-road-input';
type Driver={player:Player;step(mask:number):boolean};
export function neonRoadController(d:Driver){
 const q=d.player,c=riverRoadDryController(d),{x,g,many,until,fine,steer,jump}=c;
 // Actual one-way ladder jumps may skip a 1-tile tread; count real supported
 // landings, not a forced stop. Child observed f42 and f30 on reverse.
 const ladder=(tx:number,fs:readonly number[],up:boolean)=>{
  const final=fs[fs.length-1];if(final===undefined)return false;
  for(let i=0;i<fs.length&&!g(final);i++){
   const from=q.bottom/TILE;if(!q.onGround||!many(0,2))return false;
   let ticks=0;if(!d.step(up?BIT.jump:BIT.down|BIT.jump))return false;
   if(!until(()=>q.onGround&&q.body.vy>=0&&(up?q.bottom/TILE<from:q.bottom/TILE>from)&&fs.includes(q.bottom/TILE),120,()=>steer(tx,.15)|(up&&ticks++<22?BIT.jump:0)))return false;
   if(!fine(tx,q.bottom/TILE))return false;
  }
  return g(final);
 };
 const fromStart=()=>fine(7.5,11)&&ladder(7.5,[14,17,20,23,25,27],false)&&fine(20.5,27);
 const runup=()=>fine(22.5,27)&&until(()=>x()>=24.5,100,BIT.right);
 const takeoff=(ticks=22)=>runup()&&many(BIT.right|BIT.jump,ticks);
 const dash=()=>d.step(BIT.right|BIT.dash)&&until(()=>q.state==='normal',40,BIT.right);
 const clear=()=>until(()=>q.x>=32*TILE&&q.body.vy>=0,20,BIT.right);
 const second=()=>d.step(BIT.right|BIT.jump)&&!q.doubleAvail;
 const land=()=>until(()=>g(22),120,BIT.right|BIT.jump);
 const success=(a:RimNeonRoadTrial)=>takeoff()&&dash()&&a.dashWitness&&a.dashDistance>=2*TILE&&clear()&&second()&&a.doubleWitness&&land()&&a.beamCleared&&a.landingWitness;
 const toRead=()=>fine(51.5,22)&&ladder(51.5,[25,28,31,33,36,39,42,44,45],false)&&fine(56.5,45);
 const read=()=>d.step(BIT.up);
 const lowerReturn=()=>fine(51.5,45)&&ladder(51.5,[44,42,39,36,33],true)&&fine(7.5,33)&&ladder(7.5,[32,30,27,25,23,20,17,14,11],true)&&fine(4.5,11);
 const retry=()=>fine(7.5,33)&&ladder(7.5,[32,30,27],true)&&fine(20.5,27);
 const miss=(kind:'noDash'|'noDouble'|'earlyDouble')=>{
  if(!takeoff())return false;
  if(kind==='noDash'&&(!d.step(BIT.right)||!second()))return false;
  if(kind==='noDouble'&&!dash())return false;
  if(kind==='earlyDouble'&&(!d.step(BIT.right)||!second()||!many(BIT.right|BIT.jump,8)||!dash()))return false;
  return until(()=>q.onGround&&q.body.vy>=0,160,()=>steer(31.5,.2))&&g(33);
 };
 const oldDouble=(tx:number,f:number)=>{
  if(!many(0,3))return false;
  for(let i=0;i<20;i++)if(!d.step(steer(tx)|BIT.jump))return false;
  if(!d.step(steer(tx))||!d.step(steer(tx)|BIT.jump)||q.doubleAvail)return false;
  let t=0;return until(()=>g(f)&&Math.abs(x()-tx)<=.25,120,()=>steer(tx)|(t++<22?BIT.jump:0))&&many(0,3);
 };
 const oldApproach=()=>fine(46.5,22)&&jump(49.5,19)&&oldDouble(44.5,16)&&oldDouble(41.5,13)&&fine(42.5,13)&&many(BIT.right|BIT.jump,12)&&dash()&&many(BIT.right,2)&&second()&&until(()=>g(11)&&x()>=54,120,()=>steer(56.5)|BIT.jump)&&fine(56.5,11);
 const oldReturn=()=>until(()=>x()<53.5,100,BIT.left)&&until(()=>g(22),150,()=>steer(52.5,.3))&&fine(46.5,22);
 return {...c,ladder,fromStart,success,toRead,read,lowerReturn,retry,miss,oldApproach,oldReturn};
}
