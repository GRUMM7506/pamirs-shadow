import { TILE } from '../config';
import { isAuthoredMeasureRoom,MEASURE_WORKSHOP_SIDESTEPS,MEASURE_WORKSHOP_STAIRS,MEASURE_WORKSHOP_STANDS } from '../world/expedition-measure-workshop';
import type { RoomDef } from '../world/room';
import type { SceneGlow } from './scenery';

export function measureWorkshopArchitecture(room:RoomDef) {
  if(!isAuthoredMeasureRoom(room))return undefined;
  return (ctx:CanvasRenderingContext2D,lights:SceneGlow[]):void=>{
    const t=TILE;
    const px=(x:number,y:number,w:number,h:number,c:string):void=>{
      ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h);
    };
    // A deliberately closed alcove, not a second opening. The mottled
    // pressed-clay backing and engraved arch end at the real work floor.
    const floor=(MEASURE_WORKSHOP_STANDS.y+1)*t, middle=(MEASURE_WORKSHOP_STANDS.beam+.5)*t;
    for(let row=0;row<14;row++){
      const y=13*t+row*14, spread=85+Math.min(row,4)*11;
      px(middle-spread,y,spread*2,13,row%2?'#554142':'#574345');
      for(let x=middle-spread+((row%2)*13);x<middle+spread-13;x+=27)
        px(x,y+1,1,11,'#48373b');
    }
    for(let i=0;i<27;i++){
      const x=middle-146+i*11,y=19*t-75*Math.sin(Math.PI*i/26);
      px(x,y,11,12,i%3?'#765748':'#856352');
      px(x+1,y+1,9,1,'#99806a');
    }
    for(const x of [middle-144,middle+140]){
      px(x,19*t,7,floor-19*t,'#674e46');
      px(x+1,19*t,1,floor-19*t,'#92735d');
    }
    // No collision is implied by the colored tesserae. The old repair
    // tools, stopper cupboard and clay tubs all end at the plaster.
    for(const x of [middle-91,middle+67]){
      const y=16*t;
      for(let i=-2;i<=2;i++){
        px(x-2+i*5,y+Math.abs(i)*4,4,4,'#668080');
        px(x-2+i*5,y+16-Math.abs(i)*4,4,4,'#668080');
      }
      px(x-2,y+8,5,5,'#ab8054');
    }
    for(const [x,w,h,c] of [[3.6*t,13,24,'#8a604e'],[4.7*t,17,29,'#977361'],[10.4*t,19,19,'#6a7a76'],[17.4*t,14,30,'#735648']] as const){
      px(x-w/2+2,floor-h-2,w-4,3,'#b18865');
      px(x-w/2+4,floor-h+1,w-8,7,c);
      const clay=c;
      for(let j=6;j<h;j++){
        const border=1+Math.floor(Math.abs(j-h*.57)/6);
        px(x-w/2+border,floor-h+j,w-border*2,1,clay);
        if(j%5===0)px(x-w/2+border+2,floor-h+j,w-border*2-4,1,'#614d4b');
      }
      px(x-w/2+4,floor-2,w-8,2,'#493a3b');
    }
    px(middle-10,floor-9,21,9,'#63463f');
    px(middle-8,floor-9,17,2,'#a57c5c');
    // Seats around the existing bronze equipment and the upper threshold.
    for(const [l,r,y] of MEASURE_WORKSHOP_STAIRS){
      const w=(r-l+1)*t;
      px(l*t,y*t-1,w,2,'#8a6b58');
      px(l*t+3,y*t+1,w-4,3,'#654a40');
    }
    // Two wooden ladders are socketed into the actual retaining wall, with
    // a metal saddle beside each one-way resting plank. Nothing floats.
    for(const x of [1.15,4.35]){
      px(x*t,6*t,5,floor-6*t,'#533d3b');
      px(x*t+1,6*t,1,floor-6*t,'#9a7259');
    }
    for(const [l,r,y] of MEASURE_WORKSHOP_SIDESTEPS){
      const a=l*t,b=y*t;
      px(a,b+1,(r-l+1)*t,3,'#865d48');
      px(a+3,b+1,(r-l+1)*t-6,1,'#b28a64');
      for(const x of [1.15,4.35])px(x*t-2,b+2,8,4,'#746f62');
    }
    px(0,6*t-2,22,6,'#896451');
    px(16,6*t+4,4,5*t-5,'#aa8261');
    const threshold=59*t;
    px(threshold-6,6*t-2,22,6,'#896451');
    px(threshold-6,6*t+4,4,5*t-5,'#aa8261');
    px(threshold-7,11*t-3,23,3,'#917056');
    // Bolted lamps illuminate the first change of level, not the unseen west.
    for(const [x,y] of [[51,8],[34,11],[27,16],[14,16]] as const){
      const a=x*t,b=y*t;
      px(a-4,b-8,9,10,'#47363a');
      px(a-3,b-7,7,4,'#d4ae76');
      px(a-1,b-5,3,2,'#e7c990');
      px(a-3,b-1,7,2,'#805e4b');
      lights.push({x:a,y:b-5,r:x===14?82:47,a:x===14?.44:.31,color:'#f4bd7c',flicker:.017});
    }
  };
}
