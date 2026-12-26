import {expect,it} from 'vitest';
import {TILE} from '../src/config';
import {rimMirrorRoadArchitecture} from '../src/gfx/expedition-lake-mirror-road';
import {mirrorRoadCurrentFrame,mirrorRoadTraceFrame} from '../src/gfx/lake-mirror-road';
import {lakeChimeArchitecture} from '../src/gfx/expedition-lake-chime';
import {makeRimMirrorRoad} from '../src/world/expedition-rim-mirror-road';
import {makeLakeChime} from '../src/world/expedition-lake-chime';
import {makeBird} from '../src/world/expedition-bird';
import {makeLakeHorn} from '../src/world/expedition-lake-horn';
import {RIM_MIRROR_ROAD_LAYOUT as L} from '../src/world/mirror-road-route';
import {mirrorRoadLinked} from '../src/story/expedition-mirror-road-route';
import type {SceneGlow} from '../src/gfx/scenery';
type Mark={col:string,x:number,y:number,w:number,h:number};type Painter=(c:CanvasRenderingContext2D,l:SceneGlow[])=>void;
const road=makeRimMirrorRoad(true),chime=makeLakeChime(true,true,true);
function cap(f:Painter|undefined){const marks:Mark[]=[],lights:SceneGlow[]=[];const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push({col:c.fillStyle,x,y,w,h});}};f?.(c as unknown as CanvasRenderingContext2D,lights);return{marks,lights};}
const px=(x:number)=>Math.round(x*TILE);
it('exact actual reciprocal collar only; future sealed face no glow or lure',()=>{
 const base:Painter=(c,l)=>{c.fillStyle='#abc';c.fillRect(1,2,3,4);l.push({x:2,y:4,r:8,a:.2,color:'#abc',flicker:0});};
 expect(mirrorRoadLinked(road,chime)).toBe(true);
 expect(rimMirrorRoadArchitecture(makeLakeChime(true,true,false),road,chime,base)).toBe(base);expect(rimMirrorRoadArchitecture(chime,makeRimMirrorRoad(false),chime,base)).toBe(base);
 const shot=cap(rimMirrorRoadArchitecture(chime,road,chime,base));expect(shot.marks.slice(0,1)).toEqual(cap(base).marks);expect(shot.lights).toEqual(cap(base).lights);
 const local=cap(rimMirrorRoadArchitecture(road,road,chime));expect(local.lights).toEqual([]);expect(road.rows[0]?.slice(L.roof[0],L.roof[1]+1)).toBe('####');
 expect(road.rows.slice(L.cache[1],L.cache[2]+1).every(s=>s[0]==='#')).toBe(true);
});
it('three actual roof mineral facets end at actual air pocket, not fake oxygen',()=>{
 const marks=cap(rimMirrorRoadArchitecture(road,road,chime)).marks;
 for(const [i,[x,y]] of L.glints.entries()){
  expect(road.rows[y]?.[x]).toBe('#');expect(road.rows[y+1]?.[x]).toBe(i===2?'.':'~');
  expect(marks.some(m=>m.col==='#c5dfd5'&&m.x>=px(x)&&m.x+m.w<px(x+1)&&m.y>=px(y+1)-2&&m.y<px(y+1)+2)).toBe(true);
 }
 expect(marks.filter(m=>m.col==='#c5dfd5')).toHaveLength(6);
 expect(road.rows[L.pocketShelf[2]]?.slice(L.pocketShelf[0],L.pocketShelf[1]+1)).toBe('####');
 expect(marks.some(m=>m.col==='#a8825a'&&m.x>=px(38)&&m.x<px(39)&&m.y===px(22))).toBe(true);
});
it('actual signed flow moves dry lever and wet follower in real current volume, independent of particles',()=>{
 const x=px(32.5),y=px(24)-29,frame=(f:number)=>cap(c=>mirrorRoadCurrentFrame(c,x,y,f,4.6)).marks;
 const a=frame(-4.6),b=frame(4.6),z=frame(0);expect(a).toEqual(frame(-4.6));expect(a).not.toEqual(b);expect(a).not.toEqual(z);expect(b).not.toEqual(z);
 expect(a.some(m=>m.col==='#587b78'&&m.x<x-10&&m.y<px(24))).toBe(true);expect(b.some(m=>m.col==='#587b78'&&m.x>x+8&&m.y<px(24))).toBe(true);
 for(const marks of [a,b,z]){const wet=marks.filter(m=>m.y>=px(25));expect(wet.length).toBeGreaterThan(0);expect(wet.every(m=>road.rows[Math.floor(m.y/TILE)]?.[Math.floor(m.x/TILE)]==='~'&&m.x>=px(L.current[0])&&m.x+m.w<=px(L.current[0]+L.current[2])&&m.y+m.h<=px(L.current[1]+L.current[3]))).toBe(true);}
});
it('actual dry shelf plaque and earned trace only genuine proof',()=>{
 const [tx,ty]=L.read,x=px(tx+.5),f=px(ty+1);expect(road.rows[ty+1]?.[tx]).toBe('#');expect(cap(c=>mirrorRoadTraceFrame(c,x,f,false)).marks).toEqual([]);
 expect(cap(rimMirrorRoadArchitecture(road,road,chime)).marks.some(m=>m.col==='#75847a'&&m.x===x-11&&m.y===f-26)).toBe(true);
 const marks=cap(c=>mirrorRoadTraceFrame(c,x,f,true)).marks;expect(marks.length).toBeGreaterThan(5);expect(marks.every(m=>m.x>=x-15&&m.x+m.w<=x+16&&m.y>=f-30&&m.y+m.h<=f-5)).toBe(true);
});
it('old Chime tubes and receiver identical; restore old vista only actual clipped linked air',()=>{
 const old=makeLakeChime(true,true),neighbors={bird:makeBird(true,true,true),horn:makeLakeHorn(true,true,true,true)};
 const a=lakeChimeArchitecture(old,old,neighbors),b=lakeChimeArchitecture(chime,chime,neighbors);
 const before=cap(a),middle=cap(b),linked=cap(rimMirrorRoadArchitecture(chime,road,chime,b));
 expect(middle.marks.filter(m=>m.x>=px(20))).toEqual(before.marks.filter(m=>m.x>=px(20)));
 expect(linked.marks.slice(0,middle.marks.length)).toEqual(middle.marks);
 const colors=['#284c57','#365d60','#477c82','#779b98'];const restore=linked.marks.slice(middle.marks.length).filter(m=>colors.includes(m.col));
 expect(restore.length).toBeGreaterThan(50);expect(restore.every(m=>chime.rows[Math.floor(m.y/TILE)]?.[Math.floor(m.x/TILE)]==='.')).toBe(true);
 const raster=(ms:Mark[])=>{const grid=new Map<string,string>();for(const m of ms)for(let y=m.y;y<m.y+m.h;y++)for(let x=m.x;x<m.x+m.w;x++)if(x>=px(6)&&x<px(13)&&y<px(11)&&y>=px(7))grid.set(x+','+y,m.col);return [...grid.entries()].sort();};
 expect(raster(restore)).toEqual(raster(before.marks.filter(m=>colors.includes(m.col))));expect(rimMirrorRoadArchitecture(old,road,old,a)).toBe(a);
});
