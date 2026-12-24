import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {makeBeachOverlook} from '../src/world/expedition-beach-overlook';
import {makeCloudWheel,CLOUD_WHEEL_LAYOUT as W} from '../src/world/expedition-cloud-wheel';
import {PostCradle} from '../src/game/entities/expedition';
import type {Play} from '../src/game/play';
import {makeBird} from '../src/world/expedition-bird';
import {makeLakeHorn} from '../src/world/expedition-lake-horn';
import {LAKE_HORN_LAYOUT as L,LAKE_HORN_ROOM,LAKE_HORN_GATE,LAKE_HORN_MASK,isAuthoredLakeHorn} from '../src/world/lake-horn-route';
import {boundaries,parseRoom,type RoomDef} from '../src/world/room';
import {ledgeOnMap} from '../src/world/ledge';
import {openSeams} from '../src/world/threshold';
import {mask,TestHost} from './helpers';
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object});
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
});
vi.mock('../src/world/world',()=>({roomAtCell:()=>undefined}));
type Collider={x:number,y:number,w:number,h:number};
function fixture(def:RoomDef,x:number,f:number,seal?:Collider,wall=false,gust=1){
  const {map}=parseRoom(def),p=new Player(),h=new TestHost(map,wall?['wall']:[]);
  if(seal)map.solids.push({x:seal.x*TILE,y:seal.y*TILE,w:seal.w*TILE,h:seal.h*TILE,
    active:true,oneWay:false,dx:0,dy:0});
  openSeams(def,map);h.blow=(def.wind??0)*gust;
  p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
  const cx=()=>p.cx/TILE, feet=()=>p.bottom/TILE;
  const tick=(n:number,...keys:Parameters<typeof mask>)=>{
    for(let i=0;i<n;i++){
      h.input.feed(mask(...keys));p.update(h);
      expect(p.inWater,`wet x${cx()}/f${feet()}`).toBe(false);
      if(map.solidRect(p.x,p.y,p.body.w,p.body.h))throw new Error(`embedded x${cx()}/f${feet()}`);
    }
  };
  const walk=(to:number)=>{
    const dir=cx()<to?'right':'left';
    for(let i=0;i<650&&(dir==='right'?cx()<to:cx()>to);i++)tick(1,dir);
    tick(10);
  };
  const stand=(f:number)=>expect([p.onGround,feet()],`x${cx()}/f${feet()}`).toEqual([true,f]);
  const jump=(target:number,f:number)=>{
    tick(2);
    for(let i=0;i<68;i++){
      if(i>0&&p.onGround&&feet()===f&&Math.abs(cx()-target)<.26){tick(5);return;}
      const keys:Parameters<typeof mask>=Math.abs(cx()-target)<.2?[]:[cx()<target?'right':'left'];
      if(i<24)keys.push('jump');
      tick(1,...keys);
    }
    expect([feet(),Math.round(cx())]).toEqual([f,Math.round(target)]);
  };
  tick(4);
  const drop=(f:number)=>{
    tick(2);tick(1,'down','jump');tick(28);stand(f);
  };
  return {player:p,h,map,cx,feet,tick,walk,stand,jump,drop};
}




