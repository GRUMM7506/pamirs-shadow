import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {chalkArchitecture} from '../src/gfx/expedition-chalk';
import {frameArchitecture} from '../src/gfx/expedition-frame';
import type {SceneGlow} from '../src/gfx/scenery';
import {makeChalk} from '../src/world/expedition-chalk';
import {makeFrame} from '../src/world/expedition-frame';
import {makeUnderHall} from '../src/world/expedition-under-hall';
import {CHALK_LAYOUT as C} from '../src/world/chalk-route';
import type {RoomDef} from '../src/world/room';

type Paint=ReturnType<typeof chalkArchitecture>;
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
test('Both candidate surfaces have precisely the same static wear, no baked footsteps or revealed contour',()=>{
  const f=makeFrame(true,true),r=makeChalk(true),shot=()=>draw(chalkArchitecture(r,f,r,base));
  const a=shot(),v=29*TILE,noisy=(C.noisy[0]+.5)*TILE,silent=(C.silent[0]+.5)*TILE,u=(C.contour[0]+.5)*TILE;
  const wear=(ms:Mark[],x:number)=>ms.filter(m=>m.x>=x-18&&m.x+m.w<=x+18&&m.y>=v-4&&m.y+m.h<=v).map(m=>({...m,x:m.x-x}));
  expect(a.lights).toEqual([]);
  expect(a.marks.every(m=>[m.x,m.y,m.w,m.h].every(Number.isFinite)&&m.w>0&&m.h>0)).toBe(true);
  expect(wear(a.marks,noisy)).toHaveLength(7);
  expect(wear(a.marks,noisy)).toEqual(wear(a.marks,silent));
  const center=a.marks.filter(m=>m.x<=u&&m.x+m.w>u&&m.y<=v-20&&m.y+m.h>v-20);
  expect(center.at(-1)).toEqual({x:u-16,y:v-32,w:33,h:19,ink:'#433b43'});
  // Loss of a real dry candidate or backdrop floor removes only that art.
  edit(r,C.noisy[0],29,'.');expect(wear(shot().marks,noisy)).toHaveLength(0);
  expect(wear(shot().marks,silent)).toHaveLength(7);
  edit(r,C.contour[0],29,'.');
  expect(shot().marks.some(m=>m.ink==='#433b43'&&m.w===33)).toBe(false);
});
test('Old Frame painter survives exactly and the extra eastern art is scoped to the real mutual collar',()=>{
  const hall=makeUnderHall(true,true,true),f=makeFrame(true,true),r=makeChalk(true);
  const prior=frameArchitecture(f,hall,f,base),old=draw(prior),combined=draw(chalkArchitecture(f,f,r,prior));
  expect(combined.marks.slice(0,old.marks.length)).toEqual(old.marks);
  const fresh=combined.marks.slice(old.marks.length);
  expect(fresh.length).toBeGreaterThan(0);
  expect(fresh.every(m=>m.x>=85*TILE&&m.x+m.w<=89*TILE&&m.y>=23*TILE&&m.y+m.h<=28*TILE)).toBe(true);
  const closed=makeFrame(true,false);
  expect(chalkArchitecture(closed,closed,r,base)).toBe(base);
  expect(chalkArchitecture(f,f,makeChalk(false),base)).toBe(base);
  edit(r,0,6,'#');expect(chalkArchitecture(f,f,r,base)).toBe(base);
});
test('The tattered upper scaffold, real shaft knees and visible catch do not float when support is removed',()=>{
  const f=makeFrame(true,true),r=makeChalk(true),shot=()=>draw(chalkArchitecture(r,f,r,base));
  const curtain=(m:Mark)=>m.x===7.5*TILE-4&&m.y===11*TILE-53&&m.w===9&&m.h===53;
  expect(shot().marks.some(curtain)).toBe(true);
  const [l]=C.shaft.span;
  const step=C.shaft.treads.find(y=>r.rows[y]?.[l]==='='&&r.rows[y]?.[l-1]==='#'&&r.rows[y+1]?.[l-1]==='#'&&r.rows[y+1]?.[l]==='.')!;
  expect(step).toBeDefined();
  const bolt=(m:Mark)=>m.x===l*TILE+5&&m.y===step*TILE+24&&m.w===3&&m.ink==='#98796c';
  const catchMark=(m:Mark)=>m.x===72*TILE+2&&m.y===32*TILE-2&&m.w===12;
  expect(shot().marks.some(bolt)).toBe(true);expect(shot().marks.some(catchMark)).toBe(true);
  edit(r,7,11,'.');expect(shot().marks.some(curtain)).toBe(false);
  edit(r,l-1,step+1,'.');expect(shot().marks.some(bolt)).toBe(false);
  edit(r,72,32,'.');expect(shot().marks.some(catchMark)).toBe(false);
});
