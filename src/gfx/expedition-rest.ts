import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {restLinked} from '../story/expedition-rest-route';
import {REST_LAYOUT as R,isAuthoredRest} from '../world/rest-route';
import type {RoomDef} from '../world/room';
import {VAULT_WORKSHOP_OPEN,isAuthoredVault} from '../world/vault-route';
import {line} from './bossfx';
import type {SceneGlow} from './scenery';

type Painter=(c:CanvasRenderingContext2D,g:SceneGlow[])=>void;
type Tread={readonly span:readonly [number,number];readonly treads:readonly number[];readonly floor:number};
const INK='#382d33', HEART='#61473e', WOOD='#835e51', OCHRE='#b48b6d';
const CLAY='#9c6959', PLASTER='#a58b80', IRON='#686069';
const t=(a:number)=>Math.round(a*TILE);
const at=(room:RoomDef,x:number,y:number)=>room.rows[y]?.[x];
const dry=(r:RoomDef,x:number,y:number)=>at(r,x,y)==='#'&&at(r,x,y-1)==='.';

function px(c:CanvasRenderingContext2D,s:string,x:number,y:number,w:number,h=1):void{
  if(w<=0||h<=0)return;
  c.fillStyle=s;c.fillRect(Math.round(x),Math.round(y),Math.round(w),h);
}
function stroke(c:CanvasRenderingContext2D,s:string,x:number,y:number,u:number,v:number,w:number):void{
  c.fillStyle=s;line(c,x,y,u,v,w);
}

function post(c:CanvasRenderingContext2D,x:number,top:number,floor:number):void{
  px(c,INK,x-3,top,7,floor-top);
  px(c,HEART,x-2,top+1,5,floor-top-2);
  px(c,WOOD,x-1,top+1,2,floor-top-3);
  for(let y=top+5;y<floor-4;y+=10)px(c,INK,x-2,y,5,1);
  px(c,IRON,x-4,top,9,3);
  px(c,WOOD,x-4,floor-2,9,2);
}

function quietBench(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [tx,y]=R.bench,f=y+1,x=t(tx+.5),v=t(f);
  if(![tx-2,tx-1,tx,tx+1].every(a=>dry(r,a,f)))return;
  // Local sitting settles six pixels west of the marker. Leave the actual seat
  // plainly visible behind the hero, not a second actor or interactive prop.
  post(c,x-23,v-10,v);post(c,x+14,v-10,v);
  px(c,INK,x-29,v-12,50,5);
  px(c,WOOD,x-28,v-12,48,3);
  px(c,OCHRE,x-26,v-12,44);
  px(c,HEART,x-20,v-10,12);
  px(c,HEART,x+2,v-10,12);
  px(c,OCHRE,x-24,v-9,3);
  px(c,OCHRE,x+14,v-9,3);
}

function table(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [tx,y]=R.shelf,f=y+1,x=t(tx+.5),v=t(f);
  if(![tx-1,tx,tx+1].every(a=>dry(r,a,f)))return;
  post(c,x-14,v-12,v);post(c,x+15,v-12,v);
  px(c,INK,x-20,v-15,41,4);
  px(c,WOOD,x-19,v-15,39,2);
  // A worn low weighing bowl. This is the empty domestic tool, not an observed impression.
  for(let i=0;i<7;i++){
    const a=Math.floor(i/2);
    px(c,i%2?CLAY:HEART,x-18+a,v-22+i,18-2*a);
  }
  px(c,INK,x-19,v-23,20,2);
  px(c,PLASTER,x-16,v-23,14);
  px(c,IRON,x-15,v-22,10);
  // A shaded jar with an old ceramic shoulder and one slight, uneven rim.
  for(let i=0;i<20;i++){
    const d=i<4?4:i<8?6:i>16?6:8;
    px(c,INK,x+9-d,v-35+i,d*2+1);
    px(c,i%3===0?'#8d6357':'#7f5850',x+10-d,v-35+i,d*2-1);
    if(i>=6&&i<=15)px(c,'#a77562',x+11-d,v-35+i,2);
  }
  px(c,WOOD,x+3,v-35,12);
  px(c,HEART,x+6,v-34,7);
}

function settledPlaster(c:CanvasRenderingContext2D,r:RoomDef):void{
  const f=R.floor,v=t(f);
  for(let tx=19;tx<=28;tx++)if(dry(r,tx,f)){
    const x=t(tx),n=hash2(tx,f,164);
    // Thin floor wash ties bench, shelf and jar to the same plastered wall.
    px(c,'#785f5b',x+1,v-4-Math.floor(n*3),14,4+Math.floor(n*3));
    px(c,PLASTER,x+3,v-4,7+Math.floor(n*5));
    if(n>.45)px(c,'#c6a18a',x+5,v-2,2);
  }
  for(const tx of [19,28]){
    if(!dry(r,tx,f)||at(r,tx,4)!=='#')continue;
    const x=t(tx+.5),spring=t(5);
    post(c,x,spring,v);
    px(c,WOOD,x-8,spring,17,5);
    px(c,OCHRE,x-7,spring+1,14);
  }
}

