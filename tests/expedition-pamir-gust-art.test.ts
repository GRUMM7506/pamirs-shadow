import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {trackGustFlagFrame,trackGustSailFrame} from '../src/gfx/pamir-track-gust';
import {pamirTrackGustArchitecture} from '../src/gfx/expedition-pamir-gust';
import {makePamirTrack} from '../src/world/expedition-pamir-track';
import {makePamirTrack02} from '../src/world/expedition-pamir-track02';
import {PAMIR_TRACK02_LAYOUT as L,PAMIR_TRACK02_WIND,pamirTrack02Wind} from '../src/world/pamir-track02-route';
import {trackTwoLinked} from '../src/story/expedition-pamir-track-two-route';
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
test('Both actual wind banners continuously bend with signed native wind strength; lower tassel stays near true floor',()=>{
  const u=p(21.5),v=p(28);
  const marks=(wind:number,stage:'first'|'second'='first',settled=false,max=.3)=>draw(c=>trackGustFlagFrame(c,u,v,wind,stage,settled,max)).marks;
  const left=marks(-.3),right=marks(.3),lull=marks(.15),zero=marks(0);
  expect(left.some(k=>k.x<=u-30)).toBe(true);expect(left.every(k=>k.x+k.w<=u+5)).toBe(true);
  expect(right.some(k=>k.x>=u+30)).toBe(true);expect(right.every(k=>k.x>=u-3)).toBe(true);
  expect(lull.every(k=>k.x+k.w<=u+25)).toBe(true);expect(zero.every(k=>k.x+k.w<=u+8)).toBe(true);
  expect(right.every(k=>k.y>=v-33&&k.y+k.h<=v)).toBe(true);
  expect(zero.every(k=>k.y>=v-33&&k.y+k.h<=v)).toBe(true);
  expect(right.some(k=>k.y>=v-12&&k.x>=u+10)).toBe(true);
  expect(left.some(k=>k.y>=v-12&&k.x<=u-10)).toBe(true);
  expect(marks(.15,'first',true)).toEqual(lull); // actual wind not changed by success
  expect(marks(.46,'first',false,.46)).toEqual(right); // supplied real peak
  expect(marks(.3,'second')).not.toEqual(right);
  expect(marks(NaN)).toEqual([]);
});
test('Actual first sail gathers progressively on the same real roller and retains compact folded fabric at completion',()=>{
  const u=p(74.5),v=p(10);
  const m=(q:number,folded:boolean)=>draw(c=>trackGustSailFrame(c,u,v,q,folded)).marks;
  const open=m(0,false),part=m(.5,false),fold=m(1,true);
  const cloth=(a:Mark[])=>a.filter(k=>k.ink==='#a4615e');
  expect(cloth(open).length).toBeGreaterThan(cloth(part).length);
  expect(cloth(part).length).toBeGreaterThan(cloth(fold).length);
  expect(fold).toEqual(m(0,true)); // recorded real fold is stable local result
  for(const a of [open,part,fold]){
    expect(a.every(k=>k.x>=u-28&&k.x+k.w<=u+30&&k.y>=v-45&&k.y+k.h<=v+2)).toBe(true);
    expect(a.some(k=>k.x===u+17&&k.y===v-45&&k.w===11&&k.h===9)).toBe(true);
    expect(a.some(k=>k.w>1&&k.y===v&&k.h>=3)).toBe(false);
  }
});

