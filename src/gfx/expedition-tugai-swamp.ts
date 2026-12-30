import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {isAuthoredTugaiSwamp,TUGAI_SWAMP_LAYOUT as L} from '../world/tugai-swamp-route';
import {isAuthoredTugaiCamp} from '../world/expedition-tugai-camp';
import {previewPassages} from '../world/preview-passages';
import type {RoomDef} from '../world/room';
import {line} from './bossfx';
import {drawBankReeds} from './expedition-turanga-shapes';
import type {SceneGlow} from './scenery';

const px=(n:number)=>Math.round(n*TILE);
export const SWAMP_WATER='#567772';
export const SWAMP_BACK='#242820';
export const SWAMP_KNEES=[
  [43,2,39,3],[47,5,50,5],[41,8,39,5],[30,11,29,12],[37,11,38,12],
  [110,11,115,12],[111,14,115,15],[104,17,102,18],[111,20,115,21],
  [104,23,102,24],[111,26,115,27],[111,29,115,30],[92,28,90,29],
  [116,34,118,35],[117,37,118,38],[114,40,118,41],[109,43,109,47],[103,46,103,47],
] as const;
export const SWAMP_DRY_REEDS=[
  [9,11,44],[23,11,8],[27,11,19],[40,11,62],[88,11,30],[91,31,56],[108,31,61],
] as const;

export function expeditionTugaiSwampArchitecture(room:RoomDef){
  if(!isAuthoredTugaiSwamp(room))return undefined;
  const tile=(x:number,y:number)=>room.rows[y]?.[x];
  const grounded=([x,y]:readonly number[])=>tile(x!,y!)==='#'&&tile(x!,y!-1)==='.';
  const banks=SWAMP_DRY_REEDS.filter(grounded);
  const knees=SWAMP_KNEES.filter(([x,top,rock,end])=>tile(x,top)==='='&&tile(rock,end)==='#');
  const [l,t,r,b]=L.blind;
  const blind=Array.from({length:b-t+1},(_,i)=>t+i).every(y=>
    Array.from({length:r-l+1},(_,i)=>l+i).every(x=>tile(x,y)==='?'));
  return(c:CanvasRenderingContext2D,_glows:SceneGlow[]):void=>{
    const ink=(color:string,x:number,y:number,w:number,h:number)=>{
      c.fillStyle=color;c.fillRect(x,y,w,h);
    };
    c.save();
    if(blind){
      // Carry the earth behind the old fake skin; the player and heart remain in the foreground.
      const x=px(l),y=px(t),w=px(r-l+1),h=px(b-t+1);
      ink(SWAMP_BACK,x,y,w,h);
      for(let dx=2;dx<w-4;dx++){
        const top=5+Math.round(Math.sin(dx*.11)*3+Math.sin(dx*.19)*2);
        const foot=7+Math.round(Math.cos(dx*.09)*4);
        ink('#293027',x+dx,y,1,Math.max(1,top));
        ink('#303328',x+dx,y+h-foot,1,foot);
      }
      for(let i=0;i<38;i++){
        const dx=3+Math.floor(hash2(i,64,93)*(w-9)),dy=3+Math.floor(hash2(i,36,71)*(h-7));
        ink(i%4===0?'#35372b':'#2b3025',x+dx,y+dy,2+i%3,1);
      }
    }
    for(const [x,f,sock,rock] of knees){
      const ax=px(x+.5),ay=px(f)+4;
      const bx=px(sock+(sock<x?.98:sock>x?.12:.50)),by=px(rock+.35);
      c.fillStyle='#3f4138';line(c,ax,ay,bx,by,6);
      c.fillStyle='#6d6651';line(c,ax,ay-1,bx,by-1,1);
      ink('#797258',ax-6,ay-2,12,4);
      ink('#968469',ax-2,ay-1,2,2);
      ink('#5e5e49',bx-2,by-3,5,5);
    }
    for(const [tileX,f,seed] of banks){
      const x=px(tileX+.5),y=px(f);
      // Patchy dry bank roots: low enough to leave the actual footing visible, never foam on land.
      drawBankReeds(c,ink,x,y,seed);
      for(const [i,dx] of [-14,-9,-4,4,11].entries()){
        ink(i%2?'#756c49':'#564d3a',x+dx,y-2-i%2,2+i%3,1);
      }
    }
    c.restore();
  };
}


/** Only the isolated bands of the newer Camp descent. The old main Camp keeps its scenery. */
export const CAMP_MIRE_KNEES=[
  [66,43,71,44],[56,45,56,47],[43,47,41,48],[43,49,41,49],
] as const;

export function expeditionCampMireBraces(camp:RoomDef,mire:RoomDef|undefined){
  if(!isAuthoredTugaiCamp(camp)||!mire||!isAuthoredTugaiSwamp(mire))return undefined;
  const joined=(a:RoomDef,b:RoomDef,i:number,j:number)=>previewPassages(a,b,i,j).some(gates=>gates.length===0);
  if(!joined(camp,mire,1,3)||!joined(mire,camp,1,-1))return undefined;
  const knees=CAMP_MIRE_KNEES.filter(([x,f,rock,y])=>camp.rows[f]?.[x]==='='&&camp.rows[y]?.[rock]==='#');
  if(!knees.length)return undefined;
  return(c:CanvasRenderingContext2D,_glows:SceneGlow[]):void=>{
    c.save();
    for(const [x,f,rock,y] of knees){
      const ax=px(x+.5),ay=px(f)+4;
      const sx=px(rock+(rock<x?.98:rock>x?.10:.50)),sy=px(y+.28);
      // Yokes are behind the hero; the lowest one stays above the actual seam.
      c.fillStyle='#413b33';line(c,ax,ay,sx,sy,6);
      c.fillStyle='#6e5f4c';line(c,ax,ay-1,sx,sy-1,1);
      c.fillStyle='#756349';c.fillRect(ax-6,ay-2,12,4);
      c.fillStyle='#a4916f';c.fillRect(ax-2,ay-1,3,2);
      c.fillStyle='#5b5342';c.fillRect(sx-2,sy-2,5,5);
    }
    c.restore();
  };
}
