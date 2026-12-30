import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {EXPEDITION} from '../src/world/expedition';
import {parseRoom} from '../src/world/room';
import {mask,TestHost} from './helpers';

const roof=EXPEDITION.find(r=>r.id==='c_roof')!;
const market=EXPEDITION.find(r=>r.id==='c_market')!;
const {map,ents}=parseRoom(roof);

function at(kind:'start'|'save',abilities:ConstructorParameters<typeof TestHost>[1]=[]){
  const mark=ents.find(e=>e.type===kind)!,hero=new Player(),host=new TestHost(map,abilities);
  hero.place((mark.x+.5)*TILE-hero.body.w/2,(mark.y+1)*TILE-hero.body.h);
  const x=()=>hero.cx/TILE,feet=()=>hero.bottom/TILE;
  const tick=(n:number,...keys:Parameters<typeof mask>)=>{
    for(let f=0;f<n;f++){
      host.input.feed(mask(...keys));hero.update(host);
      expect(map.solidRect(hero.x,hero.y,hero.body.w,hero.body.h),`x${x()}/f${feet()}`).toBe(false);
    }
  };
  tick(4);
  return {hero,host,x,feet,tick};
}

test.each(['start','save'] as const)('%s: no timing pressure, a failed early tap is harmless and a one-frame jump crosses the first step',(marker)=>{
  const {hero,x,feet,tick}=at(marker);
  expect([x(),feet()]).toEqual([marker==='start'?35.5:39.5,24]);
  tick(1,'jump');tick(28);
  expect([hero.onGround,feet()]).toEqual([true,24]);
  tick(150,'right');
  expect([hero.onGround,feet()]).toEqual([true,24]);
  expect(x()).toBeGreaterThan(46.5);
  expect(x()).toBeLessThan(47);
  tick(1,'right','jump');tick(32,'right');
  expect(x()).toBeGreaterThan(50);
  expect([hero.onGround,feet()]).toEqual([true,23]);
  for(let f=0;f<550&&x()<74.6;f++)tick(1,'right');
  expect(x()).toBeGreaterThanOrEqual(74.6);
  expect(x()).toBeLessThan(75.2);
});

test('Preserve the reciprocal Market opening, old checkpoint and reward identities, without enemies on the training roof',()=>{
  expect(roof.footprint).toEqual(['010','111']);
  expect(ents.filter(e=>e.type==='enemy')).toEqual([]);
  expect(ents.find(e=>e.type==='save')).toMatchObject({id:'c_roof',x:39,y:23});
  expect(ents.filter(e=>e.type==='coins').map(({key,amount})=>[key,amount])).toEqual([
    ['coins:c_roof:ridge',5],['coins:c_roof:moon',15],['coins:c_roof:letter',25],
  ]);
  expect(ents.filter(e=>e.type==='secret').map(({key})=>key)).toEqual(['secret:c_roof:letter','secret:c_roof:moon']);
  for(let x=34;x<73;x++)for(let y=20;y<map.h;y++)expect(map.get(x,y)).not.toBe(T.SPIKE);
  expect([73,74,75,76].every(x=>map.get(x,33)===T.EMPTY)).toBe(true);
  expect([13,14,15,16].every(x=>parseRoom(market).map.get(x,0)===T.EMPTY)).toBe(true);
  expect(ents.filter(e=>e.type==='hint').every(e=>typeof e.textTg==='string'&&typeof e.textEn==='string')).toBe(true);
});

test('Deliberate two-stage roof detour: leave the real start, enter the grate, then climb back without a single ability',()=>{
  const {x,feet,tick,hero}=at('start');
  tick(100,'right');tick(1,'right','jump');tick(95,'right');tick(10);
  expect(x()).toBeCloseTo(59.6875,4);expect(feet()).toBe(25);
  expect(map.get(59,25)).toBe(T.ONEWAY);
  tick(180);expect(feet()).toBe(25); // a still or passing player does not fall in
  tick(1,'down','jump');tick(40);expect(feet()).toBe(29);
  tick(24,'left');tick(6);expect(x()).toBeCloseTo(56.375,4);expect(feet()).toBe(29);
  tick(37,'right');tick(6);tick(42,'jump');tick(10);expect(feet()).toBe(27);
  tick(42,'jump');tick(10);expect(feet()).toBe(25);expect(hero.onGround).toBe(true);
  tick(85,'right');expect(x()).toBeGreaterThan(73); // reciprocal real exit
});

