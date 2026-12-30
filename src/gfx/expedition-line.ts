import { TILE } from '../config';
import { hash2 } from '../engine/rng';
import { lineLinked } from '../story/expedition-line-route';
import { LINE_LAYOUT as D,isAuthoredLine } from '../world/line-route';
import type { RoomDef } from '../world/room';
import { line } from './bossfx';
import type { SceneGlow } from './scenery';

type Painter=(ctx:CanvasRenderingContext2D,glows:SceneGlow[])=>void;
type Anchor=readonly [number,number];
type Span=readonly [number,number,number];
const EDGE='#343032', OAK='#6f5d53', DUST='#8d7663', PIN='#ab9179';
const SHALE='#4b454d', SLATE='#605760', IRON='#655556', SOOT='#4d4446';
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
const p=(x:number)=>Math.round(x*TILE);
const floor=(r:RoomDef,x:number,y:number)=>at(r,x,y)==='#'&&at(r,x,y-1)==='.';
const lip=(r:RoomDef,x:number,y:number)=>at(r,x,y)==='=';

function box(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h=1):void{
  if(w<=0||h<=0)return;
  c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
}
function rail(c:CanvasRenderingContext2D,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}

function post(c:CanvasRenderingContext2D,x:number,top:number,bottom:number):void{
  box(c,EDGE,x-3,top,7,bottom-top);
  box(c,OAK,x-2,top+1,4,bottom-top-1);
  box(c,DUST,x-1,top+2,1,bottom-top-4);
  box(c,IRON,x-4,top,9,3);
  box(c,IRON,x-4,bottom-3,9,3);
  for(let y=top+8;y<bottom-6;y+=13)box(c,EDGE,x-2,y,5,1);
}

function dust(c:CanvasRenderingContext2D,r:RoomDef,[l,rr,f]:Span):void{
  const y=p(f);
  for(let x=l;x<=rr;x++){
    if(!floor(r,x,f))continue;
    const h=hash2(x,f,162),u=p(x);
    if(h<.32)continue;
    box(c,SOOT,u+1,y-2,14,2);
    box(c,h>.7?'#78665e':'#665652',u+2+Math.floor(h*6),y-2,7);
    if(h>.62)box(c,SLATE,u+7,y-4,2);
  }
}

function charcoalHod(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number):void{
  if(![tx-1,tx,tx+1].every(a=>floor(r,a,f)))return;
  const x=p(tx+.5),y=p(f);
  // A small spent charcoal carrier, clearly on the walkway rather than a false hole.
  box(c,EDGE,x-16,y-3,32,3);
  for(let i=0;i<8;i++){
    const taper=Math.floor(i/3);
    box(c,i%3===0?IRON:OAK,x-18+taper,y-10+i,36-taper*2);
    for(let j=5+(i%2);j<27;j+=6)box(c,SOOT,x-18+taper+j,y-10+i,2);
  }
  box(c,EDGE,x-17,y-12,35,3);
  box(c,DUST,x-15,y-12,31);
  for(const [dx,dy] of [[-12,13],[-7,15],[-2,14],[2,15],[9,14],[13,13]] as const){
    box(c,EDGE,x+dx-2,y-dy,5,3);
    box(c,SLATE,x+dx-1,y-dy,3);
  }
}

function slit(c:CanvasRenderingContext2D,r:RoomDef,[tx,ty]:Anchor,roof:number,flipped:boolean):void{
  if(at(r,tx,ty)!=='.'||at(r,tx,roof)!=='#')return;
  for(let row=roof+1;row<ty;row++)if(at(r,tx,row)!=='.')return;
  const x=p(tx+.5),y=p(ty+.5),spring=p(roof+1);
  // Hang from a real ceiling joist. Opposite wheel offsets are stationary;
  // neither illumination nor a completed charcoal trace is scenery.
  post(c,x,spring,y-8);
  box(c,EDGE,x-9,y-7,18,15);
  box(c,IRON,x-8,y-6,16,12);
  box(c,SLATE,x-7,y-5,14,1);
  box(c,DUST,x-8,y+4,16,1);
  const d=flipped?-1:1;
  box(c,PIN,x+d*5-1,y-2,2,2);
  box(c,EDGE,x-4,y-2,9,4);
  box(c,'#86766f',x-3,y,7);
}

function desk(c:CanvasRenderingContext2D,r:RoomDef,station:Anchor,slate:Anchor):void{
  const [a,y]=station,[b]=slate,f=y+1;
  if(![a-1,a,a+1,b-1,b,b+1].every(x=>floor(r,x,f)))return;
  const u=p(a+.5),v=p(b+.5),g=p(f);
  post(c,u-12,g-10,g);post(c,v+11,g-13,g);
  box(c,EDGE,u-16,g-13,v-u+32,5);
  box(c,OAK,u-13,g-13,v-u+27,2);
  // Bare graphite tray. Leave the central work surface for the authored actor.
  box(c,SHALE,v-13,g-19,26,6);
  box(c,SLATE,v-11,g-19,23,2);
  box(c,IRON,u-11,g-16,16,3);
  box(c,DUST,u-8,g-16,10);
}

