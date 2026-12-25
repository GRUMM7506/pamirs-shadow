import {TILE} from '../config';
import {BIT} from '../engine/input';
import type {Player} from '../game/player';
import type {RuinsPalmTrial} from '../game/entities/ruins-palm-trial';
import {RUINS_PALM_LAYOUT as L} from './palm-route';

/** Actual bounded input only: fixed bright patch, genuine departure
 * through the low slit, stable physical shadow, fresh grounded Up. */
export type PalmInputDriver={player:Player;actor:RuinsPalmTrial;step(mask:number):boolean};
export function runPalmInput({player:p,actor:a,step:tick}:PalmInputDriver):boolean{
 const x=()=>p.cx/TILE,phase=()=>a.phase,ground=()=>p.onGround&&p.body.vy>=0&&p.bottom===L.deck[2]*TILE;
 const step=(m=0,n=1)=>{for(let i=0;i<n;i++)if(!tick(m))return false;return true;};
 if(!step(0,4)||!ground()||Math.abs(x()-(L.control[0]+.5))>.5||!step(BIT.up)||!step()||phase()!=='beam')return false;
 for(let attempt=0;attempt<3;attempt++){
  for(let i=0;i<180&&x()>19.95;i++)if(!step(BIT.left))return false;
  if(!a.beamWitness)return false;
  for(let i=0;i<30;i++){
   if(phase()==='aligned'&&ground())return step(BIT.up)&&a.earned&&ground();
   if(!step())return false;
  }
  // Turn-only adjustment from a dry stance still uses normal movement:
  // approach again from the right so the actual left hand casts the ray.
  for(let i=0;i<80&&x()<20.9;i++)if(!step(BIT.right))return false;
  if(!step(0,10))return false;
 }
 return false;
}
