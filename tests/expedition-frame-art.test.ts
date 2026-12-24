import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {frameArchitecture} from '../src/gfx/expedition-frame';
import {expeditionUnderHallArchitecture} from '../src/gfx/expedition-under-hall';
import type {SceneGlow} from '../src/gfx/scenery';
import {makeFrame} from '../src/world/expedition-frame';
import {makeUnderHall} from '../src/world/expedition-under-hall';
import {FRAME_LAYOUT as F} from '../src/world/frame-route';
import type {RoomDef} from '../src/world/room';

type Paint=ReturnType<typeof frameArchitecture>;
type Mark={x:number;y:number;w:number;h:number;ink:string};
const lamp:SceneGlow={x:1,y:2,r:20,a:.2,color:'#fff',flicker:0};
const base:NonNullable<Paint>=(_c,g)=>{g.push(lamp);};
function draw(p:Paint){
  const marks:Mark[]=[],lights:SceneGlow[]=[];
  const c={fillStyle:'',save(){},restore(){},beginPath(){},rect(){},clip(){},fillRect(x:number,y:number,w:number,h:number){marks.push({x,y,w,h,ink:c.fillStyle});}};
  p?.(c as unknown as CanvasRenderingContext2D,lights);
  return {marks,lights};
}
function edit(r:RoomDef,x:number,y:number,t:string){r.rows[y]=r.rows[y]!.slice(0,x)+t+r.rows[y]!.slice(x+1);}
test('Two empty prop frames share the chipped contour, but only the lower real stand bears a tiny blank plate',()=>{
  const h=makeUnderHall(true,true,true),r=makeFrame(true),shot=()=>draw(frameArchitecture(r,h,r,base));
  const a=shot(),u=60.5*TILE,plate=(m:Mark)=>m.x===62.5*TILE-8&&m.y===47*TILE-14&&m.w===17&&m.h===5&&m.ink==='#9b7967';
  const rail=(m:Mark)=>m.x===u-30&&m.w===69&&m.h===7&&m.ink==='#302831';
  expect(a.lights).toEqual([]);
  expect(a.marks.every(m=>[m.x,m.y,m.w,m.h].every(Number.isFinite)&&m.w>0&&m.h>0)).toBe(true);
  const rails=a.marks.filter(rail);expect(rails.map(m=>m.y)).toEqual([11*TILE-58,47*TILE-58]);
  expect(a.marks.filter(plate)).toHaveLength(1);
  // The center of either opening contains no fake player or opaque image.
  for(const f of [11,47]){
    const x=u,y=f*TILE-36;
    expect(a.marks.some(m=>m.x<=x&&m.x+m.w>x&&m.y<=y&&m.y+m.h>y)).toBe(false);
  }
  edit(r,60,11,'.');expect(shot().marks.filter(rail)).toHaveLength(1);expect(shot().marks.some(plate)).toBe(true);
  edit(r,60,11,'#');edit(r,62,47,'.');expect(shot().marks.some(plate)).toBe(false);
  expect(shot().marks.filter(rail)).toHaveLength(1);
});
test('Linked Hall keeps exact prior painting; new art is scoped to the genuine bottom collar only',()=>{
  const h=makeUnderHall(true,true,true),closed=makeUnderHall(true,true),r=makeFrame(true);
  const old=expeditionUnderHallArchitecture(h),native=draw(old),combined=draw(frameArchitecture(h,h,r,old));
  expect(combined.marks.slice(0,native.marks.length)).toEqual(native.marks);
  const newMarks=combined.marks.slice(native.marks.length);expect(newMarks.length).toBeGreaterThan(0);
  expect(newMarks.every(m=>m.x>=12*TILE&&m.x+m.w<=18*TILE&&m.y>=22*TILE&&m.y+m.h<=33*TILE)).toBe(true);
  const prior=expeditionUnderHallArchitecture(closed);
  expect(frameArchitecture(closed,closed,r,prior)).toBe(prior);
  expect(frameArchitecture(h,h,makeFrame(),base)).toBe(base);
  edit(r,73,0,'#');expect(frameArchitecture(h,h,r,base)).toBe(base);
});
test('Actual shaft wall braces and catch gravel stop immediately when their physical anchor is changed',()=>{
  const h=makeUnderHall(true,true,true),r=makeFrame(true),shot=()=>draw(frameArchitecture(r,h,r,base));
  const [l]=F.first.shaft;
  const f=F.first.treads.find(y=>r.rows[y]?.[l]==='='&&r.rows[y]?.[l-1]==='#'&&r.rows[y+1]?.[l-1]==='#'&&r.rows[y+1]?.[l]==='.')!;
  expect(f).toBeDefined();
  const bolt=(m:Mark)=>m.x===l*TILE+5&&m.y===f*TILE+24&&m.w===3&&m.ink==='#9b7967';
  const catchMark=(m:Mark)=>m.x===64*TILE+1&&m.y===32*TILE-3&&m.w===14;
  expect(shot().marks.some(bolt)).toBe(true);
  expect(shot().marks.some(catchMark)).toBe(true);
  edit(r,l-1,f+1,'.');expect(shot().marks.some(bolt)).toBe(false);
  edit(r,64,32,'.');expect(shot().marks.some(catchMark)).toBe(false);
});
