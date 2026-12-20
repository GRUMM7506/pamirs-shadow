import { expect,test } from 'vitest';
import { TILE } from '../src/config';
import { T } from '../src/engine/tilemap';
import { Player } from '../src/game/player';
import {
  makeWindLedge, WIND_LEDGE_LAYOUT as a, WIND_LEDGE_MASK, WIND_LEDGE_PURSE, WIND_LEDGE_SECRET,
  WIND_LEDGE_SHRINE_GATE, windLedgeShrineReady, windLedgeWind,
} from '../src/world/expedition-wind-ledge';
import { WATCH_ROUTE as W } from '../src/world/pamir-watch-route';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import { mask,run,TestHost } from './helpers';

test('only paired Gully and Shrine boundaries can ever open; old cache and its amount survive unchanged',()=>{
  for (const [gully,shrine] of [[false,false],[true,false],[true,true]] as const) {
    const r=makeWindLedge(gully,shrine),{map,ents}=parseRoom(r),open=[];
    expect(r.footprint).toEqual(WIND_LEDGE_MASK);
    expect(checkRoomShape(r)).toEqual([]);
    for(const d of boundaries(r))for(let i=0;i<d.length;i++){
      const x=d.x+(d.dy?i:0),y=d.y+(d.dx?i:0);
      if(map.get(x,y)!==T.SOLID)open.push([x,y]);
    }
    expect(open.sort()).toEqual([
      ...(gully?[40,41,42,43,44].map(y=>[89,y]):[]),
      ...(shrine?[13,14,15,16].map(x=>[x,0]):[]),
    ].sort());
    expect(ents.filter(e=>e.type==='gate').map(e=>e.flag)).toEqual(shrine?[WIND_LEDGE_SHRINE_GATE]:[]);
    expect(ents.filter(e=>e.type==='enemy').map(e=>e.kind)).toEqual(['eagle']);
    expect(ents.filter(e=>e.type==='secret'||e.type==='coins').map(e=>[e.key,e.amount])).toEqual([
      [WIND_LEDGE_SECRET,undefined],[WIND_LEDGE_PURSE,25],
    ]);
    expect(map.get(a.secretWall[0],a.secretWall[1])).toBe(T.FAKE);
    expect(map.get(a.purse[0],a.purse[1]+1)).toBe(T.SOLID);
    for(const [x,f] of [[86,45],a.highRest]) {
      if(x===86&&!gully)continue;
      expect(map.get(x,f)).toBe(T.SOLID);
      expect(map.get(x,f-1)).toBe(T.EMPTY);
    }
  }
  const ready={flags:{[W.ready]:1},bosses:['dark']};
  expect(windLedgeShrineReady(ready)).toBe(true);
  expect(windLedgeShrineReady({...ready,bosses:[]})).toBe(false);
  expect(windLedgeShrineReady({...ready,flags:{}})).toBe(false);
  expect(windLedgeShrineReady({flags:{[W.ready]:1,'boss:dark':1},bosses:[]})).toBe(true);
  expect(windLedgeWind(54*TILE,33.4*TILE,48)).toBeCloseTo(.36);
  expect(windLedgeWind(54*TILE,33.4*TILE,144)).toBe(0);
  for(const [x,y] of [[76,44],[16,12],[28,46]])expect(windLedgeWind(x*TILE,y*TILE,48)).toBe(0);
});

