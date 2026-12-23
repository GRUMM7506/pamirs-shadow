import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {makeDye} from '../src/world/expedition-dye';
import {makeGateInside,gateInside} from '../src/world/expedition-gate-inside';
import type {RoomDef} from '../src/world/room';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {makeClay} from '../src/world/expedition-clay';
import {DYE_ROOM,DYE_LAYOUT as D,DYE_GATE,isAuthoredDye} from '../src/world/dye-route';
import {CLAY_LAYOUT as C} from '../src/world/clay-route';
import {previewOpenings} from '../src/world/preview-passages';
import {ledgeOnMap} from '../src/world/ledge';
import {boundaries,parseRoom} from '../src/world/room';
import {mask,TestHost} from './helpers';

type Collider={x:number,y:number,w:number,h:number};
function fixture(def:RoomDef,x:number,f:number,seal?:Collider){
  const {map}=parseRoom(def),p=new Player(),h=new TestHost(map,[]);
  if(seal)map.solids.push({x:seal.x*TILE,y:seal.y*TILE,w:seal.w*TILE,h:seal.h*TILE,
    active:true,oneWay:false,dx:0,dy:0});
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
  return {player:p,h,cx,feet,tick,walk,stand,jump,drop};
}

test('161 exact Dye ownership, only two physical public exits, and dry real props',()=>{
  const d=makeDye(true,true),closed=makeDye(),{map,ents}=parseRoom(d);
  expect(isAuthoredDye(d)).toBe(true);
  expect([d.id,d.x,d.y,d.w,d.h,d.footprint]).toEqual([DYE_ROOM,-30,10,2,2,['11','10']]);
  for(const b of boundaries(d))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    const open=y===0&&x>=13&&x<=16||x===59&&y>=6&&y<=10;
    expect(d.rows[y]![x],`Dye boundary ${x},${y}`).toBe(open?'.':'#');
    expect(closed.rows[y]![x]).toBe('#');
  }
  expect(ents.filter(e=>e.type==='gate').map(e=>[e.x,e.y,e.w,e.h,e.flag])).toEqual([
    [13,0,4,1,DYE_GATE],[59,6,1,5,DYE_GATE],
  ]);
  expect(ents.filter(e=>e.type==='dyeTable').map(e=>[e.x,e.y])).toEqual([[...D.frame]]);
  for(const [x,y] of [D.start,D.basin,D.frame,D.front,D.rear,D.copy]){
    expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  }
  expect(map.data.some(t=>t===T.SPIKE||t===T.WATER||t===T.LAVA)).toBe(false);
  const clay=makeClay(true,true,true,true), inside=makeGateInside(true);
  for(const [from,to,i,j,n] of [[clay,d,1,3,3],[d,clay,0,-1,3],[d,inside,2,0,4],[inside,d,-1,0,4]] as const){
    const seams=previewOpenings(from,to,i,j);
    expect(seams).toHaveLength(n);
    expect(seams.every(s=>s.gates.length===1&&s.gates[0]===DYE_GATE)).toBe(true);
  }
});

test('Clay preserves Ash, matrix, old plug and all unowned cells; Inside preserves witness and old routes',()=>{
  const old=makeClay(true,true,true), clay=makeClay(true,true,true,true);
  for(let y=0;y<clay.rows.length;y++)for(let x=0;x<clay.rows[y]!.length;x++)if(clay.rows[y]![x]!==old.rows[y]![x]){
    expect(clay.footprint![Math.floor(y/17)]![Math.floor(x/30)],`Clay ownership ${x},${y}`).toBe('1');
    expect((x>=72&&x<=75&&y>=28&&y<=46)||(x>=43&&x<=71&&y>=40)).toBe(true);
  }
  expect(clay.ents?.filter(e=>!(e.type==='gate'&&e.y===50))).toEqual(old.ents);
  const [pl,pt,,pb]=C.plug;
  for(let y=pt;y<=pb;y++)expect(clay.rows[y]![pl]).toBe('%');
  const inside=makeGateInside(true);
  for(let y=0;y<inside.rows.length;y++) {
    expect(inside.rows[y]!.slice(1)).toBe(gateInside.rows[y]!.slice(1));
    expect(inside.rows[y]![0]).toBe(y>=6&&y<=10?'.':gateInside.rows[y]![0]);
  }
  for(const t of ['start','sogdEvacuation'])expect(inside.ents?.find(e=>e.type===t)).toEqual(gateInside.ents?.find(e=>e.type===t));
  expect(inside.ents?.find(e=>e.type==='dyeRoute')).toEqual({type:'dyeRoute',x:5,y:10});
  expect(inside.rows[33]!.slice(73,77)).toBe('####');
});

