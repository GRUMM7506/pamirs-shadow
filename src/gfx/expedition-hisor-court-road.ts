import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {isAuthoredRimCourtRoad,RIM_COURT_ROAD_LAYOUT as L} from '../world/court-rim-road-route';
import {RIM_COURT_END_LAYOUT as E} from '../world/court-rim-end-route';
import {isAuthoredHisorWatchChange} from '../world/expedition-hisor-watch-change';
import {courtRoadLinked} from '../story/expedition-court-road-route';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';
type C=CanvasRenderingContext2D;type Painter=(c:C,l:SceneGlow[])=>void;
const p=(n:number)=>Math.round(n*TILE),at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
const DARK='#402931',WOOD='#694741',IRON='#75656a',COPPER='#aa815e',CLAY='#915d50',SILT='#987161',LIME='#b1a08d',CLOTH='#526c66',WEFT='#c3a383';
const MASONRY=['#64433f','#735048','#855c50','#9a6f5c'] as const;
function ink(c:C,col:string,x:number,y:number,w:number,h=1):void{if(w<=0||h<=0)return;c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1):void{c.fillStyle=col;line(c,x,y,u,v,w);}
function dry(r:RoomDef,a:number,b:number,f:number,h=1):boolean{
 for(let x=a;x<=b;x++){if(at(r,x,f)!=='#')return false;for(let y=f-h;y<f;y++)if(at(r,x,y)!=='.')return false;}return true;
}
function rivet(c:C,x:number,y:number):void{ink(c,DARK,x-3,y-2,7,5);ink(c,IRON,x-2,y-1,5,3);ink(c,COPPER,x-1,y-1,2);}
function post(c:C,x:number,a:number,b:number):void{
 if(b-a<5)return;ink(c,DARK,x-5,a,11,b-a);ink(c,CLAY,x-4,a+1,9,b-a-2);ink(c,SILT,x-3,a+2,1,b-a-4);
 for(let y=a+8;y<b-4;y+=12){ink(c,DARK,x-4,y,9,2);ink(c,LIME,x-3,y+2,4);}
 ink(c,DARK,x-7,b-5,15,5);ink(c,MASONRY[1],x-6,b-4,13,3);ink(c,LIME,x-5,b-4,11);
}
function tread(c:C,r:RoomDef,a:number,b:number,f:number):void{
 if(r.rows[f]?.slice(a,b+1)!=='='.repeat(b-a+1))return;
 const v=p(f);
 for(const [tx,d] of [[a,-1],[b,1]] as const){
  const x=p(tx+.5);
  if(at(r,tx+d,f)==='#'){const u=p(tx+(d===1?1:0));stroke(c,DARK,u,v+13,x,v+3,4);stroke(c,WOOD,u,v+13,x,v+3,2);rivet(c,x,v+3);}
  else{
   let y=f-1;while(y>=f-4&&at(r,tx,y)==='.')y--;
   if(y>=f-4&&['#','='].includes(at(r,tx,y)??'')){stroke(c,DARK,x,p(y)+4,x,v+4,3);stroke(c,COPPER,x,p(y)+4,x,v+4);rivet(c,x,v+4);}
  }
 }
}
/** Old Watch receives only the linked new dry roof collar. Each little
 * crosspiece belongs to a real one-way board; old Safar art/dialogue untouched. */
