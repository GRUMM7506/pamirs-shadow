import {line} from './bossfx';
type C=CanvasRenderingContext2D;
type Pt=readonly[number,number];
export type ShiftGulPhase='idle'|'tell'|'fall'|'open'|'recover'|'defeat';
export type ShiftGulTier='upper'|'lower';
const INK='#272437',DARK='#443d54',SLATE='#615b72',STONE='#847b91',EDGE='#a9a0af',COPPER='#ad8b69',TEAL='#9abdc0',PALE='#d7c5a6',CRACK='#d1e0d5';
function ink(c:C,col:string,x:number,y:number,w:number,h=1):void{if(w<=0||h<=0)return;c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1):void{c.fillStyle=col;line(c,x,y,u,v,w);}
/** The layered standing rock silhouette occupies the actual stationary
 * actor body. All armor movement is a pose of the real phase. The dark
 * bell-shaped hollow only exposes its pale interior during actual open. */
export function shiftGulFrame(c:C,x:number,y:number,w:number,h:number,phase:ShiftGulPhase,tier:ShiftGulTier,tick:number,hurt:boolean):void{
 if(![x,y,w,h,tick].every(Number.isFinite)||w<8||h<8)return;
 x=Math.round(x);y=Math.round(y);w=Math.round(w);h=Math.round(h);
 const X=(n:number)=>Math.round(n*(w-1)/35),Y=(n:number)=>Math.round(n*(h-1)/63);
 const dot=(u:number,v:number,col:string,dx=1,dy=1)=>{const a=Math.max(0,u),b=Math.max(0,v),r=Math.min(w,u+dx),s=Math.min(h,v+dy);if(r>a&&s>b)ink(c,col,x+a,y+b,r-a,s-b);};
 const poly=(points:readonly Pt[],col:string)=>{
  const m=points.map(([u,v])=>[X(u),Y(v)] as const),lo=Math.max(0,Math.min(...m.map(q=>q[1]))),hi=Math.min(h-1,Math.max(...m.map(q=>q[1])));
  for(let v=lo;v<=hi;v++){const cross:number[]=[];for(let i=0;i<m.length;i++){const a=m[i]!,b=m[(i+1)%m.length]!;if((a[1]<=v&&b[1]>v)||(b[1]<=v&&a[1]>v))cross.push(a[0]+(v-a[1])*(b[0]-a[0])/(b[1]-a[1]));}
   cross.sort((a,b)=>a-b);for(let i=0;i+1<cross.length;i+=2){const l=Math.ceil(cross[i]!),r=Math.floor(cross[i+1]!);dot(l,v,col,r-l+1);}}
 };
 const seg=(a:Pt,b:Pt,col:string,thick=1)=>{const ax=X(a[0]),ay=Y(a[1]),bx=X(b[0]),by=Y(b[1]),n=Math.max(1,Math.abs(bx-ax),Math.abs(by-ay)),width=Math.max(1,Math.round(thick*w/36));
  for(let i=0;i<=n;i++)dot(Math.round(ax+(bx-ax)*i/n),Math.round(ay+(by-ay)*i/n),col,width,width);};
 const rect=(u:number,v:number,a:number,b:number,col:string)=>dot(X(u),Y(v),col,Math.max(1,X(u+a)-X(u)),Math.max(1,Y(v+b)-Y(v)));
 if(phase==='defeat'){
  poly([[0,57],[5,50],[10,52],[14,43],[21,45],[27,51],[33,52],[35,58],[35,63],[0,63]],INK);
  poly([[1,58],[6,52],[11,54],[14,46],[20,47],[24,52],[32,54],[34,59],[31,62],[2,62]],DARK);
  poly([[7,53],[14,46],[20,47],[22,52],[17,56],[11,55]],SLATE);seg([14,47],[16,51],EDGE);seg([3,59],[11,58],COPPER);seg([23,55],[30,58],STONE);rect(1,62,33,1,INK);dot(X(1),h-1,INK,Math.max(1,X(34)-X(1)));return;
 }
 const opened=phase==='open',telling=phase==='tell',falling=phase==='fall',recovering=phase==='recover',lower=telling&&tier==='lower',upper=telling&&tier==='upper';
 const slump=opened?3:lower?3:falling?2:recovering?1:0,shift=telling?(Math.floor(tick/9)%2):0;
 // Articulated lower blocks and massive grounded feet.
 poly([[8,36],[16,35],[18,49],[16,58],[17,63],[5,63],[4,59],[8,54]],INK);
 poly([[9,39],[14,38],[15,49],[13,57],[15,60],[6,61],[7,56],[10,52]],DARK);
 poly([[19,35],[27,36],[27,48],[31,56],[34,59],[33,63],[19,63],[18,58],[21,54]],INK);
 poly([[21,39],[25,39],[25,50],[28,56],[31,59],[30,61],[21,61],[21,57],[23,52]],SLATE);
 seg([9,43],[13,46],EDGE);seg([23,45],[27,49],STONE);seg([9,48],[11,53],INK);seg([25,52],[23,56],INK);rect(4,62,13,1,INK);rect(19,62,15,1,INK);dot(X(4),h-1,INK,Math.max(1,X(17)-X(4)));dot(X(19),h-1,INK,Math.max(1,X(34)-X(19)));
 // Layered core torso: hollow resonance chamber framed by broken slate.
 poly([[5,16+slump],[9,9+slump],[26,10+slump],[31,20+slump],[29,37+slump],[24,44+slump],[10,43+slump],[5,33+slump]],INK);
 poly([[7,18+slump],[11,12+slump],[25,12+slump],[28,20+slump],[27,35+slump],[23,41+slump],[12,40+slump],[8,32+slump]],hurt?'#907d8b':SLATE);
 poly([[8,18+slump],[13,13+slump],[24,13+slump],[27,18+slump],[23,22+slump],[13,22+slump]],STONE);
 poly([[9,25+slump],[13,20+slump],[23,20+slump],[27,26+slump],[25,36+slump],[21,40+slump],[14,39+slump],[11,35+slump]],INK);
 if(opened){
  poly([[14,22+slump],[22,22+slump],[25,28+slump],[23,36+slump],[18,39+slump],[13,34+slump],[12,28+slump]],DARK);
  poly([[16,24+slump],[20,23+slump],[22,28+slump],[20,35+slump],[17,36+slump],[14,29+slump]],TEAL);
  seg([17,24+slump],[16,29+slump],CRACK,2);seg([16,29+slump],[19,33+slump],CRACK);seg([19,33+slump],[20,36+slump],PALE);
  // Actual parted chest plates leave the central strike opening legible.
  seg([10,26+slump],[8,34+slump],EDGE,2);seg([26,25+slump],[28,34+slump],EDGE,2);
 }else{
  poly([[11,24+slump],[17,20+slump],[24,24+slump],[24,35+slump],[20,37+slump],[13,35+slump]],DARK);
  seg([14,24+slump],[21,24+slump],STONE);seg([18,24+slump],[16,29+slump],INK,2);seg([16,29+slump],[20,33+slump],INK,2);seg([20,33+slump],[19,36+slump],SLATE);
 }
 // Weathered mine clamps across shoulders; two actual arm pose variants.
 const leftY=upper?1+shift:lower?19:falling?13:recovering?12:10,rightY=upper?7+shift:lower?19:falling?10:recovering?13:12;
 poly([[0,leftY+7],[3,leftY],[9,leftY+1],[12,leftY+7],[10,leftY+17],[8,leftY+24],[2,leftY+21],[0,leftY+15]],INK);
 poly([[2,leftY+7],[4,leftY+2],[8,leftY+3],[10,leftY+8],[8,leftY+15],[6,leftY+21],[3,leftY+19]],STONE);
 poly([[24,rightY+5],[28,rightY],[33,rightY+4],[35,rightY+11],[34,rightY+21],[30,rightY+25],[26,rightY+20]],INK);
 poly([[26,rightY+6],[29,rightY+2],[32,rightY+6],[34,rightY+11],[32,rightY+21],[29,rightY+22],[27,rightY+17]],SLATE);
 seg([3,leftY+7],[8,leftY+6],COPPER,2);seg([27,rightY+7],[33,rightY+9],COPPER,2);rect(4,leftY+8,2,2,PALE);rect(30,rightY+10,2,2,PALE);
 seg([3,leftY+14],[6,leftY+17],DARK);seg([30,rightY+14],[32,rightY+18],DARK);seg([6,leftY+3],[7,leftY+6],EDGE);
 // Small angular head: no glowing eyes or cartoon horns. Hollow visor.
 const head=opened?3:lower?2:recovering?1:0;poly([[10,3+head],[13,0+head],[21,1+head],[25,5+head],[25,13+head],[20,17+head],[12,15+head],[9,10+head]],INK);
 poly([[12,4+head],[14,2+head],[20,3+head],[23,6+head],[22,11+head],[19,14+head],[13,12+head]],STONE);
 poly([[12,8+head],[22,7+head],[22,11+head],[18,13+head],[13,12+head]],DARK);seg([14,9+head],[20,9+head],INK,2);
 seg([14,3+head],[19,3+head],EDGE);seg([19,4+head],[17,6+head],SLATE);
}
/** Actual warned tier only. Visible broken stress marks over true
 * support, no filled strip, damage surface or particle/audio dependence. */
