import { TILE } from '../config';
import { FRESCO_HALL_ACCESS,FRESCO_HALL_PANELS,FRESCO_HALL_RESTORATION,FRESCO_HALL_ROOM,FRESCO_HALL_WALKWAYS } from '../world/expedition-frescoes';
import type { RoomDef } from '../world/room';
import type { SceneGlow } from './scenery';

export function frescoHallArchitecture(room:RoomDef) {
  if(room.id!==FRESCO_HALL_ROOM||room.x!==-21||room.y!==3||room.footprint?.join('/')!=='111/100')return undefined;
  return (ctx:CanvasRenderingContext2D,lights:SceneGlow[]):void=>{
    const t=TILE, soot='#433036', brick='#775444', edge='#ab8162', timber='#66483b';
    const px=(x:number,y:number,w:number,h:number,c:string):void=>{
      if(w<1||h<1)return;
      ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h);
    };
    for(const [l,r,f,cy] of [[2,16,11,5],[29,60,16,3],[62,84,11,4],[4,25,23,17]] as const){
      for(let y=cy*t,i=0;y<f*t;y+=14,i++){
        px(l*t,y,(r-l)*t,13,i%2?'#604743':'#624b46');
        for(let x=l*t+5+(i%2)*14;x<r*t-6;x+=27)px(x,y+2,1,10,'#533c40');
      }
    }
    function post(tx:number,y:number,f:number):void{
      const x=tx*t;
      px(x-5,y,10,f-y,soot);px(x-3,y,6,f-y-2,brick);
      px(x-2,y+2,1,f-y-7,edge);
      for(let j=y+5;j<f;j+=11)px(x-4,j,8,1,timber);
      px(x-7,f-5,14,5,'#695146');px(x-6,y,12,3,'#947157');
    }
    for(const [l,r,y] of [...FRESCO_HALL_ACCESS,...FRESCO_HALL_RESTORATION]){
      px(l*t,y*t+1,(r-l+1)*t,3,timber);
      px(l*t+3,y*t+1,(r-l+1)*t-6,1,edge);
      for(const x of [l+.35,r+.65])px(x*t-3,y*t+1,7,6,brick);
    }
    for(const x of [10,18.5])post(x,t,11*t);
    for(const x of [18.3,24.5])post(x,12*t,23*t);
    for(const [l,r,f] of FRESCO_HALL_WALKWAYS){
      const y=f*t,w=(r-l+1)*t;
      for(const x of [l+.4,r+.6]){
        const x0=x*t;
        post(x,4*t,15*t);
        px(x0-6,y+1,12,7,brick);px(x0-5,y+2,5,2,'#a98360');
        for(let h=0;h<17;h++)px(x0+(x<l+2?h:-h),y+20-h,3,2,timber);
      }
      px(l*t,y*t+1,w,4,timber);px(l*t+2,y*t+1,w-4,1,'#b58e68');
      for(let n=l+2;n<r;n+=2)px(n*t,y+2,2,3,brick);
    }
    // Only the plaster surround; the authentic mural remains an interactive
    // native entity and is the warmest color in either room.
    for(const [a,d] of [[FRESCO_HALL_PANELS.a,1],[FRESCO_HALL_PANELS.b,-1]] as const){
      const x=(a.x+.5)*t,y=(a.y+1)*t;
      for(let j=0;j<=24;j++){
        const u=x-44+j*3.65,v=y-54-Math.sin(j*Math.PI/24)*13;
        px(u,v,4,6,j%4===0?'#987359':'#84624e');
      }
      for(const v of [-44,43]){
        px(x+v,y-55,5,55,brick);px(x+v+1,y-53,1,47,'#9d785c');
      }
      // Folded tracing linen and a drying jar sit on the actual floor.
      const b=x+d*59;
      px(b-12,y-12,25,12,'#58403a');px(b-13,y-13,28,3,'#8a674f');
      px(b-5,y-17,11,5,'#98917f');px(b-3,y-19,7,3,'#c0a78d');
      const c=x-d*68;
      px(c-5,y-20,9,17,'#995c46');px(c-6,y-22,11,3,'#a67b5b');
      px(c-7,y-14,13,13,'#865a4b');px(c-5,y-9,10,2,'#b08869');
    }
    for(const [x,y,r] of [[3,8,36],[19,15,44],[38,6,48],[50,6,48],[61,8,43]] as const){
      const a=x*t,b=y*t;
      px(a-4,b-6,9,10,soot);px(a-3,b-6,7,3,'#cfa56f');px(a-1,b-4,3,2,'#ebca8e');
      lights.push({x:a,y:b-4,r,a:.30,color:'#edb681',flicker:.018});
    }
  };
}
