import {expect,it} from 'vitest';
import {TILE} from '../src/config';
import {rimCourtCacheArchitecture} from '../src/gfx/expedition-hisor-court-cache';
import {rimCourtRoadArchitecture} from '../src/gfx/expedition-hisor-court-road';
import {rimCourtEndArchitecture} from '../src/gfx/expedition-hisor-court-end';
import {courtCacheRivetFrame,courtCacheReceiptFrame,courtCacheRockFrame} from '../src/gfx/hisor-court-cache';
import {makeRimCourtCache} from '../src/world/expedition-rim-court-cache';
import {makeRimCourtRoad} from '../src/world/expedition-rim-court-road';
import {makeRimCourtEnd} from '../src/world/expedition-rim-court-end';
import {makeHisorWatchChange} from '../src/world/expedition-hisor-watch-change';
import {RIM_COURT_CACHE_LAYOUT as L} from '../src/world/court-rim-cache-route';
import {courtCacheLinked} from '../src/story/expedition-court-cache-route';
import type {SceneGlow} from '../src/gfx/scenery';
type C=CanvasRenderingContext2D;type Painter=(c:C,l:SceneGlow[])=>void;
type Mark={col:string,x:number,y:number,w:number,h:number};
function cap(f:Painter|undefined){const marks:Mark[]=[],lights:SceneGlow[]=[];const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push({col:c.fillStyle,x,y,w,h});}};f?.(c as unknown as C,lights);return{marks,lights};}
const p=(n:number)=>Math.round(n*TILE);
const cache=makeRimCourtCache(true),road=makeRimCourtRoad(true,true,true),old=makeRimCourtRoad(true,true),end=makeRimCourtEnd(true),watch=makeHisorWatchChange(true,true,true);
const base=(r:typeof road)=>rimCourtEndArchitecture(r,end,r,rimCourtRoadArchitecture(r,r,watch,undefined,true));
it('exact linked west cove alone extends unchanged old two-ring Road and garden mirror base; cold or malformed never adds art',()=>{
 const before=cap(base(road)),oldShot=cap(base(old));expect(courtCacheLinked(cache,road)).toBe(true);expect(before).toEqual(oldShot);
 const oldBase=base(old);expect(rimCourtCacheArchitecture(old,cache,old,oldBase)).toBe(oldBase);
 const b=base(road);expect(rimCourtCacheArchitecture(road,makeRimCourtCache(false),road,b)).toBe(b);
 const out=cap(rimCourtCacheArchitecture(road,cache,road,b));expect(out.marks.slice(0,before.marks.length)).toEqual(before.marks);expect(out.lights).toEqual(before.lights);
 const delta=out.marks.slice(before.marks.length);expect(delta.length).toBeGreaterThan(5);
 expect(delta.every(m=>m.x>=p(0)&&m.x+m.w<=p(7)&&m.y>=p(2)-3&&m.y+m.h<=p(8))).toBe(true);
 expect(cap(rimCourtCacheArchitecture(end,cache,road,rimCourtEndArchitecture(end,end,road)))).toEqual(cap(rimCourtEndArchitecture(end,end,old)));
});
it('the native third anchor and tiny rivet fixture are physically backed by real masonry, no extra ring or glow',()=>{
 const s=cap(rimCourtCacheArchitecture(road,cache,road)),[tx,ty]=L.ring,[rx,ry]=L.ringRoof;
 const x=p(tx+.5),top=p(ry+1);
 expect(tx).toBe(rx);expect(road.rows[ry]?.[tx]).toBe('#');expect(road.rows.slice(ry+1,ty+1).every(r=>r[tx]==='.')).toBe(true);
 expect(road.ents?.filter(e=>e.type==='anchor')).toHaveLength(3);expect(road.ents?.filter(e=>e.type==='anchor'&&e.x===tx&&e.y===ty)).toHaveLength(1);
 expect(s.marks.some(m=>m.col==='#735048'&&m.x===x-8&&m.y===top-1&&m.w===17)).toBe(true);
 const [sx,sy]=L.rivet,[bx,by]=L.rivetBack;expect(road.rows[by]?.[bx]).toBe('#');expect(road.rows[sy]?.[sx]).toBe('.');
 expect(s.marks.some(m=>m.col==='#915d50'&&m.x===p(bx+1)&&m.y===p(sy+.5)-2&&m.w===8)).toBe(true);expect(s.lights).toEqual([]);
 const broken={...road,rows:road.rows.map((r,y)=>y===ry?r.slice(0,tx)+'.'+r.slice(tx+1):r)};
 expect(cap(rimCourtCacheArchitecture(broken,cache,broken)).marks.some(m=>m.col==='#735048'&&m.x===x-8&&m.y===top-1&&m.w===17)).toBe(false);
});
it('single subtle old copper rivet stays unlit and only actual sanctioned state adds small local edges',()=>{
 const x=100,y=60,cold=cap(c=>courtCacheRivetFrame(c,x,y,false,false)),lit=cap(c=>courtCacheRivetFrame(c,x,y,true,false)),earned=cap(c=>courtCacheRivetFrame(c,x,y,false,true));
 expect(cold).toEqual(cap(c=>courtCacheRivetFrame(c,x,y,false,false)));expect(cold.marks).toHaveLength(4);
 expect(cold.marks.filter(m=>m.col==='#e4ba8d')).toEqual([{col:'#e4ba8d',x:x-1,y:y-2,w:2,h:1}]);
 expect(lit.marks.slice(0,4)).toEqual(cold.marks);expect(earned.marks.slice(0,4)).toEqual(cold.marks);
 expect(lit).not.toEqual(cold);expect(earned).not.toEqual(cold);
 for(const s of [cold,lit,earned]){expect(s.lights).toEqual([]);expect(s.marks.every(m=>m.x>=x-3&&m.x+m.w<=x+4&&m.y>=y-3&&m.y+m.h<=y+4)).toBe(true);}
});
it('closed secret native gate stone cap exact 16×80 dark adobe, no glowing outline or fake marker',()=>{
 const x=120,y=40,s=cap(c=>courtCacheRockFrame(c,x,y));expect(s).toEqual(cap(c=>courtCacheRockFrame(c,x,y)));
 expect(s.marks[0]).toEqual({col:'#2e1416',x,y,w:16,h:80});expect(s.lights).toEqual([]);
 expect(s.marks.every(m=>m.x>=x&&m.x+m.w<=x+16&&m.y>=y&&m.y+m.h<=y+80)).toBe(true);
 expect(s.marks.every(m=>['#2e1416','#48201e','#663028','#311719','#522622','#291517'].includes(m.col))).toBe(true);
});
it('actual secret worktable, tool rack and repaired brick stack are grounded on real hard terraces; mutation removes local ungrounded rack',()=>{
 const s=cap(rimCourtCacheArchitecture(cache,cache,road)),[tx,ty]=L.claim,x=p(tx+.5),v=p(ty+1),[nx,ny]=L.note,n=p(nx+.5);
 expect(cache.secret).toBe(true);expect(cache.rows[ty+1]?.slice(tx-1,tx+2)).toBe('###');
 expect(s.marks.some(m=>m.col==='#694741'&&m.x===x-22&&m.y===v-17&&m.w===45)).toBe(true);
 expect(cache.rows[ny+1]?.slice(nx-2,nx+3)).toBe('#####');
 expect(s.marks.some(m=>m.col==='#694741'&&m.x===n-27&&m.y===p(ny+1)-39&&m.w===55)).toBe(true);
 const [,a,f]=L.westBank,u=p(a-4+.5);
 expect(cache.rows[f]?.slice(a-6,a-1)).toBe('#####');
 expect(s.marks.some(m=>m.col==='#694741'&&m.x===u-24&&m.y===p(f)-3&&m.w===49)).toBe(true);
 const damaged={...cache,rows:cache.rows.map((r,y)=>y===ny+1?r.slice(0,nx)+'.'+r.slice(nx+1):r)};
 expect(cap(rimCourtCacheArchitecture(damaged,damaged,road)).marks.some(m=>m.col==='#694741'&&m.x===n-27&&m.y===p(ny+1)-39&&m.w===55)).toBe(false);
 expect(s.lights).toEqual([]);
});
it('receipt only on actual authorized claim; paid retains archival folded leaf rather than repeated reward',()=>{
 const x=300,v=210,none=cap(c=>courtCacheReceiptFrame(c,x,v,false,false)),available=cap(c=>courtCacheReceiptFrame(c,x,v,true,false)),claimed=cap(c=>courtCacheReceiptFrame(c,x,v,false,true));
 expect(none).toEqual({marks:[],lights:[]});expect(available).not.toEqual(claimed);
 expect(cap(c=>courtCacheReceiptFrame(c,x,v,true,true))).toEqual(claimed);
 expect(available.marks.some(m=>m.col==='#e0c9a5')).toBe(true);expect(claimed.marks.every(m=>m.col!=='#e0c9a5')).toBe(true);
 for(const s of [available,claimed]){expect(s.lights).toEqual([]);expect(s.marks.every(m=>m.x>=x-12&&m.x+m.w<=x+12&&m.y>=v-25&&m.y+m.h<=v-6)).toBe(true);}
});
