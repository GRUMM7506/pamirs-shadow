import {TILE} from '../config';
import {BIT} from '../engine/input';
import type {Player} from '../game/player';
import type {RimRidgeTrial} from '../game/entities/rim-ridge-trial';
export type RidgeDriver={player:Player;actor:RimRidgeTrial;step(mask:number):boolean};
export function runRidgeInput({player:p,actor:a,step:tick}:RidgeDriver):boolean{
 const step=(m=0,n=1)=>{for(let i=0;i<n;i++)if(!tick(m))return false;return true;};
 const x=()=>p.cx/TILE,ground=(f:number)=>p.onGround&&p.body.vy>=0&&p.bottom===f*TILE;
 const until=(ok:()=>boolean,n:number,m=0)=>{for(let i=0;i<n&&!ok();i++)if(!step(m))return false;return ok();};
 const fine=(target:number,f:number)=>{for(let i=0;i<350;i++){if(Math.abs(x()-target)<.125&&ground(f)&&Math.abs(p.body.vx)<.7)return step(0,3);if(!step(Math.abs(x()-target)<.125?0:x()<target?BIT.right:BIT.left))return false;}return false;};
 if(!fine(55.5,15)||!step(BIT.right|BIT.jump)||!until(()=>p.wallDir===1,80,BIT.right|BIT.jump)||!step(BIT.right,4)||!step(BIT.left|BIT.jump)||a.wallJumps!==1||!until(()=>p.wallDir===-1,80,BIT.left|BIT.jump)||!step(BIT.left,4)||!step(BIT.right|BIT.jump)||Number(a.wallJumps)!==2||!until(()=>ground(8)&&x()>=58,100,BIT.right|BIT.jump))return false;
 if(!fine(61.5,8)||!until(()=>x()>=64.85,100,BIT.right)||!step(BIT.right|BIT.jump,2)||!until(()=>ground(8)&&x()>=69,100,BIT.right|BIT.jump))return false;
 return a.gapWitness&&fine(74.5,8)&&step()&&step(BIT.up)&&a.earned;
}
