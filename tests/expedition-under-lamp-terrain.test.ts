import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {makeFrame} from '../src/world/expedition-frame';
import {FRAME_LAYOUT as F} from '../src/world/frame-route';
import {makeUnderCut} from '../src/world/expedition-under-cut';
import {makeUnderLamp} from '../src/world/expedition-under-lamp';
import {UNDER_LAMP_LAYOUT as L,UNDER_LAMP_MASK,UNDER_LAMP_ROOM,UNDER_LAMP_GATE,isAuthoredUnderLamp} from '../src/world/under-lamp-route';
import {boundaries,parseRoom,type RoomDef} from '../src/world/room';
import {roomAtCell} from '../src/world/world';
import {openSeams} from '../src/world/threshold';
import {mask,TestHost} from './helpers';
vi.mock('../src/world/world',()=>({roomAtCell:vi.fn()}));
type Collider={x:number,y:number,w:number,h:number};
function fixture(def:RoomDef,x:number,f:number,seal?:Collider,double=false,gust=1,dash=false){
  const {map}=parseRoom(def),p=new Player(),h=new TestHost(map,[...(double?['double' as const]:[]),...(dash?['dash' as const]:[])]);
  if(seal)map.solids.push({x:seal.x*TILE,y:seal.y*TILE,w:seal.w*TILE,h:seal.h*TILE,
    active:true,oneWay:false,dx:0,dy:0});
  openSeams(def,map);h.blow=(def.wind??0)*gust;
  p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
  let ticks=0;
  const cx=()=>p.cx/TILE, feet=()=>p.bottom/TILE;
  const tick=(n:number,...keys:Parameters<typeof mask>)=>{
    for(let i=0;i<n;i++){
      h.input.feed(mask(...keys));p.update(h);ticks++;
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
  return {player:p,h,map,cx,feet,tick,walk,stand,jump,drop,ticks:()=>ticks};
}

const frame=makeFrame(true,true,true),cut=makeUnderCut(true,true,true),lamp=makeUnderLamp(true,true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[frame,cut,lamp].find(r=>r.footprint?.[y-r.y]?.[x-r.x]==='1'));

test('180 exact masked room, two actual reciprocal Double seams and no incidental boundary holes',()=>{
 expect([lamp.id,lamp.footprint,isAuthoredUnderLamp(lamp),lamp.secret]).toEqual([UNDER_LAMP_ROOM,UNDER_LAMP_MASK,true,true]);
 for(const b of boundaries(lamp))for(let i=0;i<b.length;i++){
   const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
   expect(lamp.rows[y]![x],`${x}/${y}`).toBe((x===89&&y>=6&&y<=10)||(y===0&&x>=43&&x<=46)?'.':'#');
 }
 for(const [r,x,y,w,h] of [[cut,0,6,1,5],[lamp,89,6,1,5],[frame,43,50,4,1],[lamp,43,0,4,1]] as const)
   expect(r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y).map(e=>[e.w,e.h,e.flag,e.need])).toEqual([[w,h,UNDER_LAMP_GATE,undefined]]);
 expect(lamp.ents?.filter(e=>e.type!=='gate')).toEqual([{type:'start',x:L.start[0],y:L.start[1]},{type:'underLampTrial',x:L.control[0],y:L.control[1]}]);
 const {map}=parseRoom(lamp);
 for(const [x,y] of [L.start,L.control,L.brake])
   expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)],`${x}/${y}`).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
 expect(makeUnderLamp().rows[8]![89]).toBe('#');expect(makeUnderLamp().rows[0]!.slice(43,47)).toBe('####');
});

test('Old Frame and Montage geometry and entity records unchanged except new authored physical boundaries',()=>{
 const oldF=makeFrame(true,true),oldC=makeUnderCut(true,true);
 for(let y=0;y<frame.rows.length;y++)for(let x=0;x<frame.rows[y]!.length;x++)
   if(frame.rows[y]![x]!==oldF.rows[y]![x])expect(x>=43&&x<=46&&y>=47&&y<=50,`${x}/${y}`).toBe(true);
 for(let y=0;y<cut.rows.length;y++)for(let x=0;x<cut.rows[y]!.length;x++)
   if(cut.rows[y]![x]!==oldC.rows[y]![x])expect(x===0&&y>=6&&y<=10,`${x}/${y}`).toBe(true);
 expect(frame.ents?.slice(0,oldF.ents?.length)).toEqual(oldF.ents);
 expect(cut.ents?.slice(0,oldC.ents?.length)).toEqual(oldC.ents);
 expect(frame.rows[47]!.slice(43,47)).toBe('====');
 expect(frame.rows.slice(48,51).map(r=>r.slice(43,47))).toEqual(['....','....','....']);
 for(const x of [60,62])expect(frame.rows[47]![x]).toBe('#');
});

test('Real lateral walking crosses both seams and dry approach never requires the optional light trial',()=>{
 const c=fixture(cut,8.5,11,undefined,true);
 c.tick(90,'left');expect(c.cx()).toBeLessThan(0);
 const p=fixture(lamp,85.5,11,undefined,true);
 p.tick(90,'right');expect(p.cx()).toBeGreaterThan(90);
 const q=fixture(lamp,87.5,11,undefined,true);
 q.walk(44.5);q.stand(11);
 q.jump(44.5,7,18);q.jump(44.5,3,18);q.tick(2);q.tick(24,'jump');expect(q.feet()).toBeLessThan(0);
});

