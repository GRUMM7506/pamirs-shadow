import { TILE } from '../config';
import { hash2 } from '../engine/rng';
import { isAuthoredEmptyNest } from '../world/empty-nest-route';
import type { RoomDef } from '../world/room';
import { isAuthoredTugaiOxbow } from '../world/tugai-oxbow-route';
import { isAuthoredWillow, WILLOW_GATE, WILLOW_LAYOUT as W } from '../world/willow-route';
import { line } from './bossfx';
import type { SceneGlow } from './scenery';

type Painter=(c:CanvasRenderingContext2D,glows:SceneGlow[])=>void;
type Face=readonly [number,number,number];
const tile=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
const px=(n:number)=>Math.round(n*TILE);
const pick=(color:string,c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number)=>{
  c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
};
function stroke(c:CanvasRenderingContext2D,color:string,x:number,y:number,z:number,w:number,width=1):void{
  c.fillStyle=color;line(c,x,y,z,w,width);
}

const BARK='#3c4131', BARK_LIGHT='#66634a', REED='#697156';
const RIM='#a18c61';
export const WILLOW_WATER='#416b68';
const SILT='#4e5e50';

function openFace(r:RoomDef,[a,b,k]:Face,side:'edge'|'roof'):boolean{
  const open=side==='roof'
    ? Array.from({length:b-a+1},(_,i)=>tile(r,a+i,k)).every(t=>t==='.')
    : Array.from({length:k-b+1},(_,i)=>tile(r,a,b+i)).every(t=>t==='.');
  const [x,y,w,h]=side==='roof'?[a,k,b-a+1,1]:[a,b,1,k-b+1];
  return open&&(r.ents??[]).some(e=>e.type==='gate'&&e.flag===WILLOW_GATE&&e.x===x&&
    e.y===y&&(e.w??1)===w&&e.h===h);
}

function bracket(r:RoomDef,c:CanvasRenderingContext2D,tx:number,f:number,rock:number,at:number):void{
  if(tile(r,tx,f)!=='='||tile(r,rock,at)!=='#')return;
  const x=px(tx+.5),y=px(f)+4, end=px(rock+(rock<tx?.98:rock>tx?.03:.5)), z=px(at)+5;
  stroke(c,'#3b3d33',x,y,end,z,5);
  stroke(c,'#6e694e',x,y-1,end,z-1,2);
  pick('#827252',c,x-4,y-3,8,3);
  pick('#ada177',c,x-2,y-2,2,1);
}

function dryRim(r:RoomDef,c:CanvasRenderingContext2D,l:number,rr:number,f:number):void{
  for(let x=l;x<=rr;x++){
    if(tile(r,x,f)!=='#'||tile(r,x,f-1)!=='.')continue;
    const y=px(f), left=px(x);
    const h=hash2(x,f,716);
    pick('#574e3e',c,left+1,y-2,13,2);
    pick(RIM,c,left+2+Math.floor(h*5),y-2,6,1);
    if(x%3===0){
      for(let i=0;i<4;i++){
        const u=left+9+i;
        stroke(c,i%2===0?REED:'#7a7d56',u,y-1,u+(i-1)*3,y-7-Math.floor(hash2(x,i,715)*7));
      }
    }
  }
}

/** The hanging sprays belong to a trunk visibly rooted against the west face of the return shaft. */
function willow(c:CanvasRenderingContext2D,r:RoomDef):void{
  const rootX=W.roots.span[0], floor=W.roots.floor;
  if(tile(r,rootX,floor)!=='#'||tile(r,rootX,floor-1)!=='.')return;
  const x=px(rootX),f=px(floor);
  const trunk=[
    [11,0],[4,-28],[8,-58],[4,-94],[12,-125],[5,-151],[10,-181],[2,-210],[8,-237],[8,-257],
  ] as const;
  for(let i=1;i<trunk.length;i++){
    const [a,b]=trunk[i-1]!,[d,e]=trunk[i]!;
    stroke(c,'#303c32',x+a,f+b,x+d,f+e,Math.max(5,15-Math.floor(i*.94)));
    stroke(c,BARK_LIGHT,x+a+3,f+b-1,x+d+2,f+e-1,Math.max(1,3-Math.floor(i/4)));
    if(i<6)stroke(c,'#494b39',x+a-2,f+b-1,x+d-1,f+e,2);
  }
  stroke(c,BARK,x+11,f-6,x+33,f,7);
  stroke(c,BARK,x+8,f-5,x-5,f,5);
  stroke(c,'#70684b',x+9,f-8,x+27,f-1,2);
  const arms=[
    [9,-246,-44,-278,-69,-270],[8,-250,39,-279,67,-268],[7,-236,-25,-266,-49,-253],
    [10,-233,29,-260,49,-247],[5,-225,27,-237,68,-233],
  ] as const;
  for(let a=0;a<arms.length;a++){
    const [l,t,m,n,r,p]=arms[a]!;
    stroke(c,'#374536',x+l,f+t,x+m,f+n,5);
    stroke(c,'#4e5b41',x+m,f+n,x+r,f+p,3);
    for(let i=0;i<9;i++){
      const k=i/8,h=hash2(a,i,156);
      const bx=x+m+(r-m)*k, by=f+n+(p-n)*k, len=12+Math.floor(h*26);
      const sway=(a%2?1:-1)*(4+Math.floor(h*8));
      stroke(c,'#42563e',bx,by,bx+sway,by+len,1);
      for(let j=3;j<len;j+=3){
        const col=j%2===0?'#777e51':'#556747';
        pick(col,c,bx+sway*j/len+(j%2?-3:1),by+j,3+(j%5===0?2:0),1);
      }
    }
  }
}

