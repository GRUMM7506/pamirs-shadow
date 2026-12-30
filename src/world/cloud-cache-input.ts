import {BIT} from '../engine/input';
import type {Player} from '../game/player';
import type {RimCloudCacheTrial} from '../game/entities/rim-cloud-cache';
import {TILE} from '../config';
import {riverRoadDryController} from './river-road-input';
type Driver={player:Player;step(mask:number):boolean};
export function cloudCacheController(d:Driver){
 const q=d.player,c=riverRoadDryController(d),{x,g,f,many,until,steer,fine,jump,drop}=c;
 const runup=()=>fine(54.5,28)&&until(()=>x()<=48.5,100,BIT.left)&&g(28);
 const jumpLate=(a:RimCloudCacheTrial,t=30)=>{
  const hold=t===18?16:24;
  if(!runup()||!many(BIT.left|BIT.jump,hold)||a.phase!=='flight'||!many(BIT.left,t-1-hold))return false;
  if(t===30&&(!q.doubleAvail||q.onGround||q.body.vy<=0||x()<42.5||x()>46||f()>=33))return false;
  if(!many(BIT.left|BIT.jump,20))return false;
  if(t===30)return a.doubleWitness&&until(()=>g(29),120,()=>steer(35.5,.4))&&String(a.phase)==='landed'&&fine(35.5,29);
  return until(()=>g(33),150,()=>steer(43.5,.5))&&String(a.phase)==='miss'&&!a.earned&&fine(43.5,33);
 };
 const retry=()=>fine(51.5,33)&&jump(51.5,31)&&jump(51.5,28)&&fine(54.5,28);
 const climb=()=>fine(32.5,29)&&jump(30.5,27)&&fine(23.5,27)&&jump(21.5,24)&&fine(15.5,24)&&jump(13.5,21)&&fine(12.5,21)&&[18,15,12].every(f=>jump(12.5,f))&&fine(9.5,12)&&jump(7.5,11)&&fine(7.5,11);
 const descend=()=>fine(10.5,12)&&fine(12.5,12)&&[15,18,21].every(drop)&&fine(17.5,24)&&fine(24.5,27)&&fine(33.5,29)&&fine(43.5,33)&&retry()&&fine(56.5,28);
 const exit=()=>fine(56.5,28);
 const returnRoad=()=>fine(33.5,11);
 return {...c,runup,jumpLate,retry,climb,descend,exit,returnRoad,actualFeet:()=>q.bottom/TILE};
}
