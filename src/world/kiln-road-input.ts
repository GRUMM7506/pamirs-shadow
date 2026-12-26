import {TILE} from '../config';
import {BIT} from '../engine/input';
import type {Player} from '../game/player';
import type {RimKilnRoadTrial} from '../game/entities/rim-kiln-road-trial';
export type KilnRoadDriver={player:Player;actor:RimKilnRoadTrial;step(mask:number):boolean};
export function kilnRoadController({player:p,actor:a,step:tick}:KilnRoadDriver){
 const x=()=>p.cx/TILE,f=()=>p.bottom/TILE,g=(n:number)=>p.onGround&&p.body.vy>=0&&f()===n;
 const step=(m=0,n=1)=>{for(let i=0;i<n;i++)if(!tick(m))return false;return true;};
 const until=(ok:()=>boolean,n:number,m:number|(()=>number)=0)=>{for(let i=0;i<n&&!ok();i++)if(!step(typeof m==='function'?m():m))return false;return ok();};
 const fine=(target:number,floor:number)=>{for(let i=0;i<450;i++){if(Math.abs(x()-target)<.125&&g(floor)&&Math.abs(p.body.vx)<.7)return step(0,3);if(!step(Math.abs(x()-target)<.125?0:x()<target?BIT.right:BIT.left))return false;}return false;};
 const light1=()=>fine(30.5,27)&&step(BIT.right)&&step(0,4)&&step(BIT.light,22)&&a.vent1Lit;
 const light2=()=>fine(42.5,21)&&step(BIT.left)&&step(0,4)&&step(BIT.light,22)&&a.vent2Lit;
 const first=()=>until(()=>x()>=32.5,100,BIT.right)&&step(BIT.right|BIT.jump)&&until(()=>x()>=34.5,90,BIT.right|BIT.jump)&&until(()=>f()<=20.4,90,()=>BIT.jump|(x()>35.1?BIT.left:x()<34.2?BIT.right:0))&&until(()=>x()>=39.5,90,BIT.right|BIT.jump)&&until(()=>g(21),100);
 const second=()=>until(()=>x()>=43.5,100,BIT.right)&&step(BIT.right|BIT.jump)&&until(()=>x()>=45.5,90,BIT.right|BIT.jump)&&until(()=>f()<=14.4,90,()=>BIT.jump|(x()>46.1?BIT.left:x()<45.2?BIT.right:0))&&until(()=>x()>=50.5,90,BIT.right|BIT.jump)&&until(()=>g(15),100);
 const read=()=>fine(51.5,15)&&step(BIT.up)&&a.earned;
 return {light1,light2,first,second,read,fine};
}
