/** Front double of the Hisor guardian. Local x is forward; foot/core stay on the 12×22 body. */
import { fr, rows } from './bossfx';

export interface ShadowFrame {
  time: number;
  attack: number;
  tick: number;
  windup: number;
  phase: number;
  phaseFlash: number;
  intro: number;
  hurt: number;
  dying: number;
  retort: number;
  dx: number;
  vy: number;
  white: boolean;
}

type Point = readonly [number, number];
export interface ShadowPose {
  lean: number;
  sink: number;
  stride: number;
  front: Point;
  rear: Point;
  cape: number;
  palm: number;
  split: number;
  fall: number;
}

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const wave = (t: number) => Math.sin(t);
const NULL = '#080711';
const INK = '#111023';
const CLOTH = '#352744';
const CAPE = '#432d58';
const COLD = '#b699d2';
const WINE = '#cb759d';
const EDGING = '#785782';
const QUIET = '#af668c';
const LIGHT = '#ff7fb0';
const GOLD = '#e4aa85';
const BLUE = '#79ceca';

// Two separately lit planes and an open black face. Held close to the head/body;
// the pennants, not a bigger target, provide the added width.
const HOOD = [
  -28,-2,-1, -27,-4,0, -26,-5,1, -25,-5,2, -24,-6,2, -23,-6,3, -22,-6,3, -21,-6,4,
  -20,-6,4, -19,-6,4, -18,-6,4, -17,-5,4, -16,-5,3, -15,-4,2,
] as const;
const CHEST = [
  -15,-4,3, -14,-5,4, -13,-5,5, -12,-5,5, -11,-5,5, -10,-5,4,
  -9,-4,4, -8,-4,4, -7,-4,4, -6,-4,4,
] as const;

/** Use actual combat ticks; these states are cosmetic and consume no gameplay RNG. */
export function shadowPose(s: ShadowFrame): ShadowPose {
  const { attack: a, tick: k, windup: w, time: t, vy }=s;
  let lean = 0, sink = Math.round(wave(t*.09)*.65), cape = 0, stride = 0, palm = 0;
  let front: Point = [4,-6], rear: Point = [-4,-8];
  if (s.intro > 0) {
    const open = Math.round(clamp((60-s.intro)/32)*4);
    sink = 3-open;
    front = [4+open,-10-open]; rear = [-5-open,-9-open]; cape = open;
  } else if (s.retort > 0) {
    sink = 2; front = [1,-16]; rear = [-4,-13]; cape = 3;
  } else if (a === 1) {
    if (w > 0 || k < 22) {
      lean = -2; sink = 3; cape = 2; front = [-3,-10]; rear = [-7,-6];
    } else if (k < 34) {
      lean = 4; sink = 3; cape = 9; stride = 4; front = [9,-10]; rear = [-7,-6];
    } else if (s.phase >= 2 && k < 46) {
      lean = 1; front = k < 38 ? [5,-12] : [8,-13]; palm = k>=38 && k<43 ? 2 : 0;
    }
  } else if (a === 2) {
    if (w > 0 || k < 22) {
      sink = 4; cape = 4; front = [4,-6]; rear = [-5,-6];
    } else if (vy < 0) {
      sink = 0; stride = 2; front = [3,-23]; rear = [-4,-19]; cape = 2;
    } else if (vy > 0) {
      lean = 1; sink = 0; stride = -1; front = [4,-3]; rear = [-4,-7]; cape = 6;
    }
  } else if (a === 3) {
    lean = w > 0 ? -1 : 1;
    const elapsed = k - 22;
    const active = elapsed >= 0 && elapsed < 9*(1+s.phase);
    const recoil = w === 0 && active && elapsed%9 < 3;
    front = w > 0 || !active ? [3,-12] : recoil ? [5,-13] : [8,-13];
    rear = [-5,-8];
    palm = w > 0 && w < 12 ? 1 : recoil ? 2 : 0;
  } else if (a === 4) {
    const compressed = Math.max(0, 4-Math.floor(k/4));
    sink = compressed; lean = 1; cape = compressed; front = [5,-3-compressed]; rear = [-5,-9];
  } else if (a === 5) {
    sink = 1; lean = -1; cape = vy !== 0 ? 5 : 1; stride = vy !== 0 ? 2 : 0;
    front = k < 34 ? [4,-17] : [8,-12]; rear = [-6,-14];
    palm = k>=34 && k<40 ? 2 : 0;
  } else if (a === 6) {
    sink = w > 0 ? 2 : 0; cape = 3+Math.round(2*wave(t*.17));
    const reach = w > 0 ? -17-Math.round(clamp((40-w)/40)*6) : -24;
    front = [6,reach]; rear = [-5,reach+1]; palm = w===0 ? 1 : 0;
  } else if (a === 7) {
    sink = k < 22 ? 1 : 2; cape = k < 30 ? 4 : 1;
    front = k < 17 ? [4,-13] : [8,-16]; rear = [-7,-12];
  } else if (Math.abs(s.dx) > .18) {
    stride = Math.round(3*wave(t*.31)); sink = Math.abs(stride)%2;
    front = [4-stride,-8]; rear = [-4+stride,-9]; cape = 3;
  }
  const split = clamp(s.phaseFlash/30);
  const fall = clamp(s.dying/110);
  if (s.dying > 0) {
    sink = Math.round(6*fall); lean = Math.round(2*wave(t*.15));
    cape = Math.round(8*fall); front = [4,-9]; rear = [-5,-7];
    palm = 0; stride = 0;
  } else if (s.hurt > 0 && w === 0 && !s.retort) {
    lean -= 2; sink += 2; cape += 3; front = [4,-14]; rear = [-5,-8]; palm = 0;
  }
  return { lean, sink:Math.min(4,sink), front, rear, stride, cape, palm, split, fall };
}

