import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Player,windGust,type Ability} from '../src/game/player';
import type {Solid} from '../src/engine/tilemap';
import type {Action} from '../src/engine/input';
import {makeRimRidgeRoad} from '../src/world/expedition-rim-ridge-road';
import {makeRimRidgeCache} from '../src/world/expedition-rim-ridge-cache';
import {RIM_RIDGE_CACHE_LAYOUT as L,RIM_RIDGE_CACHE_GATE,isAuthoredRimRidgeCache} from '../src/world/ridge-cache-route';
import {parseRoom,checkRoomShape,boundaries,type RoomDef} from '../src/world/room';
import {roomAtCell} from '../src/world/world';
import {openSeams} from '../src/world/threshold';
import {mask,TestHost} from './helpers';
vi.mock('../src/world/world',()=>({roomAtCell:vi.fn()}));
const road=makeRimRidgeRoad(true,true,true),cache=makeRimRidgeCache(true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[road,cache].find(r=>r.footprint?.[y-r.y]?.[x-r.x]==='1'));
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
  let next:RoomDef|undefined;if(transfer&&room===road&&p.x+p.body.w<30*TILE)next=cache;if(transfer&&room===cache&&p.x>=60*TILE)next=road;
  if(next){const ny=p.y+(room.y-next.y)*17*TILE,vx=p.body.vx,vy=p.body.vy;
   p.place(next===cache?60*TILE-p.body.w-1:30*TILE+1,ny);p.body.vx=vx;p.body.vy=vy;
   room=next;map=parseRoom(room).map;h.map=map;openSeams(room,map);crossed.push(room.id);
   if(next===road&&coldReturn){arriving={x:30*TILE,y:6*TILE,w:TILE,h:5*TILE,active:false,oneWay:false,dx:0,dy:0};map.solids.push(arriving);}

  }
  if(arriving&&p.x>=arriving.x+arriving.w)arriving.active=true;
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
function control(j:Run){j.fine(44.5,30);up(j,44.5,[27,24,21,18,15]);j.fine(34.5,15);}

test('actual named grip launch reaches cache and supported claim',()=>{
 const j=fixture(road,47.5,30,['wall'],[],true);control(j);
 j.tick(7,'jump');j.until(()=>j.p.wallDir===1,40,'right','jump');j.tick(4,'right');
 j.tick(1,'left','jump');j.until(()=>j.room()===cache,60,'left','jump');j.until(()=>j.p.onGround,80);j.stand(28);
 j.fine(41.5,28);j.jump(39.5,26);j.fine(31.5,26);j.jump(29.5,24);j.fine(22.5,24);up(j,22.5,[23,20,17,14,11]);j.fine(12.5,11);
});
test('actual free dry return before claim closes receiving gate only after clearance',()=>{
 const j=fixture(cache,55.5,28,[],[],true,true);j.until(()=>j.room()===road,90,'right');j.until(()=>j.p.onGround&&j.feet()===11,80);j.until(()=>j.p.onGround&&j.feet()===15,80,'right');
 expect(j.h.map.solids.some(s=>s.x===30*TILE&&s.active)).toBe(true);
});
test('actual walk and Dash meet cold hidden gate',()=>{
 const j=fixture(road,32.5,11,['dash'],[{x:30,y:6,w:1,h:5}],true);j.tick(40,'left');j.tick(1);j.tick(1,'left','dash');j.tick(40,'left');expect(j.room()).toBe(road);
});
test('exact hidden mask and old Road modifications limited to collar',()=>{
 expect(isAuthoredRimRidgeCache(cache)).toBe(true);expect(cache.secret).toBe(true);expect(checkRoomShape(cache)).toEqual([]);
 for(const b of boundaries(cache))for(let i=0;i<b.length;i++){const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);expect(cache.rows[y]![x]).toBe(x===59&&y>=23&&y<=27?'.':'#');}
 expect(road.ents?.filter(e=>e.flag===RIM_RIDGE_CACHE_GATE)).toHaveLength(1);expect(cache.ents?.some(e=>e.type==='gate')).toBe(false);
 const old=makeRimRidgeRoad(true,true);for(let y=0;y<road.rows.length;y++)for(let x=0;x<road.rows[y]!.length;x++)if(road.rows[y]![x]!==old.rows[y]![x])expect(x>=30&&x<=35&&y>=6&&y<=14).toBe(true);
 expect(L.grip).toEqual([35,7,11]);
});