function fixture(x:number,f:number,phase=0,roof=false) {
  const p=new Player(),h=new TestHost(parseRoom(makeWindLedge(true,roof)).map,['double']);
  let t=phase;
  const tick=(n:number,...keys:Parameters<typeof mask>)=>{
    for(let i=0;i<n;i++){
      h.blow=windLedgeWind(p.cx,p.cy,t++);
      run(p,h,1,()=>mask(...keys));
    }
  };
  const feet=()=>p.bottom/TILE,cx=()=>p.cx/TILE;
  const stand=(f:number,x?:number)=>expect([feet(),p.onGround,p.inWater],`x=${cx()}, f=${feet()}, t=${t}, target=${x}`).toEqual([f,true,false]);
  const walk=(to:number,tol=.3)=>{
    for(let i=0;i<65;i++){
      const delta=to-cx();if(Math.abs(delta)<=tol)return;
      tick(Math.max(1,Math.min(75,Math.floor((Math.abs(delta)-tol)*6))),delta>0?'right':'left');tick(7);
    }
    throw Error('walk '+to+' from '+cx()+' / '+feet());
  };
  const hop=(dir:'left'|'right',n:number,start=6)=>{
    tick(start,'jump');tick(n,dir,'jump');tick(35);
  };
  const double=(dir:'left'|'right',n:number)=>{
    tick(17,'jump');tick(1);tick(n,dir,'jump');tick(36);
  };
  const drop=()=>{tick(2,'down','jump');tick(30);};
  p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);tick(5);
  return {p,h,tick,stand,walk,hop,double,drop,feet,cx};
}

test('native ascent uses grounded braces; turn down the same broad dry route',()=>{
  const j=fixture(87,45);
  j.walk(67.5);j.stand(45);
  j.hop('left',29);j.stand(42);
  j.walk(60.6);j.hop('left',25);j.stand(39);
  j.walk(55.3,.65);j.hop('left',24);j.stand(36);
  j.walk(51.3,.55);j.double('left',25);j.stand(32);
  j.walk(44);j.double('left',26);j.stand(28);
  j.walk(39.3);j.double('right',30);j.stand(24);
  j.walk(42);j.double('left',24);j.stand(20);
  j.walk(39.4);j.double('right',24);j.stand(16);
  j.walk(41.4);j.hop('left',23);j.stand(13);
  j.walk(16.5);j.stand(13);
  j.walk(36.3);j.drop();j.stand(20);
  j.drop();j.stand(28);
  j.walk(39.8);j.hop('right',32);j.stand(32);
  j.walk(50.7);j.drop();j.stand(36);
  j.walk(54.7);j.drop();j.stand(39);
  j.walk(59.7);j.drop();j.stand(42);
  j.walk(65.3);j.drop();j.stand(45);
  j.walk(86.5);j.stand(45);
  expect(j.h.abilities).toEqual(['double']);
});

test('covered recess is optional, dry and reversible with the same two jumps',()=>{
  const j=fixture(28.3,48);
  j.walk(21.5);j.tick(35);j.stand(51);
  j.drop();j.stand(55);
  j.drop();j.stand(59);
  j.drop();j.stand(64);
  j.walk(17.5);j.stand(64);
  j.walk(20.5);
  for(const f of [59,55,51]){j.tick(17,'jump');j.tick(1);j.tick(26,'jump');j.tick(36);j.stand(f);}
  j.walk(22.2);j.hop('right',28,6);j.stand(48);
  j.walk(30);j.stand(48);
});

test('an early leap misses the brace but the dry catch returns to the takeoff shelf',()=>{
  const j=fixture(62,48,18);
  j.walk(62);
  j.hop('right',30,9);j.stand(45);
  j.walk(67.5);
  j.tick(5,'jump');j.tick(42);
  j.stand(45);
  j.hop('left',29);j.stand(42);
});

test('optional paired roof is within true Double and the detached roof is physically solid',()=>{
  const j=fixture(14.5,13,0,true);
  j.tick(17,'jump');j.tick(1);j.tick(24,'jump');j.tick(36);j.stand(7);
  j.tick(17,'jump');j.tick(1);j.tick(24,'jump');j.tick(36);j.stand(3);
  j.tick(9,'jump');
  expect(j.p.y).toBeLessThan(0);
  const closed=fixture(14.5,13);
  closed.tick(17,'jump');closed.tick(1);closed.tick(24,'jump');closed.tick(36);closed.stand(13);
});
