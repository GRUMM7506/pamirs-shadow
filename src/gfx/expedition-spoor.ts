import { TILE } from '../config';
import { hash2 } from '../engine/rng';
import type { RoomDef } from '../world/room';
import { isAuthoredSpoor, SPOOR_GATE, SPOOR_LAYOUT as S } from '../world/spoor-route';
import { isAuthoredWillow } from '../world/willow-route';
import type { SceneGlow } from './scenery';

export type SpoorPainter=(ctx:CanvasRenderingContext2D,glows:SceneGlow[])=>void;
type Track=readonly [x:number,floor:number,direction:-1|1,fresh:boolean];
type Bank=readonly [left:number,right:number,floor:number];
type Brace=readonly [boardX:number,boardFloor:number,stoneX:number,stoneY:number];
type Wet=readonly [left:number,top:number,right:number,bottom:number];
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
const p=(n:number)=>Math.round(n*TILE);
const dot=(c:CanvasRenderingContext2D,color:string,x:number,y:number,w=1,h=1):void=>{
  c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
};
function stroke(c:CanvasRenderingContext2D,color:string,x:number,y:number,s:number,t:number,w=1):void{
  const len=Math.max(1,Math.ceil(Math.max(Math.abs(s-x),Math.abs(t-y))));
  for(let i=0;i<=len;i++)dot(c,color,x+(s-x)*i/len,y+(t-y)*i/len,w,w);
}

export function spoorHoof(c:CanvasRenderingContext2D,cx:number,y:number,dir:-1|1,fresh:boolean):void{
  const point=(color:string,l:number,t:number,w=1,h=1)=>dot(c,color,cx+(dir>0?l:-l-w+1),y+t,w,h);
  // Blunt heel, rounded split toes. Unequal length keeps the print organic; there's no drawn arrow.
  const pit=fresh?'#443b2e':'#575143',edge=fresh?'#76634a':'#66604c';
  point(edge,-7,1,14,4);
  point(pit,-6,0,9,3);point(pit,-4,3,11,2);
  point(pit,2,0,4,2);point(pit,4,3,4,1);
  point(edge,4,2,3,1);
  if(fresh){
    // Loose wet earth piles on the departing side; sharp, little displaced clods contrast the wash.
    point('#ad8d63',-9,-1,3);point('#8c7452',-11,0,2,2);
    point('#a2845f',-13,-2,2);point('#bea078',-15,-1);
    point('#827052',-12,3,3);point('#997656',-9,4,2);
  }else{
    point('#77705a',-5,0,2);point('#79745e',2,3,2);
    point('#69634e',9,2,2);
  }
}

function tracks(c:CanvasRenderingContext2D,r:RoomDef,sites:readonly Track[]):void{
  for(const [x,f,dir,fresh] of sites){
    // Only a genuine dry stone shelf carries track silhouettes. Do not paint clues in previewed rock or water.
    const tile=Math.floor(x);
    if(at(r,tile,f)!=='#'||at(r,tile,f-1)!=='.')continue;
    spoorHoof(c,p(x),p(f)-6,dir,fresh);
  }
}

function dryRim(c:CanvasRenderingContext2D,r:RoomDef,bank:Bank):void{
  const [l,rr,f]=bank;
  for(let x=l;x<=rr;x++){
    if(at(r,x,f)!=='#'||at(r,x,f-1)!=='.')continue;
    const x0=p(x),y=p(f),s=hash2(x,f,157);
    dot(c,'#5e5740',x0+2,y-2,11,2);
    dot(c,'#8e805a',x0+2+Math.floor(s*5),y-2,5);
    if(x%4===0)for(let i=0;i<3;i++){
      stroke(c,i===1?'#777955':'#5e704d',x0+6+i,y-2,x0+3+i*4,y-6-Math.floor(hash2(i,x,157)*7));
    }
  }
}
function brace(c:CanvasRenderingContext2D,r:RoomDef,points:readonly Brace[]):void{
  for(const [x,f,rock,y] of points){
    if(at(r,x,f)!=='='||at(r,rock,y)!=='#')continue;
    const u=p(x+.5),v=p(f)+4,s=p(rock+(rock<x?.98:rock>x?.04:.5)),t=p(y)+6;
    stroke(c,'#3b4237',u,v,s,t,5);stroke(c,'#73684d',u,v-1,s,t-1,2);
    dot(c,'#a89167',u-2,v-2,4,2);
  }
}
function wetReeds(c:CanvasRenderingContext2D,r:RoomDef,wet:Wet):void{
  const [l,t,rr,b]=wet;
  for(let y=t;y<=b;y++)for(let x=l;x<=rr;x++){
    if(at(r,x,y)!=='~')continue;
    const u=p(x),v=p(y),s=hash2(x,y,157);
    dot(c,'#4e6254',u+2+Math.floor(s*7),v+TILE-3,5,2);
    if((x!==l&&x!==rr)||at(r,x,y+1)!=='#')continue;
    const end=v+TILE-2;
    for(let i=0;i<6;i++){
      const tip=u+3+i*2,height=11+Math.floor(hash2(x,i,156)*12);
      stroke(c,i%2===0?'#506a56':'#64785d',u+7,end,tip,end-height);
      if(i%2===0)dot(c,'#89795a',tip-1,end-height-2,2,4);
    }
  }
}