export function shiftGulCueFrame(c:C,leftX:number,floorY:number,width:number,tier:ShiftGulTier,phase:ShiftGulPhase,progress:number):void{
 if((phase!=='tell'&&phase!=='fall')||![leftX,floorY,width,progress].every(Number.isFinite)||width<12)return;
 const x=Math.round(leftX),v=Math.round(floorY),w=Math.round(width),late=phase==='fall'||progress>.68,col=late?PALE:COPPER;
 for(let u=x+9;u<x+w-8;u+=23){
  if(tier==='upper'){
   stroke(c,INK,u-6,v-14,u,v-8,3);stroke(c,INK,u,v-8,u+5,v-13,3);
   stroke(c,col,u-5,v-13,u,v-9,2);stroke(c,col,u,v-9,u+4,v-13,2);
   ink(c,EDGE,u-1,v-6,3);
  }else{
   stroke(c,INK,u-5,v-5,u-1,v-14,3);stroke(c,INK,u-1,v-14,u+4,v-5,3);
   stroke(c,col,u-4,v-6,u-1,v-12,2);stroke(c,col,u-1,v-12,u+3,v-6,2);
   ink(c,EDGE,u-1,v-3,3);
  }
 }
}
/** Exactly one genuine rockfall collision box; no independent dust actor
 * or fake falling hazard. Angular edges reach within its true rectangle. */
