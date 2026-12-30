import {TILE} from '../config';
import {BIT} from '../engine/input';
import type {Player} from '../game/player';
import type {RimRidgeCapricorn} from '../game/entities/rim-ridge-boss';
export type RidgeEndDriver={player:Player;actor:RimRidgeCapricorn;step(mask:number):boolean;attackReady():boolean};
export function runRidgeEndInput({player:p,actor:a,step:tick,attackReady}:RidgeEndDriver,claim=true):boolean{
 const step=(m=0,n=1)=>{for(let i=0;i<n;i++)if(!tick(m))return false;return true;};
 const x=()=>p.cx/TILE,ground=()=>p.onGround&&p.body.vy>=0&&p.bottom===11*TILE;
 const fine=(target:number)=>{for(let i=0;i<450;i++){if(Math.abs(x()-target)<.16&&ground()&&Math.abs(p.body.vx)<.7)return step(0,3);if(!step(Math.abs(x()-target)<.16?0:x()<target?BIT.right:BIT.left))return false;}return false;};
 if(!fine(68.5)||!step(BIT.up)||!a.active)return false;
 let jumped=false,jumpHold=0;
 for(let t=0;t<220&&x()>41.5;t++){
  // Enter during the warning, jump over the real eastward charge, and
  // stand on the far side of the marked crack for the next attack.
  if(a.phase==='scratch'&&a.chargeDirection===1&&a.timer>=22&&!jumped){jumped=true;jumpHold=34;if(!step(BIT.left|BIT.jump))return false;}
  else if(!step(BIT.left|(jumpHold-->0?BIT.jump:0)))return false;
 }
 if(!fine(41.5))return false;
 let pressed=false;
 for(let t=0;t<4000&&!a.earned;t++){
  if(!a.active)return false;
  const target=a.phase==='open'?a.cx/TILE-2:41.5;
  const dx=target-x();let m=Math.abs(dx)>.2?(dx>0?BIT.right:BIT.left):0;
  if(a.phase==='open'&&Math.abs(dx)<.5&&ground()&&attackReady()&&!pressed){
   if(p.facing===1){m=BIT.attack;pressed=true;}else m=BIT.right;
  }else pressed=false;
  if(!step(m))return false;
 }
 if(!a.earned||a.hp!==0||a.crackCharges<1||a.actualHits<1)return false;
 if(!claim)return true;
 return fine(61.5)&&step(0)&&step(BIT.up)&&a.claimed;
}
