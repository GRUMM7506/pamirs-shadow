import {TILE} from '../config';
import {BIT} from '../engine/input';
import type {Player} from '../game/player';
import type {RimMirrorEndTrial} from '../game/entities/rim-mirror-end-trial';
export type MirrorEndDriver={player:Player;actor:RimMirrorEndTrial;step(mask:number):boolean};
export function runMirrorEndInput({player:p,actor:a,step:tick}:MirrorEndDriver,kind:'good'|'early'|'late'='good'){
 const x=()=>p.cx/TILE,f=()=>p.bottom/TILE,g=(n:number)=>p.onGround&&p.body.vy>=0&&f()===n;
 const step=(m=0,n=1)=>{for(let i=0;i<n;i++)if(!tick(m))return false;return true;};
 const until=(ok:()=>boolean,n:number,m=0)=>{for(let i=0;i<n&&!ok();i++)if(!step(m))return false;return ok();};
 const fine=(target:number,floor:number)=>{for(let i=0;i<450;i++){if(Math.abs(x()-target)<.125&&g(floor)&&Math.abs(p.body.vx)<.7)return step(0,3);if(!step(Math.abs(x()-target)<.125?0:x()<target?BIT.right:BIT.left))return false;}return false;};
 if(!fine(67.5,13)||!until(()=>x()<=63.75,110,BIT.left)||!step(BIT.left|BIT.jump))return false;
 if(kind==='early')return step(BIT.left|BIT.jump)&&step(BIT.left)&&step(BIT.left|BIT.jump)&&step(BIT.left|BIT.jump,8)&&step(BIT.right,12)&&until(()=>g(16),100);
 if(!until(()=>p.x+p.body.w<=63*TILE,40,BIT.left|BIT.jump)||!until(()=>p.body.vx>=.1,45,BIT.right)||!step(BIT.right))return false;
 if(kind==='late')return until(()=>f()>=13.2,80)&&step(BIT.right|BIT.jump)&&step(BIT.right|BIT.jump,16)&&until(()=>g(13),100);
 return a.reverseWitness&&step(BIT.right|BIT.jump)&&until(()=>g(9),90,BIT.right|BIT.jump)&&a.doubleWitness&&fine(68.5,9)&&step(BIT.up)&&a.earned;
}
