import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {pamirTrackSnowArchitecture} from '../src/gfx/expedition-pamir-snow';
import {pamirTrackLeeArchitecture} from '../src/gfx/expedition-pamir-lee';
import {trackSnowBandFrame,trackSnowFacetFrame,trackSnowRopeFrame} from '../src/gfx/pamir-track-snow';
import {makePamirTrack10} from '../src/world/expedition-pamir-track10';
import {makePamirTrack09} from '../src/world/expedition-pamir-track09';
import {makePamirTrack08} from '../src/world/expedition-pamir-track08';
import {PAMIR_TRACK10_LAYOUT as L} from '../src/world/pamir-track10-route';
import {trackTenLinked} from '../src/story/expedition-pamir-track-ten-route';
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
  const eight=makePamirTrack08(true,true),nine=makePamirTrack09(true,true),ten=makePamirTrack10(true);
  expect(trackTenLinked(nine,ten)).toBe(true);
  return {eight,nine,ten,shot:()=>draw(pamirTrackSnowArchitecture(ten,nine,ten,base))};
}
test('Two real native ring sprites have physical roof chain mounts and no duplicate hook or glow',()=>{
  const {ten,shot}=setup();expect(ten.ents?.filter(e=>e.type==='anchor').map(e=>[e.x,e.y])).toEqual([L.first,L.second]);
  for(const [tx,ty] of [L.first,L.second]){
    const u=p(tx+.5),top=p(35),end=p(ty+.5)-4,mount=(k:Mark)=>k.x===u-9&&k.y===top&&k.w===19&&k.h===7,
      tip=(k:Mark)=>k.x===u-3&&k.y===end-4&&k.w===7&&k.h===5;
    expect(shot().marks.some(mount)).toBe(true);expect(shot().marks.some(tip)).toBe(true);
    edit(ten,tx,34,'.');expect(shot().marks.some(mount)).toBe(false);edit(ten,tx,34,'#');
    edit(ten,tx,ty-1,'#');expect(shot().marks.some(mount)).toBe(false);edit(ten,tx,ty-1,'.');
  }
  expect(shot().lights).toEqual([]);
});
test('Real Ice facet flush with collider; snow bands only genuine hard supports and earned compressed marks',()=>{
  const {ten}=setup(),[a,b,f]=L.facet,v=p(f),w=p(b-a+1),u=p(a);
  expect(ten.rows[f]?.slice(a,b+1)).toBe('I'.repeat(b-a+1));
  const idle=draw(c=>trackSnowFacetFrame(c,u,v,w,false)).marks,bounced=draw(c=>trackSnowFacetFrame(c,u,v,w,true)).marks;
  expect(bounced.slice(0,idle.length)).toEqual(idle);expect(bounced.length).toBeGreaterThan(idle.length);
  expect(bounced.every(k=>k.x>=u&&k.x+k.w<=u+w&&k.y>=v&&k.y+k.h<=v+8)).toBe(true);
  for(const [i,[l,h,fy]] of [L.band1,L.band2,L.band3].entries()){
    expect(ten.rows[fy]?.slice(l,h+1)).toBe('#'.repeat(h-l+1));
    const frame=(earned:boolean)=>draw(c=>trackSnowBandFrame(c,p(l),p(fy),p(h-l+1),i as 0|1|2,earned)).marks;
    const m=frame(false),n=frame(true);expect(n.slice(0,m.length)).toEqual(m);expect(n.length).toBeGreaterThan(m.length);
    expect(n.every(k=>k.x>=p(l)&&k.x+k.w<=p(h+1)&&k.y>=p(fy)-7&&k.y+k.h<=p(fy))).toBe(true);
  }
});
test('Rope mount actually grounded and side pulley over real air; lower spare loop only durable release',()=>{
  const {ten,shot}=setup(),[tx,y]=L.rope,u=p(tx+.5),v=p(y+1),pulley=u+64,foot=(k:Mark)=>k.x===u-7&&k.y===v-4&&k.w===15&&k.h===4;
  expect(shot().marks.some(foot)).toBe(true);
  const [,,cf]=L.catch;for(let f=y+1;f<cf;f++)expect(ten.rows[f]?.[tx+4]).toBe('.');expect(ten.rows[cf]?.[tx+4]).toBe('#');
  const closed=draw(c=>trackSnowRopeFrame(c,u,v,false)).marks,opened=draw(c=>trackSnowRopeFrame(c,u,v,true)).marks;
  expect(closed.every(k=>k.y+k.h<=v+2)).toBe(true);expect(opened.some(k=>k.y>p(cf)-26&&Math.abs(k.x-pulley)<8)).toBe(true);
  expect(opened.filter(k=>k.y>v+2).every(k=>k.x>=pulley-7&&k.x+k.w<=pulley+9&&k.y+k.h<p(cf))).toBe(true);
  edit(ten,tx+4,cf,'.');expect(shot().marks.some(foot)).toBe(false);
});
test('Mixed full lower catch has true two hard mats with deliberate actual mouth clear, no ghost shelf',()=>{
  const {ten,shot}=setup(),[a,b,f]=L.catch,[l,h]=L.bottom,v=p(f),mesh=(k:Mark)=>k.ink==='#a39689'&&k.y===v-8;
  expect(ten.rows[f]?.slice(l,h+1)).toBe('='.repeat(h-l+1));
  expect(ten.rows[f]?.slice(a,l)).toBe('#'.repeat(l-a));expect(ten.rows[f]?.slice(h+1,b+1)).toBe('#'.repeat(b-h));
  const m=shot().marks.filter(mesh);expect(m.length).toBeGreaterThan(p(b-a+1-(h-l+1))-5);
  expect(m.every(k=>k.x<p(l)||k.x>=p(h+1))).toBe(true);
});
test('Prior windbreak art preserved as prefix, exact new roof treads only; sealed future Rope roof has no preview',()=>{
  const {eight,nine,ten,shot}=setup(),old=makePamirTrack09(true),prior=pamirTrackLeeArchitecture(nine,eight,nine,base),prefix=draw(prior),wrap=()=>pamirTrackSnowArchitecture(nine,nine,ten,prior),next=draw(wrap());
  expect(next.marks.slice(0,prefix.marks.length)).toEqual(prefix.marks);expect(next.lights).toEqual(prefix.lights);expect(next.marks.length).toBeGreaterThan(prefix.marks.length);
  expect(pamirTrackSnowArchitecture(old,old,ten,prior)).toBe(prior);
  const [a,b,f]=L.future;expect(ten.rows[f]?.slice(a,b+1)).toBe('#'.repeat(b-a+1));
  expect(shot().marks.every(k=>!(k.x>=p(a)&&k.x<p(b+1)&&k.y<p(1)))).toBe(true);
  edit(nine,L.prior[0],L.prior[2],'#');expect(wrap()).toBe(prior);
});
