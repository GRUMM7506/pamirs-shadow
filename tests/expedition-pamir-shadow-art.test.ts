import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {pamirTrackShadowArchitecture} from '../src/gfx/expedition-pamir-shadow';
import {pamirTrackContinuousArchitecture} from '../src/gfx/expedition-pamir-continuous';
import {trackShadowProjectionFrame,trackShadowTentFrame,trackShadowVeilFrame,type TrackShadowPhase} from '../src/gfx/pamir-track-shadow';
import {makePamirTrack08} from '../src/world/expedition-pamir-track08';
import {makePamirTrack07} from '../src/world/expedition-pamir-track07';
import {makePamirTrack06} from '../src/world/expedition-pamir-track06';
import {PAMIR_TRACK08_LAYOUT as L} from '../src/world/pamir-track08-route';
import {trackEightLinked} from '../src/story/expedition-pamir-track-eight-route';
import type {RoomDef} from '../src/world/room';
import type {SceneGlow} from '../src/gfx/scenery';
type Mark={x:number;y:number;w:number;h:number;ink:string;alpha:number};
type Painter=(c:CanvasRenderingContext2D,g:SceneGlow[])=>void;
function draw(p:Painter|undefined){
  const marks:Mark[]=[],lights:SceneGlow[]=[],stack:number[]=[];
  const c={fillStyle:'',globalAlpha:1,save(){stack.push(this.globalAlpha);},restore(){this.globalAlpha=stack.pop()??1;},fillRect(x:number,y:number,w:number,h:number){marks.push({x,y,w,h,ink:c.fillStyle,alpha:c.globalAlpha});}};
  p?.(c as unknown as CanvasRenderingContext2D,lights);return {marks,lights,alpha:c.globalAlpha};
}
const p=(x:number)=>Math.round(x*TILE);
function edit(r:RoomDef,x:number,y:number,t:string){r.rows[y]=r.rows[y]!.slice(0,x)+t+r.rows[y]!.slice(x+1);}
const glow:SceneGlow={x:1,y:2,r:20,a:.2,color:'#fff',flicker:0};
const base:Painter=(c,g)=>{c.fillRect(8,10,3,4);g.push(glow);};
function setup(){
  const six=makePamirTrack06(true,true),seven=makePamirTrack07(true,true),eight=makePamirTrack08(true);
  expect(trackEightLinked(seven,eight)).toBe(true);
  return {six,seven,eight,shot:()=>draw(pamirTrackShadowArchitecture(eight,seven,eight,base))};
}
test('Projection uses actual native collider coordinates; every proof phase is exactly identical',()=>{
  const {eight}=setup(),{x,w,dx}=L.platform,f=L.shadowPlane[2]+1,a=p(x),v=p(f),width=p(w);
  expect(eight.ents?.filter(e=>e.type==='platform')).toHaveLength(1);
  expect(eight.ents?.find(e=>e.type==='platform')).toMatchObject(L.platform);
  const frame=(q:number,phase:TrackShadowPhase)=>draw(c=>trackShadowProjectionFrame(c,q,v,width,phase)).marks;
  const m=frame(a,'idle');expect(m.length).toBeGreaterThan(10);
  for(const phase of ['armed','boarded','ride','flight','earned','miss'] as const)expect(frame(a,phase)).toEqual(m);
  expect(m.every(k=>k.x>=a&&k.x+k.w<=a+width&&k.y>=v-12&&k.y+k.h<=v)).toBe(true);
  expect(frame(a+p(dx),'ride')).toEqual(m.map(k=>({...k,x:k.x+p(dx)})));
});
test('Only true hard catch supports receiving cloth, no duplicate moving deck or lights',()=>{
  const {eight,shot}=setup(),[a,b,row]=L.shadowPlane,f=row+1,v=p(f),band=(k:Mark)=>k.y===v-12&&k.x===p(a)+1&&k.w===p(b-a+1)-2&&k.ink==='#b6b1a5';
  expect(eight.rows[f]?.slice(a,b+1)).toBe('#'.repeat(b-a+1));
  expect(shot().marks.some(band)).toBe(true);expect(shot().lights).toEqual([]);
  edit(eight,a,f,'.');expect(shot().marks.some(band)).toBe(false);
});
test('Spatial foreground cutaway leaves fixed real overhead header unchanged, fades only hanging fabric',()=>{
  const {eight,shot}=setup(),[a,b,,roof]=L.overhang,x=p(a),top=p(roof+1),width=p(b-a+1),bottom=p(L.platform.y)+8;
  expect(eight.rows[roof]?.slice(a,b+1)).toBe('#'.repeat(b-a+1));
  const header=(k:Mark)=>k.x===x&&k.y===top-3&&k.w===width&&k.h===5;
  expect(shot().marks.some(header)).toBe(true);edit(eight,a,roof,'.');expect(shot().marks.some(header)).toBe(false);
  const frame=(n:number)=>draw(c=>trackShadowVeilFrame(c,x,top,width,bottom,n));
  const a0=frame(0),a1=frame(1);expect(a0.alpha).toBe(1);expect(a1.alpha).toBe(1);
  expect(a0.marks.map(({alpha:_,...k})=>k)).toEqual(a1.marks.map(({alpha:_,...k})=>k));
  expect(a1.marks.some(k=>k.alpha<.2&&k.y>top+5)).toBe(true);
  expect(a1.marks.filter(k=>k.y===top).every(k=>k.alpha===1)).toBe(true);
  expect(a1.marks.every(k=>k.x>=x&&k.x+k.w<=x+width&&k.y>=top&&k.y+k.h<=bottom)).toBe(true);
});
test('Grounded far tent blank until genuine ride; earned stitched outline stays inside canvas',()=>{
  const {eight,shot}=setup(),[tx,y]=L.read,cx=p(tx+.5),v=p(y+1),foot=(k:Mark)=>k.x===cx-29-7&&k.y===v-4&&k.w===15&&k.h===4;
  expect(shot().marks.some(foot)).toBe(true);expect(draw(c=>trackShadowTentFrame(c,cx,v,false)).marks).toEqual([]);
  const m=draw(c=>trackShadowTentFrame(c,cx,v,true)).marks;expect(m.length).toBeGreaterThan(30);
  expect(m.every(k=>k.x>=cx-18&&k.x+k.w<=cx+20&&k.y>=v-34&&k.y+k.h<=v-17)).toBe(true);
  edit(eight,tx,y+1,'.');expect(shot().marks.some(foot)).toBe(false);
});
test('Old art prefix is exact; only true new dry collar, future western gate stone',()=>{
  const {six,seven,eight,shot}=setup(),old=makePamirTrack07(true),prior=pamirTrackContinuousArchitecture(seven,six,seven,base),prefix=draw(prior),wrap=()=>pamirTrackShadowArchitecture(seven,seven,eight,prior),next=draw(wrap());
  expect(next.marks.slice(0,prefix.marks.length)).toEqual(prefix.marks);expect(next.lights).toEqual(prefix.lights);expect(next.marks.length).toBeGreaterThan(prefix.marks.length);
  expect(pamirTrackShadowArchitecture(old,old,eight,prior)).toBe(prior);
  const [x,t,b]=L.future;for(let y=t;y<=b;y++)expect(eight.rows[y]?.[x]).toBe('#');
  expect(shot().marks.every(k=>k.x>=p(2)&&k.x+k.w<=p(120))).toBe(true);
  edit(seven,L.prior[0],L.prior[1],'#');expect(wrap()).toBe(prior);
});
