import {line} from './bossfx';

export type LakeChimePhase='idle'|'outbound'|'return'|'miss'|'matched';
const DARK='#24383b', COPPER='#9e7651', BRASS='#c3a175', PALE='#e0c49b',
  PATINA='#49756f', TEAL='#9dcfc1', SLATE='#60716b', RUST='#936b57';
function ink(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h=1):void{
  if(w>0&&h>0){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
}
function stroke(c:CanvasRenderingContext2D,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}
/** The adjustable tube rotates around its actual bracket. Each of three
 * positions is a visibly different orientation and engraved detent.
 * No setting is highlighted as the answer before a real signal. */
export function lakeChimeStationFrame(c:CanvasRenderingContext2D,cx:number,floorY:number,setting:number,phase:LakeChimePhase,
  facing:1|-1=1,angleOffset=0):void{
  if(![cx,floorY,angleOffset].every(Number.isFinite)||![0,1,2].includes(setting))return;
  const x=Math.round(cx),y=Math.round(floorY)-31,d=facing===-1?-1:1;
  const a=(setting-1)*Math.PI/5+angleOffset;
  const dx=d*Math.cos(a),dy=Math.sin(a),tipX=Math.round(x+dx*22),tipY=Math.round(y+dy*22);
  // Genuine metal swivel and bolt, actual tube visible separately
  // from the cached wooden support. Shape and etched detents provide
  // redundant position information, including in muted play.
  for(let i=-7;i<=7;i++){
    const w=Math.floor(Math.sqrt(49-i*i));
    ink(c,DARK,x-w,y+i,2*w+1);if(w>1)ink(c,PATINA,x-w+1,y+i,2*w-1);
  }
  stroke(c,DARK,x-dx*7,y-dy*7,tipX,tipY,8);
  stroke(c,COPPER,x-dx*7,y-dy*7,tipX,tipY,5);
  stroke(c,BRASS,x-dx*7-dy*2,y-dy*7+dx*2,tipX-dy*2,tipY+dx*2);
  for(let i=0;i<8;i++){
    const t=i/7,k=3+Math.round(t*3),u=tipX-dx*(8-i),v=tipY-dy*(8-i);
    stroke(c,DARK,u-dy*k,v+dx*k,u+dy*k,v-dx*k,2);
    stroke(c,COPPER,u-dy*(k-1),v+dx*(k-1),u+dy*(k-1),v-dx*(k-1));
  }
  stroke(c,DARK,tipX-dy*6,tipY+dx*6,tipX+dy*6,tipY-dx*6,3);
  stroke(c,BRASS,tipX-dy*6,tipY+dx*6,tipX+dy*6,tipY-dx*6);
  stroke(c,DARK,tipX-dy*3,tipY+dx*3,tipX+dy*3,tipY-dx*3,2);
  ink(c,DARK,x-3,y-3,7,7);ink(c,BRASS,x-2,y-2,5,5);ink(c,PALE,x-1,y-2,3);
  const dialY=Math.round(floorY)-10;
  ink(c,DARK,x-15,dialY-5,31,9);ink(c,SLATE,x-14,dialY-4,29,7);
  for(let k=0;k<3;k++){
    const u=x-9+k*9;
    for(let j=0;j<=k;j++)ink(c,BRASS,u-1+j*2,dialY-1,1,3);
    if(k===setting){ink(c,PALE,u-3,dialY-4,7);ink(c,PALE,u-3,dialY+3,7);}
  }
  // No blinking solution hint; actual in-flight vibration only.
  if(phase==='outbound'||phase==='return'){
    stroke(c,PALE,tipX+dx*4-dy*3,tipY+dy*4+dx*3,tipX+dx*7,tipY+dy*7);
    stroke(c,TEAL,tipX+dx*7,tipY+dy*7,tipX+dx*4+dy*3,tipY+dy*4-dx*3);
  }
}
/** One visible compact pressure wave at its real instantaneous
 * position on an actor-validated path. Never paint a continuous
 * line or a fake platform through stone. Outbound single arc and
 * returning double arc differ by shape as well as restrained colour. */
export function lakeChimePulse(c:CanvasRenderingContext2D,sourceX:number,sourceY:number,targetX:number,targetY:number,
  progress:number,kind:'outbound'|'return'):void{
  if(![sourceX,sourceY,targetX,targetY,progress].every(Number.isFinite))return;
  const n=Math.hypot(targetX-sourceX,targetY-sourceY);if(n<1)return;
  const t=Math.max(0,Math.min(1,progress)),dx=(targetX-sourceX)/n,dy=(targetY-sourceY)/n;
  const x=sourceX+(targetX-sourceX)*t,y=sourceY+(targetY-sourceY)*t,col=kind==='return'?TEAL:'#f2dfb9';
  for(let k=0;k<(kind==='return'?2:1);k++){
    const off=k*5;
    const pos=(s:number)=>[x-dx*(off+s*s*.13)-dy*s,y-dy*(off+s*s*.13)+dx*s] as const;
    if(kind==='outbound'){
      // Paint the full outline before the full ivory arc so adjacent
      // short segments cannot obscure one another's bright edge.
      // Moving only, distinct against similarly coloured timber.
      for(let s=-7;s<7;s++){
        const [a,b]=pos(s),[u,v]=pos(s+1);
        stroke(c,DARK,a-1,b-1,u-1,v-1,5);
      }
      for(let s=-7;s<7;s++){
        const [a,b]=pos(s),[u,v]=pos(s+1);
        stroke(c,col,a,b,u,v,3);
      }
    }else for(let s=-7;s<7;s++){
      const [a,b]=pos(s),[u,v]=pos(s+1);
      stroke(c,DARK,a,b,u,v,4);stroke(c,col,a,b,u,v,2);
    }
  }
}
/** A real mounted signal plate. One strike displaces a single reed,
 * return displaces its partner; only actual matched state aligns both.
 * No coloured-only meaning, no random blink or answer marker. */
export function lakeChimeIndicator(c:CanvasRenderingContext2D,cx:number,floorY:number,phase:LakeChimePhase,
  arrived?:readonly boolean[],reflected?:readonly boolean[]):void{
  if(![cx,floorY].every(Number.isFinite))return;
  const x=Math.round(cx),y=Math.round(floorY)-22;
  ink(c,DARK,x-14,y-14,29,27);ink(c,SLATE,x-13,y-13,27,25);
  ink(c,DARK,x-10,y-10,21,19);ink(c,COPPER,x-9,y-9,19,17);
  for(const d of [-1,1]){
    const i=d<0?1:0; // B is the actual west tube, A the actual east tube.
    const active=phase==='matched'||arrived?.[i]===true||
      (arrived===undefined&&((d<0&&phase==='outbound')||(d>0&&phase==='return')));
    const returning=phase==='return'&&reflected?.[i]===true;
    const u=x+d*5,v=y+(active?-7:returning?-3:1);
    stroke(c,DARK,u,y+5,u,v,4);stroke(c,active?PALE:SLATE,u,y+5,u,v,2);
    ink(c,active?TEAL:returning?PALE:BRASS,u-2,v-1,5,3);
  }
  if(phase==='miss'){
    // An actual missed west/east reply leaves only that reed low;
    // a successfully received bank remains high until the next trial.
    if(arrived?.[1]!==true)stroke(c,RUST,x-7,y+6,x-2,y+1);
    if(arrived?.[0]!==true)stroke(c,RUST,x+2,y+1,x+7,y+6);
  }
}

/** Short-lived physical glint at the actual wet reflection point
 * (the actor only calls this on a witnessed ray). A broken ripple,
 * not a climbable line, glow marker, permanent hint or air bubble. */
export function lakeChimeReflection(c:CanvasRenderingContext2D,cx:number,cy:number,phase:LakeChimePhase):void{
  if(![cx,cy].every(Number.isFinite)||(phase!=='return'&&phase!=='matched'))return;
  const x=Math.round(cx),y=Math.round(cy);
  for(const d of [-1,1]){
    stroke(c,DARK,x+d*2,y+1,x+d*8,y-1,3);
    stroke(c,TEAL,x+d*2,y,x+d*8,y-1);
    stroke(c,PALE,x+d*2,y,x+d*4,y);
    ink(c,TEAL,x+d*10,y+2,2);
  }
}
