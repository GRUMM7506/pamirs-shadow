import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {pamirTrackLeeArchitecture} from '../src/gfx/expedition-pamir-lee';
import {pamirTrackShadowArchitecture} from '../src/gfx/expedition-pamir-shadow';
import {trackLeeCarriageFrame,trackLeeWindFrame,trackLeePologFrame,type TrackLeePhase} from '../src/gfx/pamir-track-lee';
import {makePamirTrack09} from '../src/world/expedition-pamir-track09';
import {makePamirTrack08} from '../src/world/expedition-pamir-track08';
import {makePamirTrack07} from '../src/world/expedition-pamir-track07';
import {PAMIR_TRACK09_LAYOUT as L,PAMIR_TRACK09_WIND,PAMIR_TRACK09_LEE_WIND} from '../src/world/pamir-track09-route';
import {trackNineLinked} from '../src/story/expedition-pamir-track-nine-route';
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
  const seven=makePamirTrack07(true,true),eight=makePamirTrack08(true,true),nine=makePamirTrack09(true);
  expect(trackNineLinked(eight,nine)).toBe(true);
  return {seven,eight,nine,shot:()=>draw(pamirTrackLeeArchitecture(nine,eight,nine,base))};
}
test('Native single trolley physically suspended from actual roof; exact body-mounted cloth shifts with same collider and not phase',()=>{
  const {nine,shot}=setup(),{x,y,w,dx}=L.platform,a=x+dx,b=x+w-1,u=p(a+.5),top=p(3);
  expect(nine.ents?.filter(e=>e.type==='platform')).toHaveLength(1);expect(nine.ents?.find(e=>e.type==='platform')).toMatchObject(L.platform);
  const mount=(k:Mark)=>k.x===u-8&&k.y===top&&k.w===17&&k.h===5;
  expect(shot().marks.some(mount)).toBe(true);expect(shot().lights).toEqual([]);
  edit(nine,b,2,'.');expect(shot().marks.some(mount)).toBe(false);
  const frame=(lx:number,phase:TrackLeePhase,wind=PAMIR_TRACK09_WIND)=>draw(c=>trackLeeCarriageFrame(c,lx,p(y),p(w),wind,phase,PAMIR_TRACK09_WIND)).marks;
  const m=frame(p(x),'idle');expect(m.length).toBeGreaterThan(40);
  for(const ph of ['armed','lee','braking','earned','miss'] as const)expect(frame(p(x),ph)).toEqual(m);
  expect(frame(p(x+dx),'lee')).toEqual(m.map(k=>({...k,x:k.x+p(dx)})));
  expect(frame(p(x),'idle',-.78)).not.toEqual(m);
  expect(m.every(k=>k.y>=p(y)-33&&k.y+k.h<p(11))).toBe(true);
});
test('Local wind shape follows actual signed exposure and attenuation, without ambient weather or independent timing',()=>{
  const a=p(60),v=p(11),w=p(4),frame=(wind:number,f:number)=>draw(c=>trackLeeWindFrame(c,a,v,w,wind,f,PAMIR_TRACK09_WIND)).marks;
  const exposed=frame(PAMIR_TRACK09_WIND,1),lee=frame(PAMIR_TRACK09_WIND,PAMIR_TRACK09_LEE_WIND/PAMIR_TRACK09_WIND);
  expect(exposed.length).toBeGreaterThan(10);expect(lee.length).toBeGreaterThan(0);expect(lee.length).toBeLessThan(exposed.length);
  expect(frame(-PAMIR_TRACK09_WIND,1)).not.toEqual(exposed);expect(frame(0,1)).toEqual([]);expect(frame(.78,0)).toEqual([]);
  expect([...exposed,...lee].every(k=>k.x>=a&&k.x+k.w<=a+w&&k.y>=v-45&&k.y+k.h<=v)).toBe(true);
});
test('True needle row unchanged; braking band only on actual ICE and grounded catch keeps ordinary return honest',()=>{
  const {nine,shot}=setup(),[a,b,f]=L.spikes,[bl,bh,bf]=L.brake,[cl,ch,cf]=L.catch,v=p(cf);
  expect(nine.rows[f]?.slice(a,b+1)).toBe('^'.repeat(b-a+1));expect(nine.rows[bf]?.slice(bl,bh+1)).toBe('I'.repeat(bh-bl+1));
  const brake=(k:Mark)=>k.x>=p(bl)&&k.x<p(bh+1)&&k.y===p(bf)-3&&k.w===4&&k.h===3;
  expect(shot().marks.some(brake)).toBe(true);edit(nine,bl,bf,'.');expect(shot().marks.some(brake)).toBe(false);
  expect(nine.rows[cf]?.slice(cl,ch+1)).toBe('#'.repeat(ch-cl+1));
  const mesh=(k:Mark)=>k.ink==='#a39689'&&k.y===v-8&&k.x>=p(cl)&&k.x<p(ch+1);
  expect(shot().marks.filter(mesh).length).toBeGreaterThan(p(ch-cl+1)-2);
});
test('Only complete genuine local proof renders fastening on grounded canopy mount',()=>{
  const {nine,shot}=setup(),[tx,y]=L.read,x=p(tx+.5)+8,v=p(y+1),foot=(k:Mark)=>k.x===x-19-7&&k.y===v-4&&k.w===15&&k.h===4;
  expect(shot().marks.some(foot)).toBe(true);expect(draw(c=>trackLeePologFrame(c,p(tx+.5),v,false)).marks).toEqual([]);
  const m=draw(c=>trackLeePologFrame(c,p(tx+.5),v,true)).marks;expect(m.length).toBeGreaterThan(20);
  expect(m.every(k=>k.x>=x-18&&k.x+k.w<=x+19&&k.y>=v-37&&k.y+k.h<=v-18)).toBe(true);
  edit(nine,tx,y+1,'.');expect(shot().marks.some(foot)).toBe(false);
});
test('Prior art exact prefix and only true reciprocal new upper western collar; future roof remains sealed',()=>{
  const {seven,eight,nine,shot}=setup(),old=makePamirTrack08(true),prior=pamirTrackShadowArchitecture(eight,seven,eight,base),prefix=draw(prior),wrap=()=>pamirTrackLeeArchitecture(eight,eight,nine,prior),next=draw(wrap());
  expect(next.marks.slice(0,prefix.marks.length)).toEqual(prefix.marks);expect(next.lights).toEqual(prefix.lights);expect(next.marks.length).toBeGreaterThan(prefix.marks.length);
  expect(pamirTrackLeeArchitecture(old,old,nine,prior)).toBe(prior);
  const [a,b,f]=L.future;expect(nine.rows[f]?.slice(a,b+1)).toBe('#'.repeat(b-a+1));
  expect(shot().marks.every(k=>!(k.x>=p(a)&&k.x<p(b+1)&&k.y<p(1)))).toBe(true);
  edit(eight,L.prior[0],L.prior[1],'#');expect(wrap()).toBe(prior);
});
