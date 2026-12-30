import {TILE} from '../config';
import {BIT} from '../engine/input';
import type {Player} from '../game/player';
import type {RimShiftGul} from '../game/entities/rim-shift-gul';
import {RIM_SHIFT_END_LAYOUT as L} from './shift-rim-end-route';
export type ShiftEndDriver={player:Player;actor:RimShiftGul;step(mask:number):boolean;attackReady():boolean};
export function runShiftEndInput({player:p,actor:a,step:tick,attackReady}:ShiftEndDriver,claim=true):boolean{
 const step=(m=0,n=1)=>{for(let i=0;i<n;i++)if(!tick(m))return false;return true;};
 const x=()=>p.cx/TILE,g=(f:number)=>p.onGround&&p.body.vy>=0&&p.bottom===f*TILE;
 const fine=(target:number,floor:number)=>{for(let i=0;i<450;i++){if(Math.abs(x()-target)<.16&&g(floor)&&Math.abs(p.body.vx)<.7)return step(0,3);if(!step(Math.abs(x()-target)<.16?0:x()<target?BIT.right:BIT.left))return false;}return false;};
 const upper=L.upperTier[2],lower=L.stage[2],stance=L.boss[0]-1.25;
 const jumpUpper=()=>{const target=Math.max(L.upperTier[0]+1.5,x());if(!step(0,2))return false;
  for(let i=0;i<75;i++){if(i>0&&g(upper)&&Math.abs(x()-target)<.3)return step(0,3);if(!step((Math.abs(x()-target)<.2?0:x()<target?BIT.right:BIT.left)|(i<24?BIT.jump:0)))return false;}return false;};
 const dropLower=()=>{if(!step(0,2)||!step(BIT.down|BIT.jump))return false;for(let i=0;i<75&&!g(lower);i++)if(!step())return false;return g(lower);};
 if(!fine(L.control[0]+.5,lower)||!step(BIT.up)||!a.active)return false;
 for(let i=0;i<150&&a.phase==='idle';i++)if(!step(BIT.right))return false;
 let cycle=-1,pressed=false;
 for(let t=0;t<4000&&!a.earned;t++){
  if(!a.active)return false;
  const safe=a.warnedTier==='upper'?lower:upper;
  if(a.phase==='tell'&&cycle!==a.waveCount){
   cycle=a.waveCount;
   if(!g(safe)&&!(safe===upper?jumpUpper():dropLower()))return false;
   if(!fine(stance,safe))return false;
   pressed=false;
  }
  if(a.phase==='open'){
   const dx=stance-x();let m=Math.abs(dx)>.35?(dx>0?BIT.right:BIT.left):0;
   if(Math.abs(dx)<.6&&g(safe)&&attackReady()&&!pressed){if(p.facing===1){m=BIT.attack;pressed=true;}else m=BIT.right;}
   else pressed=false;
   if(!step(m))return false;
  }else {pressed=false;if(!step())return false;}
 }
 if(!a.earned||a.hp!==0||a.waveCount<2||a.actualHits<1||a.rockContacts!==0)return false;
 if(!claim)return true;
 // The defeating sword hit still has its native hitstop and cooldown. A
 // fresh drop must happen afterward, not during the frozen input frames.
 for(let i=0;i<40&&!attackReady();i++)if(!step())return false;
 if(!attackReady())return false;
 if(!g(lower)&&!dropLower())return false;
 return fine(L.claim[0]+.5,lower)&&step()&&step(BIT.up)&&a.claimed;
}
