import {TILE} from '../config';
import {BIT} from '../engine/input';
import type {Player} from '../game/player';
import type {RimKilnCacheTrial} from '../game/entities/rim-kiln-cache-trial';

export type KilnCacheDriver={player:Player;actor:RimKilnCacheTrial;step(mask:number):boolean};
export function kilnCacheController({player:p,actor:a,step:tick}:KilnCacheDriver){
 const x=()=>p.cx/TILE,g=(f:number)=>p.onGround&&p.body.vy>=0&&p.bottom===f*TILE;
 const step=(m=0,n=1)=>{for(let i=0;i<n;i++)if(!tick(m))return false;return true;};
 const fine=(target:number,floor:number)=>{for(let i=0;i<450;i++){if(Math.abs(x()-target)<.125&&g(floor)&&Math.abs(p.body.vx)<.3)return step(0,3);if(!step(Math.abs(x()-target)<.125?0:x()<target?BIT.right:BIT.left))return false;}return false;};
 const reveal=()=>fine(17.5,11)&&step(BIT.left)&&step(0,5)&&p.facing===-1&&step(BIT.light,22)&&a.revealed;
 const remove=()=>fine(11.5,11)&&step(BIT.up)&&a.removedCount===1&&step(0,2)&&step(BIT.up)&&Number(a.removedCount)===2;
 const claim=()=>fine(7.5,11)&&step(BIT.up)&&a.earned;
 return {reveal,remove,claim,fine,step};
}
