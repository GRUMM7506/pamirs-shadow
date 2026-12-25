import {describe,it,expect} from 'vitest';
import {TILE} from '../src/config';
import {UNDER_NEGATIVE_LAYOUT as L} from '../src/world/negative-route';
import {makeUnderNegative} from '../src/world/expedition-under-negative';
import {makeFannAir} from '../src/world/expedition-fann-air';
import {makeFrame} from '../src/world/expedition-frame';
import {underNegativeArchitecture} from '../src/gfx/expedition-under-negative';
import {negativeDeckFrame,negativeDripFrame,negativeNoteFrame,negativeShutterFrame,type NegativePhase} from '../src/gfx/under-negative';
import {negativeLinked} from '../src/story/expedition-negative-route';
import type {SceneGlow} from '../src/gfx/scenery';
type Mark={col:string,x:number,y:number,w:number,h:number};
function cap(f:(c:CanvasRenderingContext2D,lights:SceneGlow[])=>void):{marks:Mark[],lights:SceneGlow[]}{
 const marks:Mark[]=[],lights:SceneGlow[]=[];
 const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push({col:c.fillStyle,x,y,w,h});}};
 f(c as unknown as CanvasRenderingContext2D,lights);return{marks,lights};
}
const n=makeUnderNegative(true,true),a=makeFannAir(true),f=makeFrame(false,false,false,true);
describe('negative native artwork',()=>{
 it('has narrow real paired collars, preserves old painter prefix and does not alter lights',()=>{
   const base=(c:CanvasRenderingContext2D,lights:SceneGlow[])=>{c.fillStyle='#f0d9e1';c.fillRect(1,2,3,4);lights.push({x:4,y:5,r:6,a:.3,color:'#fff',flicker:0});};
   expect(negativeLinked(n,a,'air')).toBe(true);expect(negativeLinked(n,f,'frame')).toBe(true);
   expect(underNegativeArchitecture(makeFannAir(),n,undefined,f,base)).toBe(base);
   expect(underNegativeArchitecture(makeFrame(),n,a,undefined,base)).toBe(base);
   const before=cap(base);
   for(const old of [a,f]){
     const after=cap(underNegativeArchitecture(old,n,a,f,base)!);
     expect(after.marks.slice(0,before.marks.length)).toEqual(before.marks);
     expect(after.lights).toEqual(before.lights);
     expect(after.marks.length).toBeGreaterThan(before.marks.length);
   }
   expect(underNegativeArchitecture(a,{...n,secret:false},a,f,base)).toBe(base);
 });
 it('mounts the square, real dry bowl and lower stone catch, never paints static support across gap',()=>{
   const {marks,lights}=cap(underNegativeArchitecture(n,n,a,f)!);
   const [l,,r,b]=L.square;
   for(let x=l;x<=r;x++)expect(n.rows[b]?.[x]).toBe('#');
   expect(marks.some(m=>m.x>=l*TILE&&m.x+m.w<=(r+1)*TILE&&m.y===(b+1)*TILE)).toBe(true);
   const [g,h,y]=L.gap;
   expect(n.rows[y]?.slice(g,h+1)).toBe('.'.repeat(h-g+1));
   expect(marks.some(m=>m.x>=g*TILE&&m.x+m.w<=(h+1)*TILE&&m.y===y*TILE&&m.w>=32)).toBe(false);
   const [cl,ch,cf]=L.catch;
   expect(n.rows[cf]?.slice(cl,ch+1)).toBe('#'.repeat(ch-cl+1));
   expect(marks.some(m=>m.x===cl*TILE&&m.y===cf*TILE-4)).toBe(true);
   expect(lights).toEqual([]);
 });
 it('physical square closure and true causal visual drop reverse without an independent clock',()=>{
   const x=(L.control[0]+.5)*TILE,v=(L.control[1]+1)*TILE;
   const idle=cap(c=>negativeShutterFrame(c,x,v,'idle',0)).marks;
   const closed=cap(c=>negativeShutterFrame(c,x,v,'reverse',.2)).marks;
   expect(closed).not.toEqual(idle);
   expect(closed.some(m=>m.col==='#4b3d57'&&m.w===16&&m.h===27)).toBe(true);
   const xx=(L.drip[0]+.5)*TILE,lo=v-54,hi=v-8;
   const f1=cap(c=>negativeDripFrame(c,xx,lo,hi,'forward',.2)).marks;
   const f2=cap(c=>negativeDripFrame(c,xx,lo,hi,'forward',.8)).marks;
   const r1=cap(c=>negativeDripFrame(c,xx,lo,hi,'reverse',.2)).marks;
   const r2=cap(c=>negativeDripFrame(c,xx,lo,hi,'reverse',.8)).marks;
   const y=(ms:Mark[])=>ms.find(m=>m.col==='#c3cace')!.y;
   expect(y(f2)).toBeGreaterThan(y(f1));expect(y(r2)).toBeLessThan(y(r1));
   expect(y(f2)).toBe(y(r1));expect(y(f1)).toBe(y(r2));
   expect(cap(c=>negativeDripFrame(c,xx,lo,hi,'idle',0)).marks).toEqual([]);
 });
 it('real dynamic support appears only while active, no time-dependent ghost deck',()=>{
   const [l,h,floor]=L.gap,x=l*TILE,v=floor*TILE,w=(h-l+1)*TILE;
   for(const phase of ['idle','forward','reverse','miss','earned'] as NegativePhase[])
     expect(cap(c=>negativeDeckFrame(c,x,v,w,phase,.5,false)).marks).toEqual([]);
   expect(cap(c=>negativeDeckFrame(c,x,v,w,'active',.99,false)).marks).toEqual([]);
   for(const p of [0,.5,1]){
     const {marks}=cap(c=>negativeDeckFrame(c,x,v,w,'active',p,true));
     expect(marks.some(m=>m.x===x&&m.y===v&&m.w===w&&m.h===1)).toBe(true);
     expect(marks.every(m=>m.x>=x&&m.x+m.w<=x+w&&m.y>=v&&m.y+m.h<=v+8)).toBe(true);
   }
 });
 it('operator reverse appears only earned and remains physically on same supported frame',()=>{
   const [tx,ty]=L.read,x=(tx+.5)*TILE,v=(ty+1)*TILE;
   expect(n.rows[ty+1]?.[tx]).toBe('#');
   const old=cap(c=>negativeNoteFrame(c,x,v,false)).marks,earned=cap(c=>negativeNoteFrame(c,x,v,true)).marks;
   expect(old.some(m=>m.col==='#c2ae99')).toBe(false);
   expect(earned.some(m=>m.col==='#c2ae99')).toBe(true);
   expect(old.filter(m=>m.y+m.h===v)).toEqual(earned.filter(m=>m.y+m.h===v));
   expect(earned.every(m=>m.x>=x-24&&m.x+m.w<=x+25&&m.y+m.h<=v)).toBe(true);
 });
});
