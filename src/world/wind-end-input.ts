import {TILE} from '../config';
import {BIT} from '../engine/input';
import type {Player} from '../game/player';
import type {RimWindEndTrial} from '../game/entities/rim-wind-end';
import {RIM_WIND_END_LAYOUT as L} from './wind-rim-end-route';
type Driver={player:Player;actor:RimWindEndTrial;step(mask:number):boolean};
export function windEndController({player:q,actor:a,step}:Driver){
 const x=()=>q.cx/TILE,f=()=>q.bottom/TILE,g=(n:number)=>q.onGround&&q.body.vy>=0&&f()===n;
 const many=(m=0,n=1)=>{for(let i=0;i<n;i++)if(!step(m))return false;return true;};
 const until=(ok:()=>boolean,n:number,m=0)=>{for(let i=0;i<n&&!ok();i++)if(!step(m))return false;return ok();};
 const fine=(target:number,floor:number)=>{for(let i=0;i<500;i++){if(Math.abs(x()-target)<.125&&g(floor)&&Math.abs(q.body.vx)<.3)return many(0,3);if(!step(Math.abs(x()-target)<.125?0:x()<target?BIT.right:BIT.left))return false;}return false;};
 const hook=()=>fine(L.control[0]+.5,L.launch[2])&&many(0,2)&&step(BIT.right|BIT.dash)&&a.hookWitness&&until(()=>a.hookReleased,65,BIT.right)&&until(()=>g(L.ledge[2]),110,BIT.right)&&a.landingWitness&&fine(L.samovar[0]+.5,L.ledge[2]);
 const lowerLadder=()=>a.landingWitness&&fine(L.lever[0]+.5,L.ledge[2])&&step(BIT.up)&&a.ladderDeployed&&!a.rested;
 const rest=()=>fine(L.samovar[0]+.5,L.ledge[2])&&step(BIT.up)&&a.rested&&q.state==='sit';
 return {x,f,g,many,until,fine,hook,lowerLadder,rest};
}
