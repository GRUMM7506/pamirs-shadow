import { TILE } from '../config';
import type { RoomDef } from '../world/room';
import type { SceneGlow } from './scenery';

export function shrineArchitecture(room: RoomDef) {
  if (room.id !== 'r_shrine' || room.w !== 2 || room.footprint?.[1] !== '01') return undefined;
  return (ctx:CanvasRenderingContext2D, lights:SceneGlow[]):void => {
    const t=TILE;
    const put=(x:number,y:number,w:number,h:number,c:string):void=>{
      ctx.fillStyle=c; ctx.fillRect(Math.round(x),Math.round(y),w,h);
    };
    const bricks=(x:number,y:number,w:number,f:number,warm:boolean):void=>{
      const side=warm?'#754937':'#484841';
      put(x,y,w,f-y,'#251d1b');
      put(x+2,y,w-5,f-y-3,side);
      for(let j=y+4,n=0;j<f-4;j+=8,n++) {
        put(x+2,j,w-5,1,'#3a2c27');
        put(x+5+n%4*2,j+1,1,5,'#4a342d');
        put(x+w-6,j+2,2,1,warm?'#ad7857':'#6d6c5d');
      }
      put(x-2,f-3,w+4,3,'#554037');
    };
    const arch=(l:number,r:number,y:number,h:number,palette:string):void=>{
      for(let i=0;i<26;i++){
        const x=l+(r-l)*i/26, ww=Math.ceil((r-l)/26)+2;
        const at=y+h*(1-Math.sin(Math.PI*i/26));
        put(x,at,ww,6,'#33231f');
        put(x,at-2,ww-1,5,palette);
        if(i%2===0) put(x,at-2,1,4,'#80513b');
      }
    };
    // A polished vault above the ashes; darker adobe towards the entrance.
    bricks(t*4,6*t,22,11*t,false);
    bricks(t*19,6*t,18,12*t,false);
    arch(t*4+8,t*20,3*t,3*t,'#776752');
    bricks(22*t,8*t,20,12*t,true);
    bricks(29*t,8*t,19,14*t,true);
    arch(22*t+10,29*t+11,6*t,2*t,'#a27250');
    bricks(45*t,7*t,18,14*t,true);
    bricks(57*t,7*t,22,14*t,true);
    arch(45*t+8,58*t,4*t,3*t,'#bc8b5f');
    // A stone backboard over the altar plinth; the real orb and lamp render
    // separately and never light anything in the sealed ash pocket.
    const bowlX=54*t+8, floor=14*t;
    put(bowlX-32,floor-40,64,40,'#412a25');
    put(bowlX-26,floor-39,52,35,'#694136');
    put(bowlX-16,floor-35,32,2,'#976451');
    put(bowlX-21,floor-8,42,7,'#a67459');
    put(bowlX-24,floor-3,48,3,'#5a3931');
    for(let k=0;k<5;k++) {
      const y=floor-29-k*3;
      put(bowlX-4+k,y,8-k*2,2,'#bb7953');
    }
    // Posts seat the split catwalk on both stone shoulders. On the far
    // side an old copper tube rises from the lamp bracket into the frame.
    for(const [x,f] of [[31,20],[38,23],[42,23],[46,20],[52,17]] as const)
      bricks(x*t+3,14*t,9,f*t,true);
    put(40*t-6,10*t-6,28,6,'#a67851');
    put(40*t-6,10*t-5,2,4,'#d49c68');
    put(41*t+2,10*t,2,3*t+8,'#705440');
    put(41*t+2,13*t+7,6*t+7,2,'#8d6048');
    put(47*t+5,14*t-1,11,1,'#c99467');
    // Place cool light on the returns, away from false masonry. Every
    // fixed sconce is pinned to a named buttress.
    for(const [x,y,warm] of [[4,8,0],[19,8,0],[29,11,1],[45,10,1],[57,10,1]] as const) {
      const px=x*t+7, py=y*t;
      put(px-3,py+2,8,6,'#30251f');
      put(px-2,py+2,6,2,'#a4704d');
      put(px,py-1,2,3,warm?'#ffd391':'#b3c5bf');
      lights.push({x:px,y:py,r:warm?47:33,a:warm?.30:.2,color:warm?'#ecaa64':'#a9b2a1',flicker:.016});
    }
    // Ends of the return boards are visually pinned to continuous posts
    // rather than to patches of open background.
    bricks(11*t,1*t,8,11*t,false);
    bricks(17*t+8,1*t,8,11*t,false);
    for(const [start,end,f] of [[11,18,2],[10,18,5],[9,17,8]] as const) {
      put(start*t,f*t+1,(end-start+1)*t,3,'#52372b');
      put(11*t-2,f*t+3,12,4,'#392c25');
      put(17*t+6,f*t+3,11,4,'#392c25');
    }
    // Small painted down chevrons on the entry jamb; unlike a floating
    // prompt, the arrows stay connected to the first boards.
    for(const x of [12*t+10,17*t+10]) {
      const y=2*t+6;
      put(x-3,y,2,2,'#ad8256'); put(x+3,y,2,2,'#ad8256');
      put(x-1,y+2,4,2,'#ad8256');
    }
    // Low ash sump support is quiet on purpose (no arrow and no glow).
    put(38*t+2,23*t+4,7,5*t-4,'#3f302d');
    put(43*t+9,23*t+4,7,3*t-4,'#3f302d');
  };
}
