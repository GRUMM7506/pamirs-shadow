import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {makeRetake} from '../src/world/expedition-retake';
import {makeUnderWaves} from '../src/world/expedition-under-waves';
import {UNDER_WAVES_LAYOUT as W,UNDER_WAVES_MASK,UNDER_WAVES_ROOM,UNDER_WAVES_GATE,isAuthoredUnderWaves} from '../src/world/under-waves-route';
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







const retake=makeRetake(true,true,true),waves=makeUnderWaves(true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[retake,waves].find(r=>r.footprint?.[y-r.y]?.[x-r.x]==='1'));

test('178 exact footprint, sole Double reciprocal, future Cut stone and previous Retake geometry intact',()=>{
 expect([waves.id,waves.footprint,isAuthoredUnderWaves(waves),waves.secret]).toEqual([UNDER_WAVES_ROOM,UNDER_WAVES_MASK,true,true]);
 for(const b of boundaries(waves))for(let i=0;i<b.length;i++){
   const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
   expect(waves.rows[y]![x],`${x}/${y}`).toBe(y===0&&x>=43&&x<=46?'.':'#');
 }
 for(const [room,x,y] of [[retake,103,50],[waves,43,0]] as const)
   expect(room.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y).map(e=>[e.w,e.h,e.flag,e.need])).toEqual([[4,1,UNDER_WAVES_GATE,undefined]]);
 expect(waves.ents?.filter(e=>e.type!=='gate')).toEqual([{type:'start',x:40,y:10},{type:'underWavesTrial',x:36,y:30}]);
 const old=makeRetake(true,true);
 expect(makeUnderWaves().rows[0]!.slice(43,47)).toBe('####');
 expect(old.rows[50]!.slice(103,107)).toBe('####');
 for(let y=0;y<retake.rows.length;y++)for(let x=0;x<retake.rows[y]!.length;x++)
   if(retake.rows[y]![x]!==old.rows[y]![x])expect(x>=103&&x<=106&&y>=47&&y<=50,`${x}/${y}`).toBe(true);
 expect(retake.ents?.slice(0,old.ents?.length)).toEqual(old.ents);
 expect(retake.rows[47]!.slice(103,107)).toBe('====');
 expect(retake.rows.slice(48,51).map(r=>r.slice(103,107))).toEqual(['....','....','....']);
 const {map}=parseRoom(waves);
 for(const [x,y] of [W.start,W.clapper,...W.spawn.map(v=>[v,30] as const)])
   expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
 for(let x=35;x<=58;x++)for(let y=19;y<=30;y++)expect(map.get(x,y),`${x}/${y}`).toBe(T.EMPTY);
 expect(retake.rows[45]![108]).toBe('.');expect(retake.rows[46]![108]).toBe('.');expect(retake.rows[47]![108]).toBe('#');
});

test('No-kit Stage-side cold gate catches the drop and permits an ordinary safe retry/retreat',()=>{
 const a=fixture(retake,108.5,47,{x:103,y:50,w:4,h:1});
 a.walk(104.5);a.stand(47);a.drop(50);
 a.tick(90);a.stand(50);expect(a.feet()).toBe(50);
 a.jump(104.5,47);a.walk(108.5);a.stand(47);
 expect(a.h.events).not.toContain('djump');
});
test('Owned Double route crosses the real open Retake bottom aperture, not the lower artwork',()=>{
 const a=fixture(retake,108.5,47,undefined,true);
 a.walk(104.5);a.stand(47);
 a.tick(2);a.tick(1,'down','jump');a.tick(50);expect(a.feet()).toBeGreaterThan(51);
});
test('Waves entry roof catches real downward arrival then reaches clapper and climbs clear retreat ladder',()=>{
 const a=fixture(waves,44.5,3,undefined,true);
 a.drop(7);a.drop(11);
 a.walk(32.5);a.stand(11);
 for(const f of W.stairs.treads.slice(1))a.drop(f);
 a.walk(36.5);a.stand(31);a.walk(54.5);a.stand(31);
 a.walk(32.5);
 for(const f of W.stairs.treads.slice(0,-1).reverse())a.jump(32.5,f);
 a.walk(44.5);a.stand(11);
 a.jump(44.5,7,18);a.jump(44.5,3,18);a.tick(2);a.tick(25,'jump');
 expect(a.feet()).toBeLessThan(0);expect(a.h.events.filter(e=>e==='djump')).toHaveLength(2);
});
test('Both four tile entry ascent steps have real ordinary failure and safe Double recovery',()=>{
 for(const [f,to] of [[11,7],[7,3]] as const){
  const a=fixture(waves,44.5,f,undefined,true);
  a.tick(24,'jump');a.tick(60);a.stand(f);
  a.jump(44.5,to,18);a.stand(to);
  expect(a.h.events.filter(e=>e==='djump')).toHaveLength(1);
 }
});
test('Cold roof gate cannot be crossed and remains safe with only ordinary return down to clapper',()=>{
 const a=fixture(waves,44.5,3,{x:43,y:0,w:4,h:1});
 a.tick(24,'jump');a.tick(35);a.stand(3);
 a.drop(7);a.drop(11);a.walk(32.5);
 for(const f of W.stairs.treads.slice(1))a.drop(f);
 a.walk(36.5);a.stand(31);
 a.walk(32.5);
 for(const f of W.stairs.treads.slice(0,-1).reverse())a.jump(32.5,f);
 a.stand(11);expect(a.h.events).not.toContain('djump');
});
