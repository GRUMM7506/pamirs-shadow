import {expect,test,vi} from 'vitest';
import {MOVE,TILE} from '../src/config';
import {Player} from '../src/game/player';
import {makePamirTrack05} from '../src/world/expedition-pamir-track05';
import {makePamirTrack06} from '../src/world/expedition-pamir-track06';
import {PAMIR_TRACK06_LAYOUT as L,PAMIR_TRACK06_MASK,PAMIR_TRACK06_ROOM,PAMIR_TRACK06_GATE,isAuthoredPamirTrack06} from '../src/world/pamir-track06-route';
import {parseRoom,type RoomDef,checkRoomShape,boundaries} from '../src/world/room';
import {roomAtCell} from '../src/world/world';
import {openSeams} from '../src/world/threshold';
import {ledgeOnMap} from '../src/world/ledge';
import {mask,TestHost} from './helpers';
import type {Action} from '../src/engine/input';
vi.mock('../src/world/world',()=>({roomAtCell:vi.fn()}));
const prior=makePamirTrack05(true,true),track=makePamirTrack06(true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[prior,track].find(r=>r.footprint?.[y-r.y]?.[x-r.x]==='1'));
type Collider={x:number,y:number,w:number,h:number};
function fixture(def:RoomDef,x:number,f:number,abilities:('hook')[]=['hook'],closed:Collider[]=[],transfer=false){
  let room=def, map=parseRoom(def).map;const p=new Player(),h=new TestHost(map,abilities);let time=0;
  const crossed:string[]=[];
  h.anchors=()=>room===track?[L.first,L.second].map(([x,y])=>({x:(x+.5)*TILE,y:(y+.5)*TILE,active:true})):[];
  openSeams(room,map);
  for(const s of closed)map.solids.push({x:s.x*TILE,y:s.y*TILE,w:s.w*TILE,h:s.h*TILE,active:true,oneWay:false,dx:0,dy:0});
  p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
  const cx=()=>p.cx/TILE,cy=()=>p.cy/TILE,feet=()=>p.bottom/TILE;
  const status=()=>JSON.stringify([room.id,time,cx(),feet(),p.body.vx,p.body.vy,p.wallDir,p.state,p.onGround,h.events.slice(-8)]);
  const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){
    h.input.feed(mask(...keys));p.update(h);time++;
    let next:RoomDef|undefined;
    if(transfer&&room===prior&&p.y>prior.h*17*TILE)next=track;
    if(transfer&&room===track&&p.bottom<0)next=prior;
    if(next){
      const nx=p.x+(room.x-next.x)*30*TILE;
      const up=room===track;
      if(up){p.place(nx,next.h*17*TILE-p.body.h-2);p.body.vy=Math.min(p.body.vy,-MOVE.jumpVel*1.25);}
      else p.place(nx,1);
      room=next;map=parseRoom(room).map;h.map=map;openSeams(room,map);crossed.push(room.id);
      if(up){const spot=ledgeOnMap(map,p.x,p.y,p.body.w,p.body.h,p.facing);if(spot){p.place(spot.x,spot.y);p.body.vx=0;p.body.vy=-1.5;}}
    }
    if(map.solidRect(p.x,p.y,p.body.w,p.body.h))throw new Error('Embedded '+status());
    if(h.events.some(e=>e==='deep'||e==='hazard'||e==='drown'))throw new Error('Unsafe '+status());
  }};
  const until=(stop:()=>boolean,n:number,...keys:Action[])=>{let i=0;for(;i<n&&!stop();i++)tick(1,...keys);expect(stop(),status()).toBe(true);return i;};
  const stand=(f:number)=>expect([p.onGround,feet(),p.inWater],status()).toEqual([true,f,false]);
  const fine=(target:number,f:number)=>{for(let i=0;i<420;i++){if(Math.abs(cx()-target)<.125&&p.onGround&&feet()===f){tick(4);return;}if(Math.abs(cx()-target)<.125)tick(1);else tick(1,cx()<target?'right':'left');}throw Error('fine '+status());};
  const jump=(target:number,f:number)=>{
    tick(2);for(let i=0;i<100;i++){if(i>0&&p.onGround&&feet()===f&&Math.abs(cx()-target)<.26){tick(5);return;}
      const keys:Action[]=Math.abs(cx()-target)<.2?[]:[cx()<target?'right':'left'];
      if(i<24)keys.push('jump');tick(1,...keys);
    }expect([feet(),Math.round(cx())],status()).toEqual([f,Math.round(target)]);
  };
  const walk=(to:number)=>{const dir=cx()<to?'right':'left';until(()=>dir==='right'?cx()>=to:cx()<=to,1000,dir);tick(10);};
  const drop=(f:number)=>{tick(2);tick(1,'down','jump');until(()=>p.onGround&&feet()===f,100);stand(f);};
  tick(4);
  return {p,h,cx,cy,feet,status,tick,until,stand,fine,jump,walk,drop,ticks:()=>time,room:()=>room,crossed};
}
type Traveller=ReturnType<typeof fixture>;
function first(j:Traveller){
 j.tick(1,'right','dash');expect(j.p.hookTarget).toMatchObject({x:48.5*TILE,y:7.5*TILE});
 expect(j.p.state).toBe('hook');
 // Actual native pull; release the input before d<10 auto-pop.
 j.until(()=>j.p.state==='normal',55,'right');
 expect(j.p.hookT).toBe(20);expect([j.cx(),j.cy(),j.p.body.vy,j.p.body.vx]).toEqual([48.5,7.5,-5,1.8]);
}
function second(j:Traveller){
 const t=j.ticks();
 j.until(()=>j.p.body.vy>0&&j.p.aimAnchor(j.h)?.x===57.5*TILE,55,'right');
 expect(j.ticks()-t).toBe(24);expect(j.cy()).toBeLessThan(9.5);expect(j.p.onGround).toBe(false);
 j.tick(1,'right','dash');expect(j.p.hookTarget).toMatchObject({x:57.5*TILE,y:9.5*TILE});
 j.until(()=>j.p.state==='normal',55,'right');
 expect(j.p.hookT).toBe(19);expect([j.cx(),j.cy(),j.p.body.vy]).toEqual([57.5,9.5,-5]);
 j.until(()=>j.p.onGround&&j.feet()===11&&j.p.body.vy>=0,100,'right');
}
test('actual native first hook input released before timely auto-pop, actual falling fresh second and hard target landing',()=>{
 const j=fixture(track,43.5,12);first(j);second(j);j.stand(11);expect(j.cx()).toBe(62.375);
 expect(j.h.events.filter(e=>e==='hook')).toHaveLength(2);j.fine(65.5,11);console.info('two hooks actual',j.status());
});
function retry(j:Traveller){
 if(j.feet()===13){j.until(()=>j.cx()<=57.5,70,'left');j.until(()=>j.p.onGround&&j.feet()===16,70);}
 j.fine(46.5,16);j.jump(46.5,14);j.jump(43.5,12);j.fine(43.5,12);j.stand(12);
}
test('early unavailable second and late first-only fall are physical misses; ordinary short return',()=>{
 const a=fixture(track,43.5,12);first(a);a.tick(12,'right');expect(a.p.body.vy).toBeLessThan(0);expect(a.p.aimAnchor(a.h)).toBeNull();
 a.tick(1,'right','dash');a.until(()=>a.p.onGround&&a.feet()===16,90,'right');expect(a.h.events.filter(e=>e==='hook')).toHaveLength(1);
 console.info('early catch',a.status());const t=a.ticks();retry(a);console.info('early retry',a.ticks()-t);expect(a.ticks()-t).toBeLessThan(240);
 const b=fixture(track,43.5,12);first(b);b.until(()=>b.p.onGround&&b.feet()===16,100,'right');
 console.info('late actual catch',b.status());expect(b.h.events.filter(e=>e==='hook')).toHaveLength(1);
 b.until(()=>b.cx()>=59.2,60,'right');expect(b.p.aimAnchor(b.h)).toBeNull();b.tick(1,'right','dash');b.stand(16);
 expect(b.h.events.filter(e=>e==='hook')).toHaveLength(1);console.info('late attempted past ring',b.status());
 const t2=b.ticks();retry(b);console.info('late retry',b.ticks()-t2);expect(b.ticks()-t2).toBeLessThan(240);
});
test('exact footprint, single strict authored seam, real native rings and future07 stone',()=>{
 expect([track.id,track.footprint,isAuthoredPamirTrack06(track)]).toEqual([PAMIR_TRACK06_ROOM,PAMIR_TRACK06_MASK,true]);
 expect(checkRoomShape(track)).toEqual([]);expect(checkRoomShape(prior)).toEqual([]);
 for(const b of boundaries(track))for(let i=0;i<b.length;i++){
   const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
   expect(track.rows[y]![x],`${x}/${y}`).toBe(y===0&&x>=13&&x<=16?'.':'#');
 }
 for(const [r,x,y] of [[prior,43,50],[track,13,0]] as const)
   expect(r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y).map(e=>[e.w,e.h,e.flag])).toEqual([[4,1,PAMIR_TRACK06_GATE]]);
 expect(makePamirTrack05(true).rows[50]!.slice(43,47)).toBe('####');expect(makePamirTrack06().rows[0]!.slice(13,17)).toBe('####');expect(track.rows[50]!.slice(73,77)).toBe('####');
 expect(track.ents?.filter(e=>e.type==='anchor').map(e=>[e.x,e.y])).toEqual([L.first,L.second]);
 for(const [x,y] of [L.first,L.second])expect(track.rows[y]![x]).toBe('.');
 for(const [x,y] of [L.start,L.control,L.read,L.vista])expect(track.rows[y+1]![x]).toBe('#');
 expect(track.rows[16]!.slice(45,66)).toBe('#'.repeat(21));
});
function priorStartToLower(j:Traveller){
 j.fine(74.5,11);j.fine(66.5,13);j.fine(59.5,13);j.jump(57.5,10);
 j.fine(48.5,10);j.fine(44.5,13);j.fine(30.5,13);j.jump(28.5,11);
 j.fine(21.5,11);for(const f of [14,17,20,23,26,29,32,35,38,40])j.drop(f);
 // Ordinary deliberate traversal beyond the ice lip; no Pogo or prior
 // trial proof. The recovery treads catch the fall.
 j.until(()=>j.cx()>=45.5,300,'right');j.until(()=>j.p.onGround&&j.feet()===42,100);j.fine(45.5,42);j.drop(44);j.drop(47);
}
function priorToUpper(j:Traveller){
 if(j.feet()===50)j.jump(44.5,47);
 j.fine(45.5,47);j.jump(45.5,44);j.jump(45.5,42);j.fine(44.5,42);
 j.tick(2);j.until(()=>j.feet()<=39.95,40,'jump');j.until(()=>j.cx()<=42.5,65,'left','jump');j.until(()=>j.p.onGround&&j.feet()===40,100);
 j.fine(21.5,40);for(const f of [38,35,32,29,26,23,20,17,14,11])j.jump(21.5,f);
 j.fine(28.5,11);j.fine(32.5,13);j.fine(45.5,13);j.jump(48.5,10);j.fine(57.5,10);j.fine(60.5,13);j.fine(70.5,13);j.jump(73.5,11);j.fine(82.5,11);
}
function roofToControl(j:Traveller){
 for(const f of [6,9,12])j.drop(f);
 j.fine(20.5,12);j.fine(28.5,12);j.jump(31.5,10);j.fine(36.5,10);j.fine(40.5,12);j.fine(43.5,12);
}
function controlToRoof(j:Traveller){
 j.fine(38.5,12);j.jump(36.5,10);j.fine(30.5,10);j.fine(28.5,12);j.fine(16.5,12);j.jump(16.5,9);j.jump(16.5,6);j.jump(14.5,3);
}
test('cold physically closed gates both sides with ordinary safe recovery',()=>{
 const a=fixture(prior,45.5,47,['hook'],[{x:43,y:50,w:4,h:1}]);a.drop(50);a.jump(44.5,47);a.stand(47);
 const b=fixture(track,14.5,3,['hook'],[{x:13,y:0,w:4,h:1}]);b.tick(1,'jump');b.tick(60,'jump');b.stand(3);roofToControl(b);b.stand(12);
});
test('actual Hook-only route from old lawful start through new vertical seam and safe reverse, no Pogo or local proof',()=>{
 const j=fixture(prior,82.5,11,['hook'],[],true);priorStartToLower(j);j.fine(44.5,47);
 j.tick(1,'down','jump');j.until(()=>j.room()===track,100,'down','jump');j.tick(70);j.stand(3);
 roofToControl(j);j.stand(12);controlToRoof(j);j.stand(3);
 j.tick(1);j.tick(1,'jump');j.until(()=>j.room()===prior,80,'jump');j.tick(60);
 console.info('actual return arrival',j.status());priorToUpper(j);j.stand(11);expect(j.crossed).toEqual([PAMIR_TRACK06_ROOM,'p_track_05']);
});

