/** Azhdaho: procedural neon dragon artwork, true 4x vector-baked surfaces.
 * Simulation anchors remain in logical pixels. No textures or fonts are loaded.
 * The head, jaw, sign plates and emission are separate bounded caches.
 */
import { makeCanvas, mix } from './canvas';

type C = CanvasRenderingContext2D;
const SCALE = 4;
const INK = '#080617';
const HEAD = 'M -22 -5 Q -24 -11 -15 -13 L -9 -15 Q 0 -17 7 -11 L 13 -8 L 20 -5 Q 23 -4 21 1 L 18 4 Q 9 5 -1 3 L -9 6 Q -17 5 -22 -1 Z';
const JAW = 'M -17 2 Q -11 5 -3 6 L 15 5 Q 19 5 17 8 L 12 11 Q 1 13 -12 10 Q -18 8 -17 2 Z';
const PLATE = 'M -9.4 -6.2 L -6.4 -9.4 L 6.4 -9.4 L 9.4 -6.2 L 9.4 6.2 L 6.4 9.4 L -6.4 9.4 L -9.4 6.2 Z';
const GLASS = 'M -7.1 -5.4 L -5.1 -7.1 L 5.1 -7.1 L 7.1 -5.4 L 7.1 5.4 L 5.1 7.1 L -5.1 7.1 L -7.1 5.4 Z';
const GLYPHS: Record<string,string> = {
  'Д':'M -4 4 L -2.2 4 L -1.1 -4.5 L 2.3 -4.5 L 2.3 4 L 4 4 L 4 6 M -4 6 L -4 4 L 4 4',
  'О':'M 0 -4.8 C -4.5 -4.8 -4.5 4.8 0 4.8 C 4.5 4.8 4.5 -4.8 0 -4.8 Z',
  'Р':'M -3 4.8 L -3 -4.8 L .5 -4.8 C 5 -4.8 5 0 .5 0 L -3 0',
  'У':'M -3.6 -4.8 L .4 1.2 M 3.6 -4.8 L -.8 4.5 Q -1.7 5.5 -3 4.5',
  'Х':'M -3.5 -4.8 L 3.5 4.8 M 3.5 -4.8 L -3.5 4.8',
  'Н':'M -3.2 -4.8 L -3.2 4.8 M 3.2 -4.8 L 3.2 4.8 M -3.2 0 L 3.2 0',
  'А':'M -3.8 4.8 L 0 -4.8 L 3.8 4.8 M -2.3 1.2 L 2.3 1.2',
  'К':'M -3 -4.8 L -3 4.8 M -3 0 L 3.6 -4.8 M -3 0 L 3.6 4.8',
  'И':'M -3.2 -4.8 L -3.2 4.8 L 3.2 -4.8 L 3.2 4.8',
};
type Paint = string | CanvasGradient;
function fill(c:C,d:string,p:Paint):void {
  c.fillStyle=p;c.fill(new Path2D(d));
}
function stroke(c:C,d:string,p:Paint,w:number):void {
  c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.strokeStyle=p;c.stroke(new Path2D(d));
}
function grad(c:C,x0:number,y0:number,x1:number,y1:number,stops:readonly (readonly [number,string])[]):CanvasGradient {
  const g=c.createLinearGradient(x0,y0,x1,y1);
  for(const [at,col] of stops)g.addColorStop(at,col);
  return g;
}
function dot(c:C,x:number,y:number,r:number,col:string):void {
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=col;c.fill();
}
interface Sprite { canvas:HTMLCanvasElement; x:number; y:number; w:number; h:number }
function bake(x:number,y:number,w:number,h:number,draw:(c:C)=>void):Sprite {
  const canvas=makeCanvas(w*SCALE,h*SCALE),c=canvas.getContext('2d')!;
  c.setTransform(SCALE,0,0,SCALE,-x*SCALE,-y*SCALE);
  draw(c);return {canvas,x,y,w,h};
}
function put(c:C,s:Sprite,x=0,y=0):void {
  c.drawImage(s.canvas,x+s.x,y+s.y,s.w,s.h);
}
function cached(cache:Map<string,Sprite>,key:string,create:()=>Sprite,cap:number):Sprite {
  const hit=cache.get(key);
  if(hit)return hit;
  const s=create();
  if(cache.size>=cap){const oldest=cache.keys().next().value;if(oldest!==undefined)cache.delete(oldest);}
  cache.set(key,s);return s;
}
function tube(c:C,d:string,color:string,width=1):void {
  stroke(c,d,INK,width+2);
  stroke(c,d,mix(color,'#1b1132',.32),width+0.6);
  stroke(c,d,color,width);
  stroke(c,d,mix(color,'#ffffff',.65),width*.34);
}

