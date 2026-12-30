import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {TUGAI_MOOR_LAYOUT as L,isAuthoredTugaiMoor} from '../world/moor-route';
import {RIM_RIVER_ROAD_LAYOUT as R} from '../world/river-rim-road-route';
import {isAuthoredTugaiCotton} from '../world/cotton-route';
import {moorLinked} from '../story/expedition-tugai-moor-route';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';

type Painter=(ctx:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
const DARK='#3a4738', BARK='#675941', WOOD='#8b7650', EDGE='#b1986c',
  ROPE='#a78c60', PALE='#d5c097', OLIVE='#576e4d', REED='#7e835b',
  WATER='#526f60', IRON='#596152', BLUE='#6d9ead', BLUE_EDGE='#b3d3d4';
const px=(x:number)=>Math.round(x*TILE);
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
function ink(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h=1):void{
  if(w<=0||h<=0)return;
  c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);
}
function stroke(c:CanvasRenderingContext2D,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}
function ground(r:RoomDef,l:number,h:number,f:number,head=2):boolean{
  for(let x=l;x<=h;x++){
    if(at(r,x,f)!=='#')return false;
    for(let y=f-head;y<f;y++)if(at(r,x,y)!=='.')return false;
  }
  return true;
}
function lash(c:CanvasRenderingContext2D,u:number,y:number,w=9):void{
  ink(c,DARK,u-Math.floor(w/2)-1,y,w+2,5);ink(c,ROPE,u-Math.floor(w/2),y+1,w,3);
  stroke(c,PALE,u-3,y+1,u+3,y+3);stroke(c,BARK,u+3,y+1,u-3,y+3);
}
function foot(c:CanvasRenderingContext2D,u:number,v:number):void{
  ink(c,DARK,u-7,v-4,15,4);ink(c,BARK,u-6,v-3,13,3);ink(c,EDGE,u-5,v-3,11);
}
function post(c:CanvasRenderingContext2D,u:number,y:number,v:number):void{
  if(v-y<8)return;
  ink(c,DARK,u-4,y+3,9,v-y-3);ink(c,BARK,u-3,y+1,7,v-y-4);ink(c,WOOD,u-2,y+1,3,v-y-5);
  ink(c,EDGE,u-2,y+4,1,v-y-9);ink(c,BARK,u-1,y,3,3);
  for(let q=y+15;q<v-7;q+=17){ink(c,DARK,u+1,q,2,3);ink(c,WOOD,u-1,q+1,2,3);}
  foot(c,u,v);
}
function bank(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number,wet=false):void{
  for(let x=l;x<=h;x++)if(ground(r,x,x,f,1)){
    const u=px(x),v=px(f);ink(c,wet?WATER:'#5f5740',u+2,v-2,12,2);
    ink(c,wet?REED:EDGE,u+2+Math.floor(hash2(x,f,189)*5),v-2,5);
  }
}
function dryReeds(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number,linkedRiver=false):void{
  if(!ground(r,x-1,x+1,f,2)){
    // The exact newly linked roof collar has a real one-way tread
    // above these particular old reeds. Keep their visible dry parts,
    // not an invented grove through the physical floor.
    if(!linkedRiver||x!==16||f!==11||!R.moorTreads.every(y=>r.rows[y]?.slice(R.moor[0],R.moor[1]+1)==='===='))return;
    for(let tx=x-1;tx<=x+1;tx++){
      if(at(r,tx,f)!=='#')return;
      for(let y=f-2;y<f;y++)if(at(r,tx,y)!=='.'&&!(at(r,tx,y)==='='&&y===9&&tx>=R.moor[0]&&tx<=R.moor[1]))return;
    }
    const real=c;c={
      get fillStyle(){return real.fillStyle;},
      set fillStyle(value:string|CanvasGradient|CanvasPattern){real.fillStyle=value;},
      fillRect(x:number,y:number,w:number,h:number){
        if(w<=0||h<=0)return;const endX=x+w,endY=y+h;
        for(let ty=Math.floor(y/TILE);ty<=Math.floor((endY-1)/TILE);ty++)for(let tx=Math.floor(x/TILE);tx<=Math.floor((endX-1)/TILE);tx++)if(at(r,tx,ty)==='.'){
          const l=Math.max(x,px(tx)),t=Math.max(y,px(ty)),u=Math.min(endX,px(tx+1)),v=Math.min(endY,px(ty+1));if(u>l&&v>t)real.fillRect(l,t,u-l,v-t);
        }
      },
    } as CanvasRenderingContext2D;
  }
  const u=px(x+.5),v=px(f);
  for(let k=0;k<7;k++){
    const a=u-12+k*4,h=12+Math.floor(hash2(x,k,189)*13);
    stroke(c,k%2?REED:OLIVE,u+k-3,v-1,a,v-h);if(k%3===0)ink(c,WOOD,a-1,v-h-2,3,4);
  }
  ink(c,DARK,u-12,v-2,25,2);
}
function wetReeds(c:CanvasRenderingContext2D,r:RoomDef,x:number,y:number):void{
  if(at(r,x,y)!=='~'||at(r,x,y+1)!=='#')return;
  const u=px(x+.5),v=px(y+1);
  ink(c,WATER,u-7,v-3,14,3);
  for(let k=0;k<5;k++){
    const a=u-5+k*3,h=10+Math.floor(hash2(x,k,189)*12);
    stroke(c,k%2?WATER:OLIVE,u,v-1,a,v-h);
    if(k%2===0)ink(c,REED,a-1,v-h-2,3,4);
  }
}
function tread(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number):void{
  if(r.rows[f]?.slice(l,h+1)!=='='.repeat(h-l+1))return;
  const v=px(f);
  for(const [x,d] of [[l,-1],[h,1]] as const){
    const u=px(x+(d===1?1:0));
    if(at(r,x+d,f)==='#'){
      const b=v+(at(r,x+d,f+1)==='#'?24:13);
      ink(c,DARK,u+(d<0?-3:0),v+4,3,b-v);stroke(c,DARK,u+d,b,u-d*18,v+5,4);
      stroke(c,WOOD,u+d,b,u-d*18,v+5,2);stroke(c,EDGE,u,b-1,u-d*18,v+5);lash(c,u-d*5,v+4,7);
    }else{
      let b=f+1;while(b<=f+4&&at(r,x,b)==='.')b++;
      if(b<=f+4&&at(r,x,b)==='#')post(c,px(x+.5),v+4,px(b));
    }
  }
}
function deckLip(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number):void{
  for(let x=l;x<=h;x++)if(ground(r,x,x,f,1)){
    const u=px(x),v=px(f);ink(c,DARK,u+1,v-4,14,4);ink(c,BARK,u+2,v-3,12,3);ink(c,WOOD,u+3,v-3,10,1);
    ink(c,EDGE,u+3,v-3,4+Math.floor(hash2(x,f,189)*6),1);ink(c,DARK,u+12,v-2,1);
  }
}
/** The little hard east step is a timber-supported dock landing,
 * not a floating grassy island. Both narrow posts end on its actual
 * dry lower bank and meet the real underside. If either physical
 * support is missing, do not paint an invented brace. */