test('Cold lateral gates physically reject no-Double and leave a dry ordinary retry/retreat',()=>{
 const c=fixture(cut,4.5,11,{x:0,y:6,w:1,h:5});
 c.tick(90,'left');c.stand(11);expect(c.cx()).toBeGreaterThan(1);
 c.walk(8.5);c.stand(11);expect(c.h.events).not.toContain('djump');
 const p=fixture(lamp,85.5,11,{x:89,y:6,w:1,h:5});
 p.tick(90,'right');p.stand(11);expect(p.cx()).toBeLessThan(89);
 p.walk(72.5);p.stand(11);expect(p.h.events).not.toContain('djump');
});

test('Frame new shutter: cold f50 catches intentional drop, ordinary f47 recovery, former view reachable',()=>{
 const p=fixture(frame,60.5,47,{x:43,y:50,w:4,h:1});
 p.walk(44.5);p.stand(47);p.tick(60);p.stand(47);p.drop(50);p.tick(60);p.stand(50);
 p.jump(44.5,47);p.walk(60.5);p.stand(47);expect(p.h.events).not.toContain('djump');
});

test('Frame new shutter: warm intentional drop crosses, normal walk over mounted hatch never accidentally exits',()=>{
 const p=fixture(frame,60.5,47,undefined,true);
 p.walk(44.5);p.stand(47);p.tick(60);p.stand(47);
 p.tick(2);p.tick(1,'down','jump');p.tick(55);expect(p.feet()).toBeGreaterThan(51);
});

test('Real Lamp roof arrival and both Double ascents, cold roof retreat down dry stairs',()=>{
 const p=fixture(lamp,44.5,3,undefined,true);
 p.drop(7);p.drop(11);p.jump(44.5,7,18);p.jump(44.5,3,18);
 p.tick(2);p.tick(24,'jump');expect(p.feet()).toBeLessThan(0);expect(p.h.events.filter(e=>e==='djump')).toHaveLength(2);
 const q=fixture(lamp,44.5,3,{x:43,y:0,w:4,h:1});
 q.tick(24,'jump');q.tick(60);q.stand(3);
 q.drop(7);q.drop(11);q.walk(72.5);q.stand(11);
 expect(q.h.events).not.toContain('djump');
});

test('Asymmetric switchback has real treads, supported alternating moves and Double return without Wall or Dash',()=>{
 const p=fixture(lamp,44.5,11,undefined,true);
 p.walk(14.5);p.stand(11);p.drop(15);
 for(const [x,f] of [[17.5,19],[14.5,23],[17.5,27],[14.5,31],[17.5,35],[14.5,39],[17.5,41]] as const){p.walk(x);p.stand(f);}
 p.walk(34.5);p.stand(41);
 p.walk(14.5);p.jump(14.5,39);p.stand(39);
 for(const [x,f] of [[17.5,35],[14.5,31],[17.5,27],[14.5,23],[17.5,19],[14.5,15],[14.5,11]] as const){
   p.jump(x,f,18);p.stand(f);
 }
 p.walk(44.5);p.stand(11);p.walk(72.5);p.stand(11);
 expect(p.h.events.filter(e=>e==='djump')).toHaveLength(7);
});

test('Lower dark-window runway has a real physical gap, early slip recovers ordinarily from f44 and hard f47',()=>{
 for(const [from,to] of [[43.5,48.5],[48.5,43.5]] as const){
   const p=fixture(lamp,from,41,undefined,true);
   p.walk(45.5);p.stand(44);p.jump(from,41);p.stand(41);
   p.walk(45.5);p.stand(44);p.drop(47);p.jump(45.5,44);p.jump(from,41);p.stand(41);
   p.jump(to,41,18);p.stand(41);
 }
});

test('The previous complete Frame route still reaches the untouched view and exits toward Hall after the new lower seam',()=>{
 const p=fixture(frame,80.5,11,undefined,true);
 p.walk(52.5);for(const f of F.first.treads)p.drop(f);
 p.walk(63.5);p.stand(28);p.jump(69.5,28,18);
 p.walk(74.5);for(const f of F.lower.treads)p.drop(f);
 p.walk(60.5);p.stand(47);p.walk(62.5);p.stand(47);
 p.walk(44.5);p.stand(47);p.walk(60.5);p.stand(47);
 p.walk(74.5);
 for(const [f,d] of [[44,0],[40,18],[36,18],[32,18],[28,18]] as const)p.jump(74.5,f,d);
 p.walk(69.5);p.jump(63.5,28,22);
 p.walk(52.5);for(const [f,d] of [[26,0],[23,0],[19,18],[15,18],[11,18]] as const)p.jump(52.5,f,d);
 p.walk(74.5);p.jump(74.5,7,18);p.jump(74.5,3,18);
 p.tick(24,'jump');expect(p.feet()).toBeLessThan(0);
});

test('A mistimed short leap and a late fall each return to the control in less than four native seconds',()=>{
 const early=fixture(lamp,43.5,41,undefined,true);
 const earlyStart=early.ticks();
 early.tick(6,'right','jump');early.tick(14,'right');early.tick(42);
 early.stand(44);early.jump(43.5,41);early.walk(34.5);early.stand(41);
 expect(early.ticks()-earlyStart).toBeLessThan(240);
 const late=fixture(lamp,48.5,41,undefined,true);
 const lateStart=late.ticks();
 late.walk(45.5);late.stand(44);late.drop(47);
 late.jump(45.5,44);late.jump(43.5,41);late.walk(34.5);late.stand(41);
 expect(late.ticks()-lateStart).toBeLessThan(240);
 console.info('Lamp recovery native ticks',early.ticks()-earlyStart,late.ticks()-lateStart);
});
