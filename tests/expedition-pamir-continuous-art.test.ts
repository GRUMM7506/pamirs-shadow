import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {pamirTrackContinuousArchitecture} from '../src/gfx/expedition-pamir-continuous';
import {pamirTrackRingsArchitecture} from '../src/gfx/expedition-pamir-rings';
import {trackContinuousFacetFrame,trackContinuousFlagFrame,type TrackContinuousPhase} from '../src/gfx/pamir-track-continuous';
import {makePamirTrack07} from '../src/world/expedition-pamir-track07';
import {makePamirTrack06} from '../src/world/expedition-pamir-track06';
import {makePamirTrack05} from '../src/world/expedition-pamir-track05';
import {PAMIR_TRACK07_LAYOUT as L} from '../src/world/pamir-track07-route';
import {trackSevenLinked} from '../src/story/expedition-pamir-track-seven-route';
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
  const five=makePamirTrack05(true,true),six=makePamirTrack06(true,true),seven=makePamirTrack07(true);
  expect(trackSevenLinked(six,seven)).toBe(true);
  return {five,six,seven,shot:()=>draw(pamirTrackContinuousArchitecture(seven,six,seven,base))};
}
test('Actual single native ring hangs from real roof, static architecture never draws a duplicate or adds glow',()=>{
  const {seven,shot}=setup(),[tx,ty]=L.ring,u=p(tx+.5),top=p(35),end=p(ty+.5)-4;
  expect(seven.ents?.filter(e=>e.type==='anchor').map(e=>[e.x,e.y])).toEqual([L.ring]);
  const mount=(k:Mark)=>k.x===u-9&&k.y===top&&k.w===19&&k.h===7;
  const tip=(k:Mark)=>k.x===u-3&&k.y===end-4&&k.w===7&&k.h===5;
  expect(shot().marks.some(mount)).toBe(true);expect(shot().marks.some(tip)).toBe(true);expect(shot().lights).toEqual([]);
  edit(seven,tx,34,'.');expect(shot().marks.some(mount)).toBe(false);edit(seven,tx,34,'#');
  edit(seven,tx,ty-1,'#');expect(shot().marks.some(mount)).toBe(false);edit(seven,tx,ty-1,'.');
  seven.ents!.push({...seven.ents!.find(e=>e.type==='anchor')!});expect(shot().marks.some(mount)).toBe(false);
});
test('Native real pale facet is flush to its supported ICE collider; prior phases never show fractured contact',()=>{
  const {seven}=setup(),[a,b,f]=L.facet,v=p(f),w=p(b-a+1),u=p(a);
  expect(seven.rows[f]?.slice(a,b+1)).toBe('I'.repeat(b-a+1));
  const frame=(phase:TrackContinuousPhase)=>draw(c=>trackContinuousFacetFrame(c,u,v,w,phase)).marks;
  const idle=frame('idle');expect(idle.length).toBeGreaterThan(12);
  for(const phase of ['armed','wall','swap','flight','miss'] as const)expect(frame(phase)).toEqual(idle);
  expect(frame('bounce').slice(0,idle.length)).toEqual(idle);expect(frame('bounce').length).toBeGreaterThan(idle.length);
  for(const phase of ['idle','bounce','hook','earned'] as const)expect(frame(phase).every(k=>k.x>=u&&k.x+k.w<=u+w&&k.y>=v&&k.y+k.h<=v+8)).toBe(true);
});
test('Plain grounded staff and continuous cloth are distinct; local flag appears only after complete native proof',()=>{
  const {seven,shot}=setup(),[x,y]=L.read,u=p(x+.5),v=p(y+1),foot=(k:Mark)=>k.x===u-7&&k.y===v-4&&k.w===15&&k.h===4;
  expect(shot().marks.some(foot)).toBe(true);
  expect(draw(c=>trackContinuousFlagFrame(c,u,v,false)).marks).toEqual([]);
  const m=draw(c=>trackContinuousFlagFrame(c,u,v,true)).marks;expect(m.length).toBeGreaterThan(30);
  expect(m.every(k=>k.x>=u&&k.x+k.w<=u+30&&k.y>=v-44&&k.y+k.h<=v-20)).toBe(true);
  edit(seven,x,y+1,'.');expect(shot().marks.some(foot)).toBe(false);
});
test('Actual catch is supported across the complete trial, real high ledge braces terminate at the physical bed',()=>{
  const {seven,shot}=setup(),[a,b,f]=L.catch,v=p(f),mesh=(k:Mark)=>k.ink==='#a39689'&&k.y===v-8&&k.x>=p(a)&&k.x<p(b+1);
  expect(seven.rows[f]?.slice(a,b+1)).toBe('#'.repeat(b-a+1));expect(shot().marks.filter(mesh).length).toBeGreaterThan(p(b-a+1)-2);
  const tx=L.ledge[0],u=p(tx+.5),top=p(L.ledge[2]+1),post=(k:Mark)=>k.x===u-4&&k.y===top&&k.w===9&&k.h===v-top;
  expect(shot().marks.some(post)).toBe(true);edit(seven,tx,f,'.');expect(shot().marks.some(post)).toBe(false);
});
test('Previous native art preserved, exact lower seam only; future sealed faces have no decorative preview',()=>{
  const {five,six,seven,shot}=setup(),old=makePamirTrack06(true),prior=pamirTrackRingsArchitecture(six,five,six,base),prefix=draw(prior),wrapped=()=>pamirTrackContinuousArchitecture(six,six,seven,prior),result=draw(wrapped());
  expect(result.marks.slice(0,prefix.marks.length)).toEqual(prefix.marks);expect(result.lights).toEqual(prefix.lights);
  expect(pamirTrackContinuousArchitecture(old,old,seven,prior)).toBe(prior);
  expect(result.marks.length).toBeGreaterThan(prefix.marks.length);
  expect(seven.rows[L.futureWest[1]]?.[0]).toBe('#');expect(seven.rows[L.futureEast[1]]?.[L.futureEast[0]]).toBe('#');
  expect(shot().marks.every(k=>k.x>=p(2)&&k.x+k.w<=p(89))).toBe(true);
  edit(six,L.prior[0],L.prior[2],'#');expect(wrapped()).toBe(prior);
});
