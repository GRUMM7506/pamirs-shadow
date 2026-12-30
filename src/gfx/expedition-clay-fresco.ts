import { TILE } from '../config';
import { hash2 } from '../engine/rng';
import { CLAY_LAYOUT as C,CLAY_LIFT_GATE,CLAY_WEST_GATE,isAuthoredClay } from '../world/clay-route';
import { isAuthoredFannSaltLift } from '../world/fann-salt-lift';
import type { RoomDef } from '../world/room';
import { line } from './bossfx';
import type { SceneGlow } from './scenery';

type Painter=(ctx:CanvasRenderingContext2D,glows:SceneGlow[])=>void;
type Span=readonly [number,number,number];
type Face=readonly [number,number,number];
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
const px=(n:number)=>Math.round(n*TILE);
const OCHRE='#ae785a', BRICK='#795144', IRON='#4b403b', ASH='#625b56';
const DUST='#ba9370';
function ink(c:CanvasRenderingContext2D,color:string,x:number,y:number,w:number,h:number):void{
  if(w<=0||h<=0)return;
  c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
}
function drawLine(c:CanvasRenderingContext2D,col:string,x:number,y:number,s:number,t:number,w=1):void{
  c.fillStyle=col;line(c,x,y,s,t,w);
}
function standing(r:RoomDef,x:number,f:number):boolean{return at(r,x,f)==='#'&&at(r,x,f-1)==='.';}

function rim(c:CanvasRenderingContext2D,r:RoomDef,l:number,right:number,f:number):void{
  for(let x=l;x<=right;x++){
    if(!standing(r,x,f))continue;
    const h=hash2(x,f,159),u=px(x),y=px(f);
    ink(c,'#845f4c',u+1,y-2,14,2);
    ink(c,x%3?OCHRE:DUST,u+3+Math.floor(h*4),y-2,5,1);
  }
}

type Finish = readonly [core:string,shadow:string,lip:string,inlay:string];
const fired:readonly Finish[]=[
  ['#a5684e','#684537','#cc9470','#825948'],
  ['#b48258','#79533b','#d3a578','#edb884'],
  ['#736b58','#4c4d42','#aaa184','#9d8061'],
  ['#8c5244','#603f39','#b78062','#d2a777'],
];

function jug(c:CanvasRenderingContext2D,x:number,floor:number,width:number,height:number,seed:number):void{
  const [core,shadow,lip,inlay]=fired[seed%fired.length]!;
  const neck=width/3.5;
  for(let y=0;y<height;y++){
    const k=y/(height-1);
    const d=Math.max(2,k<.24?neck:width*(.26+.27*Math.sin((k-.2)*Math.PI/.82)));
    ink(c,shadow,x-d-1,floor-height+y,d*2+2,1);
    ink(c,core,x-d+1,floor-height+y,d*1.56,1);
    if((y===Math.floor(height*.58)||y===Math.floor(height*.64))&&width>9)
      ink(c,inlay,x-d+1,floor-height+y,d*1.56,1);
  }
  ink(c,lip,x-neck-2,floor-height,neck*2+4,1);
  ink(c,shadow,x-neck+1,floor-height+1,neck*2-2,1);
  ink(c,shadow,x-width/3-1,floor-2,width*.67+2,2);
  if(seed%2){
    const y=floor-height+Math.round(height*.36),x0=x+width*.37;
    drawLine(c,lip,x0,y,x0+4,y+2,2);
    drawLine(c,shadow,x0+4,y+2,x0+4,y+7,2);
    drawLine(c,shadow,x0+4,y+7,x0+1,y+10,2);
  }
}

function pots(c:CanvasRenderingContext2D,r:RoomDef):void {
  const [mx,my]=C.matrix,f=my+1;
  // A distinct shelf away from the actual turnable matrix and the covered western note.
  if(standing(r,mx+4,f)&&standing(r,mx+6,f)){
    const a=px(mx+3.6),b=px(mx+6.85),base=px(f),top=base-13;
    for(const x of [a+5,b-5]){
      ink(c,'#58453a',x-2,top+2,4,base-top-2);
      ink(c,'#a18461',x-1,top+3,1,base-top-3);
    }
    ink(c,'#745442',a,top,b-a,4);ink(c,'#b88c65',a+1,top,b-a-2,1);
    jug(c,a+9,top,10,13,1);jug(c,a+23,top,11,17,3);jug(c,b-8,top,9,11,2);
  }
  for(const [x,w,h,seed] of [[mx-4.6,12,18,1],[mx-3.55,9,11,2],[mx+9.35,13,22,3],[mx+10.4,11,15,0]] as const){
    if(standing(r,Math.floor(x),f))jug(c,px(x),px(f),w,h,seed);
  }
}

function quenchOven(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number):void{
  if(![x-1,x,x+1].every(t=>standing(r,t,f)))return;
  const u=px(x+.5),foot=px(f);
  // Shallow fired-brick body; a smoked face, not a lit portal or usable door.
  for(let row=0;row<28;row++){
    const half=Math.min(21,11+Math.floor(Math.sqrt(row)*2.8)),y=foot-28+row;
    ink(c,row%5===0?'#57413a':BRICK,u-half,y,half*2,1);
    if(row%5===1)ink(c,'#987154',u-half+1,y,half*2-2,1);
    if(row%5>1)for(let q=u-half+6+(row%2)*5;q<u+half-4;q+=10)
      ink(c,'#66493d',q,y,1,1);
  }
  ink(c,'#483c39',u-11,foot-14,22,12);
  ink(c,'#6b5347',u-9,foot-13,18,10);
  for(const gap of [-7,-3,1,5])ink(c,'#3e3734',u+gap,foot-12,2,9);
  ink(c,'#9a7459',u-14,foot-4,28,2);
  for(let i=0;i<9;i++){
    const k=(i*37)%30;
    ink(c,i%3===0?OCHRE:ASH,u+k-15,foot-2+(i%2),2,1);
  }
}

