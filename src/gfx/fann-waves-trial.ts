import {line} from './bossfx';

const DARK='#2a2535', IRON='#51495d', EDGE='#95869a', BRASS='#ad8d70',
  PALE='#ead3a8', AMBER='#d4a16f', RUST='#af7a74', STONE='#554858';
function ink(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h=1):void{
  if(w<=0||h<=0)return;
  c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
}
function stroke(c:CanvasRenderingContext2D,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}

export type FannWavesLampPhase='idle'|'warning'|'live'|'won';
/** Real moving fixture: guide roller, suspension chain, old miner's
 * lantern with bevelled sides and caged glass. No painted light field
 * unless the caller provides an actual gameplay interval elsewhere.
 * A genuine previously earned plate also appears on the returned
 * idle dock; it never appears during a replay. */
export function fannWavesLamp(c:CanvasRenderingContext2D,cx:number,railY:number,phase:FannWavesLampPhase,engraved=false):void{
  if(![cx,railY].every(Number.isFinite))return;
  const u=Math.round(cx),a=Math.round(railY),v=a+24,lit=phase==='live'||phase==='warning'||phase==='won';
  ink(c,DARK,u-7,a-2,15,7);ink(c,IRON,u-6,a-1,13,5);ink(c,EDGE,u-5,a-1,3,2);ink(c,EDGE,u+3,a-1,3,2);
  ink(c,DARK,u-2,a+5,5,v-a-14);ink(c,IRON,u-1,a+5,3,v-a-13);
  for(let y=a+7;y<v-10;y+=6){ink(c,EDGE,u-1,y,3,1);ink(c,DARK,u,y+2,2,1);}
  // The lamp shape is smaller than a character and its solid case
  // remains visible at minimum light even with effects disabled.
  ink(c,DARK,u-4,v-12,9,4);ink(c,BRASS,u-3,v-12,7,2);
  ink(c,DARK,u-10,v-8,21,15);ink(c,DARK,u-8,v-10,17,19);
  ink(c,IRON,u-8,v-8,17,15);ink(c,BRASS,u-7,v-7,15,3);
  ink(c,lit?AMBER:STONE,u-6,v-4,13,9);ink(c,lit?PALE:EDGE,u-3,v-3,7,7);
  ink(c,DARK,u-5,v-4,1,9);ink(c,DARK,u+4,v-4,1,9);ink(c,BRASS,u-7,v+5,15,2);
  ink(c,EDGE,u-7,v+7,15,1);
  if(phase==='warning'){
    // Raised mechanical cap tells impending combat, independent of
    // color and without rapid flashes or an audible announcement.
    ink(c,DARK,u-8,v-15,17,4);ink(c,AMBER,u-7,v-14,15,2);
    ink(c,AMBER,u,v-19,1,3);
  }
  if((phase==='idle'||phase==='won')&&engraved){
    ink(c,DARK,u-5,v+9,11,9);ink(c,BRASS,u-4,v+10,9,7);
    ink(c,PALE,u-3,v+11,7,1);ink(c,DARK,u-3,v+13,7,1);ink(c,DARK,u-2,v+15,5,1);
  }
}

export type FannFloorPhase='solid'|'warning'|'open';
/** Only the exact authored fading section receives these narrow cues.
 * Holes have no board/surface painted across them. Warning is a row of
 * steadily shrinking pins below the actual top and short downward
 * chevrons above, not a global flash or false damage field. */
export function fannWavesFloor(c:CanvasRenderingContext2D,left:number,right:number,floorY:number,phase:FannFloorPhase,progress:number):void{
  if(![left,right,floorY,progress].every(Number.isFinite)||right<=left||right-left>256)return;
  const a=Math.round(left),b=Math.round(right),v=Math.round(floorY),p=Math.max(0,Math.min(1,progress));
  if(phase==='open')return;
  for(let x=a+4;x<b-4;x+=16){
    const width=Math.min(8,b-x-1);
    ink(c,DARK,x,v-2,width,4);ink(c,phase==='warning'?RUST:BRASS,x+1,v-2,width-2,1);
    if(phase==='warning'){
      const h=Math.round(7*(1-p));
      if(h)ink(c,AMBER,x+3,v-4-h,2,h);
      stroke(c,DARK,x+1,v-8,x+4,v-5,2);stroke(c,DARK,x+7,v-8,x+4,v-5,2);
      stroke(c,AMBER,x+1,v-8,x+4,v-5);stroke(c,AMBER,x+7,v-8,x+4,v-5);
    }
  }
}

