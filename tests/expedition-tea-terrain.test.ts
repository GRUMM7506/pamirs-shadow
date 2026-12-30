import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {makeHorn} from '../src/world/expedition-horn';
import {HORN_CLOUD_GATE,HORN_THREADS_GATE} from '../src/world/horn-route';
import {makeTea} from '../src/world/expedition-tea';
import {TEA_LAYOUT as A,TEA_ROOM,TEA_GATE,TEA_MASK,isAuthoredTea} from '../src/world/tea-route';
import {boundaries,parseRoom,type RoomDef} from '../src/world/room';
import {ledgeOnMap} from '../src/world/ledge';
import {hornAllows} from '../src/story/expedition-horn-route';
import {openSeams} from '../src/world/threshold';
import {mask,TestHost} from './helpers';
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


const tea=makeTea(true),horn=makeHorn(true,true,true);
test('172 owned exact shape and sole mounted seam; Horn preexisting routes and work preserved',()=>{
  expect([tea.id,tea.footprint,isAuthoredTea(tea)]).toEqual([TEA_ROOM,TEA_MASK,true]);
  for(const b of boundaries(tea))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    expect(tea.rows[y]![x],x+','+y).toBe(x>=13&&x<=16&&y===33?'.':'#');
  }
  for(const [r,x,y,w,h,flag] of [[tea,13,33,4,1,TEA_GATE],[horn,43,0,4,1,TEA_GATE],
    [horn,0,6,1,5,HORN_CLOUD_GATE],[horn,43,84,4,1,HORN_THREADS_GATE]] as const)
    expect(r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y).map(e=>[e.w,e.h,e.flag])).toEqual([[w,h,flag]]);
  const prev=makeHorn(true,true);
  for(let y=0;y<horn.rows.length;y++)for(let x=0;x<horn.rows[y]!.length;x++)
    if(horn.rows[y]![x]!==prev.rows[y]![x])expect(x>=43&&x<=46&&y<=9).toBe(true);
  expect(horn.ents?.filter(e=>!(e.x===43&&e.y===0))).toEqual(prev.ents);
  expect(makeTea().rows[33]!.slice(13,17)).toBe('####');
  expect(makeHorn(true,true).rows[0]!.slice(43,47)).toBe('####');
  expect(tea.ents?.filter(e=>e.type!=='gate')).toEqual([{type:'start',x:20,y:30},{type:'teaRest',x:18,y:10}]);
  const {map}=parseRoom(tea);
  for(const [x,y] of [A.start,A.kettle,A.sill,A.elder])expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  expect(tea.rows[31]!.slice(13,24)).toBe('====#######');
});
test('Horn dry lane, actual roof traversal, reversal and no unintended exit from blocked threshold',()=>{
  const p=fixture(horn,8.5,11,undefined,true);
  p.walk(44.5);p.stand(11);for(const f of [9,6,3])p.jump(44.5,f);
  p.tick(24,'jump');expect(p.feet()).toBeLessThan(0);
  const back=fixture(horn,44.5,3,undefined,true);
  for(const f of [6,9,11])back.drop(f);
  back.walk(8.5);back.stand(11);
  const locked=fixture(horn,44.5,3,{x:43,y:0,w:4,h:1},true);
  locked.tick(60,'jump');locked.stand(3);locked.drop(6);
});
test.each([0,1,1.45])('Tea safe dry ascent and deliberate return with profile gust %s',gust=>{
  const p=fixture(tea,14.5,31,undefined,true,gust);
  p.walk(22.5);p.stand(31);p.jump(25.5,28);
  for(const f of A.treads.slice(1))p.jump(25.5,f);
  p.walk(18.5);p.stand(11);p.walk(34.5);p.stand(11);p.walk(46.5);p.stand(11);
  p.walk(25.5);
  for(const f of [...[...A.treads].reverse().slice(1),31]){
    p.tick(1,'down','jump');
    for(let i=0;i<40&&!(p.player.onGround&&p.feet()===f);i++){
      p.tick(1,...(p.cx()<25.4?['right'] as const:p.cx()>26.2?['left'] as const:[]));
    }
    p.stand(f);
  }
  p.walk(14.5);p.stand(31);
  p.tick(1,'down','jump');p.tick(28);expect(p.player.y/TILE).toBeGreaterThan(33);
});
test('Closed lower seam catches a missed return and allows a second climb',()=>{
  const p=fixture(tea,14.5,31,{x:13,y:33,w:4,h:1},true,0);
  p.drop(33);p.jump(14.5,31);p.walk(22.5);p.stand(31);
  p.jump(25.5,28);p.jump(25.5,25);
});

test.each([13.5,14.5,15.5,16.5])('upward seam landing at tile %s is caught by the actual ledge helper',x=>{
  const {map}=parseRoom(tea),p=new Player();
  for(const facing of [-1,1]){
    const spot=ledgeOnMap(map,x*TILE-p.body.w/2,map.ph-p.body.h-2,p.body.w,p.body.h,facing);
    expect(spot).not.toBeNull();
    expect((spot!.y+p.body.h)/TILE).toBe(31);
    const safe=fixture(tea,(spot!.x+p.body.w/2)/TILE,31,undefined,true,1.45);
    safe.player.body.vy=-1.5;safe.tick(90);safe.stand(31);
  }
});
test('both gate ingredients independently matter, and locked Horn roof is a safe retry',()=>{
  for(const [wall,west] of [[false,0],[false,1],[true,0],[true,1]] as const){
    const abilities:('wall')[]=wall?['wall']:[];
    const allowed=hornAllows('cloud',{abilities,flags:{'design:west':west}});
    expect(allowed).toBe(wall&&west===1);
    const p=fixture(horn,44.5,3,allowed?undefined:{x:43,y:0,w:4,h:1},wall);
    p.tick(24,'jump');
    if(allowed)expect(p.feet()).toBeLessThan(0);
    else {p.tick(36);p.stand(3);p.drop(6);}
  }
});
test('strong gust never forces a fall from the supported sill during a neutral pause',()=>{
  const p=fixture(tea,34.5,11,undefined,true,1.45);
  p.tick(120);p.stand(11);
  expect(p.cx()).toBeGreaterThan(28);
  p.walk(34.5);p.stand(11);
});