function face(r:RoomDef,x:number,t:number,b:number):boolean{
  return Array.from({length:b-t+1},(_,i)=>at(r,x,t+i)).every(tile=>tile==='.')&&
    (r.ents??[]).some(e=>e.type==='gate'&&e.flag===SPOOR_GATE&&e.x===x&&e.y===t&&(e.w??1)===1&&e.h===b-t+1);
}
function willowSill(c:CanvasRenderingContext2D,r:RoomDef):void{
  dryRim(c,r,[1,10,28]);
  for(const x of [3,8]){
    if(at(r,x,28)!=='#'||at(r,x,27)!=='.')continue;
    const u=p(x+.5),y=p(28);
    stroke(c,'#424839',u,y,u-6,y-15,3);
    stroke(c,'#736b4d',u+2,y-1,u-5,y-15);
    stroke(c,'#59684d',u-5,y-13,u-13,y-20);
    stroke(c,'#706e50',u-5,y-7,u+3,y-18);
  }
}
function shelter(c:CanvasRenderingContext2D,r:RoomDef):void {
  const {span:[l,rr],treads,floor}=S.shaft, f=treads.at(-1)!;
  for(const x of [l,rr]){
    if(at(r,x,f)!=='='||at(r,x,floor)!=='#')continue;
    const u=p(x+.5),y=p(f);
    stroke(c,'#444638',u,p(floor),u+1,y+3,4);
    stroke(c,'#72694d',u+1,p(floor)-3,u+3,y+6);
    stroke(c,'#54634d',u+2,y+16,u-7,y+4,2);
    stroke(c,'#5f694e',u+2,y+17,u+9,y+7,2);
  }
}

export function spoorArchitecture(room:RoomDef,spoorRoom?:RoomDef,willowRoom?:RoomDef,
  base?:SpoorPainter):SpoorPainter|undefined{
  const native=isAuthoredSpoor(room);
  const spoor=native?room:spoorRoom,willow=isAuthoredWillow(room)?room:willowRoom;
  if(!spoor||!isAuthoredSpoor(spoor))return base;
  const linked=!!willow&&isAuthoredWillow(willow)&&face(spoor,...S.willow.spoor)&&face(willow,...S.willow.willow);
  const approach=room===willow&&linked;
  if(!native&&!approach)return base;
  return(c,glows)=>{
    if(!native)base?.(c,glows);
    c.save();
    if(approach)willowSill(c,room);
    if(native){
      const [x,y]=S.track;
      const f=y+1;
      dryRim(c,room,[x-5,x+7,f]);
      tracks(c,room,[[x-1.1,f,-1,true],[x+.15,f,-1,true],[x+1.3,f,-1,true],
        [x+3.2,f,1,false],[x+4.24,f,1,false],[x+5.1,f,1,false]]);
      if(linked){dryRim(c,room,[79,88,11]);}
      dryRim(c,room,S.boarLane);
      shelter(c,room);
      // These two lip boards project into open galleries. Their rear knees
      // reach the real f28 shoulder and the lower right clay wall.
      const [shaftLeft,shaftRight]=S.shaft.span;
      brace(c,room,[[shaftLeft,26,shaftLeft-1,28],[shaftRight,40,shaftRight+2,41]]);
      const [l,r,floor]=S.westRefuge,bed=S.shaft.floor;
      brace(c,room,[[l,floor,l,bed],[r,floor,r,bed]]);
      wetReeds(c,room,S.shallows);
      // No painter for the breakable face or beyond it: native break material remains the hint,
      // and an unrevealed sketch never leaks through the static scenery layer.
    }
    c.restore();
  };
}