function stroke(ctx:CanvasRenderingContext2D, cx:number, f:number, foot:number, a:Point, b:Point, color:string, width=1):void {
  ctx.fillStyle=color;
  const n = Math.max(1, Math.abs(b[0]-a[0]), Math.abs(b[1]-a[1]));
  for(let i=0;i<=n;i++)fr(ctx,f,cx,Math.round(a[0]+(b[0]-a[0])*i/n),foot+Math.round(a[1]+(b[1]-a[1])*i/n),width,width);
}

function mantle(ctx:CanvasRenderingContext2D,cx:number,foot:number,f:number,s:ShadowFrame,p:ShadowPose):void {
  const drift = wave(s.time*.13);
  // A hooked panel ties the cloth to a real clasp. The tapered ends stay
  // dimmer than the core and cannot be mistaken for a larger attack.
  const loft=s.vy>3?-7:s.vy<0?4:0;
  const panelReach=15+Math.round(p.cape*.63);
  for(let i=0;i<panelReach;i++){
    const q=i/panelReach;
    const x=Math.round(-4-i+p.lean*(1-q));
    const ridge=-17+p.sink+Math.round((8+loft)*q+drift*2*q*q);
    const depth=Math.min(-ridge,Math.max(1,Math.round(13*(1-q)**.81)));
    if(p.fall>.65&&i%4===1)continue;
    ctx.fillStyle=i<7?CLOTH:CAPE;
    fr(ctx,f,cx,x,foot+ridge,1,depth);
    ctx.fillStyle=i<8&&(i<3||i>5)?WINE:EDGING;
    fr(ctx,f,cx,x,foot+ridge,1,1);
    if(i>4&&i<15&&i%4!==1&&depth>3){
      ctx.fillStyle='#613953';
      fr(ctx,f,cx,x,foot+ridge+Math.round(depth*.59),1,1);
    }
    if(q>.46&&i%6===0){
      ctx.fillStyle=s.phase>=2?COLD:QUIET;
      fr(ctx,f,cx,x,foot+ridge+1,1,1);
    }
  }
  for(let tail=0;tail<3;tail++){
    const top = -16+p.sink+tail*2;
    const base = -5-p.cape*.34-tail*1.7;
    const phase = drift + wave(s.time*.09-tail)*.8;
    const reach = (8+tail*1.7+p.cape)*(1-p.fall*.43);
    const drop = 10-tail*2-Math.round(p.cape*.4)+loft;
    for(let i=0;i<reach;i++){
      const q = i/reach;
      const x = Math.round(base-i+p.lean*(1-q));
      const y = Math.min(-1, Math.round(top+q*drop+phase*q*q*2));
      const w = Math.min(-y,Math.max(1,Math.round((4-tail*.6)*(1-q*.88))));
      if(p.fall>.55 && ((i+tail*2)%5===0))continue;
      ctx.fillStyle=tail===1?CLOTH:INK;
      fr(ctx,f,cx,x,foot+y,1,w);
      ctx.fillStyle=tail===2?'#47334f':EDGING;
      fr(ctx,f,cx,x,foot+y,1,1);
      if((i+tail)%6===0&&i>2){
        ctx.fillStyle=s.phase===3&&tail===2?BLUE:tail===1?WINE:QUIET;
        fr(ctx,f,cx,x,foot+y,1,1);
      }
    }
  }
}

