import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {birdLinked,birdPair} from '../story/expedition-bird-route';
import {BIRD_LAYOUT as B,isAuthoredBird} from '../world/bird-route';
import {isAuthoredUpperPier} from '../world/expedition-upper-pier';
import type {RoomDef} from '../world/room';
import {line} from './bossfx';
import type {SceneGlow} from './scenery';

type Painter=(ctx:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
const DARK='#243b40', BARK='#526252', LIGHT='#88907a', HEMP='#a6a58a';
const DEEP='#244953', NEEDLE='#3c6460', TIP='#628475';
const px=(x:number)=>Math.round(x*TILE);
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
function ink(c:CanvasRenderingContext2D,color:string,x:number,y:number,w:number,h=1):void{
  c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
}
function stroke(c:CanvasRenderingContext2D,color:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=color;line(c,x,y,u,v,w);
}
function dry(r:RoomDef,l:number,h:number,f:number,n=1):boolean{
  for(let x=l;x<=h;x++){
    if(at(r,x,f)!=='#')return false;
    for(let y=f-n;y<f;y++)if(at(r,x,y)!=='.')return false;
  }
  return true;
}
function needleSprig(c:CanvasRenderingContext2D,x:number,y:number,dx:number,size:number):void{
  const v=y-size*.45,u=x+dx*size;
  stroke(c,DARK,x,y,u,v,2);
  for(let j=0;j<5;j++){
    const k=(j+1)/6,tx=x+(u-x)*k,ty=y+(v-y)*k;
    stroke(c,DEEP,tx,ty,tx-dx*(6-j),ty-6+j,2);
    stroke(c,NEEDLE,tx,ty,tx+dx*(5-j),ty-5+j,2);
    stroke(c,TIP,tx,ty-1,tx+dx*(3-j*.5),ty-4+j);
  }
}
/** Crooked juniper rooted on a genuine dry ledge. Clear branch top is the
 * real live bird's anchor, not a decorative platform or another actor. */
function juniper(c:CanvasRenderingContext2D,r:RoomDef):void{
  const f=11,tx=52,perch=B.perch[0],v=px(f),u=px(tx+.5),b=px(perch+.5);
  if(!dry(r,51,55,f,5))return;
  // Twisted trunk with narrow broken tip, rooted by exposed dark bark.
  stroke(c,DARK,u-2,v-1,u+3,v-32,8);
  stroke(c,BARK,u-1,v-3,u+3,v-32,5);
  stroke(c,DARK,u+3,v-30,u-7,v-54,6);
  stroke(c,BARK,u+3,v-32,u-7,v-52,3);
  stroke(c,LIGHT,u+1,v-6,u+5,v-29,1);
  stroke(c,DARK,u-1,v-4,u-13,v-1,3);
  stroke(c,BARK,u+4,v-5,u+12,v-1,3);
  for(const [x,y,d,n] of [[u-4,v-43,-1,24],[u-6,v-53,1,20],[u+4,v-31,-1,24],
      [u-2,v-49,-1,16],[u+2,v-39,1,22]] as const)needleSprig(c,x,y,d,n);
  // Rooted fork tapers into a bare, nearly horizontal perch. Actual top
  // of the branch at b is v-20 (shared with runtime bird).
  stroke(c,DARK,u+3,v-16,u+17,v-22,5);
  stroke(c,BARK,u+3,v-16,u+17,v-22,3);
  stroke(c,DARK,u+15,v-22,b+12,v-20,4);
  stroke(c,BARK,u+15,v-22,b+12,v-20,2);
  ink(c,LIGHT,b-5,v-20,16);
  stroke(c,DARK,b+9,v-17,b+20,v-12,2);
  stroke(c,BARK,b+9,v-17,b+19,v-12);
  needleSprig(c,b+15,v-12,1,11);
  // A few natural sticks making a small nest at the side, not under feet.
  for(let i=0;i<5;i++)stroke(c,i%2?HEMP:BARK,b+12+i,v-19,b+21-i,v-16,1);
}
function ridge(c:CanvasRenderingContext2D,x:number,h:number,f:number,color:string):void{
  if(f>h)ink(c,color,x,h,1,f-h);
}
function slope(x:number,points:readonly (readonly[number,number])[]):number{
  for(let i=1;i<points.length;i++)if(x<=points[i]![0]){
    const [a,v]=points[i-1]!,[b,w]=points[i]!;
    return Math.round(v+(w-v)*(x-a)/(b-a));
  }
  return points[points.length-1]![1];
}
/** The lake basin is an atmospheric rear vista, not a board/sign. The
 * skiff floats beside a genuine painted shore and is held by a tiny rope. */
function shore(c:CanvasRenderingContext2D,r:RoomDef,connected=false):void{
  if(!dry(r,60,80,11,6)||(!connected&&at(r,81,8)!=='#'))return;
  const a=px(60),z=px(81),v=px(11),b=px(B.lookout[0]+.5);
  const peaks=[[a,v-4],[a+22,v-26],[a+33,v-37],[a+42,v-39],[a+53,v-52],
    [a+60,v-59],[a+66,v-65],[a+73,v-62],[a+78,v-51],[a+91,v-45],[a+99,v-40],
    [a+109,v-49],[a+119,v-52],[a+128,v-67],[a+136,v-71],[a+145,v-65],
    [a+154,v-55],[a+164,v-53],[a+177,v-47],[a+193,v-55],[a+207,v-62],
    [a+218,v-65],[a+227,v-59],[a+237,v-57],[a+247,v-43],[a+262,v-31],
    [a+277,v-38],[a+292,v-53],[a+309,v-51],[z,v-59]] as const;
  const near=[[a,v-1],[a+18,v-12],[a+25,v-23],[a+33,v-27],[a+41,v-24],
    [a+56,v-37],[a+68,v-35],[a+78,v-30],[a+96,v-26],[a+106,v-32],
    [a+127,v-40],[a+145,v-32],[a+158,v-34],[a+178,v-24],[a+190,v-29],
    [a+218,v-35],[a+243,v-43],[a+254,v-49],[a+266,v-56],[a+281,v-54],
    [a+296,v-48],[z,v-48]] as const;
  for(let x=a;x<z;x++){
    const h=slope(x,peaks),m=slope(x,near),n=hash2(x,173,4);
    ridge(c,x,h,v,'#315966');ridge(c,x,m,v,'#28515b');
    if(h<v-48){
      const ledge=Math.max(0,Math.round((Math.sin(x*.19)+1.2)*3));
      if((x-a)%19<10)ink(c,'#466e74',x,h+1,1,ledge+2);
      const facet=Math.min(m-h-2,3+Math.round(Math.abs(Math.sin(x*.072))*12));
      if(facet>0&&(x-a)%41<16)ink(c,'#3b646c',x,h+2,1,facet);
    }
    const water=Math.max(v-30,slope(x,[[a,v],[a+42,v-30],[z,v-30]]));
    ridge(c,x,water,v,'#32717a');
    if(n>.85&&water<v-8&&(x-a)%7===0){
      const gy=water+2+Math.floor(hash2(x,7,173)*19);
      ink(c,'#4a8183',x,Math.min(v-1,gy),3+Math.floor(n*8));
    }
    // Tapering mineral bank meets the dry foreground. No floating island.
    const bank=slope(x,[[a,v],[a+124,v],[a+176,v-4],[a+208,v-9],[a+242,v-21],[a+270,v-38],[z,v-49]]);
    if(bank<v){
      ridge(c,x,bank,v,'#344c4c');
      ink(c,'#72857a',x,bank,1,2);
      if(n>.65)ink(c,'#586d64',x,bank+3,1,2);
    }
  }
  // The newly opened east corridor extends the real dry bank. Preserve
  // every previous pixel through x80 and taper the far slope into the
  // new rock ledge rather than leaving a vertical rectangle in open air.
  if(connected){
    const edge=px(89),tail=[[z,v-49],[z+14,v-47],[z+28,v-36],[z+44,v-30],
      [z+59,v-19],[z+81,v-9],[edge-13,v-4],[edge,v]] as const;
    for(let x=z;x<edge;x++){
      const h=slope(x,tail),far=Math.max(v-59,h-10+Math.round((x-z)/12));
      ridge(c,x,far,v,'#315966');ridge(c,x,h,v,'#344c4c');
      if(h<v-1)ink(c,'#72857a',x,h,1,2);
    }
  }
  const stake=b+19,deck=v-10;
  // Rope ends at an actual post in the sloping bank. Far ordinary skiff,
  // recognizable pale hull, dark gunwale and two seats; no magical glow.
  ink(c,'#363f3d',stake,deck-6,2,9);
  ink(c,'#94886a',stake,deck-6,1,5);
  const x=b-12,y=v-15;
  ink(c,'#275860',x-2,y+8,29,1);
  ink(c,'#536d6c',x,y+1,24,2);
  ink(c,'#b6c4b9',x+1,y+3,23,2);
  ink(c,'#9fafa7',x+4,y+5,17,2);
  ink(c,'#454f4d',x+1,y+1,22);
  ink(c,'#a9b6ae',x+7,y+1,2,3);ink(c,'#a9b6ae',x+16,y+1,2,3);
  ink(c,'#d3d9cb',x+1,y,3);
  stroke(c,'#8e9278',x+23,y+2,stake-3,deck-3);
  stroke(c,'#8e9278',stake-3,deck-3,stake,deck-5);
  // One tiny anonymous boat-tender against the far bank. The mooring
  // remains on the stake; only its loose tail reaches the hand.
  const person=stake+12,feet=slope(person,[[a,v],[a+124,v],[a+176,v-4],[a+208,v-9],[a+242,v-21],[a+270,v-38],[z,v-49]])+1;
  ink(c,'#394849',person-1,feet-9,3,2);
  stroke(c,'#53605a',person,feet-7,person-1,feet-4,2);
  stroke(c,'#526463',person-1,feet-4,person-3,feet,1);
  stroke(c,'#384d50',person,feet-4,person+1,feet,1);
  stroke(c,'#59645b',person-1,feet-6,person-4,feet-4,1);
  stroke(c,'#8e9278',stake,deck-5,person-4,feet-4);

  // A grounded left lip softens the atmospheric edge without another
  // visible doorway. Low shoots are deliberately not colliders.
  for(const tx of [60,61,62])if(dry(r,tx,tx,11,2)){
    const u=px(tx+.5);stroke(c,DEEP,u,v-1,u-3,v-13,2);
    stroke(c,NEEDLE,u,v-1,u+5,v-9,2);
    stroke(c,TIP,u,v-2,u-2,v-9);
  }
}
// Invoked only by the strict reciprocal Lake Horn route painter. The
// closed older Bird art above is untouched; new dry floor is required.
export function birdShoreExtension(c:CanvasRenderingContext2D,r:RoomDef):void{
  if(at(r,81,8)==='#'||!dry(r,81,88,11,5))return;
  shore(c,r,true);
}
function knees(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number):void{
  for(const [x,d] of [[l,-1],[h,1]] as const){
    if(at(r,x,f)!=='='||at(r,x+d,f)!=='#')continue;
    const u=px(x+(d>0?1:0)),v=px(f)+4;
    stroke(c,DARK,u+d*2,v+12,u-d*13,v,3);
    stroke(c,BARK,u+d*2,v+11,u-d*13,v);
    ink(c,HEMP,u-d*13,v,3,2);
  }
}
// These three actual lower-shaft boards meet solid stone for one
// full row below. Longer rear metal knees emerge beyond the foreground
// platform lip instead of disappearing behind its trim.
function lowerShaftMounts(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [l,h]=B.lower.shaft;
  for(const f of [47,50,53])for(const [x,d] of [[l,-1],[h,1]] as const){
    if(at(r,x,f)!=='='||at(r,x+d,f)!=='#'||at(r,x+d,f+1)!=='#'||at(r,x,f+1)!=='.')continue;
    const u=px(x+(d>0?1:0)),v=px(f);
    stroke(c,DARK,u+d*2,v+29,u-d*16,v+11,4);
    stroke(c,'#667f77',u,v+28,u-d*16,v+11,2);
    stroke(c,'#39534f',u,v+29,u-d*16,v+12);
    ink(c,HEMP,u-d*5,v+24,3,2);
  }
}
function supportFloor(r:RoomDef,x:number,f:number):number{
  for(let bed=f+1;bed<=f+3;bed++){
    if(at(r,x,bed)==='#')return bed;
    if(at(r,x,bed)!=='.')break;
  }
  return 0;
}
function backedBoard(r:RoomDef,a:number,z:number,f:number,depth=0):boolean{
  if(depth>4||r.rows[f]?.slice(a,z+1)!=='====')return false;
  if(at(r,a-1,f)==='#'||at(r,z+1,f)==='#')return true;
  for(const x of [a,z]){
    if(supportFloor(r,x,f))return true;
    let roof=f-1;
    while(roof>0&&f-roof<=4&&at(r,x,roof)==='.')roof--;
    if(f-roof<=4&&(at(r,x,roof)==='#'||backedBoard(r,a,z,roof,depth+1)))return true;
  }
  return false;
}
function supports(c:CanvasRenderingContext2D,r:RoomDef,only?:readonly [number,number,number,number]):void{
  for(let f=1;f<r.rows.length;f++){
    if(only&&(f<only[2]||f>only[3]))continue;
    for(const m of r.rows[f]!.matchAll(/=+/g)){
      const a=m.index,z=a+m[0].length-1;
      if(z-a!==3||only&&(a!==only[0]||z!==only[1]))continue;
      knees(c,r,a,z,f);
      // A board without a wall cheek borrows a real stone/board overhead
      // only if that upper board has an actual stone jamb.
      for(const [x,d] of [[a,-1],[z,1]] as const){
        if(at(r,x+d,f)==='#')continue;
        const u=px(x+.5),w=px(f)+4,bed=supportFloor(r,x,f);
        if(bed){
          const bottom=px(bed);
          ink(c,DARK,u-2,w,5,bottom-w);ink(c,BARK,u-1,w+2,3,bottom-w-4);
          ink(c,HEMP,u,w+3,1,bottom-w-7);ink(c,LIGHT,u-5,bottom-3,11,3);
          continue;
        }
        let roof=f-1;
        while(roof>0&&f-roof<=4&&at(r,x,roof)==='.')roof--;
        if(f-roof>4||(at(r,x,roof)!=='#'&&!backedBoard(r,a,z,roof)))continue;
        const v=px(roof)+5;
        if(w>v){ink(c,DARK,u-1,v,3,w-v);ink(c,HEMP,u,v,1,w-v);ink(c,LIGHT,u-3,w-1,7,2);}
      }
    }
  }
}
/** Only actual linked rooms receive the static background; the live
 * bird, its quiet/startle reaction and text are runtime-only. */
export function birdArchitecture(room:RoomDef,crown:RoomDef|undefined,bird:RoomDef|undefined,base?:Painter):Painter|undefined{
  const native=isAuthoredBird(room),source=isAuthoredUpperPier(room);
  if((!native&&!source)||!birdLinked(source?room:crown,native?room:bird))return base;
  return(c,lights)=>{
    if(source)base?.(c,lights);
    c.save();
    if(native){shore(c,room);juniper(c,room);supports(c,room);lowerShaftMounts(c,room);}
    else supports(c,room,[163,166,19,28]);
    c.restore();
  };
}

/** Neighbour snapshots reuse the same static painter only on the actual
 * Crown↔Bird face. Other old lake previews keep their previous painter. */
export function birdPreviewArchitecture(room:RoomDef,from:RoomDef|undefined,base?:Painter):Painter|undefined{
  if(!from||!birdPair(from,room))return base;
  return birdArchitecture(room,isAuthoredUpperPier(from)?from:room,isAuthoredBird(from)?from:room,base);
}
