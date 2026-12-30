import {expect,test,vi} from 'vitest';
import {MOVE,TILE} from '../src/config';
import {Player,windGust,type Ability} from '../src/game/player';
import type {Solid} from '../src/engine/tilemap';
import type {Action} from '../src/engine/input';
import {makeRimMirrorRoad} from '../src/world/expedition-rim-mirror-road';
import {makeRimMirrorEnd} from '../src/world/expedition-rim-mirror-end';
import {RIM_MIRROR_END_GATE,isAuthoredRimMirrorEnd} from '../src/world/mirror-end-route';
import {parseRoom,checkRoomShape,boundaries,type RoomDef} from '../src/world/room';
import {roomAtCell} from '../src/world/world';
import {openSeams} from '../src/world/threshold';
import {ledgeOnMap} from '../src/world/ledge';
import {mask,TestHost} from './helpers';
vi.mock('../src/world/world',()=>({roomAtCell:vi.fn()}));
const approach=makeRimMirrorRoad(true,true),lens=makeRimMirrorEnd(true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[approach,lens].find(r=>r.footprint?.[y-r.y]?.[x-r.x]==='1'));
type Collider={x:number,y:number,w:number,h:number};
function fixture(def:RoomDef,x:number,f:number,abilities:Ability[]=[],closed:Collider[]=[],transfer=false,coldReturn=false){
 let room=def,map=parseRoom(def).map,time=0;const p=new Player(),h=new TestHost(map,abilities),crossed:string[]=[];let arriving:Solid|undefined;
 h.wind=()=>windGust(time)*(room.wind??0);openSeams(room,map);
 for(const s of closed)map.solids.push({x:s.x*TILE,y:s.y*TILE,w:s.w*TILE,h:s.h*TILE,active:true,oneWay:false,dx:0,dy:0});
 p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
 const cx=()=>p.cx/TILE,feet=()=>p.bottom/TILE;
 const status=()=>JSON.stringify([room.id,time,cx(),feet(),p.body.vx,p.body.vy,p.wallDir,p.state,p.onGround,h.events.slice(-8)]);
 const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){
  h.input.feed(mask(...keys));p.update(h);time++;
  let next:RoomDef|undefined;if(transfer&&room===approach&&p.bottom<0)next=lens;if(transfer&&room===lens&&p.y>=lens.h*17*TILE)next=approach;
  if(next){const nx=p.x+(room.x-next.x)*30*TILE,up=room===approach,vx=p.body.vx,vy=p.body.vy;
   if(up){p.place(nx,next.h*17*TILE-p.body.h-2);p.body.vy=Math.min(vy,-MOVE.jumpVel*1.25);}else{p.place(nx,1);p.body.vx=vx;p.body.vy=vy;}
   room=next;map=parseRoom(room).map;h.map=map;openSeams(room,map);crossed.push(room.id);
   if(!up&&coldReturn){arriving={x:43*TILE,y:0,w:4*TILE,h:TILE,active:false,oneWay:false,dx:0,dy:0};map.solids.push(arriving);}
   if(up){const spot=ledgeOnMap(map,p.x,p.y,p.body.w,p.body.h,p.facing);if(spot){p.place(spot.x,spot.y);p.body.vx=0;p.body.vy=-1.5;}}
  }
  if(arriving&&p.y>=arriving.y+arriving.h)arriving.active=true;
  if(map.solidRect(p.x,p.y,p.body.w,p.body.h))throw Error('embedded '+status());
  if(h.events.some(e=>e==='deep'||e==='hazard'||e==='drown'))throw Error('unsafe '+status());
 }};
 const until=(stop:()=>boolean,n:number,...keys:Action[])=>{let i=0;for(;i<n&&!stop();i++)tick(1,...keys);expect(stop(),status()).toBe(true);return i;};
 const stand=(f:number)=>expect([p.onGround,feet(),p.inWater],status()).toEqual([true,f,false]);
 const fine=(target:number,f:number)=>{for(let i=0;i<420;i++){if(Math.abs(cx()-target)<.125&&p.onGround&&feet()===f){tick(4);return;}tick(1,...(Math.abs(cx()-target)<.125?[]:[cx()<target?'right' as const:'left' as const]));}throw Error('fine '+status());};
 const jump=(target:number,f:number)=>{tick(2);for(let i=0;i<100;i++){if(i>0&&p.onGround&&feet()===f&&Math.abs(cx()-target)<.26){tick(5);return;}const keys:Action[]=Math.abs(cx()-target)<.2?[]:[cx()<target?'right':'left'];if(i<24)keys.push('jump');tick(1,...keys);}throw Error('jump '+status());};
 const drop=(f:number)=>{tick(2);tick(1,'down','jump');until(()=>p.onGround&&feet()===f,100);stand(f);};
 tick(4);return {p,h,cx,feet,status,tick,until,stand,fine,jump,drop,room:()=>room,crossed,ticks:()=>time};
}
type Run=ReturnType<typeof fixture>;
function up(j:Run,x:number,fs:number[]){for(const f of fs)j.jump(x,f);}
function down(j:Run,fs:number[]){for(const f of fs)j.drop(f);}

