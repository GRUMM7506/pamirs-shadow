import {TILE} from '../config';
import {BIT} from '../engine/input';
import type {Player} from '../game/player';
import type {RimShiftRoadTrial} from '../game/entities/rim-shift-road-trial';
import {RIM_SHIFT_ROAD_LAYOUT as L} from './shift-rim-road-route';
export type ShiftRoadDriver={player:Player;actor:RimShiftRoadTrial;step(mask:number):boolean};
export function shiftRoadController({player:p,actor:a,step:tick}:ShiftRoadDriver){
 const x=()=>p.cx/TILE,g=(f:number)=>p.onGround&&p.body.vy>=0&&p.bottom===f*TILE;
 const step=(m=0,n=1)=>{for(let i=0;i<n;i++)if(!tick(m))return false;return true;};
 const fine=(target:number,floor:number)=>{for(let i=0;i<450;i++){if(Math.abs(x()-target)<.125&&g(floor)&&Math.abs(p.body.vx)<.3)return step(0,3);if(!step(Math.abs(x()-target)<.125?0:x()<target?BIT.right:BIT.left))return false;}return false;};
 const inspect=(i:0|1)=>fine(L.inspection[i][0]+.5,L.launch[2])&&step(BIT.left)&&step(0,5)&&p.facing===-1&&step(BIT.light,22)&&a.stage===i&&a.heardCounts[i*2]===2&&a.heardCounts[i*2+1]===1;
 const leap=(target:number,floor:number)=>{if(!step(0,2)||!step(BIT.left|BIT.jump,26)||!step(BIT.left)||!step(BIT.left|BIT.jump))return false;
  for(let i=0;i<110;i++){if(g(floor)&&Math.abs(x()-target)<.3)return step(0,4);if(!step((Math.abs(x()-target)<.2?0:x()<target?BIT.right:BIT.left)|(i<24?BIT.jump:0)))return false;}return false;};
 const first=()=>leap(L.good[0][1]-.5,L.good[0][2])&&a.stage===1;
 const second=()=>leap(L.good[1][1]-.5,L.good[1][2])&&a.stage===2;
 const finish=()=>fine(L.good[1][0]+.5,L.good[1][2])&&leap(L.ledge[1]-.5,L.ledge[2])&&a.stage===3;
 const read=()=>fine(L.read[0]+.5,L.ledge[2])&&step(BIT.up)&&a.earned;
 return {fine,inspect,leap,first,second,finish,read,step};
}