function eastStepBraces(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [l,h,f]=L.eastStep,[bl,bh,bottom]=L.eastBank;
  if(l<bl||h>bh||bottom!==f+3||!ground(r,l,h,f,1)||!ground(r,l,h,bottom,2))return;
  const top=px(f+1),v=px(bottom);
  for(const [x,d] of [[l,1],[h,-1]] as const){
    const u=px(x+.5);
    // Short shoe immediately beneath the native rock, with a rooted
    // post and one small inward knee. All marks remain in open air.
    post(c,u,top,v);
    ink(c,DARK,u-7,top,15,5);ink(c,BARK,u-6,top+1,13,3);ink(c,EDGE,u-5,top+1,11);
    stroke(c,DARK,u,top+15,u+d*12,top+4,4);stroke(c,WOOD,u,top+15,u+d*12,top+4,2);
    stroke(c,EDGE,u,top+14,u+d*12,top+3);lash(c,u,top+8,7);
  }
}
/** Real rope coil on dry native ground, without a boat prop or a
 * duplicate interactive tether. Its strands form a rounded low loop. */
function coil(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number):void{
  if(!ground(r,x,x,f,1))return;
  const u=px(x+.5),v=px(f);
  for(let k=-4;k<=4;k++){
    const w=Math.floor(10*Math.sqrt(Math.max(0,1-k*k/19)));
    ink(c,DARK,u-w,v-5+k,2*w+1);
    if(w>1)ink(c,ROPE,u-w+1,v-5+k,2*w-1);
    if(Math.abs(k)<=2)ink(c,DARK,u-4,v-5+k,9,1);
    if(k===-3&&w>2)ink(c,PALE,u-w+2,v-5+k,Math.max(1,w-2),1);
  }
  lash(c,u+7,v-7,7);
}
function crateRack(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number):void{
  if(!ground(r,x-1,x+1,f,3))return;
  const u=px(x+.5),v=px(f);
  for(const d of [-1,1])post(c,u+d*13,v-24,v);
  ink(c,DARK,u-18,v-25,37,5);ink(c,BARK,u-17,v-24,35,3);ink(c,EDGE,u-16,v-24,33);
  for(const [dx,w,h] of [[-9,15,13],[8,14,11]] as const){
    const a=u+dx-Math.floor(w/2),y=v-25-h;
    ink(c,DARK,a,y,w,h);ink(c,WOOD,a+1,y+1,w-2,h-1);ink(c,EDGE,a+2,y+1,w-4,1);
    stroke(c,BARK,a+2,y+h-2,a+w-2,y+2,2);ink(c,DARK,a+2,y+3,w-4,1);
  }
}
/** Distinct narrow safety post on a genuine dry bank/piling. It is
 * not a climbable hook or a doorway to the unbuilt Rim. */
