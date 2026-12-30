import {TILE} from '../config';
import {BIT} from '../engine/input';
import type {Player} from '../game/player';
import type {RimCourtRoadTrial} from '../game/entities/rim-court-road';
import {RIM_COURT_ROAD_LAYOUT as L} from './court-rim-road-route';
type Driver={player:Player;step(mask:number):boolean};
export function courtRoadController({player:q,step}:Driver){
 const x=()=>q.cx/TILE,f=()=>q.bottom/TILE,g=(n:number)=>q.onGround&&q.body.vy>=0&&f()===n;
 const many=(m=0,n=1)=>{for(let i=0;i<n;i++)if(!step(m))return false;return true;};
 const until=(ok:()=>boolean,n:number,m=0)=>{for(let i=0;i<n&&!ok();i++)if(!step(m))return false;return ok();};
 const steer=(target:number)=>Math.abs(x()-target)<.2?0:x()<target?BIT.right:BIT.left;
 const fine=(target:number,floor:number)=>{for(let i=0;i<600;i++){if(Math.abs(x()-target)<.125&&g(floor)&&Math.abs(q.body.vx)<.3)return many(0,3);if(!step(Math.abs(x()-target)<.125?0:x()<target?BIT.right:BIT.left))return false;}return false;};
 const jump=(target:number,floor:number)=>{if(!many(0,2))return false;for(let i=0;i<120;i++){if(i>0&&g(floor)&&Math.abs(x()-target)<.26)return many(0,3);if(!step(steer(target)|(i<24?BIT.jump:0)))return false;}return false;};
 const drop=(floor:number)=>many(0,2)&&step(BIT.down|BIT.jump)&&until(()=>g(floor),100)&&many(0,3);
 const first=(a:RimCourtRoadTrial)=>fine(L.control[0]+.5,L.launch[2])&&step(BIT.up)&&a.phase==='ready'&&step(BIT.right|BIT.dash)&&a.firstWitness&&until(()=>a.firstReleased,65,BIT.right)&&until(()=>x()>=28.5,100,BIT.right)&&until(()=>g(L.middle[2]),100)&&a.middleWitness&&fine(L.stop[0]+.5,L.middle[2])&&a.middleStopped;
 const second=(a:RimCourtRoadTrial)=>a.middleWitness&&fine(L.stop[0]+.5,L.middle[2])&&a.middleStopped&&many(BIT.left|BIT.jump,5)&&step(BIT.left|BIT.dash)&&a.secondWitness&&until(()=>a.secondReleased,65,BIT.left)&&until(()=>x()<=22.5,100,BIT.left)&&until(()=>g(L.ledge[2]),100)&&a.phase==='landed'&&fine(L.read[0]+.5,L.ledge[2]);
 return {x,f,g,many,until,fine,jump,drop,first,second,read:(a:RimCourtRoadTrial)=>fine(L.read[0]+.5,L.ledge[2])&&step(BIT.up)&&a.earned};
}
