import { expect,test } from 'vitest';
import { TILE } from '../src/config';
import { lineArchitecture } from '../src/gfx/expedition-line';
import type { SceneGlow } from '../src/gfx/scenery';
import { makeHomeStairs } from '../src/world/expedition-home-stairs';
import { makeLine } from '../src/world/expedition-line';
import { makeRail } from '../src/world/expedition-rail';
import { makeYard } from '../src/world/expedition-yard';
import { LINE_LAYOUT as D } from '../src/world/line-route';
import type { RoomDef } from '../src/world/room';

type Mark={x:number;y:number;w:number;h:number;ink:string};
type Hook=NonNullable<ReturnType<typeof lineArchitecture>>;
const candle:SceneGlow={x:1,y:2,r:3,a:.2,color:'#fff',flicker:0};
const prior:Hook=(_c,lights)=>{lights.push(candle);};
function draw(h:ReturnType<typeof lineArchitecture>){
  const marks:Mark[]=[],lights:SceneGlow[]=[];
  const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){
    marks.push({x,y,w,h,ink:c.fillStyle});
  }};
  h?.(c as unknown as CanvasRenderingContext2D,lights);
  return {marks,lights};
}
const live=()=>({line:makeLine(true,true,true),yard:makeYard(true),rail:makeRail(true),stairs:makeHomeStairs(true)});
const mutate=(r:RoomDef,x:number,y:number,v:string)=>{
  r.rows[y]=r.rows[y]!.slice(0,x)+v+r.rows[y]!.slice(x+1);
};
const covers=(m:Mark,x:number,y:number)=>m.x<=x&&m.x+m.w>x&&m.y<=y&&m.y+m.h>y;

test('Each quiet aperture aligns with the real light ray and is omitted when its mounting rock is absent',()=>{
  const s=live(),a=()=>draw(lineArchitecture(s.line,s.line,s,prior));
  let output=a();
  expect(output.lights).toEqual([]);
  for(const [tx,ty] of D.slits){
    const x=(tx+.5)*TILE,y=(ty+.5)*TILE;
    expect(output.marks.some(m=>m.ink==='#86766f'&&covers(m,x,y))).toBe(true);
  }
  const [x,y]=D.slits[0];
  mutate(s.line,x,19,'.');
  output=a();
  expect(output.marks.some(m=>m.ink==='#86766f'&&covers(m,(x+.5)*TILE,(y+.5)*TILE))).toBe(false);
  expect(output.marks.every(m=>m.x>=13*TILE-4&&m.x+m.w<150*TILE&&m.y+m.h<=32*TILE)).toBe(true);
});

test('Neighbor/preview art retains the old base and terminates at real supports without revealing the old cache or future Vault',()=>{
  const s=live(),neighbors=[s.yard,s.rail,s.stairs];
  for(const room of neighbors){
    const h=lineArchitecture(room,s.line,s,prior);
    const drawn=draw(h),staticOnly=draw(lineArchitecture(room,s.line,s));
    expect(drawn.lights).toEqual([candle]);
    expect(drawn.marks.length).toBeGreaterThan(10);
    expect(staticOnly.lights).toEqual([]);
    expect(staticOnly.marks).toEqual(drawn.marks);
    expect(lineArchitecture(room,makeLine(),s,prior)).toBe(prior);
  }
  const yard=draw(lineArchitecture(s.yard,s.line,s,prior)).marks;
  expect(yard.every(m=>m.x<3*TILE||m.x>=14*TILE)).toBe(true);
  expect(yard.some(m=>m.y>=8*TILE&&m.x>=14*TILE)).toBe(true);
  expect(draw(lineArchitecture(s.line,s.line,s)).marks.some(m=>m.x<12*TILE)).toBe(false);
  expect(lineArchitecture({...s.line,footprint:['111111','111110']},s.line,s,prior)).toBe(prior);
});
