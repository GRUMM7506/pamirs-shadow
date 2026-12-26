import {expect,it} from 'vitest';
import {TILE} from '../src/config';
import {rimKilnEndArchitecture} from '../src/gfx/expedition-ruins-kiln-end';
import {kilnEndReflectorFrame,kilnEndRayFrame,kilnEndNicheFrame,kilnEndAmuletFrame} from '../src/gfx/ruins-kiln-end';
import {makeRimKilnEnd} from '../src/world/expedition-rim-kiln-end';
import {makeRimKilnRoad} from '../src/world/expedition-rim-kiln-road';
import type {SceneGlow} from '../src/gfx/scenery';
type Painter=(c:CanvasRenderingContext2D,l:SceneGlow[])=>void;type Mark={col:string,x:number,y:number,w:number,h:number};
const room=makeRimKilnEnd(true),road=makeRimKilnRoad(true,true),p=(x:number)=>Math.round(x*TILE);
function cap(f:Painter|undefined){const marks:Mark[]=[],lights:SceneGlow[]=[];const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push({col:c.fillStyle,x,y,w,h});}};f?.(c as unknown as CanvasRenderingContext2D,lights);return{marks,lights};}
it('true pair only, previous vent architecture prefix and lights unchanged',()=>{
 const base:Painter=(c,l)=>{c.fillStyle='#abc';c.fillRect(1,2,3,4);l.push({x:2,y:4,r:8,a:.2,color:'#abc',flicker:0});};
 expect(rimKilnEndArchitecture(makeRimKilnRoad(true),room,road,base)).toBe(base);expect(rimKilnEndArchitecture(road,makeRimKilnEnd(false),road,base)).toBe(base);
 const shot=cap(rimKilnEndArchitecture(road,room,road,base));expect(shot.marks.slice(0,1)).toEqual(cap(base).marks);expect(shot.lights).toEqual(cap(base).lights);
 expect(shot.marks.slice(1).every(m=>m.x>=p(43)&&m.x+m.w<=p(47)&&m.y<=p(8)+5)).toBe(true);
});
it('actual paired rays clear raw fins; absent LOS draws absolutely nothing',()=>{
 const sx=p(45.5)+3,sy=p(13)-8;
 for(const tx of [37.5,53.5]){const hx=p(tx),hy=p(10.5);
  expect(cap(c=>kilnEndRayFrame(c,sx,sy,hx,hy,false)).marks).toEqual([]);
  const shot=cap(c=>kilnEndRayFrame(c,sx,sy,hx,hy,true));expect(shot.lights).toEqual([]);expect(shot.marks.length).toBeGreaterThan(50);expect(shot.marks.every(m=>m.w===1&&m.h===1&&room.rows[Math.floor(m.y/TILE)]?.[Math.floor(m.x/TILE)]==='.')).toBe(true);
 }
});
it('actual opposing mirror face lit and dark differ in physical local mark only',()=>{
 for(const d of [-1,1] as const){const x=p(d===1?37.5:53.5),y=p(10.5),f=(on:boolean)=>cap(c=>kilnEndReflectorFrame(c,x,y,d,on,on?1:0));
  expect(f(true).marks).not.toEqual(f(false).marks);expect(f(true).lights).toEqual([]);expect(f(true).marks.every(m=>m.x>=x-7&&m.x+m.w<=x+8&&m.y>=y-12&&m.y+m.h<=y+14)).toBe(true);
 }
});
it('actual closed cover spans physical full tile rectangle, fully absent once opened',()=>{
 const x=p(48),y=p(4),w=TILE,h=p(4),a=cap(c=>kilnEndNicheFrame(c,x,y,w,h,.5,true));
 expect(a.marks[0]).toEqual({col:'#493237',x,y,w,h});expect(a.marks.every(m=>m.x>=x&&m.x+m.w<=x+w&&m.y>=y&&m.y+m.h<=y+h)).toBe(true);
 expect(cap(c=>kilnEndNicheFrame(c,x,y,w,h,1,false)).marks).toEqual([]);
});
it('earned-only terracotta pendant and genuine supported tray',()=>{
 const x=p(51.5),f=p(8);expect(room.rows[8]?.[51]).toBe('#');
 expect(cap(c=>kilnEndAmuletFrame(c,x,f,true,true)).marks).toEqual([]);expect(cap(c=>kilnEndAmuletFrame(c,x,f,false,false)).marks).toEqual([]);
 const shot=cap(c=>kilnEndAmuletFrame(c,x,f,true,false));expect(shot.lights).toEqual([]);expect(shot.marks.length).toBeGreaterThan(12);expect(shot.marks.every(m=>m.x>=x-14&&m.x+m.w<=x+15&&m.y+m.h<=f)).toBe(true);
 expect(cap(rimKilnEndArchitecture(room,room,road)).marks.some(m=>m.x===x-8&&m.y===f-13)).toBe(true);
});