function watchCollar(c:C,r:RoomDef):void{
 const [a,b]=L.watch;for(const f of L.watchTreads)tread(c,r,a,b,f);
}
function ringMount(c:C,r:RoomDef,tx:number,ty:number,roof:number,second:boolean):void{
 if(r.ents?.filter(e=>e.type==='anchor'&&e.x===tx&&e.y===ty).length!==1||at(r,tx,roof)!=='#'||!r.rows.slice(roof+1,ty+1).every(s=>s[tx]==='.'))return;
 const x=p(tx+.5),top=p(roof+1),end=p(ty+.5)-4;
 // Copper staple held in weathered local brick, iron chain to the
 // original native ring; the visible contrast distinguishes the two.
 ink(c,DARK,x-10,top-2,21,9);ink(c,MASONRY[1],x-9,top-1,19,7);
 ink(c,CLAY,x-8,top-1,17,2);ink(c,IRON,x-6,top+2,13,4);rivet(c,x-7,top+4);rivet(c,x+7,top+4);
 stroke(c,DARK,x,top+6,x,end,4);
 for(let y=top+7;y<end-3;y+=6){ink(c,IRON,x-1,y,3,4);ink(c,COPPER,x-2,y+1,1,3);}
 ink(c,DARK,x-5,end-11,11,7);ink(c,second?CLOTH:CLAY,x-4,end-10,9,5);
 ink(c,WEFT,x-4,end-9,9);if(second)ink(c,WEFT,x-4,end-6,9);
 ink(c,DARK,x-3,end-4,7,4);ink(c,IRON,x-2,end-3,5,3);
}
function brace(c:C,r:RoomDef,a:number,b:number,f:number,bed:number):void{
 if(!dry(r,a,b,f)||bed<=f+1)return;
 for(const [tx,d] of [[a,1],[b,-1]] as const){
  if(at(r,tx,bed)!=='#'||!r.rows.slice(f+1,bed).every(s=>s[tx]==='.'||s[tx]==='='))continue;
  const x=p(tx+.5),y=p(f+1),v=p(bed);post(c,x,y,v);
  stroke(c,DARK,x,Math.min(v-5,y+19),x+d*13,y+3,4);stroke(c,WOOD,x,Math.min(v-6,y+18),x+d*13,y+3,2);
 }
}
/** Shallow old arrow slit relief, visually blocked by a recessed backing
 * and narrow inlay: not a door or actual physical route. */
function embrasure(c:C,r:RoomDef,tx:number,f:number):void{
 if(!dry(r,tx-1,tx+1,f,3))return;
 const x=p(tx+.5),v=p(f),y=v-38;
 post(c,x-12,y+9,v);post(c,x+12,y+9,v);
 for(let j=-15;j<=15;j++){
  const h=Math.floor(7*Math.sqrt(Math.max(0,1-(j/16)**2)));
  ink(c,DARK,x+j,y-h,1,h+6);ink(c,CLAY,x+j,y-h,1,2);
 }
 ink(c,MASONRY[2],x-9,y+7,19,24);ink(c,DARK,x-4,y+9,9,20);
 // Recess is solid blocked brick, never painter-black open.
 ink(c,MASONRY[0],x-2,y+11,5,15);for(let k=0;k<3;k++)ink(c,SILT,x-2,y+12+k*5,5);
 ink(c,LIME,x-9,y+30,19);ink(c,MASONRY[3],x-11,y+31,23,3);
}
/** Modest architectural frame for the actual upper far courtyard vista.
 * The sienna hills and small garden silhouette stay in real dry air. */
