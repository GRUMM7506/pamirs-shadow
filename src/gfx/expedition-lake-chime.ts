import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {LAKE_CHIME_LAYOUT as L,isAuthoredLakeChime} from '../world/lake-chime-route';
import {isAuthoredBird} from '../world/bird-route';
import {isAuthoredLakeHorn} from '../world/lake-horn-route';
import {lakeChimeLinked} from '../story/expedition-lake-chime-route';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';

type Painter=(ctx:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
const DARK='#283c3e', WOOD='#536861', TIMBER='#847661', HEMP='#b4aa8a',
  COPPER='#a17854', PALE='#c3a784', STONE='#637c75', DEEP='#284c57', WATER='#477c82';
const p=(u:number)=>Math.round(u*TILE);
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
function ink(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h=1):void{
  if(w>0&&h>0){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
}
function stroke(c:CanvasRenderingContext2D,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}
function dry(r:RoomDef,a:number,b:number,f:number,n=2):boolean{
  for(let x=a;x<=b;x++){
    if(at(r,x,f)!=='#')return false;
    for(let y=f-n;y<f;y++)if(at(r,x,y)!=='.')return false;
  }
  return true;
}
function foot(c:CanvasRenderingContext2D,x:number,y:number):void{
  ink(c,DARK,x-6,y-4,13,4);ink(c,STONE,x-5,y-3,11,3);ink(c,PALE,x-4,y-3,9);
}
function post(c:CanvasRenderingContext2D,x:number,y:number,f:number):void{
  if(f-y<8)return;
  ink(c,DARK,x-4,y,9,f-y);ink(c,WOOD,x-3,y+1,7,f-y-1);
  ink(c,TIMBER,x-2,y+1,2,Math.max(1,f-y-5));ink(c,HEMP,x-2,y+3,1,Math.max(1,f-y-9));
  for(let i=y+11;i<f-4;i+=13)ink(c,DARK,x+1,i,2,3);
  foot(c,x,f);
}
function bolt(c:CanvasRenderingContext2D,x:number,y:number):void{
  ink(c,DARK,x-2,y-2,5,5);ink(c,COPPER,x-1,y-1,3,3);ink(c,PALE,x-1,y-1,2);
}
function wear(c:CanvasRenderingContext2D,r:RoomDef,a:number,b:number,f:number):void{
  for(let x=a;x<=b;x++)if(dry(r,x,x,f,1)&&hash2(x,f,191)>.52){
    ink(c,DARK,p(x)+2,p(f)-2,12,2);ink(c,STONE,p(x)+4,p(f)-3,8,2);
    if(hash2(x,f,193)>.77)ink(c,HEMP,p(x)+7,p(f)-3,4);
  }
}
/** Fixed A-frame hardware. Dynamic tube and dial are exclusively the
 * real actor; no cached answer or empty fake duplicate. */
function station(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number):void{
  if(!dry(r,tx-2,tx+2,f,4))return;
  const x=p(tx+.5),v=p(f),y=v-31;
  for(const d of [-1,1]){
    post(c,x+d*14,v-20,v);
    stroke(c,DARK,x+d*14,v-21,x,y,5);stroke(c,TIMBER,x+d*14,v-21,x,y,3);
    bolt(c,x+d*13,v-20);
  }
  ink(c,DARK,x-19,v-16,39,6);ink(c,TIMBER,x-18,v-15,37,4);ink(c,HEMP,x-17,v-15,35);
  ink(c,DARK,x-7,y-4,15,8);ink(c,COPPER,x-6,y-3,13,6);bolt(c,x,y);
}
/** True receiver island mount and mechanical reed bracket. The
 * reeds/pulse response themselves are runtime-only. */
function receiver(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number):void{
  if(!dry(r,tx-2,tx+2,f,5))return;
  const x=p(tx+.5),v=p(f);
  for(const d of [-1,1]){
    post(c,x+d*17,v-71,v);
    stroke(c,DARK,x+d*17,v-51,x+d*7,v-44,3);stroke(c,TIMBER,x+d*17,v-51,x+d*7,v-44);
    bolt(c,x+d*17,v-56);
  }
  ink(c,DARK,x-20,v-72,41,5);ink(c,TIMBER,x-19,v-71,39,3);ink(c,HEMP,x-18,v-71,37);
  // Rounded cap, weathered cedar, no gate or light.
  ink(c,DARK,x-13,v-76,27,4);ink(c,WOOD,x-11,v-75,23,3);
  ink(c,DARK,x-8,v-39,17,6);ink(c,COPPER,x-7,v-38,15,4);bolt(c,x,v-36);
}
/** The one-way open-water piers meet their real stone bed. No
 * horizontal visual contact is invented outside exact native piers. */
function wetPier(c:CanvasRenderingContext2D,r:RoomDef,a:number,b:number,f:number,bed:number):void{
  if(r.rows[f]?.slice(a,b+1)!=='='.repeat(b-a+1))return;
  for(const tx of [a,b]){
    if(at(r,tx,bed)!=='#')continue;
    let free=true;for(let y=f+1;y<bed;y++)if(!['.','~'].includes(at(r,tx,y)??''))free=false;
    if(!free)continue;
    const x=p(tx+.5),v=p(f);
    post(c,x,v+4,p(bed));
    stroke(c,DARK,x,v+22,x+(tx===a?13:-13),v+6,5);
    stroke(c,TIMBER,x,v+22,x+(tx===a?13:-13),v+6,2);
    bolt(c,x,v+8);
  }
}
/** Only actual one-way treads and connected stone edges. For a short
 * internal collar, suspended treads have narrow vertical ties to the
 * real preceding landing, not a disconnected rock/beam. */
function shaftTreads(c:CanvasRenderingContext2D,r:RoomDef,a:number,b:number,fs:readonly number[]):void{
  for(const f of fs)for(let x=a;x<=b;){
    if(at(r,x,f)!=='='){x++;continue;}
    const l=x;while(x<=b&&at(r,x,f)==='=')x++;const h=x-1,v=p(f);
    for(const [tx,d] of [[l,-1],[h,1]] as const){
      const u=p(tx+(d===1?1:0));
      if(at(r,tx+d,f)==='#'){
        const z=at(r,tx+d,f+1)==='#'?25:13;
        stroke(c,DARK,u+d,v+z,u-d*18,v+5,5);stroke(c,TIMBER,u,v+z-1,u-d*18,v+5,3);
        stroke(c,HEMP,u-d,v+z-1,u-d*18,v+5);bolt(c,u-d*5,v+6);
      }else{
        let y=f-1;while(y>=f-3&&at(r,tx,y)==='.')y--;
        if(y>=f-3&&['#','='].includes(at(r,tx,y)??'')){
          const u0=p(tx+.5);stroke(c,DARK,u0,p(y)+4,u0,v+5,3);stroke(c,HEMP,u0,p(y)+4,u0,v+5);bolt(c,u0,v+5);
        }
      }
    }
  }
}
function coil(c:CanvasRenderingContext2D,x:number,v:number):void{
  const y=v-8;
  for(let i=-7;i<=7;i++){
    const w=Math.round(Math.sqrt(Math.max(0,1-(i/7)**2))*13);
    ink(c,DARK,x-w,y+i,2*w+1);
    if(w>2)ink(c,TIMBER,x-w+1,y+i,2*w-1);
    if(w>4&&Math.abs(i)<4)ink(c,DARK,x-w+4,y+i,2*w-7);
    if(w>2&&i<0)ink(c,HEMP,x-w+2,y+i,2*w-3);
  }
  stroke(c,HEMP,x+4,v-4,x+15,v-1,2);
}
function mooring(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number):void{
  if(!dry(r,tx-2,tx+2,f,3))return;
  const x=p(tx+.5),v=p(f);
  post(c,x-21,v-27,v);post(c,x+21,v-27,v);
  // Sagging spare rope terminates around real rooted bollards.
  stroke(c,DARK,x-21,v-21,x,v-11,3);stroke(c,DARK,x,v-11,x+21,v-21,3);
  stroke(c,HEMP,x-21,v-21,x,v-11);stroke(c,HEMP,x,v-11,x+21,v-21);
  for(const d of [-1,1]){
    ink(c,DARK,x+d*21-7,v-24,15,6);ink(c,TIMBER,x+d*21-6,v-23,13,4);
    stroke(c,HEMP,x+d*21-5,v-23,x+d*21+5,v-20);
  }
  coil(c,x-6,v);
}
function bench(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number):void{
  if(!dry(r,tx-2,tx+2,f,3))return;
  const x=p(tx+.5),v=p(f);
  post(c,x-16,v-23,v);post(c,x+16,v-23,v);
  ink(c,DARK,x-22,v-24,45,6);ink(c,TIMBER,x-21,v-23,43,4);ink(c,HEMP,x-20,v-23,41);
  coil(c,x-5,v-24);
  // A short length of spare copper pipe lying on the work bench.
  stroke(c,DARK,x+9,v-28,x+18,v-34,6);stroke(c,COPPER,x+9,v-28,x+18,v-34,4);
  stroke(c,PALE,x+9,v-29,x+18,v-35);
}
/** Grounded lower service rack, separate from the smaller bench.
 * Long used ropes hang folded from upper timber, never suggest a new
 * route or actual climbable platform. */
function ropeRack(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number):void{
  if(!dry(r,tx-3,tx+3,f,5))return;
  const x=p(tx+.5),v=p(f),y=v-69;
  for(const d of [-1,1]){
    post(c,x+d*38,y,v);
    stroke(c,DARK,x+d*38,v-40,x+d*21,y+3,5);
    stroke(c,TIMBER,x+d*38,v-40,x+d*21,y+3,3);
    bolt(c,x+d*38,v-40);
  }
  ink(c,DARK,x-44,y-3,89,8);ink(c,TIMBER,x-43,y-2,87,6);ink(c,HEMP,x-42,y-2,85);
  for(const [dx,h] of [[-21,42],[0,53],[21,34]] as const){
    const a=x+dx;
    // Individual U-shaped loops with different wear and length.
    stroke(c,DARK,a-6,y+5,a-6,y+h-8,4);stroke(c,DARK,a+5,y+5,a+5,y+h-8,4);
    stroke(c,HEMP,a-6,y+5,a-6,y+h-8,2);stroke(c,HEMP,a+5,y+5,a+5,y+h-8,2);
    stroke(c,DARK,a-6,y+h-8,a,y+h,4);stroke(c,DARK,a,y+h,a+5,y+h-8,4);
    stroke(c,HEMP,a-6,y+h-8,a,y+h,2);stroke(c,HEMP,a,y+h,a+5,y+h-8,2);
    ink(c,DARK,a-8,y+4,17,5);ink(c,WOOD,a-7,y+5,15,3);ink(c,PALE,a-5,y+5,11);
  }
  coil(c,x-26,v);coil(c,x+24,v);
}
/** Distant lake basin anchored to the dry western shelf. Faceted
 * silhouettes and dark stone taper into the actual ledge, without a
 * framed rectangular backdrop or foreground steps. */
function vista(c:CanvasRenderingContext2D,r:RoomDef,a:number,b:number,f:number):void{
  if(!dry(r,a,b,f,5))return;
  const u=p(a),v=p(f),w=p(b-a+1);
  for(let j=0;j<w;j++){
    const k=j/(w-1),edge=Math.sin(Math.PI*k);
    const ridge=v-Math.round(edge*(28+15*Math.sin(k*12)+9*Math.sin(k*27)));
    if(ridge<v)ink(c,DEEP,u+j,ridge,1,v-ridge);
    const near=v-Math.round(edge*(13+8*Math.sin(k*16+2)));
    if(near<v)ink(c,'#365d60',u+j,near,1,v-near);
    const water=v-Math.round(edge*9);
    if(water<v)ink(c,WATER,u+j,water,1,v-water);
    if(hash2(j,191,f)>.83&&water<v-4)ink(c,'#779b98',u+j,water+2,Math.min(3,w-j));
  }
}
function native(c:CanvasRenderingContext2D,r:RoomDef):void{
  wear(c,r,4,35,11);wear(c,r,54,61,11);wear(c,r,80,118,11);
  vista(c,r,6,15,11);station(c,r,L.pipeA[0],L.pipeA[1]+1);station(c,r,L.pipeB[0],L.pipeB[1]+1);receiver(c,r,L.receiver[0],L.receiver[1]+1);
  mooring(c,r,29,11);mooring(c,r,86,11);
  for(const [a,b,f] of [...L.piers,...L.recovery])wetPier(c,r,a,b,f,15);
  shaftTreads(c,r,L.shaft.span[0],L.shaft.span[1],L.shaft.treads);
  // Recovered service shore is a different purposeful work space,
  // not a row of repeated abstract boxes. Genuine floor only.
  wear(c,r,91,178,47);bench(c,r,119,47);ropeRack(c,r,141,47);mooring(c,r,171,47);
  shaftTreads(c,r,103,106,[47]);shaftTreads(c,r,163,166,[47]);
}
/** Add only local authored architecture, extending old painter pixel
 * prefix on exact old reciprocal links. No remote actor, future rim
 * doorway, or result is baked into static art. */
export function lakeChimeArchitecture(room:RoomDef,chimeRoom:RoomDef|undefined,neighbors:{bird?:RoomDef;horn?:RoomDef},base?:Painter):Painter|undefined{
  const local=isAuthoredLakeChime(room),chime=local?room:chimeRoom;
  const bird=isAuthoredBird(room)?room:neighbors.bird,horn=isAuthoredLakeHorn(room)?room:neighbors.horn;
  const b=lakeChimeLinked(chime,bird,'bird'),h=lakeChimeLinked(chime,horn,'horn');
  if(local?(!b&&!h):(!(b&&room===bird)&&!(h&&room===horn)))return base;
  return(c,lights)=>{
    if(!local)base?.(c,lights);
    c.save();
    if(local)native(c,room);
    if(b&&room===bird)shaftTreads(c,room,43,46,[3,6,9]);
    if(h&&room===horn)shaftTreads(c,room,13,16,[20,23,26]);
    c.restore();
  };
}
