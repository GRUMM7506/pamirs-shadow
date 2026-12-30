import {TILE} from '../config';
import {BIT} from '../engine/input';
import type {Solid} from '../engine/tilemap';
import type {Player} from '../game/player';
import type {VarzobLinenTrial} from '../game/entities/varzob-linen-trial';
import {VARZOB_LINEN_LAYOUT as L} from './linen-route';

/** Actual input only; starts from real grounded pickup. No coordinates,
 * collider state, progress or ability is set by this recording. */
export type LinenInputDriver={player:Player;actor:VarzobLinenTrial;step(mask:number):boolean};
export function runLinenInput({player:p,actor:a,step:tick}:LinenInputDriver):boolean{
 const phase=()=>a.phase,x=()=>p.cx/TILE,f=()=>p.bottom/TILE,grounded=()=>p.onGround&&p.body.vy>=0&&p.state==='normal'&&!p.inWater;
 const on=(s:Solid)=>grounded()&&p.bottom===s.y&&p.x+p.body.w>s.x&&p.x<s.x+s.w;
 const step=(m=0,n=1)=>{for(let i=0;i<n;i++)if(!tick(m))return false;return true;};
 const until=(ok:()=>boolean,n:number,m=0)=>{for(let i=0;i<n&&!ok();i++)if(!step(m))return false;return ok();};
 const near=(target:number)=>Math.abs(x()-target)<.15;
 const fine=(target:number,ok:()=>boolean)=>{
  for(let i=0;i<240;i++){
   if(near(target)&&ok())return step(0,4)&&ok()&&Math.abs(x()-target)<.6;
   if(!step(near(target)?0:x()<target?BIT.right:BIT.left))return false;
  }return false;
 };
 const jumpTo=(target:number,ok:()=>boolean)=>{
  if(!step(0,2))return false;
  for(let i=0;i<100;i++){
   if(i>0&&near(target)&&ok())return step(0,4)&&ok();
   const m=(near(target)?0:x()<target?BIT.right:BIT.left)|(i<24?BIT.jump:0);
   if(!step(m))return false;
  }return false;
 };
 if(!step(0,4)||!grounded()||f()!==L.launch[2]||Math.abs(x()-(L.pickup[0]+.5))>.5)return false;
 if(!step(BIT.up)||!step()||phase()!=='held'||!fine(41.5,()=>grounded()&&f()===L.launch[2])||!jumpTo(36.5,()=>on(a.nearSolid)))return false;
 if(!step(BIT.up)||!step()||!a.loaded||!until(()=>phase()==='ready',100)||!a.clapWitness||!on(a.nearSolid))return false;
 if(!fine(30.5,()=>on(a.nearSolid))||!jumpTo(26.5,()=>on(a.farSolid))||phase()!=='far'||!a.farWitness)return false;
 if(!fine(24.5,()=>on(a.farSolid))||!until(()=>a.farPhase==='crest'&&on(a.farSolid),140))return false;
 if(!step(BIT.jump)||!step(BIT.jump,21)||!step()||phase()!=='launch'||!p.doubleAvail)return false;
 if(!step(BIT.jump)||!a.doubleWitness||p.doubleAvail)return false;
 if(!until(()=>f()<=15.95,35,BIT.jump)||!until(()=>x()<=20.5,65,BIT.left|BIT.jump))return false;
 if(!until(()=>grounded()&&f()===L.ledge[2],85,BIT.jump)||!fine(L.read[0]+.5,()=>grounded()&&f()===L.ledge[2])||phase()!=='landed')return false;
 return step(BIT.up)&&a.earned&&grounded()&&f()===L.ledge[2];
}
