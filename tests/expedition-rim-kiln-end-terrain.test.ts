import {expect,test,vi} from 'vitest';
import {MOVE,TILE} from '../src/config';
import {Player,windGust,type Ability} from '../src/game/player';
import {T,isSolid,type Solid} from '../src/engine/tilemap';
import type {Action} from '../src/engine/input';
import {makeRimKilnRoad} from '../src/world/expedition-rim-kiln-road';
import {makeRimKilnEnd} from '../src/world/expedition-rim-kiln-end';
import {RIM_KILN_ROAD_LAYOUT as L} from '../src/world/kiln-rim-road-route';
import {RIM_KILN_END_LAYOUT as E,RIM_KILN_END_GATE,isAuthoredRimKilnEnd} from '../src/world/kiln-rim-end-route';
import {parseRoom,checkRoomShape,boundaries,type RoomDef} from '../src/world/room';
import {roomAtCell} from '../src/world/world';
import {openSeams} from '../src/world/threshold';
import {ledgeOnMap} from '../src/world/ledge';
import {mask,TestHost} from './helpers';
vi.mock('../src/world/world',()=>({roomAtCell:vi.fn()}));
const road=makeRimKilnRoad(true,true),end=makeRimKilnEnd(true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[road,end].find(r=>r.footprint?.[y-r.y]?.[x-r.x]==='1'));
type Collider={x:number,y:number,w:number,h:number};
function fixture(def:RoomDef,x:number,f:number,abilities:Ability[]=[],closed:Collider[]=[],transfer=false,coldReturn=false,columns:number[]=[1,2]){
 let room=def,map=parseRoom(def).map,time=0;const p=new Player(),h=new TestHost(map,abilities),crossed:string[]=[];let arriving:Solid|undefined;
 h.wind=()=>windGust(time)*(room.wind??0);openSeams(room,map);
 for(const s of closed)map.solids.push({x:s.x*TILE,y:s.y*TILE,w:s.w*TILE,h:s.h*TILE,active:true,oneWay:false,dx:0,dy:0});
 p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
 const cx=()=>p.cx/TILE,feet=()=>p.bottom/TILE;
 const status=()=>JSON.stringify([room.id,time,cx(),feet(),p.body.vx,p.body.vy,p.wallDir,p.state,p.onGround,h.events.slice(-8)]);
 const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){
  h.input.feed(mask(...keys));
  if(room===road&&p.state==='normal'&&!p.inWater&&!p.body.onGround(map)){
   for(const i of columns){const [l,t,r,b]=i===1?L.column1:L.column2;
    if(p.cx/TILE>=l&&p.cx/TILE<r+1&&p.cy/TILE>=t&&p.cy/TILE<b+1&&p.body.vy>-L.draftCap)p.body.vy=Math.max(-L.draftCap,p.body.vy-L.draftAccel);
   }
  }
  p.update(h);time++;
  let next:RoomDef|undefined;if(transfer&&room===road&&p.bottom<0)next=end;if(transfer&&room===end&&p.y>=end.h*17*TILE)next=road;
  if(next){const nx=p.x+(room.x-next.x)*30*TILE,up=room===road,vx=p.body.vx,vy=p.body.vy;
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

function hover(j:Run,x:number,f:number){
 for(let i=0;i<90&&j.feet()>f;i++)j.tick(1,'jump',...(j.cx()>x+.6?['left' as const]:j.cx()<x-.3?['right' as const]:[]));
 expect(j.feet(),j.status()).toBeLessThanOrEqual(f);
}
function first(j:Run){
 j.until(()=>j.cx()>=32.5,90,'right');j.tick(1,'right','jump');j.until(()=>j.cx()>=34.5,90,'right','jump');hover(j,34.5,20.4);
 j.until(()=>j.cx()>=39.5,90,'right','jump');j.until(()=>j.p.onGround&&j.feet()===21,90);
}
function second(j:Run){
 j.fine(42.5,21);j.tick(1,'left');j.tick(4);j.until(()=>j.cx()>=43.5,90,'right');j.tick(1,'right','jump');j.until(()=>j.cx()>=45.5,90,'right','jump');hover(j,45.5,14.4);
 j.until(()=>j.cx()>=50.5,90,'right','jump');j.until(()=>j.p.onGround&&j.feet()===15,90);
}

function visible(j:Run,range:number){
 const x=j.p.cx+j.p.facing*3,y=j.p.cy+2;
 return E.reflectors.map(([tx,ty])=>{
  const rx=(tx+.5)*TILE,ry=(ty+.5)*TILE,d=Math.hypot(rx-x,ry-y);
  if(d>range)return false;
  for(let i=0;i<=Math.ceil(d);i++){
   const u=i/Math.ceil(d),raw=j.h.map.at(x+(rx-x)*u,y+(ry-y)*u);
   if(isSolid(raw)||raw===T.ONEWAY)return false;
  }
  return true;
 });
}
test('actual same grounded mark sees both opposite reflectors within base 150; offcenter and jump physically block even Wick',()=>{
 const j=fixture(end,45.5,13);expect(visible(j,150)).toEqual([true,true]);j.tick(1,'left');j.tick(4);expect(visible(j,150)).toEqual([true,true]);
 j.fine(43.5,13);expect(visible(j,190)).toEqual([true,false]);j.fine(47.5,13);expect(visible(j,190)).toEqual([false,true]);
 j.fine(45.5,13);j.tick(1,'jump');j.until(()=>j.feet()<=10.3,50,'jump');expect(visible(j,190)).toEqual([false,false]);
});
test('actual niche cover denies access, open nook reachable and independent one-way escape',()=>{
 const j=fixture(end,45.5,13,[],[{x:48,y:4,w:1,h:4}]);up(j,45.5,[10,8]);j.tick(40,'right');expect(j.cx()).toBeLessThan(48);j.fine(45.5,8);
 const cover=j.h.map.solids.find(s=>s.x===48*TILE)!;cover.active=false;j.fine(51.5,8);cover.active=true;
 j.fine(52.5,8);j.drop(13);j.fine(60.5,13);
});
test('old actual bounded drafts both remain native and exact dry running route to linked roof',()=>{
 const j=fixture(road,30.5,27);first(j);second(j);j.fine(51.5,15);
 const k=fixture(road,19.5,27,[],[],true,true,[]);k.until(()=>k.cx()<=14.5,90,'left');k.until(()=>k.p.onGround&&k.feet()===29,90);up(k,14.5,[26,23,20,17,14,11]);k.fine(41.5,11);k.jump(43.5,8);k.fine(44.5,8);up(k,44.5,[6,3]);k.tick(2);k.until(()=>k.room()===end,90,'jump');k.until(()=>k.p.onGround&&k.feet()===32,90);up(k,74.5,[29,26,23,20,17,14]);k.jump(70.5,13);k.fine(45.5,13);
});
test('actual free dry no-kit return and receiving gate closes after body clears',()=>{
 const j=fixture(end,79.5,13,[],[],true,true,[]);j.until(()=>j.cx()<=74.5,90,'left');j.until(()=>j.p.onGround&&j.feet()===14,90);down(j,[17,20,23,26,29,32]);j.tick(2);j.tick(1,'down','jump');j.until(()=>j.room()===road,90);j.until(()=>j.p.onGround&&j.feet()===3,90);down(j,[6,8]);j.until(()=>j.cx()<=41.5,90,'left');j.until(()=>j.p.onGround&&j.feet()===11,90);
 expect(j.h.map.solids.some(s=>s.x===43*TILE&&s.active)).toBe(true);
});
test('exact owned mask, former draft geometry unchanged, cold outbound catches',()=>{
 expect(isAuthoredRimKilnEnd(end)).toBe(true);expect(checkRoomShape(end)).toEqual([]);
 for(const b of boundaries(end))for(let i=0;i<b.length;i++){const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);expect(end.rows[y]![x]).toBe(y===33&&x>=73&&x<=76?'.':'#');}
 const old=makeRimKilnRoad(true);expect(road.ents?.filter(e=>e.flag!==RIM_KILN_END_GATE)).toEqual(old.ents);
 for(let y=0;y<road.rows.length;y++)for(let x=0;x<road.rows[y]!.length;x++)if(road.rows[y]![x]!==old.rows[y]![x])expect((x>=43&&x<=46&&y<=8)||(x===43&&y>=9&&y<=10)).toBe(true);
 const cold=fixture(road,44.5,3,[],[{x:43,y:0,w:4,h:1}],false,false,[]);cold.tick(40,'jump');cold.until(()=>cold.p.onGround&&cold.feet()===3,90);
});
