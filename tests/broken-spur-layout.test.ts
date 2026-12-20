import { expect, test } from 'vitest';
import { TILE } from '../src/config';
import { T } from '../src/engine/tilemap';
import { Player } from '../src/game/player';
import { BROKEN_SPUR_LAYOUT as b, brokenSpur, brokenSpurCheckpoint, spurGust } from '../src/world/expedition-broken-spur';
import { previewOpenings } from '../src/world/preview-passages';
import { waterlineRock } from '../src/world/expedition-waterline-rock';
import { WATER_GAUGE_WEST } from '../src/world/expedition-water-gauge';
import { boundaries, parseRoom } from '../src/world/room';
import { mask,run,TestHost } from './helpers';

test('Spur has only the reciprocal dry hatches and no new key, reward or imitation doorway',()=>{
  const {map,ents}=parseRoom(brokenSpur);
  const clear=[];
  for(const s of boundaries(brokenSpur))for(let i=0;i<s.length;i++){
    const x=s.x+(s.dy?i:0),y=s.y+(s.dx?i:0);
    if(map.get(x,y)!==T.SOLID)clear.push([x,y,map.get(x,y)]);
  }
  expect(clear).toEqual([...([6,7,8,9,10].map(y=>[149,y,T.EMPTY])),...([43,44,45,46].map(x=>[x,67,T.EMPTY]))]);
  expect(ents.filter(e=>e.type==='gate')).toEqual([
    {type:'gate',x:43,y:67,w:4,h:1,flag:WATER_GAUGE_WEST,style:'shutter'},
    {type:'gate',x:149,y:6,w:1,h:5,flag:WATER_GAUGE_WEST,style:'shutter'},
  ]);
  expect(ents.some(e=>['save','secret','coins','lever','shrine'].includes(e.type))).toBe(false);
  expect(map.get(87,b.bowl[2])).toBe(T.SOLID);
  for(const p of [[85.5,10],[90,14],[95,8],[45,65]] as const) expect(spurGust(p[0]*TILE,p[1]*TILE,79)).toBe(0);
  expect(spurGust(90*TILE,8*TILE,79)).toBeLessThan(spurGust(90*TILE,8*TILE,236));
});

function fixture(x: number,f: number,t0=236){
  const p=new Player(), h=new TestHost(parseRoom(brokenSpur).map,['dash','double']);
  let time=t0;
  h.wind=()=>spurGust(p.cx,p.cy,time);
  const tick=(n:number,...keys:Parameters<typeof mask>)=>{
    for(let i=0;i<n;i++){run(p,h,1,()=>mask(...keys));time++;}
  };
  const feet=()=>p.bottom/TILE;
  const cx=()=>p.cx/TILE;
  const stand=(y:number)=>expect([feet(),p.onGround,p.inWater]).toEqual([y,true,false]);
  const walk=(x:number,tol=.21)=>{
    for(let i=0;i<40;i++){
      const dx=x-cx(); if(Math.abs(dx)<=tol)return;
      tick(Math.max(1,Math.min(75,Math.floor((Math.abs(dx)-tol)*6))),dx>0?'right':'left');tick(7);
    }
    throw Error('walk '+x+' from '+cx()+' / '+feet());
  };
  const hop=()=>{tick(38,'jump');tick(12);};
  p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);tick(3);
  return {p,h,cx,feet,stand,tick,walk,hop};
}

test('real authored ascent reaches the sheltered launch without older wall kick',()=>{
  const j=fixture(45.5,65);
  for(const f of [62,59,56,53,50,47]){j.hop();j.stand(f);}
  j.walk(56.5);j.tick(17,'right','jump');j.tick(33);j.stand(44);
  j.walk(64.5);j.hop();j.stand(41);
  j.walk(68.7);j.tick(24,'right','jump');j.tick(28);j.stand(38);
  j.walk(74.5);
  for(const f of [35,32]){j.hop();j.stand(f);}
  for(const f of [27,22,17]){
    j.tick(19,'jump');j.tick(1);j.tick(38,'jump');j.tick(12);
    j.stand(f);
  }
  for(const f of [14,11]){j.hop();j.stand(f);}
  j.walk(85.5);j.stand(11);
  expect(j.h.abilities).not.toContain('wall');
});

test('lull and fresh second jump work, while misses land dry and can retry in under four seconds',()=>{
  for(const [start,delay,wins] of [[236,10,true],[236,0,false],[236,24,false],[80,10,false]] as const){
    const j=fixture(85.5,11,start);
    j.tick(12,'right','jump');j.tick(2,'right');j.tick(11,'right','dash');j.tick(delay,'right');
    j.tick(49,'right','jump');j.tick(20);
    if(wins){
      j.stand(10);expect(j.cx()).toBeGreaterThan(94);
      j.tick(35,'left');j.tick(22);
    }else expect(j.feet()).toBeGreaterThan(10);
    let walk=0;
    for(;j.cx()>89&&walk<70;walk++)j.tick(1,'left');
    j.tick(8);
    let hop=0;
    if(j.feet()===16){j.hop();hop=50;}
    j.stand(14);
    j.tick(10,'jump');j.tick(20,'left','jump');j.tick(24);
    j.stand(11);
    expect(j.cx()).toBeLessThan(86);
    expect(walk+8+hop+54).toBeLessThan(240);
    expect(j.h.events.filter(e=>['deep','drown','hazard'].includes(e))).toEqual([]);
  }
});


test('the restored Rock roof matches only the dry Spur hatch and keeps the real old rope condition',()=>{
  for(const e of [previewOpenings(waterlineRock,brokenSpur,3,-1),previewOpenings(brokenSpur,waterlineRock,1,4)]){
    expect(e).toHaveLength(3);
    expect(e.every(p=>p.verticalTravel&&p.gates[0]===WATER_GAUGE_WEST)).toBe(true);
  }
  const save={flags:{'sogd_public:open':1,fann_echo_addressed:1,'design:lift':1},bosses:['dark'],abilities:['swim','double']};
  expect(brokenSpurCheckpoint(save)).toBe('l_weight');
  expect(brokenSpurCheckpoint({...save,flags:{...save.flags,[WATER_GAUGE_WEST]:1}})).toBe('l_spur');
});
