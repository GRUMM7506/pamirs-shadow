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

function at(kind:'start'|'save'){
  const mark=ents.find(e=>e.type===kind)!,hero=new Player(),host=new TestHost(map,[]);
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
