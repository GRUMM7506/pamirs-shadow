import {line} from './bossfx';

export type TrackSledPhase='idle'|'outbound'|'window'|'returning'|'ready'|'open'|'miss';
const DARK='#30313f', WOOD='#69555a', HEMP='#b09b83', SNOW='#c4d4dc',
  IRON='#46596a', STEEL='#92a6b5', RED='#a4615e', OCHRE='#d0ae82';
function ink(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h=1):void{
  if(w>0&&h>0){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
}
function stroke(c:CanvasRenderingContext2D,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}
/** Actual moving one-way sled floor: width, position and direction
 * supplied by native actor. Curved steel runners, wooden slats and
 * lashings hang below the same true contact, never a second deck. */
export function trackSledFrame(c:CanvasRenderingContext2D,leftX:number,floorY:number,width:number,
  phase:TrackSledPhase,direction:1|-1,progress:number):void{
  if(![leftX,floorY,width,progress].every(Number.isFinite)||width<16||width>128)return;
  const a=Math.round(leftX),b=Math.round(leftX+width),v=Math.round(floorY),d=direction===-1?-1:1,u=Math.round((a+b)/2);
  ink(c,DARK,a,v,b-a,7);ink(c,WOOD,a+1,v,b-a-2,5);ink(c,SNOW,a+1,v,b-a-2,2);
  for(let x=a+4;x<b-3;x+=8){ink(c,DARK,x,v+3,1,3);ink(c,HEMP,x+1,v+2,Math.min(4,b-x-2),1);}
  for(const x of [a+7,b-8]){
    ink(c,DARK,x-3,v+5,7,14);ink(c,IRON,x-2,v+6,5,12);ink(c,STEEL,x-1,v+7,1,9);
    stroke(c,DARK,x,v+7,x+(x<u?9:-9),v+16,3);
    stroke(c,WOOD,x,v+7,x+(x<u?9:-9),v+16);
  }
  // Curved runners end upturned within actual board width.
  for(const q of [-1,1]){
    const x=q<0?a+1:b-2,z=q<0?a+7:b-8;
    stroke(c,DARK,x,v+10,z,v+18,4);stroke(c,IRON,x,v+10,z,v+18,2);
    stroke(c,STEEL,x,v+10,z,v+18);
  }
  ink(c,DARK,a+6,v+17,b-a-12,5);ink(c,IRON,a+7,v+18,b-a-14,3);ink(c,STEEL,a+8,v+18,b-a-16);
  // Small actual draw-ring and cloth near the pulling end. Warning
  // lowers the folded pennant into a different shape, not a strobe.
  const q=d>0?b-7:a+6;
  ink(c,DARK,q-3,v-11,6,12);ink(c,IRON,q-2,v-10,4,10);ink(c,STEEL,q-1,v-9,1,8);
  const folded=phase==='window'||phase==='returning'||phase==='miss';
  const t=Math.min(1,Math.max(0,progress));
  for(let k=0;k<11;k++){
    const x=q-d*k,y=v-11+(folded?Math.round(k*.8):Math.round(Math.sin(k*.7+t*4)*2));
    const h=Math.max(2,5-Math.floor(k/4));
    ink(c,DARK,x,y,1,h+2);ink(c,folded?OCHRE:RED,x,y+1,1,h);
    if(k===1||k===5)ink(c,SNOW,x,y+1,1,2);
  }
  // A real woven release tab is riveted under the middle of the
  // same moving deck. The upper pennant can be hidden by the hero or
  // the minimap. This lower tab stays inside the runner silhouette.
  // It opens ONLY during the actual launch window; the returning
  // sled folds it closed again. Shape and colour both distinguish it.
  if(width>=24){
    ink(c,DARK,u-6,v+4,13,4);ink(c,STEEL,u-5,v+5,11,2);
    if(phase==='window'){
      ink(c,DARK,u-10,v+7,21,7);ink(c,OCHRE,u-9,v+8,19,5);ink(c,SNOW,u-8,v+8,17);
      for(const dx of [-7,4]){
        ink(c,DARK,u+dx-1,v+13,6,5);ink(c,OCHRE,u+dx,v+13,4,4);
        ink(c,SNOW,u+dx,v+13,4);
      }
      ink(c,DARK,u-2,v+9,5,3);
    }else if(phase==='returning'||phase==='miss'){
      ink(c,DARK,u-4,v+7,9,10);ink(c,RED,u-3,v+8,7,8);
      ink(c,HEMP,u-2,v+9,5,2);
    }else{
      ink(c,DARK,u-8,v+7,17,6);ink(c,RED,u-7,v+8,15,4);
      ink(c,HEMP,u-6,v+8,13);
    }
  }
  // Actual runner motion lifts a few coarse grains backward. The
  // trail reverses only with actual direction and stops at rest.
  if(phase==='outbound'||phase==='window'||phase==='returning'){
    const tail=d>0?a+5:b-6;
    for(let k=0;k<5;k++){
      const shift=(t*10+k*4)%12,xx=tail-d*(shift+1),yy=v+15-Math.floor(shift*.37)+(k%2);
      ink(c,k%2===0?SNOW:STEEL,xx,yy,k%3===0?2:1);
    }
  }
}

/** Real folded rescue deck (local result only). Closed slats remain
 * hanging below the hinged shore edge; no false horizontal contact.
 * Open board occupies the exact native active Solid. */
export function trackDeckFrame(c:CanvasRenderingContext2D,leftX:number,floorY:number,width:number,opened:boolean):void{
  if(![leftX,floorY,width].every(Number.isFinite)||width<16||width>192)return;
  const a=Math.round(leftX),b=Math.round(leftX+width),v=Math.round(floorY);
  if(opened){
    ink(c,DARK,a,v,b-a,8);ink(c,WOOD,a+1,v,b-a-2,6);ink(c,SNOW,a+1,v,b-a-2,2);
    for(let x=a+5;x<b-3;x+=9){ink(c,DARK,x,v+3,1,4);ink(c,HEMP,x+1,v+2,Math.min(5,b-x-2));}
    for(const x of [a+6,b-7]){
      ink(c,DARK,x-3,v+4,7,6);ink(c,IRON,x-2,v+5,5,4);ink(c,STEEL,x-2,v+5,4);
    }
  }else{
    const w=Math.min(width,36);
    ink(c,DARK,b-9,v+3,9,w);ink(c,WOOD,b-8,v+4,7,w-2);
    ink(c,HEMP,b-8,v+4,2,w-2);
    for(let y=v+8;y<v+w;y+=8)ink(c,DARK,b-8,y,7,2);
  }
  // Same actual bolt regardless of state, visually fastened to bank.
  ink(c,DARK,b-5,v-3,8,9);ink(c,IRON,b-4,v-2,6,7);ink(c,STEEL,b-3,v-1,4,2);
}
/** Grounded drive: retry state is physical handle displacement and
 * local drum movement, not a UI timer or independent glowing hint. */
export function trackWinchFrame(c:CanvasRenderingContext2D,cx:number,floorY:number,phase:TrackSledPhase,progress:number):void{
  if(![cx,floorY,progress].every(Number.isFinite))return;
  const x=Math.round(cx),v=Math.round(floorY),y=v-23,p=Math.min(1,Math.max(0,progress));
  for(let j=-9;j<=9;j++){
    const w=Math.floor(Math.sqrt(81-j*j));
    ink(c,DARK,x-w,y+j,w*2+1);
    if(w>2)ink(c,IRON,x-w+1,y+j,w*2-1);
    if(w>4)ink(c,WOOD,x-w+3,y+j,w*2-5);
  }
  const a=phase==='idle'?-.7:phase==='window'?1.1:phase==='open'?2.15:2*Math.PI*p;
  const ex=x+Math.round(14*Math.cos(a)),ey=y+Math.round(14*Math.sin(a));
  stroke(c,DARK,x,y,ex,ey,5);stroke(c,HEMP,x,y,ex,ey,3);
  ink(c,DARK,ex-3,ey-2,7,5);ink(c,RED,ex-2,ey-1,5,3);ink(c,SNOW,ex-2,ey-1,1,2);
  ink(c,DARK,x-3,y-3,7,7);ink(c,STEEL,x-2,y-2,5,5);
  if(phase==='window'||phase==='ready'||phase==='open'){
    ink(c,DARK,x-8,v-7,17,4);ink(c,OCHRE,x-7,v-6,15,2);
    if(phase==='open')stroke(c,SNOW,x-6,v-6,x+6,v-6);
  }
}