const horn=makeLakeHorn(true,true,true),beach=makeBeachOverlook(true,true,true,true,true),bird=makeBird(true,true),wheel=makeCloudWheel(true,true,true,true);
const oldBeach=makeBeachOverlook(true,true,true,true),oldBird=makeBird(true),oldWheel=makeCloudWheel(true,true,true);
test('174 exact owned mask, all six mounted ends and no future Chime aperture',()=>{
  expect([horn.id,horn.footprint,isAuthoredLakeHorn(horn)]).toEqual([LAKE_HORN_ROOM,LAKE_HORN_MASK,true]);
  for(const b of boundaries(horn))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    const live=x>=13&&x<=16&&y===50||x===0&&y>=23&&y<=27||x===179&&y>=6&&y<=10;
    expect(horn.rows[y]![x],`${x}/${y}`).toBe(live?'.':'#');
  }
  for(const [r,x,y,w,h] of [[horn,13,50,4,1],[beach,13,0,4,1],
    [horn,0,23,1,5],[bird,89,6,1,5],[horn,179,6,1,5],[wheel,0,23,1,5]] as const){
    expect(r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y).map(e=>[e.w,e.h,e.flag])).toEqual([[w,h,LAKE_HORN_GATE]]);
  }
  for(const [r,old,allowed] of [
    [beach,oldBeach,(x:number,y:number)=>x>=13&&x<=76&&y<=11||x>=61&&x<=64&&y>=26&&y<=46||x>=61&&x<=76&&y>=20&&y<=26||x>=73&&x<=76&&y>=11&&y<=25],
    [bird,oldBird,(x:number,y:number)=>x>=81&&x<=89&&y>=6&&y<=10],
    [wheel,oldWheel,(x:number,y:number)=>x<=7&&y>=23&&y<=27||x>=8&&x<=10&&y===28],
  ] as const)for(let y=0;y<r.rows.length;y++)for(let x=0;x<r.rows[y]!.length;x++)
    if(r.rows[y]![x]!==old.rows[y]![x])expect(allowed(x,y),`${r.id} ${x}/${y}`).toBe(true);
  for(let y=47;y<=50;y++)expect(beach.rows[y]).toBe(oldBeach.rows[y]);
  expect(oldBeach.rows[0]!.slice(13,17)).toBe('####');expect(oldBird.rows[8]![89]).toBe('#');expect(oldWheel.rows[25]![0]).toBe('#');
  expect(makeLakeHorn().rows[50]!.slice(13,17)).toBe('####');
  expect(horn.ents?.filter(e=>e.type!=='gate')).toEqual([{type:'start',x:20,y:47},{type:'lakeHornEcho',x:152,y:10}]);
  for(const [room,[x,y]] of [[horn,L.start],[horn,L.horn],[horn,L.reflector],[wheel,L.wheelResume]] as const){
    const {map}=parseRoom(room);
    expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  }
});
test('old Beach lawful entry reaches new roof with ordinary jumps before the original precision gap',()=>{
  const p=fixture(beach,6.5,45);
  p.walk(60.5);p.stand(47);
  p.jump(62.5,44);
  for(const f of L.beachLower.treads.slice(1))p.jump(62.5,f);
  p.walk(74.5);p.stand(26);for(const f of L.beachUpper.treads)p.jump(74.5,f);
  p.walk(14.5);p.stand(11);for(const f of L.beachRoof.treads)p.jump(14.5,f);
  p.tick(24,'jump');expect(p.feet()).toBeLessThan(0);
  const back=fixture(beach,14.5,3);
  for(const f of [6,9,11])back.drop(f);
  back.walk(74.5);for(const f of [14,17,20,23,26])back.drop(f);
  back.walk(61.5);for(const f of [29,32,35,38,41,44,47])back.drop(f);
  back.walk(39.5);back.stand(47);back.jump(35.5,45);back.walk(6.5);back.stand(45);
});
test('Horn Beach arrival to both other real lanes, two precision gaps and no-kit return',()=>{
  const p=fixture(horn,14.5,48);
  for(const f of L.lower.treads)p.jump(14.5,f);
  p.tick(110,'left');expect(p.cx()).toBeLessThan(0);
  const back=fixture(horn,2.5,28);back.walk(73.5);back.stand(28);
  for(const f of L.upper.treads)back.jump(73.5,f);
  back.walk(111.5);back.stand(11);back.jump(115.5,11);
  back.walk(134.5);back.stand(11);back.jump(138.5,11);
  back.walk(152.5);back.stand(11);back.walk(158.5);back.stand(11);
  back.tick(250,'right');expect(back.cx()).toBeGreaterThan(180);
  const w=fixture(horn,177.5,11);w.walk(138.5);w.jump(134.5,11);w.walk(115.5);w.jump(111.5,11);
  w.walk(73.5);for(const f of [13,16,19,22,25,28])w.drop(f);
  w.walk(14.5);for(const f of [30,33,36,39,42,45,48])w.drop(f);
  w.tick(1,'down','jump');w.tick(30);expect(w.player.y/TILE).toBeGreaterThan(51);
});
test('Bird new east dry extension reaches true seam without disturbing existing lookout',()=>{
  const p=fixture(bird,72.5,11);p.tick(200,'right');expect(p.cx()).toBeGreaterThan(90);
  const q=fixture(bird,88.5,11);q.walk(72.5);q.stand(11);
});
test.each([13.5,14.5,15.5,16.5])('Horn upward actual ledge helper catches arrival across all roof centers %s',x=>{
  const {map}=parseRoom(horn),p=new Player();
  for(const facing of [-1,1]){
    const spot=ledgeOnMap(map,x*TILE-p.body.w/2,map.ph-p.body.h-2,p.body.w,p.body.h,facing);
    expect(spot).not.toBeNull();expect((spot!.y+p.body.h)/TILE).toBe(48);
    const safe=fixture(horn,(spot!.x+p.body.w/2)/TILE,48);safe.player.body.vy=-1.5;safe.tick(60);safe.stand(48);
  }
});
test('Missed Horn precision gaps catch dry and ordinary retry works in both directions',()=>{
  for(const [a,b,f] of L.gaps){
    const p=fixture(horn,a-1.5,11);p.walk((a+b)/2+.5);p.stand(f);
    p.jump(b+1.5,11);
    const q=fixture(horn,b+1.5,11);q.walk((a+b)/2+.5);q.stand(f);
    q.jump(a-0.5,11);
  }
});
test('All three closed Net seams on both sides retain dry retries',()=>{
  const b=fixture(beach,14.5,3,{x:13,y:0,w:4,h:1});b.tick(60,'jump');b.stand(3);b.drop(6);
  const h=fixture(horn,14.5,48,{x:13,y:50,w:4,h:1});h.drop(50);h.jump(14.5,48);
  const hWest=fixture(horn,2.5,28,{x:0,y:23,w:1,h:5});hWest.tick(100,'left');hWest.stand(28);expect(hWest.cx()).toBeGreaterThan(1);
  const birdEast=fixture(bird,87.5,11,{x:89,y:6,w:1,h:5});birdEast.tick(100,'right');birdEast.stand(11);expect(birdEast.cx()).toBeLessThan(89);
  const wheelWest=fixture(wheel,2.5,28,{x:0,y:23,w:1,h:5});wheelWest.tick(100,'left');wheelWest.stand(28);expect(wheelWest.cx()).toBeGreaterThan(1);
  const hornEast=fixture(horn,177.5,11,{x:179,y:6,w:1,h:5});hornEast.tick(100,'right');hornEast.stand(11);expect(hornEast.cx()).toBeLessThan(179);
});
test('Wheel new shoulder is a real dry no-kit return from old top dock and lower retry',()=>{
  const p=fixture(wheel,9.5,11);p.tick(1,'down','jump');p.tick(100);p.stand(28);
  p.tick(100,'left');expect(p.cx()).toBeLessThan(0);
  const q=fixture(wheel,2.5,28);q.walk(9.5);q.stand(28);
  q.tick(1,'down','jump');q.tick(390);q.stand(130);
});
test('Native cage carries Player to the new shoulder without changing its route or period',()=>{
  const {map}=parseRoom(wheel),p=new Player(),h=new TestHost(map,[]),host={map,player:p,time:0} as unknown as Play;
  const m=W.lift,cage=new PostCradle(host,m.x,m.low,m.width,0,m.high-m.low,m.period);
  p.place(14.5*TILE-p.body.w/2,m.low*TILE-p.body.h);
  const tick=(...keys:Parameters<typeof mask>)=>{h.input.feed(mask(...keys));p.update(h);host.time++;cage.t++;cage.update(host);};
  for(let i=0;i<m.period/2&&cage.y>22*TILE;i++)tick();
  expect(p.bottom).toBe(cage.y);
  for(let i=0;i<50&&p.cx/TILE>9.5;i++)tick('left');
  for(let i=0;i<110;i++)tick();
  expect(p.bottom/TILE).toBe(28);expect(p.onGround).toBe(true);expect(p.cx/TILE).toBeLessThan(11);
  for(let i=0;i<90;i++)tick('left');
  expect(p.cx/TILE).toBeLessThan(0);
});
