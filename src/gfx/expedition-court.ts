import { TILE } from '../config';
import { COURT } from '../world/expedition-court';
import type { RoomDef } from '../world/room';
import type { SceneGlow } from './scenery';

export function courtArchitecture(room:RoomDef) {
  if(room.id!=='r_court'||room.footprint?.[3]!=='011') return undefined;
  return (ctx:CanvasRenderingContext2D,lights:SceneGlow[]):void=>{
    const t=TILE;
    const box=(x:number,y:number,w:number,h:number,c:string):void=>{
      ctx.fillStyle=c; ctx.fillRect(Math.round(x),Math.round(y),w,h);
    };
    function brace(l:number,r:number,y:number,end:number,c:string):void {
      for(let i=0;i<=16;i++){
        const f=i/16;
        box(l+(r-l)*f,y+(end-y)*f,4,3,c);
      }
    }
    // Blue limewash and painted lozenges mark the lived-in floor. The low
    // store uses braced unpainted posts and narrow shelves for folded mail.
    function post(x:number,top:number,floor:number,blue:boolean):void {
      const face=blue?'#506d70':'#6c4834', trim=blue?'#94afaa':'#a0714b';
      box(x-5,top,15,floor-top,'#312720');
      box(x-2,top+4,9,floor-top-7,face);
      box(x-7,top,20,4,trim);
      box(x-7,floor-4,20,4,'#4d3b2c');
      for(let j=top+10;j<floor-5;j+=9) {
        box(x-2,j,9,1,'#433a32');
        if(blue){ box(x+1,j-3,2,2,trim);box(x+3,j-1,2,1,trim); }
      }
    }
    function dwelling(l:number,r:number,f:number,blue:boolean):void {
      const upper=f-74, span=r-l;
      if (blue) {
        // The courtyard arch sits in front of recessed homes. Broken
        // limewash lets the clay show through around the little doorway.
        box(l+8,upper+7,span-13,f-upper-7,'#574641');
        box(l+11,upper+9,span-18,2,'#85685a');
        const n=Math.round(l/t);
        for(let y=upper+14,i=0;y<f-2;y+=11,i++) {
          box(l+9,y,span-15,1,i%2?'#655147':'#4d3b35');
          for(let x=l+14+i%2*7;x<r-11;x+=20) {
            box(x,y+1,1,8,'#69554b');
            box(x+3+(n%3),y+3,3,1,'#947a67');
          }
        }
        for (const x of [l+20,r-26]) {
          if (span<105) break;
          box(x-2,upper+29,12,3,'#957e6b');
          box(x,upper+32,8,16,'#3c4140');
          box(x+4,upper+32,1,15,'#746759');
          box(x-2,upper+47,12,2,'#766055');
        }
      }
      post(l,upper,f,blue); post(r,upper,f,blue);
      for(let i=0;i<=24;i++){
        const at=l+span*i/24;
        const y=upper-32*Math.sin(i*Math.PI/24);
        box(at,y,Math.ceil(span/24)+1,5,'#493527');
        box(at,y-3,Math.ceil(span/24),4,blue?'#759a98':'#925e42');
      }
      if(blue) {
        // Door recess with a shallow pointed arch, not borrowed temple iconography.
        const c=(l+r)/2;
        for(let j=0;j<13;j++) box(c-4-j,upper+11+j*2,8+j*2,3,'#443830');
        box(c-17,upper+37,34,f-upper-37,'#433530');
        box(c-14,upper+41,1,f-upper-46,'#8a6a53');
        box(c+12,upper+41,1,f-upper-46,'#715240');
        box(c-7,f-27,15,2,'#6c5849');
        box(c+6,f-24,2,3,'#a4896f');
        box(c-17,f-6,34,3,'#ac9274');
      }
    }
    // The recessed storeroom picks up no direct sun. Leave the open
    // upper court and upper stair vista untouched.
    ctx.save();
    ctx.globalAlpha=.89;
    const shadow=ctx.createLinearGradient(0,33*t,0,62*t);
    shadow.addColorStop(0,'#423436');
    shadow.addColorStop(.72,'#4c3a30');
    shadow.addColorStop(1,'#433128');
    ctx.fillStyle=shadow;
    ctx.fillRect(30*t,33*t,30*t,26*t);
    ctx.fillRect(60*t,51*t,29*t,12*t);
    for(const [l,r,y,f] of [[31,59,34,58],[60,89,51,62]] as const) {
      for(let j=y*t,i=0;j<f*t;j+=12,i++) {
        box(l*t,j,(r-l)*t,1,'#625045');
        for(let v=l*t+i%2*13+7;v<r*t-4;v+=28) {
          box(v,j+1,1,10,'#392c27');
          box(v+6,j+5,5,1,'#766057');
        }
      }
    }
    ctx.restore();
    for(const [l,r] of [[5,14],[18,27],[31,39],[52,57]] as const)
      dwelling(l*t,r*t,11*t,true);
    // Shared western mouth: the lintel meets the temple's heavier fired
    // tiles without replacing the blue residential rhythm farther east.
    post(2*t,6*t,11*t,true);
    box(0,6*t-7,2*t+12,7,'#986a53');
    box(0,6*t-6,2*t+9,2,'#bb9270');
    box(4,11*t-2,19,2,'#a97a5c');
    dwelling(50*t,57*t,28*t,true);
    dwelling(80*t,87*t,28*t,false);
    dwelling(63*t,72*t,59*t,false);
    dwelling(73*t,77*t,59*t,false);
    const leftRoute=40*t, rightRoute=49*t;
    post(leftRoute,11*t,28*t,true); post(rightRoute,11*t,28*t,true);
    for(const f of [11,13,16,19,22,25,28]){
      box(leftRoute+4,f*t+1,2*t+1,4,'#6d5845');
      box(rightRoute-22,f*t+1,24,4,'#6d5845');
      box(leftRoute+5,f*t+1,3,2,'#b59e78');
    }
    for(const x of [70,79]) post(x*t,18*t,28*t,true);
    for(const y of [20,23,26]) {
      box(69*t+8,y*t+3,13,4,'#493b30');
      if (y===26) box(70*t+3,y*t+2,2*t+5,3,'#574939');
      brace(72*t,y*t+2,70*t,y*t+12,'#6b6853');
      brace(77*t,y*t+2,79*t,y*t+12,'#6b6853');
    }
    // Floor beams below are carried on a continuous pair of old uprights,
    // and the short diagonal stays actually end on them.
    const leftRail=39*t+2,rightRail=52*t+5;
    post(leftRail,28*t,58*t,false); post(rightRail,28*t,58*t,false);
    for(const [l,r,y] of COURT.lowerTreads) {
      const a=l*t+11,b=r*t+5,v=y*t;
      const left=Math.min(a+12,leftRail+25), right=Math.max(b-14,rightRail-24);
      brace(left,v+3,leftRail+10,v+19,'#725941');
      brace(right,v+3,rightRail+6,v+19,'#725941');
      box(leftRail+2,v+17,14,3,'#634633');
      box(rightRail-4,v+16,15,3,'#634633');
    }
    const marketHatch=COURT.marketMouth*t;
    for(const [x,edge] of [[marketHatch+1,-1],[marketHatch+4*t-4,1]] as const){
      for(const y of [58,61,64]){
        box(x+edge*3,y*t+1,7,5,'#6d5240');
        box(x,y*t+2,3,4,'#ba8a61');
      }
    }
    const mail=COURT.letter[0]*t+7,f=59*t;
    box(mail-25,f-47,52,45,'#4c3427');
    box(mail-20,f-47,42,39,'#745138');
    box(mail-17,f-43,36,29,'#3d2e26');
    box(mail-23,f-14,47,4,'#ab7953');
    box(mail-4,f-36,4,3,'#ae8054');
    box(mail-23,f-4,47,4,'#64442f');
    for(const [x,y,blue] of [[14,7,1],[27,7,1],[57,24,1],[87,25,0],[52,35,0],[52,47,0],[72,56,0]] as const) {
      const a=x*t+3,b=y*t;
      box(a-4,b-3,11,8,'#483228');
      box(a-2,b-2,6,4,blue?'#d4c5a3':'#e9b579');
      lights.push({x:a,y:b,r:blue?42:36,a:.25,color:blue?'#bad2ca':'#c8945f',flicker:.014});
    }
  };
}
