import {BIT} from '../engine/input';
import type {Player} from '../game/player';
import type {RimCourtCacheSeam} from '../game/entities/rim-court-cache';
import {courtEndController} from './court-end-input';
type Driver={player:Player;step(mask:number):boolean};
export function courtCacheController(driver:Driver){
 const c=courtEndController(driver),q=driver.player;
 const ring=(a:RimCourtCacheSeam)=>c.fine(9.5,11)&&driver.step(BIT.up)&&a.phase==='ready'&&driver.step(BIT.left|BIT.dash)&&a.hookWitness&&c.until(()=>a.hookReleased,65,BIT.left)&&c.until(()=>c.x()<=2.5,100,BIT.left)&&c.until(()=>a.landingWitness,100)&&c.fine(2.5,7);
 const illuminate=(a:RimCourtCacheSeam)=>driver.step(BIT.left)&&c.many(0,4)&&q.facing===-1&&c.many(BIT.light,20)&&a.gateReady&&a.lightWitness>=18;
 const climb=()=>c.fine(42.5,28)&&c.jump(40.5,26)&&c.fine(27.5,26)&&c.jump(25.5,24)&&c.fine(14.5,24)&&[21,18,15,13,11].every(f=>c.jump(14.5,f))&&c.fine(9.5,11);
 const descend=()=>c.fine(14.5,11)&&[13,15,18,21,24].every(f=>c.drop(f))&&c.fine(25.5,24)&&c.until(()=>c.x()>=28.5,100,BIT.right)&&c.until(()=>c.g(26),100)&&c.fine(41.5,26)&&c.until(()=>c.x()>=43.5,100,BIT.right)&&c.until(()=>c.g(28),100)&&c.fine(54.5,28);
 return {...c,ring,illuminate,climb,descend};
}
