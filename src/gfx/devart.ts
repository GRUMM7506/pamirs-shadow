/** Dev of the Bridge. Carved stone, hide and cold light; all offsets are logical
 * pixels in the existing pose. Only pose composition changes per frame. */
import { makeCanvas } from './canvas';

type C = CanvasRenderingContext2D;
export interface DevPose {
  c: number; lean: number; fx: number; fy: number;
  bx: number; by: number; rock: boolean; rx: number; ry: number; head: number;
}
export interface DevFrame {
  pose: DevPose; phase: number; white: boolean; charge: boolean;
  time: number; feet: number; step: number; tuck: number; flap: number;
  rolling: boolean; steam: boolean;
}
interface Sprite { canvas: HTMLCanvasElement; x: number; y: number; w: number; h: number; }
type Face = readonly [path: string, color: string];
const S = 2;
const INK = '#181719';
const DEEP = '#25242a';
const ROCK = '#4c4c51';
const ASH = '#64666b';
const LICHEN = '#818077';
const GLINT = '#a39b87';
const OXIDE = '#745144';
const HIDE = '#614139';
const RED = '#74413e';
const caches = new Map<string, Sprite>();
const paths = new Map<string, Path2D>();
function shape(d: string): Path2D {
  const hit = paths.get(d);
  if (hit) return hit;
  const p = new Path2D(d);
  paths.set(d, p);
  return p;
}
function fill(c: C, d: string, col: string): void {
  c.fillStyle = col;
  c.fill(shape(d));
}
function faces(c: C, list: readonly Face[]): void {
  for (const [d, col] of list) fill(c, d, col);
}
function stroke(c: C, d: string, col: string, w = 1): void {
  c.lineJoin = 'bevel';
  c.lineCap = 'butt';
  c.lineWidth = w;
  c.strokeStyle = col;
  c.stroke(shape(d));
}
function silhouette(c: C, d: string, col: string, white: boolean): void {
  fill(c, d, white ? '#fff' : col);
  stroke(c, d, white ? '#fff' : INK, 1.2);
}
function baked(key: string, x: number, y: number, w: number, h: number, draw: (c: C) => void): Sprite {
  const hit = caches.get(key);
  if (hit) return hit;
  const canvas = makeCanvas(w*S,h*S), c = canvas.getContext('2d')!;
  c.setTransform(S,0,0,S,-x*S,-y*S);
  draw(c);
  const sp = { canvas,x,y,w,h };
  caches.set(key,sp);
  return sp;
}
function put(c: C, s: Sprite, x = 0, y = 0): void {
  c.drawImage(s.canvas,x+s.x,y+s.y,s.w,s.h);
}

