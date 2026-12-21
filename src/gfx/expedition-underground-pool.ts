import { TILE } from '../config';
import { POOL_LAYOUT } from '../world/expedition-underground-pool';
import { isAuthoredPool } from '../world/pool-heart';
import type { RoomDef } from '../world/room';
import type { SceneGlow } from './scenery';

export function undergroundPoolArchitecture(room:RoomDef) {
  if(!isAuthoredPool(room))return undefined;
  return (ctx:CanvasRenderingContext2D,lights:SceneGlow[]):void=>{
    const t=TILE, shade='#292735', wood='#64505a', edge='#a68975';
    const px=(x:number,y:number,w:number,h:number,c:string):void=>{
      if(w<1||h<1)return;
      ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h);
    };
    // Cool ore bands climb the real rock supports. Liquids, moving drops
    // and refraction remain under the engine's native water renderer.
    for(const [l,r,ceil,floor] of [[3,10,5,11],[28,47,5,11],[53,72,4,14],[78,96,6,11],
      [103,118,5,12],[123,141,5,11],[144,151,4,10],[153,175,5,11],[11,28,15,31],[151,176,14,31]] as const){
      for(let i=0;i<2*(floor-ceil);i++){
        const y=ceil*t+i*7,left=l*t+Math.round(6*Math.cos(i*.36)),right=r*t-4-Math.abs(Math.round(10*Math.sin(i*.38)));
        px(left,y,right-left,5,i%4===0?'#45465c':'#36394e');
        if(i%2===0)for(let x=l+1;x<r-2;x+=4)px(x*t+i%5,y+2,6+(x%7),1,'#55556b');
      }
    }
    function beam(x:number,start:number,end:number):void{
      const bx=x*t,y=start*t,b=end*t;
      px(bx-5,y,10,b-y,shade);px(bx-3,y,7,b-y-3,wood);px(bx-2,y+2,1,b-y-5,edge);
      for(let i=y+6;i<b-4;i+=15){px(bx-5,i,10,3,'#544e5f');px(bx+1,i,2,2,'#979683');}
      px(bx-7,b-4,14,4,'#877065');
    }
    for(const [l,r,f] of POOL_LAYOUT.boardwalk){
      const x=l*t,y=f*t,w=(r-l+1)*t;
      px(x,y+1,w,4,wood);px(x+2,y+1,w-4,1,edge);
      for(let a=l+.45;a<r;a+=r-l>15?6:5){
        const floor=r<=28?16:r<=73?14:17;
        beam(a,Math.min(6,f-1),floor);
        px(a*t-5,y+1,10,5,'#625e72');
      }
    }
    for(const [a,b,top,bottom] of [POOL_LAYOUT.westBell,POOL_LAYOUT.eastBell]){
      px((a-1)*t,top*t-3,(b-a+3)*t,3,'#798689');
      for(const x of [a,b+1]){
        beam(x,top-1,bottom+1);
        px(x*t-4,(bottom+1)*t-4,10,4,'#697667');
      }
    }
    // The literal survey mark is etched into damp stone beside the low
    // western air ledge. No trail leads out of that dead wall.
    const [surveyX,surveyY]=POOL_LAYOUT.survey;
    const y=(surveyY+.35)*t;
    px(surveyX*t-14,y,24,1,'#8f907f');
    px(surveyX*t-8,y-10,1,20,'#686f68');
    for(let j=0;j<3;j++)px(surveyX*t-5,y-6+j*4,9-j,1,'#9a9687');
    for(const [x,y,r] of [[6,8,37],[24,8,36],[54,7,44],[67,7,45],[93,7,38],[110,8,45],
      [132,8,42],[153,7,44],[165,7,36],[22,19,41],[164,22,42]] as const){
      const a=x*t,b=y*t;
      px(a-4,b-7,9,10,shade);px(a-2,b-5,5,3,'#caa677');px(a,b-4,2,2,'#efd1a2');
      lights.push({x:a,y:b-4,r,a:.29,color:y>14?'#d9c599':'#e9bc88',flicker:.017});
    }
  };
}
