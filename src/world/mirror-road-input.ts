import {TILE} from '../config';
import {BIT} from '../engine/input';
import type {Player} from '../game/player';
import {T,type Tilemap} from '../engine/tilemap';
import type {RimMirrorRoadTrial} from '../game/entities/rim-mirror-road-trial';
export type MirrorRoadDriver={player:Player;actor:RimMirrorRoadTrial;map:Tilemap;step(mask:number):boolean;phaseTick():number};
export function mirrorRoadController({player:p,actor:a,map,step:tick,phaseTick}:MirrorRoadDriver){
 const x=()=>p.cx/TILE,y=()=>p.cy/TILE,f=()=>p.bottom/TILE,g=(n:number)=>p.onGround&&p.body.vy>=0&&f()===n,clear=()=>map.at(p.cx,p.y+2)!==T.WATER;
 const step=(m=0,n=1)=>{for(let i=0;i<n;i++)if(!tick(m))return false;return true;};
 const until=(ok:()=>boolean,n:number,m:number|(()=>number)=0)=>{for(let i=0;i<n&&!ok();i++)if(!step(typeof m==='function'?m():m))return false;return ok();};
 const fine=(target:number,floor:number)=>{for(let i=0;i<500;i++){if(Math.abs(x()-target)<.125&&g(floor)&&Math.abs(p.body.vx)<.7)return step(0,3);if(!step(Math.abs(x()-target)<.125?0:x()<target?BIT.right:BIT.left))return false;}return false;};
 const pocket=(low=false)=>until(()=>x()>22,90,BIT.right)&&until(()=>y()>27,90,BIT.down)&&until(()=>x()>=33.9,220,BIT.right|BIT.down)&&(!low||until(()=>p.air<=100,600,BIT.down))&&until(()=>x()>=35,90,BIT.right|BIT.up)&&until(()=>clear()&&f()<=25.5625,160,BIT.up)&&step(BIT.left|BIT.jump)&&until(()=>x()<32.8,90,BIT.left|BIT.jump)&&until(()=>g(24),90)&&until(()=>p.air===600,100)&&a.pocketWitness;
 const cross=(reverse=true)=>until(()=>phaseTick()%400===(reverse?200:0),460)&&until(()=>x()>=35.25,90,BIT.right)&&until(()=>p.inWater,90,BIT.down)&&until(()=>y()>=26,90,BIT.down)&&until(()=>clear()&&f()<=25.5625,120,BIT.up)&&(reverse?until(()=>x()>=40.4,90,()=>BIT.right|(f()>26?BIT.up:f()<25.4?BIT.down:0))&&until(()=>x()>=44.875&&clear()&&f()<=25.5625,100,BIT.right|BIT.up):step(BIT.right,50));
 const jump=(kind:'good'|'early'|'late'|'ordinary'='good')=>{
  if(!step(BIT.right|BIT.jump))return false;
  if(kind==='early')return step(BIT.right|BIT.jump,2)&&step(BIT.right)&&step(BIT.right|BIT.jump)&&until(()=>p.inWater&&y()>29.4,120,BIT.down);
  if(kind==='late')return until(()=>x()>=48.5&&f()>=24.05,65,BIT.right|BIT.jump)&&step(BIT.right)&&step(BIT.right|BIT.jump)&&until(()=>p.inWater&&y()>29.4,120,BIT.down);
  if(kind==='ordinary')return until(()=>p.inWater&&y()>29.4,140,BIT.down);
  return until(()=>p.x>=47*TILE&&f()<=23.65&&!p.inWater,45,BIT.right|BIT.jump)&&step(BIT.right)&&step(BIT.right|BIT.jump)&&until(()=>g(21),90,BIT.right|BIT.jump);
 };
 const retry=()=>until(()=>p.inWater&&y()>29.4,120,BIT.down)&&until(()=>x()<=36.75,180,()=>BIT.left|(y()<29.5?BIT.down:y()>30.6?BIT.up:0))&&until(()=>x()<=35.7,90,BIT.left|BIT.up)&&until(()=>clear()&&f()<=25.5625,100,BIT.up)&&step(BIT.left|BIT.jump)&&until(()=>x()<32.8,90,BIT.left|BIT.jump)&&until(()=>g(24),100)&&until(()=>p.air===600,100);
 const read=()=>fine(53.5,21)&&step(BIT.up)&&a.earned;
 return {pocket,cross,jump,retry,read,fine};
}
