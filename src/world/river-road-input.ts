import {TILE} from '../config';
import {BIT} from '../engine/input';
import {T,type Tilemap} from '../engine/tilemap';
import type {Player} from '../game/player';
import type {RimRiverRoadTrial} from '../game/entities/rim-river-road-trial';
type Driver={player:Player;step(mask:number):boolean;map?:Tilemap};
type WetDriver=Driver&{map:Tilemap;actor:RimRiverRoadTrial};
export function riverRoadDryController({player:q,step}:Driver){
 const x=()=>q.cx/TILE,y=()=>q.cy/TILE,f=()=>q.bottom/TILE,g=(n:number)=>q.onGround&&q.body.vy>=0&&f()===n;
 const many=(m=0,n=1)=>{for(let i=0;i<n;i++)if(!step(m))return false;return true;};
 const until=(ok:()=>boolean,n:number,m:number|(()=>number)=0)=>{for(let i=0;i<n&&!ok();i++)if(!step(typeof m==='function'?m():m))return false;return ok();};
 const steer=(target:number,tol=.2)=>Math.abs(x()-target)<tol?0:x()<target?BIT.right:BIT.left;
 const fine=(target:number,floor:number)=>{for(let i=0;i<600;i++){if(Math.abs(x()-target)<.125&&g(floor)&&Math.abs(q.body.vx)<.7)return many(0,3);if(!step(steer(target,.125)))return false;}return false;};
 const jump=(target:number,floor:number)=>{if(!many(0,2))return false;for(let i=0;i<120;i++){if(i>0&&g(floor)&&Math.abs(x()-target)<.26)return many(0,3);if(!step(steer(target)|(i<24?BIT.jump:0)))return false;}return false;};
 const drop=(floor:number)=>many(0,2)&&step(BIT.down|BIT.jump)&&until(()=>g(floor),100)&&many(0,3);
 const retreat=()=>fine(51.5,22)&&[19,16,13,11].every(n=>jump(51.5,n))&&fine(9.5,11)&&[14,17,20,23].every(drop)&&fine(14.5,25)&&[28,31].every(drop)&&fine(17.5,33);
 return {x,y,f,g,many,until,steer,fine,jump,drop,retreat};
}
export function riverRoadController(d:WetDriver){
 const {player:q,map,actor:a,step}=d,c=riverRoadDryController(d),{x,y,f,g,until,steer,fine,jump}=c;
 const head=()=>map.at(q.cx,q.y+2)===T.WATER,headLeap=()=>map.at(q.cx,q.y+4)===T.WATER,torso=()=>map.at(q.cx,q.cy)===T.WATER;
 const depth=()=>y()<29.3?BIT.down:y()>30.3?BIT.up:0;
 const pocketHeight=()=>y()<25.12?BIT.down:head()||y()>25.42?BIT.up:0;
 const first=(low=false)=>fine(18.5,25)&&step(BIT.up)&&a.phase==='entry'&&until(()=>x()>=21.5,100,BIT.right)&&until(()=>head()&&torso()&&q.y>=27*TILE,120,BIT.down)&&until(()=>x()>=31.3,220,()=>BIT.right|depth())&&a.firstWitness&&(!low||until(()=>q.air<=80,600,BIT.down))&&until(()=>a.pocketWitness,160,()=>steer(31.3,.35)|pocketHeight())&&until(()=>q.air===600,180,()=>steer(31.3,.35)|pocketHeight());
 const second=()=>until(()=>head()&&torso()&&q.y>=27*TILE,140,()=>steer(31.3,.4)|BIT.down)&&until(()=>x()>=45.5,280,()=>BIT.right|depth())&&a.secondWitness&&until(()=>x()>=47.5&&!head()&&!headLeap()&&torso()&&q.swimming,140,()=>BIT.right|(y()<25.12?BIT.down:headLeap()?BIT.up:pocketHeight()));
 const bank=()=>!headLeap()&&torso()&&q.swimming&&step(BIT.right|BIT.jump)&&a.surfaceWitness&&until(()=>x()>=49.8,110,BIT.right)&&until(()=>g(25),110)&&a.bankWitness;
 const read=()=>fine(51.5,25)&&jump(51.5,22)&&fine(55.5,22)&&step(BIT.up)&&a.earned;
 return {...c,first,second,bank,read,head,torso,f};
}
