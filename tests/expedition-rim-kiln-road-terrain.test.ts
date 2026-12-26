import {expect,test,vi} from 'vitest';
import {MOVE,TILE} from '../src/config';
import {Player,windGust,type Ability} from '../src/game/player';
import type {Solid} from '../src/engine/tilemap';
import type {Action} from '../src/engine/input';
import {makeKiln} from '../src/world/expedition-kiln';
import {makeRimKilnRoad} from '../src/world/expedition-rim-kiln-road';
import {RIM_KILN_ROAD_LAYOUT as L,RIM_KILN_ROAD_GATE,isAuthoredRimKilnRoad} from '../src/world/kiln-rim-road-route';
import {parseRoom,checkRoomShape,boundaries,type RoomDef} from '../src/world/room';
import {roomAtCell} from '../src/world/world';
import {openSeams} from '../src/world/threshold';
import {ledgeOnMap} from '../src/world/ledge';
import {mask,TestHost} from './helpers';
vi.mock('../src/world/world',()=>({roomAtCell:vi.fn()}));
const kiln=makeKiln(true,true),road=makeRimKilnRoad(true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[kiln,road].find(r=>r.footprint?.[y-r.y]?.[x-r.x]==='1'));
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
  let next:RoomDef|undefined;if(transfer&&room===kiln&&p.bottom<0)next=road;if(transfer&&room===road&&p.y>=road.h*17*TILE)next=kiln;
  if(next){const nx=p.x+(room.x-next.x)*30*TILE,up=room===kiln,vx=p.body.vx,vy=p.body.vy;
   if(up){p.place(nx,next.h*17*TILE-p.body.h-2);p.body.vy=Math.min(vy,-MOVE.jumpVel*1.25);}else{p.place(nx,1);p.body.vx=vx;p.body.vy=vy;}
   room=next;map=parseRoom(room).map;h.map=map;openSeams(room,map);crossed.push(room.id);
   if(!up&&coldReturn){arriving={x:13*TILE,y:0,w:4*TILE,h:TILE,active:false,oneWay:false,dx:0,dy:0};map.solids.push(arriving);}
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
test('actual native body integration in both bounded physical draft columns, no other skill',()=>{
 const j=fixture(road,30.5,27);first(j);second(j);j.fine(51.5,15);
});
test.each([false,true])('inactive or premature first launch physically misses and returns locally (%s)',active=>{
 const j=fixture(road,30.5,27,[],[],false,false,active?[1]:[]);
 j.until(()=>j.cx()>=32.5,90,'right');if(!active)j.tick(1,'right','jump');j.until(()=>j.p.onGround&&j.feet()===29,100,'right');const t=j.ticks();
 j.fine(33.5,29);j.jump(31.5,27);j.fine(30.5,27);expect(j.ticks()-t).toBeLessThan(240);
});
test('premature second departure lands on actual short retry slat and ordinary recovery',()=>{
 const j=fixture(road,42.5,21,[],[],false,false,[2]);j.until(()=>j.cx()>=43.5,90,'right');j.until(()=>j.p.onGround&&j.feet()===23,100,'right');const t=j.ticks();j.fine(44.5,23);j.jump(42.5,21);expect(j.ticks()-t).toBeLessThan(240);
});
test('actual lawful old Kiln dry access and free no-kit return even with receiving gate closed',()=>{
 const j=fixture(kiln,84.5,11,['light'],[],true);j.until(()=>j.cx()<=15,600,'left');j.fine(14.5,11);up(j,14.5,[8,6,3]);j.tick(2);j.until(()=>j.room()===road,90,'jump');j.until(()=>j.p.onGround&&j.feet()===32,90);up(j,14.5,[29,26]);j.fine(30.5,27);
 const b=fixture(road,30.5,27,[],[],true,true);b.until(()=>b.cx()<=14.5,150,'left');b.until(()=>b.p.onGround&&b.feet()===29,90);b.drop(32);b.tick(2);b.tick(1,'down','jump');b.until(()=>b.room()===kiln,90);b.until(()=>b.p.onGround&&b.feet()===3,90);down(b,[6,8]);b.tick(2);b.tick(1,'down','jump');b.until(()=>b.p.onGround&&b.feet()===11,90);
 expect(b.h.map.solids.some(s=>s.x===13*TILE&&s.active)).toBe(true);
});
test('exact mask and no future exits; Kiln original Gauge gate and entities preserved',()=>{
 expect(isAuthoredRimKilnRoad(road)).toBe(true);expect(checkRoomShape(road)).toEqual([]);
 for(const b of boundaries(road))for(let i=0;i<b.length;i++){const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);expect(road.rows[y]![x]).toBe(y===33&&x>=13&&x<=16?'.':'#');}
 const old=makeKiln(true);expect(kiln.ents?.filter(e=>e.flag!==RIM_KILN_ROAD_GATE)).toEqual(old.ents);
 for(let y=0;y<kiln.rows.length;y++)for(let x=0;x<kiln.rows[y]!.length;x++)if(kiln.rows[y]![x]!==old.rows[y]![x])expect(x>=13&&x<=21&&y<=10).toBe(true);
 const cold=fixture(kiln,14.5,3,[],[{x:13,y:0,w:4,h:1}]);cold.tick(40,'jump');cold.until(()=>cold.p.onGround&&cold.feet()===3,90);
});
