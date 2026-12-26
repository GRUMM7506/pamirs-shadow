import {TILE} from '../config';
import {BIT} from '../engine/input';
import {T,type Tilemap} from '../engine/tilemap';
import type {Player} from '../game/player';
import type {RimRiverCacheSeam} from '../game/entities/rim-river-cache';
import {riverRoadDryController} from './river-road-input';
type Driver={player:Player;step(mask:number):boolean;map:()=>Tilemap};
export function riverCacheController(d:Driver){
 const q=d.player,c=riverRoadDryController({player:q,step:d.step}),{x,y,g,many,until,steer,fine,jump,drop}=c;
 const head=()=>d.map().at(q.cx,q.y+2)===T.WATER,headLeap=()=>d.map().at(q.cx,q.y+4)===T.WATER,torso=()=>d.map().at(q.cx,q.cy)===T.WATER;
 const depth=()=>y()<18.25?BIT.down:y()>18.65?BIT.up:0;
 const pocket=()=>y()<13.05?BIT.down:head()||headLeap()||y()>13.35?BIT.up:0;
 const swim=(a:RimRiverCacheSeam,holdSurface=true)=>fine(9.5,11)&&d.step(BIT.up)&&a.phase==='entry'&&until(()=>x()<=6.85,100,BIT.left)&&until(()=>head()&&torso()&&q.swimming&&q.y>=17*TILE,150,()=>steer(6.85,.25)|BIT.down)&&until(()=>a.underWitness&&x()<=2.65,160,()=>BIT.left|depth())&&until(()=>a.pocketWitness&&!headLeap()&&torso()&&q.swimming,160,()=>steer(2.5,.3)|pocket())&&String(a.phase)==='surface'&&many(0,1)&&!headLeap()&&torso()&&q.swimming&&d.step(BIT.jump)&&a.surfaceWitness&&(!holdSurface||until(()=>q.body.vy>=0,60,BIT.jump))&&until(()=>g(11),100,()=>steer(2.5))&&fine(2.5,11)&&a.gateReady&&many(0,21);
 const climb=()=>fine(43.5,28)&&jump(41.5,26)&&fine(31.5,26)&&jump(29.5,24)&&fine(23.5,24)&&jump(21.5,22)&&fine(13.5,22)&&[20,18,15,12,9].every(f=>jump(13.5,f))&&until(()=>x()<=8.5,100,BIT.left)&&until(()=>g(11),100)&&fine(7.5,11);
 const descend=()=>fine(8.5,11)&&jump(12.5,9)&&[12,15,18,20,22].every(drop)&&fine(21.5,22)&&until(()=>x()>=24.5,100,BIT.right)&&until(()=>g(24),100)&&fine(29.5,24)&&until(()=>x()>=32.5,100,BIT.right)&&until(()=>g(26),100)&&fine(41.5,26)&&until(()=>x()>=44.5,100,BIT.right)&&until(()=>g(28),100)&&fine(54.5,28);
 const back=()=>fine(4.5,11)&&jump(9.5,11)&&fine(9.5,11);
 return {...c,swim,climb,descend,back};
}
