import {BIT} from '../engine/input';
import type {Player} from '../game/player';
import type {RimCloudRoadTrial} from '../game/entities/rim-cloud-road-trial';
import {riverRoadDryController} from './river-road-input';
type Driver={player:Player;step(mask:number):boolean};
export function cloudRoadController(d:Driver){const c=riverRoadDryController(d),q=d.player,{x,g,until,many,fine,jump,steer}=c;
 const launch=()=>fine(12.5,31)&&jump(12.5,28)&&jump(15.5,26)&&jump(20.5,25)&&fine(26.5,25);
 const retry=()=>fine(29.5,31)&&jump(29.5,28)&&jump(26.5,25)&&fine(26.5,25);
 const missAndRetry=(a:RimCloudRoadTrial,phase:number,time:()=>number)=>{
  if(!until(()=>a.ribbonPhase===phase,180)||!d.step(BIT.right|BIT.jump)||a.phase!=='flight'||!many(BIT.right|BIT.jump,23)||!many(BIT.right,1)||!until(()=>x()>=31.2,60,BIT.right)||a.ribbonTaut||!q.doubleAvail||!d.step(BIT.right|BIT.jump)||q.doubleAvail||String(a.phase)!=='miss')return false;
  if(!until(()=>g(31),150,()=>steer(31.5,.3))||!fine(31.5,31))return false;
  const before=time();return retry()&&time()-before<240&&!a.earned;
 };
 const ascent=(a:RimCloudRoadTrial)=>until(()=>a.ribbonPhase===30,180)&&d.step(BIT.right|BIT.jump)&&a.phase==='flight'&&many(BIT.right|BIT.jump,23)&&many(BIT.right,1)&&until(()=>x()>=31.2&&a.ribbonTaut,50,BIT.right)&&d.step(BIT.right|BIT.jump)&&a.doubleWitness&&until(()=>x()>=40.5,150,BIT.right)&&until(()=>g(18),150,()=>steer(40.5,.5))&&String(a.phase)==='landed'&&fine(40.5,18);
 const read=()=>fine(48.5,18)&&jump(52.5,16)&&jump(57.5,13)&&jump(62.5,11)&&fine(76.5,11)&&d.step(BIT.up);
 const edge=(target:number,floor:number)=>until(()=>x()<=target,150,BIT.left)&&until(()=>g(floor),150,()=>steer(target,.3))&&fine(target,floor);
 const retreat=()=>fine(60.5,11)&&edge(57.5,13)&&edge(52.5,16)&&edge(46.5,18)&&fine(36.5,18)&&edge(31.5,31)&&fine(50.5,31);
 return {...c,launch,retry,missAndRetry,ascent,read,retreat,rested:()=>q.onGround};
}
