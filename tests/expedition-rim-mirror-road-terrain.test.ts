import {expect,test,vi} from 'vitest';
import {TILE,MOVE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Player,type Ability} from '../src/game/player';
import type {Solid} from '../src/engine/tilemap';
import type {Action} from '../src/engine/input';
import {phasedCurrent} from '../src/game/swim-current';
import {makeLakeChime} from '../src/world/expedition-lake-chime';
import {makeRimMirrorRoad} from '../src/world/expedition-rim-mirror-road';
import {RIM_MIRROR_ROAD_LAYOUT as L,RIM_MIRROR_ROAD_GATE,isAuthoredRimMirrorRoad} from '../src/world/mirror-road-route';
import {parseRoom,checkRoomShape,boundaries,type RoomDef} from '../src/world/room';
import {roomAtCell} from '../src/world/world';
import {openSeams} from '../src/world/threshold';
import {ledgeOnMap} from '../src/world/ledge';
import {mask,TestHost} from './helpers';
vi.mock('../src/world/world',()=>({roomAtCell:vi.fn()}));
const chime=makeLakeChime(true,true,true),road=makeRimMirrorRoad(true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[chime,road].find(r=>r.footprint?.[y-r.y]?.[x-r.x]==='1'));
type Collider={x:number,y:number,w:number,h:number};
function fixture(def:RoomDef,x:number,f:number,abilities:Ability[]=[],closed:Collider[]=[],transfer=false,coldReturn=false){
 let room=def,map=parseRoom(def).map,time=0;const p=new Player(),h=new TestHost(map,abilities),crossed:string[]=[];let arriving:Solid|undefined;
 Object.assign(h,{lakeCurrents:true});h.current=()=>room===road&&p.cx/TILE>=37&&p.cx/TILE<49&&p.cy/TILE>=25&&p.cy/TILE<29&&map.at(p.cx,p.cy)===T.WATER?phasedCurrent(L.flow,L.period,time):0;openSeams(room,map);
 for(const s of closed)map.solids.push({x:s.x*TILE,y:s.y*TILE,w:s.w*TILE,h:s.h*TILE,active:true,oneWay:false,dx:0,dy:0});
 p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
 const cx=()=>p.cx/TILE,feet=()=>p.bottom/TILE;
 const status=()=>JSON.stringify([room.id,time,cx(),feet(),p.body.vx,p.body.vy,p.wallDir,p.state,p.onGround,h.events.slice(-8)]);
 const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){
  h.input.feed(mask(...keys));p.update(h);time++;
  let next:RoomDef|undefined;if(transfer&&room===chime&&p.bottom<0)next=road;if(transfer&&room===road&&p.y>=road.h*17*TILE)next=chime;
  if(next){const nx=p.x+(room.x-next.x)*30*TILE,up=room===chime,vx=p.body.vx,vy=p.body.vy;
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

const cy=(j:Run)=>j.p.cy/TILE;
const headClear=(j:Run)=>j.h.map.at(j.p.cx,j.p.y+2)!==T.WATER;
function loop(j:Run,stop:()=>boolean,keys:()=>Action[],n=500){
 for(let i=0;i<n&&!stop();i++)j.tick(1,...keys());expect(stop(),j.status()).toBe(true);
}
function pocket(j:Run,low=false){
 j.until(()=>j.cx()>22,90,'right');j.until(()=>cy(j)>27,90,'down');
 j.until(()=>j.cx()>=33.9,220,'right','down');
 if(low)j.until(()=>j.p.air<=100,600,'down');
 j.until(()=>j.cx()>=35,90,'right','up');j.until(()=>headClear(j)&&j.feet()<=25.5625,160,'up');
 if(low){expect(j.p.air).toBeLessThan(100);expect(j.p.air).toBeGreaterThan(0);}
 j.tick(1,'left','jump');j.until(()=>j.cx()<32.8,90,'left','jump');j.until(()=>j.p.onGround&&j.feet()===24,90);j.tick(35);
 expect(j.p.air).toBe(MOVE.airMax);
}
function cross(j:Run,reverse=true){
 const phase=reverse?200:0;j.until(()=>j.ticks()%400===phase,450);
 j.until(()=>j.cx()>=35.25,90,'right');j.until(()=>j.p.inWater,90,'down');j.until(()=>cy(j)>=26,90,'down');
 j.until(()=>headClear(j)&&j.feet()<=25.5625,120,'up');
 if(!reverse){for(let i=0;i<50;i++)j.tick(1,'right',...(j.feet()>26?['up' as const]:j.feet()<25.4?['down' as const]:[]));return;}
 loop(j,()=>j.cx()>=40.4,()=>['right',...(j.feet()>26?['up' as const]:j.feet()<25.4?['down' as const]:[])],90);
 j.until(()=>j.cx()>=44.875&&headClear(j)&&j.feet()<=25.5625,90,'right','up');
}
test('native reverse current from a recovered dry pocket and true delayed Double land on high bank',()=>{
 const j=fixture(road,19.5,25,['double','swim']);pocket(j);cross(j);
 j.tick(1,'right','jump');j.until(()=>j.p.x>=47*TILE&&j.feet()<=23.65&&!j.p.inWater,40,'right','jump');
 j.tick(1,'right');j.tick(1,'right','jump');j.until(()=>j.p.onGround&&j.feet()===21,90,'right','jump');
 expect(j.h.events).toContain('djump');j.fine(53.5,21);
});
test('natural low air recovers at actual pocket; opposing current cannot replicate launch',()=>{
 const j=fixture(road,19.5,25,['double','swim']);pocket(j,true);cross(j,false);expect(j.cx()).toBeLessThan(40.4);
});
test('native physical Chime roof warm and reversible dry zero-kit return',()=>{
 const j=fixture(chime,14.5,11,['double','swim'],[],true);up(j,14.5,[8,6,3]);j.tick(2);j.until(()=>j.room()===road,90,'jump');j.until(()=>j.p.onGround&&j.feet()===32,90);up(j,14.5,[29,26]);j.jump(19.5,25);
 const back=fixture(road,19.5,25,[],[],true,true);back.until(()=>back.cx()<=14.5,120,'left');back.until(()=>back.p.onGround&&back.feet()===26,90);down(back,[29,32]);back.tick(2);back.tick(1,'down','jump');back.until(()=>back.room()===chime,90);back.until(()=>back.p.onGround&&back.feet()===3,90);down(back,[6,8]);back.tick(2);back.tick(1,'down','jump');back.until(()=>back.p.onGround&&back.feet()===11,90);
});
test('exact boundaries and gate preserve old Chime except narrow roof',()=>{
 expect(isAuthoredRimMirrorRoad(road)).toBe(true);expect(checkRoomShape(road)).toEqual([]);
 for(const b of boundaries(road))for(let i=0;i<b.length;i++){const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);expect(road.rows[y]![x]).toBe(y===33&&x>=13&&x<=16?'.':'#');}
 const old=makeLakeChime(true,true);expect(chime.ents?.filter(e=>e.flag!==RIM_MIRROR_ROAD_GATE)).toEqual(old.ents);
 for(let y=0;y<chime.rows.length;y++)for(let x=0;x<chime.rows[y]!.length;x++)if(chime.rows[y]![x]!==old.rows[y]![x])expect(x>=13&&x<=16&&y<=8).toBe(true);
});
test.each(['early','late','ordinary'] as const)('actual %s impulse misses and returns through lower quiet water to dry pocket',kind=>{
 const j=fixture(road,19.5,25,kind==='ordinary'?['swim']:['swim','double']);pocket(j);cross(j);
 j.tick(1,'right','jump');
 if(kind==='early'){j.tick(2,'right','jump');j.tick(1,'right');j.tick(1,'right','jump');}
 else if(kind==='late'){j.until(()=>j.cx()>=48.5&&j.feet()>=24.05,60,'right','jump');j.tick(1,'right');j.tick(1,'right','jump');}
 else {j.until(()=>j.p.inWater,90,'right','jump');}
 j.until(()=>j.p.inWater&&cy(j)>29.4,100,'down');
 const start=j.ticks();
 loop(j,()=>j.cx()<=36.75,()=>['left',...(cy(j)<29.5?['down' as const]:cy(j)>30.6?['up' as const]:[])],180);
 j.until(()=>j.cx()<=35.7,90,'left','up');j.until(()=>headClear(j)&&j.feet()<=25.5625,100,'up');
 j.tick(1,'left','jump');j.until(()=>j.cx()<32.8,90,'left','jump');j.until(()=>j.p.onGround&&j.feet()===24,100);
 expect(j.ticks()-start).toBeLessThan(240);
});
