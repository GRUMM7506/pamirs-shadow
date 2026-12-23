import { TILE } from '../config';
import { hash2 } from '../engine/rng';
import type { SaveData } from '../game/save';
import { wavesPatternKnown } from '../story/expedition-waves';
import type { RoomDef } from '../world/room';
import { isAuthoredSpoor } from '../world/spoor-route';
import { isAuthoredWaves,WAVES_GATE,WAVES_LAYOUT as W } from '../world/waves-route';
import { line } from './bossfx';
import type { SceneGlow } from './scenery';

type Painter=(c:CanvasRenderingContext2D,glows:SceneGlow[])=>void;
type Bank=readonly [number,number,number];
const cell=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
const p=(x:number)=>Math.round(x*TILE);
function ink(c:CanvasRenderingContext2D,style:string,x:number,y:number,w:number,h:number):void{
  c.fillStyle=style;c.fillRect(Math.round(x),Math.round(y),w,h);
}
const DRY_EDGE='#998661';
export const WAVES_POOL_COLOR='#486f67';
const WET_REED='#536e5c';
const IRON='#555c48';

function bank(c:CanvasRenderingContext2D,r:RoomDef,[l,rr,f]:Bank,cool=false):void{
  for(let x=l;x<=rr;x++){
    if(cell(r,x,f)!=='#'||cell(r,x,f-1)!=='.')continue;
    const tx=p(x),y=p(f),salt=hash2(x,f,158);
    ink(c,cool?'#555844':'#5f533c',tx+1,y-2,14,2);
    ink(c,cool?'#88876b':DRY_EDGE,tx+2+Math.floor(salt*5),y-2,5,1);
    // Sparse and low: warm/cool bank rims never resemble a hazard or a third playable ledge.
    if(x%4!==1)continue;
    for(let i=0;i<3;i++){
      c.fillStyle=i===0?'#747856':'#606e4e';
      line(c,tx+7+i,y-2,tx+3+i*4,y-6-Math.floor(hash2(f,x+i,159)*5));
    }
  }
}

function roots(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number,rock:number,ground:number):void{
  if(cell(r,tx,f)!=='='||cell(r,rock,ground)!=='#')return;
  const x=p(tx+.5),y=p(f)+4,z=p(rock+(rock===tx?.5:rock<tx?.96:.04)),g=p(ground)+3;
  c.fillStyle='#3c4337';line(c,x,y,z,g,5);
  c.fillStyle='#777359';line(c,x+1,y-1,z+1,g-2,2);
  ink(c,IRON,x-4,y-2,8,4);
  ink(c,'#ac9870',x-2,y-1,2,1);
}
function reeds(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [left,top,right,bottom]=W.underpass.wet;
  for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
    if(cell(r,x,y)!=='~')continue;
    const u=p(x),v=p(y),h=hash2(x,y,158);
    ink(c,'#3d6056',u+3+Math.floor(h*7),v+TILE-3,4,1);
    ink(c,'#5d7360',u+1+Math.floor(h*7),v+3,3,1);
    if((x!==left&&x!==right)||cell(r,x,y+1)!=='#')continue;
    for(let i=0;i<5;i++){
      const tip=u+3+i*3,k=Math.floor(hash2(x,i,158)*10)+8;
      c.fillStyle=i%2?'#6c7f61':WET_REED;
      line(c,u+7,v+TILE-1,tip,v+TILE-1-k);
      if(i%2===0)ink(c,'#847758',tip,v+TILE-k-4,2,3);
    }
  }
}
function link(r:RoomDef,[x,t,b]:readonly [number,number,number]):boolean{
  return Array.from({length:b-t+1},(_,i)=>cell(r,x,t+i)).every(t=>t==='.')&&
    !!r.ents?.find(e=>e.type==='gate'&&e.flag===WAVES_GATE&&e.x===x&&e.y===t&&(e.w??1)===1&&e.h===b-t+1);
}
function porch(c:CanvasRenderingContext2D,r:RoomDef,l:number,rr:number,f:number):void{
  bank(c,r,[l,rr,f],true);
  for(const x of [l+1,rr-1]){
    if(cell(r,x,f)!=='#'||cell(r,x,f-1)!=='.')continue;
    const u=p(x+.5),y=p(f);
    c.fillStyle='#4b5240';line(c,u,y,u+3,y-10,3);
    c.fillStyle='#7b7757';line(c,u+1,y-2,u+3,y-10);
  }
}