const heads=new Map<string,Sprite>();
function skull(pink:string,cyan:string,stun:boolean,white:boolean):Sprite {
  const key=[pink,cyan,+stun,+white].join(':');
  return cached(heads,key,()=>bake(-32,-31,58,39,c=>{
    const metal=grad(c,0,-17,0,7,[[0,'#74618a'],[.28,'#3d2e57'],[.65,'#1c142c'],[1,'#100a1d']]);
    const bright=white?'#ffffff':pink, cool=white?'#ffffff':cyan;
    // Swept-back aerials, built from tapered metal and lit glass.
    for(const [d,col] of [
      ['M -5 -12 Q -7 -20 -13 -22 L -19 -28 Q -17 -17 -11 -12 Z',mix(cool,'#28193a',.35)],
      ['M -12 -11 Q -15 -19 -22 -22 L -25 -26 Q -25 -18 -18 -12 Z',cool],
    ] as const){
      fill(c,d,white?'#ffffff':metal);stroke(c,d,INK,1.15);stroke(c,d,col,.72);
    }
    tube(c,'M -9 -13 Q -12 -20 -19 -26',cool,.8);
    tube(c,'M -16 -12 Q -19 -20 -25 -25',cool,.65);
    dot(c,-19,-27,1.65,cool);dot(c,-19.3,-27.4,.6,'#ffffff');
    dot(c,-25,-25,1.3,bright);
    // Three layered cheek fins replace rectangular protrusions.
    for(let i=0;i<3;i++){
      const y=-10+i*5;
      const d='M -18 '+(y-2.8)+' Q -24 '+(y-4.4)+' -29 '+(y-1.4)+' Q -24 '+(y+1.2)+' -19 '+(y+4)+' Z';
      fill(c,d,white?'#ffffff':metal);stroke(c,d,INK,1.0);
      stroke(c,'M -28 '+(y-1.4)+' L -23 '+(y-1.2)+' L -19 '+(y+1.2),bright,.8);
    }
    fill(c,HEAD,white?'#ffffff':metal);stroke(c,HEAD,INK,1.6);
    if(white){stroke(c,HEAD,'#fff4fa',.9);return;}
    // A real faceted cranial shell: separate curved plates, bevels and screws.
    fill(c,'M -20 -7 Q -16 -14 -9 -14 Q -1 -15 6 -10 L 1 -7 L -5 -8 L -14 -5 Z',
      grad(c,0,-15,0,-5,[[0,'#a087ad'],[.4,'#59466f'],[1,'#302242']]));
    fill(c,'M 6 -10 L 13 -7 L 20 -4 L 20 -1 L 10 -2 L 6 -5 Z',
      grad(c,6,-10,18,1,[[0,'#78658d'],[.45,'#403255'],[1,'#21182f']]));
    fill(c,'M -20 -4 L -11 -6 L -5 -4 L -7 3 L -12 4 L -19 0 Z','#171027');
    stroke(c,'M -19 -4 L -11 -5.8 L -5 -4 M -12 3 L -17 .4','#7a638e',.65);
    for(let i=0;i<3;i++){
      const x=-17+i*3.2;
      fill(c,'M '+x+' -2.8 l 2.3 -.8 l 1.1 1.9 l -2.3 1.3 Z','#3b294e');
      stroke(c,'M '+x+' -2.8 l 2.3 -.8',cool,.52);
    }
    for(const [x,y] of [[-18,-4],[-7,-4],[-14,2],[12,-5],[18,-2]]) {
      dot(c,x!,y!,.75,'#090613');dot(c,x!-.18,y!-.18,.32,'#a899ba');
    }
    stroke(c,'M -20 -7 Q -14 -14 -9 -14 Q -2 -15 6 -10 L 13 -7 L 20 -4',bright,1.15);
    stroke(c,'M -20 -7 Q -14 -14 -9 -14 Q -2 -15 6 -10 L 13 -7 L 20 -4',mix(bright,'#ffffff',.7),.34);
    tube(c,'M -14 -4 L -10 -3 L -12 -.7 L -8 0',cool,.75);
    stroke(c,'M -4 -10 Q 1 -12 9 -7',cool,1.1);
    stroke(c,'M 14 -4 L 17.3 -3.7',cool,1.1);
    // Narrow, expressive mechanical dragon eye; the same weak-point anchor.
    fill(c,'M -1 -7 Q 3 -10 11 -6 Q 8 -.6 2 -2 Z','#060411');
    stroke(c,'M -1 -7 Q 3 -10 11 -6','#9975a0',.9);
    if(stun){
      stroke(c,'M 2.7 -7 L 7.7 -2.8 M 7.7 -7 L 2.7 -2.8','#ffd23f',1.15);
    }else{
      fill(c,'M .8 -6.7 Q 5 -8.8 9.1 -5.8 Q 6.6 -2.4 2.6 -3 Z',
        grad(c,0,-8,0,-2,[[0,'#fffbd4'],[.45,'#ffd23f'],[1,'#f37336']]));
      fill(c,'M 5.4 -7.6 L 6.8 -5.4 L 5.4 -3.1 L 4.7 -5.4 Z','#15081a');
      dot(c,3.2,-6.6,.72,'#ffffff');
    }
    stroke(c,'M -4 2.9 Q 4 3.8 18 2.7',bright,.75);
    // Upper fangs are tapered rather than square light pixels.
    for(let i=0;i<6;i++){
      const x=-8+i*4.8, h=i===5?4.5:2.6;
      fill(c,'M '+x+' 3.1 l 2.5 -.1 l -1.1 '+h+' Z','#fff1d7');
      stroke(c,'M '+x+' 3.1 l 1.4 '+(h-.4),'#a994ac',.42);
    }
  }),8);
}
const jaws=new Map<string,Sprite>();
function jaw(pink:string,white:boolean):Sprite {
  return cached(jaws,pink+':'+white,()=>bake(-20,0,42,15,c=>{
    fill(c,JAW,white?'#ffffff':grad(c,0,3,0,12,[[0,'#756188'],[.45,'#3a294e'],[1,'#160d26']]));
    stroke(c,JAW,INK,1.5);
    stroke(c,'M -15 6 Q -10 10 1 10 L 15 7',white?'#ffffff':pink,1.1);
    if(white)return;
    stroke(c,'M -12 7 Q -6 9 6 8.5','#c6accb',.48);
    for(let i=0;i<6;i++){
      const x=-8+i*4.3;
      fill(c,'M '+x+' 5.8 l 2.4 -.1 l -1.3 -3.1 Z','#f4e1ce');
    }
    dot(c,-13.5,6.5,1.1,'#110919');dot(c,-13.7,6.2,.45,'#b7a3bd');
  }),4);
}
export function drawSerpentHead(c:C,x:number,y:number,f:number,pink:string,cyan:string,open:number,t:number,stun:boolean,white:boolean,charge:boolean):void {
  c.save();c.translate(x,y);c.scale(f,1);
  // Moving cables/whiskers keep the original head anchor and fit its old silhouette.
  for(const side of [-1,1]){
    const wave=Math.sin(t*.13+side)*2.2;
    const d='M 16 '+(2+side)+' Q 3 '+(8+open*.55+side*2)+' -8 '+(13+wave)+' Q -13 '+(15+wave)+' -19 '+(14+wave+side);
    tube(c,d,white?'#ffffff':cyan,.65);
  }
  fill(c,'M -16 2 Q 1 4 18 3 L 15 '+(6+open)+' Q 0 '+(11+open)+' -15 '+(5+open)+' Z',
    white?'#ffffff':grad(c,0,1,0,10+open,[[0,'#120518'],[.65,charge?'#9b432c':'#582045'],[1,'#120518']]));
  put(c,jaw(pink,white),0,open);
  put(c,skull(pink,cyan,stun,white));
  c.restore();
}

