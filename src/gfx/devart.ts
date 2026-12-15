/** Dev of the Bridge: native four-times artwork with articulated stone anatomy.
 * All coordinates are logical pixels, anchored to the existing Dev pose.
 * No images, network loads, gameplay randomness or per-frame canvas allocations.
 */
import { makeCanvas } from './canvas';

type C = CanvasRenderingContext2D;
type Paint = string | CanvasGradient;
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
const S = 4;
const INK = '#1a0b0a';
const IVORY = '#fff0ca';
const caches = new Map<string, Sprite>();
const paths = new Map<string, Path2D>();
function shape(d: string): Path2D {
  const hit=paths.get(d);
  if(hit)return hit;
  const p=new Path2D(d);
  paths.set(d,p);
  return p;
}
function fill(c:C,d:string,p:Paint):void {
  c.fillStyle=p;c.fill(shape(d));
}
function stroke(c:C,d:string,p:Paint,w:number):void {
  c.strokeStyle=p;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.stroke(shape(d));
}
function grad(c:C,x0:number,y0:number,x1:number,y1:number,a:string,b:string,d:string):CanvasGradient {
  const g=c.createLinearGradient(x0,y0,x1,y1);
  g.addColorStop(0,a);g.addColorStop(.45,b);g.addColorStop(1,d);return g;
}
function dot(c:C,x:number,y:number,r:number,col:string):void {
  c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
}
function baked(key:string,x:number,y:number,w:number,h:number,draw:(c:C)=>void):Sprite {
  const hit=caches.get(key);if(hit)return hit;
  const canvas=makeCanvas(w*S,h*S),c=canvas.getContext('2d')!;
  c.setTransform(S,0,0,S,-x*S,-y*S);draw(c);
  const sp={canvas,x,y,w,h};caches.set(key,sp);return sp;
}
function put(c:C,s:Sprite,x=0,y=0):void {
  c.drawImage(s.canvas,x+s.x,y+s.y,s.w,s.h);
}
function panel(c:C,d:string,p:Paint,edge:string,lightPath:string,light:string):void {
  fill(c,d,p);stroke(c,d,edge,.75);stroke(c,lightPath,light,.48);
}
const BODY='M -17 6 Q -16 0 -9 -1 Q -1 -3 5 0 Q 13 0 15 6 L 12 13 Q 12 19 10 25 L -12 25 Q -15 21 -16 15 Z';
const MANE='M -8 -1 Q -13 -7 -19 -4 L -16 1 L -23 0 Q -20 5 -25 7 L -20 9 L -25 13 L -20 14 L -23 20 L -16 18 L -17 24 L -10 20 L -7 8 Z';
const VEINS=[
  'M -8 2 L -7 5.5 L -3.6 7 L -4.8 10 L -.6 12 M -3.6 7 L -1.7 4.6',
  'M 6 8 L 3.2 11 L 5.2 14 L 1.5 17 L 2.4 20 M 5.2 14 L 8 15',
  'M -13 13 L -9.5 12 L -8 15.6 L -5 17 L -6 20',
  'M 1 2 L 2.8 4 L .3 6.4 L 3.4 8.6',
  'M -10 19 L -8.2 21 L -4 20.4 L -1.5 24',
  'M 8 1.6 L 10.4 5 L 8.6 7.4 L 11.5 11 L 10.5 14',
] as const;
function body(phase:number,white:boolean):Sprite {
  return baked('body:'+phase+':'+white,-20,-5,39,34,c=>{
    fill(c,BODY,white?'#ffffff':grad(c,-14,-3,12,26,'#cf9467','#8c4a31','#351b17'));
    stroke(c,BODY,INK,1.3);if(white)return;
    // Large stone muscle groups; their highlights are curved facets rather than stripes.
    panel(c,'M -15 6 Q -12 -.3 -6 1 L -1 4 L -3 10 Q -7 12 -12 9 Z',
      grad(c,-13,0,-3,12,'#d4a276','#aa6540','#62321f'), '#482419','M -14 5 Q -9 1 -5 2','#e2b78d');
    panel(c,'M 0 3 Q 5 -.3 12 4 L 12 8 Q 8 12 2 10 L -.2 7 Z',
      grad(c,2,1,10,12,'#e3aa76','#b76f47','#653721'),'#56291f','M 1 3 Q 7 1 11 4','#f1c49b');
    panel(c,'M -12 10 Q -7 12 -2 11 L -1 15 L -5 18 L -12 16 Z',
      grad(c,-12,10,-3,18,'#be8050','#8e4e2e','#572e20'),'#53271b','M -11 11 L -5 12','#d49a6a');
    panel(c,'M 1 11 Q 7 13 11 9 L 11 15 L 6 17 L 1 15 Z',
      grad(c,1,11,9,17,'#c68a57','#995537','#562d20'),'#4e281d','M 2 12 L 7 13 L 10 11','#e2aa7a');
    panel(c,'M -10 17 L -3 17 L -.6 21 L -5 24 L -11 22 Z',
      grad(c,-10,17,-3,24,'#ad704a','#82462c','#3e2218'),'#49281d','M -9 18 L -4 18','#d5a17a');
    panel(c,'M 1 17 L 7 18 L 10 16 L 9 22 L 5 25 L 0 22 Z',
      grad(c,0,17,10,25,'#bd8054','#8d4f32','#44261b'),'#50291c','M 2 18 L 6 19 L 9 17','#d9a578');
    stroke(c,'M -1 4 Q -2 9 0 14 L -.7 19','#4b241a',.75);
    // Stone grain is sparse and baked, never frame-dependent.
    for(let i=0;i<20;i++){
      const x=-12+(i*13%23),y=5+(i*7%16);
      dot(c,x,y,.24+(i%3)*.10,i%2?'#73412d':'#ce9264');
    }
    // Cracked skin and a broad stone shoulder pad lashed to the torso.
    for(let i=0;i<(phase===1?0:phase===2?3:6);i++){
      stroke(c,VEINS[i]!,'#34120e',1.65);
      stroke(c,VEINS[i]!,phase===3?'#df6b31':'#a24b26',.57);
    }
    panel(c,'M -18 1 L -15 -3 L -8 -2 L -5 2 L -7 7 L -15 7 Z',
      grad(c,-16,-3,-7,8,'#cec1a6','#81766b','#423a36'),INK,'M -16 .2 L -14 -2 L -9 -1','#eee0bc');
    fill(c,'M -15 -1 L -10 0 L -8 3 L -12 2 Z','#b9a88f');
    stroke(c,'M -16 4 L -12 2 L -9 4 L -7 3','#4f4841',.7);
    stroke(c,'M -13 5 Q -12 11 -8 12','#3d2618',2.0);
    stroke(c,'M -13 5 Q -12 11 -8 12','#c3a36a',1.0);
    for(let i=0;i<4;i++)stroke(c,'M '+(-12.7+i*.7)+' '+(6+i*1.25)+' l 1 -.55','#e3c084',.4);
  });
}
function mane(white:boolean):Sprite {
  return baked('mane:'+white,-27,-10,25,37,c=>{
    fill(c,MANE,white?'#ffffff':grad(c,-21,-5,-10,23,'#73503d','#43291f','#1a0e0c'));
    stroke(c,MANE,INK,1.2);if(white)return;
    for(let i=0;i<7;i++){
      const y=-1+i*3.4;
      stroke(c,'M -10 '+(y-2)+' Q -17 '+(y+1)+' -20 '+(y+5),'#241511',1.1);
      stroke(c,'M -11 '+(y-1)+' Q -15 '+(y+.5)+' -18 '+(y+3.2),'#9a6c4e',.42);
    }
  });
}
const HEAD='M .4 6 Q .2 1 4 -1 Q 11 -3 16 1 L 17.6 5 L 20.3 8.8 L 19.6 11.8 L 16.4 14.6 Q 10 16.4 4 13.5 Q .6 12 .4 6 Z';
const HORN_F='M 6 2 Q 4.2 -5 8.8 -10 Q 15 -16 22 -9 Q 16.6 -10.5 14.8 -6 Q 12.1 -2 12.1 2 Z';
const HORN_B='M 2 2 Q -3 0 -6 -4 Q -10 -9 -14 -5 Q -13 -12 -7 -11 Q 1 -10 7 -2 Z';
const HORN_BROKEN='M 6 2 Q 4.2 -5 8.8 -10 L 12.2 -11.5 L 11.8 -7.9 L 15 -8.4 Q 12.1 -2 12.1 2 Z';
function head(phase:number,white:boolean,charge:boolean):Sprite {
  return baked('head:'+phase+':'+white+':'+charge,-18,-19,42,39,c=>{
    const horn=grad(c,0,-14,4,4,'#fff3cb','#c6ad83','#6c4d36');
    for(const d of [HORN_B,phase===3?HORN_BROKEN:HORN_F]){
      fill(c,d,white?'#ffffff':horn);stroke(c,d,INK,1.0);
    }
    if(!white){
      for(const d of ['M -9 -10 L -8 -7 L -6 -5','M -5 -9 Q -5 -5 -2 -3','M -1 -7 Q -2 -3 2 -1','M 6 -2 Q 9 -1 12 -2','M 6 -5 Q 9 -4 13 -5','M 8 -8 L 13 -7']){
        stroke(c,d,'#82654b',.62);
      }
      stroke(c,'M 8 -9 Q 10 -13 14 -12',IVORY,.65);
      if(phase!==3)stroke(c,'M 15 -12 Q 19 -12 21 -9.6',IVORY,.7);
      else stroke(c,'M 12.2 -11.5 L 11.8 -7.9 L 15 -8.4','#e8bd88',.8);
    }
    fill(c,HEAD,white?'#ffffff':grad(c,2,-2,16,15,'#dd9b66','#9d5336','#4b241c'));
    stroke(c,HEAD,INK,1.3);if(white)return;
    // Swept ear, broad craggy brow, angular nose and a heavy lower jaw.
    panel(c,'M 2 2 L -1 1 L -3 5 L 1 8 L 4 6 Z','#79503c',INK,'M -2 4 L 0 2','#b98760');
    fill(c,'M 4 1 Q 10 -2 15 1 L 16 4 Q 11 2 5 4 Z','#bd8055');
    stroke(c,'M 5 1 Q 10 -.9 14.5 1.3','#edbd8c',.65);
    fill(c,'M 2 5 Q 5 3 8 5 L 7 10 L 3 11 Z','#653526');
    fill(c,'M 7.5 3.9 Q 13 2.5 18 5.3 L 18 7.8 L 9 8.4 L 7 6.4 Z','#2a1210');
    stroke(c,'M 7.4 4.8 Q 11 2.8 14 5 L 18.2 5.3','#d69a68',.82);
    const eye=charge?'#ffffff':phase===3?'#ff7133':'#ffbe4e';
    fill(c,'M 9 6 L 12.9 5.6 L 12 7.5 L 9.4 7.6 Z',eye);
    fill(c,'M 15 6 L 18 6.4 L 17.2 7.6 L 15 7.6 Z',eye);
    dot(c,10.2,6.2,.42,'#fff9db');dot(c,15.9,6.5,.36,'#fff9db');
    panel(c,'M 13.1 6.4 L 15.5 6.6 L 20 8.8 L 18.4 10.4 L 13 9.6 Z',
      grad(c,13,6,19,11,'#d99b68','#a66542','#633225'),INK,'M 14 7 L 19 8.8','#e6b184');
    dot(c,18.3,9.1,.52,'#2a120e');
    fill(c,'M 6.5 10.4 Q 12 12 18.8 10.2 L 17.7 13 L 9 13.7 L 6.4 12.1 Z','#32140f');
    fill(c,'M 4 11.1 Q 10 14.5 16.8 12.9 L 16 14.3 Q 10 16 5.2 13.5 Z','#9a5638');
    // Two upward tusks, rounded highlights and a chipped tooth.
    for(const d of ['M 8 12.9 Q 5.6 11.5 7.1 8.9 Q 8.2 11.2 10 11.8 Z','M 16 12.9 Q 15.3 10.2 17.6 8.9 Q 17.4 11.4 18.5 12 Z']){
      fill(c,d,grad(c,0,9,0,14,'#fff7df','#ead4b1','#a48a64'));stroke(c,d,'#69442e',.45);
    }
    stroke(c,'M 4.3 7.8 L 5.6 9 L 4.5 10.5','#d0956d',.45);
    stroke(c,'M 4.3 12 L 6.2 14','#43241b',.65);
  });
}
// Reusable carved limb sprites are oriented between the existing pose's joints.
function limb(far:boolean,lower:boolean,white:boolean):Sprite {
  return baked('limb:'+far+':'+lower+':'+white,-6,-3,12,18,c=>{
    const d=lower?'M -3.4 0 Q -4.4 4 -3.2 8 L -3.9 12 Q 0 14 3.9 12 L 3.2 8 Q 4.4 4 3.4 0 Z':
      'M -3.5 0 Q -5 3 -4.3 6 L -2.7 12 Q 0 13.2 2.7 12 L 4.2 6 Q 5 3 3.5 0 Z';
    fill(c,d,white?'#ffffff':far?grad(c,-4,0,4,12,'#a16a49','#75412d','#321b15'):grad(c,-4,0,4,12,'#dda577','#a35f3b','#502b1d'));
    stroke(c,d,INK,1.15);if(white)return;
    fill(c,'M -2.7 1 Q -3.6 4 -2.3 8 L -.7 10 L -.4 3 Z',far?'#ac7754':'#d49765');
    stroke(c,'M -2.6 2 L -1.5 6 L -2.1 8',far?'#c08b64':'#f1c098',.48);
    stroke(c,'M 2.8 4 L .8 7.5 L 2.1 10.5','#663724',.64);
    if(lower){
      fill(c,'M -3.9 9 L 3.6 8.8 L 3.5 11 L -3.5 11.4 Z','#654f3c');
      stroke(c,'M -3.6 9.5 L 3.3 9.2','#c4a470',.62);
      stroke(c,'M -2.4 9.1 L -2 11','#dac18d',.46);
    }
  });
}
function bone(c:C,x:number,y:number,x1:number,y1:number,far:boolean,lower:boolean,white:boolean,width=1):void {
  const dx=x1-x,dy=y1-y,len=Math.max(.5,Math.hypot(dx,dy));
  c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx)-Math.PI/2);c.scale(width,len/12);
  put(c,limb(far,lower,white));c.restore();
}
function fist(far:boolean,white:boolean):Sprite {
  return baked('fist:'+far+':'+white,-7,-6,14,13,c=>{
    const d='M -5 -2 Q -4 -5 -.5 -4.8 L 3.9 -4.5 Q 6 -2.5 5.5 .5 L 4.2 4 Q .2 5.2 -4.7 3.7 Q -6 1 -5 -2 Z';
    fill(c,d,white?'#ffffff':grad(c,-4,-5,4,5,far?'#b6815b':'#e5af7b',far?'#825039':'#a76340','#47271c'));
    stroke(c,d,INK,1.1);if(white)return;
    for(let i=0;i<3;i++){
      const x=-2.7+i*2.7;
      fill(c,'M '+x+' -3.6 l 1.8 .1 l .5 2.5 l -2.0 .4 Z',far?'#a4714c':'#ce915f');
      stroke(c,'M '+x+' -3.6 l 1.8 .1','#eec495',.38);
      stroke(c,'M '+(x+1.9)+' -1 L '+(x+1.5)+' 2','#52291c',.5);
    }
    fill(c,'M -4.5 -.7 Q -3.4 -2.6 -1.8 -.2 L -2.5 2.5 L -4.2 2.1 Z','#ac6b44');
  });
}
function arm(c:C,sx:number,sy:number,x:number,y:number,far:boolean,white:boolean):void {
  const dx=x-sx,dy=y-sy,len=Math.max(1,Math.hypot(dx,dy));
  const bend=far?-3.0:3.0;
  const ex=sx+dx*.47+dy/len*bend,ey=sy+dy*.47-dx/len*bend;
  bone(c,sx,sy,ex,ey,far,false,white,far?.87:1);
  bone(c,ex,ey,x,y,far,true,white,far?.82:.90);
  put(c,fist(far,white),x,y);
}
function leg(c:C,x:number,top:number,foot:number,far:boolean,white:boolean):void {
  const knee=top+(foot-top)*.48;
  bone(c,x+2.8,top,x+2,knee,far,false,white,.92);
  bone(c,x+2,knee,x+2.6,foot-2,far,true,white,.82);
  put(c,kneeArt(white),x+2,knee);
  put(c,footArt(far,white),x,foot);
}
function kneeArt(white:boolean):Sprite {
  return baked('knee:'+white,-5,-4,10,9,c=>{
    const d='M -4 -1 L -1 -3.4 L 3 -2.8 L 4.2 .8 L 2 3.5 L -2.7 3 Z';
    panel(c,d,white?'#ffffff':grad(c,-3,-3,3,4,'#c4bca8','#8c8173','#4d443b'),INK,'M -3 -1 L -.8 -2.7 L 2.7 -2.2',white?'#ffffff':'#dfd6be');
    if(!white)stroke(c,'M -3.5 1.8 L 3.1 1.3','#6e5943',.75);
  });
}
function footArt(far:boolean,white:boolean):Sprite {
  return baked('foot:'+far+':'+white,-4,-6,16,7,c=>{
    const d='M -2 -3.5 Q 2 -5.3 5 -3.2 L 10 -2.2 L 10.6 -.4 L -2.6 -.4 Z';
    fill(c,d,white?'#ffffff':grad(c,0,-4,6,0,far?'#9a623f':'#b07a50','#73432c','#38231b'));stroke(c,d,INK,.7);
    if(!white)for(let i=0;i<3;i++){
      const x=5.3+i*1.65;
      fill(c,'M '+x+' -2.5 l 1.5 .55 l -.15 1.65 l -1.65 -.45 Z',IVORY);
    }
  });
}
function belt(white:boolean):Sprite {
  return baked('belt:'+white,-17,-2,34,9,c=>{
    const d='M -15 -1 Q 0 1 14 -1 L 13 3.2 Q 0 5 -14 3.2 Z';
    fill(c,d,white?'#ffffff':grad(c,0,-1,0,5,'#f5d58a','#ac7c35','#583c20'));stroke(c,d,INK,.9);
    if(white)return;
    stroke(c,'M -14 -.3 Q 0 1.6 13 -.4','#ffdf9b',.62);
    for(let x=-12;x<=12;x+=4){
      stroke(c,'M '+x+' 1 l 1.5 1.2 l -1.5 1.2 l -1.5 -1.2 Z','#604020',.5);
      dot(c,x,2.2,.35,'#ffe0a2');
    }
    fill(c,'M -1 -.3 L 3 -.3 L 5 2 L 3 4.6 L -1 4.5 L -3 2 Z','#6d4a24');
    stroke(c,'M -1 -.3 L 3 -.3 L 5 2 L 3 4.6 L -1 4.5 L -3 2 Z','#ffe3a3',.7);
    dot(c,1,2.2,.85,'#dc8d42');
  });
}
function cloth(white:boolean):Sprite {
  return baked('cloth:'+white,-2,0,14,12,c=>{
    const d='M 0 0 L 10 0 L 9.1 8.5 L 5.8 10.7 L 1 9 Z';
    fill(c,d,white?'#ffffff':grad(c,0,0,10,10,'#a64f36','#742a26','#351519'));stroke(c,d,INK,.8);
    if(white)return;
    stroke(c,'M 1.6 1.1 L 2.4 8.3 L 6 9.5 L 7.8 8.1 L 8.5 1.1','#d3a26a',.55);
    stroke(c,'M 5 2 L 7 4 L 5 6 L 3 4 Z M 5 3 L 5 5','#f0b577',.5);
    stroke(c,'M 3.2 7.6 L 5.9 8.8 L 7 7.4','#b58156',.45);
  });
}
function coin(white:boolean):Sprite {
  return baked('coin:'+white,-2,-2,4,4,c=>{
    dot(c,0,0,1.55,INK);dot(c,0,-.1,1.25,white?'#ffffff':'#be8b3b');
    if(!white){stroke(c,'M -.7 .4 L -.7 -.6 L .5 -.7','#ffe1a0',.45);dot(c,.15,.2,.38,'#704821');}
  });
}
function boulder():Sprite {
  return baked('boulder',-12,-12,24,24,c=>{
    const d='M -9 -5 L -4 -9 L 3 -10 L 9 -4 L 10 2 L 5 8 L -3 9 L -9 5 L -10 0 Z';
    fill(c,d,grad(c,-7,-9,8,8,'#e0b17a','#a77448','#503321'));stroke(c,d,INK,1.3);
    fill(c,'M -9 -5 L -4 -9 L 3 -10 L 7 -5 L 0 -1 L -6 -1 Z','#cc9c66');
    fill(c,'M 7 -5 L 9 -4 L 10 2 L 5 8 L 0 4 L 0 -1 Z','#755034');
    fill(c,'M -6 -1 L 0 -1 L 0 4 L -3 8 L -9 4 Z','#a7774c');
    stroke(c,'M -8 -4 L -4 -8 L 2 -9','#f3cb95',.85);
    stroke(c,'M 0 -1 L 2 1 L 0 4 L 5 8 M -4 -8 L -2 -5 L 0 -1','#53351f',.75);
    for(let i=0;i<9;i++)dot(c,-6+(i*7%12),-4+(i*5%10),.3,i%2?'#e2ae78':'#725137');
  });
}
export function drawDevArt(c:C,cx:number,y:number,f:number,a:DevFrame):void {
  const p=a.pose,L=p.lean,t=a.time,W=a.white,by=20;
  c.save();c.translate(cx,y);c.scale(f,1);
  arm(c,-11+L,5,p.bx+L,p.by,true,W);
  for(let k=0;k<2;k++)leg(c,(k?2:-10)+(k?-a.step:a.step),24,a.feet-a.tuck,k===0,W);
  c.save();c.translate(L,1);c.rotate(Math.sin(t*.09)*.055);put(c,mane(W));c.restore();
  put(c,body(a.phase,W),L,0);
  if(p.fy<0)arm(c,5+L,9,p.fx+L,p.fy,false,W);
  put(c,belt(W),0,by);
  c.save();c.translate(0,by+3);c.rotate(a.flap*.045);put(c,cloth(W));c.restore();
  for(let i=0;i<4;i++){
    const x=-11+i*3+Math.sin(t*.13+i)*.65,yy=by+3.9+(i%2);
    put(c,coin(W),x,yy);
  }
  const hx=L-3,hy=-8+p.head;
  put(c,head(a.phase,W,a.charge),hx,hy);
  if(p.fy>=0)arm(c,5+L,9,p.fx+L,p.fy,false,W);
  if(p.rock){
    c.save();c.translate(p.rx+L,p.ry);c.rotate(t*.05);const k=a.rolling?.80:.60;
    c.scale(k,k);put(c,boulder());c.restore();
  }
  if(a.steam&&!W){
    for(let i=0;i<3;i++){
      const k=((t+i*8)%24)/24;
      c.globalAlpha=.32*(1-k);
      c.fillStyle='#d9d2c4';c.beginPath();
      c.ellipse(hx+19+k*7,hy+9-k*7-i,1.1+k*1.5,.75+k*1.1,-.3,0,Math.PI*2);c.fill();
    }
  }
  c.restore();
}
/** Same exact fracture paths as the baked torso. Mirroring never displaces the glow. */
export function drawDevVeins(c:C,x:number,y:number,f:number,phase:number,heat:number):void {
  const n=phase===1?0:phase===2?3:6;if(!n)return;
  c.save();c.translate(x,y);c.scale(f,1);
  c.globalAlpha=.22+.13*heat;
  for(let i=0;i<n;i++)stroke(c,VEINS[i]!,'#ff6426',2.25);
  c.globalAlpha=.50+.35*heat;
  for(let i=0;i<n;i++)stroke(c,VEINS[i]!,phase===3?'#ffbd53':'#ff8a3d',.85);
  c.globalAlpha=.48;
  for(let i=0;i<n;i++)stroke(c,VEINS[i]!,'#ffe2a1',.25);
  c.restore();
}
