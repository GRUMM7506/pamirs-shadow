import {expect,it} from 'vitest';
import {TILE} from '../src/config';
import {rimCourtEndArchitecture} from '../src/gfx/expedition-hisor-court-end';
import {rimCourtRoadArchitecture} from '../src/gfx/expedition-hisor-court-road';
import {courtEndMirrorFrame,courtEndRayFrame,courtEndSignFrame,courtEndCharmFrame,courtEndCharmIcon} from '../src/gfx/hisor-court-end';
import {makeRimCourtEnd} from '../src/world/expedition-rim-court-end';
import {makeRimCourtRoad} from '../src/world/expedition-rim-court-road';
import {makeHisorWatchChange} from '../src/world/expedition-hisor-watch-change';
import {RIM_COURT_END_LAYOUT as L} from '../src/world/court-rim-end-route';
import {courtEndLinked} from '../src/story/expedition-court-end-route';
import type {SceneGlow} from '../src/gfx/scenery';
type C=CanvasRenderingContext2D;type Painter=(c:C,l:SceneGlow[])=>void;
type Mark={col:string,x:number,y:number,w:number,h:number};
function cap(f:Painter|undefined){const marks:Mark[]=[],lights:SceneGlow[]=[];const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push({col:c.fillStyle,x,y,w,h});}};f?.(c as unknown as C,lights);return{marks,lights};}
const p=(n:number)=>Math.round(n*TILE),end=makeRimCourtEnd(true),road=makeRimCourtRoad(true,true),old=makeRimCourtRoad(true),watch=makeHisorWatchChange(true,true,true);
const viewCols=['#735962','#baa196','#57414b','#475451'];
const oldView=(r:typeof road,linked=false)=>cap(rimCourtRoadArchitecture(r,r,watch,undefined,linked));
function visiblePixels(marks:Mark[],r:typeof road){
 const out:string[]=[];
 for(const m of marks)for(let y=m.y;y<m.y+m.h;y++)for(let x=m.x;x<m.x+m.w;x++)if(r.rows[Math.floor(y/TILE)]?.[Math.floor(x/TILE)]==='.')out.push(x+','+y+','+m.col);
 return out.sort();
}
it('actual new roof collar only extends linked Road base, previous layout exactly identical by default when cold',()=>{
 expect(courtEndLinked(end,road)).toBe(true);expect(oldView(old,true)).toEqual(oldView(old));
 const base=rimCourtRoadArchitecture(road,road,watch,undefined,true),before=cap(base);
 expect(rimCourtEndArchitecture(old,end,old,base)).toBe(base);
 expect(rimCourtEndArchitecture(road,makeRimCourtEnd(false),road,base)).toBe(base);
 const after=cap(rimCourtEndArchitecture(road,end,road,base)),delta=after.marks.slice(before.marks.length);
 expect(after.marks.slice(0,before.marks.length)).toEqual(before.marks);expect(after.lights).toEqual(before.lights);
 expect(delta.length).toBeGreaterThan(5);
 expect(delta.every(m=>m.x>=p(L.road[0])-4&&m.x+m.w<=p(L.road[1]+1)+4&&m.y>=p(1)&&m.y+m.h<=p(10)+4)).toBe(true);
});
it('linked-only prior garden vista retains old visible pixels exactly under real new treads; unrelated obstruction still suppresses',()=>{
 const cold=oldView(old),unlinked=oldView(road),linked=oldView(road,true);
 const oldVista=cold.marks.filter(m=>viewCols.includes(m.col)),newVista=linked.marks.filter(m=>viewCols.includes(m.col));
 expect(oldVista.length).toBeGreaterThan(100);expect(unlinked.marks.filter(m=>viewCols.includes(m.col))).toEqual([]);
 expect(newVista.length).toBeGreaterThan(100);expect(visiblePixels(newVista,road)).toEqual(visiblePixels(oldVista,road));
 const rawCount=newVista.reduce((n,m)=>n+m.w*m.h,0);expect(rawCount).toBe(visiblePixels(newVista,road).length);
 const [tx,ty]=[45,7],changed={...road,rows:road.rows.map((r,y)=>y===ty?r.slice(0,tx)+'#'+r.slice(tx+1):r)};
 expect(oldView(changed,true).marks.filter(m=>viewCols.includes(m.col))).toEqual([]);
});
it('actual optical mirror and one native anchor supported by genuine hard roof, source aperture physical stone backed',()=>{
 const s=cap(rimCourtEndArchitecture(end,end,road)),[tx,ty]=L.ring,[rx,ry]=L.ringRoof,[mx,my]=L.mirror;
 const x=p(tx+.5),top=p(ry+1),y=p(my+.5);
 expect(tx).toBe(rx);expect(tx).toBe(mx);expect(end.rows[ry]?.[tx]).toBe('#');
 expect(end.rows.slice(ry+1,ty+1).every(r=>r[tx]==='.')).toBe(true);
 expect(end.ents?.filter(e=>e.type==='anchor').map(e=>[e.x,e.y])).toEqual([L.ring]);
 expect(s.marks.some(m=>m.col==='#735048'&&m.x===x-10&&m.y===top-1&&m.w===21)).toBe(true);
 expect(s.marks.some(m=>m.col==='#aa815e'&&m.x===x+13-2&&m.y===y-2&&m.w===5)).toBe(true);
 const [sx,sy]=L.source;expect(end.rows[sy]?.[sx-1]).toBe('#');expect(s.marks.some(m=>m.col==='#aa815e'&&m.x===p(sx)+4&&m.y===p(sy+.5)-5&&m.w===3)).toBe(true);
 expect(s.lights).toEqual([]);
});
it('actual mirror tangent rotates fixed axle; real reflected ray and sign never drawn before genuine reveal',()=>{
 const x=200,y=150,a=cap(c=>courtEndMirrorFrame(c,x,y,0)),b=cap(c=>courtEndMirrorFrame(c,x,y,Math.PI/2));
 expect(a).toEqual(cap(c=>courtEndMirrorFrame(c,x,y,0)));expect(a).not.toEqual(b);
 expect(a.marks.some(m=>m.x<x-10)).toBe(true);expect(a.marks.every(m=>m.y>=y-5&&m.y+m.h<=y+6)).toBe(true);
 expect(b.marks.some(m=>m.y<y-10)).toBe(true);expect(b.marks.every(m=>m.x>=x-5&&m.x+m.w<=x+6)).toBe(true);
 const points=[p(L.source[0]+.5),p(L.source[1]+.5),p(L.mirror[0]+.5),p(L.mirror[1]+.5),p(L.glyph[0]+.5),p(L.glyph[1]+.5)] as const;
 const off=cap(c=>courtEndRayFrame(c,...points,false)),on=cap(c=>courtEndRayFrame(c,...points,true));
 expect(off).toEqual({marks:[],lights:[]});expect(on.marks.length).toBeGreaterThan(100);
 expect(on.marks.every(m=>m.w===1&&m.h===1&&end.rows[Math.floor(m.y/TILE)]?.[Math.floor(m.x/TILE)]==='.')).toBe(true);
 expect(cap(c=>courtEndSignFrame(c,x,y,false))).toEqual({marks:[],lights:[]});expect(cap(c=>courtEndSignFrame(c,x,y,true)).marks.length).toBeGreaterThan(10);
 expect(a.lights).toEqual([]);expect(b.lights).toEqual([]);expect(on.lights).toEqual([]);
});
it('actual broad receiving balcony grounded, blank sign and supported chest do not statically reveal the charm',()=>{
 const s=cap(rimCourtEndArchitecture(end,end,road)),[a,b,f]=L.ledge,bed=p(L.catch[2]);
 for(const tx of [a,b]){
  const x=p(tx+.5);expect(end.rows[f]?.[tx]).toBe('#');expect(end.rows[L.catch[2]]?.[tx]).toBe('#');
  expect(s.marks.some(m=>m.col==='#402931'&&m.x===x-5&&m.y===p(f+1)&&m.y+m.h===bed)).toBe(true);
 }
 const [tx,ty]=L.claim,x=p(tx+.5),v=p(ty+1),[gx,gy]=L.glyph;
 expect(s.marks.some(m=>m.col==='#694741'&&m.x===x-16&&m.y===v-17&&m.w===33)).toBe(true);
 expect(s.marks.some(m=>m.col==='#735048'&&m.x===p(gx+.5)-8&&m.y===p(gy+.5)-7&&m.w===17)).toBe(true);
 expect(s.marks.some(m=>m.col==='#797e68'||m.col==='#e6c49a')).toBe(false);expect(s.lights).toEqual([]);
});
it('copper disk visual is distinct and only available unclaimed; reusable small icon deterministic',()=>{
 const x=300,v=210,off=cap(c=>courtEndCharmFrame(c,x,v,false,false)),paid=cap(c=>courtEndCharmFrame(c,x,v,true,true)),on=cap(c=>courtEndCharmFrame(c,x,v,true,false)),icon=cap(c=>courtEndCharmIcon(c,x,v-23));
 expect(off).toEqual({marks:[],lights:[]});expect(paid).toEqual(off);expect(on.marks.slice(-icon.marks.length)).toEqual(icon.marks);
 expect(icon).toEqual(cap(c=>courtEndCharmIcon(c,x,v-23)));expect(icon.marks.some(m=>m.col==='#797e68')).toBe(true);
 expect(icon.marks.every(m=>m.x>=x-8&&m.x+m.w<=x+9&&m.y>=v-32&&m.y+m.h<=v-14)).toBe(true);
 expect(on.lights).toEqual([]);expect(icon.lights).toEqual([]);
});