const BACK = 'M -8 -3 L -14 -7 L -22 -5 L -27 -2 L -26 1 L -31 5 L -30 13 L -25 12 L -26 18 L -22 17 L -23 22 L -16 20 L -12 27 L -7 23 L -5 11 Z';
const BODY = 'M -20 1 L -13 -4 L -4 -5 L 5 -1 L 11 1 L 16 6 L 14 14 L 10 24 L 2 27 L -11 26 L -17 23 L -20 15 L -22 8 Z';
const VEINS = [
  'M -9 1 L -7 6 L -4 7 L -5 10 L -1 12 M -4 7 L -2 4',
  'M 4 7 L 2 11 L 5 14 L 2 16 L 3 20 M 5 14 L 8 14',
  'M -14 9 L -11 12 L -12 15 L -8 17 L -8 20',
  'M -1 0 L 1 4 L -1 6 L 1 8',
  'M -11 20 L -8 22 L -5 21 L -2 25',
  'M 8 3 L 11 6 L 9 9 L 12 12 L 11 15',
] as const;
const fractureCount = (phase: number): number => phase === 1 ? 0 : phase === 2 ? 3 : 6;
function back(white: boolean): Sprite {
  return baked('back:'+white,-33,-10,30,39,c=>{
    silhouette(c,BACK,'#3b393b',white);
    if (white) return;
    faces(c,[
      ['M -28 6 L -25 2 L -19 1 L -18 6 L -24 11 L -29 12 Z',ROCK],
      ['M -25 1 L -26 -1 L -21 -4 L -15 -5 L -14 -2 L -19 1 Z',ASH],
      ['M -19 7 L -13 3 L -8 5 L -11 12 L -17 18 L -24 19 L -22 15 Z','#51413e'],
      ['M -19 11 L -14 8 L -15 13 L -19 17 L -24 19 L -21 15 Z','#705348'],
      ['M -15 16 L -10 12 L -8 18 L -10 23 L -14 22 L -16 19 Z','#342b29'],
    ]);
    stroke(c,'M -26 4 L -24 2 L -21 2 M -22 -3 L -18 -4 L -16 -4',LICHEN,.65);
    stroke(c,'M -24 17 L -21 14 L -21 11 M -19 19 L -16 16 L -15 13',INK,.7);
  });
}
function torso(phase: number, white: boolean): Sprite {
  return baked('torso:'+phase+':'+white,-24,-7,42,37,c=>{
    silhouette(c,BODY,DEEP,white);
    if (white) return;
    faces(c,[
      ['M -20 2 L -13 -3 L -4 -4 L 3 -1 L -1 2 L -7 4 L -11 9 L -18 8 Z',ASH],
      ['M -19 3 L -14 -1 L -9 -2 L -10 0 L -15 2 L -17 5 Z',GLINT],
      ['M -14 8 L -9 3 L -4 3 L -1 6 L -3 10 L -8 11 L -10 15 L -17 14 L -19 10 Z',ROCK],
      ['M 1 2 L 5 0 L 11 2 L 15 6 L 12 10 L 7 10 L 3 8 L -1 8 Z','#6f6863'],
      ['M 0 9 L 5 8 L 8 11 L 12 10 L 12 15 L 7 19 L 4 17 L -1 18 L -3 14 Z',OXIDE],
      ['M -15 15 L -10 16 L -8 12 L -5 12 L -3 16 L -5 20 L -4 24 L -11 25 L -16 21 Z','#50413f'],
      ['M -3 19 L 2 17 L 7 20 L 11 17 L 10 22 L 5 25 L -2 26 Z','#584743'],
      ['M -20 8 L -17 10 L -17 16 L -14 18 L -15 20 L -19 18 Z','#353438'],
      ['M 7 2 L 11 3 L 13 5 L 12 6 L 10 4 L 7 4 Z',LICHEN],
      ['M -16 5 L -14 4 L -12 4 L -13 6 L -16 7 Z','#b7a083'],
    ]);
    stroke(c,'M -11 8 L -15 11 L -15 14 M -5 11 L -7 13 L -6 16 M 5 21 L 7 21 L 9 19',DEEP,.9);
    stroke(c,'M -17 24 L -14 20 L -12 18 L -7 13 L -7 10 L -3 6 L -2 1','#282320',2.5);
    stroke(c,'M -17 23 L -14 20 L -12 18 L -7 13 L -7 10 L -3 6 L -2 1','#765746',1.45);
    stroke(c,'M -13 20 l 1 1 M -10 16 l 1 1 M -6 11 l 1 1 M -4 7 l 1 1','#b48b65',.65);
    for (let i=0; i<fractureCount(phase); i++) {
      stroke(c,VEINS[i]!,'#332320',1.75);
      stroke(c,VEINS[i]!,phase === 3 ? '#b35734' : '#87483c',.72);
    }
  });
}