function edit(r:RoomDef,x:number,y:number,t:string){r.rows[y]=r.rows[y]!.slice(0,x)+t+r.rows[y]!.slice(x+1);}
const glow:SceneGlow={x:1,y:2,r:20,a:.2,color:'#fff',flicker:0};
const base:Painter=(c,g)=>{c.fillRect(8,10,3,4);g.push(glow);};
function setup(){
  const one=makePamirTrack(true,true),two=makePamirTrack02(true);
  expect(trackTwoLinked(one,two)).toBe(true);
  return {one,two,shot:()=>draw(pamirTrackGustArchitecture(two,one,two,base))};
}
test('Real native wind sampled from each actual field drives the respective physical banner in opposite directions',()=>{
  const [a,b]=L.zones;
  const w=(q:readonly[number,number,number,number],t:number)=>pamirTrack02Wind(p((q[0]+q[1])/2),p((q[2]+q[3])/2),t);
  for(const t of [0,79,235,314]){
    const first=w(a,t),second=w(b,t);
    expect(first).toBeLessThan(0);expect(second).toBeGreaterThan(0);
    const l=draw(c=>trackGustFlagFrame(c,100,100,first,'first',false,PAMIR_TRACK02_WIND)).marks;
    const r=draw(c=>trackGustFlagFrame(c,100,100,second,'second',false,PAMIR_TRACK02_WIND)).marks;
    expect(Math.min(...l.map(k=>k.x))).toBeLessThan(91);expect(Math.max(...r.map(k=>k.x+k.w))).toBeGreaterThan(109);
  }
});
test('Both genuine flag poles and the empty sail rack stand on exact dry ground; no cached moving textiles or future preview',()=>{
  const {two,shot}=setup(),m=shot().marks;
  for(const [x,y] of [L.first,L.second]){
    const u=p(x+.5),v=p(y+1),foot=(k:Mark)=>k.x===u-7&&k.y===v-4&&k.w===15&&k.h===4;
    expect(m.some(foot)).toBe(true);
    edit(two,x,y+1,'.');expect(shot().marks.some(foot)).toBe(false);edit(two,x,y+1,'#');
  }
  const [x,y]=L.sail,u=p(x+.5),v=p(y+1);
  const foot=(k:Mark)=>k.x===u-25-7&&k.y===v-4&&k.w===15&&k.h===4;
  expect(m.some(foot)).toBe(true);edit(two,x,y+1,'.');expect(shot().marks.some(foot)).toBe(false);edit(two,x,y+1,'#');
  expect(shot().lights).toEqual([]);
  expect(m.some(k=>k.ink==='#a4615e'||k.ink==='#527284')).toBe(false);
  expect(two.rows[L.track03[2]]?.slice(L.track03[0],L.track03[1]+1)).toBe('#'.repeat(L.track03[1]-L.track03[0]+1));
  expect(m.every(k=>!(k.x>=p(L.track03[0])&&k.x<p(L.track03[1]+1)&&k.y<p(1)))).toBe(true);
});
test('Exact prior Track01 painter remains prefix; only genuine linked collar is trimmed, malformation keeps prior art untouched',()=>{
  const {one,two}=setup(),prefix=draw(base),paint=()=>draw(pamirTrackGustArchitecture(one,one,two,base)),result=paint();
  expect(result.marks.slice(0,prefix.marks.length)).toEqual(prefix.marks);expect(result.lights).toEqual(prefix.lights);
  expect(result.marks.length).toBeGreaterThan(prefix.marks.length);
  const [x,t]=L.prior;edit(one,x,t,'#');expect(paint()).toEqual(prefix);
});

test('Real lower and upper safety meshes cover only actual one-way catches with hard bed and rooted short clamps',()=>{
  const {two,shot}=setup();
  for(const [a,b,f] of [L.lowerNet,L.upperNet]){
    const u=p(a+.5),v=p(f),l=p(a),r=p(b+1),mesh=(k:Mark)=>k.ink==='#a39689'&&k.y===v+4&&k.x>=l&&k.x<r;
    const foot=(k:Mark)=>k.x===u-7&&k.y===p(f+1)-4&&k.w===15&&k.h===4;
    const marks=shot().marks;
    expect(two.rows[f]?.slice(a,b+1)).toBe('='.repeat(b-a+1));
    expect(two.rows[f+1]?.slice(a,b+1)).toBe('#'.repeat(b-a+1));
    expect(marks.filter(mesh).length).toBeGreaterThan(r-l-2);
    expect(marks.filter(mesh).every(k=>k.x+k.w<=r)).toBe(true);
    expect(marks.some(foot)).toBe(true);
    edit(two,a,f,'.');expect(shot().marks.filter(mesh).length).toBeLessThan(6);edit(two,a,f,'=');
    edit(two,a,f+1,'.');expect(shot().marks.some(foot)).toBe(false);edit(two,a,f+1,'#');
  }
});

test('Upper hard ledges over actual open underpass have rooted knees to the real stone bed rather than floating slabs',()=>{
  const {two,shot}=setup(),f=16,v=p(f);
  for(const tx of [89,94,98,112]){
    const u=p(tx+.5),post=(k:Mark)=>k.x===u-4&&k.y===p(11)&&k.w===9&&k.h===v-p(11);
    expect(shot().marks.some(post)).toBe(true);
    edit(two,tx,16,'.');expect(shot().marks.some(post)).toBe(false);edit(two,tx,16,'#');
  }
});

test('New genuine near retry lip is independently braced to actual upper right shelf, not an imaginary platform or the safety mesh',()=>{
  const {two,shot}=setup(),[a,b,f]=L.upperNearRecovery,u=p(b+.5),v=p(f-2);
  const mount=(k:Mark)=>k.x===u-6&&k.y===v&&k.w===13&&k.h===6;
  expect(two.rows[f]?.slice(a,b+1)).toBe('='.repeat(b-a+1));expect(two.rows[f-3]?.[b]).toBe('#');
  expect(shot().marks.some(mount)).toBe(true);
  edit(two,a,f,'.');expect(shot().marks.some(mount)).toBe(false);edit(two,a,f,'=');
  edit(two,b,f-3,'.');expect(shot().marks.some(mount)).toBe(false);edit(two,b,f-3,'#');
});
