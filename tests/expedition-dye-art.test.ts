import { expect,test } from 'vitest';
import { TILE } from '../src/config';
import { dyeArchitecture } from '../src/gfx/expedition-dye';
import type { SceneGlow } from '../src/gfx/scenery';
import { DYE_LAYOUT as D } from '../src/world/dye-route';
import { makeClay } from '../src/world/expedition-clay';
import { makeDye } from '../src/world/expedition-dye';
import { makeGateInside } from '../src/world/expedition-gate-inside';
import type { RoomDef } from '../src/world/room';

type Mark={x:number;y:number;w:number;h:number;ink:string};
type Hook=NonNullable<ReturnType<typeof dyeArchitecture>>;
const candle:SceneGlow={x:1,y:2,r:3,a:.2,color:'#fff',flicker:0};
const prior:Hook=(_c,lights)=>{lights.push(candle);};
function draw(h:ReturnType<typeof dyeArchitecture>){
  const marks:Mark[]=[],lights:SceneGlow[]=[];
  const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){
    marks.push({x,y,w,h,ink:c.fillStyle});
  }};
  h?.(c as unknown as CanvasRenderingContext2D,lights);
  return {marks,lights};
}
const mutate=(r:RoomDef,x:number,y:number,v:string)=>{
  r.rows[y]=r.rows[y]!.slice(0,x)+v+r.rows[y]!.slice(x+1);
};
const live=()=>({dye:makeDye(true,true),clay:makeClay(true,true,true,true),inside:makeGateInside(true)});
const xOnly=(a:Mark[],l:number,r:number)=>a.filter(m=>m.x>=l*TILE&&(m.x+m.w)<=(r+1)*TILE);

test('The bare rack and shallow fired basin sit on the exact dry floor without a premature receipt, fill wall or light',()=>{
  const {dye,inside,clay}=live();
  const {marks,lights}=draw(dyeArchitecture(dye,dye,clay,inside,prior));
  expect(lights).toEqual([]);
  const basin=xOnly(marks,25,27),frame=xOnly(marks,37,43);
  expect(basin.some(m=>m.ink==='#414251')).toBe(true);
  expect(frame.some(m=>m.ink==='#9d7c64'&&m.y<160)).toBe(true);
  expect(frame.some(m=>m.ink==='#443832'&&m.y+m.h===D.floor*TILE)).toBe(true);
  expect(frame.some(m=>m.x>39*TILE&&m.x<41*TILE&&m.y>148&&m.y<170)).toBe(false);
  expect(marks.every(m=>m.y+m.h<=D.floor*TILE)).toBe(true);
  expect(dye.rows[10]![D.basin[0]]).toBe('.');
});

test('Both old neighbors retain their base and add only real Dye shaft supports and two reciprocal door jambs',()=>{
  const {dye,inside,clay}=live();
  const cl=draw(dyeArchitecture(clay,dye,clay,inside,prior));
  const ga=draw(dyeArchitecture(inside,dye,clay,inside,prior));
  const dy=draw(dyeArchitecture(dye,dye,clay,inside,prior));
  expect(cl.lights).toEqual([candle]);
  expect(ga.lights).toEqual([candle]);
  expect(cl.marks.every(m=>m.y>=28*TILE&&m.x>=42*TILE)).toBe(true);
  for(const f of D.clayShaft.treads)expect(cl.marks.some(m=>m.y>=f*TILE&&m.y<(f+1)*TILE)).toBe(true);
  expect(ga.marks.length).toBeGreaterThan(5);
  expect(ga.marks.every(m=>m.x>=TILE&&m.x+m.w<2*TILE&&m.y+m.h<=D.floor*TILE)).toBe(true);
  expect(dy.marks.some(m=>m.x>=58*TILE&&m.x+m.w<=59*TILE&&m.y>=D.inside.dye[1]*TILE)).toBe(true);
  expect(dy.marks.some(m=>m.x>=16*TILE&&m.x+m.w<=17*TILE&&m.y+m.h===D.floor*TILE)).toBe(true);

  // Raw mutations remove only corresponding artwork, not the established Clay figures/plug.
  mutate(dye,16,D.floor,'.');
  const unsupported=draw(dyeArchitecture(dye,dye,clay,inside,prior));
  expect(unsupported.marks.some(m=>m.x>=16*TILE&&m.x+m.w<=17*TILE&&m.y+m.h===D.floor*TILE)).toBe(false);
  const closed=makeDye();
  expect(dyeArchitecture(clay,closed,clay,inside,prior)).toBe(prior);
  expect(dyeArchitecture(inside,closed,clay,inside,prior)).toBe(prior);
  expect(dyeArchitecture({...dye,id:'r_sogd_cloth'},dye,clay,inside,prior)).toBe(prior);
});