function arm(ctx:CanvasRenderingContext2D,cx:number,foot:number,f:number,side:number,p:ShadowPose,lit:boolean):void {
  const start:Point = [p.lean+side*3,-13+p.sink];
  const grip = side>0 ? p.front : p.rear;
  const elbow:Point = [Math.round((start[0]+grip[0])/2)+side, Math.round((start[1]+grip[1])/2)+2];
  stroke(ctx,cx,f,foot,start,elbow,INK,3);
  stroke(ctx,cx,f,foot,elbow,grip,INK,2);
  stroke(ctx,cx,f,foot,start,elbow,side>0?EDGING:CLOTH);
  stroke(ctx,cx,f,foot,elbow,grip,side>0?(lit?COLD:QUIET):EDGING);
  ctx.fillStyle=lit?LIGHT:CLOTH;
  fr(ctx,f,cx,grip[0],foot+grip[1],2,2);
  if(lit){
    ctx.fillStyle='#ffe8e3'; fr(ctx,f,cx,grip[0],foot+grip[1]-1,1,1);
    if(p.palm>1){ctx.fillStyle=LIGHT;fr(ctx,f,cx,grip[0]+3,foot+grip[1],2,1);}
  }
}

/** Draw procedural 1px fabric, face and armor facets. Effects outside the core are muted. */
export function drawShadow(ctx:CanvasRenderingContext2D,cx:number,foot:number,f:number,s:ShadowFrame,p=shadowPose(s)):void {
  const x = cx+f*p.lean;
  const y = foot+p.sink;
  ctx.save();
  ctx.globalAlpha*=1-p.fall*.85;
  mantle(ctx,cx,foot,f,s,p);
  arm(ctx,cx,foot,f,-1,p,false);
  // Feet never extend down past the real floor; shoulders and pendants remain cloth.
  for(const side of [-1,1]){
    const boot=side*2+side*p.stride;
    const lift=s.vy!==0?Math.abs(p.stride):Math.max(0,-side*p.stride);
    stroke(ctx,cx,f,foot,[side*2,-8],[boot,-3-lift],INK,3);
    ctx.fillStyle=side>0?CLOTH:INK;
    fr(ctx,f,cx,boot,foot-2-lift,side>0?3:2,2);
    ctx.fillStyle=EDGING; fr(ctx,f,cx,boot,foot-2-lift,2,1);
  }
  ctx.fillStyle=NULL; rows(ctx,f,x,y,CHEST,1);
  ctx.fillStyle=CLOTH; rows(ctx,f,x,y,CHEST);
  ctx.fillStyle=INK;
  fr(ctx,f,x,-4,y-12,4,5); fr(ctx,f,x,-4,y-7,7,2);
  stroke(ctx,x,f,y,[-5,-14],[0,-12],COLD);
  stroke(ctx,x,f,y,[0,-12],[4,-14],WINE);
  stroke(ctx,x,f,y,[-3,-13],[1,-9],EDGING);
  ctx.fillStyle=GOLD; fr(ctx,f,x,1,y-9,2,2);
  ctx.fillStyle=s.phase===3?'#ffe8e3':'#ffad9f'; fr(ctx,f,x,1,y-9,1,1);
  ctx.fillStyle=EDGING; fr(ctx,f,x,-4,y-7,7,1);
  // Hollow charog on the belt: a retained ember, not a glowing attack zone.
  const lantern=-5-Math.abs(Math.round(wave(s.time*.16)));
  const hanger=y-10;
  ctx.fillStyle=EDGING; fr(ctx,f,x,lantern,hanger,1,2);
  ctx.fillStyle=NULL; fr(ctx,f,x,lantern-1,hanger+1,4,5);
  ctx.fillStyle=s.phase>=2?LIGHT:QUIET;
  if(p.fall<.72)fr(ctx,f,x,lantern,hanger+3,2,1);
  ctx.fillStyle=NULL; rows(ctx,f,x,y,HOOD,1);
  ctx.fillStyle=INK; rows(ctx,f,x,y,HOOD);
  stroke(ctx,x,f,y,[-6,-22],[-5,-25],EDGING);
  stroke(ctx,x,f,y,[-5,-25],[-2,-28],COLD);
  stroke(ctx,x,f,y,[-1,-28],[2,-24],s.white?'#ffe8e3':WINE);
  stroke(ctx,x,f,y,[2,-24],[3,-22],EDGING);
  stroke(ctx,x,f,y,[-5,-20],[-4,-17],CLOTH);
  ctx.fillStyle=QUIET; fr(ctx,f,x,-5,y-19,1,1);
  ctx.fillStyle=NULL; fr(ctx,f,x,-1,y-22,4,5); fr(ctx,f,x,2,y-21,3,3);
  if (p.fall<.85) {
    ctx.fillStyle=s.white||s.phase===3?'#ffe8e3':LIGHT;
    const eyes=y-19;
    if(s.windup>0||s.time%186>4)fr(ctx,f,x,0,eyes,2,1);
    fr(ctx,f,x,3,eyes-1,1,1);
  }
  arm(ctx,cx,foot,f,1,p,p.palm>0);
  ctx.fillStyle=s.white?'#ffe8e3':s.phase===3?BLUE:QUIET;
  fr(ctx,f,x,-1,y-13,3,1); fr(ctx,f,x,1,y-11,1,1);
  // Phase seam tears away from the body, sparse geometry rather than another hitbox.
  const flicker=s.phase>=2&&s.time%61<3?.2:0;
  const tear=Math.max(p.split,p.fall,flicker);
  if(tear>0){
    const d=4+Math.round(tear*13);
    ctx.globalAlpha=.22+.4*tear;
    for(let i=0;i<6;i++){
      ctx.fillStyle=i%2?LIGHT:BLUE;
      const q=(Math.floor(s.time/3)+i*3)%6;
      const side=i%2?1:-1;
      fr(ctx,f,cx,side*d+(q-3)-2,foot-24+i*3-Math.round(p.fall*q*2),2+q%3,1);
    }
  }
  ctx.restore();
}

