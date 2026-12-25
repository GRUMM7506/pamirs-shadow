import {describe,it,expect} from 'vitest';
import {TILE} from '../src/config';
import {fannPaperArchitecture} from '../src/gfx/expedition-fann-paper';
import {paperLampFrame,paperSeamFrame,paperPageFrame,paperSheetFrame,paperLatchFrame} from '../src/gfx/fann-paper-trial';
import {makeFannPaper} from '../src/world/expedition-fann-paper';
import {makeCaveMouth} from '../src/world/expedition-cave-mouth';
import {makeHisorOpenLedger} from '../src/world/expedition-hisor-ledger';
import {FANN_PAPER_LAYOUT as L} from '../src/world/paper-route';
import {paperLinked} from '../src/story/expedition-paper-route';
import type {SceneGlow} from '../src/gfx/scenery';
type Mark={col:string,x:number,y:number,w:number,h:number};
function cap(f:(c:CanvasRenderingContext2D,lights:SceneGlow[])=>void):{marks:Mark[],lights:SceneGlow[]}{
 const marks:Mark[]=[],lights:SceneGlow[]=[];
 const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push({col:c.fillStyle,x,y,w,h});}};
 f(c as unknown as CanvasRenderingContext2D,lights);return{marks,lights};
}
const r=makeFannPaper(true,true),c=makeCaveMouth(true),l=makeHisorOpenLedger(true,true,true);
const center=(v:number)=>(v+.5)*TILE;
describe('Paper native art',()=>{
 it('actual two reciprocal secret pairs preserve all old painter marks and lights',()=>{
  const base=(ctx:CanvasRenderingContext2D,lights:SceneGlow[])=>{ctx.fillStyle='#dedede';ctx.fillRect(1,2,3,4);lights.push({x:4,y:5,r:6,a:.3,color:'#fff',flicker:0});};
  expect(paperLinked(r,c,'cave')).toBe(true);expect(paperLinked(r,l,'ledger')).toBe(true);
  expect(fannPaperArchitecture(makeCaveMouth(),r,undefined,l,base)).toBe(base);
  expect(fannPaperArchitecture(makeHisorOpenLedger(true,true),r,c,undefined,base)).toBe(base);
  const before=cap(base);
  for(const old of [c,l]){
   const after=cap(fannPaperArchitecture(old,r,c,l,base)!);
   expect(after.marks.slice(0,before.marks.length)).toEqual(before.marks);
   expect(after.lights).toEqual(before.lights);expect(after.marks.length).toBeGreaterThan(before.marks.length);
  }
  expect(fannPaperArchitecture(c,{...r,secret:false},c,l,base)).toBe(base);
 });
 it('actual lamp pivot, seam mounting and paper/latch stand are on their genuine supports',()=>{
  const [lx,ly]=L.lamp,sourceY=center(L.beamSource[1]),x=center(lx),f=(ly+1)*TILE;
  const {marks,lights}=cap(fannPaperArchitecture(r,r,c,l)!);
  expect(r.rows[ly+1]?.[lx]).toBe('#');
  expect(marks.some(m=>m.x===x-4&&m.y===sourceY&&m.y+m.h===f)).toBe(true);
  const [sx,top,,bottom]=L.seamSupport;
  for(let y=top;y<=bottom;y++){expect(r.rows[y]?.[sx]).toBe('#');expect(r.rows[y]?.[sx-1]).toBe('.');}
  expect(marks.some(m=>m.x===sx*TILE-5&&m.y===top*TILE&&m.y+m.h===(bottom+1)*TILE)).toBe(true);
  for(const [tx,ty] of [L.page,L.latch])expect(r.rows[ty+1]?.[tx]).toBe('#');
  expect(lights).toEqual([]);
 });
 it('actual visible ray ends at supplied point and never draws on false visibility',()=>{
  const x=center(L.beamSource[0]),y=center(L.beamSource[1]),a=center(L.seam[0]),b=center(L.seam[1]);
  const hit=cap(ctx=>paperLampFrame(ctx,x,y,a,b,'aligned',0,true)).marks;
  const off=cap(ctx=>paperLampFrame(ctx,x,y,a,b,'idle',0,false)).marks;
  const beam=(m:Mark[])=>m.filter(q=>q.col==='#a88c70');
  expect(beam(hit).length).toBeGreaterThan(50);expect(beam(off)).toEqual([]);
  expect(beam(hit).every(m=>m.x>=x&&m.x<=a&&m.y>=b&&m.y<=y&&m.w===1&&m.h===1)).toBe(true);
  expect(beam(hit).some(m=>m.x===a&&m.y===b)).toBe(true);
  const seam=cap(ctx=>paperSeamFrame(ctx,a,b,'aligned',0)).marks;
  expect(seam.some(m=>m.x===a-1&&m.y===b-1&&m.w===3&&m.h===3)).toBe(true);
  const clipped=cap(ctx=>paperLampFrame(ctx,x,y,x+43,y-4,'idle',0,true)).marks;
  expect(beam(clipped).every(m=>m.x<=x+43)).toBe(true);
 });
 it('a single real page leaves the upper table and only received lower page shows both hands',()=>{
  const [tx,ty]=L.page,x=center(tx),f=(ty+1)*TILE;
  const idle=cap(ctx=>paperPageFrame(ctx,x,f,'idle',0)).marks;
  const aligned=cap(ctx=>paperPageFrame(ctx,x,f,'aligned',0)).marks;
  const carried=cap(ctx=>paperPageFrame(ctx,x,f,'carrying',0)).marks;
  const earned=cap(ctx=>paperPageFrame(ctx,x,f,'earned',1)).marks;
  const script=(m:Mark[])=>m.filter(q=>q.col==='#6a5557');
  expect(script(idle)).toEqual([]);expect(script(aligned).length).toBeGreaterThan(2);
  expect(script(carried)).toEqual([]);expect(earned).toEqual(carried);
  const [lx,ly]=L.latch,v=(ly+1)*TILE;
  const lower=cap(ctx=>paperSheetFrame(ctx,center(lx),v-20,'latch')).marks;
  expect(script(lower).length).toBeGreaterThan(2);
  expect(lower.some(m=>m.col==='#8b675d')).toBe(true);
  expect(lower.every(m=>m.y+m.h<=v-27&&m.y>=v-49)).toBe(true);
 });
 it('actual lower bolt retracts only at real opened progress',()=>{
  const [tx,ty]=L.latch,x=center(tx),v=(ty+1)*TILE;
  const before=cap(ctx=>paperLatchFrame(ctx,x,v,false,0)).marks;
  expect(cap(ctx=>paperLatchFrame(ctx,x,v,false,1)).marks).toEqual(before);
  expect(cap(ctx=>paperLatchFrame(ctx,x,v,true,0)).marks).toEqual(before);
  const after=cap(ctx=>paperLatchFrame(ctx,x,v,true,1)).marks;
  expect(after.some(m=>m.x===x-12+13&&m.y===v-31+5&&m.w===20&&m.h===13)).toBe(true);
  expect(after).not.toEqual(before);
 });
});