export function wavesArchitecture(room:RoomDef,wavesRoom?:RoomDef,spoorRoom?:RoomDef,base?:Painter):Painter|undefined{
  const native=isAuthoredWaves(room);
  const waves=native?room:wavesRoom,spoor=isAuthoredSpoor(room)?room:spoorRoom;
  if(!waves||!isAuthoredWaves(waves))return base;
  const connected=!!spoor&&isAuthoredSpoor(spoor)&&link(waves,W.spoor.waves)&&link(spoor,W.spoor.spoor);
  const apron=connected&&room===spoor;
  if(!native&&!apron)return base;
  return(c,glows)=>{
    if(!native)base?.(c,glows);
    c.save();
    if(apron){
      porch(c,room,...W.spoorBank.landing);
      const [l,r,f]=W.spoorBank.board, bed=W.spoorBank.landing[2]+1;
      roots(c,room,l,f,l-1,bed);
      roots(c,room,r,f,r,bed+1);
      // The new middle of the dry catwalk is visibly planted in the clay below.
      const [left,right,deck]=W.spoorBank.catwalk;
      for(const x of [left+6,right-6])roots(c,room,x,deck,x,bed+1);
    }
    if(native){
      for(let i=0;i<W.banks.length;i++)bank(c,room,W.banks[i]!,i===1);
      const [refugeLeft,refugeRight,refugeFloor]=W.refuge;
      for(const tx of [refugeLeft,refugeRight])roots(c,room,tx,refugeFloor,tx,W.arena[2]);
      const {west,east,treads,floor,bridge,wet}=W.underpass;
      for(const [l,rr] of [west,east]){
        for(const f of treads){
          roots(c,room,l,f,l-1,f+1);
          roots(c,room,rr,f,rr+1,f+1);
        }
        roots(c,room,rr,treads.at(-1)!,rr,floor);
      }
      const [bL,bR,bF]=bridge;
      roots(c,room,bL,bF,bL-1,bF+1);
      roots(c,room,bR,bF,bR+1,bF+1);
      bank(c,room,[west[0],bL-1,wet[1]],true);
      bank(c,room,[bR+1,east[1],wet[1]],true);
      reeds(c,room);
      if(connected)porch(c,room,82,88,W.spoor.waves[2]+1);
      // No chalk marks or scenery on the future Net face: its real roof remains stone.
    }
    c.restore();
  };
}

/** A leather remnant shown by the real actor only, never in a static adjacent preview. */
export function drawWavesTrialPattern(c:CanvasRenderingContext2D,r:RoomDef,save:Pick<SaveData,'flags'>,
  camX:number,camY:number):void{
  if(!isAuthoredWaves(r)||!wavesPatternKnown(save))return;
  const [tx,ty]=W.pattern;
  if(cell(r,tx,ty)!=='.'||cell(r,tx,ty+1)!=='#')return;
  const x=p(tx+.5)-camX,f=p(ty+1)-camY;
  // A stitched saddle fragment laid over a tiny grounded wooden trestle.
  ink(c,'#584a3a',x-9,f-3,5,3);ink(c,'#584a3a',x+5,f-3,5,3);
  c.fillStyle='#6d5c42';line(c,x-6,f-2,x-8,f-15,3);line(c,x+7,f-2,x+7,f-15,3);
  ink(c,'#564236',x-12,f-19,24,11);
  ink(c,'#9f6d52',x-11,f-18,22,7);
  ink(c,'#be9a6c',x-10,f-18,20,1);
  ink(c,'#78533d',x-10,f-12,20,2);
  const y=f-15;
  c.fillStyle='#d0ad73';
  // The two embroidered waves visibly meet at the only buckle loop.
  for(const side of [-1,1]){
    const edge=x+side*9,crest=x+side*6,join=x+side*2;
    line(c,edge,y+1,crest,y-2);line(c,crest,y-2,join,y);
  }
  line(c,x-2,y,x,y-2);line(c,x,y-2,x+2,y);
  line(c,x+2,y,x,y+2);line(c,x,y+2,x-2,y);
  ink(c,'#6b6750',x,y,1,1);
}