/** Older silhouettes trail the true dash, muted enough to read as afterimages. */
export function drawShadowAfterimage(ctx:CanvasRenderingContext2D,cx:number,foot:number,f:number,age:number):void {
  cx=Math.round(cx);
  foot=Math.round(foot);
  ctx.save();
  ctx.globalAlpha*=Math.max(0,1-age/14)*.39;
  ctx.fillStyle='#cc5186';
  rows(ctx,f,cx+3*f,foot+2,HOOD);
  rows(ctx,f,cx+3*f,foot+2,CHEST);
  stroke(ctx,cx,f,foot,[-4,-11],[-13,-7],'#9d437d',2);
  ctx.restore();
}

/** The distant guardian wears a broken seal, not a second attack indicator. */
export function drawShadowSeal(ctx:CanvasRenderingContext2D,cx:number,cy:number,time:number,rise:number,phase:number,dying:number):void {
  const emerge=clamp((rise-.26)/.74);
  if(emerge<=0)return;
  const fade=clamp(dying/110);
  const tilt=wave(time*.015)*.035;
  ctx.save();
  ctx.globalAlpha*=emerge*(1-fade)*.44;
  for(let i=0;i<7;i++){
    const a0=-Math.PI*.96+i*Math.PI*.92/7+tilt;
    const len=Math.PI*(i===3?.046:.081);
    const r=50+(i%3)*3+Math.round(fade*(8+i*4));
    const drop=Math.round(fade*fade*(6+i*3));
    for(let j=0;j<8;j++){
      const a=a0+len*j/7;
      ctx.fillStyle=j===0||j===7?'#b28798':i%2&&phase===3?'#785b93':'#81546e';
      ctx.fillRect(cx+Math.round(Math.cos(a)*r),cy+Math.round(Math.sin(a)*r)+drop,2,2);
      if(j%3===0){
        ctx.fillStyle='#332440';
        ctx.fillRect(cx+Math.round(Math.cos(a)*(r-4)),cy+Math.round(Math.sin(a)*(r-4))+drop,1,2);
      }
    }
  }
  ctx.restore();
}
