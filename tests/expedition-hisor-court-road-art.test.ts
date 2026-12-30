import {expect,it} from 'vitest';
import {TILE} from '../src/config';
import {rimCourtRoadArchitecture} from '../src/gfx/expedition-hisor-court-road';
import {hisorArchitecture} from '../src/gfx/hisor-architecture';
import {courtRoadBraceFrame} from '../src/gfx/hisor-court-road';
import {makeHisorWatchChange} from '../src/world/expedition-hisor-watch-change';
import {makeRimCourtRoad} from '../src/world/expedition-rim-court-road';
import {RIM_COURT_ROAD_LAYOUT as L} from '../src/world/court-rim-road-route';
import {courtRoadLinked} from '../src/story/expedition-court-road-route';
import type {SceneGlow} from '../src/gfx/scenery';
type C=CanvasRenderingContext2D;type Painter=(c:C,l:SceneGlow[])=>void;
type Mark={col:string,x:number,y:number,w:number,h:number};
function cap(f:Painter|undefined){const marks:Mark[]=[],lights:SceneGlow[]=[];const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push({col:c.fillStyle,x,y,w,h});}};f?.(c as unknown as C,lights);return{marks,lights};}
const p=(n:number)=>Math.round(n*TILE);
const road=makeRimCourtRoad(true),watch=makeHisorWatchChange(true,true,true),old=makeHisorWatchChange(true,true);
it('actual reciprocal roof collar extends old native Watch artwork prefix; closed and malformed room never shows it',()=>{
 const base=hisorArchitecture(old.id),before=cap(base),oldArt=cap(hisorArchitecture(watch.id));expect(before).toEqual(oldArt);
 expect(courtRoadLinked(road,watch)).toBe(true);
 expect(rimCourtRoadArchitecture(old,road,old,base)).toBe(base);
 expect(rimCourtRoadArchitecture(watch,makeRimCourtRoad(false),watch,base)).toBe(base);
 const next=cap(rimCourtRoadArchitecture(watch,road,watch,base));
 const delta=next.marks.slice(before.marks.length);
 expect(next.marks.slice(0,before.marks.length)).toEqual(before.marks);expect(next.lights).toEqual(before.lights);
 const [a,b]=L.watch;expect(delta.length).toBeGreaterThan(5);
 expect(delta.every(m=>m.x>=p(a)-2&&m.x+m.w<=p(b+1)+4&&m.y>=p(3)-2&&m.y+m.h<=p(12))).toBe(true);
 expect(watch.ents?.find(e=>e.type==='watchRelief')).toEqual(old.ents?.find(e=>e.type==='watchRelief'));
});
it('exact two real anchors each physically fastened to authored stone roof, different wear cuffs, no duplicate glow',()=>{
 const s=cap(rimCourtRoadArchitecture(road,road,watch));
 expect(road.ents?.filter(e=>e.type==='anchor').map(e=>[e.x,e.y])).toEqual([L.first,L.second]);
 for(const [point,roof,second] of [[L.first,L.firstRoof,false],[L.second,L.secondRoof,true]] as const){
  const [tx,ty]=point,[rx,ry]=roof,x=p(tx+.5),top=p(ry+1),end=p(ty+.5)-4;
  expect(rx).toBe(tx);expect(road.rows[ry]?.[tx]).toBe('#');expect(road.rows.slice(ry+1,ty+1).every(r=>r[tx]==='.')).toBe(true);
  expect(s.marks.some(m=>m.col==='#735048'&&m.x===x-9&&m.y===top-1&&m.w===19)).toBe(true);
  expect(s.marks.some(m=>m.col===(second?'#526c66':'#915d50')&&m.x===x-4&&m.y===end-10&&m.w===9)).toBe(true);
 }
 expect(s.lights).toEqual([]);
});
it('invalid actual anchor roof suppresses its custom mount; closed future boundaries remain raw stone',()=>{
 const [tx,ry]=L.firstRoof,x=p(tx+.5),top=p(ry+1),blocked={...road,rows:road.rows.map((row,y)=>y===ry?row.slice(0,tx)+'.'+row.slice(tx+1):row)};
 const out=cap(rimCourtRoadArchitecture(blocked,blocked,watch));
 expect(out.marks.some(m=>m.col==='#735048'&&m.x===x-9&&m.y===top-1&&m.w===19)).toBe(false);
 expect(road.rows[L.end[2]]?.slice(L.end[0],L.end[1]+1)).toBe('####');
 expect(road.rows.slice(L.cache[1],L.cache[2]+1).every(r=>r[L.cache[0]]==='#')).toBe(true);
 expect(out.lights).toEqual([]);
});
it('broad genuine middle rest is supported by actual lower stone, relief slits are backed brick and never doors',()=>{
 const s=cap(rimCourtRoadArchitecture(road,road,watch)),[a,b,f]=L.middle,v=p(f),bed=p(L.catch[2]);
 expect(road.rows[f]?.slice(a,b+1)).toBe('#'.repeat(b-a+1));
 for(const tx of [a,b]){
  const x=p(tx+.5);expect(road.rows[L.catch[2]]?.[tx]).toBe('#');
  expect(s.marks.some(m=>m.col==='#402931'&&m.x===x-5&&m.y===p(f+1)&&m.y+m.h===bed)).toBe(true);
 }
 for(const tx of [a+2,b-2]){
  const x=p(tx+.5),y=v-38;
  expect(s.marks.some(m=>m.col==='#64433f'&&m.x===x-2&&m.y===y+11&&m.w===5&&m.h===15)).toBe(true);
 }
 expect(s.lights).toEqual([]);
});
it('actual upper garden vista is recessed in dry air, no fake future exit or bright indicator',()=>{
 const s=cap(rimCourtRoadArchitecture(road,road,watch)),[a,b,f]=L.upper;
 const view=s.marks.filter(m=>['#735962','#baa196','#57414b','#475451'].includes(m.col));
 expect(view.length).toBeGreaterThan(100);
 expect(view.every(m=>m.x>=p(a)&&m.x+m.w<=p(b+1)&&m.y<p(f)&&road.rows[Math.floor(m.y/TILE)]?.[Math.floor(m.x/TILE)]==='.')).toBe(true);expect(s.lights).toEqual([]);
});
it('actual earned brace testimony only, local unchanged unearned stand',()=>{
 const [tx,ty]=L.read,x=p(tx+.5),v=p(ty+1);
 expect(road.rows[ty+1]?.[tx]).toBe('#');expect(cap(c=>courtRoadBraceFrame(c,x,v,false))).toEqual({marks:[],lights:[]});
 const earned=cap(c=>courtRoadBraceFrame(c,x,v,true));expect(earned).toEqual(cap(c=>courtRoadBraceFrame(c,x,v,true)));
 expect(earned.marks.length).toBeGreaterThan(8);expect(earned.lights).toEqual([]);
 expect(earned.marks.every(m=>m.x>=x-12&&m.x+m.w<=x+13&&m.y>=v-34&&m.y+m.h<=v-15)).toBe(true);
});