function bollard(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number):void{
  if(!ground(r,x,x,f,2))return;
  const u=px(x+.5),v=px(f);post(c,u,v-25,v);lash(c,u,v-20,11);
  ink(c,DARK,u-6,v-23,13,9);ink(c,IRON,u-5,v-22,11,7);ink(c,DARK,u-3,v-20,7,3);ink(c,EDGE,u-4,v-22,9);
}
/** Actual low return eye at the west bank's dry edge. It is used
 * only by the returning boat, while the blue ribbon line is detached. */
function returnBollard(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [,x,f]=L.westBank,u=px(x+.5),v=px(f),y=v-8;
  if(!ground(r,x,x,f,2)||at(r,x+1,f)!=='~')return;
  post(c,u,v-21,v);lash(c,u,v-17,9);
  ink(c,DARK,u-6,y-4,13,8);ink(c,IRON,u-5,y-3,11,6);ink(c,DARK,u-3,y-1,7,3);ink(c,EDGE,u-4,y-3,9);
}
/** Actual blue cloth around the real middle mooring post. It is a
 * narrow frayed fabric knot, not a glowing clue or a second marker
 * following the boat. The actor draws only the moving real tether. */
function middleRibbon(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [x,y]=L.blueRibbon,[l,,f]=L.pile;
  if(x+1!==l||!ground(r,l,l+1,f,2)||at(r,x,y)!=='.')return;
  const u=px(x+.5),v=px(y+.5),s=px(l+.5),footY=px(f);
  // Side mooring horn physically fastened to the pile's actual dry
  // stone shoulder. The rope eye is exactly the actor's x25.5/y41.5.
  post(c,s,v-6,footY);
  stroke(c,DARK,s,footY-3,u,v,5);stroke(c,WOOD,s,footY-3,u,v,3);
  ink(c,DARK,u-7,v-4,s-u+12,7);ink(c,IRON,u-6,v-3,s-u+10,5);ink(c,EDGE,u-5,v-3,s-u+8,1);
  lash(c,s,v-3,7);
  ink(c,DARK,u-7,v-4,10,9);ink(c,BLUE,u-6,v-3,8,7);ink(c,BLUE_EDGE,u-5,v-3,7,1);
  ink(c,DARK,u-5,v+3,7,12);ink(c,BLUE,u-4,v+4,5,10);ink(c,BLUE_EDGE,u-4,v+4,1,9);
  stroke(c,DARK,u-2,v+13,u-6,v+17,3);stroke(c,BLUE,u-2,v+13,u-6,v+17);
}
/** The actual overhead ferry-rope rail, with anchored stiles only in
 * the real launch bank and middle piling. The moving cradle and its
 * ropes are NEVER baked into this static painter. */
