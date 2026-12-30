import { TILE } from '../config';
import { hash2 } from '../engine/rng';
import {vaultLinked,vaultWorkshopMounted} from '../story/expedition-vault-route';
import {isAuthoredLine} from '../world/line-route';
import {VAULT_LAYOUT as V,isAuthoredVault} from '../world/vault-route';
import type { RoomDef } from '../world/room';
import { line } from './bossfx';
import type { SceneGlow } from './scenery';

type Painter=(ctx:CanvasRenderingContext2D,glows:SceneGlow[])=>void;
type Span=readonly [number,number,number];
type Anchor=readonly [number,number];
const INK='#3d3034', OAK='#6d4f46', GRAIN='#9e7460', PIN='#c6a082';
const LIME='#b69c8c', PLASTER='#8b7571', MORTAR='#66585e', STONE='#726167';
const p=(x:number)=>Math.round(x*TILE);
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
const air=(r:RoomDef,x:number,y:number)=>at(r,x,y)==='.';
const dry=(r:RoomDef,x:number,y:number)=>at(r,x,y)==='#'&&air(r,x,y-1);

function px(c:CanvasRenderingContext2D,color:string,x:number,y:number,w:number,h=1):void{
  if(w<=0||h<=0)return;
  c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),h);
}
function beam(c:CanvasRenderingContext2D,color:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=color;line(c,x,y,u,v,w);
}

function stile(c:CanvasRenderingContext2D,x:number,top:number,floor:number):void{
  px(c,INK,x-4,top,9,floor-top);
  px(c,OAK,x-3,top+2,6,floor-top-3);
  px(c,GRAIN,x-2,top+1,2,floor-top-3);
  for(let y=top+6;y<floor-5;y+=11){
    px(c,INK,x-3,y,6,1);
    px(c,GRAIN,x-1,y+3,3);
  }
  px(c,INK,x-6,top,13,3);
  px(c,OAK,x-5,floor-3,11,3);
  px(c,PIN,x-2,floor-3,4);
}

function plasterEdge(c:CanvasRenderingContext2D,r:RoomDef,x:number,top:number,bottom:number,inward:-1|1):void{
  for(let y=top;y<=bottom;y++){
    if(at(r,x,y)!=='#'||!air(r,x+inward,y))continue;
    const u=p(x+(inward>0?1:0)),v=p(y),s=hash2(x,y,163);
    // A thin worn edge on the working side of actual masonry. No floating marker.
    px(c,MORTAR,inward>0?u:u-3,v+1,3,14);
    px(c,PLASTER,inward>0?u:u-2,v+2,2,8+Math.floor(s*4));
    if(s>.49)px(c,LIME,inward>0?u:u-1,v+3,1,5);
  }
}

function ledge(c:CanvasRenderingContext2D,r:RoomDef,[l,rr,f]:Span):void{
  for(let x=l;x<=rr;x++){
    if(!dry(r,x,f))continue;
    const a=p(x),y=p(f),s=hash2(x,f,163);
    if(s<.21)continue;
    px(c,MORTAR,a+2,y-2,13,2);
    px(c,PLASTER,a+3+Math.floor(s*6),y-2,7);
    if(s>.66)px(c,LIME,a+2+Math.floor(s*11),y-3,2);
  }
}

function knee(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number,u:number,v:number):void{
  if(at(r,x,f)!=='='||at(r,u,v)!=='#')return;
  const a=p(x+.5),b=p(f)+4,post=p(u+(u<x?.9:.1)),foot=p(v)+(air(r,u,v-1)?-5:6);
  beam(c,INK,a,b,post,foot,5);
  beam(c,GRAIN,a,b-1,post,foot-1,2);
  px(c,OAK,a-4,b-2,9,5);
  px(c,PIN,a-1,b-1,3,1);
}

