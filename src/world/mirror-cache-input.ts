import {TILE} from '../config';
import {BIT} from '../engine/input';
import type {Player} from '../game/player';
import {T,type Tilemap} from '../engine/tilemap';
import type {RimMirrorCacheTrial} from '../game/entities/rim-mirror-cache-trial';
export type MirrorCacheDriver={player:Player;actor:RimMirrorCacheTrial;map:Tilemap;step(mask:number):boolean;phaseTick():number};
export function mirrorCacheController({player:p,actor:a,map,step:tick,phaseTick}:MirrorCacheDriver){
 const x=()=>p.cx/TILE,y=()=>p.cy/TILE,f=()=>p.bottom/TILE,g=(n:number)=>p.onGround&&p.body.vy>=0&&f()===n,clear=()=>map.at(p.cx,p.y+2)!==T.WATER;
 const step=(m=0,n=1)=>{for(let i=0;i<n;i++)if(!tick(m))return false;return true;};
 const until=(ok:()=>boolean,n:number,m:number|(()=>number)=0)=>{for(let i=0;i<n&&!ok();i++)if(!step(typeof m==='function'?m():m))return false;return ok();};
 const fine=(target:number,floor:number)=>{for(let i=0;i<500;i++){if(Math.abs(x()-target)<.125&&g(floor)&&Math.abs(p.body.vx)<.7)return step(0,3);if(!step(Math.abs(x()-target)<.125?0:x()<target?BIT.right:BIT.left))return false;}return false;};
 const dive=(reverse=true,low=false)=>{
  if(!until(()=>phaseTick()%440===(reverse?220:0),480)||!until(()=>x()<=40.5,90,BIT.left)||!until(()=>y()>=29.5,90,BIT.down))return false;
  if(!until(()=>x()<=31.5,200,()=>BIT.left|(y()<29.5?BIT.down:y()>30.6?BIT.up:0)))return false;
  if(low&&(!until(()=>f()>=32.99,100,BIT.down)||!until(()=>p.air<=80,850,BIT.down)))return false;
  if(!until(()=>clear()&&p.inWater,110,()=>BIT.up|(x()<30.3?BIT.right:x()>31.8?BIT.left:0)))return false;
  const air=p.air;if(!step()||p.air!==Math.min(600,air+6)||!p.inWater||low&&(air>=80||air<=0))return false;
  if(!until(()=>x()>=28.9&&x()<=30&&clear()&&p.inWater&&f()<=29.15,150,()=> (x()>29.5?BIT.left:x()<29.2?BIT.right:0)|(f()>29.15?BIT.up:f()<28.55?BIT.down:0)))return false;
  return step(BIT.left|BIT.jump)&&until(()=>x()<=26.6,90,BIT.left|BIT.jump)&&until(()=>g(27),100)&&fine(20.5,27)&&until(()=>p.air===600,100);
 };
 const read=()=>step(BIT.up)&&a.earned;
 return {dive,read,fine};
}
