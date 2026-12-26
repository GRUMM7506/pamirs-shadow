import {expect,it} from 'vitest';
import {TILE} from '../src/config';
import {rimRiverRoadArchitecture} from '../src/gfx/expedition-tugai-river-road';
import {tugaiMoorArchitecture} from '../src/gfx/expedition-tugai-moor';
import {riverRoadTraceFrame} from '../src/gfx/tugai-river-road';
import {makeTugaiMoor} from '../src/world/expedition-tugai-moor';
import {makeTugaiCotton} from '../src/world/expedition-tugai-cotton';
import {makeRimRiverRoad} from '../src/world/expedition-rim-river-road';
import {RIM_RIVER_ROAD_LAYOUT as L} from '../src/world/river-rim-road-route';
import {riverRoadLinked} from '../src/story/expedition-river-road-route';
import type {SceneGlow} from '../src/gfx/scenery';
type C=CanvasRenderingContext2D;type Painter=(c:C,l:SceneGlow[])=>void;
type Mark={col:string,x:number,y:number,w:number,h:number};
function cap(f:Painter|undefined){const marks:Mark[]=[],lights:SceneGlow[]=[];const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push({col:c.fillStyle,x,y,w,h});}};f?.(c as unknown as C,lights);return{marks,lights};}
const p=(n:number)=>Math.round(n*TILE),road=makeRimRiverRoad(true),moor=makeTugaiMoor(true,true,true),old=makeTugaiMoor(true,true),cotton=makeTugaiCotton(true,true,true);
function allTiles(m:Mark,r:typeof road,allowed:string){for(let y=Math.floor(m.y/TILE);y<=Math.floor((m.y+m.h-1)/TILE);y++)for(let x=Math.floor(m.x/TILE);x<=Math.floor((m.x+m.w-1)/TILE);x++)if(!allowed.includes(r.rows[y]?.[x]??'!'))return false;return true;}
it('only exact linked Moor roof collar extends old boat/fare/lookout painter prefix, no art if cold',()=>{
 const base=tugaiMoorArchitecture(moor,moor,cotton,undefined,true),before=cap(base),closed=tugaiMoorArchitecture(old,old,cotton);
 expect(riverRoadLinked(road,moor)).toBe(true);expect(cap(tugaiMoorArchitecture(old,old,cotton,undefined,true))).toEqual(cap(closed));
 expect(rimRiverRoadArchitecture(old,road,old,closed)).toBe(closed);
 expect(rimRiverRoadArchitecture(moor,makeRimRiverRoad(false),moor,base)).toBe(base);
 const after=cap(rimRiverRoadArchitecture(moor,road,moor,base)),delta=after.marks.slice(before.marks.length);
 expect(after.marks.slice(0,before.marks.length)).toEqual(before.marks);expect(after.lights).toEqual(before.lights);
 expect(delta.length).toBeGreaterThan(5);
 expect(delta.every(m=>m.x>=p(L.moor[0])-4&&m.x+m.w<=p(L.moor[1]+1)+4&&m.y>=p(3)-4&&m.y+m.h<=p(10)+8)).toBe(true);
});
it('actual linked-only reed preserves visible old dry pixels under new physical f9 tread; unrelated obstruction still suppresses',()=>{
 const x=p(16.5),v=p(11);
 const reed=(m:Mark)=>m.x>=x-14&&m.x+m.w<=x+15&&m.y>=v-30&&m.y+m.h<=v;
 const cold=cap(tugaiMoorArchitecture(old,old,cotton)),unlinked=cap(tugaiMoorArchitecture(moor,moor,cotton));
 const active=cap(tugaiMoorArchitecture(moor,moor,cotton,undefined,true));
 const oldReed=cold.marks.filter(reed),newReed=active.marks.filter(reed);
 expect(oldReed.length).toBeGreaterThan(40);expect(newReed.length).toBeGreaterThan(40);expect(unlinked.marks.filter(reed)).toEqual([]);
 expect(active.marks.filter(m=>!reed(m))).toEqual(cold.marks.filter(m=>!reed(m)));expect(active.lights).toEqual(cold.lights);
 const pixels=(marks:Mark[])=>marks.flatMap(m=>{const a:string[]=[];for(let y=m.y;y<m.y+m.h;y++)for(let x=m.x;x<m.x+m.w;x++)if(moor.rows[Math.floor(y/TILE)]?.[Math.floor(x/TILE)]==='.')a.push(x+','+y+','+m.col);return a;}).sort();
 expect(pixels(newReed)).toEqual(pixels(oldReed));expect(newReed.every(m=>allTiles(m,moor,'.'))).toBe(true);
 const blocked={...moor,rows:moor.rows.map((r,y)=>y===10?r.slice(0,16)+'#'+r.slice(17):r)};
 expect(cap(tugaiMoorArchitecture(blocked,blocked,cotton,undefined,true)).marks.filter(reed)).toEqual([]);
});
it('two physical roots have organic bark in actual open air/water, tips only below genuine hard root',()=>{
 const s=cap(rimRiverRoadArchitecture(road,road,moor));
 for(const [a,t,b,f] of [L.firstRoot,L.secondRoot]){
  for(let y=t-1;y<=f;y++)expect(road.rows[y]?.slice(a,b+1)).toBe('#'.repeat(b-a+1));
  const fringes=s.marks.filter(m=>m.y>=p(t)&&m.y<p(f+2)+3&&m.x>=p(a)-25&&m.x+m.w<=p(b+1)+25&&['#4b6f5e','#78947a'].includes(m.col));
  expect(fringes.length).toBeGreaterThan(30);expect(fringes.every(m=>allTiles(m,road,'~.'))).toBe(true);
  const tips=fringes.filter(m=>m.y>=p(f+1));expect(tips.length).toBeGreaterThan(10);expect(tips.every(m=>allTiles(m,road,'~'))).toBe(true);
 }
 expect(s.lights).toEqual([]);
 const [a,t,b,f]=L.firstRoot,damaged={...road,rows:road.rows.map((r,y)=>y===t?r.slice(0,a)+'.'+r.slice(a+1):r)};
 const shot=cap(rimRiverRoadArchitecture(damaged,damaged,moor));
 const center=p((a+b+1)/2);expect(shot.marks.some(m=>m.col==='#78947a'&&m.x>=center-6&&m.x<=center+7&&m.y>=p(f+1)&&m.y<=p(f+1)+12)).toBe(false);
});
it('actual air pocket and far surface have small real waterline glints on dry side, never fake bubble glow',()=>{
 const s=cap(rimRiverRoadArchitecture(road,road,moor));const glints=s.marks.filter(m=>m.col==='#a5c6b5');
 for(const [a,t,b,y] of [L.pocket,L.surface]){
  for(let j=t;j<=y;j++)expect(road.rows[j]?.slice(a,b+1)).toBe('.'.repeat(b-a+1));
  expect(road.rows[y+1]?.slice(a,b+1)).toBe('~'.repeat(b-a+1));
  const local=glints.filter(m=>m.x>=p(a)&&m.x+m.w<=p(b+1));expect(local).toHaveLength(b-a+1);
  expect(local.every(m=>m.y===p(y+1)-1&&m.h===1&&allTiles(m,road,'.'))).toBe(true);
 }
 expect(s.lights).toEqual([]);
 const [a,t,b]=L.pocket,blocked={...road,rows:road.rows.map((r,y)=>y===t?r.slice(0,a)+ '~'+r.slice(a+1):r)};
 const out=cap(rimRiverRoadArchitecture(blocked,blocked,moor));
 expect(out.marks.some(m=>m.col==='#a5c6b5'&&m.x>=p(a)&&m.x<p(b+1))).toBe(false);
});
it('submerged ford sediment stays at actual wet hard bed; readable native Current retained, no extra direction marks',()=>{
 const s=cap(rimRiverRoadArchitecture(road,road,moor)),[a,,b,f]=L.water;
 const pebbles=s.marks.filter(m=>m.col==='#9d9975');
 expect(pebbles.length).toBeGreaterThan(8);expect(pebbles.every(m=>m.y===p(f+1)-3&&m.x>=p(a)&&m.x+m.w<=p(b+1)&&allTiles(m,road,'~'))).toBe(true);
 const current=road.ents?.filter(e=>e.type==='current');expect(current).toHaveLength(1);
 expect(current?.[0]).toMatchObject({x:L.current[0],y:L.current[1],w:L.current[2],h:L.current[3],flow:L.flow,readable:true});
 expect(road.rows[L.end[2]]?.slice(L.end[0],L.end[1]+1)).toBe('####');expect(road.rows.slice(L.cache[1],L.cache[2]+1).every(r=>r[L.cache[0]]==='#')).toBe(true);
});
it('actual upper reed canopy and far dry ladder/read plaque supported, no invented bridges',()=>{
 const s=cap(rimRiverRoadArchitecture(road,road,moor)),v=p(L.upper[2]),x=p(21.5),u=p(33.5);
 for(const xx of [x,u])expect(s.marks.some(m=>m.col==='#34493b'&&m.x===xx-4&&m.y===v-59&&m.y+m.h===v)).toBe(true);
 expect(road.rows[L.upper[2]]?.slice(21,34)).toBe('#############');
 for(const f of L.ladderTreads)expect(road.rows[f]?.slice(L.ladder[0],L.ladder[1]+1)).toBe('====');
 const [tx,ty]=L.read,q=p(tx+.5),floor=p(ty+1);
 expect(road.rows[ty+1]?.[tx]).toBe('#');expect(s.marks.some(m=>m.col==='#675941'&&m.x===q-14&&m.y===floor-36&&m.w===29)).toBe(true);
 expect(s.lights).toEqual([]);
 const damaged={...road,rows:road.rows.map((r,y)=>y===L.upper[2]?r.slice(0,21)+'.'+r.slice(22):r)};
 expect(cap(rimRiverRoadArchitecture(damaged,damaged,moor)).marks.some(m=>m.col==='#34493b'&&m.x===x-4&&m.y===v-59&&m.y+m.h===v)).toBe(false);
});
it('local trace only after actual two wet root and air witness, no static answer mark',()=>{
 const [tx,ty]=L.read,x=p(tx+.5),v=p(ty+1);
 expect(cap(c=>riverRoadTraceFrame(c,x,v,false))).toEqual({marks:[],lights:[]});
 const on=cap(c=>riverRoadTraceFrame(c,x,v,true));expect(on).toEqual(cap(c=>riverRoadTraceFrame(c,x,v,true)));
 expect(on.marks.length).toBeGreaterThan(10);expect(on.lights).toEqual([]);
 expect(on.marks.every(m=>m.x>=x-12&&m.x+m.w<=x+13&&m.y>=v-31&&m.y+m.h<=v-15)).toBe(true);
});
