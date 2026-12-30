import {BIT} from '../engine/input';
import type {Player} from '../game/player';
import type {RimNeonCacheSeam} from '../game/entities/rim-neon-cache';
import {riverRoadDryController} from './river-road-input';
type Driver={player:Player;step(mask:number):boolean};
export function neonCacheController(d:Driver){
 const q=d.player,c=riverRoadDryController(d),{g,many,until,fine,steer,jump,drop}=c;
 const roadApproach=()=>fine(24.5,11)&&d.step(BIT.left)&&many(0,12)&&q.facing===-1&&g(11)&&Math.abs(q.body.vx)<.8;
 const first=(a:RimNeonCacheSeam)=>roadApproach()&&a.reflectionWitness>=12&&many(BIT.left|BIT.jump,10)&&a.takeoffWitness&&!q.onGround;
 const reversal=(a:RimNeonCacheSeam)=>many(BIT.right,9)&&until(()=>a.reversalWitness&&q.body.vx>0&&!q.onGround,5,BIT.right);
 const second=(a:RimNeonCacheSeam)=>d.step(BIT.right|BIT.jump)&&a.doubleWitness&&!q.doubleAvail;
 const land=(a:RimNeonCacheSeam)=>until(()=>a.landingWitness&&g(7),100,()=>steer(26.5)|BIT.jump)&&fine(26.5,7)&&a.gateReady;
 const seam=(a:RimNeonCacheSeam)=>first(a)&&reversal(a)&&second(a)&&land(a);
 const cacheStart=()=>fine(4.5,28);
 const climb=()=>cacheStart()&&fine(24.5,28)&&[25,22,19,16,13,11].every(f=>jump(24.5,f))&&fine(48.5,11);
 const claim=()=>d.step(BIT.up);
 const retreat=()=>fine(24.5,11)&&[13,16,19,22,25,28].every(drop)&&cacheStart();
 const roadRetreat=()=>fine(24.5,11);
 return {...c,roadApproach,first,reversal,second,land,seam,cacheStart,climb,claim,retreat,roadRetreat};
}
