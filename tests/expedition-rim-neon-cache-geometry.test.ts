import {describe,it,expect} from 'vitest';
import {CELL_W,CELL_H,boundaries} from '../src/world/room';
import {makeRimNeonRoad} from '../src/world/expedition-rim-neon-road';
import {makeRimNeonCache} from '../src/world/expedition-rim-neon-cache';
import {RIM_NEON_CACHE_LAYOUT as L,RIM_NEON_CACHE_GATE,isAuthoredRimNeonCache} from '../src/world/neon-rim-cache-route';
describe('242 authored glazier attic geometry',()=>{
 it('opens only the exact new internal face and preserves all prior Road and tea geometry',()=>{
  const old=makeRimNeonRoad(true,true),road=makeRimNeonRoad(true,true,true),cache=makeRimNeonCache(true),sealed=makeRimNeonCache();
  expect(isAuthoredRimNeonCache(cache)&&cache.secret).toBe(true);
  expect(road.x*CELL_W+L.road[0]+1).toBe(cache.x*CELL_W+L.west[0]);
  expect(road.y*CELL_H+L.road[1]).toBe(cache.y*CELL_H+L.west[1]);
  for(let y=0;y<road.rows.length;y++)for(let x=0;x<road.rows[y]!.length;x++){
   const slat=y===7&&x>=25&&x<=27,face=x===29&&y>=6&&y<=10;
   expect(road.rows[y]![x]).toBe(slat?'=':face?'.':old.rows[y]![x]);
  }
  for(let y=6;y<=10;y++)expect(road.rows[y]!.slice(28,30)).toBe('..');
  expect(road.rows[11]!.slice(28,30)).toBe('##');
  expect(road.rows[7]!.slice(25,28)).toBe('===');expect(road.rows[4]!.slice(25,28)).toBe('###');
  expect(road.ents?.filter(e=>e.flag===RIM_NEON_CACHE_GATE)).toEqual([{type:'gate',x:29,y:6,w:1,h:5,flag:RIM_NEON_CACHE_GATE,style:'stone'}]);
  expect(road.ents?.filter(e=>e.flag!==RIM_NEON_CACHE_GATE&&e.type!=='rimNeonCacheSeam')).toEqual(old.ents);
  expect(cache.ents?.some(e=>e.type==='gate'||e.type==='anchor')).toBe(false);
  for(const b of boundaries(cache))for(let i=0;i<b.length;i++){
   const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0),open=x===0&&y>=23&&y<=27;
   expect(cache.rows[y]![x]).toBe(open?'.':'#');expect(sealed.rows[y]![x]).toBe('#');
  }
  for(let y=23;y<=27;y++)expect(cache.rows[y]![1]).toBe('.');
  expect(cache.rows[28]!.slice(0,2)).toBe('##');
 });
 it('mounts the actual dry attic entry, sign plate and no-kit return ladder',()=>{
  const d=makeRimNeonCache(true);
  for(const [x,y] of [L.start,L.claim,L.leftWindow,L.bench]){expect(d.rows[y]![x]).toBe('.');expect(d.rows[y-1]![x]).toBe('.');expect(d.rows[y+1]![x]).toBe('#');}
  for(let x=L.lower[0];x<=L.lower[1];x++)expect(d.rows[L.lower[2]]![x]).toBe('#');
  for(const f of L.treads)for(let x=L.shaft[0];x<=L.shaft[1];x++)expect(d.rows[f]![x]).toBe('=');
  expect(d.ents?.filter(e=>e.type==='rimNeonCacheClaim')).toEqual([{type:'rimNeonCacheClaim',x:L.claim[0],y:L.claim[1]}]);
 });
});