function knee(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number,sx:number,sy:number):void{
  if(!lip(r,x,f)||at(r,sx,sy)!=='#')return;
  const a=p(x+.5),b=p(f)+3,u=p(sx+(sx<x?.9:.12)),v=p(sy)+5;
  rail(c,EDGE,a,b,u,v,5);rail(c,OAK,a,b-1,u,v-1,2);
  box(c,DUST,a-3,b-1,7,3);
  box(c,PIN,a-1,b,2);
}

function cheeks(c:CanvasRenderingContext2D,r:RoomDef,span:readonly [number,number],rows:readonly number[]):void{
  for(const f of rows)for(const [x,d] of [[span[0],-1],[span[1],1]] as const){
    for(const dy of [0,-1,1,2])if(at(r,x+d,f+dy)==='#'){
      knee(c,r,x,f,x+d,f+dy);
      break;
    }
  }
}

function anchoredStile(c:CanvasRenderingContext2D,r:RoomDef,x:number,rows:readonly number[],f:number):void{
  const top=rows[0];
  if(top===undefined||!lip(r,x,top)||!floor(r,x,f))return;
  const u=p(x+.5);
  post(c,u,p(top)+4,p(f));
  for(const y of rows)if(lip(r,x,y)){
    box(c,EDGE,u-5,p(y)+3,11,5);
    box(c,OAK,u-4,p(y)+3,9,2);
    box(c,PIN,u-1,p(y)+4,2);
  }
}

function jamb(c:CanvasRenderingContext2D,r:RoomDef,[x,t,b]:Span):void{
  const d=x===0?1:-1;
  if(at(r,x,t-1)!=='#'||!floor(r,x+d,b+1))return;
  const u=p(x+d+.5),y=p(t),edge=p(x+(d>0?1:0)),end=p(b+1);
  // The actor owns all pixels across the shutter plane below the header.
  post(c,u,y-3,end);
  box(c,EDGE,Math.min(u,edge),y-5,Math.abs(u-edge),5);
  box(c,OAK,Math.min(u,edge)+1,y-4,Math.abs(u-edge)-2,2);
  box(c,PIN,u-1,y-1,3);
}

interface LineNeighbors {yard?:RoomDef;rail?:RoomDef;stairs?:RoomDef}

/** Static paint only. The scope is supplied by Expedition Play/the adjacent-cell
 * painter; no saved flag, optical state, halo or guest room geometry is drawn here. */
export function lineArchitecture(room:RoomDef,lineRoom:RoomDef|undefined,neighbors:LineNeighbors,
  base?:Painter):Painter|undefined{
  const native=isAuthoredLine(room),here=native?room:lineRoom;
  if(!here||!isAuthoredLine(here))return base;
  const {yard,rail:railRoom,stairs}=neighbors;
  const yardLinked=lineLinked(here,yard,'yard'),railLinked=lineLinked(here,railRoom,'rail'),
    stairsLinked=lineLinked(here,stairs,'home');
  const yardSide=room===yard&&yardLinked,railSide=room===railRoom&&railLinked,stairsSide=room===stairs&&stairsLinked;
  if(!native&&!yardSide&&!railSide&&!stairsSide)return base;
  return(c,g)=>{
    if(!native)base?.(c,g);
    c.save();
    if(native){
      for(const bank of D.banks)dust(c,room,bank);
      charcoalHod(c,room,58,D.banks[2][2]);
      slit(c,room,D.slits[0],19,false);
      slit(c,room,D.slits[1],19,true);
      desk(c,room,D.station,D.slate);
      if(yardLinked)jamb(c,room,D.yard.line);
      if(railLinked){
        const [l,r,f]=D.railLip;
        cheeks(c,room,[l,r],[f]);
      }
      if(stairsLinked){
        const q=D.homeShaft;
        cheeks(c,room,q.span,q.treads);
        anchoredStile(c,room,q.span[1],q.treads.filter(y=>y>19),q.floor);
      }
    }
    if(yardSide){
      jamb(c,room,D.yard.yard);
      // Only the east fixed stop sits under this brace. Don't dress the old cache
      // or mount anything under the actual, intentionally passable x11–13 lip.
      const f=D.yardBypass.deck[2],x=D.yardBypass.stop[1];
      knee(c,room,x,f,x,f+1);
    }
    if(railSide){
      const q=D.railShaft,[l,r]=D.rail.rail;
      cheeks(c,room,[l,r],q.roof);
      cheeks(c,room,q.span,q.treads);
      anchoredStile(c,room,q.span[1],q.treads.filter(y=>y>=42),q.floor);
    }
    if(stairsSide)cheeks(c,room,D.homeCollar.span,D.homeCollar.treads);
    c.restore();
  };
}
