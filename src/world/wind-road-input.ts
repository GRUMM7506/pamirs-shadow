import {TILE} from '../config';
import {BIT} from '../engine/input';
import type {Player} from '../game/player';
import type {RimWindRoadTrial} from '../game/entities/rim-wind-road';
import {RIM_WIND_ROAD_LAYOUT as L,rimWindRoadPhase} from './wind-rim-road-route';
type Driver={player:Player;actor:RimWindRoadTrial;step(mask:number):boolean;time():number};
export function windRoadController({player:q,actor:a,step,time}:Driver){
 const x=()=>q.cx/TILE,f=()=>q.bottom/TILE,g=(n:number)=>q.onGround&&q.body.vy>=0&&f()===n;
 const many=(m=0,n=1)=>{for(let i=0;i<n;i++)if(!step(m))return false;return true;};
 const until=(ok:()=>boolean,n:number,m=0)=>{for(let i=0;i<n&&!ok();i++)if(!step(m))return false;return ok();};
 const fine=(target:number,floor:number)=>{for(let i=0;i<500;i++){if(Math.abs(x()-target)<.125&&g(floor)&&Math.abs(q.body.vx)<.3)return many(0,3);if(!step(Math.abs(x()-target)<.125?0:x()<target?BIT.right:BIT.left))return false;}return false;};
 const wait=(ring:1|2)=>until(()=>rimWindRoadPhase(time()+1)===ring,330);
 const lower=()=>fine(L.control[0]+.5,L.launch[2])&&step(BIT.up)&&a.phase==='ready'&&wait(1)&&step(BIT.right|BIT.dash)&&a.lowerWitness&&until(()=>a.lowerReleased,65,BIT.right)&&until(()=>g(L.middle[2]),100,BIT.right)&&a.middleWitness&&fine(L.stop[0]+.5,L.middle[2]);
 const upper=()=>a.middleWitness&&fine(L.stop[0]+.5,L.middle[2])&&wait(2)&&step(BIT.right|BIT.dash)&&a.upperWitness&&until(()=>a.upperReleased,65,BIT.right)&&until(()=>g(L.ledge[2]),100,BIT.right)&&a.phase==='landed'&&fine(L.read[0]+.5,L.ledge[2]);
 return {x,f,g,many,until,fine,wait,lower,upper,read:()=>fine(L.read[0]+.5,L.ledge[2])&&step(BIT.up)&&a.earned};
}
