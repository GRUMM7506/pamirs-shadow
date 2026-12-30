import {expect,test,vi} from 'vitest';
import {MOVE,TILE} from '../src/config';
import {Player,windGust,type Ability} from '../src/game/player';
import type {Solid} from '../src/engine/tilemap';
import type {Action} from '../src/engine/input';
import {makeAvalancheRibs} from '../src/world/expedition-avalanche-ribs';
import {makeRimRidgeRoad} from '../src/world/expedition-rim-ridge-road';
import {RIM_RIDGE_LAYOUT as L,RIM_RIDGE_GATE,RIM_RIDGE_MASK,isAuthoredRimRidge} from '../src/world/ridge-route';
import {parseRoom,checkRoomShape,boundaries,type RoomDef} from '../src/world/room';
import {roomAtCell} from '../src/world/world';
import {openSeams} from '../src/world/threshold';
import {ledgeOnMap} from '../src/world/ledge';
import {mask,TestHost} from './helpers';
vi.mock('../src/world/world',()=>({roomAtCell:vi.fn()}));
const ribs=makeAvalancheRibs(true,true,true,true,true),road=makeRimRidgeRoad(true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[ribs,road].find(r=>r.footprint?.[y-r.y]?.[x-r.x]==='1'));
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
  let next:RoomDef|undefined;if(transfer&&room===ribs&&p.bottom<0)next=road;if(transfer&&room===road&&p.y>=road.h*17*TILE)next=ribs;
  if(next){const nx=p.x+(room.x-next.x)*30*TILE,up=room===ribs,vx=p.body.vx,vy=p.body.vy;
   if(up){p.place(nx,next.h*17*TILE-p.body.h-2);p.body.vy=Math.min(vy,-MOVE.jumpVel*1.25);}else{p.place(nx,1);p.body.vx=vx;p.body.vy=vy;}
   room=next;map=parseRoom(room).map;h.map=map;openSeams(room,map);crossed.push(room.id);
   if(!up&&coldReturn){arriving={x:73*TILE,y:0,w:4*TILE,h:TILE,active:false,oneWay:false,dx:0,dy:0};map.solids.push(arriving);}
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
function control(j:Run){j.fine(44.5,30);up(j,44.5,[27,24,21,18,15]);j.fine(55.5,15);}
function trial(j:Run){
 control(j);const [l,r,f]=L.crumble;j.h.map.solids.push({x:l*TILE,y:f*TILE,w:(r-l+1)*TILE,h:4,active:true,oneWay:true,dx:0,dy:0});
 j.tick(1,'right','jump');j.until(()=>j.p.wallDir===1,40,'right','jump');j.tick(4,'right');
 j.tick(1,'left','jump');j.until(()=>j.p.wallDir===-1,60,'left','jump');j.tick(4,'left');
 j.tick(1,'right','jump');j.until(()=>j.p.onGround,80,'right','jump');j.stand(8);
 expect(j.h.events.filter(e=>e==='walljump')).toHaveLength(2);
 j.fine(61.5,8);j.until(()=>j.cx()>=64.5,100,'right');j.tick(2,'right','jump');j.until(()=>j.p.onGround,100,'right','jump');j.stand(8);j.fine(74.5,8);
}
test('actual Wall-only two opposite wall jumps and physical upper gap reach old read mark',()=>{const j=fixture(road,47.5,30,['wall']);trial(j);});
test('exact mask and asymmetric ridge mouths preserve historic Ribs outside narrow original roof shaft',()=>{
 expect([road.footprint,isAuthoredRimRidge(road)]).toEqual([RIM_RIDGE_MASK,true]);for(const r of [ribs,road])expect(checkRoomShape(r)).toEqual([]);
 for(const b of boundaries(road))for(let i=0;i<b.length;i++){const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);expect(road.rows[y]![x]).toBe(y===33&&x>=43&&x<=46?'.':'#');}
 expect(ribs.ents?.filter(e=>e.flag===RIM_RIDGE_GATE)).toEqual([{type:'gate',x:73,y:0,w:4,h:1,flag:RIM_RIDGE_GATE,style:'shutter'}]);expect(road.ents?.some(e=>e.type==='gate')).toBe(false);
 const old=makeAvalancheRibs(true,true,true,true);expect(ribs.ents?.filter(e=>e.flag!==RIM_RIDGE_GATE)).toEqual(old.ents);
 for(let y=0;y<ribs.rows.length;y++)for(let x=0;x<ribs.rows[y]!.length;x++)if(ribs.rows[y]![x]!==old.rows[y]![x])expect(x>=73&&x<=76&&y<=18).toBe(true);
});
test('actual authorized old Ribs roof through native seam and ordinary zero-kit reciprocal with cold incoming clearance',()=>{
 const j=fixture(ribs,75.5,19,['wall'],[],true);j.jump(74.5,17);up(j,74.5,[15,12,9,6,3]);j.tick(2);j.until(()=>j.room()===road,65,'jump');j.until(()=>j.p.onGround&&j.feet()===30,90);control(j);
 const back=fixture(road,47.5,30,[],[],true,true);back.fine(44.5,30);back.drop(32);back.tick(2);back.tick(1,'down','jump');back.until(()=>back.room()===ribs,90);back.until(()=>back.p.onGround&&back.feet()===3,90);down(back,[6,9,12,15,17]);back.tick(2);back.tick(1,'down','jump');back.until(()=>back.p.onGround&&back.feet()===19,100,'right');expect(back.h.map.solids.some(s=>s.x===73*TILE&&s.y===0&&s.active)).toBe(true);
});
test('cold outgoing gate physical catch and grounded lower shelter ordinary return',()=>{
 const cold=fixture(ribs,74.5,3,[],[{x:73,y:0,w:4,h:1}]);cold.tick(35,'jump');cold.until(()=>cold.p.onGround&&cold.feet()===3,90);
 const j=fixture(road,47.5,30);j.fine(24.5,30);j.fine(44.5,30);up(j,44.5,[27,24,21,18,15]);j.fine(55.5,15);
});
test('ordinary no-Wall attempt cannot land upper shelf; falling through actual exhausted crumble returns to lower floor',()=>{
 const j=fixture(road,55.5,15,[]);
 const [l,r,f]=L.crumble;const slat:Solid={x:l*TILE,y:f*TILE,w:(r-l+1)*TILE,h:4,active:true,oneWay:true,dx:0,dy:0};j.h.map.solids.push(slat);
 j.tick(18,'right','jump');j.tick(60);expect(j.feet()).not.toBe(8);slat.active=false;
 j.until(()=>j.p.onGround&&j.feet()===15,90);j.fine(55.5,15);
});
