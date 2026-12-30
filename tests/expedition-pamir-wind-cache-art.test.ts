import {expect,it} from 'vitest';
import {TILE} from '../src/config';
import {rimWindCacheArchitecture} from '../src/gfx/expedition-pamir-wind-cache';
import {rimWindRoadArchitecture} from '../src/gfx/expedition-pamir-wind-road';
import {rimWindEndArchitecture} from '../src/gfx/expedition-pamir-wind-end';
import {windCacheStrapFrame,windCachePatchIcon,windCacheClaimFrame,windCacheRockFrame} from '../src/gfx/pamir-wind-cache';
import {makeRimWindCache} from '../src/world/expedition-rim-wind-cache';
import {makeRimWindRoad} from '../src/world/expedition-rim-wind-road';
import {makeRimWindEnd} from '../src/world/expedition-rim-wind-end';
import {makePamirTrack07} from '../src/world/expedition-pamir-track07';
import {RIM_WIND_CACHE_LAYOUT as L} from '../src/world/wind-rim-cache-route';
import {windCacheLinked} from '../src/story/expedition-wind-cache-route';
import type {SceneGlow} from '../src/gfx/scenery';
type C=CanvasRenderingContext2D;type Painter=(c:C,l:SceneGlow[])=>void;
type Mark={col:string,x:number,y:number,w:number,h:number};
function cap(f:Painter|undefined){const marks:Mark[]=[],lights:SceneGlow[]=[];const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push({col:c.fillStyle,x,y,w,h});}};f?.(c as unknown as C,lights);return{marks,lights};}
const p=(n:number)=>Math.round(n*TILE);
const road=makeRimWindRoad(true,true,true),old=makeRimWindRoad(true,true),cache=makeRimWindCache(true),end=makeRimWindEnd(true),prior=makePamirTrack07(true,true,true);
const base=(r:typeof road)=>rimWindEndArchitecture(r,end,r,rimWindRoadArchitecture(r,r,prior));
it('actual linked new Road roof extends unchanged old two-ring and tea-return art, no additions if unlinked',()=>{
 const before=cap(base(road)),oldShot=cap(base(old));expect(windCacheLinked(cache,road)).toBe(true);expect(before).toEqual(oldShot);
 const closedBase=base(old);expect(rimWindCacheArchitecture(old,cache,old,closedBase)).toBe(closedBase);
 const b=base(road);expect(rimWindCacheArchitecture(road,makeRimWindCache(false),road,b)).toBe(b);
 const out=cap(rimWindCacheArchitecture(road,cache,road,b));expect(out.marks.slice(0,before.marks.length)).toEqual(before.marks);expect(out.lights).toEqual(before.lights);
 const delta=out.marks.slice(before.marks.length);expect(delta.length).toBeGreaterThan(5);
 expect(delta.every(m=>m.x>=p(L.road[0])-8&&m.x+m.w<=p(51)&&m.y>=p(1)-3&&m.y+m.h<=p(11)+1)).toBe(true);
});
it('one actual third anchor physically tethered to real roof. No duplicate rings or clues across stone',()=>{
 const s=cap(rimWindCacheArchitecture(road,cache,road));const [tx,ty]=L.ring,[rx,ry]=L.ringRoof,x=p(tx+.5),top=p(ry+1);
 expect(rx).toBe(tx);expect(road.rows[ry]?.[tx]).toBe('#');expect(road.rows.slice(ry+1,ty+1).every(r=>r[tx]==='.')).toBe(true);
 expect(road.ents?.filter(e=>e.type==='anchor').length).toBe(3);expect(road.ents?.filter(e=>e.type==='anchor'&&e.x===tx&&e.y===ty)).toHaveLength(1);
 expect(s.marks.some(m=>m.col==='#53627c'&&m.x===x-6&&m.y===top-1&&m.w===13)).toBe(true);
 expect(s.lights).toEqual([]);const [sx,sy]=L.strap;expect(road.rows.slice(ry+1,sy+1).every(r=>r[sx]==='.')).toBe(true);
 const blocked={...road,rows:road.rows.map((r,y)=>y===ry+1?r.slice(0,tx)+'#'+r.slice(tx+1):r)};
 expect(windCacheLinked(cache,blocked)).toBe(false);expect(cap(rimWindCacheArchitecture(blocked,cache,blocked))).toEqual({marks:[],lights:[]});
});
it('red strap responds only to signed actual local wind, readable frayed silhouette, no emission',()=>{
 const x=200,y=80,max=.25,frame=(w:number)=>cap(c=>windCacheStrapFrame(c,x,y,w,max));
 const calm=frame(0),west=frame(-max),east=frame(max);
 expect(calm).toEqual(frame(0));expect(west).toEqual(frame(-max));expect(east).not.toEqual(west);
 expect(calm.marks.every(m=>m.x>=x-3&&m.x+m.w<=x+4)).toBe(true);
 expect(west.marks.some(m=>m.x<x-12)).toBe(true);expect(east.marks.some(m=>m.x>x+12)).toBe(true);
 expect(calm.marks.some(m=>m.y>=y+18)).toBe(true);
 for(const f of [calm,west,east]){expect(f.lights).toEqual([]);expect(f.marks.some(m=>m.col==='#b46464')).toBe(true);}
});
it('closed secret roof cover is exact 64×16 ordinary granite, no bright indicator, key symbol or animation',()=>{
 const x=160,y=40,s=cap(c=>windCacheRockFrame(c,x,y));expect(s).toEqual(cap(c=>windCacheRockFrame(c,x,y)));
 expect(s.lights).toEqual([]);expect(s.marks[0]).toEqual({col:'#232c3e',x,y,w:64,h:16});
 expect(s.marks.every(m=>m.x>=x&&m.x+m.w<=x+64&&m.y>=y&&m.y+m.h<=y+16)).toBe(true);
 expect(s.marks.every(m=>['#232c3e','#364258','#2c374b','#141a26','#4e5c76','#1b2435'].includes(m.col))).toBe(true);
});
it('actual cache supplies and sack sit on real hard dry floors despite nearby legitimate shaft',()=>{
 const s=cap(rimWindCacheArchitecture(cache,cache,road));expect(cache.secret).toBe(true);expect(s.lights).toEqual([]);
 const [a,,f]=L.upper,x=p(a+2.5),v=p(f);
 expect(cache.rows[f]?.slice(a,a+5)).toBe('#####');expect(s.marks.some(m=>m.col==='#6b5557'&&m.x===x-31&&m.y===v-38&&m.w===63)).toBe(true);
 const [z,,bed]=L.lower,u=p(z+2.5);expect(cache.rows[bed]?.slice(z,z+5)).toBe('#####');
 expect(s.marks.some(m=>m.col==='#6b5557'&&m.x===u-18&&m.y===p(bed)-4&&m.w===37)).toBe(true);
 const [tx,ty]=L.claim,cx=p(tx+.5),floor=p(ty+1);
 expect(cache.rows[ty+1]?.slice(tx-1,tx+2)).toBe('###');expect(s.marks.some(m=>m.col==='#6b5557'&&m.x===cx-20&&m.y===floor-4&&m.w===41)).toBe(true);
 const damaged={...cache,rows:cache.rows.map((r,y)=>y===ty+1?r.slice(0,tx)+'.'+r.slice(tx+1):r)};
 expect(cap(rimWindCacheArchitecture(damaged,damaged,road)).marks.some(m=>m.col==='#6b5557'&&m.x===cx-20&&m.y===floor-4&&m.w===41)).toBe(false);
});
it('embroidered patch only for genuine available souvenir, after claim empty seam instead of second reward',()=>{
 const x=300,v=210,none=cap(c=>windCacheClaimFrame(c,x,v,false,false)),available=cap(c=>windCacheClaimFrame(c,x,v,true,false)),claimed=cap(c=>windCacheClaimFrame(c,x,v,false,true));
 expect(none).toEqual({marks:[],lights:[]});expect(available).toEqual(cap(c=>windCachePatchIcon(c,x,v-18)));expect(available).not.toEqual(claimed);
 expect(cap(c=>windCacheClaimFrame(c,x,v,true,true))).toEqual(claimed);expect(available.lights).toEqual([]);expect(claimed.lights).toEqual([]);
 expect(available.marks.every(m=>m.x>=x-7&&m.x+m.w<=x+8&&m.y>=v-26&&m.y+m.h<=v-9)).toBe(true);
 expect(available.marks.some(m=>m.col==='#b46464')).toBe(true);expect(claimed.marks.every(m=>m.col!=='#b46464')).toBe(true);
});
