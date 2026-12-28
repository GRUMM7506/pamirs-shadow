import { TILE } from '../config';
import type { RoomDef } from '../world/room';

type C=CanvasRenderingContext2D;
type Span=readonly [number,number,number,number,string];

function area(room:RoomDef,[l,top,r,bottom,tile]:Span):boolean {
  for(let y=top;y<=bottom;y++)if(room.rows[y]?.slice(l,r+1)!==tile.repeat(r-l+1))return false;
  return true;
}
function matches(room:RoomDef,spans:readonly Span[]):boolean {
  return spans.every(span=>area(room,span));
}

const frame='#42333a', wood='#826251', selvage='#c09a75';
const face='#916461', reverse='#6f6970', thread='#b59b82';
const dryShade='#685851', dryLime='#b2a08a', dryRust='#927b6c';

function rect(c:C,x:number,y:number,w:number,h:number,ink:string):void {
  c.fillStyle=ink;
  c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
}

/** An ordinary sample turned over in the dye shop, not the witness cloth.
 * The repeated hems make the nearby work steps meaningful. No letters,
 * glowing target, or image of the concealed testimony is drawn here. */
export function clothDescentWayfinding(room:RoomDef):((c:C)=>void)|undefined {
  if(room.id!=='r_sogd_cloth'||room.w!==3||room.h!==2||
      room.footprint?.join('/')!=='111/100'||
      !room.ents?.some(e=>e.type==='sogdMemory'&&e.panel==='cloth'&&e.x===16&&e.y===24)||
      !matches(room,[
        [31,3,39,10,'.'],[31,11,39,11,'#'],
        [21,11,28,11,'='],[24,14,28,14,'='],
        [22,17,26,17,'='],[22,20,28,20,'='],
        [28,12,28,13,'.'],[28,15,28,16,'.'],[28,18,28,19,'.'],[28,21,28,22,'.'],
      ]))return;
  return c=>{
    const t=TILE, floor=11*t, l=31.4*t, r=39.4*t, top=3.8*t;
    for(const x of [l,r]){
      rect(c,x-3,top,6,floor-top,frame);
      rect(c,x-1,top+1,3,floor-top-2,wood);
      rect(c,x-1,top+3,1,floor-top-4,selvage);
    }
    rect(c,l-3,top,r-l+6,5,frame);
    rect(c,l-2,top+1,r-l+4,2,wood);
    // Two halves of a sample folded over the same rail. The coloured
    // face has a woven border; the turned hem shows coarse joining thread.
    const x=33*t,y=top+8;
    for(let col=0;col<68;col++){
      const fold=col<36?Math.floor(col/12):Math.floor((67-col)/8);
      const h=62+fold*2;
      const ink=col<36?(col%9<2?wood:face):(col%8===0?frame:reverse);
      rect(c,x+col,y+fold,1,h-fold,ink);
      rect(c,x+col,y+h-3,1,2,col<36?selvage:thread);
    }
    for(let row=10;row<52;row+=10){
      // geometric woven lozenges only; no testimony, runes, or target
      for(const dx of [8,23]){
        rect(c,x+dx+2,y+row,3,1,selvage);
        rect(c,x+dx,y+row+1,7,2,selvage);
        rect(c,x+dx+2,y+row+3,3,1,selvage);
      }
      rect(c,x+36,y+row,5,2,thread);
      rect(c,x+38,y+row-2,1,6,thread);
      rect(c,x+53,y+row+5,5,1,thread);
    }
    // Offcuts and a bobbin resting against the post, not a new item.
    rect(c,r-15,floor-13,11,12,frame);
    rect(c,r-13,floor-11,7,9,wood);
    for(let i=0;i<3;i++)rect(c,r-13,floor-10+i*3,7,1,thread);
    // Wear from carrying bundles down the existing treads; no false
    // climbable rope or additional painted platform between them.
    for(const f of [11,14,17,20]){
      const px=28*t+2,py=(f+1)*t+1;
      rect(c,px,py,8,16,frame);
      rect(c,px+2,py+1,3,13,wood);
      rect(c,px+3,py+2,1,9,thread);
      rect(c,px+6,py+7,2,6,wood);
    }
  };
}

/** The native cistern is dry. Show deposits, a dropped bucket and the
 * board fastenings over a real empty tank, never an animated water surface
 * that promises swimming or a false descending route. */
export function cisternDryWayfinding(room:RoomDef):((c:C)=>void)|undefined {
  if(room.id!=='r_sogd_cistern'||room.w!==3||room.h!==2||
      room.footprint?.join('/')!=='111/001'||room.rows.some(r=>r.includes('~'))||
      !matches(room,[
        [28,10,39,10,'.'],[28,11,39,11,'='],[29,12,38,12,'.'],[29,13,32,13,'='],
        [33,13,38,13,'.'],[29,14,38,14,'.'],[28,15,39,15,'#'],
        [72,11,80,11,'='],[72,14,80,14,'='],[72,17,80,17,'='],
        [72,20,80,20,'='],[72,23,80,23,'='],[72,26,80,26,'='],
        [40,8,43,10,'.'],[40,11,43,11,'#'],
      ]))return;
  return c=>{
    const t=TILE, floor=11*t;
    // Dark, irregular mineral streaks descend rather than run on a
    // horizontal shiny line. A broken lime band and coarse dry sediment
    // are visible between the existing recovery board and bottom.
    for(let i=0;i<7;i++){
      const x=(33.2+i*.78)*t,y=12*t+3+(i%3)*2,h=19+(i*5)%16;
      rect(c,x,y,3,h,dryShade);
      rect(c,x+1,y+2,1,h-5,dryLime);
      rect(c,x+2,y+h-5,2,6,dryRust);
    }
    for(let i=0;i<10;i++){
      const x=(29.25+i*.92)*t,y=14*t+9+(i*3)%5;
      rect(c,x,y,4+i%3,1,dryLime);
      rect(c,x+1,y+1,3,1,dryRust);
    }
    // Fastenings terminate at the existing board, with no additional
    // horizontal line in the air. Crossed battens are rear joinery.
    for(const col of [30,33,36,38]){
      const x=(col+.5)*t;
      rect(c,x-2,floor-4,5,4,frame);
      rect(c,x-1,floor-3,2,2,selvage);
    }
    // An overturned dry bucket at the rim: wooden staves, iron hoop,
    // handle folded against its side. Deliberately not a collectible.
    const x=41*t,y=floor-19;
    rect(c,x+3,y,19,3,frame);
    for(let n=0;n<17;n++){
      rect(c,x+4+n,y+2,1,15-n%3,n%4===0?frame:wood);
      rect(c,x+4+n,y+6,1,2,dryRust);
      rect(c,x+4+n,y+13,1,2,frame);
    }
    rect(c,x+21,y+3,6,2,frame);
    rect(c,x+26,y+5,2,8,frame);
    rect(c,x+23,y+13,5,2,frame);
    rect(c,x-2,floor-3,26,2,dryShade);
  };
}
