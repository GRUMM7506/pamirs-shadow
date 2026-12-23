import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {saltStepArchitecture} from '../src/gfx/expedition-salt-step';
import type {SceneGlow} from '../src/gfx/scenery';
import {makeBrokenSpur} from '../src/world/expedition-broken-spur';
import {makeSaltStep} from '../src/world/expedition-salt-step';
import {makeWaterlineRock} from '../src/world/expedition-waterline-rock';
import type {RoomDef} from '../src/world/room';
import {STEP_LAYOUT as S} from '../src/world/salt-step-route';

type Mark={x:number;y:number;w:number;h:number;ink:string};
type Painter=NonNullable<ReturnType<typeof saltStepArchitecture>>;
const lamp:SceneGlow={x:1,y:2,r:20,a:.2,color:'#fff',flicker:0};
const prior:Painter=(_c,g)=>{g.push(lamp);};
function draw(p:ReturnType<typeof saltStepArchitecture>){
  const marks:Mark[]=[],lights:SceneGlow[]=[];
  const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){
    marks.push({x,y,w,h,ink:c.fillStyle});
  }};
  p?.(c as unknown as CanvasRenderingContext2D,lights);
  return {marks,lights};
}
const live=()=>({step:makeSaltStep(true,true),spur:makeBrokenSpur(true),rock:makeWaterlineRock(true,true)});
const mutate=(r:RoomDef,x:number,y:number,v:string)=>{
  r.rows[y]=r.rows[y]!.slice(0,x)+v+r.rows[y]!.slice(x+1);
};

test('Shiny salt marks only real ICE; the rough ground, note area and unbuilt Satchel are never given false cues',()=>{
  const s=live(),shot=()=>draw(saltStepArchitecture(s.step,s.step,s,prior));
  const a=shot(),[l,h,f]=S.slick;
  const shine=(m:Mark)=>m.ink==='#ded9c2'&&m.y===f*TILE-2;
  expect(a.lights).toEqual([]);
  const lip=a.marks.filter(shine);
  expect(lip.map(o=>o.x/TILE)).toEqual(Array.from({length:h-l+1},(_,i)=>l+i));
  expect(a.marks.some(m=>m.x>=15*TILE&&m.x<20*TILE&&m.y>=f*TILE-10&&m.ink==='#9a8e76')).toBe(true);
  const x=l+2;
  mutate(s.step,x,f,'#');
  expect(shot().marks.some(m=>shine(m)&&m.x===x*TILE)).toBe(false);
  expect(a.marks.every(m=>m.y>=36*TILE)).toBe(true);
  const [sx,y]=S.study;
  expect(a.marks.some(m=>m.x>sx*TILE&&m.x<(sx+1)*TILE&&m.y>=y*TILE&&m.y<f*TILE-6)).toBe(false);
  const foot=(m:Mark)=>m.x>=24*TILE&&m.x+m.w<25*TILE&&m.y+m.h===S.catch[2]*TILE&&m.h>=3*TILE;
  expect(a.marks.some(foot)).toBe(true);
  expect(a.marks.some(m=>m.h>=2*TILE&&[12,28].some(x=>m.x>=x*TILE&&m.x+m.w<(x+1)*TILE))).toBe(false);
  mutate(s.step,24,S.catch[2],'.');
  expect(shot().marks.some(foot)).toBe(false);
});

test('The real dry Spur collar and Rock throat retain originals; only mounted new boards draw the supported rear hardware',()=>{
  const s=live(),rock=draw(saltStepArchitecture(s.rock,s.step,s,prior)),spur=draw(saltStepArchitecture(s.spur,s.step,s,prior));
  expect(rock.lights).toEqual([lamp]);
  expect(spur.lights).toEqual([lamp]);
  expect(rock.marks.length).toBeGreaterThan(20);
  expect(spur.marks.length).toBeGreaterThan(20);
  expect(spur.marks.every(m=>m.x>=TILE&&m.x+m.w<=40*TILE&&m.y>=57*TILE&&m.y+m.h<=62*TILE)).toBe(true);
  const b=S.rock.catchTreads[2];
  const hanger=(m:Mark)=>m.x>=13*TILE&&m.x+m.w<=14*TILE&&m.y+m.h>=b*TILE&&m.h>32;
  expect(rock.marks.some(hanger)).toBe(true);
  mutate(s.rock,S.rock.jambs[0],S.rock.jambs[3],'.');
  expect(draw(saltStepArchitecture(s.rock,s.step,s,prior)).marks.some(hanger)).toBe(false);
  expect(saltStepArchitecture(s.spur,makeSaltStep(),s,prior)).toBe(prior);
  expect(saltStepArchitecture(s.rock,makeSaltStep(),s,prior)).toBe(prior);
});
