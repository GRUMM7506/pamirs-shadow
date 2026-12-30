import {expect,it} from 'vitest';
import {TILE} from '../src/config';
import {rimShiftCacheArchitecture} from '../src/gfx/expedition-fann-shift-cache';
import {rimShiftRoadArchitecture} from '../src/gfx/expedition-fann-shift-road';
import {rimShiftEndArchitecture} from '../src/gfx/expedition-fann-shift-end';
import {shiftCacheQuietFrame,shiftCacheSurveyFrame,shiftCacheRockFrame,shiftCacheSheetFrame} from '../src/gfx/fann-shift-cache';
import {makeRimShiftCache} from '../src/world/expedition-rim-shift-cache';
import {makeRimShiftRoad} from '../src/world/expedition-rim-shift-road';
import {makeRimShiftEnd} from '../src/world/expedition-rim-shift-end';
import {makeFannTools} from '../src/world/expedition-fann-tools';
import {RIM_SHIFT_CACHE_LAYOUT as L} from '../src/world/shift-rim-cache-route';
import {shiftCacheLinked} from '../src/story/expedition-shift-cache-route';
import type {SceneGlow} from '../src/gfx/scenery';
type C=CanvasRenderingContext2D;type Painter=(c:C,l:SceneGlow[])=>void;type Mark={col:string,x:number,y:number,w:number,h:number};
const tools=makeFannTools(true,true,true),end=makeRimShiftEnd(true),road=makeRimShiftRoad(true,true,true),old=makeRimShiftRoad(true,true,false),cache=makeRimShiftCache(true),p=(x:number)=>Math.round(x*TILE);
function cap(f:Painter|undefined){const marks:Mark[]=[],lights:SceneGlow[]=[];const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push({col:c.fillStyle,x,y,w,h});}};f?.(c as unknown as C,lights);return{marks,lights};}
it('only actual strict linked secret face extends old draw prefix, no opening mark in future rock',()=>{
 const base=rimShiftEndArchitecture(road,end,road,rimShiftRoadArchitecture(road,road,tools,undefined,shiftCacheLinked(cache,road)));
 expect(shiftCacheLinked(cache,road)).toBe(true);
 expect(rimShiftCacheArchitecture(old,cache,road,base)).toBe(base);expect(rimShiftCacheArchitecture(road,makeRimShiftCache(false),road,base)).toBe(base);
 expect(rimShiftCacheArchitecture({...cache,secret:false},cache,road,base)).toBe(base);
 const before=cap(base),after=cap(rimShiftCacheArchitecture(road,cache,road,base));
 expect(after.marks.slice(0,before.marks.length)).toEqual(before.marks);expect(after.lights).toEqual(before.lights);
 // Static collar does not paint a secret lock, outline, entrance or light
 // on the actual horizontal gate surface. Closed Gate owns its native cap.
 expect(after.marks.slice(before.marks.length).every(m=>m.y+m.h<=p(16)&&m.x>=p(75)&&m.x+m.w<=p(82))).toBe(true);
});
it('old rest helmet/coat pixel draw remains faithful on real new one-way supported post and unchanged hard sign',()=>{
 const before=cap(rimShiftRoadArchitecture(old,old,tools)),after=cap(rimShiftRoadArchitecture(road,road,tools,undefined,shiftCacheLinked(cache,road)));
 const coat=(m:Mark)=>m.x>=p(79)&&m.x+m.w<=p(82)&&m.y>=p(13)-27&&m.y+m.h<=p(13)&&m.y<p(13)-4;
 const a=before.marks.filter(coat);expect(a.length).toBeGreaterThan(15);expect(after.marks.filter(coat)).toEqual(a);
 expect(cap(rimShiftRoadArchitecture(road,road,tools)).marks.filter(coat)).not.toEqual(a);
 expect(cap(rimShiftRoadArchitecture(old,old,tools,undefined,true))).toEqual(before);
 const helmet=(m:Mark)=>m.x>=p(65)&&m.x+m.w<=p(70)&&m.y<p(13)-4;
 expect(after.marks.filter(helmet)).toEqual(before.marks.filter(helmet));
 expect(road.rows[13]?.slice(73,76)).toBe('###');expect(road.rows[13]?.slice(76,80)).toBe('====');expect(road.rows[13]?.slice(80,82)).toBe('##');
});
it('true third beam mounted to actual ceiling, survey plate and ear bracket rooted in real dry space',()=>{
 const marks=cap(rimShiftCacheArchitecture(road,cache,road)).marks,[a,b,f]=L.beam;
 expect(road.rows[f]?.slice(a,b+1)).toBe('='.repeat(b-a+1));
 for(const x of [a,b]){expect(road.rows[5]?.[x]).toBe('#');expect(marks.some(m=>m.col==='#5b4e66'&&m.x===p(x+.5)-5&&m.y===p(6)-2)).toBe(true);}
 expect(marks.some(m=>m.col==='#332c3c'&&m.x===p(a)&&m.y===p(f)&&m.w===p(b-a+1))).toBe(true);
 const [mx,my]=L.mark;expect(marks.some(m=>m.col==='#30283e'&&m.x===p(mx)-9&&m.y===p(my)-10)).toBe(true);
 expect(marks.some(m=>m.col==='#30283e'&&m.x===p(80.5)-20&&m.y===p(13)-49)).toBe(true);
});
it('actual observed echo count, quiet left half and legitimate side-lit survey mark only: no fake or unowned visibility',()=>{
 const x=p(80.5),f=p(13),y=f-44;expect(cap(c=>shiftCacheQuietFrame(c,x,f,'idle',2,true,1)).marks).toEqual([]);
 const echo=cap(c=>shiftCacheQuietFrame(c,x,f,'echo',1,false,.6)),two=cap(c=>shiftCacheQuietFrame(c,x,f,'echo',2,false,.6)),quiet=cap(c=>shiftCacheQuietFrame(c,x,f,'quiet',2,false,1));
 expect(echo).not.toEqual(two);expect(quiet.marks.filter(m=>m.col==='#c5bea9'&&m.y===y-1&&m.h===2)).toHaveLength(2);
 expect(quiet.marks.every(m=>m.x>=x+1)).toBe(true);expect(quiet.lights).toEqual([]);
 const valid=cap(c=>shiftCacheQuietFrame(c,x,f,'lit',2,true,1)),blocked=cap(c=>shiftCacheQuietFrame(c,x,f,'lit',2,false,1));expect(valid.marks.some(m=>m.x<x)).toBe(true);expect(blocked.marks.every(m=>m.x>=x+1)).toBe(true);
 const [mx,my]=L.mark,u=p(mx),v=p(my);
 expect(cap(c=>shiftCacheSurveyFrame(c,u,v,false)).marks).toEqual([]);const mark=cap(c=>shiftCacheSurveyFrame(c,u,v,true));
 expect(mark.marks.some(m=>m.col==='#c5bea9')).toBe(true);expect(mark.lights).toEqual([]);expect(mark.marks.every(m=>m.x>=u-5&&m.x+m.w<=u+8&&m.y>=v-8&&m.y+m.h<=v+9)).toBe(true);
});
it('closed hidden horizontal cap exact bounds ordinary stone, no light, lock or bright hint',()=>{
 const x=p(L.road[0]),y=p(L.road[2]),shot=cap(c=>shiftCacheRockFrame(c,x,y));expect(shot.lights).toEqual([]);
 expect(shot.marks.every(m=>m.x>=x&&m.x+m.w<=x+64&&m.y>=y&&m.y+m.h<=y+16)).toBe(true);expect(shot.marks.every(m=>!['#c5bea9','#c0a8ff','#00ff00','#fff'].includes(m.col))).toBe(true);expect(shot).toEqual(cap(c=>shiftCacheRockFrame(c,x,y)));
});
it('grounded survey work and actual supported sheet stand; local proof-only page remains after payment',()=>{
 const marks=cap(rimShiftCacheArchitecture(cache,cache,road)).marks;
 expect(cache.rows[L.upper[2]]?.[24]).toBe('#');expect(marks.some(m=>m.col==='#30283e'&&m.y===p(11)-3&&m.y+m.h===p(11)&&m.x>p(22)&&m.x<p(26))).toBe(true);
 const [tx,ty]=L.claim,x=p(tx+.5),f=p(ty+1);expect(cache.rows[ty+1]?.[tx]).toBe('#');expect(marks.some(m=>m.col==='#30283e'&&m.x===x-4&&m.y===f-13&&m.y+m.h===f)).toBe(true);
 expect(cap(c=>shiftCacheSheetFrame(c,x,f,false,false)).marks).toEqual([]);const earned=cap(c=>shiftCacheSheetFrame(c,x,f,true,false)),paid=cap(c=>shiftCacheSheetFrame(c,x,f,false,true));expect(earned).toEqual(paid);expect(earned.lights).toEqual([]);
 expect(earned.marks.every(m=>m.x>=x-14&&m.x+m.w<=x+15&&m.y>=f-32&&m.y+m.h<=f-12)).toBe(true);
});