function launch(j:Run){
 j.until(()=>j.cx()<=63.75,90,'left');j.tick(1,'left','jump');j.until(()=>j.p.x+j.p.body.w<=63*TILE,45,'left','jump');
}
function turn(j:Run){
 j.until(()=>j.p.body.vx>=.1,45,'right');j.tick(1,'right');expect(j.p.x+j.p.body.w).toBeLessThanOrEqual(63*TILE);
}
test('actual reverse airborne movement and delayed owned Double from below roof reach hard lens shelf',()=>{
 const j=fixture(lens,67.5,13,['double']);launch(j);turn(j);j.tick(1,'right','jump');j.until(()=>j.p.onGround&&j.feet()===9,100,'right','jump');
 expect(j.h.events).toContain('djump');j.fine(68.5,9);
});
test('real early second impulse strikes roof and misses; native ordinary return from catch',()=>{
 const j=fixture(lens,67.5,13,['double']);j.until(()=>j.cx()<=63.75,90,'left');j.tick(1,'left','jump');j.tick(1,'left');j.tick(1,'left','jump');j.tick(8,'left','jump');j.tick(12,'right');
 j.until(()=>j.p.onGround&&j.feet()===16,90);const t=j.ticks();j.fine(61.5,16);j.jump(64.5,13);j.fine(67.5,13);expect(j.ticks()-t).toBeLessThan(240);
});
test('late or absent Double lands short of high shelf',()=>{
 for(const kit of [['double'] as Ability[],[] as Ability[]]){
  const j=fixture(lens,67.5,13,kit);launch(j);turn(j);
  if(kit.length)j.until(()=>j.feet()>=13.2,50);
  j.tick(1,'right','jump');j.until(()=>j.p.onGround,100,'right','jump');expect(j.feet()).not.toBe(9);
 }
});
test('actual lawful roof approach and receipt-independent dry descent after free return',()=>{
 const j=fixture(approach,19.5,25,[],[],true);j.until(()=>j.cx()<=14.5,120,'left');j.until(()=>j.p.onGround&&j.feet()===26,90);up(j,14.5,[23,21,18,15]);j.fine(44.5,15);up(j,44.5,[12,9,6,3]);j.tick(2);j.until(()=>j.room()===lens,90,'jump');j.until(()=>j.p.onGround&&j.feet()===32,90);up(j,104.5,[29,26,23,20,17,14]);j.jump(100.5,13);j.fine(67.5,13);
 const b=fixture(lens,109.5,13,[],[],true,true);b.until(()=>b.cx()<=104.5,90,'left');b.until(()=>b.p.onGround&&b.feet()===14,90);down(b,[17,20,23,26,29,32]);b.tick(2);b.tick(1,'down','jump');b.until(()=>b.room()===approach,90);b.until(()=>b.p.onGround&&b.feet()===3,90);down(b,[6,9,12,15]);b.fine(14.5,15);down(b,[18,21,23,26]);b.jump(19.5,25);
 expect(b.h.map.solids.some(s=>s.x===43*TILE&&s.active)).toBe(true);
});
test('exact authored mask and narrow linked roof preserve former water trial',()=>{
 expect(checkRoomShape(lens)).toEqual([]);expect(isAuthoredRimMirrorEnd(lens)).toBe(true);
 for(const b of boundaries(lens))for(let i=0;i<b.length;i++){const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);expect(lens.rows[y]![x]).toBe(y===33&&x>=103&&x<=106?'.':'#');}
 const old=makeRimMirrorRoad(true);expect(approach.ents?.filter(e=>e.flag!==RIM_MIRROR_END_GATE)).toEqual(old.ents);
 for(let y=0;y<approach.rows.length;y++)for(let x=0;x<approach.rows[y]!.length;x++)if(approach.rows[y]![x]!==old.rows[y]![x])expect(x>=43&&x<=46&&y<=12).toBe(true);
});