function ropeRig(c:CanvasRenderingContext2D,r:RoomDef):void{
  const left=28,right=L.control[0],leftF=L.pile[2],rightF=L.launch[2],rail=L.carriage.anchor[1]+.5;
  if(!ground(r,left,left,leftF,3)||!ground(r,right,right,rightF,2))return;
  for(const [x,f] of [[left,leftF],[right,rightF]] as const)for(let y=Math.floor(rail);y<f;y++)if(at(r,x,y)!=='.')return;
  const a=px(left+.5),b=px(right+.5),v=px(rail);
  post(c,a,v-5,px(leftF));post(c,b,v-5,px(rightF));
  lash(c,a,v-3,11);lash(c,b,v-3,11);
  // The real leftmost deck can overhang the piling, but its traveller
  // stays attached to the cable. The actual narrow cable extends to
  // the extreme carriage rope, not a fake horizontal contact floor.
  const l=px(27)+4,rp=px(41)+8;
  stroke(c,DARK,l,v,rp,v,3);stroke(c,ROPE,l,v,rp,v,1);
  const [ax,ay]=L.carriage.anchor;
  if(at(r,ax,ay-1)==='#'&&at(r,ax,ay)==='.'){
    const q=px(ax+.5),top=px(ay);ink(c,DARK,q-8,top,17,5);ink(c,IRON,q-7,top+1,15,3);
    ink(c,DARK,q-3,top+5,7,v-top-4);ink(c,ROPE,q-1,top+5,3,v-top-6);lash(c,q,v-3,7);
  }
  stroke(c,DARK,a,v+4,px(29.5),v,3);stroke(c,WOOD,a,v+4,px(29.5),v,1);
  stroke(c,DARK,b,v+4,px(39),v,3);stroke(c,WOOD,b,v+4,px(39),v,1);
  // Diagonal rooted braces remain behind the actual native deck.
  stroke(c,DARK,a,px(leftF)-26,a+20,px(leftF)-4,4);stroke(c,WOOD,a,px(leftF)-26,a+20,px(leftF)-4,2);
  stroke(c,DARK,b,px(rightF)-23,b+13,px(rightF)-3,4);stroke(c,WOOD,b,px(rightF)-23,b+13,px(rightF)-3,2);
}

/** The far-bank hint is a tiny distant silhouette from the actual
 * dry lookout, not a panorama of any unopened adjacent room. Its
 * muted posts meet a low reed bank; no complete doorway or path. */
function farBank(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [x,y]=L.upper.lookout,f=y+1;
  if(!ground(r,x,x+5,f,3))return;
  const u=px(x+4.5),v=px(f),top=v-27;
  // Receding low bank and two short supports, deliberately smaller
  // and lower contrast than the local player-scale pier.
  for(let k=-24;k<=25;k++){
    const h=1+Math.round(2*Math.abs(Math.sin(k*.23)));
    ink(c,'#495d48',u+k,v-h,1,h);
  }
  // Only a cropped side of the old stage: one tall post, a short
  // broken lower frame, a ragged apron and hanging cloth. Avoid an
  // opening framed by two verticals, which would read like a gate.
  const q=u-14;ink(c,'#495648',q-1,top+7,3,v-top-7);ink(c,'#667354',q,top+8,1,v-top-8);
  ink(c,'#495648',u+13,v-11,3,11);
  stroke(c,'#455244',u-22,top+7,u-7,top+1,3);stroke(c,'#455244',u-7,top+1,u+17,top+3,3);
  stroke(c,'#6e7656',u-21,top+6,u-7,top);stroke(c,'#6e7656',u-7,top,u+17,top+2);
  for(let k=0;k<3;k++)ink(c,'#4c5946',u-13+k,v-8+k,32-2*k,1);
  // Muted far cloth partially fills the exposed side and rests on
  // the silhouette's apron, no complete interior or future passage.
  ink(c,'#79664e',u+6,top+5,10,6);ink(c,'#605b46',u+5,top+11,11,8);
  ink(c,'#5a5d47',u+7,top+19,7,1);
  for(const d of [-23,-18,18,23]){
    stroke(c,OLIVE,u+d,v-1,u+d-3,v-9);stroke(c,REED,u+d,v-1,u+d+2,v-12);
  }
  // Foreground railing is visibly planted on the existing lookout
  // footing; sign/words belong to the local authentic interaction.
  for(const q of [x-2,x])if(ground(r,q,q,f,2)){
    const z=px(q+.5);post(c,z,v-23,v);lash(c,z,v-19,7);
  }
  if(ground(r,x-2,x,f,2))stroke(c,WOOD,px(x-1.5),v-21,px(x+.5),v-21,2);
}
function faceTrim(c:CanvasRenderingContext2D,r:RoomDef,x:number,t:number,b:number):void{
  const inward=x===0?1:-1;
  if(at(r,x,t-1)!=='#'||at(r,x,t)!=='.'||!ground(r,x,x,b+1,2))return;
  const u=px(x),v=px(b+1);
  ink(c,DARK,u,px(t),16,6);ink(c,BARK,u+1,px(t)+1,14,4);lash(c,u+7,px(t)+2,5);
  ink(c,DARK,u+1,v-4,14,4);ink(c,WOOD,u+2,v-3,12,3);ink(c,EDGE,u+3,v-3,10);
  // Actual threshold only; no painted opening into the sealed roof.
  if(at(r,x+inward,b+1)==='#')bank(c,r,x+inward,x+inward,b+1);
}
function native(c:CanvasRenderingContext2D,r:RoomDef,free:boolean,fare:boolean,linkedRiver:boolean):void{
  for(const [l,h,f] of [L.eastBank,L.westBank,L.launch,L.eastStep,L.pile,L.farePorch])deckLip(c,r,l,h,f);
  for(const [l,h,f] of L.recovery){
    if(r.rows[f]?.slice(l,h+1)==='='.repeat(h-l+1))tread(c,r,l,h,f);else deckLip(c,r,l,h,f);
  }
  const [a,b]=L.upper.span;
  for(const f of L.upper.treads){
    for(let x=a;x<=b;){if(at(r,x,f)!=='='){x++;continue;}const l=x;while(x<=b&&at(r,x,f)==='=')x++;tread(c,r,l,x-1,f);}
  }
  for(const f of L.fareShaft.treads){const [l,h]=L.fareShaft.span;tread(c,r,l,h,f);}
  // Actual platform is dynamic. Mount the overhead cable and the
  // one genuine blue-ribbon catch point, never a static duplicate.
  ropeRig(c,r);middleRibbon(c,r);eastStepBraces(c,r);
  coil(c,r,47,45);bollard(c,r,42,45);dryReeds(c,r,49,45);crateRack(c,r,55,45);
  coil(c,r,3,45);bollard(c,r,8,45);returnBollard(c,r);dryReeds(c,r,2,45);
  // West shaft's two grounded short rest lips are visually separate.
  coil(c,r,9,18);coil(c,r,6,30);
  dryReeds(c,r,16,11,linkedRiver);dryReeds(c,r,33,8);crateRack(c,r,39,8);
  farBank(c,r);
  // Native shallow water only, keep the real boat lane x14..23 clear.
  for(const [l,,h,b] of L.water){wetReeds(c,r,l,b);wetReeds(c,r,h,b);}
  if(free)faceTrim(c,r,...L.east);
  if(fare)faceTrim(c,r,...L.fareEast);
}
/** Actual paid fare mechanism, physically rooted on the smaller
 * upper landing. A single coin-slot box, no visible coins to collect
 * and no duplicate fare payment or flags in graphics. */