function knee(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number,rock:number,end:number):void{
  if(at(r,tx,f)!=='='||at(r,rock,end)!=='#')return;
  const ax=px(tx+.5),ay=px(f)+4,bx=px(rock+(rock===tx?.5:rock<tx?.97:.03)),by=px(end)+4;
  drawLine(c,IRON,ax,ay,bx,by,5);
  drawLine(c,'#8c6a52',ax,ay-1,bx,by-1,2);
  ink(c,'#9b785c',ax-4,ay-2,8,3);
  ink(c,'#ceb28a',ax-2,ay-1,2,1);
}

function shaft(c:CanvasRenderingContext2D,r:RoomDef,[l,rr,f]:Span):void{
  for(const [x,dir] of [[l,-1],[rr,1]] as const){
    // Short rear knees terminate at real adjacent stone. No unsupported pole across a turn.
    for(let d=0;d<=2;d++){
      if(at(r,x+dir,f+d)!=='#')continue;
      knee(c,r,x,f,x+dir,f+d);
      break;
    }
  }
}
function backPole(c:CanvasRenderingContext2D,r:RoomDef,x:number,first:number,bed:number,
  treads:readonly number[]):void{
  if(at(r,x,first)!=='='||at(r,x,bed)!=='#')return;
  const u=px(x+.5),top=px(first)+4,bottom=px(bed)+3;
  ink(c,'#4a443e',u-2,top,5,bottom-top);
  ink(c,'#7a624e',u+1,top,1,bottom-top);
  for(const f of treads)if(f>=first&&at(r,x,f)==='='){
    const y=px(f)+4;
    ink(c,'#a38663',u-4,y-2,8,3);
    ink(c,'#c8b081',u-2,y-1,2,1);
  }
}
function opening(r:RoomDef,[a,b,k]:Face,vertical:boolean,flag:string):boolean{
  const [x,y,w,h]=vertical?[a,k,b-a+1,1]:[a,b,1,k-b+1];
  return (vertical
    ? Array.from({length:w},(_,i)=>at(r,x+i,y)).every(t=>t==='.')
    : Array.from({length:h},(_,i)=>at(r,x,y+i)).every(t=>t==='.'))&&
    !!r.ents?.some(e=>e.type==='gate'&&e.flag===flag&&e.x===x&&e.y===y&&(e.w??1)===w&&e.h===h);
}
function isClayWestGate(r:RoomDef):boolean{
  return r.id==='r_sogd_gate_top'&&r.x===-28&&r.y===7&&r.footprint?.join('/')==='110/111/100';
}

export function clayFrescoArchitecture(room:RoomDef,clayRoom?:RoomDef,liftRoom?:RoomDef,
  gateRoom?:RoomDef,base?:Painter):Painter|undefined{
  const native=isAuthoredClay(room);
  const clay=native?room:clayRoom,lift=isAuthoredFannSaltLift(room)?room:liftRoom;
  const gate=isClayWestGate(room)?room:gateRoom;
  if(!clay||!isAuthoredClay(clay))return base;
  const west=!!lift&&isAuthoredFannSaltLift(lift)&&opening(lift,C.lift.lift,true,CLAY_LIFT_GATE)&&opening(clay,C.lift.clay,true,CLAY_LIFT_GATE);
  const east=!!gate&&isClayWestGate(gate)&&opening(gate,C.gate.gate,false,CLAY_WEST_GATE)&&opening(clay,C.gate.clay,false,CLAY_WEST_GATE);
  const liftApron=west&&room===lift,gateApron=east&&room===gate;
  if(!native&&!liftApron&&!gateApron)return base;
  return(c,glows)=>{
    if(!native)base?.(c,glows);
    c.save();
    if(native){
      const [mx,my]=C.matrix;
      rim(c,room,mx-5,mx+14,my+1);
      pots(c,room);
      quenchOven(c,room,mx+14,my+1);
      const {span:[eastL,eastR],treads,floor}=C.eastShaft;
      for(const f of treads)shaft(c,room,[eastL,eastR,f]);
      backPole(c,room,eastR,20,floor,treads);
      if(west){
        const {mouth:[l,r],mouthTreads,shoulderTreads,landing,eastStep}=C.receiving;
        for(const f of mouthTreads)shaft(c,room,[l,r,f]);
        for(const f of shoulderTreads)shaft(c,room,[landing[0],landing[1],f]);
        shaft(c,room,eastStep);
      }
      if(east){rim(c,room,84,88,28);}
      // The western clay plug and future Ash/Dye faces have no painted hint, marker or light.
    }
    if(liftApron){
      const {west:[wl,wr],westTreads,east:[el,er],eastTreads,loft}=C.liftApproach;
      for(const f of westTreads)shaft(c,room,[wl,wr,f]);
      for(const f of eastTreads)shaft(c,room,[el,er,f]);
      backPole(c,room,er,9,loft,eastTreads);
    }
    if(gateApron)rim(c,room,1,8,C.gate.gate[2]+1);
    c.restore();
  };
}
