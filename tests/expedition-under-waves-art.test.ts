import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {wavesArchitecture} from '../src/gfx/expedition-under-waves';
import {retakeArchitecture} from '../src/gfx/expedition-retake';
import type {SceneGlow} from '../src/gfx/scenery';
import {makeUnderWaves} from '../src/world/expedition-under-waves';
import {makeRetake} from '../src/world/expedition-retake';
import {makeChalk} from '../src/world/expedition-chalk';
import {makeUnderStage} from '../src/world/expedition-under-stage';
import {UNDER_WAVES_LAYOUT as W} from '../src/world/under-waves-route';
import {RETAKE_LAYOUT as R} from '../src/world/retake-route';
import type {RoomDef} from '../src/world/room';

type Paint=ReturnType<typeof wavesArchitecture>;
type Mark={x:number;y:number;w:number;h:number;ink:string};
const lamp:SceneGlow={x:1,y:2,r:20,a:.2,color:'#fff',flicker:0};
const base:NonNullable<Paint>=(_c,g)=>{g.push(lamp);};
function draw(p:Paint){
  const marks:Mark[]=[],lights:SceneGlow[]=[];
  const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push({x,y,w,h,ink:c.fillStyle});}};
  p?.(c as unknown as CanvasRenderingContext2D,lights);
  return {marks,lights};
}
function edit(r:RoomDef,x:number,y:number,t:string){r.rows[y]=r.rows[y]!.slice(0,x)+t+r.rows[y]!.slice(x+1);}
test('The auditorium has only empty grounded seats, broken prop, and fixed clapper pedestal on real dry floor',()=>{
  const r=makeRetake(true,true,true),w=makeUnderWaves(true),shot=()=>draw(wavesArchitecture(w,r,w,base));
  const a=shot(),v=(W.clapper[1]+1)*TILE,u=(W.clapper[0]+.5)*TILE;
  const cushion=(m:Mark)=>m.y===11*TILE-14&&m.w===19&&m.h===3&&m.ink==='#543f49';
  const clapper=(m:Mark)=>m.x===u-12&&m.y===v-14&&m.w===25&&m.h===5&&m.ink==='#302831';
  const drapePost=(m:Mark)=>m.x===53.5*TILE-4&&m.y===31*TILE-57&&m.w===9&&m.h===57;
  expect(a.lights).toEqual([]);
  expect(a.marks.every(m=>[m.x,m.y,m.w,m.h].every(Number.isFinite)&&m.w>0&&m.h>0)).toBe(true);
  expect(a.marks.filter(cushion)).toHaveLength(5);
  expect(a.marks.some(clapper)).toBe(true);expect(a.marks.some(drapePost)).toBe(true);
  edit(w,13,11,'.');expect(shot().marks.filter(cushion)).toHaveLength(4);
  edit(w,W.clapper[0],31,'.');expect(shot().marks.some(clapper)).toBe(false);
  edit(w,54,31,'.');expect(shot().marks.some(drapePost)).toBe(false);
});
test('Opening the exact lower Retake hatch preserves its previous blank reflection slate pixel calls',()=>{
  const closed=makeRetake(true,true,false),r=makeRetake(true,true,true),w=makeUnderWaves(true);
  const neighbors={chalk:makeChalk(true,true),stage:makeUnderStage(true,true)};
  const old=draw(retakeArchitecture(closed,closed,neighbors,base));
  const prior=retakeArchitecture(r,r,neighbors,base),linked=draw(prior),combined=draw(wavesArchitecture(r,r,w,prior));
  const u=(R.view[0]+.5)*TILE,v=(R.view[1]+1)*TILE;
  const slate=(m:Mark)=>m.x===u-20&&m.y===v-44&&m.w===41&&m.h===37&&m.ink==='#3e363f';
  const oldView=(m:Mark)=>m.x>=107*TILE&&m.x+m.w<=111*TILE&&m.y>=v-50&&m.y+m.h<=v;
  expect(old.marks.filter(slate)).toHaveLength(1);
  expect(linked.marks.filter(slate)).toEqual(old.marks.filter(slate));
  expect(linked.marks.filter(oldView)).toEqual(old.marks.filter(oldView));
  expect(combined.marks.slice(0,linked.marks.length)).toEqual(linked.marks);
  const hatch=combined.marks.slice(linked.marks.length);
  expect(hatch.length).toBeGreaterThan(0);
  expect(hatch.every(m=>m.x>=102*TILE&&m.x+m.w<=108*TILE&&m.y>=47*TILE&&m.y+m.h<=50*TILE)).toBe(true);
  edit(r,R.view[0]-1,R.view[1]+1,'.');
  expect(draw(retakeArchitecture(r,r,neighbors,base)).marks.some(slate)).toBe(false);
  expect(wavesArchitecture(closed,closed,w,base)).toBe(base);
  expect(wavesArchitecture(r,r,makeUnderWaves(false),base)).toBe(base);
});
test('Only the actual reciprocal secret route bears real side stairs, not malformed or closed geometry',()=>{
  const r=makeRetake(true,true,true),w=makeUnderWaves(true),shot=()=>draw(wavesArchitecture(w,r,w,base));
  const [l]=W.stairs.span;
  const f=W.stairs.treads.find(y=>w.rows[y]?.[l]==='='&&w.rows[y]?.[l-1]==='#'&&w.rows[y+1]?.[l-1]==='#'&&w.rows[y+1]?.[l]==='.')!;
  expect(f).toBeDefined();
  const bolt=(m:Mark)=>m.x===l*TILE+5&&m.y===f*TILE+24&&m.w===3&&m.ink==='#98796c';
  expect(shot().marks.some(bolt)).toBe(true);
  edit(w,l-1,f+1,'.');expect(shot().marks.some(bolt)).toBe(false);
  edit(w,43,0,'#');expect(wavesArchitecture(w,r,w,base)).toBe(base);
  expect(wavesArchitecture({...w,secret:false},r,w,base)).toBe(base);
});
