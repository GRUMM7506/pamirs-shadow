import {TILE} from '../config';
import {BIT} from '../engine/input';
import type {Player} from '../game/player';
import type {UnderNegativeTrial} from '../game/entities/under-negative-trial';
import {UNDER_NEGATIVE_LAYOUT as L} from './negative-route';
export type NegativeDriver={player:Player;actor:UnderNegativeTrial;step(mask:number):boolean};
export function runNegativeInput({player:p,actor:a,step:tick}:NegativeDriver):boolean{
 const step=(m=0,n=1)=>{for(let i=0;i<n;i++)if(!tick(m))return false;return true;};
 const until=(ok:()=>boolean,n:number,m=0)=>{for(let i=0;i<n&&!ok();i++)if(!step(m))return false;return ok();};
 const x=()=>p.cx/TILE,f=()=>p.bottom/TILE,phase=()=>a.phase,ground=()=>p.onGround&&p.body.vy>=0&&f()===L.gap[2];
 if(!step(0,4)||!ground()||Math.abs(x()-(L.control[0]+.5))>.5||!step(BIT.up)||phase()!=='forward')return false;
 if(!until(()=>phase()==='reverse',40)||!until(()=>phase()==='active',40)||!a.deck.active||!a.reversedWitness)return false;
 if(!until(()=>x()>=L.read[0]+.25,160,BIT.right))return false;
 if(!step(0,8)||!ground()||!a.boardedWitness||!a.landingWitness||a.supportedDistance<6*TILE)return false;
 return step(BIT.up)&&a.earned;
}
