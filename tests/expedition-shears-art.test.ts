import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {shearsArchitecture} from '../src/gfx/expedition-shears';
import type {SceneGlow} from '../src/gfx/scenery';
import {makeSatchel} from '../src/world/expedition-satchel';
import {makeShears} from '../src/world/expedition-shears';
import type {RoomDef} from '../src/world/room';
import {SHEARS_LAYOUT as S} from '../src/world/shears-route';

type Paint=ReturnType<typeof shearsArchitecture>;
const lamp:SceneGlow={x:1,y:2,r:20,a:.2,color:'#fff',flicker:0};
const base:NonNullable<Paint>=(_c,g)=>{g.push(lamp);};
function draw(p:Paint){
  const marks:{x:number;y:number;w:number;h:number;ink:string}[]=[],lights:SceneGlow[]=[];
  const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){
    marks.push({x,y,w,h,ink:c.fillStyle});
  }};
  p?.(c as unknown as CanvasRenderingContext2D,lights);
  return {marks,lights};
}
function edit(r:RoomDef,x:number,y:number,to:string){
  const s=r.rows[y]!;r.rows[y]=s.slice(0,x)+to+s.slice(x+1);
}
const pair=()=>({satchel:makeSatchel(true,true),shears:makeShears(true)});

test('Shears has a true pegged pen and simple wool rail, with no persistent flock or future exit decoration',()=>{
  const {satchel,shears}=pair(),shot=()=>draw(shearsArchitecture(shears,satchel,shears,base));
  const [l,h,f]=S.pen,a=shot();
  const fence=(m:typeof a.marks[number])=>m.x>=l*TILE&&m.x<(h+1)*TILE&&m.y===f*TILE-38&&m.h===38;
  expect(a.lights).toEqual([]);
  expect(a.marks.filter(fence).length).toBeGreaterThan(2);
  expect(a.marks.every(m=>m.x<90*TILE&&m.y<16*TILE)).toBe(true);
  expect(a.marks.some(m=>m.x>=29*TILE&&m.x<36*TILE&&m.ink==='#997b58')).toBe(true);
  expect(a.marks.some(m=>m.x>=42*TILE&&m.x<45*TILE&&m.h>=10)).toBe(false);
  edit(shears,l,f,'.');
  expect(shot().marks.some(fence)).toBe(false);
});

test('Satchel retains its old painter; only the new linked physical tread and stone jamb create brackets',()=>{
  const {satchel,shears}=pair(),shot=()=>draw(shearsArchitecture(satchel,satchel,shears,base));
  const a=shot(),[l]=S.satchelApproach.spine;
  const f=S.satchelApproach.steps.find(y=>satchel.rows[y]?.[l]==='='&&satchel.rows[y]?.[l-1]==='#')!;
  expect(f).toBeDefined();
  const knee=(m:typeof a.marks[number])=>m.ink==='#b8a37a'&&m.x>=l*TILE&&m.x<(l+1)*TILE&&m.y===f*TILE+4;
  expect(a.lights).toEqual([lamp]);
  expect(a.marks.some(knee)).toBe(true);
  const strap=(m:typeof a.marks[number])=>m.ink==='#b8a37a'&&m.x>=l*TILE&&m.x<(l+1)*TILE&&m.y===31*TILE+2;
  expect(a.marks.some(strap)).toBe(true);
  edit(satchel,l-1,28,'.');
  expect(shot().marks.some(strap)).toBe(false);
  edit(satchel,l-1,f,'.');
  expect(shot().marks.some(knee)).toBe(false);
  expect(shearsArchitecture(satchel,satchel,makeShears(),base)).toBe(base);
  expect(shearsArchitecture(shears,makeSatchel(true),shears,base)).toBe(base);
  expect(shearsArchitecture({...shears,y:0},satchel,shears,base)).toBe(base);
});
