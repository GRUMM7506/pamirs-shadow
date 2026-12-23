import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {woolLinked} from '../story/expedition-wool-route';
import {ASHT_FOLD_LAYOUT,isAuthoredAshtFold} from '../world/asht-fold-route';
import {isAuthoredAshtSalt} from '../world/asht-salt-route';
import {isAuthoredWaterlineRock} from '../world/expedition-waterline-rock';
import {WOOL_LAYOUT as W,isAuthoredWool} from '../world/wool-route';
import type {RoomDef} from '../world/room';
import {line} from './bossfx';
import type {SceneGlow} from './scenery';

type Painter=(c:CanvasRenderingContext2D,g:SceneGlow[])=>void;
type Span=readonly [number,number,number];
const INK='#40362e', WOOD='#6f5540', CUT='#9e7c58', PEG='#c3a176';
const DUST='#9a845f', CLAY='#946f57', GREY='#777264', LINEN='#a68e74';
const px=(x:number)=>Math.round(x*TILE);
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
const dry=(r:RoomDef,x:number,f:number)=>at(r,x,f)==='#'&&at(r,x,f-1)==='.';

function box(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h=1):void{
  if(w<=0||h<=0)return;
  c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),h);
}
function rail(c:CanvasRenderingContext2D,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}

function stake(c:CanvasRenderingContext2D,x:number,top:number,floor:number):void{
  box(c,INK,x-3,top,7,floor-top);
  box(c,WOOD,x-2,top+1,5,floor-top-2);
  box(c,CUT,x-1,top+2,2,floor-top-3);
  box(c,WOOD,x-3,top,7,4);
  for(let y=top+11;y<floor-6;y+=13){
    box(c,INK,x-3,y,7,2);
    box(c,DUST,x-2,y,4);
  }
  box(c,INK,x-5,floor-3,11,3);
  box(c,CUT,x-4,floor-3,9);
}

function clayJug(c:CanvasRenderingContext2D,x:number,y:number,h:number,w:number):void{
  for(let k=0;k<h;k++){
    const j=k<3?3:Math.max(3,w-Math.floor(Math.abs(h*.58-k)*.42));
    box(c,INK,x-j-1,y-h+k,j*2+2);
    box(c,k%6===0?'#a98165':CLAY,x-j,y-h+k,j*2);
    if(k>4&&k<h-2)box(c,CUT,x-j+1,y-h+k,2);
  }
  box(c,PEG,x-4,y-h,9);
}

function weavingStand(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number):void{
  if(![tx-3,tx-2,tx,tx+2,tx+3].every(x=>dry(r,x,f)))return;
  const y=px(f),top=y-3*TILE,l=px(tx-3),b=px(tx+3);
  // Real post and beam work. The middle, repaired and unrepaired cloth,
  // belongs to the live loom actor rather than this baked backdrop.
  stake(c,l,top,y);
  stake(c,b,top,y);
  box(c,INK,l-4,top,b-l+10,6);
  box(c,WOOD,l-3,top+1,b-l+7,4);
  box(c,CUT,l+1,top+1,b-l-2);
  const ties=[l+5,b-6];
  for(const u of ties){
    box(c,LINEN,u-2,top+3,4,15);
    box(c,CUT,u+1,top+6,2,10);
    box(c,INK,u-1,top+7,3,2);
    box(c,PEG,u-2,top+9,4);
  }
  // A potsherd and clay rinse jar at the left leg, not pickups and never in
  // the space reserved for the usable loom and hanging canopy mesh.
  clayJug(c,l-8,y,15,7);
  box(c,CLAY,l-17,y-3,6,3);
}

function groundThreads(c:CanvasRenderingContext2D,r:RoomDef,[a,b,f]:Span):void{
  for(let x=a;x<=b;x++)if(dry(r,x,f)){
    const s=hash2(x,f,166);
    if(s<.45)continue;
    const u=px(x),y=px(f);
    box(c,GREY,u+2,y-2,12,2);
    box(c,DUST,u+3+Math.floor(s*5),y-2,7);
    if(s>.72)box(c,CUT,u+7,y-3,4);
  }
}

function windStrip(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number,dir:1|-1):void{
  if(!dry(r,tx,f))return;
  const x=px(tx+.5),y=px(f),b=y-32;
  stake(c,x,b,y);
  // Knotted but stretched fabric points with the actual local wind;
  // neither a map arrow nor a collectible-looking white thread.
  for(let j=0;j<17;j++){
    const a=Math.floor(j/4),u=x+dir*j;
    box(c,j%4===0?LINEN:'#846b5a',u,b+3+a,1,5-Math.floor(j/9));
  }
  box(c,INK,x-1,b+3,3,3);
  box(c,LINEN,x-1,b+3,3);
}

function snag(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number,dir:1|-1):void{
  if(![tx,tx+dir].every(a=>dry(r,a,f)))return;
  const x=px(tx+.5),y=px(f);
  // A naturally snagging brush, on root, not a second wool pickup marker.
  for(const [a,b,v] of [[-5,6,9],[0,9,15],[4,15,12],[0,5,17]] as const){
    rail(c,INK,x+a*dir,y-2,x+b*dir,y-v,2);
    rail(c,WOOD,x+a*dir,y-3,x+b*dir,y-v-1);
  }
  box(c,CUT,x-5,y-3,12,2);
}

function heel(c:CanvasRenderingContext2D,r:RoomDef,x:number,y:number,u:number,v:number):boolean{
  if(at(r,x,y)!=='='||at(r,u,v)!=='#')return false;
  const a=px(x+.5),b=px(y)+4,s=px(u+(u<x?.96:.04)),t=px(v)+(v>y&&at(r,u,v-1)==='.'?-5:4);
  rail(c,INK,a,b,s,t,5);
  rail(c,WOOD,a,b-1,s,t-1,2);
  box(c,GREY,a-4,b-2,9,4);
  box(c,PEG,a-1,b-1,2);
  return true;
}