test('Starter route and service hardware tell the truth about supports and rewards',()=>{
  expect(ents.filter(e=>e.type==='neon')).toMatchObject([{x:54,y:22,w:4,word:'МОҲ',always:true}]);
  for(const tx of [54,57])expect(map.get(tx,25)).toBe(T.SOLID);
  for(const tx of [58,59,60,61])expect(map.get(tx,25)).toBe(T.ONEWAY);
  for(const tx of [60,61])expect(map.get(tx,27)).toBe(T.ONEWAY);
  expect(ents.find(e=>e.key==='secret:c_roof:moon')).toMatchObject({x:54,y:26,w:4,h:3});
  expect(ents.find(e=>e.key==='coins:c_roof:moon')).toMatchObject({x:55,y:28,amount:15,purse:true});
  expect(ents.find(e=>e.key==='coins:c_roof:letter')).toMatchObject({x:12,y:21,amount:25,purse:true});
  expect(map.get(32,22)).toBe(T.EMPTY);expect(map.get(32,23)).toBe(T.SOLID);
  expect(map.get(32,28)).toBe(T.SPIKE);
});

test('The western letter remains a different paid dash route, with two real safe landings in both directions',()=>{
  const {x,feet,tick,hero}=at('save',['dash']);
  const check=(lo:number,hi:number,f:number)=>{expect(x()).toBeGreaterThanOrEqual(lo);expect(x()).toBeLessThan(hi);expect(feet()).toBe(f);expect(hero.onGround).toBe(true);};
  tick(36,'left');tick(8,'left','jump');tick(20,'left');tick(10);check(30,31,23);
  tick(18,'left','jump');tick(11,'left','dash');tick(6,'left');tick(40);check(22,24,24);
  tick(18,'left','jump');tick(11,'left','dash');tick(24,'left');tick(40);
  tick(20,'left');tick(20);check(11,13,22);
  tick(24,'right');tick(18,'right','jump');tick(11,'right','dash');tick(13,'right');tick(40);check(22,25,24);
  tick(18,'right','jump');tick(11,'right','dash');tick(22,'right');tick(40);check(32,34,23);
  tick(36,'right');tick(10);check(37,39,24);
});

test('No-kit west exploration: actual suspended tread returns safely from the stranded pillar',()=>{
  const {hero,x,feet,tick}=at('save');
  const m=(k:number,...keys:Parameters<typeof mask>)=>{
    for(let i=0;i<k;i++){tick(1,...keys);expect(map.touches(hero.x,hero.y,hero.body.w,hero.body.h,T.SPIKE)).toBe(false);}
  };
  m(36,'left');m(8,'left','jump');m(20,'left');m(10);
  expect([x(),feet(),hero.onGround]).toEqual([30.4375,23,true]);
  m(12,'left');m(40);expect([x(),feet(),hero.onGround]).toEqual([28.125,25,true]);
  m(30,'left','jump');m(45);expect([x(),feet(),hero.onGround]).toEqual([23.1875,24,true]);
  m(30,'right','jump');m(40);expect([x(),feet(),hero.onGround]).toEqual([28.375,25,true]);
  m(33,'right','jump');m(50);expect([x(),feet(),hero.onGround]).toEqual([33.125,23,true]);
  m(40,'right');m(10);expect([x(),feet(),hero.onGround]).toEqual([38.75,24,true]);
});

