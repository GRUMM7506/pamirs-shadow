import {TILE} from '../config';
import {BIT} from '../engine/input';
import type {Player} from '../game/player';
import type {RimCourtEndTrial} from '../game/entities/rim-court-end';
import {RIM_COURT_END_LAYOUT as L} from './court-rim-end-route';
type Driver={player:Player;step(mask:number):boolean};
export function courtEndController({player:q,step}:Driver){
 const x=()=>q.cx/TILE,f=()=>q.bottom/TILE,g=(n:number)=>q.onGround&&q.body.vy>=0&&f()===n;
 const many=(m=0,n=1)=>{for(let i=0;i<n;i++)if(!step(m))return false;return true;};
 const until=(ok:()=>boolean,n:number,m=0)=>{for(let i=0;i<n&&!ok();i++)if(!step(m))return false;return ok();};
 const steer=(target:number)=>Math.abs(x()-target)<.2?0:x()<target?BIT.right:BIT.left;
 const fine=(target:number,floor:number)=>{for(let i=0;i<600;i++){if(Math.abs(x()-target)<.125&&g(floor)&&Math.abs(q.body.vx)<.3)return many(0,3);if(!step(Math.abs(x()-target)<.125?0:x()<target?BIT.right:BIT.left))return false;}return false;};
 const jump=(target:number,floor:number)=>{if(!many(0,2))return false;for(let i=0;i<120;i++){if(i>0&&g(floor)&&Math.abs(x()-target)<.26)return many(0,3);if(!step(steer(target)|(i<24?BIT.jump:0)))return false;}return false;};
 const drop=(floor:number)=>many(0,2)&&step(BIT.down|BIT.jump)&&until(()=>g(floor),100)&&many(0,3);
 const hook=(a:RimCourtEndTrial)=>fine(L.control[0]+.5,L.launch[2])&&many(0,2)&&step(BIT.right|BIT.dash)&&a.hookWitness&&until(()=>a.hookReleased,65,BIT.right)&&until(()=>x()>=96.5,100,BIT.right)&&until(()=>g(L.ledge[2]),100)&&a.landingWitness&&fine(L.claim[0]+.5,L.ledge[2]);
 return {x,f,g,many,until,fine,jump,drop,hook,read:(a:RimCourtEndTrial)=>fine(L.claim[0]+.5,L.ledge[2])&&step(BIT.up)&&a.earned};
}
