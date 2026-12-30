import {TILE} from '../config';
import {BIT} from '../engine/input';
import type {Player} from '../game/player';
import type {PamirCopperTrial} from '../game/entities/pamir-copper-trial';
import {PAMIR_COPPER_LAYOUT as L} from './copper-route';
export type CopperDriver={player:Player;actor:PamirCopperTrial;step(mask:number):boolean;time:()=>number;aim:()=>{x:number;y:number}|null};
export function runCopperInput({player:p,actor:a,step:tick,time,aim}:CopperDriver):boolean{
 const step=(m=0,n=1)=>{for(let i=0;i<n;i++)if(!tick(m))return false;return true;};
 const until=(ok:()=>boolean,n:number,m=0)=>{for(let i=0;i<n&&!ok();i++)if(!step(m))return false;return ok();};
 const x=()=>p.cx/TILE,f=()=>p.bottom/TILE,phase=()=>a.phase,ground=(fl:number)=>p.onGround&&p.body.vy>=0&&f()===fl;
 const fine=(target:number,fl:number)=>{for(let i=0;i<220;i++){if(Math.abs(x()-target)<.13&&Math.abs(p.body.vx)<.4&&ground(fl))return step(0,3)&&ground(fl);if(!step(Math.abs(x()-target)<.13?0:x()<target?BIT.right:BIT.left))return false;}return false;};
 if(!step(0,4)||!ground(L.launch[2])||Math.abs(x()-(L.control[0]+.5))>.5||!step(BIT.up)||phase()!=='ready')return false;
 if(!fine(26.125,L.launch[2]))return false;
 // The native wind waveform (period ~314 ticks) is visible on the vane.
 // Wait for the broad favorable interval, not a fake independent timer.
 if(!until(()=>{const k=(time()*.02)%(Math.PI*2);return k>=.70&&k<=1.1;},340))return false;
 if(!step(BIT.right|BIT.jump)||!a.launchWitness||!until(()=>!p.onGround&&aim()?.x===(L.ring[0]+.5)*TILE,100,BIT.right|BIT.jump))return false;
 if(!step(BIT.right|BIT.dash)||!a.hookWitness||!until(()=>phase()==='flight',55,BIT.right)||!a.popWitness)return false;
 if(!until(()=>ground(L.ledge[2]),100,BIT.right)||phase()!=='landed'||!fine(L.read[0]+.5,L.ledge[2]))return false;
 return step(BIT.up)&&a.earned;
}
