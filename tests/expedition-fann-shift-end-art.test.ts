import {expect,it} from 'vitest';
import {TILE} from '../src/config';
import {rimShiftEndArchitecture} from '../src/gfx/expedition-fann-shift-end';
import {shiftGulFrame,shiftGulCueFrame,shiftGulRockFrame,shiftLanternFrame,shiftLanternIcon,type ShiftGulPhase} from '../src/gfx/fann-shift-end';
import {rimShiftRoadArchitecture} from '../src/gfx/expedition-fann-shift-road';
import {makeFannTools} from '../src/world/expedition-fann-tools';
import {makeRimShiftRoad} from '../src/world/expedition-rim-shift-road';
import {makeRimShiftEnd} from '../src/world/expedition-rim-shift-end';
import {RIM_SHIFT_END_LAYOUT as L} from '../src/world/shift-rim-end-route';
import {shiftEndLinked} from '../src/story/expedition-shift-end-route';
import type {SceneGlow} from '../src/gfx/scenery';
type C=CanvasRenderingContext2D;type Painter=(c:C,l:SceneGlow[])=>void;type Mark={col:string,x:number,y:number,w:number,h:number};
const tools=makeFannTools(true,true,true),road=makeRimShiftRoad(true,true),closed=makeRimShiftRoad(true,false),end=makeRimShiftEnd(true),p=(x:number)=>Math.round(x*TILE);
function cap(f:Painter|undefined){const marks:Mark[]=[],lights:SceneGlow[]=[];const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push({col:c.fillStyle,x,y,w,h});}};f?.(c as unknown as C,lights);return{marks,lights};}
it('only exact physical authored pair extends prior Road draw prefix, actual new shaft only',()=>{
 const base=rimShiftRoadArchitecture(road,road,tools);expect(shiftEndLinked(end,road)).toBe(true);
 expect(rimShiftEndArchitecture(closed,end,road,base)).toBe(base);expect(rimShiftEndArchitecture(road,makeRimShiftEnd(false),road,base)).toBe(base);
 const a=cap(base),b=cap(rimShiftEndArchitecture(road,end,road,base));expect(b.marks.slice(0,a.marks.length)).toEqual(a.marks);expect(b.lights).toEqual(a.lights);
 expect(b.marks.slice(a.marks.length).every(m=>m.x>=p(12)&&m.x+m.w<=p(18)&&m.y>=p(31)-1)).toBe(true);
 const untouched=cap(rimShiftRoadArchitecture(closed,closed,tools));expect(rimShiftEndArchitecture(closed,end,road,rimShiftRoadArchitecture(closed,closed,tools))).toEqual(expect.any(Function));expect(untouched.lights).toEqual(a.lights);
});
it('all six real boss phase silhouettes within native body, actual open chest only, defeat grounded with no fake glowing eye',()=>{
 const x=p(75.5)-18,y=p(31)-64,w=36,h=64,phases=['idle','tell','fall','open','recover','defeat'] as const;
 const draw=(phase:ShiftGulPhase,tier:'upper'|'lower'='upper',hurt=false)=>cap(c=>shiftGulFrame(c,x,y,w,h,phase,tier,18,hurt));
 for(const phase of phases){const s=draw(phase);expect(s.marks.length).toBeGreaterThan(40);expect(s.marks.every(m=>m.x>=x&&m.x+m.w<=x+w&&m.y>=y&&m.y+m.h<=y+h)).toBe(true);expect(s.lights).toEqual([]);expect(s).toEqual(draw(phase));expect(s.marks.some(m=>m.y+m.h===y+h)).toBe(true);
  expect(s.marks.some(m=>m.col==='#d1e0d5')).toBe(phase==='open');
 }
 expect(draw('tell')).not.toEqual(draw('tell','lower'));expect(draw('open')).not.toEqual(draw('recover'));expect(draw('idle')).not.toEqual(draw('recover'));expect(draw('open', 'upper',true)).not.toEqual(draw('open'));expect(draw('defeat').marks.every(m=>m.y>=y+43)).toBe(true);
});
it('sound-off actual tier warning broken marks, no false surface beyond targeted physical floor, absent outside tell/fall',()=>{
 for(const tier of ['upper','lower'] as const){const s=tier==='upper'?L.upperTier:L.arena,[a,b,f]=s,x=p(a),v=p(f),w=p(b-a+1),draw=(phase:ShiftGulPhase,t:number)=>cap(c=>shiftGulCueFrame(c,x,v,w,tier,phase,t));
  expect(end.rows[f]?.slice(a,b+1)).toBe((tier==='upper'?'=':'#').repeat(b-a+1));
  expect(draw('idle',1).marks).toEqual([]);expect(draw('open',1).marks).toEqual([]);expect(draw('recover',1).marks).toEqual([]);expect(draw('defeat',1).marks).toEqual([]);
  const warn=draw('tell',.2),late=draw('tell',.9);expect(warn).not.toEqual(late);expect(warn.lights).toEqual([]);expect(warn.marks.every(m=>m.x>=x&&m.x+m.w<=x+w&&m.y>=v-14&&m.y+m.h<=v-1&&m.w<=3)).toBe(true);
 }
});
it('actual falling rock paint stays within its supplied native collision dimensions, no independent timer',()=>{
 for(const [w,h] of [[12,11],[19,23],[8,9]] as const){const x=100,y=60,shot=cap(c=>shiftGulRockFrame(c,x,y,w,h));expect(shot.marks.length).toBeGreaterThan(5);expect(shot.marks.every(m=>m.x>=x&&m.x+m.w<=x+w&&m.y>=y&&m.y+m.h<=y+h)).toBe(true);expect(shot).toEqual(cap(c=>shiftGulRockFrame(c,x,y,w,h)));}
});
it('true upper tier mount and safe grounded trophy holder; no copy of hazard paint in architecture',()=>{
 const marks=cap(rimShiftEndArchitecture(end,end,road)).marks,[a,b,f]=L.upperTier;expect(end.rows[f]?.slice(a,b+1)).toBe('='.repeat(b-a+1));
 for(const tx of [a,a+6,a+12,b-10,b-4,b]){expect(end.rows[L.ceiling[2]]?.[tx]).toBe('#');expect(marks.some(m=>m.col==='#594b60'&&m.x===p(tx+.5)-6&&m.y===p(L.ceiling[2]+1)-2)).toBe(true);}
 const [tx,ty]=L.claim,x=p(tx+.5),v=p(ty+1);expect(end.rows[ty+1]?.[tx]).toBe('#');expect(marks.some(m=>m.col==='#31293d'&&m.x===x-4&&m.y===v-13&&m.y+m.h===v)).toBe(true);
 expect(marks.every(m=>!['#d1e0d5','#9abdc0'].includes(m.col))).toBe(true);
});
it('genuine earned unclaimed shift lantern, shared Summary icon exact 16×18 at center, nothing after claim',()=>{
 const [tx,ty]=L.claim,x=p(tx+.5),v=p(ty+1);expect(cap(c=>shiftLanternFrame(c,x,v,false,false)).marks).toEqual([]);expect(cap(c=>shiftLanternFrame(c,x,v,true,true)).marks).toEqual([]);
 const proof=cap(c=>shiftLanternFrame(c,x,v,true,false)),icon=cap(c=>shiftLanternIcon(c,x,v-22));expect(proof).toEqual(icon);expect(proof.lights).toEqual([]);expect(proof.marks.every(m=>m.x>=x-8&&m.x+m.w<=x+8&&m.y>=v-31&&m.y+m.h<=v-13)).toBe(true);
 const ui=cap(c=>shiftLanternIcon(c,258,217));expect(ui.marks.every(m=>m.x>=250&&m.x+m.w<=266&&m.y>=208&&m.y+m.h<=226)).toBe(true);
});
