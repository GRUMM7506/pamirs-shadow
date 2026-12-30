import {TILE} from '../config';
import {BIT} from '../engine/input';
import {T,type Tilemap} from '../engine/tilemap';
import type {Player} from '../game/player';
import type {TugaiWhisperTrial} from '../game/entities/tugai-whisper-trial';
import {WHISPER_QUIET_TICKS} from '../game/entities/tugai-whisper-trial';
import {TUGAI_WHISPER_LAYOUT as L} from './whisper-route';
export type WhisperDriver={player:Player;actor:TugaiWhisperTrial;map:Tilemap;step(mask:number):boolean};
export function runWhisperInput({player:p,actor:a,map,step:tick}:WhisperDriver):boolean{
 const step=(m=0,n=1)=>{for(let i=0;i<n;i++)if(!tick(m))return false;return true;};
 const until=(ok:()=>boolean,n:number,m=0)=>{for(let i=0;i<n&&!ok();i++)if(!step(m))return false;return ok();};
 const x=()=>p.cx/TILE,cy=()=>p.cy/TILE,f=()=>p.bottom/TILE,ground=(fl:number)=>p.onGround&&p.body.vy>=0&&!p.inWater&&f()===fl;
 const headClear=()=>map.at(p.cx,p.y+2)!==T.WATER;
 const fine=(target:number,fl:number)=>{for(let i=0;i<250;i++){if(Math.abs(x()-target)<.125&&ground(fl))return step(0,4)&&ground(fl);if(!step(Math.abs(x()-target)<.125?0:x()<target?BIT.right:BIT.left))return false;}return false;};
 const jump=(target:number,fl:number)=>{if(!step(0,2))return false;for(let i=0;i<100;i++){if(i>0&&ground(fl)&&Math.abs(x()-target)<.24)return step(0,5)&&ground(fl);const h=Math.abs(x()-target)<.20?0:x()<target?BIT.right:BIT.left;if(!step(h|(i<24?BIT.jump:0)))return false;}return false;};
 const drop=(fl:number)=>step(0,2)&&step(BIT.down|BIT.jump)&&until(()=>ground(fl),90);
 if(!step(0,4)||!ground(11)||Math.abs(x()-(L.root[0]+.5))>.5||!until(()=>a.quietWitness,WHISPER_QUIET_TICKS+4))return false;
 if(!fine(30.5,11)||!jump(30.5,8)||!fine(31.5,8)||!jump(34.5,6))return false;
 if(!until(()=>x()>=51.5,180,BIT.right)||!until(()=>ground(8),80)||!fine(51.5,8)||!drop(11)||!fine(50.5,11))return false;
 if(!until(()=>x()<=46.5,100,BIT.left)||!until(()=>p.inWater&&!headClear()&&cy()>=14.3,100,BIT.down)||!step(BIT.down,5)||!a.farWitness)return false;
 if(!until(()=>x()<=35,130,BIT.down|BIT.left)||!a.crossingWitness||!a.underWitness||p.air>=600)return false;
 if(!until(()=>x()<=34.5,50,BIT.up|BIT.left)||!until(()=>p.inWater&&headClear()&&f()<=11.5625,100,BIT.up)||!step(BIT.left))return false;
 if(!step(BIT.left|BIT.jump)||!until(()=>x()<=31.5,70,BIT.left|BIT.jump)||!until(()=>ground(8),90)||!drop(11)||!fine(L.read[0]+.5,11))return false;
 return step(0,8)&&step(BIT.up)&&a.earned&&ground(11);
}
