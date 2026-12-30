import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {makeUpperPierRoom} from '../src/world/expedition-upper-pier';
import {makeBird} from '../src/world/expedition-bird';
import {BIRD_LAYOUT as B,BIRD_ROOM,BIRD_GATE,BIRD_MASK,isAuthoredBird} from '../src/world/bird-route';
import {boundaries,parseRoom,type RoomDef} from '../src/world/room';
import {ledgeOnMap} from '../src/world/ledge';
import {roomAtCell} from '../src/world/world';
import {openSeams} from '../src/world/threshold';
import {mask,TestHost} from './helpers';
vi.mock('../src/world/world',()=>({roomAtCell:vi.fn()}));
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



const bird=makeBird(true),crown=makeUpperPierRoom(true,true,true,true,true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>x===-14&&y===-17?bird:undefined);
test('173 exact owned mask and strict reciprocal Net mounts; future faces and old Crown intact',()=>{
  expect([bird.id,bird.footprint,isAuthoredBird(bird)]).toEqual([BIRD_ROOM,BIRD_MASK,true]);
  for(const b of boundaries(bird))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    expect(bird.rows[y]![x],x+','+y).toBe(x>=43&&x<=46&&y===67?'.':'#');
  }
  for(const [r,x,y] of [[bird,43,67],[crown,163,17]] as const)
    expect(r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y).map(e=>[e.w,e.h,e.flag])).toEqual([[4,1,BIRD_GATE]]);
  const old=makeUpperPierRoom(true,true,true,true);
  for(let y=0;y<crown.rows.length;y++)for(let x=0;x<crown.rows[y]!.length;x++)
    if(crown.rows[y]![x]!==old.rows[y]![x])expect(x>=163&&x<=166&&y>=17&&y<=28,`${x}/${y}`).toBe(true);
  expect(crown.ents?.filter(e=>!(e.x===163&&e.y===17))).toEqual(old.ents);
  expect(makeBird().rows[67]!.slice(43,47)).toBe('####');
  expect(old.rows[17]!.slice(163,167)).toBe('####');
  expect(bird.ents?.filter(e=>e.type!=='gate')).toEqual([{type:'start',x:49,y:64},{type:'birdLookout',x:54,y:10}]);
  const {map}=parseRoom(bird);
  for(const [x,y] of [B.start,B.perch,B.lookout])expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  expect(bird.rows[65]!.slice(39,52)).toBe('####====#####');
});

test('Crown ordinary climb from existing dry pier deck and down again without any abilities',()=>{
  const p=fixture(crown,187.5,32);
  p.walk(169.5);p.stand(32);p.jump(164.5,31);
  for(const f of B.crownTreads)p.jump(164.5,f);
  let cy=p.player.cy/TILE;
  for(let i=0;i<24;i++){p.tick(1,'jump');cy=Math.min(cy,p.player.cy/TILE);}
  // The real crossing fires at the first centre below y17, before a ceiling rebound.
  expect(cy).toBeLessThan(17);
  const back=fixture(crown,164.5,20);
  for(const f of [22,25,28,31])back.drop(f);
  back.walk(187.5);back.stand(32);
});
test('No-kit Bird follows all four shafts, dries on each switchback and returns from named ridge',()=>{
  const p=fixture(bird,44.5,65);
  for(const [x,treads] of [[44.5,B.lower.treads],[77.5,B.east.treads],[36.5,B.west.treads],[47.5,B.upper.treads]] as const){
    p.walk(x);
    for(const f of treads)p.jump(x,f);
  }
  p.walk(54.5);p.stand(11);p.walk(72.5);p.stand(11);
  for(const [x,treads] of [[47.5,[14,17,20,23,26]],[36.5,[29,32,35,38]],[77.5,[41,44,47]],[44.5,[50,53,56,59,62,65]]] as const){
    p.walk(x);for(const f of treads)p.drop(f);
  }
  p.tick(1,'down','jump');p.tick(30);
  expect(p.player.y/TILE).toBeGreaterThan(68);
});
test.each([43.5,44.5,45.5,46.5])('actual ledge helper catches Crown-Bird upward seam at x%s with both facings',x=>{
  const {map}=parseRoom(bird),p=new Player();
  for(const facing of [-1,1]){
    const spot=ledgeOnMap(map,x*TILE-p.body.w/2,map.ph-p.body.h-2,p.body.w,p.body.h,facing);
    expect(spot).not.toBeNull();expect((spot!.y+p.body.h)/TILE).toBe(65);
    const safe=fixture(bird,(spot!.x+p.body.w/2)/TILE,65);safe.player.body.vy=-1.5;safe.tick(60);safe.stand(65);
  }
});

test('locked Crown roof and Bird bottom both retain safe physical retry before Net is confirmed',()=>{
  const p=fixture(crown,164.5,20,{x:163,y:17,w:4,h:1});
  p.tick(60,'jump');p.stand(20);p.drop(22);p.jump(164.5,20);
  const b=fixture(bird,44.5,65,{x:43,y:67,w:4,h:1});
  b.drop(67);b.jump(44.5,65);b.jump(44.5,62);
});

test('missed first lower and right climbs fall onto dry catch with no health/air loss',()=>{
  const p=fixture(bird,49.5,65);p.tick(2,'jump');p.tick(40);p.stand(65);
  p.jump(44.5,62);p.jump(44.5,59);
  const r=fixture(bird,75.5,47);r.tick(3,'right','jump');r.tick(50);r.stand(47);
  r.walk(77.5);r.jump(77.5,44);
});