function artBetween(r:RoomDef,c:CanvasRenderingContext2D,linkNest:boolean,linkOxbow:boolean):void{
  // These rims are backdrop coloration under actual collision, not extra stepping stones.
  for(const [l,right,f] of [...W.banks,W.lowBank])dryRim(r,c,l,right,f);
  willow(c,r);
  const [left,right]=W.roots.span;
  for(const f of W.roots.treads){
    bracket(r,c,left,f,left-1,f+1);
    bracket(r,c,right,f,right+1,f+1);
  }
  const foot=W.roots.treads.at(-1)!;
  bracket(r,c,right,foot,right,W.roots.floor);
  if(linkOxbow){
    const roofBed=W.banks.at(-1)![2],[l,rgt]=W.roofTreads[0],headers=W.roofTreads[0][2];
    for(const [x,d] of [[l,-1],[rgt,1]] as const){
      const socket=x+d;
      if(tile(r,socket,roofBed)!=='#')continue;
      // Thin rear rails are bedded into the dry roof rim, not suspended in the open mouth.
      const pin=px(socket+(d>0?.16:.84)),y=px(headers),base=px(roofBed);
      pick('#3d4538',c,pin-2,y-2,4,base-y+4);
      pick('#6d6a51',c,pin,y,1,base-y);
      pick('#827252',c,pin-4,base-4,8,3);
      for(const [,,f] of W.roofTreads){
        if(tile(r,x,f)!=='=')continue;
        const end=px(x+.5),sy=px(f)+3;
        stroke(c,'#4f4c3d',pin,sy,end,sy,3);
        pick('#847354',c,end-3,sy-1,6,3);
      }
    }
  }
  if(linkNest){
    dryRim(r,c,86,88,11);
    for(const x of [86,88]){
      if(tile(r,x,11)!=='#'||tile(r,x,10)!=='.')continue;
      const u=px(x+.5),y=px(11);
      stroke(c,BARK,u,y,u-4,y-10,4);
      stroke(c,BARK_LIGHT,u+1,y-1,u-3,y-9);
    }
  }
  const [l,top,edge,bottom]=W.shallows;
  for(let y=top;y<=bottom;y++)for(let x=l;x<=edge;x++){
    if(tile(r,x,y)!=='~'||tile(r,x,y+1)!=='#')continue;
    const left=px(x),floor=px(y+1);
    for(let i=0;i<4;i++){
      const h=hash2(x,i,156);
      pick(i%2?SILT:'#3c5751',c,left+2+Math.floor(h*9),floor-4-(i%2)*3,3+i%2,1);
    }
  }
}

export function willowArchitecture(room:RoomDef,willowRoom?:RoomDef,nestRoom?:RoomDef,
  oxbowRoom?:RoomDef,base?:Painter):Painter|undefined{
  const native=isAuthoredWillow(room),willow=native?room:willowRoom;
  if(!willow||!isAuthoredWillow(willow))return base;
  const nest=isAuthoredEmptyNest(room)?room:nestRoom;
  const oxbow=isAuthoredTugaiOxbow(room)?room:oxbowRoom;
  const pairNest=!!nest&&isAuthoredEmptyNest(nest)&&openFace(nest,W.nest.nest,'edge')&&openFace(willow,W.nest.willow,'edge');
  const pairOxbow=!!oxbow&&isAuthoredTugaiOxbow(oxbow)&&openFace(oxbow,W.oxbow.oxbow,'roof')&&openFace(willow,W.oxbow.willow,'roof');
  const nestApron=room===nest&&pairNest,oxbowApron=room===oxbow&&pairOxbow;
  if(!native&&!nestApron&&!oxbowApron)return base;
  return(c,glows)=>{
    // Standalone Willow must not inherit archived same-ID doors/graphics.
    if(!native)base?.(c,glows);
    c.save();
    if(native)artBetween(room,c,pairNest,pairOxbow);
    if(nestApron){
      dryRim(room,c,1,11,11);
      for(const tx of [2,8]){
        if(tile(room,tx,11)!=='#'||tile(room,tx,10)!=='.')continue;
        const x=px(tx+.5),y=px(11);
        stroke(c,'#3e4538',x,y,x-4,y-10,4);
        stroke(c,'#747356',x-2,y-1,x-3,y-10);
      }
    }
    if(oxbowApron){
      const [l,r,f]=W.oxbowBoard;
      bracket(room,c,l,f,l-1,f+1);
      bracket(room,c,r,f,r+1,f+1);
      dryRim(room,c,101,102,46);dryRim(room,c,107,108,46);
    }
    c.restore();
  };
}

/** Restrained lives-in-water rings, clipped to the actual natural pocket only. */
export function drawWillowPoolRipples(c:CanvasRenderingContext2D,r:RoomDef,camX:number,camY:number,time:number):void{
  if(!isAuthoredWillow(r))return;
  const [first,y,last,bottom]=W.shallows;
  if(y!==bottom)return;
  if(!Array.from({length:last-first+1},(_,i)=>tile(r,first+i,y)).every(v=>v==='~'))return;
  const top=px(y)-camY,left=px(first)-camX,right=px(last+1)-camX;
  c.save();c.beginPath();c.rect(left,top,right-left,TILE);c.clip();
  for(const [tx,offset] of [[23.87,0],[25.1,61]] as const){
    const t=(time+offset)%121;
    if(t>=48)continue;
    const radius=2+Math.floor(t/6),cy=top+5,cx=px(tx)-camX;
    c.globalAlpha=(1-t/48)*.65;
    for(let j=-radius;j<=radius;j++){
      const k=Math.min(2,Math.floor(Math.sqrt(radius*radius-j*j)/3));
      pick('#a7bcb0',c,cx+j,cy-k,1,1);
      if(k>0)pick('#74988f',c,cx+j,cy+k,1,1);
    }
  }
  c.restore();
}
