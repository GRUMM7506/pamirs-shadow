import {TILE} from '../config';
import {BIT} from '../engine/input';
import {T,type Tilemap} from '../engine/tilemap';
import type {Player} from '../game/player';
import type {FannGlassTrial} from '../game/entities/fann-glass-trial';
import {FANN_GLASS_LAYOUT as L} from './glass-route';

export type GlassInputDriver={player:Player;actor:FannGlassTrial;map:Tilemap;step(mask:number):boolean};
/** Genuine bounded native input, including actual submerged air use,
 * head-clear departure, low-lip contact and delayed owned Double. */
export function runGlassInput({player:p,actor:a,map,step:tick}:GlassInputDriver):boolean{
 const x=()=>p.cx/TILE,cy=()=>p.cy/TILE,f=()=>p.bottom/TILE,phase=()=>a.phase,ground=(fl:number)=>p.onGround&&p.body.vy>=0&&!p.inWater&&f()===fl;
 const step=(m=0,n=1)=>{for(let i=0;i<n;i++)if(!tick(m))return false;return true;};
 const until=(ok:()=>boolean,n:number,m=0)=>{for(let i=0;i<n&&!ok();i++)if(!step(m))return false;return ok();};
 const fine=(target:number,fl:number)=>{for(let i=0;i<220;i++){if(Math.abs(x()-target)<.125&&ground(fl))return step(0,4)&&ground(fl);if(!step(Math.abs(x()-target)<.125?0:x()<target?BIT.right:BIT.left))return false;}return false;};
 if(!step(0,4)||!ground(29)||Math.abs(x()-(L.control[0]+.5))>.5)return false;
 if(!until(()=>x()>=40.2,160,BIT.right)||!until(()=>cy()>=30.6,100,BIT.down)||!step(BIT.down,8))return false;
 for(let i=0;i<110;i++){
  if(Math.abs(x()-40.75)<.15&&Math.abs(p.body.vx)<.2)break;
  if(!step(BIT.down|(x()<40.6?BIT.right:x()>40.9?BIT.left:0)))return false;
 }
 if(!a.submergedWitness||p.air>=600||!p.swimming||map.at(p.cx,p.y+2)!==T.WATER)return false;
 if(!until(()=>p.inWater&&map.at(p.cx,p.y+2)!==T.WATER&&f()<=29.5625,100,BIT.up)||!step(BIT.right))return false;
 if(!step(BIT.right|BIT.jump)||!a.surfaceWitness||!until(()=>x()>=42.3125,80,BIT.right|BIT.jump)||!step(BIT.right))return false;
 if(phase()!=='clear'||!a.clearanceWitness||p.swimming||!p.doubleAvail)return false;
 if(!step(BIT.right|BIT.jump)||!a.doubleWitness||p.doubleAvail||!until(()=>ground(L.ledge[2]),100,BIT.right|BIT.jump))return false;
 if(phase()!=='landed'||!fine(L.read[0]+.5,L.ledge[2]))return false;
 return step(BIT.up)&&a.earned&&ground(L.ledge[2]);
}
