import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {cloudPastureArchitecture} from '../src/gfx/expedition-cloud-pasture';
import type {SceneGlow} from '../src/gfx/scenery';
import {makeCloudPasture} from '../src/world/expedition-cloud-pasture';
import {makeShears} from '../src/world/expedition-shears';
import {CLOUD_PASTURE_LAYOUT as C} from '../src/world/cloud-pasture-route';
import type {RoomDef} from '../src/world/room';

type Paint=ReturnType<typeof cloudPastureArchitecture>;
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
const pair=()=>({shears:makeShears(true,true),cloud:makeCloudPasture(true)});

test('Wind stakes only attach to solid launch/bank; dry receiving floor is decorated, not the actual fall gap',()=>{
  const {shears,cloud}=pair(),shot=()=>draw(cloudPastureArchitecture(cloud,shears,cloud,base)),a=shot();
  const f=C.gustLaunch[2],bed=C.catch[2];
  const stake=(m:typeof a.marks[number],x:number)=>m.x>=x*TILE&&m.x<(x+1)*TILE&&m.y===f*TILE-30&&m.h===30;
  expect(a.lights).toEqual([]);
  expect(a.marks.some(m=>stake(m,31))).toBe(true);
  expect(a.marks.some(m=>stake(m,41))).toBe(true);
  expect(a.marks.some(m=>m.y===bed*TILE-2&&m.ink==='#74796a')).toBe(true);
  expect(a.marks.some(m=>m.x>=35*TILE&&m.x+m.w<=38*TILE&&m.y>=27*TILE&&m.y<29*TILE)).toBe(false);
  expect(a.marks.every(m=>m.x<140*TILE&&m.y>=5*TILE)).toBe(true);
  edit(cloud,31,f,'=');
  expect(shot().marks.some(m=>stake(m,31))).toBe(false);
  expect(shot().marks.some(m=>stake(m,41))).toBe(true);
});

test('Existing Shears painter survives, new art is restricted to the reciprocal authored collar',()=>{
  const {shears,cloud}=pair(),a=draw(cloudPastureArchitecture(shears,shears,cloud,base));
  const [x,t,b]=C.shears;
  expect(a.lights).toEqual([lamp]);
  expect(a.marks.length).toBeGreaterThan(0);
  expect(a.marks.every(m=>m.x>=(x-2)*TILE&&m.x<(x+1)*TILE&&m.y>=t*TILE&&m.y+m.h<=(b+1)*TILE)).toBe(true);
  expect(cloudPastureArchitecture(shears,shears,makeCloudPasture(),base)).toBe(base);
  expect(cloudPastureArchitecture(cloud,makeShears(true),cloud,base)).toBe(base);
  expect(cloudPastureArchitecture({...cloud,x:0},shears,cloud,base)).toBe(base);
});
