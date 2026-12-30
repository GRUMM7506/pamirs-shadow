import { TILE } from '../config';
import { CELL_H,CELL_W,type RoomDef } from '../world/room';
import { isAuthoredObservatoryEaves,OBSERVATORY_EAVES_LAYOUT } from '../world/expedition-observatory-eaves';
import { isAuthoredObservatory } from '../world/expedition-observatory';
import { Pix } from './pixels';
import type { RoomGlow } from './tiles';

/** Dome framing rests on the real study floor; lower ribs stop on the
 * supported lookout, so the archive's closed neighboring cuts stay opaque. */
export function expeditionObservatoryArchitecture(r:RoomDef):((ctx:CanvasRenderingContext2D,glows:RoomGlow[])=>void)|undefined {
  if(!isAuthoredObservatory(r))return undefined;
  return (ctx,glows)=>{
    const t=(n:number)=>n*TILE,p=new Pix(r.w*CELL_W*TILE,r.h*CELL_H*TILE);
    const arch=[[49,42],[49,37],[51,34],[55,33.2],[63,33.2],[69,34],[73,36],[73,42]] as const;
    for(let i=1;i<arch.length;i++){
      const [x,y]=arch[i-1]!,[a,b]=arch[i]!;
      p.line(t(x),t(y),t(a),t(b),'#343342',8);
      p.line(t(x)+2,t(y)+2,t(a)+2,t(b)+2,'#887764',3);
    }
    for(const x of [49,73]){
      p.rect(t(x)-6,t(42)-6,13,6,'#5c5360');
      p.set(t(x),t(42)-4,'#c2a382');
    }
    const slit=[[58.6,34.4],[61.2,34.4],[62,36],[60.5,36.8],[58.4,36.2]] as const;
    for(let i=0;i<slit.length;i++){
      const [x,y]=slit[i]!,[a,b]=slit[(i+1)%slit.length]!;
      p.line(t(x),t(y),t(a),t(b),'#797b98',4);
    }
    for(const [x,y] of [[58.9,35.3],[59.8,35],[60.8,35.9],[61.1,35.4]])p.set(t(x),t(y),'#cdceee');
    glows.push({x:t(60),y:t(35.7),r:37,color:'#a9b5e0',a:.19,flicker:0});
    // Fasteners under the lower access treads, not new collision surfaces.
    for(const f of [45,48,51]){
      p.line(t(41.8),t(f)+14,t(43.7),t(f)+3,'#635a53',4);
      p.set(t(42),t(f)+12,'#b39b79');
    }
    ctx.drawImage(p.toCanvas(),0,0);
  };
}

/** The same copperwork as inside the dome, fixed to the eaves' actual rock
 * ceiling and catch floor. Never draw the archive's free-floating props. */
export function expeditionDomeEavesArchitecture(r:RoomDef):((ctx:CanvasRenderingContext2D,glows:RoomGlow[])=>void)|undefined{
  if(!isAuthoredObservatoryEaves(r))return undefined;
  return (ctx,glows)=>{
    const p=new Pix(r.w*CELL_W*TILE,r.h*CELL_H*TILE),t=(n:number)=>n*TILE;
    for(const [i,[x,y]] of OBSERVATORY_EAVES_LAYOUT.rings.entries()){
      const cx=t(x+.5),beam=t(i===0?3:1),ring=t(y+.5);
      p.rect(cx-8,beam,17,4,'#514e5c');
      p.line(cx-5,beam+3,cx,ring-4,'#5a5155',4);
      p.line(cx+5,beam+3,cx,ring-4,'#766b62',2);
      p.set(cx-6,beam+1,'#bbab90');p.set(cx+6,beam+1,'#bbab90');
    }
    // Round-headed supports run into the lower recovery floor, not empty air.
    for(const x of [24,28]){
      const cx=t(x),top=t(8)+2,foot=t(16);
      p.rect(cx-4,foot-4,9,4,'#6b6566');
      p.line(cx,top,cx,foot-4,'#4b4b59',5);
      p.line(cx-1,top,cx-1,foot-4,'#85756a',1);
      p.line(cx,top+t(2),cx-13,top,'#676071',4);
      p.set(cx,top+2,'#d8b68d');
    }
    glows.push({x:t(45.5),y:t(10.3),r:28,color:'#c9ac88',a:.16,flicker:0});
    ctx.drawImage(p.toCanvas(),0,0);
  };
}
