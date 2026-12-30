import { TILE } from '../config';
import { TEMPLE } from '../world/expedition-temple';
import type { RoomDef } from '../world/room';
import type { SceneGlow } from './scenery';

export function templeArchitecture(room:RoomDef) {
  if(room.id!=='r_temple'||room.w!==2||room.h!==2||!room.footprint) return undefined;
  return (ctx:CanvasRenderingContext2D,lights:SceneGlow[]):void=>{
    const t=TILE;
    const box=(x:number,y:number,w:number,h:number,col:string):void=>{
      ctx.fillStyle=col;
      ctx.fillRect(Math.round(x),Math.round(y),w,h);
    };
    function pier(x:number, top:number, floor:number, w:number, glazed=false):void {
      const face=glazed?'#845542':'#654336';
      box(x-w/2,top,w,floor-top,'#40302a');
      box(x-w/2+3,top+4,w-6,floor-top-8,face);
      for(let y=top+8,n=0;y<floor-5;y+=7,n++) {
        box(x-w/2+3,y,w-6,1,'#4f362b');
        box(x-5+n%4*2,y+1,2,4,glazed?'#b07656':'#865840');
      }
      box(x-w/2-2,top,w+4,4,'#9f7755');
      box(x-w/2-2,floor-4,w+4,4,'#644736');
      box(x-3,top+2,5,1,'#e1b47a');
    }
    function vault(l:number,r:number,f:number, drop:number, glazed=false):void {
      for(let i=0;i<=28;i++){
        const x=l+(r-l)*i/28, y=f-drop*Math.sin(Math.PI*i/28), w=Math.ceil((r-l)/28)+1;
        box(x,y,w,8,'#51352b');
        box(x,y-2,w-1,5,glazed?'#ab784e':'#765346');
        if(i%2===0)box(x,y-1,1,5,'#734833');
      }
    }
    for(const [l,r,f] of [[3,12,9],[19,26,9],[31,37,11],[47,57,11]] as const) {
      const left=l*t,right=r*t,crown=(f-4)*t;
      pier(left,crown,f*t,17,true);
      pier(right,crown,f*t,17,true);
      vault(left,right,crown,29,true);
      for(const x of [left,right]) {
        box(x-4,crown+12,8,7,'#684638');
        box(x-1,crown+13,3,4,'#d9a16c');
      }
    }
    // Fired-clay palmettes arranged over the lamp's bay. They are
    // architecture behind the native lamp, not second light sources.
    const lamp=(TEMPLE.lamp[0]+.5)*t;
    box(19*t+8,8*t-27,7*t-14,7,'#5e3d31');
    box(19*t+8,8*t-27,7*t-14,1,'#9c6649');
    for(const q of [19*t+11,26*t-9])box(q,8*t-25,2,3,'#c6986c');
    for(let f=-2;f<=2;f++) {
      const x=lamp+f*12,y=7*t-Math.abs(f)*3;
      box(x-4,y,8,19+Math.abs(f)*3,'#593a30');
      box(x-2,y+2,4,3,'#b57550');
      box(x-1,y+5,2,13,'#89533e');
    }
    // The bronze track is fixed into massive masonry on either side of
    // the movable screen. The dynamic Gate alone draws the actual rails.
    const x=(TEMPLE.gate+.5)*t;
    box(x-15,5*t-5,30,6,'#966d45');
    box(x-12,5*t-6,24,2,'#ca9b63');
    for(const n of [-12,10]) {
      box(x+n,5*t+1,3,4*t-1,'#694a33');
      for(let y=5*t+9;y<9*t;y+=13)box(x+n,y,3,2,'#a7855d');
    }
    box(x-14,9*t-2,28,3,'#836441');
    // The service descent rests on two uninterrupted supports. Its
    // subdued wall bands don't point to the concealed eastern recess.
    const left=37*t-5,right=46*t+8;
    pier(left,11*t,29*t,13);
    pier(right,11*t,29*t,13);
    for (const [a,b,y] of TEMPLE.treads) {
      const fy=y*t;
      box(left+4,fy+2,(a*t-left)+5,4,'#5d4538');
      box((b+1)*t-3,fy+2,right-(b+1)*t+8,4,'#5d4538');
      box(left-3,fy+4,8,4,'#7d6247');
      box(right-1,fy+4,7,4,'#7d6247');
    }
    for(const [a,b,y,f] of [[16,26,14,28],[25,32,17,28],[30,37,20,29],[44,51,26,29]] as const){
      for(const x of [a+1,b-1]) pier((x+.35)*t,y*t,f*t,8);
    }
    for(const [l,r,f] of [[4,12,28],[19,28,28]] as const) {
      pier(l*t,21*t,f*t,18);
      pier(r*t,21*t,f*t,18);
      vault(l*t,r*t,22*t,38);
    }
    // Matching west grille hardware sits at the dry threshold to the
    // copper rail; the real Temple-flag shutter supplies the collider.
    pier(2*t,22*t,28*t,13,true);
    box(0,23*t-6,2*t+10,6,'#927153');
    box(0,23*t-6,2*t+7,2,'#b38c65');
    box(0,28*t-2,3*t,2,'#80664b');
    for (const [sx,sy,rad] of [[3,7,38],[12,7,38],[19,5,42],[26,6,42],[47,8,43],[31,23,33],[12,24,34]] as const) {
      const a=sx*t+3,b=sy*t;
      box(a-3,b-3,7,8,'#4c3228');
      box(a-1,b-3,3,4,'#dfb37a');
      lights.push({x:a,y:b,r:rad,a:.26,color:'#d5a26a',flicker:.014});
    }
  };
}