function vista(c:C,r:RoomDef,linkedEnd=false):void{
 const [,b,f]=L.upper,tx=Math.min(b-4,L.vista[0]);
 if(!dry(r,tx-3,tx+3,f,5)){
  // A verified newly linked end deliberately adds two real one-way
  // treads inside the old outlook. Permit precisely those, no rock
  // mutation, then clip the entire existing vista to actual raw air.
  if(!linkedEnd||![E.roadTop,...E.roadTreads].every(([a,b,y])=>r.rows[y]?.slice(a,b+1)==='='.repeat(b-a+1)))return;
  for(let x=tx-3;x<=tx+3;x++){
   if(at(r,x,f)!=='#')return;
   for(let y=f-5;y<f;y++)if(at(r,x,y)!=='.'&&!(at(r,x,y)==='='&&E.roadTreads.some(([a,b,fy])=>y===fy&&x>=a&&x<=b)))return;
  }
  const real=c;
  c={
   get fillStyle(){return real.fillStyle;},
   set fillStyle(value:string|CanvasGradient|CanvasPattern){real.fillStyle=value;},
   fillRect(x:number,y:number,w:number,h:number){
    if(w<=0||h<=0)return;
    const rX=x+w,rY=y+h;
    for(let ty=Math.floor(y/TILE);ty<=Math.floor((rY-1)/TILE);ty++)for(let tx=Math.floor(x/TILE);tx<=Math.floor((rX-1)/TILE);tx++)if(at(r,tx,ty)==='.'){
     const l=Math.max(x,p(tx)),t=Math.max(y,p(ty)),u=Math.min(rX,p(tx+1)),v=Math.min(rY,p(ty+1));if(u>l&&v>t)real.fillRect(l,t,u-l,v-t);
    }
   },
  } as C;
 }
 const x=p(tx+.5),v=p(f),top=v-61;
 for(let j=-40;j<=40;j++){
  const rise=Math.floor(12*Math.sqrt(Math.max(0,1-(j/41)**2)));
  for(let k=-rise;k<31;k++){
   const u=x+j,y=top+k;if(at(r,Math.floor(u/TILE),Math.floor(y/TILE))!=='.')continue;
   ink(c,k< -rise+2||Math.abs(j)>=39?DARK:'#735962',u,y,1);
  }
 }
 for(let j=-37;j<=37;j++){
  const h=Math.max(2,Math.round(17+7*Math.sin(j*.17)+3*Math.sin(j*.34)));
  for(let k=0;k<h;k++){
   const u=x+j,y=top+29-h+k;if(at(r,Math.floor(u/TILE),Math.floor(y/TILE))==='.')ink(c,k<2?'#baa196':'#57414b',u,y,1);
  }
 }
 // Actual local depth, not another room preview: dark leafy cypress.
 for(const j of [-24,20,29])for(let k=0;k<14;k++){
  const w=Math.max(1,Math.floor((k+2)/5));ink(c,'#475451',x+j-w,top+16+k,2*w+1);
 }
 for(const d of [-1,1]){post(c,x+d*39,top+4,v);stroke(c,DARK,x+d*39,top+30,x+d*25,top+40,3);stroke(c,WOOD,x+d*39,top+30,x+d*25,top+40);}
 ink(c,DARK,x-41,top+30,83,5);ink(c,LIME,x-39,top+30,79,2);
}
function readStand(c:C,r:RoomDef):void{
 const [tx,ty]=L.read,f=ty+1;if(!dry(r,tx-1,tx+1,f,3))return;
 const x=p(tx+.5),v=p(f),y=v-39;
 post(c,x,y+20,v);ink(c,DARK,x-17,y,35,27);ink(c,CLAY,x-16,y+1,33,25);
 ink(c,MASONRY[1],x-14,y+3,29,21);ink(c,LIME,x-14,y+3,29);rivet(c,x-13,y+5);rivet(c,x+13,y+5);
}
function worn(c:C,r:RoomDef,a:number,b:number,f:number):void{
 for(let tx=a;tx<=b;tx++)if(dry(r,tx,tx,f)&&hash2(tx,f,228)>.57){
  const x=p(tx)+2,v=p(f);ink(c,DARK,x,v-2,12,2);ink(c,SILT,x+1,v-2,10);if(hash2(tx,f,229)>.61)ink(c,LIME,x+3,v-2,4);
 }
}
function local(c:C,r:RoomDef,linkedEnd:boolean):void{
 ringMount(c,r,L.first[0],L.first[1],L.firstRoof[1],false);
 ringMount(c,r,L.second[0],L.second[1],L.secondRoof[1],true);
 for(const f of L.serviceTreads)tread(c,r,L.service[0],L.service[1],f);
 for(const f of L.entryTreads)tread(c,r,L.bottom[0],L.bottom[1],f);
 for(const s of [...L.retryFirst,...L.retrySecond])tread(c,r,s[0],s[1],s[2]);
 for(const s of [L.middle,L.ledge])brace(c,r,s[0],s[1],s[2],L.catch[2]);
 for(const s of [L.launch,L.middle,L.ledge,L.catch,L.upper,L.entry])worn(c,r,s[0],s[1],s[2]);
 embrasure(c,r,L.middle[0]+2,L.middle[2]);embrasure(c,r,L.middle[1]-2,L.middle[2]);
 readStand(c,r);vista(c,r,linkedEnd);
}
export function rimCourtRoadArchitecture(room:RoomDef,road:RoomDef|undefined,watch:RoomDef|undefined,base?:Painter,linkedEnd=false):Painter|undefined{
 const here=isAuthoredRimCourtRoad(room),old=isAuthoredHisorWatchChange(room);
 if((!here&&!old)||!courtRoadLinked(here?room:road,old?room:watch))return base;
 return(c,lights)=>{if(!here)base?.(c,lights);c.save();if(here)local(c,room,linkedEnd);else watchCollar(c,room);c.restore();};
}
