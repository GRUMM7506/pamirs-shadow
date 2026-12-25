import {expect,test,vi} from 'vitest';
import {MOVE,TILE} from '../src/config';
import {Player} from '../src/game/player';
import {makePamirTrack02} from '../src/world/expedition-pamir-track02';
import {makePamirTrack03} from '../src/world/expedition-pamir-track03';
import {PAMIR_TRACK03_LAYOUT as L,PAMIR_TRACK03_MASK,PAMIR_TRACK03_ROOM,PAMIR_TRACK03_GATE,isAuthoredPamirTrack03} from '../src/world/pamir-track03-route';
import {parseRoom,type RoomDef,checkRoomShape,boundaries} from '../src/world/room';
import {roomAtCell} from '../src/world/world';
import {openSeams} from '../src/world/threshold';
import {ledgeOnMap} from '../src/world/ledge';
import {mask,TestHost} from './helpers';
import type {Action} from '../src/engine/input';
vi.mock('../src/world/world',()=>({roomAtCell:vi.fn()}));
const prior=makePamirTrack02(true,true),track=makePamirTrack03(true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[prior,track].find(r=>r.footprint?.[y-r.y]?.[x-r.x]==='1'));
type Collider={x:number,y:number,w:number,h:number};
function fixture(def:RoomDef,x:number,f:number,abilities:('hook'|'wall'|'dash')[]=['hook'],closed:Collider[]=[],transfer=false){
  let room=def, map=parseRoom(def).map;const p=new Player(),h=new TestHost(map,abilities);let time=0;
  const crossed:string[]=[];
  openSeams(room,map);
  for(const s of closed)map.solids.push({x:s.x*TILE,y:s.y*TILE,w:s.w*TILE,h:s.h*TILE,active:true,oneWay:false,dx:0,dy:0});
  p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
  const cx=()=>p.cx/TILE,feet=()=>p.bottom/TILE;
  const status=()=>JSON.stringify([room.id,time,cx(),feet(),p.body.vx,p.body.vy,p.wallDir,p.state,p.onGround,h.events.slice(-8)]);
  const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){
    h.input.feed(mask(...keys));p.update(h);time++;
    let next:RoomDef|undefined;
    if(transfer&&room===prior&&p.bottom<0)next=track;
    if(transfer&&room===track&&p.y>=track.h*17*TILE)next=prior;
    if(next){
      const nx=p.x+(room.x-next.x)*30*TILE;
      const up=room===prior;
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
  return {p,h,cx,feet,status,tick,until,stand,fine,jump,walk,drop,ticks:()=>time,room:()=>room,crossed};
}
type Traveller=ReturnType<typeof fixture>;
function swap(j:Traveller){
 j.tick(1,'right','jump');j.until(()=>j.p.wallDir===1,40,'right','jump');
 j.tick(1,'right');j.tick(1,'left','jump');j.until(()=>j.p.wallDir===-1,60,'left','jump');
 j.tick(1,'left');j.tick(1,'right','jump');j.until(()=>j.p.onGround,80,'right','jump');j.stand(8);
 expect(j.h.events.filter(e=>e==='walljump')).toHaveLength(2);
}
function dashAttempt(j:Traveller,delay:number){
 j.until(()=>j.cx()>=77.5,120,'right');j.stand(8);
 j.tick(1,'right','jump');if(delay)j.tick(delay,'right','jump');
 j.tick(1,'right','dash','jump');j.until(()=>j.p.onGround,120,'right','jump');
 console.info('dash result',delay,j.status());
}
test('two actual opposing native wall jumps then precisely timed dash across nine tiles, no Double',()=>{
 const j=fixture(track,67.5,15,['hook','wall','dash']);swap(j);
 j.tick(1,'right');dashAttempt(j,25);j.stand(8);expect(j.cx()).toBeGreaterThan(87);
 j.fine(91.5,8);
});
test('early/late Dash physical misses catch safely and return to same control in under 240 ticks',()=>{
 for(const delay of [0,45]){
   const j=fixture(track,76.5,8,['hook','wall','dash']);dashAttempt(j,delay);j.stand(15);
   const started=j.ticks();j.fine(67.5,15);j.stand(15);expect(j.ticks()-started).toBeLessThan(240);console.info('retry',delay,j.ticks()-started);
 }
});
test('actual precise shape and single strict seam, sealed future04',()=>{
 expect(checkRoomShape(track)).toEqual([]);expect(checkRoomShape(prior)).toEqual([]);
 expect([track.id,track.footprint,isAuthoredPamirTrack03(track)]).toEqual([PAMIR_TRACK03_ROOM,PAMIR_TRACK03_MASK,true]);
 for(const b of boundaries(track))for(let i=0;i<b.length;i++){
   const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
   expect(track.rows[y]![x],`${x}/${y}`).toBe(y===33&&x>=43&&x<=46?'.':'#');
 }
 for(const [r,x,y] of [[prior,73,0],[track,43,33]] as const)
   expect(r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y).map(e=>[e.w,e.h,e.flag])).toEqual([[4,1,PAMIR_TRACK03_GATE]]);
 expect(makePamirTrack02(true).rows[0]!.slice(73,77)).toBe('####');expect(makePamirTrack03().rows[33]!.slice(43,47)).toBe('####');
 expect(track.rows[33]!.slice(133,137)).toBe('####');expect(track.rows[8]!.slice(74,78)).toBe('IIII');
 expect(track.rows[8]!.slice(78,87)).toBe('.........');
 for(const [x,y] of [L.control,L.glove])expect(track.rows[y+1]![x]).toBe('#');
});
function priorRoof(j:Traveller){
 j.fine(78.5,10);j.jump(78.5,7);j.jump(78.5,4);
 j.fine(74.5,4);j.jump(74.5,3);
}
test('prior roof collar exact ordinary approach from old sail and back even cold',()=>{
 const j=fixture(prior,74.5,10,['hook'],[{x:73,y:0,w:4,h:1}]);priorRoof(j);
 j.tick(1,'jump');j.tick(65,'jump');j.stand(3);
 j.drop(10);j.stand(10);
});
test('new lower collar ordinary safe cold retreat and ascent to trial without additional abilities',()=>{
 const j=fixture(track,44.5,32,['hook'],[{x:43,y:33,w:4,h:1}]);
 j.drop(33);j.jump(44.5,30);for(const f of [27,24,21,18,15])j.jump(44.5,f);
 j.walk(67.5);j.stand(15);
});

