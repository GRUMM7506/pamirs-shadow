import {describe,it,expect} from 'vitest';
import {TILE} from '../src/config';
import {rimRidgeCacheArchitecture} from '../src/gfx/expedition-varzob-ridge-cache';
import {ridgeCacheWoolFrame,ridgeCacheTokenFrame,ridgeCacheRockFace} from '../src/gfx/varzob-ridge-cache';
import {makeRimRidgeCache} from '../src/world/expedition-rim-ridge-cache';
import {makeRimRidgeRoad} from '../src/world/expedition-rim-ridge-road';
import {RIM_RIDGE_CACHE_LAYOUT as L} from '../src/world/ridge-cache-route';
import {ridgeCacheLinked} from '../src/story/expedition-ridge-cache-route';
import type {SceneGlow} from '../src/gfx/scenery';
type Mark={col:string,x:number,y:number,w:number,h:number};
function cap(f:(c:CanvasRenderingContext2D,lights:SceneGlow[])=>void):{marks:Mark[],lights:SceneGlow[]}{const marks:Mark[]=[],lights:SceneGlow[]=[];const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push({col:c.fillStyle,x,y,w,h});}};f(c as unknown as CanvasRenderingContext2D,lights);return{marks,lights};}
const cache=makeRimRidgeCache(true),road=makeRimRidgeRoad(true,true,true);
describe('Recovered Ridge cache native art',()=>{
 it('strict concealed actual pair only, exact old Road painter/lights prefix',()=>{
  const base=(c:CanvasRenderingContext2D,l:SceneGlow[])=>{c.fillStyle='#ddd';c.fillRect(1,2,3,4);l.push({x:4,y:5,r:6,a:.3,color:'#fff',flicker:0});};
  expect(ridgeCacheLinked(cache,road)).toBe(true);expect(rimRidgeCacheArchitecture(makeRimRidgeRoad(true,true),cache,undefined,base)).toBe(base);
  expect(rimRidgeCacheArchitecture(road,makeRimRidgeCache(),road,base)).toBe(base);expect(rimRidgeCacheArchitecture(road,{...cache,secret:false},road,base)).toBe(base);
  const a=cap(base),b=cap(rimRidgeCacheArchitecture(road,cache,road,base)!);expect(b.marks.slice(0,a.marks.length)).toEqual(a.marks);expect(b.lights).toEqual(a.lights);
 });
 it('actual subtle wall and hoof marks, no reward/lighting in old Road',()=>{
  const {marks,lights}=cap(rimRidgeCacheArchitecture(road,cache,road)!);const [wx,a,b]=L.grip,x=wx*TILE;
  for(let y=a;y<=b;y++){expect(road.rows[y]?.[wx]).toBe('#');expect(road.rows[y]?.[wx-1]).toBe('.');expect(marks.some(m=>m.x===x-4&&m.y===y*TILE&&m.h===16)).toBe(true);}
  const [l,h,f]=L.roadLip;expect(road.rows[f]?.slice(l,h+1)).toBe('#'.repeat(h-l+1));expect(marks.some(m=>m.col==='#b8a180'&&m.x>=l*TILE&&m.x+m.w<=(h+1)*TILE&&m.y<f*TILE)).toBe(true);
  expect(marks.some(m=>m.col==='#776e5d'||m.col==='#8b7454')).toBe(false);expect(lights).toEqual([]);
 });
 it('fixed mount, actual wool contact and release state, no fake emitter',()=>{
  const x=L.grip[0]*TILE,y=10.5*TILE,idle=cap(c=>ridgeCacheWoolFrame(c,x,y,-1,'idle',0)).marks;
  expect(idle.some(m=>m.col==='#d0c3a8')).toBe(true);
  const grip=cap(c=>ridgeCacheWoolFrame(c,x,y,-1,'grip',1)).marks,launch=cap(c=>ridgeCacheWoolFrame(c,x,y,-1,'launch',0)).marks;
  expect(grip).not.toEqual(idle);expect(launch).not.toEqual(grip);expect(grip.slice(0,4)).toEqual(idle.slice(0,4));
 });
 it('tray seated on true hard floor, genuine reward only available unclaimed',()=>{
  const [tx,ty]=L.claim,x=(tx+.5)*TILE,f=(ty+1)*TILE;
  expect(cache.rows[ty+1]?.[tx]).toBe('#');const base=cap(rimRidgeCacheArchitecture(cache,cache,road)!);
  expect(base.marks.some(m=>m.x===x-20&&m.y===f-14&&m.w===41)).toBe(true);expect(base.lights).toEqual([]);
  expect(cap(c=>ridgeCacheTokenFrame(c,x,f,false,false)).marks).toEqual([]);expect(cap(c=>ridgeCacheTokenFrame(c,x,f,true,true)).marks).toEqual([]);
  const reward=cap(c=>ridgeCacheTokenFrame(c,x,f,true,false)).marks;expect(reward.some(m=>m.col==='#776e5d')).toBe(true);expect(reward.some(m=>m.col==='#8b7454')).toBe(true);
  expect(reward.every(m=>m.y+m.h<=f-12&&m.x>=x-20&&m.x+m.w<=x+21)).toBe(true);
 });
 it('true dry slope and shaft, closed concealed rock exact bounds without lock icons',()=>{
  for(const [a,b,f] of [L.eastBank,L.middleBank,L.westBank])expect(cache.rows[f]?.slice(a,b+1)).toBe('#'.repeat(b-a+1));
  for(const f of L.shaftTreads)expect(cache.rows[f]?.slice(L.shaft[0],L.shaft[1]+1)).toBe('='.repeat(L.shaft[1]-L.shaft[0]+1));
  const rock=cap(c=>ridgeCacheRockFace(c,10,20)).marks;expect(rock[0]).toEqual({col:'#31292d',x:10,y:20,w:16,h:80});expect(rock.every(m=>m.x>=10&&m.y>=20&&m.x+m.w<=26&&m.y+m.h<=100)).toBe(true);expect(rock.every(m=>!['#a8d56a','#6ee3bd'].includes(m.col))).toBe(true);
 });
});
