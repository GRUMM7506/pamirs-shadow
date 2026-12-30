import { TILE as t } from '../config';
import type { RoomDef } from '../world/room';
import { isAuthoredSharifArch, SHARIF_ARCH_LAYOUT } from '../world/sharif-arch-route';
import { line } from './bossfx';
import type { SceneGlow } from './scenery';

type Paint=(c:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
const dusk='#292831', iron='#42414c', wood='#615052', sand='#8f7064', felt='#6d4c61';
const is=(r:RoomDef,x:number,y:number,cell:string)=>r.rows[y]?.[x]===cell;

function boardEnds(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [l,rgt,f]=SHARIF_ARCH_LAYOUT.board;
  for(const [stone,dir] of [[l-1,1],[rgt,-1]] as const){
    if(!is(r,stone,f,'#')||!is(r,stone,f+1,'#')||!is(r,stone+dir,f,'='))continue;
    const x=(stone+(dir===1?1:0))*t,y=f*t+5,to=x+dir*20;
    // Recessed iron bearings lie under the first/last actual plank,
    // with the heavy end embedded in its stone socket rather than air.
    c.fillStyle=dusk;line(c,x,y+16,to,y,5);
    c.fillStyle=iron;line(c,x,y+16,to,y,2);
    c.fillRect(x-3,y+11,7,9);
    c.fillStyle=sand;c.fillRect(x-1,y+13,2,2);
    c.fillRect(to-3,y-2,5,4);
  }
}

function shelter(c:CanvasRenderingContext2D,r:RoomDef,lights:SceneGlow[]):void{
  const tea=r.ents?.find(e=>e.type==='save');
  if(!tea)return;
  const f=tea.y+1,base=f*t;
  const hasBay=(x:number)=>is(r,x,f,'#')&&is(r,x,f-1,'.')&&is(r,x,f-2,'.');
  if(![tea.x-2,tea.x,tea.x+2].every(hasBay))return;
  const center=(tea.x+.5)*t;
  // The shallow woven recess sits behind the actual samovar entity.
  // Its feet and two boot lasts are on the real floor and not pickups.
  for(let v=0;v<35;v++){
    const cap=v<23?37:36-Math.floor((v-23)*1.1);
    const y=base-1-v;
    c.fillStyle=dusk;c.fillRect(center-cap,y,cap*2,1);
    c.fillStyle=wood;c.fillRect(center-cap,y,2,1);c.fillRect(center+cap-2,y,2,1);
    if(v>=7&&v<=26&&v%4===0){
      c.fillStyle=felt;c.fillRect(center-cap+5,y,cap*2-10,1);
    }
  }
  for(const sign of [-1,1]){
    const x=center+sign*34;
    c.fillStyle=iron;c.fillRect(x-3,base-6,7,6);
    c.fillStyle=wood;c.fillRect(x-2,base-10,5,7);
  }
  if(hasBay(tea.x-4)&&hasBay(tea.x-5)){
    const x=(tea.x-5)*t+6;
    c.fillStyle=dusk;c.fillRect(x,base-5,31,5);
    c.fillStyle=wood;c.fillRect(x+2,base-7,27,3);
    for(const p of [x+6,x+18]){
      c.fillStyle=iron;c.fillRect(p,base-10,8,3);c.fillRect(p,base-16,4,6);
      c.fillStyle=sand;c.fillRect(p,base-14,1,6);
    }
  }
  const lx=center+23,ly=base-27;
  c.fillStyle=iron;c.fillRect(lx-4,ly-4,8,8);
  c.fillStyle=sand;c.fillRect(lx-1,ly-2,2,4);
  lights.push({x:lx,y:ly,r:29,a:.23,color:'#cf9a77',flicker:.009});
}

/** The waiting nook is marked by joinery and bedding, not an invented NPC.
 * No props mark the three connections that are still solid stone. */
export function expeditionSharifArchArchitecture(r:RoomDef):Paint|undefined{
  if(!isAuthoredSharifArch(r)||r.zone!=='caves')return undefined;
  return(c,lights)=>{
    c.save();
    boardEnds(c,r);
    shelter(c,r,lights);
    c.restore();
  };
}