const SKULL = 'M -2 3 L 2 -1 L 8 -2 L 13 0 L 16 3 L 18 5 L 18 7 L 21 9 L 19 12 L 17 16 L 12 18 L 4 16 L -1 12 L -2 8 L -5 6 L -5 3 Z';
const FAR_HORN = 'M 2 3 L -3 1 L -7 -3 L -10 -5 L -15 -5 L -13 -9 L -10 -11 L -6 -10 L -1 -6 L 3 -2 Z';
const HORN = 'M 6 3 L 5 -2 L 7 -8 L 11 -13 L 16 -16 L 21 -15 L 24 -12 L 21 -12 L 17 -11 L 15 -8 L 14 -3 L 13 2 Z';
const CHIPPED = 'M 6 3 L 5 -2 L 7 -8 L 11 -13 L 15 -15 L 16 -12 L 14 -10 L 16 -9 L 14 -5 L 13 2 Z';
function head(phase: number, white: boolean, charge: boolean): Sprite {
  return baked('head:'+phase+':'+white+':'+charge,-17,-18,43,39,c=>{
    silhouette(c,FAR_HORN,'#655c53',white);
    silhouette(c,phase === 3 ? CHIPPED : HORN,'#928575',white);
    if (!white) {
      faces(c,[
        ['M -14 -6 L -12 -9 L -9 -10 L -6 -9 L -6 -7 L -10 -8 Z','#afa089'],
        ['M -7 -8 L -3 -5 L -1 -3 L -3 -2 L -5 -4 Z','#4a443e'],
        ['M 6 -3 L 8 -8 L 12 -13 L 15 -14 L 15 -11 L 11 -8 L 10 -3 Z','#c3b398'],
        ['M 13 -8 L 15 -8 L 14 -3 L 13 1 L 9 1 L 11 -3 Z','#675b52'],
      ]);
      if (phase !== 3) fill(c,'M 15 -14 L 17 -15 L 21 -14 L 23 -12 L 19 -13 L 16 -11 Z','#d0c1a4');
      else stroke(c,'M 15 -14 L 15 -12 L 14 -10 L 15 -9','#e3ba86',.7);
      stroke(c,'M 7 -5 L 10 -4 L 13 -5 M 8 -8 L 11 -8 L 13 -9','#786655',.75);
    }
    silhouette(c,SKULL,'#514649',white);
    if (white) return;
    faces(c,[
      ['M -4 4 L -1 2 L 2 0 L 7 -1 L 13 1 L 15 3 L 11 4 L 4 3 L 0 6 L -2 6 Z','#82746a'],
      ['M 2 1 L 6 0 L 9 1 L 8 2 L 4 2 L 1 3 Z',GLINT],
      ['M 0 6 L 4 3 L 7 4 L 5 8 L 5 11 L 1 11 L -2 8 Z','#59494a'],
      ['M 5 7 L 8 4 L 12 4 L 15 5 L 18 5 L 17 8 L 13 9 L 8 9 Z',INK],
      ['M 6 9 L 10 10 L 12 8 L 16 8 L 18 7 L 20 9 L 18 11 L 13 12 L 8 12 Z','#825a46'],
      ['M 3 11 L 8 12 L 12 12 L 17 11 L 19 12 L 17 14 L 12 14 L 9 15 L 5 14 Z','#2b2226'],
      ['M 1 12 L 4 13 L 7 15 L 10 15 L 12 14 L 17 14 L 16 16 L 11 17 L 5 16 L 2 14 Z','#786255'],
      ['M 7 12 L 8 10 L 9 11 L 9 13 L 8 14 Z','#c5ab8d'],
      ['M 15 12 L 16 10 L 17 11 L 17 13 Z','#b49b83'],
      ['M -2 8 L 1 9 L 1 13 L -1 12 Z','#332b31'],
    ]);
    // Keep the luminous socket under the existing glow anchor (13,7).
    fill(c,'M 9 6 L 12 6 L 13 7 L 12 8 L 9 8 L 8 7 Z',charge ? '#ffd793' : phase === 3 ? '#f57336' : '#dfa347');
    fill(c,'M 14 6 L 17 6 L 16 8 L 14 8 Z',charge ? '#fff0b4' : '#b86735');
    if (charge) {
      c.fillStyle = '#fff0b8';
      c.fillRect(10,6,2,1);
      c.fillRect(14,6,2,1);
    }
    stroke(c,'M 7 4 L 11 3 L 15 5 L 17 5','#aa8971',.85);
    stroke(c,'M 17 9 L 19 9 M 2 9 L 3 11 L 5 12','#36272a',.85);
  });
}

