import {MOVE,TILE} from '../config';
import {BIT} from '../engine/input';
import type {Player} from '../game/player';
import {PAMIR_TRACK10_LAYOUT as L} from './pamir-track10-route';

/** A bounded input recording for the real native snow trial. The driver
 * runs a genuine Player/Input tick (and, for validation, the real actor,
 * real attack collision and event callbacks). This controller never
 * writes a Player coordinate, velocity, ability, contact or proof flag. */
export type SnowTrackInputDriver={
  readonly player:Player;
  step(mask:number):boolean;
  aimAnchor():{x:number;y:number}|null;
};
export function runSnowTrackInput(driver:SnowTrackInputDriver):boolean{
  const p=driver.player;
  const cx=()=>p.cx/TILE,feet=()=>p.bottom/TILE;
  const grounded=(f:number)=>p.onGround&&p.body.vy>=0&&feet()===f&&p.state==='normal'&&!p.inWater;
  const step=(mask=0,n=1)=>{for(let i=0;i<n;i++)if(!driver.step(mask))return false;return true;};
  const until=(ok:()=>boolean,n:number,mask=0)=>{for(let i=0;i<n&&!ok();i++)if(!step(mask))return false;return ok();};
  const fine=(target:number,f:number)=>{
    for(let i=0;i<300;i++){
      if(Math.abs(cx()-target)<.125&&grounded(f))return step(0,4)&&grounded(f)&&Math.abs(cx()-target)<.5;
      if(!step(Math.abs(cx()-target)<.125?0:cx()<target?BIT.right:BIT.left))return false;
    }
    return false;
  };
  const target=(a:readonly[number,number])=>p.hookTarget?.x===(a[0]+.5)*TILE&&p.hookTarget?.y===(a[1]+.5)*TILE;
  const pop=(a:readonly[number,number])=>p.state==='normal'&&target(a)&&p.cx===(a[0]+.5)*TILE&&p.cy===(a[1]+.5)*TILE&&p.body.vy===-MOVE.hookPop;

  if(!step(0,4)||!grounded(L.launch[2])||Math.abs(cx()-(L.control[0]+.5))>.2||!step(BIT.up)||!step())return false;
  if(!until(()=>cx()>=38.5,100,BIT.right)||!grounded(L.launch[2])||!step(BIT.right|BIT.jump)||!step(BIT.right|BIT.jump,11))return false;
  const [fl,fr,ff]=L.facet;
  if(!until(()=>!p.onGround&&p.body.vy>0&&p.cx+12>fl*TILE&&p.cx-12<(fr+1)*TILE&&p.bottom>=ff*TILE-20&&p.bottom<=ff*TILE-6,80,BIT.right))return false;
  if(!step(BIT.right|BIT.down|BIT.attack)||p.body.vy!==-MOVE.pogoVel)return false;
  if(!until(()=>grounded(L.band1[2]),100,BIT.right)||cx()<L.band1[0]-.3125||cx()>=L.band1[1]+1||!fine(L.retry1[0]+.5,L.band1[2]))return false;

  if(!step(BIT.right|BIT.dash)||p.state!=='hook'||!target(L.first))return false;
  if(!until(()=>p.state==='normal',55,BIT.right)||!pop(L.first))return false;
  if(!until(()=>{const a=driver.aimAnchor();return !p.onGround&&p.body.vy>0&&a?.x===(L.second[0]+.5)*TILE&&a.y===(L.second[1]+.5)*TILE;},80,BIT.right))return false;
  if(!step(BIT.right|BIT.dash)||p.state!=='hook'||!target(L.second))return false;
  if(!until(()=>p.state==='normal',55,BIT.right)||!pop(L.second))return false;
  if(!until(()=>grounded(L.band2[2]),100,BIT.right)||cx()<L.band2[0]||cx()>=L.band2[1]+1||!fine(67.5,L.band2[2]))return false;

  if(!until(()=>cx()>=70.5,100,BIT.right)||!grounded(L.doubleLaunch[2])||!step(BIT.right|BIT.jump)||!step(BIT.right|BIT.jump,20)||!step(BIT.right))return false;
  if(p.onGround||!p.doubleAvail||p.x<(L.ceiling[1]+1)*TILE||!step(BIT.right|BIT.jump)||p.doubleAvail)return false;
  if(!until(()=>grounded(L.band3[2]),120,BIT.right|BIT.jump)||p.x+p.body.w<=L.band3[0]*TILE||p.x>=(L.band3[1]+1)*TILE||!fine(L.rope[0]+.5,L.band3[2]))return false;
  // The gameplay actor, not this recording, authorizes the durable result
  // only after this real fresh Up on the final grounded rope mount.
  return step(BIT.up)&&grounded(L.band3[2])&&Math.abs(cx()-(L.rope[0]+.5))<.5;
}
