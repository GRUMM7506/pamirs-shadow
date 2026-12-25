import {TILE} from '../config';
import {BIT} from '../engine/input';
import type {Player} from '../game/player';
import type {PamirMailbagTrial} from '../game/entities/pamir-mailbag-trial';
import {PAMIR_MAILBAG_LAYOUT as L} from './mailbag-route';
export type MailbagDriver={player:Player;actor:PamirMailbagTrial;step(mask:number):boolean;aim:()=>{x:number;y:number}|null};
export function runMailbagInput({player:p,actor:a,step:tick,aim}:MailbagDriver):boolean{
 const step=(m=0,n=1)=>{for(let i=0;i<n;i++)if(!tick(m))return false;return true;};
 const until=(ok:()=>boolean,n:number,m=0)=>{for(let i=0;i<n&&!ok();i++)if(!step(m))return false;return ok();};
 const x=()=>p.cx/TILE,f=()=>p.bottom/TILE,phase=()=>a.phase,ground=(fl:number)=>p.onGround&&p.body.vy>=0&&f()===fl;
 const fine=(target:number,fl:number)=>{for(let i=0;i<220;i++){if(Math.abs(x()-target)<.13&&Math.abs(p.body.vx)<.4&&ground(fl))return step(0,3)&&ground(fl);if(!step(Math.abs(x()-target)<.13?0:x()<target?BIT.right:BIT.left))return false;}return false;};
 if(!step(0,4)||!ground(L.launch[2])||Math.abs(x()-(L.control[0]+.5))>.5||!step(BIT.up)||phase()!=='ready')return false;
 if(!fine(26.125,L.launch[2]))return false;
 if(!step(BIT.right|BIT.jump)||!a.launchWitness||!until(()=>!p.onGround&&aim()?.x===(L.ring[0]+.5)*TILE,100,BIT.right|BIT.jump))return false;
 if(!step(BIT.right|BIT.dash)||!a.hookWitness||!until(()=>phase()==='flight',55,BIT.right)||!a.popWitness)return false;
 // Six genuine airborne frames after the real native pop, then a
 // separate fresh Up at the physical mounted clasp, not a buffered Hook.
 if(!step(BIT.right,6)||!step(BIT.right|BIT.up)||!a.releaseWitness||phase()!=='released')return false;
 if(!until(()=>a.bridgeWitness,90,BIT.right)||!a.bridge.active||!until(()=>phase()==='landed',85,BIT.right)||!a.landingWitness||!fine(L.read[0]+.5,L.ledge[2]))return false;
 return step(BIT.up)&&a.earned&&a.bridge.active&&ground(L.ledge[2]);
}
