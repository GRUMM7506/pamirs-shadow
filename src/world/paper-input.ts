import {TILE} from '../config';
import {BIT} from '../engine/input';
import type {Player} from '../game/player';
import type {FannPaperTrial} from '../game/entities/fann-paper-trial';
import {FANN_PAPER_LAYOUT as L} from './paper-route';
export type PaperDriver={player:Player;actor:FannPaperTrial;step(mask:number):boolean};
export function runPaperInput({player:p,actor:a,step:tick}:PaperDriver):boolean{
 const step=(m=0,n=1)=>{for(let i=0;i<n;i++)if(!tick(m))return false;return true;};
 const until=(ok:()=>boolean,n:number,m=0)=>{for(let i=0;i<n&&!ok();i++)if(!step(m))return false;return ok();};
 const x=()=>p.cx/TILE,ground=(fl:number)=>p.onGround&&p.body.vy>=0&&!p.inWater&&p.bottom===fl*TILE;
 const fine=(target:number,fl:number)=>{for(let i=0;i<550;i++){if(Math.abs(x()-target)<.125&&ground(fl)&&Math.abs(p.body.vx)<.15)return step(0,4)&&ground(fl);if(!step(Math.abs(x()-target)<.125?0:x()<target?BIT.right:BIT.left))return false;}return false;};
 const drop=(fl:number)=>step(0,3)&&step(BIT.down|BIT.jump)&&until(()=>ground(fl),90);
 if(!step(0,4)||!ground(11)||Math.abs(x()-(L.control[0]+.5))>.5||!step(BIT.up)||!a.alignedWitness||!step(0,2))return false;
 if(!fine(L.page[0]+.5,L.page[1]+1)||!step(BIT.up)||!a.carryWitness||!step(0,2)||!fine(14.5,11))return false;
 for(const floor of [14,17,20,23,26,29])if(!drop(floor))return false;
 return fine(L.latch[0]+.5,L.latch[1]+1)&&step(0,3)&&step(BIT.up)&&a.earned&&ground(L.latch[1]+1);
}