function cheeks(c:CanvasRenderingContext2D,r:RoomDef,[l,h]:readonly [number,number],steps:readonly number[],skipLastLeft=false):void{
  for(const f of steps)for(const [x,d] of [[l,-1],[h,1]] as const){
    if(skipLastLeft&&d<0&&f===steps.at(-1))continue;
    for(const o of [0,-1,1])if(heel(c,r,x,f,x+d,f+o))break;
  }
}

function stile(c:CanvasRenderingContext2D,r:RoomDef,x:number,row:number,f:number,steps:readonly number[]):void{
  if(at(r,x,row)!=='='||at(r,x,f)!=='#')return;
  const a=px(x+.5);
  stake(c,a,px(row)+3,px(f));
  for(const y of steps)if(at(r,x,y)==='='){
    box(c,INK,a-4,px(y)+2,9,4);
    box(c,WOOD,a-3,px(y)+2,7,2);
    box(c,PEG,a-1,px(y)+3,2);
  }
}

function mouth(c:CanvasRenderingContext2D,r:RoomDef,[x,first,last]:Span):void{
  const d=x===0?1:-1;
  if(at(r,x,first-1)!=='#'||!dry(r,x+d,last+1))return;
  const u=px(x+d+.5),y=px(first),end=px(last+1),edge=px(x+(d>0?1:0));
  stake(c,u,y-4,end);
  box(c,INK,Math.min(edge,u),y-5,Math.abs(edge-u),5);
  box(c,WOOD,Math.min(edge,u)+1,y-4,Math.abs(edge-u)-1,2);
  box(c,PEG,u-1,y-1,2);
}

function foldCollar(c:CanvasRenderingContext2D,r:RoomDef):void{
  const a=ASHT_FOLD_LAYOUT.woolCollar;
  const [l,h,f]=a.deck,roof=a.cap[2];
  // Light wooden hangers inside the chamber itself. No surrounding Fold
  // heart, flock footprint, challenge art or shutter state is added here.
  for(const x of [l,h]){
    if(at(r,x,roof)!=='#'||at(r,x,f)!=='=')continue;
    const u=px(x+.5),y=px(f)+4,top=px(roof+1);
    stake(c,u,top,y);
    box(c,GREY,u-5,top,11,3);
    box(c,WOOD,u-4,y-3,9,3);
    box(c,PEG,u-2,y-2,3);
  }
}

interface Neighbors {rock?:RoomDef;salt?:RoomDef;fold?:RoomDef}

/** Paint only physical props and authored safe returns; no active canopy,
 * yarn, old Fold encounter, gate state or quest information is baked. */
export function woolArchitecture(room:RoomDef,woolRoom:RoomDef|undefined,neighbors:Neighbors,base?:Painter):Painter|undefined{
  const native=isAuthoredWool(room),wool=native?room:woolRoom;
  const rock=isAuthoredWaterlineRock(room)?room:neighbors.rock;
  const salt=isAuthoredAshtSalt(room)?room:neighbors.salt;
  const fold=isAuthoredAshtFold(room)?room:neighbors.fold;
  const west=woolLinked(wool,rock,'rock'),down=woolLinked(wool,salt,'salt'),up=woolLinked(wool,fold,'fold');
  const rockSide=west&&room===rock,saltSide=down&&room===salt,foldSide=up&&room===fold;
  if(!native&&!rockSide&&!saltSide&&!foldSide)return base;
  return(c,glows)=>{
    if(!native)base?.(c,glows);
    c.save();
    if(native){
      const L=W.lower,F=W.forehall,y=W.loom[1]+1;
      weavingStand(c,room,W.loom[0],y);
      windStrip(c,room,W.gust[0]+2,y,1);
      snag(c,room,W.gust[2]-2,y,1);
      groundThreads(c,room,[8,67,y]);
      groundThreads(c,room,[8,25,L.floor]);
      const [sx,sy]=W.stake;
      if(dry(room,sx,sy+1))stake(c,px(sx+.5),px(sy+1)-23,px(sy+1));
      cheeks(c,room,L.shaft,L.treads);
      stile(c,room,L.shaft[1],L.treads[3],L.floor,[L.treads[3]]);
      if(west)mouth(c,room,W.rock.wool);
      if(down){
        const E=F.elbow,T=F.turn;
        cheeks(c,room,[E[0],E[1]],[E[2]]);
        stile(c,room,E[1],E[2],F.foot[2],[E[2],T[2]]);
      }
      if(up){
        const [a,b]=W.fold.wool;
        cheeks(c,room,[a,b],F.foldTreads.slice(0,2));
        stile(c,room,b,F.foldTreads[2],y,[F.foldTreads[2]]);
      }
    }
    if(rockSide){
      const [l,,,]=W.rock.collar;
      mouth(c,room,W.rock.rock);
      groundThreads(c,room,[l,W.rock.rock[0]-1,W.rock.rock[2]+1]);
    }
    if(saltSide){
      const [l,h]=W.salt.salt,steps=W.salt.chimney;
      cheeks(c,room,[l,h],steps,true);
      // The chimney opens into the old valve room at its last two boards.
      // A single rear foot now ties both to the same dry stone curb.
      const low=steps.slice(-2);
      stile(c,room,h,low[0]!,steps.at(-1)!+1,low);
    }
    if(foldSide)foldCollar(c,room);
    c.restore();
  };
}
