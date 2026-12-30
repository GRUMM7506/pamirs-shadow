import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {kilnArchitecture} from '../src/gfx/expedition-kiln';
import type {SceneGlow} from '../src/gfx/scenery';
import {makeKiln} from '../src/world/expedition-kiln';
import {makeWaterGauge} from '../src/world/expedition-water-gauge';
import {KILN_LAYOUT as K} from '../src/world/kiln-route';
import type {RoomDef} from '../src/world/room';

type Mark={x:number;y:number;w:number;h:number;ink:string};
type Painter=NonNullable<ReturnType<typeof kilnArchitecture>>;
const oldLamp:SceneGlow={x:1,y:2,r:13,a:.1,color:'#fff',flicker:0};
const prior:Painter=(_c,lights)=>{lights.push(oldLamp);};
function draw(p:ReturnType<typeof kilnArchitecture>){
  const marks:Mark[]=[],lights:SceneGlow[]=[];
  const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){
    marks.push({x,y,w,h,ink:c.fillStyle});
  }};
  p?.(c as unknown as CanvasRenderingContext2D,lights);
  return{marks,lights};
}
const rows=(r:RoomDef,x:number,y:number,v:string)=>{
  r.rows[y]=r.rows[y]!.slice(0,x)+v+r.rows[y]!.slice(x+1);
};
const live=()=>({kiln:makeKiln(true),gauge:makeWaterGauge(true)});

test('The closed brick kiln and refuge are grounded; static scenery leaves actors, dark tells and local stamp clear',()=>{
  const {kiln,gauge}=live(),shot=()=>draw(kilnArchitecture(kiln,kiln,gauge,prior));
  const o=shot(),f=K.arena[2]*TILE;
  expect(o.lights).toEqual([]);
  const masonry=(m:Mark)=>m.ink==='#977164'&&m.x>=25*TILE&&m.x<33*TILE&&m.y<10*TILE;
  expect(o.marks.some(masonry)).toBe(true);
  expect(o.marks.every(m=>m.y+m.h<=K.lower.floor*TILE)).toBe(true);
  for(const tx of [35,59,K.gong[0],K.cancel[0],K.stamp[0]]){
    const x=(tx+.5)*TILE;
    expect(o.marks.some(m=>m.y>f-29&&m.y+m.h<f-4&&m.x<x+8&&m.x+m.w>x-8)).toBe(false);
  }
  const refugePost=(m:Mark)=>m.x>50*TILE&&m.x+m.w<51*TILE&&m.h>36&&m.y+m.h===f;
  expect(o.marks.some(refugePost)).toBe(true);
  rows(kiln,50,K.arena[2],'.');
  expect(shot().marks.some(refugePost)).toBe(false);
  rows(kiln,29,K.arena[2],'.');
  expect(shot().marks.some(masonry)).toBe(false);
});

test('The new Gauge collar only paints an authentic dry reciprocal face and never fills the old wet route',()=>{
  const {kiln,gauge}=live(),shot=()=>draw(kilnArchitecture(gauge,kiln,gauge,prior));
  const o=shot();
  expect(o.lights).toEqual([oldLamp]);
  expect(o.marks.length).toBeGreaterThan(20);
  const [shore,,f]=K.upperApproach.returnTread;
  const bind=(m:Mark)=>m.x>=13*TILE&&m.x+m.w<15*TILE&&m.y>=f*TILE&&m.y+m.h<=29*TILE;
  expect(o.marks.every(m=>m.x>=0&&m.x+m.w<15*TILE&&m.y+m.h<=29*TILE)).toBe(true);
  expect(o.marks.some(bind)).toBe(true);
  rows(gauge,shore,f,'.');
  expect(shot().marks.some(bind)).toBe(false);
  expect(kilnArchitecture(gauge,makeKiln(),gauge,prior)).toBe(prior);
  rows(gauge,1,28,'~');
  expect(shot().marks).toEqual([]);
  expect(kilnArchitecture({...kiln,footprint:['111','111']},kiln,gauge,prior)).toBe(prior);
});
