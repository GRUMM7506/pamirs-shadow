import {expect,test,vi} from 'vitest';
import {TILE,MOVE} from '../src/config';
import {Player,type Ability} from '../src/game/player';
import {T,type Solid} from '../src/engine/tilemap';
import type {Action} from '../src/engine/input';
import {phasedCurrent} from '../src/game/swim-current';
import {makeRimMirrorRoad} from '../src/world/expedition-rim-mirror-road';
import {makeRimMirrorCache} from '../src/world/expedition-rim-mirror-cache';
import {RIM_MIRROR_CACHE_LAYOUT as L,RIM_MIRROR_CACHE_GATE,isAuthoredRimMirrorCache} from '../src/world/mirror-cache-route';
import {parseRoom,checkRoomShape,boundaries,type RoomDef} from '../src/world/room';
import {roomAtCell} from '../src/world/world';
import {openSeams} from '../src/world/threshold';
import {mask,TestHost} from './helpers';
vi.mock('../src/world/world',()=>({roomAtCell:vi.fn()}));
const road=makeRimMirrorRoad(true,true,true),cache=makeRimMirrorCache(true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[road,cache].find(r=>r.footprint?.[y-r.y]?.[x-r.x]==='1'));
type Collider={x:number,y:number,w:number,h:number};
function fixture(def:RoomDef,x:number,f:number,abilities:Ability[]=[],closed:Collider[]=[],transfer=false,coldReturn=false){
 let room=def,map=parseRoom(def).map,time=0;const p=new Player(),h=new TestHost(map,abilities),crossed:string[]=[];let arriving:Solid|undefined;
 Object.assign(h,{lakeCurrents:true});h.current=()=>{if(room!==cache||map.at(p.cx,p.cy)!==T.WATER)return 0;const x=p.cx/TILE,y=p.cy/TILE;return x>=38&&x<42&&y>=28&&y<29?phasedCurrent(L.surfaceFlow,L.period,time):x>=28&&x<42&&y>=29&&y<32?phasedCurrent(L.deepFlow,L.period,time):0;};openSeams(room,map);
 for(const s of closed)map.solids.push({x:s.x*TILE,y:s.y*TILE,w:s.w*TILE,h:s.h*TILE,active:true,oneWay:false,dx:0,dy:0});
 p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
 const cx=()=>p.cx/TILE,feet=()=>p.bottom/TILE;
 const status=()=>JSON.stringify([room.id,time,cx(),feet(),p.body.vx,p.body.vy,p.wallDir,p.state,p.onGround,h.events.slice(-8)]);
 const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){
  h.input.feed(mask(...keys));p.update(h);time++;
  let next:RoomDef|undefined;if(transfer&&room===road&&p.x+p.body.w<0)next=cache;if(transfer&&room===cache&&p.x>=60*TILE)next=road;
  if(next){const ny=p.y+(room.y-next.y)*17*TILE,vx=p.body.vx,vy=p.body.vy;
   p.place(next===cache?60*TILE-p.body.w-1:1,ny);p.body.vx=vx;p.body.vy=vy;
   room=next;map=parseRoom(room).map;h.map=map;openSeams(room,map);crossed.push(room.id);
   if(next===road&&coldReturn){arriving={x:0,y:6*TILE,w:TILE,h:5*TILE,active:false,oneWay:false,dx:0,dy:0};map.solids.push(arriving);}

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

const cy=(j:Run)=>j.p.cy/TILE;
const headClear=(j:Run)=>j.h.map.at(j.p.cx,j.p.y+2)!==T.WATER;
function loop(j:Run,stop:()=>boolean,keys:()=>Action[],n=500){
 for(let i=0;i<n&&!stop();i++)j.tick(1,...keys());expect(stop(),j.status()).toBe(true);
}
function dive(j:Run,reverse=true,low=false){
 j.until(()=>j.ticks()%440===(reverse?220:0),450);
 j.until(()=>j.cx()<=40.5,90,'left');j.until(()=>cy(j)>=29.5,90,'down');
 const t=j.ticks();
 loop(j,()=>j.cx()<=31.5,()=>['left',...(cy(j)<29.5?['down' as const]:cy(j)>30.6?['up' as const]:[])],200);
 const travel=j.ticks()-t;
 if(low){j.until(()=>j.feet()>=32.99,100,'down');j.until(()=>j.p.air<=80,600,'down');}
 loop(j,()=>headClear(j)&&j.p.inWater,()=>['up',...(j.cx()<30.3?['right' as const]:j.cx()>31.8?['left' as const]:[])],100);
 const air=j.p.air;j.tick(1);expect(j.p.air).toBe(Math.min(600,air+6));expect(j.p.inWater).toBe(true);
 if(low){expect(air).toBeLessThan(80);expect(air).toBeGreaterThan(0);}
 loop(j,()=>j.cx()>=28.9&&j.cx()<=30&&headClear(j)&&j.p.inWater&&j.feet()<=29.15,
 ()=>[...(j.cx()>29.5?['left' as const]:j.cx()<29.2?['right' as const]:[]),...(j.feet()>29.15?['up' as const]:j.feet()<28.55?['down' as const]:[])],150);
 j.tick(1,'left','jump');j.until(()=>j.cx()<=26.6,90,'left','jump');j.until(()=>j.p.onGround&&j.feet()===27,90);j.fine(20.5,27);j.tick(40);expect(j.p.air).toBe(MOVE.airMax);
 return travel;
}
test('real opposing weak current dive and head-clear torso-wet pocket; wrong phase is faster, not same proof',()=>{
 const j=fixture(cache,45.5,28,['swim','double']);const opposite=dive(j);
 const k=fixture(cache,45.5,28,['swim','double']);const aided=dive(k,false);expect(opposite).toBeGreaterThan(aided+40);
});
test('natural low air without pose injection recovers from same true submerged pocket',()=>{
 const j=fixture(cache,45.5,28,['swim','double']);dive(j,true,true);
});
test('actual old Road dry entry and eligible wet approach; zero-kit dry return from far bank',()=>{
 const j=fixture(road,19.5,25,['swim','double'],[],true);
 j.until(()=>j.cx()<=14.5,90,'left');j.until(()=>j.p.onGround&&j.feet()===26,90);up(j,14.5,[23,21,18,15,12]);j.jump(9.5,11);j.until(()=>j.room()===cache,120,'left');j.until(()=>j.p.onGround&&j.feet()===28,90);j.fine(45.5,28);
 const b=fixture(cache,20.5,27,[],[],true,true);b.fine(17.5,27);b.jump(14.5,24);b.jump(14.5,21);b.fine(54.5,21);b.drop(24);b.drop(27);b.until(()=>b.room()===road,120,'right');b.until(()=>b.p.onGround&&b.feet()===11,90);b.fine(9.5,11);expect(b.h.map.solids.some(s=>s.x===0&&s.active)).toBe(true);
});
test('slow and Dash free exit even before wet proof',()=>{
 for(const kit of [[],['dash']] as Ability[][]){
  const j=fixture(cache,57.5,28,kit,[],true,true);if(kit.length)j.tick(1,'right','dash');j.until(()=>j.room()===road,90,'right');j.until(()=>j.p.onGround&&j.feet()===11,90);j.fine(9.5,11);expect(j.h.map.solids.some(s=>s.x===0&&s.active)).toBe(true);
 }
});
test('exact hidden mask, real two Current entities, narrow old dry collar only and no reciprocal gate',()=>{
 expect(isAuthoredRimMirrorCache(cache)).toBe(true);expect(cache.secret).toBe(true);expect(checkRoomShape(cache)).toEqual([]);
 expect(cache.ents?.filter(e=>e.type==='current')).toHaveLength(2);expect(cache.ents?.some(e=>e.type==='gate')).toBe(false);
 for(const b of boundaries(cache))for(let i=0;i<b.length;i++){const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);expect(cache.rows[y]![x]).toBe(x===59&&y>=23&&y<=27?'.':'#');}
 const old=makeRimMirrorRoad(true,true);expect(road.ents?.filter(e=>e.flag!==RIM_MIRROR_CACHE_GATE)).toEqual(old.ents);
 for(let y=0;y<road.rows.length;y++)for(let x=0;x<road.rows[y]!.length;x++)if(road.rows[y]![x]!==old.rows[y]![x])expect(x<=5&&y>=6&&y<=10).toBe(true);
});