test('real Ash return cannot fall through the aligned Clay floor; the east turn needs its own Down',()=>{
  const clay=makeClay(true,true,true,true),p=fixture(clay,44.5,1.3125);
  p.tick(28);p.stand(3);
  for(const f of [5,8,11])p.drop(f);
  p.tick(120,'down');p.stand(11);
  expect(p.h.map.get(44,11)).toBe(T.SOLID);
  p.walk(63.5);
  for(const f of [14,17,20,23,26,28])p.drop(f);
  p.walk(85.5);p.stand(28);
  p.walk(73.5);p.stand(28);p.tick(90);p.stand(28);
  for(const f of [31,34,37,40,43,46])p.drop(f);
  p.walk(68.5);p.stand(47);p.walk(44.5);p.stand(47);p.tick(90);p.stand(47);
  p.tick(1,'down','jump');p.tick(23);
  expect(p.player.y).toBeGreaterThanOrEqual(51*TILE);
});

test('Clay west lower lip recovers from a closed gate and returns to its old east shelf',()=>{
  const p=fixture(makeClay(true,true,true,true),44.5,47,{x:43,y:50,w:4,h:1});
  p.drop(50);p.jump(44.5,47);p.walk(68);p.stand(47);
  p.walk(73.5);p.stand(47);
  for(const f of [46,43,40,37,34,31,28])p.jump(73.5,f);
  p.walk(86);p.stand(28);
  p.walk(63.5);
  for(const f of [26,23,20,17,14,11])p.jump(63.5,f);
  p.walk(52.5);p.stand(11);
});

test('Dye receives dry, a real miss and locked roof recover, and ordinary return clears the open world plane',()=>{
  const def=makeDye(true,true),p=fixture(def,14.5,1.3125);
  p.tick(28);p.stand(3);p.tick(70);p.stand(3);
  for(const f of [5,8,11])p.drop(f);
  p.walk(26.5);p.stand(11);p.walk(38.5);p.stand(11);
  p.walk(42.5);p.stand(11);p.walk(14.5);p.stand(11);
  p.jump(14.5,8);p.tick(32,'right','jump');p.tick(16);p.stand(5);
  // A misaligned upward jump catches the cheek; deliberate Down still returns.
  p.walk(14.5);p.drop(8);p.drop(11);
  p.walk(14.5);for(const f of [8,5,3])p.jump(14.5,f);
  let i=0;while(i++<25&&p.player.bottom>=0)p.tick(1,'jump');
  expect(p.player.bottom).toBeLessThan(0);
  const old=parseRoom(makeClay(true,true,true,true)).map,w=p.player.body.w,h=p.player.body.h;
  const spot=ledgeOnMap(old,44.5*TILE-w/2,old.ph-h-2,w,h,1);
  expect(spot).toBeTruthy();
  expect([spot!.x/TILE+w/(2*TILE),(spot!.y+h)/TILE]).toEqual([44.5,47]);
  expect(old.solidRect(spot!.x,spot!.y,w,h)).toBe(false);
  const closed=fixture(def,14.5,3,{x:13,y:0,w:4,h:1});
  closed.tick(23,'jump');closed.tick(24);closed.stand(3);
  for(const f of [5,8,11])closed.drop(f);
});

test('closed east and west shutters leave dry positive return through the unchanged interior floor',()=>{
  const dye=fixture(makeDye(true,true),42.5,11,{x:59,y:6,w:1,h:5});
  dye.tick(125,'right');dye.stand(11);expect(dye.cx()).toBe(58.6875);
  dye.walk(42.5);dye.stand(11);
  const inside=fixture(makeGateInside(true),21.5,11,{x:0,y:6,w:1,h:5});
  inside.tick(220,'left');inside.stand(11);expect(inside.cx()).toBe(1.3125);
  inside.walk(42.5);inside.stand(11);
  inside.walk(85.5);inside.stand(11); // Old Court approach and its floor are still usable.
});

test('with the native shutters open, normal held movement actually clears either horizontal world plane',()=>{
  const fromDye=fixture(makeDye(true,true),57.5,11), inside=fixture(makeGateInside(true),2.5,11);
  fromDye.tick(30,'right');fromDye.stand(11);
  inside.tick(30,'left');inside.stand(11);
  expect(fromDye.cx()).toBeGreaterThan(60);
  expect(inside.cx()).toBeLessThan(0);
});