function limb(far: boolean, lower: boolean, white: boolean): Sprite {
  return baked('limb:'+far+':'+lower+':'+white,-8,-3,16,19,c=>{
    const d = lower ? 'M -4 0 L 3 -1 L 6 3 L 5 7 L 6 10 L 4 13 L -5 13 L -6 9 L -5 5 Z' :
      'M -5 1 L -2 -1 L 4 -1 L 7 4 L 5 8 L 4 12 L -4 13 L -6 9 L -7 5 Z';
    silhouette(c,d,far ? '#393637' : ROCK,white);
    if (white) return;
    faces(c,[
      ['M -5 2 L -2 0 L 3 0 L 5 3 L 3 5 L -3 6 L -5 5 Z',far ? ROCK : LICHEN],
      ['M -5 6 L -2 5 L 0 7 L -1 10 L -4 11 L -5 9 Z',far ? '#4a4341' : '#6c605b'],
      ['M 1 7 L 5 5 L 4 8 L 5 10 L 3 12 L 0 11 Z',far ? '#4f3b36' : OXIDE],
    ]);
    stroke(c,'M -3 6 L -.5 6 L 1 8 L .2 10',DEEP,.8);
    if (lower) {
      fill(c,'M -5 10 L 5 9 L 5 11 L -4 12 Z',HIDE);
      stroke(c,'M -4 10 L -1 10 L 2 9 L 4 9','#9b7660',.75);
    }
  });
}
function bone(c: C,x: number,y: number,x1: number,y1: number,far: boolean,lower: boolean,white: boolean,width = 1): void {
  const dx=x1-x,dy=y1-y,len=Math.max(.5,Math.hypot(dx,dy));
  c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx)-Math.PI/2);c.scale(width,len/12);
  put(c,limb(far,lower,white));c.restore();
}
function fist(far: boolean,white: boolean,charged: boolean): Sprite {
  return baked('fist:'+far+':'+white+':'+charged,-9,-8,18,16,c=>{
    silhouette(c,'M -7 -3 L -5 -6 L -2 -6 L 0 -5 L 2 -6 L 5 -5 L 7 -3 L 7 2 L 4 5 L 0 6 L -5 4 L -8 1 Z',far ? DEEP : ROCK,white);
    if (white) return;
    faces(c,[
      ['M -6 -2 L -4 -5 L -1 -5 L 0 -3 L -1 1 L -5 1 Z',far ? ROCK : LICHEN],
      ['M 0 -3 L 2 -5 L 5 -4 L 6 -2 L 5 0 L 2 0 Z',far ? ROCK : ASH],
      ['M -6 2 L -1 2 L 2 0 L 5 0 L 6 2 L 3 4 L 0 5 L -4 3 Z',OXIDE],
    ]);
    stroke(c,'M -3 -5 L -3 -2 M 1 -4 L 2 -1 M 5 -3 L 5 -1 M -1 1 L 1 2 L 1 4',DEEP,.85);
    if (charged) stroke(c,'M -5 -3 L -4 -4 L -3 -3 M 2 -4 L 4 -4 L 5 -3','#dc9351',1.1);
  });
}
function arm(c: C,sx: number,sy: number,x: number,y: number,far: boolean,white: boolean,charged: boolean): void {
  const dx=x-sx,dy=y-sy,len=Math.max(1,Math.hypot(dx,dy));
  const bend=far?-3:3.7;
  const ex=sx+dx*.45+dy/len*bend,ey=sy+dy*.45-dx/len*bend;
  bone(c,sx,sy,ex,ey,far,false,white,far?.75:1.05);
  bone(c,ex,ey,x,y,far,true,white,far?.76:1.04);
  put(c,fist(far,white,charged),x,y);
}
function boot(far: boolean,white: boolean): Sprite {
  return baked('boot:'+far+':'+white,-6,-8,21,10,c=>{
    silhouette(c,'M -4 -5 L 0 -7 L 5 -6 L 7 -4 L 11 -4 L 13 -2 L 13 -.5 L 10 0 L -4 -.5 Z',far ? '#302d31' : '#493b37',white);
    if (white) return;
    faces(c,[
      ['M -3 -4 L 0 -6 L 4 -5 L 6 -3 L 3 -2 L -3 -2 Z',far ? '#514440' : HIDE],
      ['M 6 -3 L 10 -3 L 12 -2 L 9 -1 L 5 -1 Z',far ? '#66584e' : '#8d7562'],
    ]);
    stroke(c,'M -3 -3 L 0 -3 L 3 -2 M 8 -3 L 8 -1 M 10 -3 L 10 -1',DEEP,.65);
  });
}
function leg(c: C,x: number,top: number,foot: number,far: boolean,white: boolean): void {
  const k=top+(foot-top)*.46;
  bone(c,x+2,top,x+2.3,k,far,false,white,far?.8:1);
  bone(c,x+2.3,k,x+2.4,foot-2,far,true,white,far?.76:.93);
  put(c,boot(far,white),x,foot);
}
function sash(white: boolean): Sprite {
  return baked('sash:'+white,-17,-3,35,13,c=>{
    silhouette(c,'M -15 -1 L -6 -2 L 2 0 L 13 -2 L 14 2 L 7 4 L 5 8 L 0 9 L -3 7 L -5 4 L -12 4 L -16 2 Z',RED,white);
    if (white) return;
    fill(c,'M -14 1 L -8 0 L -3 2 L 3 2 L 6 1 L 4 4 L 2 7 L -2 6 L -5 3 L -10 3 Z','#503136');
    stroke(c,'M -12 1 L -9 1 L -8 2 L -6 2 L -5 3 L -3 3 M 1 4 L 2 5 L 1 6 L 0 5 Z','#ae7d63',.7);
  });
}
function boulder(): Sprite {
  return baked('rock',-14,-13,28,26,c=>{
    silhouette(c,'M -11 -4 L -8 -8 L -2 -11 L 5 -10 L 10 -6 L 12 0 L 9 7 L 3 10 L -5 9 L -10 5 L -12 0 Z',DEEP,false);
    faces(c,[
      ['M -10 -4 L -7 -8 L -2 -10 L 5 -9 L 8 -6 L 4 -2 L -1 -1 L -8 -1 Z',LICHEN],
      ['M -8 -1 L -1 -1 L 0 3 L -3 7 L -8 4 L -11 0 Z',ROCK],
      ['M 8 -6 L 10 -4 L 11 0 L 9 6 L 4 9 L 1 6 L 0 3 L 4 1 L 4 -2 Z','#544843'],
      ['M -7 -7 L -2 -9 L 3 -8 L 1 -7 L -3 -7 L -7 -5 Z',GLINT],
    ]);
    stroke(c,'M -6 -2 L -3 -3 L -1 -1 L 3 0 L 1 4 L 4 7 M 4 -7 L 6 -5 L 5 -3',DEEP,.95);
  });
}
export function drawDevArt(c: C,cx: number,y: number,f: number,a: DevFrame): void {
  const p=a.pose,L=p.lean,t=a.time,W=a.white;
  const hx=L-3,hy=-8+p.head; // Keep both the sprite and the external glow on the original pose anchors.
  c.save();c.translate(cx,y);c.scale(f,1);
  c.imageSmoothingEnabled=false;
  leg(c,-10+a.step,23,a.feet-a.tuck,true,W);
  arm(c,-12+L,4,p.bx+L,p.by,true,W,a.charge && p.by<0);
  leg(c,2-a.step,23,a.feet-a.tuck,false,W);
  c.save();c.translate(L,0);c.rotate(Math.round(Math.sin(t*.09)*2)*.018);put(c,back(W));c.restore();
  put(c,torso(a.phase,W),L,0);
  c.save();c.translate(L*.35,21);c.rotate(a.flap*.032);put(c,sash(W));c.restore();
  put(c,head(a.phase,W,a.charge),hx,hy);
  arm(c,6+L,7,p.fx+L,p.fy,false,W,a.charge && p.fy<0);
  if (p.rock) {
    c.save();c.translate(p.rx+L,p.ry);c.rotate(t*.05);
    const k=a.rolling?.76:.57;c.scale(k,k);put(c,boulder());c.restore();
  }
  if (a.steam && !W) {
    for (let i=0;i<2;i++) {
      const k=((t+i*13)%27)/27;
      c.globalAlpha=.30*(1-k);
      c.fillStyle='#c0b7a3';
      c.fillRect(Math.round(hx+19+k*8),Math.round(hy+9-k*5-i),k<.5?1:2,1);
    }
  }
  c.restore();
}
/** Same fracture paths and origin as the baked torso, including the mirror. */
export function drawDevVeins(c: C,x: number,y: number,f: number,phase: number,heat: number): void {
  const n=fractureCount(phase);if(!n)return;
  c.save();c.translate(x,y);c.scale(f,1);
  c.globalAlpha=.17+.18*heat;
  for(let i=0;i<n;i++)stroke(c,VEINS[i]!,'#e95629',1.85);
  c.globalAlpha=.44+.33*heat;
  for(let i=0;i<n;i++)stroke(c,VEINS[i]!,phase===3?'#ffb165':'#ec8641',.73);
  c.restore();
}
