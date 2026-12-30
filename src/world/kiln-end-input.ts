import {TILE} from '../config';
import {BIT} from '../engine/input';
import type {Player} from '../game/player';
import type {RimKilnEndTrial} from '../game/entities/rim-kiln-end-trial';
export type KilnEndDriver={player:Player;actor:RimKilnEndTrial;step(mask:number):boolean};
export function kilnEndController({player:p,actor:a,step:tick}:KilnEndDriver){
 const x=()=>p.cx/TILE,g=(n:number)=>p.onGround&&p.body.vy>=0&&p.bottom===n*TILE;
 const step=(m=0,n=1)=>{for(let i=0;i<n;i++)if(!tick(m))return false;return true;};
 const fine=(target:number,floor:number)=>{for(let i=0;i<450;i++){if(Math.abs(x()-target)<.125&&g(floor)&&Math.abs(p.body.vx)<.3)return step(0,3);if(!step(Math.abs(x()-target)<.125?0:x()<target?BIT.right:BIT.left))return false;}return false;};
 const jump=(target:number,floor:number)=>{if(!step(0,2))return false;for(let i=0;i<110;i++){if(i>0&&g(floor)&&Math.abs(x()-target)<.26)return step(0,5);if(!step((Math.abs(x()-target)<.2?0:x()<target?BIT.right:BIT.left)|(i<24?BIT.jump:0)))return false;}return false;};
 const align=()=>fine(45.5,13)&&step(BIT.light,22)&&a.nicheOpen;
 const claim=()=>jump(45.5,10)&&jump(45.5,8)&&fine(51.5,8)&&step(BIT.up)&&a.earned;
 return {align,claim,fine,jump};
}
