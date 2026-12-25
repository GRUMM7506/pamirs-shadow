import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {trackIceFacetFrame,trackIceCrackFrame,type TrackIceReboundPhase} from '../src/gfx/pamir-track-ice-rebound';
import {pamirTrackIceReboundArchitecture} from '../src/gfx/expedition-pamir-ice-rebound';
import {makePamirTrack05} from '../src/world/expedition-pamir-track05';
import {makePamirTrack04} from '../src/world/expedition-pamir-track04';
import {PAMIR_TRACK05_LAYOUT as L} from '../src/world/pamir-track05-route';
import {trackFiveLinked} from '../src/story/expedition-pamir-track-five-route';
import type {RoomDef} from '../src/world/room';
import type {SceneGlow} from '../src/gfx/scenery';
type Painter=(c:CanvasRenderingContext2D,g:SceneGlow[])=>void;
type Mark={x:number;y:number;w:number;h:number;ink:string};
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
  const four=makePamirTrack04(true,true),five=makePamirTrack05(true);
  expect(trackFiveLinked(four,five)).toBe(true);
  return {four,five,shot:()=>draw(pamirTrackIceReboundArchitecture(five,four,five,base))};
}
test('Real pale facet is bounded to native physical ice contact; no early fracture or visual support above actual hit',()=>{
  const [a,b,f]=L.facet,l=p(a),r=p(b+1),v=p(f),w=r-l;
  const frame=(phase:TrackIceReboundPhase)=>draw(c=>trackIceFacetFrame(c,l,v,w,phase)).marks;
  const idle=frame('idle'),hit=frame('bounce');
  for(const phase of ['armed','flight','miss'] as const)expect(frame(phase)).toEqual(idle);
  expect(hit.slice(0,idle.length)).toEqual(idle);expect(hit.length).toBeGreaterThan(idle.length);
  expect(frame('returned')).toEqual(hit);expect(frame('earned')).toEqual(hit);
  expect(idle.some(k=>k.x===l&&k.y===v&&k.w===w&&k.h===9)).toBe(true);
  expect([idle,hit].every(m=>m.every(k=>k.x>=l&&k.x+k.w<=r&&k.y>=v&&k.y+k.h<=v+9))).toBe(true);
  expect(draw(c=>trackIceFacetFrame(c,NaN,v,w,'idle')).marks).toEqual([]);
});
test('True-angle crack appears only after earned actual supported reversal, fits the genuine two-tile low slate',()=>{
  const u=p(L.read[0]+.5),v=p(L.read[1]+1);
  expect(draw(c=>trackIceCrackFrame(c,u,v,false)).marks).toEqual([]);
  const marks=draw(c=>trackIceCrackFrame(c,u,v,true)).marks;
  expect(marks.length).toBeGreaterThan(30);
  expect(marks.every(k=>k.x>=u-15&&k.x+k.w<=u+17&&k.y>=v-32&&k.y+k.h<=v)).toBe(true);
  expect(marks.some(k=>k.ink==='#ccdce0')).toBe(true);
});
test('Raw genuine ice run and mounted strike pad only: actual ice streaks never cover void or cache earned angle',()=>{
  const {five,shot}=setup(),[a,b,f]=L.ice,[fl,fh,ff]=L.facet;
  const streak=(k:Mark)=>k.ink==='#86adbd'&&k.y===p(f)-2;
  expect(five.rows[f]?.slice(a,b+1)).toBe('I'.repeat(b-a+1));
  expect(five.rows[ff]?.slice(fl,fh+1)).toBe('I'.repeat(fh-fl+1));
  expect(shot().marks.filter(streak).length).toBeGreaterThan(20);
  expect(shot().marks.filter(streak).every(k=>k.x>=p(a)&&k.x+k.w<=p(b+1))).toBe(true);
  edit(five,a,f,'#');expect(shot().marks.filter(streak)).toEqual([]);edit(five,a,f,'I');
  expect(shot().marks.some(k=>k.ink==='#dce6e2'||k.ink==='#ccdce0')).toBe(false);
  expect(shot().lights).toEqual([]);
});
test('Actual returned note slate is anchored only on real one-way shelf; true pad base and lower catch are grounded',()=>{
  const {five,shot}=setup(),[x,y]=L.read,u=p(x+.5),v=p(y+1),foot=(k:Mark)=>k.x===u-12-7&&k.y===v-4&&k.w===15&&k.h===4;
  expect(shot().marks.some(foot)).toBe(true);edit(five,x,y+1,'.');expect(shot().marks.some(foot)).toBe(false);edit(five,x,y+1,'=');
  const [a,b,f]=L.catch,mat=(k:Mark)=>k.ink==='#a39689'&&k.y===p(f)-8&&k.x>=p(a)&&k.x<p(b+1);
  expect(five.rows[f]?.slice(a,b+1)).toBe('#'.repeat(b-a+1));
  expect(shot().marks.filter(mat).length).toBeGreaterThan(p(b-a+1)-2);
  const tx=L.facet[0],post=(k:Mark)=>k.x===p(tx+.5)-4&&k.y===p(44)&&k.w===9&&k.h===p(f-44);
  expect(shot().marks.some(post)).toBe(true);edit(five,tx,f,'.');expect(shot().marks.some(post)).toBe(false);
});
test('Old 04 second net/overhang painter prefix exact and only genuine linked side collar trim; sealed Track06 never previewed',()=>{
  const {four,five,shot}=setup(),prefix=draw(base),paint=()=>draw(pamirTrackIceReboundArchitecture(four,four,five,base)),result=paint();
  expect(result.marks.slice(0,prefix.marks.length)).toEqual(prefix.marks);expect(result.lights).toEqual(prefix.lights);
  expect(result.marks.length).toBeGreaterThan(prefix.marks.length);
  const [x,t]=L.prior;edit(four,x,t,'#');expect(paint()).toEqual(prefix);edit(four,x,t,'.');
  const [l,h,f]=L.future;
  expect(five.rows[f]?.slice(l,h+1)).toBe('#'.repeat(h-l+1));
  expect(shot().marks.every(k=>!(k.x>=p(l)&&k.x<p(h+1)&&k.y>=p(f-1)))).toBe(true);
});
