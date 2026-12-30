import {TILE} from '../config';
import {BIT} from '../engine/input';
import type {Player} from '../game/player';
import type {RuinsCoinTrial} from '../game/entities/ruins-coin-trial';
import {RUINS_COIN_LAYOUT as L} from './coin-route';

export type CoinInputDriver={player:Player;actor:RuinsCoinTrial;step(mask:number):boolean};
/** Actual bounded native recording. No clue, collider, save, movement,
 * animation or progress is forged by the controller. */
export function runCoinInput({player:p,actor:a,step:tick}:CoinInputDriver):boolean{
 const x=()=>p.cx/TILE,f=()=>p.bottom/TILE,ground=(fl:number)=>p.onGround&&p.body.vy>=0&&!p.inWater&&f()===fl;
 const phase=()=>a.phase,stage=()=>a.cagePhase;
 const onCage=()=>ground(a.cage.y/TILE)&&p.x+p.body.w>a.cage.x&&p.x<a.cage.x+a.cage.w;
 const step=(m=0,n=1)=>{for(let i=0;i<n;i++)if(!tick(m))return false;return true;};
 const fine=(v:number,ok:()=>boolean)=>{
  for(let i=0;i<420;i++){
   if(Math.abs(x()-v)<.125&&ok())return step(0,4)&&ok();
   if(!step(Math.abs(x()-v)<.125?0:x()<v?BIT.right:BIT.left))return false;
  }return false;
 };
 const jump=(v:number,ok:()=>boolean)=>{
  if(!step(0,2))return false;
  for(let i=0;i<110;i++){
   if(i>0&&ok()&&Math.abs(x()-v)<.26)return step(0,4)&&ok();
   if(!step((Math.abs(x()-v)<.2?0:x()<v?BIT.right:BIT.left)|(i<24?BIT.jump:0)))return false;
  }return false;
 };
 if(!step(0,4)||!ground(28)||Math.abs(x()-(L.measures[0][0]+.5))>.5||!step(BIT.up)||!step()||!a.checked[0])return false;
 if(!fine(L.measures[1][0]+.5,()=>ground(28))||!step(BIT.up)||!step()||!a.checked[1])return false;
 if(!fine(L.pickup[0]+.5,()=>ground(28))||!step(BIT.up)||!step()||phase()!=='held')return false;
 if(!fine(29.5,()=>ground(28))||!jump(25.5,onCage)||!fine(24.5,onCage)||!step(BIT.up)||!step()||!a.loaded||phase()!=='riding')return false;
 for(let i=0;i<100&&stage()!=='aligned';i++)if(!step())return false;
 if(stage()!=='aligned'||!a.alignedWitness||a.carriedX<6*TILE||a.carriedY<4*TILE||!onCage())return false;
 if(!jump(11.5,()=>ground(18))||phase()!=='landed'||!a.launchWitness)return false;
 if(!fine(L.read[0]+.5,()=>ground(18)))return false;
 return step(BIT.up)&&a.earned&&ground(18);
}
