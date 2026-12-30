import {TILE} from '../config';
import {BIT} from '../engine/input';
import {T,type Tilemap} from '../engine/tilemap';
import type {AshtClosetTrial} from '../game/entities/asht-closet-trial';
import type {Player} from '../game/player';

/** Bounded actual input witness from the dry Charog stance; all positions,
 * breath, light and local history are observed rather than assigned. */
export type ClosetInputDriver={player:Player;actor:AshtClosetTrial;map:Tilemap;step(mask:number):boolean};
export function runClosetInput({player:p,actor:a,map,step:tick}:ClosetInputDriver):boolean{
 const x=()=>p.cx/TILE,cy=()=>p.cy/TILE,f=()=>p.bottom/TILE,grounded=(floor:number)=>p.onGround&&p.body.vy>=0&&!p.inWater&&f()===floor;
 const step=(m=0,n=1)=>{for(let i=0;i<n;i++)if(!tick(m))return false;return true;};
 const until=(ok:()=>boolean,n:number,m=0)=>{for(let i=0;i<n&&!ok();i++)if(!step(m))return false;return ok();};
 const near=(v:number)=>Math.abs(x()-v)<.125;
 const fine=(v:number,floor:number)=>{
  for(let i=0;i<420;i++){if(near(v)&&grounded(floor))return step(0,4)&&grounded(floor);if(!step(near(v)?0:x()<v?BIT.right:BIT.left))return false;}return false;
 };
 const jump=(v:number,floor:number)=>{
  if(!step(0,2))return false;
  for(let i=0;i<100;i++){
   if(i>0&&Math.abs(x()-v)<.26&&grounded(floor))return step(0,5)&&grounded(floor);
   if(!step((Math.abs(x()-v)<.2?0:x()<v?BIT.right:BIT.left)|(i<24?BIT.jump:0)))return false;
  }return false;
 };
 const drop=(fl:number)=>step(0,2)&&step(BIT.down|BIT.jump)&&until(()=>grounded(fl),85);
 const swim=(right:boolean,to:number)=>{
  for(let i=0;i<350&&(right?x()<to:x()>to);i++){
   if(!step((right?BIT.right:BIT.left)|(cy()<28.4?BIT.down:cy()>29.3?BIT.up:0)))return false;
  }return right?x()>=to:x()<=to;
 };
 if(!step(0,4)||!grounded(24)||Math.abs(x()-51.5)>.5||!step(BIT.left)||!step(0,6)||!step(BIT.light,26)||!a.hingeWitness)return false;
 if(!until(()=>x()>=55.5,120,BIT.right)||!until(()=>grounded(26),100)||!drop(28)||!drop(31)||!fine(42.5,31))return false;
 if(!until(()=>x()<=39.5,100,BIT.left|BIT.down)||!swim(false,20.5)||!p.swimming||map.at(p.cx,p.y+2)!==T.WATER)return false;
 if(!step()||!until(()=>cy()>=29.5,90,BIT.down)||!until(()=>a.submergedWitness,40,BIT.down))return false;
 if(!until(()=>map.at(p.cx,p.y+2)===T.EMPTY,90,BIT.up)||!until(()=>a.bubbleWitness&&p.air===600,200,BIT.up))return false;
 if(!until(()=>cy()>=28.4,100,BIT.down)||!swim(true,41.5)||!until(()=>grounded(31),100)||!fine(54.5,31))return false;
 if(!jump(54.5,28)||!jump(54.5,26)||!step(0,2)||!until(()=>f()<=23.95,45,BIT.jump)||!until(()=>x()<=50.5,65,BIT.left|BIT.jump)||!until(()=>grounded(24),100))return false;
 if(!fine(23.5,24)||!jump(22.5,21)||!fine(20.5,21))return false;
 return step(BIT.up)&&a.earned&&a.hingeWitness&&a.submergedWitness&&a.bubbleWitness&&grounded(21);
}