test('actual Hook-only upward/downward physical thresholds and ordinary ascent/retreat, reset old sail',()=>{
 const j=fixture(prior,74.5,10,['hook'],[],true);
 j.fine(78.5,10);j.jump(78.5,7);j.jump(78.5,4);j.fine(74.5,4);
 j.tick(2,'jump');j.until(()=>j.room()===track||j.p.onGround&&j.feet()===3&&j.p.body.vy>=0,80,'jump');
 if(j.room()===prior){j.stand(3);j.tick(1);j.tick(1,'jump');j.until(()=>j.room()===track,60,'jump');}
 j.tick(40);console.info('arrive',j.status());j.until(()=>j.p.onGround,80);
 // arrival ledge can choose y30 or y32, both genuine supported shaft.
 if(j.feet()===32)j.jump(44.5,30);
 j.fine(44.5,30);j.fine(47.5,30);j.fine(44.5,30);
 for(const f of [27,24,21,18,15])j.jump(44.5,f);
 j.walk(67.5);j.stand(15);j.fine(44.5,15);
 for(const f of [18,21,24,27,30,32])j.drop(f);
 j.tick(1,'down','jump');j.until(()=>j.room()===prior,80,'down','jump');j.tick(80);j.stand(3);j.drop(10);j.stand(10);
 expect(j.crossed).toEqual([PAMIR_TRACK03_ROOM,'p_track_02']);
});

test('old Gust geometry unchanged outside exact real roof collar, actor and sail remain accessible',()=>{
 const old=makePamirTrack02(true);
 expect(prior.ents?.slice(0,old.ents?.length)).toEqual(old.ents);
 for(let y=0;y<prior.rows.length;y++)for(let x=0;x<prior.rows[y]!.length;x++)
   if(prior.rows[y]![x]!==old.rows[y]![x])expect(y===0&&x>=73&&x<=76||y>=1&&y<=2&&x>=73&&x<=80||L.priorSteps.some(([l,r,f])=>y===f&&x>=l&&x<=r),`${x}/${y}`).toBe(true);
 const j=fixture(prior,90.5,10);j.walk(74.5);j.stand(10);j.walk(85.5);j.stand(10);
});
test('actual glove shelf has ordinary safe return underneath and far snow vista is reachable/returnable',()=>{
 const j=fixture(track,91.5,8);
 j.fine(93.5,8);j.fine(99.5,11);j.fine(108.5,14);j.fine(116.5,14);j.jump(119.5,11);j.fine(139.5,11);
 j.fine(118.5,11);j.fine(115.5,14);j.fine(105.5,14);j.jump(102.5,11);j.fine(95.5,11);j.jump(93.5,8);
 j.until(()=>j.cx()<=84.5,100,'left');j.until(()=>j.p.onGround&&j.feet()===15,100);
 j.fine(67.5,15);j.stand(15);
});
test('ordinary old-route visitor can reach small left shelter and repair alcove, return even without Wall/Dash',()=>{
 const j=fixture(track,44.5,15);
 j.fine(37.5,15);j.jump(33.5,14);j.fine(25.5,14);j.jump(23.5,11);j.fine(14.5,11);
 j.fine(23.5,11);j.fine(26.5,14);j.fine(36.5,15);j.fine(44.5,15);
 for(const f of [18,21,24,27,30])j.drop(f);
 j.fine(29.5,30);j.fine(44.5,30);j.stand(30);
});

test('plain traversal cannot replace real wall skill or the dash over the ice; no extra kit required to leave',()=>{
 const a=fixture(track,67.5,15);
 a.tick(1,'right','jump');a.tick(80,'right','jump');a.stand(15);
 expect(a.h.events).not.toContain('walljump');
 a.fine(44.5,15);a.stand(15);
 const b=fixture(track,76.5,8,['hook','wall']);
 b.until(()=>b.cx()>=77.5,100,'right');b.tick(1,'right','jump');b.tick(55,'right','jump');b.until(()=>b.p.onGround,120);
 b.stand(15);expect(b.h.events).not.toContain('dash');
 b.fine(67.5,15);b.stand(15);
});
