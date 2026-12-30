import {expect,it} from 'vitest';
import {TILE} from '../src/config';
import {rimMirrorCacheArchitecture} from '../src/gfx/expedition-lake-mirror-cache';
import {mirrorCacheBoardFrame,mirrorCacheFloatFrame,mirrorCacheRockFrame,mirrorCacheTetherFrame} from '../src/gfx/lake-mirror-cache';
import {makeRimMirrorCache} from '../src/world/expedition-rim-mirror-cache';
import {makeRimMirrorRoad} from '../src/world/expedition-rim-mirror-road';
import {RIM_MIRROR_CACHE_LAYOUT as L} from '../src/world/mirror-cache-route';
import type {SceneGlow} from '../src/gfx/scenery';
type Painter=(c:CanvasRenderingContext2D,l:SceneGlow[])=>void;
type Mark={col:string,x:number,y:number,w:number,h:number};
const room=makeRimMirrorCache(true),road=makeRimMirrorRoad(true,true,true),p=(x:number)=>Math.round(x*TILE);
function cap(f:Painter|undefined){const marks:Mark[]=[],lights:SceneGlow[]=[];const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push({col:c.fillStyle,x,y,w,h});}};f?.(c as unknown as CanvasRenderingContext2D,lights);return{marks,lights};}
it('only true exact hidden paired hatch decorates previous room without changing prefix',()=>{
 const base:Painter=(c,l)=>{c.fillStyle='#abc';c.fillRect(1,2,3,4);l.push({x:2,y:4,r:8,a:.2,color:'#abc',flicker:0});};
 expect(rimMirrorCacheArchitecture(makeRimMirrorRoad(true,true),room,road,base)).toBe(base);
 expect(rimMirrorCacheArchitecture(road,makeRimMirrorCache(false),road,base)).toBe(base);
 const shot=cap(rimMirrorCacheArchitecture(road,room,road,base));expect(shot.marks.slice(0,1)).toEqual(cap(base).marks);expect(shot.lights).toEqual(cap(base).lights);
 expect(shot.marks.slice(1).every(m=>m.x>=p(1)&&m.x+m.w<=p(6)&&m.y>=p(11)-2)).toBe(true);
});
it('closed stone face contained exactly, no lights or lock color',()=>{
 const shot=cap(c=>mirrorCacheRockFrame(c,0,p(6)));expect(shot.lights).toEqual([]);expect(shot.marks.every(m=>m.x>=0&&m.x+m.w<=TILE&&m.y>=p(6)&&m.y+m.h<=p(11))).toBe(true);
 expect(shot.marks.every(m=>!['#0f0','#00ff00','#ff0'].includes(m.col))).toBe(true);
});
it('actual anchored pulley and earned board supported, no collectible before proof',()=>{
 const [tx,ty]=L.floatAnchor;expect(room.rows[ty-1]?.[tx]).toBe('#');expect(room.rows[ty]?.[tx]).toBe('.');
 const shot=cap(rimMirrorCacheArchitecture(room,room,road));expect(shot.lights).toEqual([]);expect(shot.marks.some(m=>m.col==='#a38460'&&m.y===p(ty)-1&&m.x===p(tx+.5)-7)).toBe(true);
 const x=p(20.5),f=p(27);expect(room.rows[27]?.[20]).toBe('#');expect(cap(c=>mirrorCacheBoardFrame(c,x,f,false,false)).marks).toEqual([]);
 expect(cap(c=>mirrorCacheBoardFrame(c,x,f,true,false)).marks).toEqual(cap(c=>mirrorCacheBoardFrame(c,x,f,false,true)).marks);
 expect(cap(c=>mirrorCacheBoardFrame(c,x,f,true,false)).marks.every(m=>m.x>=x-13&&m.x+m.w<=x+14&&m.y+m.h<=f)).toBe(true);
});
it('float genuine poses and tether remain on supplied real geometry, no independent animation',()=>{
 const x=p(L.floatDive[0]),y=p(L.floatDive[1]);const a=cap(c=>mirrorCacheFloatFrame(c,x,y,'dipping')),b=cap(c=>mirrorCacheFloatFrame(c,x,y,'returning'));
 expect(a).not.toEqual(b);expect(a).toEqual(cap(c=>mirrorCacheFloatFrame(c,x,y,'dipping')));
 expect(a.marks.every(m=>room.rows[Math.floor(m.y/TILE)]?.[Math.floor(m.x/TILE)]==='~')).toBe(true);
 const tether=cap(c=>mirrorCacheTetherFrame(c,[[p(39.5),p(23.25)],[p(40.5),p(28.5)],[x,y]]));
 expect(tether.marks.every(m=>['.','~'].includes(room.rows[Math.floor(m.y/TILE)]?.[Math.floor(m.x/TILE)]??''))).toBe(true);expect(tether.lights).toEqual([]);
});
it('repair bench rope coil rests directly on the existing tabletop',()=>{
 const marks=cap(rimMirrorCacheArchitecture(room,room,road)).marks,x=p(26.5),f=p(21);
 expect(marks.some(m=>m.col==='#253c42'&&m.x===x-2&&m.y===f-33)).toBe(true);
 expect(marks.some(m=>m.col==='#a38460'&&m.x===x-25&&m.y===f-32)).toBe(true);
});
