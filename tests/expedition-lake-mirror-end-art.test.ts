import {expect,it} from 'vitest';
import {TILE} from '../src/config';
import {rimMirrorEndArchitecture} from '../src/gfx/expedition-lake-mirror-end';
import {mirrorLensAmuletFrame} from '../src/gfx/lake-mirror-end';
import {makeRimMirrorEnd} from '../src/world/expedition-rim-mirror-end';
import {makeRimMirrorRoad} from '../src/world/expedition-rim-mirror-road';
import type {SceneGlow} from '../src/gfx/scenery';
type Painter=(c:CanvasRenderingContext2D,l:SceneGlow[])=>void;
type Mark={col:string,x:number,y:number,w:number,h:number};
const end=makeRimMirrorEnd(true),road=makeRimMirrorRoad(true,true),p=(x:number)=>Math.round(x*TILE);
function cap(f:Painter|undefined){const marks:Mark[]=[],lights:SceneGlow[]=[];const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push({col:c.fillStyle,x,y,w,h});}};f?.(c as unknown as CanvasRenderingContext2D,lights);return{marks,lights};}
it('only actual paired hatches preserve old architecture prefix and old lights',()=>{
 const base:Painter=(c,l)=>{c.fillStyle='#abc';c.fillRect(1,2,3,4);l.push({x:2,y:4,r:8,a:.2,color:'#abc',flicker:0});};
 expect(rimMirrorEndArchitecture(makeRimMirrorRoad(true),end,road,base)).toBe(base);
 expect(rimMirrorEndArchitecture(road,makeRimMirrorEnd(false),road,base)).toBe(base);
 const shot=cap(rimMirrorEndArchitecture(road,end,road,base));expect(shot.marks.slice(0,1)).toEqual(cap(base).marks);expect(shot.lights).toEqual(cap(base).lights);
 expect(shot.marks.slice(1).every(m=>m.x>=p(43)&&m.x+m.w<=p(47)&&m.y<=p(12)+5)).toBe(true);
});
it('actual panorama and mounted optical instrument remain on dry western ledge',()=>{
 const marks=cap(rimMirrorEndArchitecture(end,end,road)).marks;
 expect(marks.some(m=>m.col==='#528489'&&m.x>=p(7)&&m.x<p(28))).toBe(true);
 expect(marks.filter(m=>['#284e59','#42666a','#528489'].includes(m.col)).every(m=>end.rows[Math.floor(m.y/TILE)]?.[Math.floor(m.x/TILE)]==='.'&&m.y+m.h<=p(11))).toBe(true);
 expect(marks.some(m=>m.col==='#a68560'&&m.x>p(23)&&m.y>p(8)&&m.y<p(11))).toBe(true);
});
it('local reward never emits glow and appears only genuinely available',()=>{
 const x=p(68.5),f=p(9);expect(end.rows[9]?.[68]).toBe('#');
 expect(cap(c=>mirrorLensAmuletFrame(c,x,f,false,false)).marks).toEqual([]);
 expect(cap(c=>mirrorLensAmuletFrame(c,x,f,true,true)).marks).toEqual([]);
 const shot=cap(c=>mirrorLensAmuletFrame(c,x,f,true,false));expect(shot.lights).toEqual([]);expect(shot.marks.length).toBeGreaterThan(20);expect(shot.marks.every(m=>m.x>=x-13&&m.x+m.w<=x+15&&m.y+m.h<=f&&m.y>=f-34)).toBe(true);
});
it('roof ropes attach to actual hard overhead and real receiving slab',()=>{
 const marks=cap(rimMirrorEndArchitecture(end,end,road)).marks;
 for(const x of [64,71]){expect(end.rows[3]?.[x]).toBe('#');expect(end.rows[9]?.[x]).toBe('#');expect(marks.some(m=>m.col==='#a68560'&&m.x===p(x+.5)-4&&m.y===p(4)+1)).toBe(true);}
 expect(end.rows[9]?.[62]).toBe('.');
});
