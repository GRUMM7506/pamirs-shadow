import {expect,it} from 'vitest';
import {TILE} from '../src/config';
import {rimKilnCacheArchitecture} from '../src/gfx/expedition-ruins-kiln-cache';
import {kilnCacheGlazeFrame,kilnCachePotterFrame,kilnCacheRockFrame} from '../src/gfx/ruins-kiln-cache';
import {rimKilnRoadArchitecture} from '../src/gfx/expedition-ruins-kiln-road';
import {rimKilnEndArchitecture} from '../src/gfx/expedition-ruins-kiln-end';
import {makeRimKilnRoad} from '../src/world/expedition-rim-kiln-road';
import {makeRimKilnEnd} from '../src/world/expedition-rim-kiln-end';
import {makeRimKilnCache} from '../src/world/expedition-rim-kiln-cache';
import {makeKiln} from '../src/world/expedition-kiln';
import {RIM_KILN_CACHE_LAYOUT as L} from '../src/world/kiln-rim-cache-route';
import {kilnCacheLinked} from '../src/story/expedition-kiln-cache-route';
import type {SceneGlow} from '../src/gfx/scenery';
type Painter=(c:CanvasRenderingContext2D,l:SceneGlow[])=>void;type Mark={col:string,x:number,y:number,w:number,h:number};
const cache=makeRimKilnCache(true),road=makeRimKilnRoad(true,true,true),kiln=makeKiln(true,true),end=makeRimKilnEnd(true),p=(x:number)=>Math.round(x*TILE);
function cap(f:Painter|undefined){const marks:Mark[]=[],lights:SceneGlow[]=[];const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push({col:c.fillStyle,x,y,w,h});}};f?.(c as unknown as CanvasRenderingContext2D,lights);return{marks,lights};}
it('exact reciprocal hidden collar only; prior Road and End architecture is an unchanged draw prefix',()=>{
 const previous=rimKilnEndArchitecture(road,end,road,rimKilnRoadArchitecture(road,road,kiln));
 expect(kilnCacheLinked(cache,road)).toBe(true);
 expect(rimKilnCacheArchitecture(makeRimKilnRoad(true,true),cache,road,previous)).toBe(previous);
 expect(rimKilnCacheArchitecture(road,makeRimKilnCache(false),road,previous)).toBe(previous);
 const a=cap(previous),b=cap(rimKilnCacheArchitecture(road,cache,road,previous));expect(b.marks.slice(0,a.marks.length)).toEqual(a.marks);expect(b.lights).toEqual(a.lights);
 expect(b.marks.slice(a.marks.length).every(m=>m.x>=p(1)&&m.x+m.w<=p(6)&&m.y>=p(11)-2)).toBe(true);
 expect(rimKilnCacheArchitecture(kiln,cache,road,previous)).toBe(previous);
});
it('closed secret stone face only its true native bounds, no neon or visible lock',()=>{
 const x=p(0),y=p(6),shot=cap(c=>kilnCacheRockFrame(c,x,y));expect(shot.lights).toEqual([]);
 expect(shot.marks.every(m=>m.x>=x&&m.x+m.w<=x+16&&m.y>=y&&m.y+m.h<=y+80)).toBe(true);
 expect(shot.marks.some(m=>m.col==='#70665a'&&m.y>y+40&&m.y<y+49)).toBe(true);
 expect(shot.marks.every(m=>!['#00ff00','#fff','#cab792'].includes(m.col))).toBe(true);
 expect(cap(c=>kilnCacheRockFrame(c,x,y))).toEqual(shot);
});
it('both real slabs conceal grip edges under cold or obstructed/unowned light; genuine warm side ray only reveals joints',()=>{
 for(const [tx,a,b] of L.panels){const x=p(tx),y=p(a),h=p(b+1)-y;expect(cache.rows.slice(a,b+1).every(s=>s[tx]==='.')).toBe(true);expect(h).toBe(32);
  const cold=cap(c=>kilnCacheGlazeFrame(c,x,y,1,false,false,0)),blocked=cap(c=>kilnCacheGlazeFrame(c,x,y,1,false,false,1)),warm=cap(c=>kilnCacheGlazeFrame(c,x,y,1,true,false,.5));
  expect(cold).toEqual(blocked);expect(cold.marks.some(m=>m.col==='#cab792')).toBe(false);expect(warm.marks.some(m=>m.col==='#cab792'&&m.x===x+14&&m.h===30)).toBe(true);
  expect(warm.marks).not.toEqual(cold.marks);expect(warm.lights).toEqual([]);for(const a of [cold,warm])expect(a.marks.every(m=>m.x>=x&&m.x+m.w<=x+16&&m.y>=y&&m.y+m.h<=y+h)).toBe(true);
  expect(cap(c=>kilnCacheGlazeFrame(c,x,y,1,true,true,1)).marks).toEqual([]);
  expect(cap(c=>kilnCacheGlazeFrame(c,x,y,1,false,true)).marks).toEqual([]);
 }
});
it('glaze follows one continuous actual mortar seam from upper to lower slab, not two glowing symbols',()=>{
 const [x,y]=L.panels[0],lower=L.panels[1][1],cold=cap(c=>kilnCacheGlazeFrame(c,p(x),p(y),1,false,false)),b=cap(c=>kilnCacheGlazeFrame(c,p(x),p(lower),1,false,false));
 expect(cold.marks.some(m=>m.col==='#70665a'&&m.x===p(x)+8&&m.y===p(lower)-1)).toBe(true);
 expect(b.marks.some(m=>m.col==='#70665a'&&m.x===p(x)+8&&m.y===p(lower))).toBe(true);
});
it('actual plate sockets stay outside open passage and service shaft brackets reach real supports',()=>{
 const marks=cap(rimKilnCacheArchitecture(cache,cache,road)).marks;
 const x=p(10),a=p(7),b=p(11);expect(marks.every(m=>!(m.x<x+16&&m.x+m.w>x&&m.y<b&&m.y+m.h>a))).toBe(true);
 for(const f of L.shaftTreads){expect(cache.rows[f]?.slice(L.shaft[0],L.shaft[1]+1)).toBe('=====');expect(marks.some(m=>m.col==='#c1a27b'&&m.y===p(f)+2&&m.x>=p(L.shaft[0])&&m.x<p(L.shaft[1]+1))).toBe(true);}
});
it('note stand supported, hidden until genuine local proof, persists after payment without extra currency art',()=>{
 const [tx,ty]=L.claim,x=p(tx+.5),v=p(ty+1);expect(cache.rows[ty+1]?.[tx]).toBe('#');
 expect(cap(c=>kilnCachePotterFrame(c,x,v,false,false)).marks).toEqual([]);
 const earned=cap(c=>kilnCachePotterFrame(c,x,v,true,false)),paid=cap(c=>kilnCachePotterFrame(c,x,v,false,true));expect(earned).toEqual(paid);expect(earned.lights).toEqual([]);
 expect(earned.marks.every(m=>m.x>=x-15&&m.x+m.w<=x+16&&m.y>=v-32&&m.y+m.h<=v-12)).toBe(true);
 expect(cap(rimKilnCacheArchitecture(cache,cache,road)).marks.some(m=>m.col==='#3d2a20'&&m.x===x-4&&m.y===v-12&&m.y+m.h===v)).toBe(true);
});
it('delivery basket on real lower bank is grounded and stays out of the shaft and doorway',()=>{
 const x=p(48.5),v=p(L.eastBank[2]);const marks=cap(rimKilnCacheArchitecture(cache,cache,road)).marks;
 expect(cache.rows[L.eastBank[2]]?.[48]).toBe('#');expect(marks.some(m=>m.col==='#3d2a20'&&m.x===x-12&&m.y===v-1&&m.y+m.h===v)).toBe(true);
 expect(marks.some(m=>m.col==='#74817a'&&m.x>x-18&&m.x+m.w<x+20&&m.y<v-20)).toBe(true);
});
