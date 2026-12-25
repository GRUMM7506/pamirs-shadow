import {expect,it} from 'vitest';
import {TILE} from '../src/config';
import {rimRidgeEndArchitecture} from '../src/gfx/expedition-varzob-ridge-end';
import {rimRidgeArchitecture} from '../src/gfx/expedition-varzob-ridge';
import {ridgeCapricornFrame,ridgeChargeCueFrame,ridgeBeltFrame,type RidgeCapricornPhase} from '../src/gfx/varzob-ridge-capricorn';
import {ridgeApproachFrame} from '../src/gfx/varzob-ridge-road';
import {makeRimRidgeEnd} from '../src/world/expedition-rim-ridge-end';
import {makeRimRidgeRoad} from '../src/world/expedition-rim-ridge-road';
import {makeAvalancheRibs} from '../src/world/expedition-avalanche-ribs';
import {RIM_RIDGE_END_LAYOUT as L} from '../src/world/ridge-end-route';
import {RIM_RIDGE_LAYOUT as R} from '../src/world/ridge-route';
import {ridgeEndLinked} from '../src/story/expedition-ridge-end-route';
import type {SceneGlow} from '../src/gfx/scenery';
type Mark={col:string,x:number,y:number,w:number,h:number};type Painter=(c:CanvasRenderingContext2D,l:SceneGlow[])=>void;
function cap(f:Painter|undefined){const marks:Mark[]=[],lights:SceneGlow[]=[];const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push({col:c.fillStyle,x,y,w,h});}};f?.(c as unknown as CanvasRenderingContext2D,lights);return{marks,lights};}
const end=makeRimRidgeEnd(true),road=makeRimRidgeRoad(true,true),old=makeRimRidgeRoad(true,false),ribs=makeAvalancheRibs(true,true,true,true,true);
const p=(n:number)=>Math.round(n*TILE);
it('exact actual pair, old Road art identical prefix and f5 collar keeps old full plaque readable',()=>{
 expect(ridgeEndLinked(end,road)).toBe(true);const a=rimRidgeArchitecture(old,old,ribs),b=rimRidgeArchitecture(road,road,ribs);
 expect(cap(a)).toEqual(cap(b));const shot=cap(rimRidgeEndArchitecture(road,end,road,b));
 expect(shot.marks.slice(0,cap(b).marks.length)).toEqual(cap(b).marks);expect(shot.lights).toEqual(cap(b).lights);
 expect(shot.marks.length).toBeGreaterThan(cap(b).marks.length);
 const [tx,ty]=R.read;expect(road.rows[ty-1]?.[tx]).toBe('.');expect(road.rows[5]?.[tx]).toBe('=');
 const plaque=cap(c=>ridgeApproachFrame(c,p(tx+.5),p(ty+1),true)).marks;expect(plaque.every(m=>m.y>=p(5)+8)).toBe(true);
 expect(rimRidgeEndArchitecture(old,end,old,a)).toBe(a);expect(rimRidgeEndArchitecture(road,makeRimRidgeEnd(false),road,b)).toBe(b);
});
it('actual arena crack and side shelf mounted on real stage and dry catch',()=>{
 const {marks,lights}=cap(rimRidgeEndArchitecture(end,end,road));
 expect(end.rows[L.stage[2]]?.slice(L.stage[0],L.stage[1]+1)).toBe('#'.repeat(L.stage[1]-L.stage[0]+1));
 for(const tx of [L.shelf[0],L.shelf[1]]){
  expect(end.rows[L.shelf[2]]?.[tx]).toBe('=');expect(end.rows[L.stage[2]]?.[tx]).toBe('#');
  expect(marks.some(m=>m.x===p(tx+.5)-6&&m.y===p(L.stage[2])-4&&m.w===13)).toBe(true);
 }
 expect(end.rows[L.catch[2]]?.slice(L.catch[0],L.catch[1]+1)).toBe('#'.repeat(L.catch[1]-L.catch[0]+1));
 expect(marks.some(m=>m.col==='#afb6a4'&&m.x>=p(L.crack[0])&&m.x<p(L.crack[1]+1)&&m.y<p(L.crack[2]))).toBe(true);expect(lights).toEqual([]);
});
it('procedural capricorn distinct actual poses, recognizable layered horns, all pixels inside actual body and mirrored facing',()=>{
 const poses:RidgeCapricornPhase[]=['idle','scratch','charge','stagger','open','recover','defeat'];
 const render=(phase:RidgeCapricornPhase,d:1|-1)=>cap(c=>ridgeCapricornFrame(c,20,30,36,32,phase,d,0,false)).marks;
 const a=render('idle',1),b=render('idle',-1);
 expect(a.length).toBeGreaterThan(150);expect(a.some(m=>m.col==='#c2b8a0')).toBe(true);
 expect(b).toEqual(a.map(m=>({...m,x:40+36-1-m.x})));
 for(const phase of poses){const marks=render(phase,1);expect(marks.every(m=>m.x>=20&&m.x+m.w<=56&&m.y>=30&&m.y+m.h<=62)).toBe(true);expect(marks.some(m=>m.y===61)).toBe(true);}
 expect(render('scratch',1)).not.toEqual(a);expect(render('charge',1)).not.toEqual(a);expect(render('stagger',1)).not.toEqual(a);expect(render('open',1)).not.toEqual(render('stagger',1));expect(render('defeat',1)).not.toEqual(a);
});
it('actual charge path cue is visibly above grass, direction/phase distinct; no warning after miss or defeat',()=>{
 const draw=(phase:RidgeCapricornPhase,d:1|-1)=>cap(c=>ridgeChargeCueFrame(c,10,100,210,d,phase,.9)).marks;
 const l=draw('scratch',-1),r=draw('scratch',1);expect(l.length).toBeGreaterThan(0);expect(l).not.toEqual(r);
 expect(l.every(m=>m.x>=10&&m.x+m.w<=213&&m.y>=87&&m.y+m.h<=98)).toBe(true);
 expect(draw('stagger',1)).toEqual([]);expect(draw('defeat',1)).toEqual([]);
});
it('belt after real reward, empty after claim; physical support on actual dry stand',()=>{
 const [tx,ty]=L.claim,x=p(tx+.5),f=p(ty+1);expect(end.rows[ty+1]?.[tx]).toBe('#');
 const marks=cap(rimRidgeEndArchitecture(end,end,road)).marks;expect(marks.some(m=>m.x===x-20&&m.y===f-14&&m.w===41)).toBe(true);
 expect(cap(c=>ridgeBeltFrame(c,x,f,false,false)).marks).toEqual([]);expect(cap(c=>ridgeBeltFrame(c,x,f,true,true)).marks).toEqual([]);
 const active=cap(c=>ridgeBeltFrame(c,x,f,true,false)).marks;expect(active.length).toBeGreaterThan(30);
 expect(active.every(m=>m.x>=x-15&&m.x+m.w<=x+20&&m.y+m.h<=f-13)).toBe(true);
});
