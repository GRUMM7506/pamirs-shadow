import {line} from './bossfx';
type C=CanvasRenderingContext2D;
const DARK='#392831',COPPER='#ac7856',PALE='#e4ba8d',CLAY='#87594b',PAPER='#ccb794',INK='#675447';
function ink(c:C,col:string,x:number,y:number,w:number,h=1):void{if(w<=0||h<=0)return;c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1):void{c.fillStyle=col;line(c,x,y,u,v,w);}
/** The old copper rivet has one tiny surviving highlight, not a glow,
 * arrow or animated beacon. Additional edges appear only in real light
 * or after the actual sanctioned joint action. */
export function courtCacheRivetFrame(c:C,cx:number,cy:number,lit:boolean,earned=false):void{
 if(![cx,cy].every(Number.isFinite))return;
 const x=Math.round(cx),y=Math.round(cy);
 ink(c,DARK,x-3,y-3,7,7);ink(c,CLAY,x-2,y-2,5,5);
 ink(c,COPPER,x-2,y-2,4,3);ink(c,PALE,x-1,y-2,2,1);
 if(lit||earned){
  ink(c,COPPER,x-2,y+1,4,1);ink(c,lit?PALE:COPPER,x+1,y-1,1,3);
 }
}
/** Closed vertical hidden native gate, exact 16×80 load-bearing adobe
 * texture. No border, key, light or suggestion of an opening. */
export function courtCacheRockFrame(c:C,x:number,y:number):void{
 if(![x,y].every(Number.isFinite))return;x=Math.round(x);y=Math.round(y);
 ink(c,'#2e1416',x,y,16,80);
 for(let j=0;j<80;j+=8){
  const k=Math.min(7,80-j),u=j%16===0?5:10;
  ink(c,'#48201e',x,y+j,16,k);
  ink(c,'#663028',x+1,y+j,14,1);
  ink(c,'#311719',x+u,y+j+1,1,Math.max(1,k-1));
  if(j%16===0)ink(c,'#522622',x+u+2,y+j+4,4,1);
 }
 // A muted mortar line matches neighbouring native adobe, never
 // framing the gate on all four edges.
 for(const [a,b,u,v] of [[0,12,5,13],[5,13,5,19],[5,19,12,20],[12,20,12,24]] as const)stroke(c,'#291517',x+a,y+b,x+u,y+v);
}
/** Actual repair receipt on the local worktable: unread hidden until
 * claim permission. Paid state retains a folded archival leaf, no
 * second collectible, currency icon or emission. */
export function courtCacheReceiptFrame(c:C,cx:number,floorY:number,available:boolean,claimed:boolean):void{
 if(![cx,floorY].every(Number.isFinite)||(!available&&!claimed))return;
 const x=Math.round(cx),y=Math.round(floorY)-25;
 if(claimed){
  ink(c,DARK,x-10,y+5,21,9);ink(c,PAPER,x-9,y+6,19,7);
  ink(c,INK,x-7,y+9,15);ink(c,PALE,x-8,y+6,17);
  ink(c,CLAY,x+5,y+7,4,4);return;
 }
 for(let j=0;j<18;j++){
  const l=j===0?8:j<3?11:j>15?10:12,r=j<2?8:j>15?8:11;
  ink(c,DARK,x-l,y+j,l+r+1);ink(c,PAPER,x-l+1,y+j,l+r-1);
  if(j>1&&j<16)ink(c,'#e0c9a5',x-l+2,y+j,l+r-3);
 }
 for(const [dx,dy,w] of [[-8,3,12],[-8,6,15],[-7,9,8],[-7,12,11],[-5,15,6]] as const)ink(c,INK,x+dx,y+dy,w);
 // Wax mark of the repairer, not a coin or game key.
 ink(c,CLAY,x+5,y+12,5,4);ink(c,COPPER,x+6,y+13,3,2);
}