function bench(c:CanvasRenderingContext2D,r:RoomDef,[x,y]:Anchor):void{
  const f=y+1,q=p(x+.5),g=p(f);
  if(![x-1,x,x+1].every(u=>dry(r,u,f)))return;
  stile(c,q-14,g-10,g);stile(c,q+14,g-10,g);
  px(c,INK,q-20,g-12,40,5);
  px(c,OAK,q-18,g-12,36,3);
  px(c,GRAIN,q-16,g-12,32);
  // Stone rubbing tools and a shallow clay offcut, no ritual marks or receipt.
  px(c,MORTAR,q-16,g-15,9,3);px(c,LIME,q-15,g-15,5);
  px(c,INK,q+8,g-17,9,5);px(c,'#865d54',q+9,g-16,7,3);
  px(c,GRAIN,q+10,g-17,6);
}

function clayStand(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number):void{
  if(![tx-1,tx,tx+1].every(u=>dry(r,u,f)))return;
  const x=p(tx+.5),y=p(f);
  // Low domestic shelf resting on stone with faintly different clay pot shoulders.
  stile(c,x-16,y-12,y);stile(c,x+16,y-12,y);
  px(c,INK,x-19,y-14,38,4);px(c,GRAIN,x-18,y-14,36);
  for(const [dx,h,k] of [[-11,13,0],[0,18,1],[11,11,0]] as const){
    for(let j=0;j<h;j++){
      const d=j<4?3:j>h-3?4:5;
      px(c,INK,x+dx-d,y-14-h+j,d*2+1);
      px(c,k?'#9b6956':'#805d54',x+dx-d+1,y-14-h+j,d*2-1);
      if(j>4&&j<h-3)px(c,k?'#ad8068':'#976858',x+dx-d+2,y-14-h+j,1);
    }
    px(c,GRAIN,x+dx-3,y-14-h,7);
  }
}

function blindPanel(c:CanvasRenderingContext2D,r:RoomDef,[tx,ty]:Anchor):void{
  // Trim only the lower surface of the real solid repair. No dark hole is
  // painted even when a different/custom topology removes the backing.
  for(let x=tx;x<tx+3;x++){
    if(at(r,x,ty)!=='#'||!air(r,x,ty+1))continue;
    const a=p(x),y=p(ty+1),s=hash2(x,ty,163);
    px(c,MORTAR,a,y,16,4);
    px(c,PLASTER,a+2,y+1,11+Math.floor(s*3),2);
    if(s>.55)px(c,'#8c7472',a+2,y+3,5);
  }
}

function inset(c:CanvasRenderingContext2D,r:RoomDef,[tx,ty]:Anchor,roof:number):void{
  if(at(r,tx,roof)!=='#'||!air(r,tx,ty))return;
  const x=p(tx+.5),y=p(ty+.5),top=p(roof+1);
  for(let ty0=roof+1;ty0<ty;ty0++)if(!air(r,tx,ty0))return;
  // A small stationary inspection slot over the grip vault, suspended on wood.
  // No scene light or marks bleed into the workshop while the local latch is closed.
  stile(c,x,top,y-5);
  px(c,INK,x-8,y-6,17,13);
  px(c,PLASTER,x-7,y-5,15,11);
  px(c,LIME,x-6,y-4,13);
  px(c,STONE,x-5,y-2,11,5);
  px(c,INK,x-4,y-1,9,3);
  px(c,PIN,x-6,y+3,2);
}

function landedBrace(c:CanvasRenderingContext2D,r:RoomDef,x:number,top:number,floor:number,treads:readonly number[]):void{
  if(at(r,x,top)!=='='||!dry(r,x,floor))return;
  const u=p(x+.5);
  stile(c,u,p(top)+4,p(floor));
  for(const f of treads)if(at(r,x,f)==='='){
    px(c,INK,u-5,p(f)+2,11,5);
    px(c,OAK,u-4,p(f)+3,9,2);
    px(c,PIN,u-1,p(f)+3,2);
  }
}

function jamb(c:CanvasRenderingContext2D,r:RoomDef,[x,top,last]:Span):void{
  const d=x===0?1:-1;
  if(at(r,x,top-1)!=='#'||!dry(r,x+d,last+1))return;
  const u=p(x+d+.5),y=p(top),outside=p(x+(d>0?1:0)),f=p(last+1);
  stile(c,u,y-3,f);
  px(c,INK,Math.min(u,outside),y-5,Math.abs(u-outside),5);
  px(c,GRAIN,Math.min(u,outside)+1,y-4,Math.abs(u-outside)-2,2);
  px(c,PIN,u-1,y-1,2);
}

