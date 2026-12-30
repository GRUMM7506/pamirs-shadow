import {describe,it,expect} from 'vitest';
import {TILE} from '../src/config';
import {pamirMailbagArchitecture} from '../src/gfx/expedition-pamir-mailbag';
import {mailbagLatchFrame,mailbagSuspendedFrame,mailbagTagFrame,mailbagDeckFrame} from '../src/gfx/pamir-mailbag';
import {makePamirMailbag} from '../src/world/expedition-pamir-mailbag';
import {makeWatchBoard} from '../src/world/expedition-watch-board';
import {makePamirScree} from '../src/world/expedition-pamir-scree';
import {PAMIR_MAILBAG_LAYOUT as L} from '../src/world/mailbag-route';
import {mailbagLinked} from '../src/story/expedition-mailbag-route';
import type {SceneGlow} from '../src/gfx/scenery';
type Mark={col:string,x:number,y:number,w:number,h:number};
function cap(f:(c:CanvasRenderingContext2D,lights:SceneGlow[])=>void):{marks:Mark[],lights:SceneGlow[]}{
 const marks:Mark[]=[],lights:SceneGlow[]=[];
 const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push({col:c.fillStyle,x,y,w,h});}};
 f(c as unknown as CanvasRenderingContext2D,lights);return{marks,lights};
}
const r=makePamirMailbag(true,true),b=makeWatchBoard(true,true,true),s=makePamirScree(true,true,true,true);
describe('Mailbag native art',()=>{
 it('physically strict paired collars preserve existing old painter and lights',()=>{
  const base=(c:CanvasRenderingContext2D,lights:SceneGlow[])=>{c.fillStyle='#dedede';c.fillRect(1,2,3,4);lights.push({x:4,y:5,r:6,a:.3,color:'#fff',flicker:0});};
  expect(mailbagLinked(r,b,'board')).toBe(true);expect(mailbagLinked(r,s,'scree')).toBe(true);
  expect(pamirMailbagArchitecture(makeWatchBoard(true,true),r,undefined,s,base)).toBe(base);
  expect(pamirMailbagArchitecture(makePamirScree(true,true,true),r,b,undefined,base)).toBe(base);
  const before=cap(base);
  for(const old of [b,s]){
   const after=cap(pamirMailbagArchitecture(old,r,b,s,base)!);
   expect(after.marks.slice(0,before.marks.length)).toEqual(before.marks);
   expect(after.lights).toEqual(before.lights);
   expect(after.marks.length).toBeGreaterThan(before.marks.length);
  }
  expect(pamirMailbagArchitecture(b,{...r,secret:false},b,s,base)).toBe(base);
 });
 it('suspends only the one genuine Anchor and only from real roof',()=>{
  const [tx,ty]=L.ring,x=(tx+.5)*TILE;
  const native=r.ents?.filter(e=>e.type==='anchor');
  expect(native?.length).toBe(1);expect(native?.[0]).toMatchObject({x:tx,y:ty});
  let roof=ty-1;while(r.rows[roof]?.[tx]==='.')roof--;
  expect(r.rows[roof]?.[tx]).toBe('#');
  const mounted=cap(pamirMailbagArchitecture(r,r,b,s)!).marks;
  expect(mounted.some(m=>m.x===x-8&&m.y===(roof+1)*TILE&&m.w===17&&m.h===6)).toBe(true);
  const missing={...r,ents:r.ents?.filter(e=>e.type!=='anchor')};
  expect(cap(pamirMailbagArchitecture(missing,missing,b,s)!).marks.some(m=>m.x===x-8&&m.y===(roof+1)*TILE&&m.w===17&&m.h===6)).toBe(false);
 });
 it('actual release progress physically slides the latch and raises the empty sack with no phase-only answer',()=>{
  const x=(L.clasp[0]+.5)*TILE,y=(L.clasp[1]+.5)*TILE;
  const before=cap(c=>mailbagLatchFrame(c,x,y,'flight',0)).marks,after=cap(c=>mailbagLatchFrame(c,x,y,'released',1)).marks;
  expect(before.some(m=>m.x===x-6&&m.y===y-7&&m.w===13&&m.h===15)).toBe(true);
  expect(after.some(m=>m.x===x-6+13&&m.y===y-7&&m.w===13&&m.h===15)).toBe(true);
  expect(after).toEqual(cap(c=>mailbagLatchFrame(c,x,y,'earned',1)).marks);
  const bag0=cap(c=>mailbagSuspendedFrame(c,32.5*TILE,22.5*TILE,'flight',0)).marks;
  const bag1=cap(c=>mailbagSuspendedFrame(c,32.5*TILE,22.5*TILE,'released',1)).marks;
  const bottom=(m:Mark[])=>Math.max(...m.map(q=>q.y+q.h));
  expect(bottom(bag1)).toBeLessThan(bottom(bag0));
 });
 it('actual receiving deck absent until true collider active and precisely fits real native gap',()=>{
  const [l,h,floor]=L.bridge,x=l*TILE,v=floor*TILE,w=(h-l+1)*TILE;
  expect(r.rows[floor]?.slice(l,h+1)).toBe('.'.repeat(h-l+1));
  const native=cap(pamirMailbagArchitecture(r,r,b,s)!);
  expect(native.lights).toEqual([]);
  expect(native.marks.some(m=>m.x===x&&m.y===v&&m.w===w&&m.h===1)).toBe(false);
  for(const progress of [0,.5,1])expect(cap(c=>mailbagDeckFrame(c,x,v,w,progress,false)).marks).toEqual([]);
  const {marks}=cap(c=>mailbagDeckFrame(c,x,v,w,1,true));
  expect(marks.some(m=>m.x===x&&m.y===v&&m.w===w&&m.h===1)).toBe(true);
  expect(marks.every(m=>m.x>=x&&m.x+m.w<=x+w&&m.y>=v&&m.y+m.h<=v+8)).toBe(true);
 });
 it('only genuine earned address tag appears, old backing and support unchanged',()=>{
  const [tx,ty]=L.read,x=(tx+.5)*TILE,f=(ty+1)*TILE;
  expect(r.rows[ty+1]?.[tx]).toBe('#');
  const before=cap(c=>mailbagTagFrame(c,x,f,false)).marks,after=cap(c=>mailbagTagFrame(c,x,f,true)).marks;
  expect(before.some(m=>m.col==='#c7bcab')).toBe(false);expect(after.some(m=>m.col==='#c7bcab')).toBe(true);
  expect(after.filter(m=>m.y+m.h===f)).toEqual(before.filter(m=>m.y+m.h===f));
  expect(after.every(m=>m.y+m.h<=f)).toBe(true);
 });
});
