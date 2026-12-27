import {BIT} from '../engine/input';
import type {Player} from '../game/player';
import type {RimEchoRoadTrial} from '../game/entities/rim-echo-road';
import {riverRoadDryController} from './river-road-input';
type Driver={player:Player;step(mask:number):boolean};
export function echoRoadController(d:Driver){
 const q=d.player,c=riverRoadDryController(d),{x,g,many,until,steer,fine,jump,drop}=c;
 const align=()=>fine(21.5,11)&&until(()=>x()>=22.25,100,BIT.right)&&many(0,5)&&q.facing===1&&Math.abs(x()-22.5)<=.75&&g(11)&&Math.abs(q.body.vx)<.8;
 const light=(a:RimEchoRoadTrial)=>align()&&many(BIT.light,18)&&a.lightWitness>=18&&a.phase==='ready';
 const hook=(a:RimEchoRoadTrial)=>fine(23.5,11)&&d.step(BIT.right|BIT.dash)&&a.hookWitness&&until(()=>a.hookReleased,65,BIT.right);
 const land=(a:RimEchoRoadTrial)=>until(()=>x()>=39.5,150,BIT.right)&&until(()=>g(13),120,()=>steer(39.5,.4))&&a.landingWitness&&fine(39.5,13);
 const read=()=>fine(44.5,13)&&d.step(BIT.up);
 const fromCatch=()=>fine(9.5,33)&&[31,29,26,23,20,17,14,11].every(f=>jump(9.5,f))&&fine(18.5,11);
 const rightDown=()=>fine(52.5,13)&&[16,19,22,25,28,31].every(f=>fine(52.5,f-3)&&drop(f))&&fine(49.5,33);
 const rightUp=()=>fine(52.5,33)&&[31,28,25,22,19,16,13].every(f=>jump(52.5,f))&&fine(44.5,13);
 const retreat=()=>rightDown()&&fromCatch();
 // Deliberate safe failure: walk off launch without hook, steer to catch.
 const miss=()=>fine(22.5,11)&&until(()=>x()>=28.5,100,BIT.right)&&until(()=>g(33),120,()=>steer(28.5,.4))&&fine(28.5,33);
 return {...c,align,light,hook,land,read,fromCatch,rightDown,rightUp,retreat,miss};
}