test('old exact route/catches unchanged except deliberate bottom hatch, and unbuilt variant remains sealed',()=>{
 const old=makePamirTrack05(true);
 expect(prior.ents?.slice(0,old.ents?.length)).toEqual(old.ents);
 for(let y=0;y<prior.rows.length;y++)for(let x=0;x<prior.rows[y]!.length;x++)
   if(prior.rows[y]![x]!==old.rows[y]![x])expect(x>=43&&x<=46&&y>=47&&y<=50,`${x}/${y}`).toBe(true);
 expect(prior.rows[47]!.slice(43,47)).toBe('====');expect(prior.rows[49]!.slice(43,47)).toBe('....');
 expect(prior.rows[47]!.slice(47,59)).toBe('#'.repeat(12));
});
test('whole real far gallery is reachable and retreatable by ordinary movement; future bottom cannot trap',()=>{
 const j=fixture(track,56.5,16,[]);
 j.fine(59.5,16);j.jump(59.5,13);j.tick(2);j.until(()=>j.feet()<=10.95,45,'jump');j.until(()=>j.cx()>=62.5,55,'right','jump');j.until(()=>j.p.onGround&&j.feet()===11,90);
 j.fine(65.5,11);j.fine(81.5,11);
 for(const f of L.shaft.treads.slice(1).filter(f=>f<=29))j.drop(f);
 j.fine(70.5,29);j.fine(81.5,29);
 for(const f of [32,35,38,41])j.drop(f);j.fine(74.5,41);j.fine(81.5,41);
 for(const f of [44,47])j.drop(f);j.fine(72.5,47);j.fine(81.5,47);j.drop(48);j.jump(81.5,47);
 for(const f of L.shaft.treads.slice(0,-1).reverse())j.jump(81.5,f);
 j.fine(65.5,11);j.until(()=>j.cx()<=57.5,100,'left');j.until(()=>j.p.onGround&&j.feet()===16,100);
 retry(j);j.stand(12);
});
test('native buffered chain cannot replace the real falling fresh second; no hidden ordinary hook prerequisites',()=>{
 const j=fixture(track,43.5,12);
 j.tick(1,'right','dash');j.tick(8,'right');j.tick(1,'right','dash');
 j.until(()=>j.p.state==='normal',55,'right');expect(j.p.hookTarget?.x).toBe(48.5*TILE);
 expect(j.h.events.filter(e=>e==='hook')).toHaveLength(1);
 j.until(()=>j.p.onGround&&j.feet()===16,100,'right');retry(j);
});
