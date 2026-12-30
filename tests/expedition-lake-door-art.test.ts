import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {lakeDoorArchitecture} from '../src/gfx/expedition-lake-door';
import {lakeDoorHandleFrame,lakeDoorCordFrame,lakeHomeHookFrame,lakeDoorShutterFrame,lakeDoorBedroomFrame,type LakeDoorPhase} from '../src/gfx/lake-door-trial';
import {waterlineRockArchitecture} from '../src/gfx/expedition-waterline-rock';
import {submergedStreet} from '../src/gfx/submerged';
import {makeLakeDoor} from '../src/world/expedition-lake-door';
import {makeHomeStairs} from '../src/world/expedition-home-stairs';
import {makeWaterlineRock} from '../src/world/expedition-waterline-rock';
import {LAKE_DOOR_LAYOUT as D} from '../src/world/lake-door';
import {lakeDoorLinked,lakeDoorHookMounted} from '../src/story/expedition-lake-door-route';
import type {RoomDef} from '../src/world/room';
import type {SceneGlow} from '../src/gfx/scenery';

type Painter=ReturnType<typeof lakeDoorArchitecture>;
type Mark={x:number;y:number;w:number;h:number;ink:string};
const glow:SceneGlow={x:1,y:2,r:20,a:.2,color:'#fff',flicker:0};
const base:NonNullable<Painter>=(c,g)=>{c.fillRect(8,10,3,4);g.push(glow);};
function draw(p:Painter){
  const marks:Mark[]=[],lights:SceneGlow[]=[];
  const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push({x,y,w,h,ink:c.fillStyle});}};
  p?.(c as unknown as CanvasRenderingContext2D,lights);return {marks,lights};
}
function edit(r:RoomDef,x:number,y:number,t:string){r.rows[y]=r.rows[y]!.slice(0,x)+t+r.rows[y]!.slice(x+1);}
function setup(){
  const door=makeLakeDoor(true,true),rock=makeWaterlineRock(true,true,true),stairs=makeHomeStairs(true,true);
  expect(lakeDoorLinked(door,rock,'rock')).toBe(true);expect(lakeDoorLinked(door,stairs,'stairs')).toBe(true);
  return {door,rock,stairs,shot:()=>draw(lakeDoorArchitecture(door,door,{rock,stairs},base))};
}
const px=(x:number)=>Math.round(x*TILE);
const realX=px(D.handle[0]+.5),realY=px(D.handle[1]+.5),reflectX=px(D.reflection[0]+.5),reflectY=px(D.reflection[1]+.5);
const cordX=px(D.cord[0]+.5),cordFloor=px(D.cord[1]+1);
const hookX=px(D.hook[0]+.5),hookFloor=px(D.hook[1]+1);
const shutterX=px(D.shutter[0]),shutterTop=px(D.shutter[1]),shutterH=px(D.shutter[2]-D.shutter[1]+1);
test('Door dry aged leaf, shaft stiles and cord stand are on real floor and roof; pool is physically wet',()=>{
  const {door,shot}=setup(),marks=shot().marks;
  const leaf=(m:Mark)=>m.x===realX-20&&m.y===px(D.handle[1]+1)-1&&m.w===44&&m.h===1;
  const post=(m:Mark)=>m.x===cordX-17&&m.y===cordFloor-42&&m.w===35&&m.h===7;
  const shaft=(m:Mark)=>m.x===px(D.shaft.span[0]+1.5)-8&&m.y===TILE&&m.w===17&&m.h===6;
  expect(marks.length).toBeGreaterThan(0);
  expect(marks.some(leaf)).toBe(true);expect(marks.some(post)).toBe(true);expect(marks.some(shaft)).toBe(true);
  expect(door.rows[D.reflection[1]]?.[D.reflection[0]]).toBe('~');
  expect(door.rows[D.handle[1]]?.[D.handle[0]]).toBe('.');
  expect(door.rows[D.cord[1]+1]?.[D.cord[0]]).toBe('#');
  edit(door,D.handle[0],D.handle[1]+1,'.');expect(shot().marks.some(leaf)).toBe(false);
  edit(door,D.handle[0],D.handle[1]+1,'#');edit(door,D.cord[0],D.cord[1]+1,'.');expect(shot().marks.some(post)).toBe(false);
  edit(door,D.shaft.span[0]+1,0,'.');expect(shot().marks.some(shaft)).toBe(false);
  expect(marks.every(m=>[m.x,m.y,m.w,m.h].every(Number.isFinite)&&m.w>0&&m.h>0)).toBe(true);
});
test('Dry physical handle and actual watery reflection have distinct shapes; dry cord responds only to actor phase',()=>{
  const handle=(p:LakeDoorPhase)=>draw(c=>lakeDoorHandleFrame(c,realX,realY,reflectX,reflectY,p)).marks;
  const real=(m:Mark)=>m.x>=realX-10&&m.x+m.w<=realX+11;
  const wet=(m:Mark)=>m.x>=reflectX-10&&m.x+m.w<=reflectX+11;
  expect(handle('idle').filter(real).some(m=>m.w===19&&m.h===10)).toBe(true);
  const reflection=handle('idle').filter(wet),{door}=setup();
  // A recognizable broken upside-down handle, not merely caustic
  // strokes or a duplicate backed physical grip. Its bright sides and
  // separated low arc all lie in actual raw water, with no slab/glow.
  const bright=reflection.filter(m=>m.ink==='#b6d7c3'||m.ink==='#e0d4a5');
  expect(bright.some(m=>m.x===reflectX-7&&m.y===reflectY-5&&m.h===3)).toBe(true);
  expect(bright.some(m=>m.x===reflectX+6&&m.y===reflectY-5&&m.h===2)).toBe(true);
  expect(bright.some(m=>m.x===reflectX-3&&m.y===reflectY+3&&m.w===4&&m.h===2)).toBe(true);
  expect(bright.some(m=>m.x===reflectX+2&&m.y===reflectY+3&&m.w===4&&m.h===2)).toBe(true);
  expect(reflection.every(m=>m.w<=4&&m.h<=3&&m.y>=reflectY-5&&m.y+m.h<=reflectY+7)).toBe(true);
  for(const m of reflection)for(let y=m.y;y<m.y+m.h;y++)for(let x=m.x;x<m.x+m.w;x++)
    expect(door.rows[Math.floor(y/TILE)]?.[Math.floor(x/TILE)]).toBe('~');
  expect(handle('idle').filter(wet)).toEqual(handle('opened').filter(wet));
  expect(handle('idle').filter(real)).not.toEqual(handle('inspected').filter(real));
  expect(handle('idle').every(m=>real(m)||wet(m))).toBe(true);
  const cord=(p:LakeDoorPhase)=>draw(c=>lakeDoorCordFrame(c,cordX,cordFloor,p)).marks;
  const loop=(m:Mark)=>m.w===11&&m.h===9&&m.ink==='#26343b';
  expect(cord('opening').find(loop)?.y).toBe((cord('idle').find(loop)?.y??0)+7);
  expect(cord('opened').find(loop)?.y).toBe((cord('idle').find(loop)?.y??0)+2);
});
test('Retractable shutter exactly follows retained native collision height and disappears at zero',()=>{
  const shot=(height:number)=>draw(c=>lakeDoorShutterFrame(c,shutterX,shutterTop,height,1-height/shutterH)).marks;
  for(let h=1;h<=shutterH;h++){
    const marks=shot(h);
    expect(marks.length).toBeGreaterThan(0);
    expect(marks.every(m=>m.x>=shutterX&&m.x+m.w<=shutterX+TILE&&m.y>=shutterTop&&m.y+m.h<=shutterTop+h)).toBe(true);
    expect(marks.some(m=>m.y+m.h===shutterTop+h)).toBe(true);
  }
  expect(shot(0)).toEqual([]);expect(shot(97)).toEqual([]);
});
test('Local bedroom furniture is not cached or painted before actual earned reveal and stays within real chamber',()=>{
  const {door,shot}=setup(),a=px(41),v=px(24);
  const bed=(shown:boolean)=>draw(c=>lakeDoorBedroomFrame(c,a,v,shown)).marks;
  expect(bed(false)).toEqual([]);expect(bed(true).length).toBeGreaterThan(30);
  expect(bed(true).every(m=>m.x>=a&&m.x+m.w<=px(54)&&m.y>=px(18)&&m.y+m.h<=v)).toBe(true);
  expect(door.rows[24]?.slice(41,54)).toBe('#'.repeat(13));
  expect(door.rows.slice(18,24).every(r=>r.slice(41,54)==='.'.repeat(13))).toBe(true);
  const quilt=(m:Mark)=>m.ink==='#b68d77';
  expect(shot().marks.some(quilt)).toBe(false);expect(bed(true).some(quilt)).toBe(true);
});
test('Independent real links trim only new Rock and HomeStairs areas; dry hook has distinct action even before the West door',()=>{
  const {door,rock,stairs}=setup(),oldRock=makeWaterlineRock(true,true,false),oldStairs=makeHomeStairs(true,false);
  const priorR=waterlineRockArchitecture(rock),priorS=submergedStreet(stairs);
  expect(draw(priorR)).toEqual(draw(waterlineRockArchitecture(oldRock)));
  const bR=draw(priorR),nR=draw(lakeDoorArchitecture(rock,door,{rock,stairs},priorR));
  expect(nR.marks.slice(0,bR.marks.length)).toEqual(bR.marks);
  expect(nR.marks.slice(bR.marks.length).every(m=>m.x>=101*TILE&&m.x+m.w<=113*TILE&&m.y>=27*TILE-3&&m.y+m.h<=85*TILE)).toBe(true);
  const bS=draw(priorS),nS=draw(lakeDoorArchitecture(stairs,door,{rock,stairs},priorS));
  const oldS=draw(submergedStreet(oldStairs));
  expect(bS.marks.filter(m=>m.x>=25*TILE)).toEqual(oldS.marks.filter(m=>m.x>=25*TILE));
  expect(bS.lights.filter(g=>g.x>=25*TILE)).toEqual(oldS.lights.filter(g=>g.x>=25*TILE));
  expect(nS.marks.slice(0,bS.marks.length)).toEqual(bS.marks);expect(nS.lights.slice(0,bS.lights.length)).toEqual(bS.lights);
  const extra=nS.marks.slice(bS.marks.length);
  expect(extra.length).toBeGreaterThan(12);expect(extra.every(m=>m.x>=0&&m.x+m.w<=21*TILE&&m.y>=6*TILE&&m.y+m.h<=11*TILE)).toBe(true);
  expect(lakeDoorHookMounted(stairs)).toBe(true);
  const onlyHook=draw(lakeDoorArchitecture(stairs,undefined,{rock,stairs},base));
  expect(onlyHook.marks.length).toBeGreaterThan(1);
  expect(onlyHook.marks.slice(1).every(m=>m.x>=hookX-22&&m.x+m.w<=hookX+22)).toBe(true);
  const hook=(opened:boolean)=>draw(c=>lakeHomeHookFrame(c,hookX,hookFloor,opened)).marks;
  expect(hook(false)).not.toEqual(hook(true));
  expect(lakeDoorArchitecture(oldStairs,door,{rock,stairs:oldStairs},base)).toBe(base);
  expect(lakeDoorArchitecture(oldRock,door,{rock:oldRock,stairs},base)).toBe(base);
  expect(lakeDoorArchitecture(door,door,{rock:oldRock,stairs:oldStairs},base)).toBe(base);
  expect(lakeDoorArchitecture(makeLakeDoor(true,false),door,{rock},base)).not.toBe(base);
  expect(lakeDoorArchitecture(makeLakeDoor(false,true),door,{stairs},base)).not.toBe(base);
});
