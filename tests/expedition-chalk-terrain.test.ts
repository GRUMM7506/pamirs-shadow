import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {makeFrame} from '../src/world/expedition-frame';
import {makeChalk} from '../src/world/expedition-chalk';
import {CHALK_LAYOUT as C,CHALK_ROOM,CHALK_GATE,CHALK_MASK,isAuthoredChalk} from '../src/world/chalk-route';
import {boundaries,parseRoom,type RoomDef} from '../src/world/room';
import {roomAtCell} from '../src/world/world';
import {openSeams} from '../src/world/threshold';
import {mask,TestHost} from './helpers';
vi.mock('../src/world/world',()=>({roomAtCell:vi.fn()}));
type Collider={x:number,y:number,w:number,h:number};
function fixture(def:RoomDef,x:number,f:number,seal?:Collider,double=false,gust=1){
  const {map}=parseRoom(def),p=new Player(),h=new TestHost(map,double?['double']:[]);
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
  const jump=(target:number,f:number,doubleAt=0)=>{
    tick(2);
    for(let i=0;i<90;i++){
      if(i>0&&p.onGround&&feet()===f&&Math.abs(cx()-target)<.26){tick(5);return;}
      const keys:Parameters<typeof mask>=Math.abs(cx()-target)<.2?[]:[cx()<target?'right':'left'];
      if(doubleAt?i<doubleAt-1||i>=doubleAt&&i<doubleAt+20:i<24)keys.push('jump');
      tick(1,...keys);
    }
    expect([feet(),Math.round(cx())],`x${cx()}/f${feet()} target ${target}/${f}`).toEqual([f,Math.round(target)]);
  };
  tick(4);
  const drop=(f:number)=>{
    tick(2);tick(1,'down','jump');tick(28);stand(f);
  };
  return {player:p,h,map,cx,feet,tick,walk,stand,jump,drop};
}





const chalk=makeChalk(true),frame=makeFrame(true,true),old=makeFrame(true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>x===-9&&y===23?chalk:undefined);

test('176 exact owned shape and only reciprocal Double seam, future Retake and Cut solid',()=>{
  expect([chalk.id,chalk.footprint,isAuthoredChalk(chalk),chalk.secret]).toEqual([CHALK_ROOM,CHALK_MASK,true,true]);
  for(const b of boundaries(chalk))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    expect(chalk.rows[y]![x],`${x}/${y}`).toBe(x===0&&y>=6&&y<=10?'.':'#');
  }
  for(const [r,x,y] of [[chalk,0,6],[frame,89,23]] as const)
    expect(r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y).map(e=>[e.w,e.h,e.flag])).toEqual([[1,5,CHALK_GATE]]);
  expect(old.rows[25]![89]).toBe('#');expect(makeChalk().rows[8]![0]).toBe('#');
  expect(chalk.ents?.filter(e=>e.type!=='gate')).toEqual([{type:'start',x:8,y:10},{type:'chalkEcho',x:67,y:28}]);
  expect(frame.ents?.filter(e=>!(e.x===89&&e.y===23))).toEqual(old.ents);
  for(let y=0;y<frame.rows.length;y++)for(let x=0;x<frame.rows[y]!.length;x++)
    if(frame.rows[y]![x]!==old.rows[y]![x])expect(x>=85&&x<=89&&y>=23&&y<=27,`${x}/${y}`).toBe(true);
  const {map}=parseRoom(chalk);
  for(const [x,y] of [C.start,C.observer,C.noisy,C.silent,C.contour])expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  for(let x=67;x<=84;x++)for(let y=27;y<=28;y++)expect(map.get(x,y),`${x}/${y}`).toBe(T.EMPTY);
  expect(chalk.rows[32]!.slice(72,77)).toBe('#####');
});
test('Frame dry middle real internal cell crossing and return preserves its old broad gap',()=>{
  const p=fixture(frame,74.5,28,undefined,true);
  p.tick(160,'right');expect(p.cx()).toBeGreaterThan(90);
  const back=fixture(frame,88.5,28,undefined,true);back.walk(69.5);back.stand(28);
  back.jump(63.5,28,22);back.stand(28);
  expect(back.h.events.filter(e=>e==='djump')).toHaveLength(1);
});
test('Both physically mounted shutters deny missing Double and leave dry return away from face',()=>{
  const p=fixture(frame,87.5,28,{x:89,y:23,w:1,h:5});
  p.tick(90,'right');p.stand(28);expect(p.cx()).toBeLessThan(89);p.walk(80.5);p.stand(28);
  const q=fixture(chalk,2.5,11,{x:0,y:6,w:1,h:5});
  q.tick(90,'left');q.stand(11);expect(q.cx()).toBeGreaterThan(1);q.walk(8.5);q.stand(11);
});
test('Both real candidates and the lower contour are safely reachable and return with Double alone',()=>{
  const p=fixture(chalk,2.5,11,undefined,true);
  p.walk(45.5);p.stand(13);p.jump(50.5,11);
  p.walk(65.5);for(const f of C.shaft.treads)p.drop(f);
  p.walk(67.5);p.stand(29);p.tick(60);p.stand(29);p.walk(69.5);p.stand(29);
  p.walk(71.5);p.jump(77.5,29,22);p.walk(81.5);p.stand(29);p.walk(84.5);p.stand(29);
  p.walk(77.5);p.jump(71.5,29,22);p.walk(65.5);
  for(const [f,d] of [[26,0],[23,0],[19,18],[15,18],[11,18]] as const)p.jump(65.5,f,d);
  p.walk(25.5);p.stand(13);p.jump(20.5,11);
  p.tick(200,'left');expect(p.cx()).toBeLessThan(0);
  expect(p.h.events.filter(e=>e==='djump').length).toBeGreaterThanOrEqual(5);
});
test.each([71.1875,71.5,71.8125,77.1875,77.5,77.8125])('Centered lip %s crosses real gap by later Double, not a single pixel takeoff',x=>{
  const p=fixture(chalk,x,29,undefined,true),target=x<75?77.5:71.5;
  p.jump(target,29,22);p.stand(29);expect(Math.abs(p.cx()-target)).toBeLessThan(.3);
  expect(p.h.events.filter(e=>e==='djump')).toHaveLength(1);
});
test('Short genuine mistakes from both shores catch at f32 and retry rather than walk through the gap',()=>{
  for(const [x,dir,to] of [[71.5,'right',77.5],[77.5,'left',71.5]] as const){
    const p=fixture(chalk,x,29,undefined,true);
    p.tick(6,dir,'jump');p.tick(18,dir);p.tick(55);p.stand(32);
    p.jump(to,29,18);p.stand(29);
  }
});
test('A late press after a real fall lands on the same dry catch and deliberate retry works',()=>{
  const p=fixture(chalk,71.5,29,undefined,true);
  p.tick(24,'right');p.tick(30);p.stand(32);
  // The late grounded jump starts below the lip and is not an open exit.
  p.tick(3,'jump');p.tick(45);p.stand(32);
  p.jump(77.5,29,18);p.stand(29);
});
