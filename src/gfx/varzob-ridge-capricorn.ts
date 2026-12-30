import {line} from './bossfx';
type C=CanvasRenderingContext2D;
export type RidgeCapricornPhase='idle'|'scratch'|'charge'|'stagger'|'open'|'recover'|'defeat';
const INK='#302b2d',DARK='#48413d',FUR='#675b50',MID='#857566',PALE='#b7a78b',HORN='#c2b8a0',HORN_SHADE='#797463';
const DUST='#9a8974',WOOD='#826e54',CORD='#b8a180';
function ink(c:C,col:string,x:number,y:number,w:number,h=1):void{if(w>0&&h>0){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1):void{c.fillStyle=col;line(c,x,y,u,v,w);}
type Pt=readonly[number,number];
/** Procedural ibex silhouette constrained to the actual native body.
 * Distinct postures, articulated cloven hooves and long recurved horns
 * follow the real combat phase; no animation changes collision. */
export function ridgeCapricornFrame(c:C,x:number,y:number,w:number,h:number,phase:RidgeCapricornPhase,facing:1|-1,tick:number,hurt:boolean):void{
 if(![x,y,w,h,tick].every(Number.isFinite)||w<=0||h<=0)return;
 const ox=Math.round(x),oy=Math.round(y),W=Math.round(w),H=Math.round(h),d=facing===-1?-1:1;
 const p=(u:number,v:number)=>[Math.round(u*(W-1)/63),Math.round(v*(H-1)/47)] as const;
 const pix=(u:number,v:number,col:string)=>{
  if(u<0||v<0||u>=W||v>=H)return;ink(c,col,ox+(d===1?u:W-1-u),oy+v,1);
 };
 const seg=(a:Pt,b:Pt,col:string,width=1)=>{
  const [ax,ay]=p(...a),[bx,by]=p(...b),n=Math.max(Math.abs(bx-ax),Math.abs(by-ay),1),r=Math.max(0,Math.round(width*W/64/2));
  for(let i=0;i<=n;i++){
   const u=Math.round(ax+(bx-ax)*i/n),v=Math.round(ay+(by-ay)*i/n);
   for(let j=-r;j<=r;j++)for(let k=-r;k<=r;k++)pix(u+j,v+k,col);
  }
 };
 const poly=(pts:readonly Pt[],col:string)=>{
  const m=pts.map(([u,v])=>p(u,v));const ymin=Math.min(...m.map(a=>a[1])),ymax=Math.max(...m.map(a=>a[1]));
  for(let v=ymin;v<=ymax;v++){
   const intersections:number[]=[];for(let i=0;i<m.length;i++){
    const a=m[i]!,b=m[(i+1)%m.length]!;
    if((a[1]<=v&&b[1]>v)||(b[1]<=v&&a[1]>v))intersections.push(a[0]+(v-a[1])*(b[0]-a[0])/(b[1]-a[1]));
   }
   intersections.sort((a,b)=>a-b);
   for(let i=0;i+1<intersections.length;i+=2)for(let u=Math.ceil(intersections[i]!);u<=Math.floor(intersections[i+1]!);u++)pix(u,v,col);
  }
 };
 const charge=phase==='charge',scratch=phase==='scratch',down=phase==='stagger'||phase==='open',dead=phase==='defeat';
 const sink=dead?15:down?8:charge?3:0,head=dead?14:down?10:charge?7:scratch?4:0;
 const walk=Math.floor(tick/5)%2===0?1:-1;
 const leg=(hip:Pt,knee:Pt,foot:Pt,back=false)=>{
  seg(hip,knee,INK,7);seg(knee,foot,INK,6);seg(hip,knee,back?DARK:MID,4);seg(knee,foot,back?DARK:FUR,3);
  seg([foot[0]-2,47],[foot[0]+2,47],INK,3);
 };
 const rear=dead?[[17,40],[28,45],[6,43],[37,46]]:down?[[12,40],[24,44],[36,42],[50,44]]:charge?[[11-4*walk,42],[20+6*walk,40],[38-5*walk,41],[52+4*walk,42]]:[[14,39],[21,40],[39,39],[47,40]];
 leg([16,27+sink],[rear[0]![0]!,rear[0]![1]!],[dead?24:rear[0]![0]!-3,47],true);
 leg([39,29+sink],[rear[1]![0]!,rear[1]![1]!],[dead?35:rear[1]![0]!+2,47],true);
 // Humped shoulder and ragged belly, layered dark underfur.
 poly([[5,23+sink],[10,17+sink],[21,14+sink],[34,15+sink],[44,18+sink],[48,25+sink],[44,34+sink],[30,37+sink],[15,34+sink],[6,29+sink]],INK);
 poly([[7,22+sink],[15,17+sink],[29,16+sink],[39,19+sink],[44,24+sink],[40,31+sink],[29,34+sink],[15,31+sink],[8,28+sink]],hurt?'#8e6b57':FUR);
 poly([[10,20+sink],[19,17+sink],[29,18+sink],[40,21+sink],[38,25+sink],[27,25+sink],[15,27+sink]],MID);
 poly([[14,30+sink],[22,32+sink],[34,34+sink],[43,28+sink],[39,35+sink],[25,37+sink]],DARK);
 for(let i=0;i<7;i++){const u=9+i*5,v=24+sink+(i*3)%5;seg([u,v],[u+3,v+2],i%2?DARK:MID);}
 // Distinct forward neck, head and dark muzzle.
 poly([[37,22+sink],[45,13+head],[53,14+head],[57,24+head],[61,27+head],[58,33+head],[48,31+head],[43,29+sink]],INK);
 poly([[40,22+sink],[46,16+head],[53,16+head],[55,24+head],[58,27+head],[55,30+head],[47,28+head]],MID);
 poly([[54,26+head],[61,27+head],[58,33+head],[53,31+head]],DARK);
 seg([49,20+head],[51,20+head],INK,2);seg([51,20+head],[52,20+head],PALE);
 // Ears and two long curved ridged ibex horns sweep back over the skull.
 poly([[46,15+head],[39,11+head],[44,19+head]],INK);seg([42,14+head],[46,16+head],FUR,3);
 const horn=(off:number,col:string)=>{
  const pts:Pt[]=[[50-off,15+head],[49-off,9+head],[45-off,4+head],[39-off,1+head],[32-off,2+head],[28-off,7+head],[30-off,11+head]];
  for(let i=1;i<pts.length;i++){seg(pts[i-1]!,pts[i]!,INK,7);seg(pts[i-1]!,pts[i]!,col,4);}
  for(let i=1;i<pts.length-1;i++){const [a,b]=pts[i]!;seg([a-1,b+1],[a+2,b-1],HORN_SHADE,2);}
 };
 horn(4,HORN_SHADE);horn(0,HORN);
 // Foreground planted legs; scratching lifts one forehoof, a
 // charge stretches them, vulnerability folds the knee.
 const nearRear:Pt=[rear[2]![0]!,rear[2]![1]!],nearFront:Pt=[rear[3]![0]!,rear[3]![1]!];
 leg([24,30+sink],nearRear,[dead?40:nearRear[0]-2,47]);
 if(scratch&&!dead){seg([44,29+sink],[49,38],INK,6);seg([49,38],[55,39+walk],FUR,4);seg([53,40+walk],[58,40+walk],INK,3);}
 else leg([43,30+sink],nearFront,[dead?48:nearFront[0]+2,47]);
 if(phase==='open'){seg([38,25+sink],[43,29+sink],PALE,3);seg([41,25+sink],[44,26+sink],DUST,2);}
 if(dead){seg([47,39],[58,43],DARK,3);}
}
/** Actual locked charge path only. Broken short chevrons rise above
 * grass, no damage strip or fake floor. Distinct in muted Low. */
export function ridgeChargeCueFrame(c:C,leftX:number,floorY:number,rightX:number,facing:1|-1,phase:RidgeCapricornPhase,progress:number):void{
 if((phase!=='scratch'&&phase!=='charge')||![leftX,floorY,rightX,progress].every(Number.isFinite))return;
 const l=Math.min(leftX,rightX),r=Math.max(leftX,rightX),v=Math.round(floorY),d=facing===-1?-1:1,q=Math.max(0,Math.min(1,progress));
 for(let x=l+6;x<=r-6;x+=20){
  const u=Math.round(x),s=d===1?1:-1;
  stroke(c,INK,u-s*4,v-13,u+s*3,v-9,3);stroke(c,INK,u+s*3,v-9,u-s*4,v-5,3);
  stroke(c,q>.7?PALE:DUST,u-s*4,v-12,u+s*2,v-9,2);stroke(c,q>.7?PALE:DUST,u+s*2,v-9,u-s*4,v-6,2);
 }
}
/** Grounded local craft belt only genuine earned unclaimed. */
export function ridgeBeltFrame(c:C,cx:number,floorY:number,earned:boolean,claimed:boolean):void{
 if(!earned||claimed||![cx,floorY].every(Number.isFinite))return;
 const x=Math.round(cx),v=Math.round(floorY)-22;
 for(let j=-8;j<=8;j++){
  const w=Math.round(Math.sqrt(Math.max(0,1-(j/8)**2))*13);
  ink(c,INK,x-w,v+j,2*w+1);if(w>1)ink(c,WOOD,x-w+1,v+j,2*w-1);
  if(w>5&&Math.abs(j)<4)ink(c,INK,x-w+4,v+j,2*w-7);
  if(w>4&&j<0)ink(c,CORD,x-w+2,v+j,2*w-3);
 }
 ink(c,INK,x+7,v-4,8,8);ink(c,PALE,x+8,v-3,6,6);ink(c,WOOD,x+10,v-1,2,2);
}
