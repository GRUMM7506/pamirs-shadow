import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {satchelArchitecture} from '../src/gfx/expedition-satchel';
import type {SceneGlow} from '../src/gfx/scenery';
import {makeSaltStep} from '../src/world/expedition-salt-step';
import {makeSatchel} from '../src/world/expedition-satchel';
import type {RoomDef} from '../src/world/room';
import {SATCHEL_LAYOUT as S} from '../src/world/satchel-route';

type Paint=ReturnType<typeof satchelArchitecture>;
const oldLight:SceneGlow={x:1,y:2,r:20,a:.2,color:'#fff',flicker:0};
const base:NonNullable<Paint>=(_c,g)=>{g.push(oldLight);};
function paint(p:Paint){
  const marks:{x:number;y:number;w:number;h:number;ink:string}[]=[],lights:SceneGlow[]=[];
  const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){
    marks.push({x,y,w,h,ink:c.fillStyle});
  }};
  p?.(c as unknown as CanvasRenderingContext2D,lights);
  return {marks,lights};
}
function edit(r:RoomDef,x:number,y:number,to:string):void{
  const s=r.rows[y]!;r.rows[y]=s.slice(0,x)+to+s.slice(x+1);
}
const pair=()=>({step:makeSaltStep(true,true,true),satchel:makeSatchel(true)});

test('native Satchel puts the taut lashing into actual native stone and scree on the dry catch, with no bag or upper future cue',()=>{
  const {step,satchel}=pair(),shot=()=>paint(satchelArchitecture(satchel,step,satchel,base));
  const a=shot(),[l,r,f]=S.strap,[bagX,bagY]=S.bag,bed=S.catch[2];
  const lash=(m:typeof a.marks[number])=>m.x>=l*TILE&&m.x+m.w<=(r+1)*TILE&&
    m.y>=f*TILE&&m.y<f*TILE+4&&m.ink==='#514439';
  expect(a.lights).toEqual([]);
  expect(a.marks.filter(lash).length).toBeGreaterThan(10);
  expect(a.marks.some(m=>m.y===bed*TILE-2&&m.ink==='#a29984')).toBe(true);
  expect(a.marks.every(m=>m.y>=69*TILE&&m.y+m.h<=bed*TILE)).toBe(true);
  expect(a.marks.some(m=>m.x>=bagX*TILE&&m.x<(bagX+1)*TILE&&m.y>=bagY*TILE&&m.y<f*TILE-4)).toBe(false);
  const roof=Array.from({length:4},(_,i)=>f-1-i).find(y=>satchel.rows[y]?.[l]==='#');
  expect(roof).toBeDefined();
  // Clear any secondary tile within the reach of the intended anchor.
  for(let y=f-4;y<f;y++)edit(satchel,l,y,'.');
  expect(shot().marks.some(lash)).toBe(false);
});

test('Step base survives and its new foreground bracket requires a real one-way tread, stone cheek, and reciprocal author pair',()=>{
  const {step,satchel}=pair();
  const shot=()=>paint(satchelArchitecture(step,step,satchel,base));
  const [l]=S.stepSpine.shaft,f=S.stepSpine.treads[3];
  const a=shot(),bracket=(m:typeof a.marks[number])=>m.ink==='#bf9c6f'&&
    m.x>=l*TILE&&m.x<(l+1)*TILE&&m.y===f*TILE+4;
  expect(a.lights).toEqual([oldLight]);
  expect(a.marks.some(bracket)).toBe(true);
  edit(step,l-1,f,'.');
  expect(shot().marks.some(bracket)).toBe(false);
  expect(satchelArchitecture(step,step,makeSatchel(),base)).toBe(base);
  expect(satchelArchitecture(satchel,makeSaltStep(),satchel,base)).toBe(base);
  expect(satchelArchitecture({...satchel,x:0},step,satchel,base)).toBe(base);
  expect(satchelArchitecture({...step,y:0},step,satchel,base)).toBe(base);
});