test('The narrowed western shelf still needs Dash even with run-up and coyote time',()=>{
  expect(map.get(27,25)).toBe(T.ONEWAY);expect(map.get(28,25)).toBe(T.ONEWAY);
  expect(map.get(14,22)).toBe(T.SOLID);
  for(const x of [15,16,17,20,21])expect(map.get(x,27)).toBe(T.SPIKE);
  for(const x of [18,19])expect(map.get(x,27)).toBe(T.SOLID);
  expect(ents.find(e=>e.key==='secret:c_roof:letter')).toMatchObject({x:11,y:20,w:4,h:2});
  let attempts=0;
  for(const x of [18.125,18.375,18.625,18.875,19.125,19.375,19.625,19.875,22.3125,22.5,23,23.5,24,24.5,24.6875,27.5,28.5]){
    for(let pre=0;pre<30;pre++){
      const hero=new Player(),host=new TestHost(map,[]);
      hero.place(x*TILE-hero.body.w/2,(x<21?27:x>=27?25:24)*TILE-hero.body.h);
      const frame=(...keys:Parameters<typeof mask>)=>{host.input.feed(mask(...keys));hero.update(host);return map.touches(hero.x,hero.y,hero.body.w,hero.body.h,T.SPIKE);};
      for(let i=0;i<10;i++)frame();
      let missed=false;for(let i=0;i<pre;i++)if(frame('left')){missed=true;break;}
      if(missed)continue;
      attempts++;
      for(let i=0;i<68;i++){
        if(frame('left','jump'))break;
        expect(hero.onGround&&hero.bottom===22*TILE&&hero.cx/TILE<15.32).toBe(false);
        const overlap=(x:number,y:number,w:number,h:number)=>hero.x<x+w&&hero.x+hero.body.w>x&&hero.y<y+h&&hero.bottom>y;
        expect(overlap(11*TILE,20*TILE,4*TILE,2*TILE)).toBe(false);
        expect(overlap(12*TILE+3,21*TILE+6,10,10)).toBe(false);
      }
    }
  }
  expect(attempts).toBe(368);
});

test('Free return from the western pocket: actual solid plate, then two real supports, without Dash',()=>{
  const hero=new Player(),host=new TestHost(map,[]);
  hero.place(11.3125*TILE-hero.body.w/2,22*TILE-hero.body.h);
  const step=(n:number,...keys:Parameters<typeof mask>)=>{
    for(let i=0;i<n;i++){
      host.input.feed(mask(...keys));hero.update(host);
      expect(map.solidRect(hero.x,hero.y,hero.body.w,hero.body.h)).toBe(false);
      expect(map.touches(hero.x,hero.y,hero.body.w,hero.body.h,T.SPIKE)).toBe(false);
    }
  };
  const at=(x:number,feet:number)=>expect([hero.cx/TILE,hero.bottom/TILE,hero.onGround]).toEqual([x,feet,true]);
  step(8);step(48,'right');step(40);at(18.375,27);
  step(31,'right','jump');step(45);at(22.625,24);
  step(29,'right','jump');step(40);at(27.6875,25);
  step(33,'right','jump');step(50);at(32.5625,23);
  step(40,'right');step(10);at(38.1875,24);
});

test('The exposed western spike still contacts the hero before the new rescue plate',()=>{
  const hero=new Player(),host=new TestHost(map,[]);
  hero.place(23.1875*TILE-hero.body.w/2,24*TILE-hero.body.h);
  for(let i=0;i<8;i++){host.input.feed(0);hero.update(host);}
  for(let i=0;i<12;i++){host.input.feed(mask('left'));hero.update(host);}
  let touched=false;
  for(let i=0;i<20;i++){
    host.input.feed(0);hero.update(host);
    if(map.touches(hero.x,hero.y,hero.body.w,hero.body.h,T.SPIKE)){touched=true;break;}
  }
  expect(touched).toBe(true);
  expect(hero.cx/TILE).toBeCloseTo(21.0625,4);expect(hero.bottom/TILE).toBeGreaterThan(27);
  expect((hero.safeY+hero.body.h)/TILE).toBe(24);
});