function tooth(c:CanvasRenderingContext2D,r:RoomDef,x:number,y:number,sx:number,sy:number):boolean{
  if(at(r,x,y)!=='='||at(r,sx,sy)!=='#')return false;
  const u=t(x+.5),v=t(y)+3,a=t(sx+(sx<x?.94:.06)),b=t(sy)+(sy>y&&at(r,sx,sy-1)==='.'?-5:5);
  stroke(c,INK,u,v,a,b,4);stroke(c,WOOD,u,v-1,a,b-1,2);
  px(c,IRON,u-4,v-1,9,4);
  px(c,OCHRE,u-1,v,2);
  return true;
}

function knees(c:CanvasRenderingContext2D,r:RoomDef,tread:Tread):void{
  const [a,b]=tread.span;
  for(const y of tread.treads)for(const [x,d] of [[a,-1],[b,1]] as const)
    for(const dy of [0,-1,1])if(tooth(c,r,x,y,x+d,y+dy))break;
}

function foot(c:CanvasRenderingContext2D,r:RoomDef,x:number,y:number,f:number,treads:readonly number[]):void{
  if(at(r,x,y)!=='='||!dry(r,x,f))return;
  const u=t(x+.5);
  post(c,u,t(y)+4,t(f));
  for(const y0 of treads)if(at(r,x,y0)==='='){
    px(c,INK,u-5,t(y0)+3,11,4);
    px(c,WOOD,u-4,t(y0)+3,9,2);
    px(c,OCHRE,u-1,t(y0)+4,2);
  }
}

function serviceRunnel(c:CanvasRenderingContext2D,r:RoomDef):void{
  // Low scuffed limestone on the real f26 U-turn, no impression, light or sidelong exit.
  const f=R.service.entry.floor,y=t(f);
  for(let x=93;x<=107;x++)if(dry(r,x,f)){
    const h=hash2(x,f,164);
    px(c,'#5c4f58',t(x)+2,y-2,12,2);
    if(h>.55)px(c,'#9b8177',t(x)+4,y-2,4);
  }
}

function workshopGrille(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [x,y,w,h]=R.workshopGrille;
  if(!r.ents?.some(e=>e.type==='gate'&&e.x===x&&e.y===y&&e.w===w&&e.h===h&&e.flag===VAULT_WORKSHOP_OPEN))return;
  if(at(r,x-1,y)!=='#'||at(r,x+w,y)!=='#')return;
  // Dark iron seat on opposite stone edges only. The gate actor draws the
  // actual moving grille; mark nothing in its plane and promise no shortcut.
  const z=t(y)+3;
  px(c,IRON,t(x)-3,z,3,8);
  px(c,IRON,t(x+w),z,3,8);
  px(c,INK,t(x)-2,z+2,2,4);
  px(c,INK,t(x+w)+1,z+2,2,4);
}

export function restArchitecture(room:RoomDef,restRoom?:RoomDef,vaultRoom?:RoomDef,base?:Painter):Painter|undefined{
  const native=isAuthoredRest(room),rest=native?room:restRoom,vault=isAuthoredVault(room)?room:vaultRoom;
  const linked=restLinked(rest,vault),side=linked&&room===vault;
  if(!native&&!side)return base;
  return(c,glows)=>{
    if(!native)base?.(c,glows);
    c.save();
    if(native){
      settledPlaster(c,room);
      quietBench(c,room);
      table(c,room);
      if(linked){
        const [a,b]=R.vault.rest;
        knees(c,room,{span:[a,b],treads:[R.treads[0]],floor:R.floor});
        foot(c,room,b,R.treads[1],R.floor,R.treads);
      }
    }
    if(side){
      const q=R.service;
      knees(c,room,q.entry);
      knees(c,room,q.turn);
      knees(c,room,q.west);
      foot(c,room,q.turn.span[1],q.turn.treads.at(-1)!,q.turn.floor,q.turn.treads);
      foot(c,room,q.west.span[1],q.west.treads.at(-1)!,q.west.floor,q.west.treads);
      const [a,b,f]=q.vaultLip;
      knees(c,room,{span:[a,b],treads:[f],floor:f});
      serviceRunnel(c,room);
      workshopGrille(c,room);
    }
    c.restore();
  };
}
