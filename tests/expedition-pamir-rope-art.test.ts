import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {pamirRopeArchitecture} from '../src/gfx/expedition-pamir-rope';
import {pamirTrackSnowArchitecture,snowLinkedPanorama} from '../src/gfx/expedition-pamir-snow';
import {pamirTrackArchitecture} from '../src/gfx/expedition-pamir-track';
import {makePamirRope} from '../src/world/expedition-pamir-rope';
import {makePamirTrack10} from '../src/world/expedition-pamir-track10';
import {makePamirTrack09} from '../src/world/expedition-pamir-track09';
import {makePamirTrack} from '../src/world/expedition-pamir-track';
import {makeWatchRear} from '../src/world/expedition-watch-rear';
import {PAMIR_ROPE_LAYOUT as L} from '../src/world/pamir-rope-route';
import {ropeTrailLinked} from '../src/story/expedition-pamir-rope-route';
import type {RoomDef} from '../src/world/room';
import type {SceneGlow} from '../src/gfx/scenery';
type Mark={x:number;y:number;w:number;h:number;ink:string};
type Painter=(c:CanvasRenderingContext2D,g:SceneGlow[])=>void;
function draw(p:Painter|undefined){
  const marks:Mark[]=[],lights:SceneGlow[]=[];
  const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push({x,y,w,h,ink:c.fillStyle});}};
  p?.(c as unknown as CanvasRenderingContext2D,lights);return {marks,lights};
}
const p=(x:number)=>Math.round(x*TILE);
function edit(r:RoomDef,x:number,y:number,t:string){r.rows[y]=r.rows[y]!.slice(0,x)+t+r.rows[y]!.slice(x+1);}
const glow:SceneGlow={x:1,y:2,r:20,a:.2,color:'#fff',flicker:0};
const base:Painter=(c,g)=>{c.fillRect(8,10,3,4);g.push(glow);};
function setup(){
  const nine=makePamirTrack09(true,true),snow=makePamirTrack10(true,true),sled=makePamirTrack(true,true,true),rope=makePamirRope(true,true);
  expect(ropeTrailLinked(rope,snow,'snow')).toBe(true);expect(ropeTrailLinked(rope,sled,'sled')).toBe(true);
  const shot=()=>draw(pamirRopeArchitecture(rope,rope,snow,sled,base));return {nine,snow,sled,rope,shot};
}
test('Same guide rope physically continuous across both real reciprocal hatch coordinates, with no fake native hooks/lights',()=>{
  const {rope,snow,sled,shot}=setup(),x=p(13)+5,mark=(y:number)=>(k:Mark)=>k.x===x&&k.y===y&&k.w===1&&k.h===1&&k.ink==='#a39689';
  expect(rope.ents?.filter(e=>e.type==='anchor')).toEqual([]);expect(shot().lights).toEqual([]);
  expect(shot().marks.some(mark(0))).toBe(true);expect(shot().marks.some(mark(p(51)-1))).toBe(true);
  const sm=draw(pamirRopeArchitecture(snow,rope,snow,sled,base)).marks,sl=draw(pamirRopeArchitecture(sled,rope,snow,sled,base)).marks;
  expect(sm.some(mark(0))).toBe(true);expect(sl.some(mark(p(51)-1))).toBe(true);
  edit(rope,13,22,'#');expect(shot().marks.some(mark(p(22)))).toBe(false);
});
test('Shaft lashed to true walls, actual dry rest and panorama physically grounded, no fake remote light',()=>{
  const {rope,shot}=setup(),a=p(11),v=p(7),mount=(k:Mark)=>k.x===a&&k.y===v+3&&k.w===7&&k.h===12;
  expect(shot().marks.some(mount)).toBe(true);edit(rope,10,7,'.');expect(shot().marks.some(mount)).toBe(false);
  const u=p(24.5),f=p(11),bench=(k:Mark)=>k.x===u-13-7&&k.y===f-4&&k.w===15&&k.h===4;
  expect(shot().marks.some(bench)).toBe(true);edit(rope,24,11,'.');expect(shot().marks.some(bench)).toBe(false);
  expect(shot().marks.some(k=>k.ink==='#9b8b79'&&k.x===p(47)+2)).toBe(true);
  edit(rope,44,11,'.');expect(shot().marks.some(k=>k.ink==='#9b8b79'&&k.x===p(47)+2)).toBe(false);
});
test('Old Snow panorama native draw sequence unchanged and restored once behind actual new one-way collar, no duplicate or false preview',()=>{
  const {nine,snow,sled,rope}=setup(),old=makePamirTrack10(true),oldPainter=pamirTrackSnowArchitecture(old,nine,old,base),noLink=pamirTrackSnowArchitecture(snow,nine,snow,base),prior=()=>pamirTrackSnowArchitecture(snow,nine,snow,base,ropeTrailLinked(rope,snow,'snow')),pan=draw(c=>snowLinkedPanorama(c,snow)).marks;
  expect(pan.length).toBeGreaterThan(200);
  const seq=(marks:Mark[])=>{const first=JSON.stringify(pan[0]);return marks.reduce((n,m,i)=>n+(JSON.stringify(m)===first&&JSON.stringify(marks.slice(i,i+pan.length))===JSON.stringify(pan)?1:0),0);};
  expect(seq(draw(oldPainter).marks)).toBe(1);expect(seq(draw(noLink).marks)).toBe(0);expect(seq(draw(prior()).marks)).toBe(1);
  const linked=()=>pamirRopeArchitecture(snow,rope,snow,sled,prior());
  expect(seq(draw(linked()).marks)).toBe(1);
  // The bench draws after the panorama, before the added collar.
  const m=draw(prior()).marks,u=p(16.5),v=p(11),bench=m.findIndex(k=>k.x===u-13-7&&k.y===v-4&&k.w===15&&k.h===4);
  expect(bench).toBeGreaterThan(m.findIndex(k=>JSON.stringify(k)===JSON.stringify(pan[0]))+pan.length-1);
  expect(pamirRopeArchitecture(old,rope,old,sled,oldPainter)).toBe(oldPainter);
  edit(snow,13,6,'#');expect(seq(draw(linked()).marks)).toBe(0);
});
test('Prior sled art kept exact prefix; real f43 winch remains grounded, new collar marks only authorized true mouth',()=>{
  const {rope,snow,sled}=setup(),rear=makeWatchRear(true,true,true,true),prior=pamirTrackArchitecture(sled,rear,sled,base),prefix=draw(prior),wrap=()=>pamirRopeArchitecture(sled,rope,snow,sled,prior),next=draw(wrap());
  expect(next.marks.slice(0,prefix.marks.length)).toEqual(prefix.marks);expect(next.lights).toEqual(prefix.lights);expect(next.marks.length).toBeGreaterThan(prefix.marks.length);
  const w=p(17.5),v=p(43),foot=(k:Mark)=>k.x===w-7&&k.y===v-4&&k.w===15&&k.h===4;
  expect(prefix.marks.some(foot)).toBe(true);
  edit(sled,L.track01[0],L.track01[2],'#');expect(wrap()).toBe(prior);
});
test('Malformed or missing physical pairs never paint old collars or fake panorama; local remaining actual shaft independent',()=>{
  const {rope,snow,sled}=setup();
  expect(pamirRopeArchitecture(snow,undefined,snow,sled,base)).toBe(base);
  expect(pamirRopeArchitecture(sled,undefined,snow,sled,base)).toBe(base);
  edit(snow,L.track10[0],0,'#');expect(pamirRopeArchitecture(snow,rope,snow,sled,base)).toBe(base);
  edit(sled,L.track01[0],L.track01[2],'#');expect(pamirRopeArchitecture(sled,rope,snow,sled,base)).toBe(base);
  expect(pamirRopeArchitecture(rope,rope,snow,sled,base)).toBe(base);
});
