import {expect,it} from 'vitest';
import {TILE} from '../src/config';
import {rimShiftRoadArchitecture} from '../src/gfx/expedition-fann-shift-road';
import {shiftBeamFrame,shiftApproachFrame} from '../src/gfx/fann-shift-road';
import {fannToolsArchitecture} from '../src/gfx/expedition-fann-tools';
import {makeFannTools} from '../src/world/expedition-fann-tools';
import {makeFannSump} from '../src/world/expedition-fann-sump';
import {makeRimShiftRoad} from '../src/world/expedition-rim-shift-road';
import {RIM_SHIFT_ROAD_LAYOUT as L} from '../src/world/shift-rim-road-route';
import {shiftRoadLinked} from '../src/story/expedition-shift-road-route';
import type {SceneGlow} from '../src/gfx/scenery';
type C=CanvasRenderingContext2D;type Painter=(c:C,l:SceneGlow[])=>void;type Mark={col:string,x:number,y:number,w:number,h:number};
const tools=makeFannTools(true,true,true),priorTools=makeFannTools(true,true),sump=makeFannSump(true,true),road=makeRimShiftRoad(true),p=(x:number)=>Math.round(x*TILE);
function cap(f:Painter|undefined){const marks:Mark[]=[],lights:SceneGlow[]=[];const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push({col:c.fillStyle,x,y,w,h});}};f?.(c as unknown as C,lights);return{marks,lights};}
it('exact linked new shaft only preserves prior whole painter/light prefix and closed unbuilt future faces',()=>{
 const base:Painter=(c,l)=>{c.fillStyle='#abc';c.fillRect(1,2,3,4);l.push({x:2,y:4,r:8,a:.2,color:'#abc',flicker:0});};
 expect(shiftRoadLinked(road,tools)).toBe(true);expect(rimShiftRoadArchitecture(priorTools,road,tools,base)).toBe(base);
 expect(rimShiftRoadArchitecture(tools,makeRimShiftRoad(false),tools,base)).toBe(base);
 const shot=cap(rimShiftRoadArchitecture(tools,road,tools,base));expect(shot.marks.slice(0,1)).toEqual(cap(base).marks);expect(shot.lights).toEqual(cap(base).lights);
 expect(road.rows[L.end[2]]?.slice(L.end[0],L.end[1]+1)).toBe('####');expect(road.rows[L.cache[2]]?.slice(L.cache[0],L.cache[1]+1)).toBe('####');
});
it('actual old hammer bench preserved pixel-exact with new dry shaft, only verified optional linked guard',()=>{
 const before=cap(fannToolsArchitecture(priorTools,priorTools,sump)),after=cap(fannToolsArchitecture(tools,tools,sump,undefined,shiftRoadLinked(road,tools)));
 // Old factory bench drawn before all later shelves/minerals/wear strokes.
 const inside=(m:Mark)=>m.x>=p(16.5)&&m.x+m.w<=p(20.5)&&m.y>=p(11)-26&&m.y+m.h<=p(11)&&m.y<p(11)-4;
 const old=before.marks.filter(inside),restored=after.marks.filter(inside);expect(old.length).toBeGreaterThan(20);expect(restored).toEqual(old);
 expect(cap(fannToolsArchitecture(tools,tools,sump)).marks.filter(inside)).not.toEqual(old);
 expect(cap(fannToolsArchitecture(priorTools,priorTools,sump,undefined,true))).toEqual(before);
 expect(tools.rows[11]?.slice(13,17)).toBe('====');expect(tools.rows[11]?.slice(17,21)).toBe('####');
});
it('both true beams and rotten candidates independently use genuine learned pulse count, no color answer before response',()=>{
 for(const s of [...L.good,...L.rotten]){const [a,b,f]=s,x=p(a),v=p(f),w=p(b-a+1),draw=(active:boolean,stress:number,echo:number,count:number)=>cap(c=>shiftBeamFrame(c,x,v,w,active,stress,echo,count));
  expect(road.rows[f]?.slice(a,b+1)).toBe('.'.repeat(b-a+1));const cold=draw(true,0,0,0),first=draw(true,0,1,1),second=draw(true,0,1,2);
  expect(cold.marks.every(m=>m.col!=='#c9bfae'&&m.y>=v)).toBe(true);expect(cold).toEqual(draw(true,0,1,0));expect(first).not.toEqual(second);expect(first.lights).toEqual([]);expect(second.lights).toEqual([]);
  expect(first.marks.filter(m=>m.col==='#c9bfae'&&m.y===v+3&&m.h===2)).toHaveLength(1);expect(second.marks.filter(m=>m.col==='#c9bfae'&&m.y===v+3&&m.h===2)).toHaveLength(2);
  expect(draw(true,.8,0,1).marks).not.toEqual(draw(true,0,0,1).marks);
  expect(draw(false,1,1,1).marks).toEqual([]);expect(draw(false,0,0,0).marks).toEqual([]);
  expect([cold,first,second].flatMap(s=>s.marks).every(m=>m.x>=x&&m.x+m.w<=x+w&&m.y>=v-15&&m.y+m.h<=v+10)).toBe(true);
 }
});
it('actual beam ropes hang from true roof and never paint horizontal bridge when beam is gone',()=>{
 const marks=cap(rimShiftRoadArchitecture(road,road,tools)).marks;
 for(const s of [...L.good,...L.rotten]){const [a,b,f]=s;for(const tx of [a,b]){expect(road.rows[18]?.[tx]).toBe('#');expect(marks.some(m=>m.col==='#58495e'&&m.x===p(tx+.5)-5&&m.y===p(19)-2)).toBe(true);}
  expect(marks.filter(m=>m.y>=p(f)-4&&m.y<p(f)+8&&m.x>=p(a)&&m.x+m.w<=p(b+1)).every(m=>m.w<=9)).toBe(true);
 }
});
it('old actual safety helmets and dry catch details rooted in authored floor; note artwork only genuine read',()=>{
 const marks=cap(rimShiftRoadArchitecture(road,road,tools)).marks;
 expect(road.rows[L.restFloor[2]]?.[67]).toBe('#');const v=p(L.restFloor[2]),x=p(67.5);expect(marks.some(m=>m.col==='#31293c'&&m.x===x-25-6&&m.y===v-4&&m.y+m.h===v)).toBe(true);
 for(const tx of [19,47]){expect(road.rows[L.catch[2]]?.[tx]).toBe('#');expect(marks.some(m=>m.col==='#31293c'&&m.y===p(L.catch[2])-1&&m.x>p(tx)&&m.x<p(tx+1))).toBe(true);}
 const y=p(23),u=p(13.5);expect(cap(c=>shiftApproachFrame(c,u,y,false)).marks).toEqual([]);const earned=cap(c=>shiftApproachFrame(c,u,y,true));expect(earned.marks.length).toBeGreaterThan(5);expect(earned.lights).toEqual([]);expect(earned.marks.every(m=>m.x>=u-12&&m.x+m.w<=u+13&&m.y>=y-37&&m.y+m.h<=y-16)).toBe(true);
});
it('all genuine lower repair slats have actual grounded thin timber feet and never invented horizontal floor',()=>{
 const marks=cap(rimShiftRoadArchitecture(road,road,tools)).marks,bed=p(L.catch[2]);
 for(const s of L.retryLocal){const [a,b,f]=s;expect(road.rows[f]?.slice(a,b+1)).toBe('='.repeat(b-a+1));for(const [tx,d] of [[a,-1],[b,1]] as const){
  const x=p(tx+.5)+d*2;expect(road.rows[L.catch[2]]?.[tx]).toBe('#');expect(marks.some(m=>m.col==='#31293c'&&m.x===x-4&&m.y===p(f)+4&&m.y+m.h===bed)).toBe(true);
 }}
});