export type FannWavesEnemyPhase='approach'|'tell'|'lunge'|'recover';
/** Native-body cave crawler: angular rock plates, low helmet ridge
 * and crooked forelimbs. Attack tell crouches toward its genuine
 * facing, with a separate short amber fang/ground mark. No enlarged
 * false hitbox, sound-dependent state or full-body white flash. */
export function fannWavesEnemy(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,
  phase:FannWavesEnemyPhase,facing:1|-1,tick:number,hurt:boolean):void{
  if(![x,y,w,h,tick].every(Number.isFinite)||w<10||h<10||w>40||h>48)return;
  const u=Math.round(x+w/2),b=Math.round(y+h),d=facing,step=phase==='lunge'?Math.floor(tick/2)%2:Math.floor(tick/6)%2;
  const half=Math.max(5,Math.min(9,Math.floor(w/2))),tall=Math.min(h,23);
  const t=b-tall+(phase==='tell'?3:phase==='recover'?2:0);
  const rim=hurt?'#b19a9f':EDGE,face=phase==='tell'?AMBER:'#bba5a0';
  const box=(col:string,l:number,z:number,a:number,k:number=1)=>ink(c,col,u+(d===1?l:-l-a),t+z,a,k);
  // Irregular faceted chamber-dweller, rather than a rectangular
  // person: each scanline fills an actual polygon in native pixels.
  const poly=(col:string,points:readonly (readonly[number,number])[])=>{
    const lo=Math.min(...points.map(q=>q[1])),hi=Math.max(...points.map(q=>q[1]));
    for(let row=lo;row<hi;row++){
      const cross:number[]=[];
      for(let i=0;i<points.length;i++){
        const [a,z]=points[i]!,[e,k]=points[(i+1)%points.length]!;
        if((z<=row+.5&&k>row+.5)||(k<=row+.5&&z>row+.5))cross.push(a+(e-a)*(row+.5-z)/(k-z));
      }
      cross.sort((a,b)=>a-b);
      for(let i=0;i+1<cross.length;i+=2){
        const a=Math.ceil(cross[i]!),e=Math.floor(cross[i+1]!);if(e>=a)box(col,a,row,e-a+1);
      }
    }
  };
  const torso=Math.max(10,tall-6);
  poly(DARK,[[-half+2,3],[-1,0],[3,2],[half,7],[half-1,11],[half-2,torso-2],[2,torso],[-2,torso-1],[-half,torso-3],[-half,8]]);
  poly(IRON,[[-half+2,4],[-2,2],[2,4],[half-2,9],[half-3,torso-2],[-3,torso-1],[-half+1,torso-4],[-half+1,7]]);
  poly(STONE,[[-half+2,6],[-2,4],[0,9],[-2,torso-2],[-half+2,torso-4],[-half+1,9]]);
  poly(rim,[[-half+2,4],[-2,2],[0,3],[-half+3,5],[-half+2,9],[-half+3,10],[-half+1,8]]);
  // Chipped helmet ridge and a small warm seam through the stone.
  poly(DARK,[[-2,1],[1,0],[half-2,1],[half,4],[half-1,8],[2,10],[-1,7],[-3,4]]);
  poly(IRON,[[-1,2],[1,1],[half-2,2],[half-1,4],[half-2,7],[2,8],[0,6]]);
  box(rim,0,2,half-3,1);box(STONE,1,3,half-2,2);
  box(face,half-4,4,2,2);box(DARK,half-3,6,2,2);box(rim,half-3,7,2);
  // Leg and short digging claw positions follow actual native body.
  const legs=tall-5-(phase==='tell'?3:phase==='recover'?2:0),lean=phase==='lunge'?2:0;
  box(DARK,-half+2,legs-3,4,5);box(rim,-half+1+step,legs+1,5,2);
  box(DARK,half-5,legs-3,4,5);box(rim,half-5-step+lean,legs+1,5,2);
  box(IRON,half-4,10,3,Math.max(3,legs-8));box(EDGE,half-5+lean,legs-1,4,2);
  ink(c,DARK,u-half+1,b-2,2*half-2,2);
  if(phase==='tell'){
    // Two steady pixels on the actual attacking side, plus a grounded
    // warning stripe. Reduced flashes leaves both intact.
    box(AMBER,half-3,9,3,2);box(PALE,half-2,11,2,2);
    const a=d===1?u+half-1:u-half+1,v=b-4;
    stroke(c,DARK,a-d*5,v-3,a,v,3);stroke(c,AMBER,a-d*5,v-3,a,v,1);
    ink(c,AMBER,u-half,b-1,2*half,1);
  }
}
