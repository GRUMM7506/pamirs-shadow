import {describe,it,expect} from 'vitest';
import {TILE} from '../src/config';
import {pamirCopperArchitecture} from '../src/gfx/expedition-pamir-copper';
import {copperVaneFrame,copperFrostFrame,copperFrameNote} from '../src/gfx/pamir-copper';
import {makePamirCopper} from '../src/world/expedition-pamir-copper';
import {makeObservatoryShutter} from '../src/world/expedition-observatory-shutter';
import {makePamirReturnVane} from '../src/world/expedition-return-vane';
import {PAMIR_COPPER_LAYOUT as L,PAMIR_COPPER_WIND as MAX,pamirCopperWind} from '../src/world/copper-route';
import {copperLinked} from '../src/story/expedition-copper-route';
import type {SceneGlow} from '../src/gfx/scenery';
type Mark={col:string,x:number,y:number,w:number,h:number};
function cap(f:(c:CanvasRenderingContext2D,lights:SceneGlow[])=>void):{marks:Mark[],lights:SceneGlow[]}{
 const marks:Mark[]=[],lights:SceneGlow[]=[];
 const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push({col:c.fillStyle,x,y,w,h});}};
 f(c as unknown as CanvasRenderingContext2D,lights);return{marks,lights};
}
const r=makePamirCopper(true,true),s=makeObservatoryShutter(true,true),v=makePamirReturnVane(true,true,true);
describe('Copper native art',()=>{
 it('renders actual paired collars and keeps original old painter and lights as identical prefix',()=>{
  const base=(c:CanvasRenderingContext2D,lights:SceneGlow[])=>{c.fillStyle='#dedede';c.fillRect(1,2,3,4);lights.push({x:4,y:5,r:6,a:.3,color:'#fff',flicker:0});};
  expect(copperLinked(r,s,'shutter')).toBe(true);expect(copperLinked(r,v,'vane')).toBe(true);
  expect(pamirCopperArchitecture(makeObservatoryShutter(true),r,undefined,v,base)).toBe(base);
  expect(pamirCopperArchitecture(makePamirReturnVane(true,true),r,s,undefined,base)).toBe(base);
  const before=cap(base);
  for(const old of [s,v]){
   const after=cap(pamirCopperArchitecture(old,r,s,v,base)!);
   expect(after.marks.slice(0,before.marks.length)).toEqual(before.marks);
   expect(after.lights).toEqual(before.lights);
   expect(after.marks.length).toBeGreaterThan(before.marks.length);
  }
  expect(pamirCopperArchitecture(s,{...r,secret:false},s,v,base)).toBe(base);
 });
 it('suspends the actual single native ring from real rock, never creates another ring',()=>{
  const [tx,ty]=L.ring,x=(tx+.5)*TILE;
  const actual=r.ents?.filter(e=>e.type==='anchor');
  expect(actual?.length).toBe(1);
  expect(actual?.[0]).toMatchObject({x:tx,y:ty});
  let roof=ty-1;while(r.rows[roof]?.[tx]==='.')roof--;
  expect(r.rows[roof]?.[tx]).toBe('#');
  const {marks}=cap(pamirCopperArchitecture(r,r,s,v)!);
  expect(marks.some(m=>m.x===x-9&&m.y===(roof+1)*TILE&&m.w===19&&m.h===6)).toBe(true);
  const missing={...r,ents:r.ents?.filter(e=>e.type!=='anchor')};
  expect(cap(pamirCopperArchitecture(missing,missing,s,v)!).marks.some(m=>m.x===x-9&&m.y===(roof+1)*TILE&&m.w===19&&m.h===6)).toBe(false);
 });
 it('reflects exact native wind sign and strength in vane shape and frost strip without phase-coded answers',()=>{
  const [tx,ty]=L.control,x=(tx+.5)*TILE,f=(ty+1)*TILE,y=f-40;
  const [rx,ry]=L.ring;
  const sample=(t:number)=>pamirCopperWind((rx+.5)*TILE,(ry+.5)*TILE,t);
  const t1=Array.from({length:700},(_,i)=>i).find(t=>sample(t)>MAX*.5)!;
  const t2=Array.from({length:700},(_,i)=>i).find(t=>sample(t)<-MAX*.5)!;
  expect(sample(t1)).toBeGreaterThan(0);expect(sample(t2)).toBeLessThan(0);
  const right=cap(c=>copperVaneFrame(c,x,y,sample(t1),'ready',MAX)).marks;
  const left=cap(c=>copperVaneFrame(c,x,y,sample(t2),'ready',MAX)).marks;
  const tail=(ms:Mark[])=>ms.filter(m=>m.col==='#638a88');
  expect(tail(right).every(m=>m.x>x)).toBe(true);expect(tail(left).every(m=>m.x<x)).toBe(true);
  expect(tail(right).length).toBeGreaterThan(2);expect(tail(left).length).toBeGreaterThan(2);
  expect(right).toEqual(cap(c=>copperVaneFrame(c,x,y,sample(t1),'earned',MAX)).marks);
  const frostL=cap(c=>copperFrostFrame(c,x,f,-MAX,'ready',MAX)).marks;
  const frostR=cap(c=>copperFrostFrame(c,x,f,MAX,'ready',MAX)).marks;
  expect(frostL).not.toEqual(frostR);
  expect(frostL).toEqual(cap(c=>copperFrostFrame(c,x,f,-MAX,'earned',MAX)).marks);
  expect(cap(c=>copperVaneFrame(c,x,y,0,'ready',MAX)).marks).not.toEqual(right);
 });
 it('actual hard catch only, no airborne fake decks and no new lights',()=>{
  const [l,h,floor]=L.catch;
  expect(r.rows[floor]?.slice(l,h+1)).toBe('#'.repeat(h-l+1));
  const {marks,lights}=cap(pamirCopperArchitecture(r,r,s,v)!);
  expect(marks.some(m=>m.x===l*TILE&&m.y===floor*TILE-4&&m.w===16)).toBe(true);
  expect(lights).toEqual([]);
 });
 it('opens grounded copper frame and exposes hand inscription only after receipt',()=>{
  const [tx,ty]=L.read,x=(tx+.5)*TILE,f=(ty+1)*TILE;
  expect(r.rows[ty+1]?.[tx]).toBe('#');
  const before=cap(c=>copperFrameNote(c,x,f,false)).marks,after=cap(c=>copperFrameNote(c,x,f,true)).marks;
  expect(before.some(m=>m.col==='#ad8668')).toBe(false);expect(after.some(m=>m.col==='#ad8668')).toBe(true);
  expect(after.some(m=>m.x===x+22&&m.w===10&&m.h===30)).toBe(true);
  expect(before.filter(m=>m.y+m.h===f)).toEqual(after.filter(m=>m.y+m.h===f));
 });
});