export function shiftGulRockFrame(c:C,x:number,y:number,w:number,h:number):void{
 if(![x,y,w,h].every(Number.isFinite)||w<3||h<3)return;x=Math.round(x);y=Math.round(y);w=Math.round(w);h=Math.round(h);
 for(let j=0;j<h;j++){const edge=j<2||j>=h-2?Math.max(1,Math.floor(w*.18)):0,l=j===0?edge+1:edge,r=w-edge;
  ink(c,INK,x+l,y+j,r-l);if(r-l>2)ink(c,j<h/3?STONE:j<h*2/3?SLATE:DARK,x+l+1,y+j,r-l-2);}
 const u=x+Math.floor(w*.45);stroke(c,EDGE,u-1,y+2,u+Math.max(1,Math.floor(w/6)),y+Math.floor(h*.35));stroke(c,INK,u,y+Math.floor(h*.55),u+1,y+Math.floor(h*.8));
}
/** Compact shift lamp, one common silhouette used by world and Summary.
 * Native size 16×18; optional scale is purely pixel rendering scale. */
export function shiftLanternIcon(c:C,cx:number,cy:number,scale=1):void{
 if(![cx,cy,scale].every(Number.isFinite)||scale<=0||scale>4)return;
 const x=Math.round(cx-8*scale),y=Math.round(cy-9*scale);
 const r=(u:number,v:number,w:number,h:number,col:string)=>ink(c,col,x+Math.round(u*scale),y+Math.round(v*scale),Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale)));
 r(5,0,6,1,INK);r(4,1,1,4,COPPER);r(11,1,1,4,COPPER);r(5,1,6,1,PALE);r(6,3,4,2,INK);
 r(3,5,10,2,INK);r(2,7,12,2,COPPER);r(3,6,10,1,PALE);r(2,9,12,6,INK);r(4,9,8,6,TEAL);r(5,10,2,4,'#d0e0d7');
 r(7,9,2,6,SLATE);r(12,9,1,6,COPPER);r(2,15,12,2,COPPER);r(1,17,14,1,INK);
 // Two struck workshop notches in the bronze rim.
 r(5,7,1,2,INK);r(10,7,1,2,INK);
}
export function shiftLanternFrame(c:C,cx:number,floorY:number,available:boolean,claimed:boolean):void{
 if(!available||claimed||![cx,floorY].every(Number.isFinite))return;
 shiftLanternIcon(c,cx,floorY-22);
}