function fareBox(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [x,y]=L.fareControl,f=y+1,u=px(x+.5),v=px(f);
  if(!ground(r,x,x,f,2)||!r.ents?.some(e=>e.type==='moorFare'&&e.x===x&&e.y===y))return;
  post(c,u,v-35,v);
  ink(c,DARK,u-10,v-37,21,18);ink(c,BARK,u-9,v-36,19,16);ink(c,WOOD,u-8,v-35,17,14);
  ink(c,DARK,u-7,v-34,15,5);ink(c,IRON,u-6,v-33,13,3);ink(c,PALE,u-5,v-33,11,1);
  ink(c,DARK,u-4,v-31,9,1);ink(c,EDGE,u-7,v-23,15,1);
  lash(c,u,v-19,9);
}
function cottonTrim(c:CanvasRenderingContext2D,r:RoomDef,free:boolean,fare:boolean):void{
  if(free)faceTrim(c,r,...L.cotton);
  if(fare){faceTrim(c,r,...L.fare);fareBox(c,r);}
  // The new connector is only x0..4, preserving the old bale's
  // existing turn at x5..8 and every loading-strip mark beyond it.
  for(const f of L.cottonShaft.treads){
    const [l,h]=L.cottonShaft.span;
    if(r.rows[f]?.slice(l,h+1)==='='.repeat(h-l+1)){
      for(const x of [l,h])if(at(r,x+(x===l?-1:1),f)==='#'){
        const u=px(x)+8,v=px(f);ink(c,DARK,u-5,v+3,11,4);ink(c,ROPE,u-4,v+4,9,2);
      }
    }else bank(c,r,1,4,f);
  }
}
/** Only true reciprocal authored free/fare faces dress either room.
 * Preserve all old base calls; do not paint future Rim or dynamic
 * boat/carriage anywhere in adjacent terrain. */
export function tugaiMoorArchitecture(room:RoomDef,moor:RoomDef|undefined,cotton:RoomDef|undefined,base?:Painter,linkedRiver=false):Painter|undefined{
  const local=isAuthoredTugaiMoor(room),source=isAuthoredTugaiCotton(room);
  if(!local&&!source)return base;
  const m=local?room:moor,c=source?room:cotton;
  const free=moorLinked(m,c,'free'),fare=moorLinked(m,c,'fare');
  if(!free&&!fare)return base;
  return(ctx,lights)=>{
    if(source)base?.(ctx,lights);
    ctx.save();if(local)native(ctx,room,free,fare,linkedRiver);else cottonTrim(ctx,room,free,fare);ctx.restore();
  };
}