function cheeks(c:CanvasRenderingContext2D,r:RoomDef,[a,b]:readonly [number,number],treads:readonly number[]):void{
  for(const f of treads)for(const [x,d] of [[a,-1],[b,1]] as const)
    for(const o of [0,-1,1,2])if(at(r,x+d,f+o)==='#'){
      knee(c,r,x,f,x+d,f+o);break;
    }
}

function quenchBasin(c:CanvasRenderingContext2D,r:RoomDef,[tx,ty]:Anchor):void{
  const f=ty+1,x=p(tx+.5),y=p(f);
  if(![tx-1,tx,tx+1].every(u=>dry(r,u,f)))return;
  // An emptied stone trough and ash-stained carpenter's blocks, not water and not a door.
  px(c,INK,x-17,y-3,34,3);
  for(let row=0;row<10;row++){
    const a=Math.floor(row/3);
    px(c,row%3===0?MORTAR:STONE,x-20+a,y-12+row,40-2*a);
    if(row===6||row===7)px(c,PLASTER,x-15+a,y-12+row,15-a);
  }
  px(c,INK,x-20,y-13,41,3);
  px(c,'#5d5355',x-17,y-12,32);
  px(c,PLASTER,x-18,y-13,13);
  px(c,LIME,x-16,y-13,6);
  for(const v of [-11,-5,1,11])px(c,'#6d6060',x+v,y-11,2);
  px(c,STONE,x+3,y-13,2);
  px(c,STONE,x+11,y-13,3);
  px(c,INK,x+19,y-2,12,2); // long-dry runnel
  px(c,PLASTER,x+20,y-2,8);
}

/** Static architecture for the exact reciprocal seam. Workshop progress and
 * illumination belong exclusively to the live actor, never a baked preview. */
export function vaultArchitecture(room:RoomDef,vaultRoom?:RoomDef,lineRoom?:RoomDef,base?:Painter):Painter|undefined{
  const native=isAuthoredVault(room),vault=native?room:vaultRoom,lineRoomResolved=isAuthoredLine(room)?room:lineRoom;
  const linked=vaultLinked(vault,lineRoomResolved),seam=linked&&room===lineRoomResolved;
  if(!native&&!seam)return base;
  return(c,glows)=>{
    if(!native)base?.(c,glows);
    c.save();
    if(native){
      const a=V.challenge;
      const [l,r]=a.shaft,[first,last]=a.touch,roof=V.line.vault[1]-1,[top]=a.treads;
      ledge(c,room,V.deck);
      plasterEdge(c,room,l,first,last,1);
      plasterEdge(c,room,r,first,last,-1);
      landedBrace(c,room,a.inner[1],top,a.catch[2],a.treads);
      ledge(c,room,a.catch);
      inset(c,room,a.target,roof);
      blindPanel(c,room,a.falseNiche);
      if(vaultWorkshopMounted(room)){
        bench(c,room,a.workshop);
        for(const bank of V.workBanks)ledge(c,room,bank);
        clayStand(c,room,62,V.workBanks[1][2]);
        bench(c,room,[46,V.workBanks[2][2]-1]);
        const q=V.quench;
        cheeks(c,room,q.span,q.treads.filter(y=>y<q.bed[2]-8));
        const lower=q.treads.filter(y=>y>=q.bed[2]-8);
        if(lower.length)landedBrace(c,room,q.span[1],lower[0]!,q.bed[2],lower);
        quenchBasin(c,room,q.bench);
        ledge(c,room,q.bed);
      }
      if(linked)jamb(c,room,V.line.vault);
    }
    if(seam){
      const q=V.lineApproach;
      jamb(c,room,V.line.line);
      ledge(c,room,q.landing);
      cheeks(c,room,q.span,q.treads);
      const lower=q.treads.filter(y=>y>=20);
      if(lower.length)landedBrace(c,room,q.span[1],lower[0]!,q.floor,lower);
    }
    c.restore();
  };
}
