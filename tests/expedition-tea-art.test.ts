import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {teaArchitecture} from '../src/gfx/expedition-tea';
import type {SceneGlow} from '../src/gfx/scenery';
import {makeHorn} from '../src/world/expedition-horn';
import {makeTea} from '../src/world/expedition-tea';
import type {RoomDef} from '../src/world/room';

type Paint=ReturnType<typeof teaArchitecture>;
type Mark={x:number;y:number;w:number;h:number;ink:string};
const lamp:SceneGlow={x:1,y:2,r:20,a:.2,color:'#fff',flicker:0};
const base:NonNullable<Paint>=(_c,g)=>{g.push(lamp);};
function draw(p:Paint){
  const marks:Mark[]=[],lights:SceneGlow[]=[];
  const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push({x,y,w,h,ink:c.fillStyle});}};
  p?.(c as unknown as CanvasRenderingContext2D,lights);
  return {marks,lights};
}
function edit(r:RoomDef,x:number,y:number,to:string){
  const s=r.rows[y]!;r.rows[y]=s.slice(0,x)+to+s.slice(x+1);
}
test('The Tea canopy, two resting surfaces and cloth are supported by actual floor and roof',()=>{
  const h=makeHorn(true,true,true),t=makeTea(true);
  const shot=()=>draw(teaArchitecture(t,h,t,base));
  const a=shot();
  const canopy=(m:Mark)=>m.ink==='#463c36'&&m.x===11.5*TILE-4&&m.y===5*TILE&&m.h===6*TILE;
  const kettle=(m:Mark)=>m.x===18.5*TILE-20&&m.y===11*TILE-9&&m.w===41;
  const sill=(m:Mark)=>m.x===34.5*TILE-19&&m.y===11*TILE-9&&m.w===39;
  const cloth=(m:Mark)=>m.y===5*TILE+12&&m.ink==='#79534a'&&m.w===18&&m.h===37;
  expect(a.marks.some(canopy)).toBe(true);expect(a.marks.some(kettle)).toBe(true);
  expect(a.marks.some(sill)).toBe(true);expect(a.marks.some(cloth)).toBe(true);
  expect(a.lights).toEqual([]);
  edit(t,11,4,'.');expect(shot().marks.some(canopy)).toBe(false);
  edit(t,18,11,'.');expect(shot().marks.some(kettle)).toBe(false);
  edit(t,34,11,'.');expect(shot().marks.some(sill)).toBe(false);
  edit(t,42,4,'.');expect(shot().marks.some(cloth)).toBe(false);
});
test('Horn keeps previous painting; only actual new roof treads receive art, no new lights or mount in a closed fixture',()=>{
  const h=makeHorn(true,true,true),t=makeTea(true);
  const shot=()=>draw(teaArchitecture(h,h,t,base));
  const a=shot();
  expect(a.lights).toEqual([lamp]);expect(a.marks.length).toBeGreaterThan(0);
  expect(a.marks.every(m=>m.x>=42*TILE&&m.x+m.w<=48*TILE&&m.y>=3*TILE&&m.y+m.h<=11*TILE)).toBe(true);
  const left=(m:Mark)=>m.ink==='#a18b66'&&m.y===3*TILE+4&&m.x<44*TILE;
  expect(a.marks.some(left)).toBe(true);
  edit(h,42,3,'.');expect(shot().marks.some(left)).toBe(false);
  expect(teaArchitecture(makeHorn(true,true),h,t,base)).toBe(base);
  expect(teaArchitecture(t,h,makeTea(),base)).not.toBe(base); // native uses its own true geometry
  expect(teaArchitecture(makeTea(),h,t,base)).toBe(base);
  edit(t,13,33,'#');expect(teaArchitecture(h,h,t,base)).toBe(base);
});

test('Horn low board bears on two rear posts only with genuine continuous dry support',()=>{
  const h=makeHorn(true,true,true),t=makeTea(true);
  const marks=()=>draw(teaArchitecture(h,h,t,base)).marks;
  const post=(m:Mark)=>m.y===9*TILE+6&&m.h===2*TILE-6&&m.ink==='#463c36';
  expect(marks().filter(post)).toHaveLength(2);
  expect(marks().filter(post).map(m=>m.x)).toEqual([43.5*TILE-4,46.5*TILE-4]);
  edit(h,45,11,'.');expect(marks().filter(post)).toHaveLength(0);
  edit(h,45,11,'#');edit(h,44,10,'~');expect(marks().filter(post)).toHaveLength(0);
  edit(h,44,10,'.');edit(h,43,9,'.');expect(marks().filter(post)).toHaveLength(0);
  edit(h,43,9,'=');expect(marks().filter(post)).toHaveLength(2);
  expect(teaArchitecture(makeHorn(true,true),h,t,base)).toBe(base);
});
