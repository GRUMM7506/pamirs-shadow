import {BIT} from '../engine/input';
import type {Player} from '../game/player';
import type {RimEchoCacheSeam,RimEchoCacheTrial} from '../game/entities/rim-echo-cache';
import {riverRoadDryController} from './river-road-input';
type Driver={player:Player;step(mask:number):boolean};
export function echoCacheController(d:Driver){
 const q=d.player,c=riverRoadDryController(d),{x,g,many,until,fine,jump,drop}=c;
 const roadApproach=()=>fine(52.5,13)&&[16,19,22,25,28].every(f=>fine(52.5,f-3)&&drop(f))&&fine(55.5,28)&&until(()=>x()>=56.25,80,BIT.right)&&many(0,5)&&q.facing===1&&g(28)&&Math.abs(x()-56.5)<.75&&Math.abs(q.body.vx)<.8;
 const seam=(a:RimEchoCacheSeam)=>roadApproach()&&many(BIT.light,18)&&a.lightWitness>=18&&a.gateReady&&many(0,23);
 const roadRetreat=()=>fine(52.5,28)&&[25,22,19,16,13].every(f=>jump(52.5,f))&&fine(44.5,13);
 const cacheStart=()=>fine(5.5,11);
 const stanceLeft=()=>fine(28.15,11)&&until(()=>x()<=27.65,100,BIT.left)&&many(0,6)&&q.facing===-1&&g(11)&&Math.abs(q.body.vx)<.8;
 const left=(a:RimEchoCacheTrial)=>stanceLeft()&&many(BIT.light,18)&&a.phase==='left'&&a.lightWitness>=18&&a.projection?.frame==='left'&&a.projection.intersects&&!a.projection.aligned;
 const turn=(a:RimEchoCacheTrial)=>d.step(BIT.right|BIT.light)&&a.turnWitness&&many(BIT.light,23)&&a.phase==='ready'&&a.alignmentWitness>=18&&a.latchedProjection?.frame==='right'&&a.latchedProjection.aligned;
 const pass=(a:RimEchoCacheTrial)=>until(()=>a.passageWitness,200,BIT.right|BIT.light)&&a.phase==='passed'&&a.turnWitness&&a.gateReady&&q.x>=42*16;
 const downToClaim=()=>fine(49.5,11)&&[14,17,20,23,26,29,31].every(f=>drop(f))&&fine(55.5,32);
 const claim=()=>d.step(BIT.up);
 const claimToGate=()=>fine(49.5,32)&&[29,26,23,20,17,14,11].every(f=>jump(49.5,f))&&fine(44.5,11);
 const backFromGate=()=>until(()=>x()<39.5,200,BIT.left)&&fine(5.5,11);
 return {...c,roadApproach,seam,roadRetreat,cacheStart,stanceLeft,left,turn,pass,downToClaim,claim,claimToGate,backFromGate};
}