const signs=new Map<string,Sprite>();
function signArt(letter:string,color:string,on:boolean,white:boolean,broken:boolean):Sprite {
  const key=[letter,color,+on,+white,+broken].join(':');
  return cached(signs,key,()=>bake(-12,-12,24,24,c=>{
    const col=white?'#ffffff':on?color:'#624368';
    fill(c,PLATE,white?'#ffffff':grad(c,-8,-9,8,9,[[0,'#827294'],[.30,'#3e2e53'],[.70,'#20152f'],[1,'#0c091b']]));
    stroke(c,PLATE,INK,1.45);stroke(c,PLATE,col,.95);
    if(white)return;
    fill(c,GLASS,grad(c,-7,-7,7,7,[[0,'#3a2551'],[.36,'#1d1232'],[1,'#0b081a']]));
    stroke(c,GLASS,'#83729c',.45);
    fill(c,'M -6.5 -5.1 L -4.8 -6.5 L 5 -6.5 L 6.6 -5 L -6.5 0 Z','#302040');
    stroke(c,'M -8.7 -6.1 L -6.1 -8.7 L 6.1 -8.7',mix(col,'#ffffff',.62),.42);
    for(const [x,y] of [[-6,-6],[6,-6],[-6,6],[6,6]]){
      dot(c,x!,y!,.68,'#090715');dot(c,x!-.15,y!-.2,.28,'#b6a7c8');
    }
    const glyph=GLYPHS[letter];
    if(glyph){stroke(c,glyph,mix(col,'#0b081a',.55),2.05);stroke(c,glyph,col,1.13);
      if(on)stroke(c,glyph,mix(col,'#ffffff',.76),.40);}
    if(broken){
      stroke(c,'M 6.6 -4.5 L 3.1 -1.5 L 5.8 .6 L 2.5 4.3 M 3.1 -1.5 L .3 -2.6','#a99dbb',.53);
      stroke(c,'M 6.6 -4 L 3.5 -1.1 L 6.1 .9','#100b20',.40);
    }
  }),112);
}
export function drawSerpentSign(c:C,x:number,y:number,size:number,letter:string,color:string,on:boolean,white:boolean,broken:boolean):void {
  c.save();c.translate(x,y);c.scale(size/19,size/19);
  // Crest fin and connector follow the sign, not its underlying hit area.
  fill(c,'M -4 -8 L -2.6 -12.8 L 0 -15 L 3.6 -10.1 L 4 -8 Z',white?'#ffffff':'#39294e');
  stroke(c,'M -4 -8 L -2.6 -12.8 L 0 -15 L 3.6 -10.1 L 4 -8',INK,1.1);
  stroke(c,'M -2.6 -12.8 L 0 -15 L 3.6 -10.1',white?'#ffffff':on?color:'#634368',.85);
  fill(c,'M -2 9 L 2 9 L 1.6 11 L -1.6 11 Z',white?'#ffffff':'#655475');
  put(c,signArt(letter,color,on,white,broken));c.restore();
}
export function drawSerpentClaws(c:C,x:number,y:number,size:number,color:string,t:number,index:number,white:boolean):void {
  c.save();c.translate(x,y);
  for(const k of [-1,1]){
    const lx=k*4,sw=Math.sin(t*.12+index+k)*2.2;
    const d='M '+lx+' '+(size/2-1)+' Q '+(lx+k*2)+' '+(size/2+3)+' '+(lx+sw)+' '+(size/2+6);
    tube(c,d,white?'#ffffff':color,1.4);
    for(let j=-1;j<=1;j++){
      const u=lx+sw+j*2;
      fill(c,'M '+(lx+sw)+' '+(size/2+5)+' Q '+u+' '+(size/2+5.8)+' '+(u+.6)+' '+(size/2+8)+' L '+(u-1.2)+' '+(size/2+7)+' Z',white?'#ffffff':'#fff2d8');
    }
  }
  c.restore();
}
const emission=new Map<string,Sprite>();
export function drawSerpentSignGlow(c:C,x:number,y:number,size:number,col:string):void {
  const s=cached(emission,col,()=>bake(-24,-24,48,48,k=>{
    const g=k.createRadialGradient(0,0,2,0,0,22);
    g.addColorStop(0,mix(col,'#ffffff',.35));g.addColorStop(.28,col);
    g.addColorStop(1,'rgba(0,0,0,0)');
    k.globalAlpha=.26;k.fillStyle=g;k.fillRect(-24,-24,48,48);
    k.globalAlpha=.7;stroke(k,PLATE,col,1.1);
    k.globalAlpha=.54;stroke(k,PLATE,mix(col,'#ffffff',.6),.38);
  }),8);
  c.save();c.translate(x,y);c.scale(size/19,size/19);put(c,s);c.restore();
}
export function drawSerpentHeadGlow(c:C,x:number,y:number,f:number,pink:string,cyan:string,white:boolean):void {
  c.save();c.translate(x,y);c.scale(f,1);
  c.globalAlpha=white?.12:.58;
  stroke(c,'M -20 -7 Q -14 -14 -9 -14 Q -2 -15 6 -10 L 13 -7 L 20 -4',mix(pink,'#ffffff',.6),.7);
  stroke(c,'M -14 -4 L -10 -3 L -12 -.7 L -8 0',cyan,.65);
  stroke(c,'M -4 -10 Q 1 -12 9 -7',cyan,.7);
  c.restore();
}
