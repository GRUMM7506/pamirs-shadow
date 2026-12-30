import {describe,it,expect} from 'vitest';
import {CELL_W,CELL_H,boundaries} from '../src/world/room';
import {makeRimEchoRoad} from '../src/world/expedition-rim-echo-road';
import {makeRimEchoCache} from '../src/world/expedition-rim-echo-cache';
import {RIM_ECHO_CACHE_LAYOUT as L,RIM_ECHO_CACHE_GATE,RIM_ECHO_CACHE_INNER_GATE,isAuthoredRimEchoCache} from '../src/world/echo-rim-cache-route';
describe('239 authored cut frame geometry',()=>{
 it('adds only the hidden east face and preserves both old Gallery routes',()=>{
  const old=makeRimEchoRoad(true,true),road=makeRimEchoRoad(true,true,true),cache=makeRimEchoCache(true),sealed=makeRimEchoCache();
  expect(isAuthoredRimEchoCache(cache)&&cache.secret).toBe(true);
  expect(road.x*CELL_W+L.road[0]+1).toBe(cache.x*CELL_W+L.west[0]);
  expect(road.y*CELL_H+L.road[1]).toBe(cache.y*CELL_H+L.west[1]);
  for(let y=0;y<road.rows.length;y++)for(let x=0;x<road.rows[y]!.length;x++)if(x!==59||y<23||y>27)expect(road.rows[y]![x]).toBe(old.rows[y]![x]);
  for(let y=23;y<=27;y++){expect(road.rows[y]![59]).toBe('.');expect(road.rows[y]![58]).toBe('.');expect(old.rows[y]![59]).toBe('#');}
  expect(road.rows[28]!.slice(58,60)).toBe('##');expect(road.rows[33]!.slice(13,17)).toBe('====');
  expect(road.ents?.filter(e=>e.type==='gate'&&e.flag===RIM_ECHO_CACHE_GATE)).toEqual([{type:'gate',x:59,y:23,w:1,h:5,flag:RIM_ECHO_CACHE_GATE,style:'stone'}]);
  expect(road.ents?.filter(e=>e.flag!==RIM_ECHO_CACHE_GATE&&e.type!=='rimEchoCacheSeam')).toEqual(old.ents);
  expect(cache.ents?.filter(e=>e.type==='gate')).toEqual([{type:'gate',x:41,y:4,w:1,h:7,flag:RIM_ECHO_CACHE_INNER_GATE,style:'stone'}]);
  for(const b of boundaries(cache))for(let i=0;i<b.length;i++){
   const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0),open=x===0&&y>=6&&y<=10;
   expect(cache.rows[y]![x]).toBe(open?'.':'#');expect(sealed.rows[y]![x]).toBe('#');
  }
  for(let y=6;y<=10;y++)expect(cache.rows[y]![1]).toBe('.');
 });
 it('has two actual roof/floor mounted frames, full height physical panel and dry local reward/return',()=>{
  const d=makeRimEchoCache(true);
  for(const [l,t,r,b] of [L.leftBox,L.rightBox])for(let x=l;x<=r;x++){
   expect(d.rows[t-1]![x]).toBe('#');expect(d.rows[b+1]![x]).toBe('#');for(let y=t;y<=b;y++)expect(d.rows[y]![x]).toBe('.');
  }
  const [x,t,b]=L.gate;expect(d.rows[t-1]![x]).toBe('#');expect(d.rows[b+1]![x]).toBe('#');
  for(let y=t;y<=b;y++)expect(d.rows[y]![x]).toBe('.');
  for(const [x,y] of [L.start,L.turn,L.claim,L.crystal]){
   expect(d.rows[y]![x]).toBe('.');expect(d.rows[y-1]![x]).toBe('.');expect(d.rows[y+1]![x]).toBe('#');
  }
  for(const f of L.serviceTreads)for(let x=L.service[0];x<=L.service[1];x++)expect(d.rows[f]![x]).toBe('=');
  for(let x=L.catch[0];x<=L.catch[1];x++)expect(d.rows[L.catch[2]]![x]).toBe('#');
 });
});
