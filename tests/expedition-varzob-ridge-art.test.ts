import {expect,it} from 'vitest';
import {TILE} from '../src/config';
import {rimRidgeArchitecture} from '../src/gfx/expedition-varzob-ridge';
import {ridgeWallChipFrame,ridgeGripFrame,ridgeCrumbFrame,ridgeApproachFrame} from '../src/gfx/varzob-ridge-road';
import {makeRimRidgeRoad} from '../src/world/expedition-rim-ridge-road';
import {makeAvalancheRibs} from '../src/world/expedition-avalanche-ribs';
import {RIM_RIDGE_LAYOUT as L} from '../src/world/ridge-route';
import {ridgeLinked} from '../src/story/expedition-ridge-route';
import type {SceneGlow} from '../src/gfx/scenery';
type Mark={col:string,x:number,y:number,w:number,h:number};type Painter=(c:CanvasRenderingContext2D,l:SceneGlow[])=>void;
function cap(f:Painter|undefined){const marks:Mark[]=[],lights:SceneGlow[]=[];const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push({col:c.fillStyle,x,y,w,h});}};f?.(c as unknown as CanvasRenderingContext2D,lights);return{marks,lights};}
const road=makeRimRidgeRoad(true),ribs=makeAvalancheRibs(true,true,true,true,true);
const p=(n:number)=>Math.round(n*TILE);
it('real pair only and exact old Ribs paint prefix/lights',()=>{
 expect(ridgeLinked(road,ribs)).toBe(true);const base:Painter=(c,l)=>{c.fillStyle='#abc';c.fillRect(1,2,3,4);l.push({x:3,y:4,r:5,a:.3,color:'#abc',flicker:0});};
 const shot=cap(rimRidgeArchitecture(ribs,road,ribs,base));expect(shot.marks.slice(0,1)).toEqual(cap(base).marks);expect(shot.lights).toEqual(cap(base).lights);
 expect(shot.marks.length).toBeGreaterThan(1);expect(rimRidgeArchitecture(ribs,makeRimRidgeRoad(false),ribs,base)).toBe(base);
});
it('actual two strong rock strips only where face has solid and real air',()=>{
 const {marks,lights}=cap(rimRidgeArchitecture(road,road,ribs));
 for(const [sp,d] of [[L.leftWall,1],[L.rightWall,-1]] as const){const [x,a,b]=sp,u=p(x+(d===1?1:0));
  for(let y=a;y<=b;y++){expect(road.rows[y]?.[x]).toBe('#');expect(road.rows[y]?.[x+d]).toBe('.');expect(marks.some(m=>m.x===(d===1?u:u-4)&&m.y===p(y)&&m.h===16)).toBe(true);}
 }
 expect(lights).toEqual([]);
});
it('genuine crumble deck exact active-only, torn ends after collapse',()=>{
 const [a,b,f]=L.crumble,x=p(a),y=p(f),w=p(b-a+1);
 expect(road.rows[f]?.slice(a,b+1)).toBe('.'.repeat(b-a+1));
 const fresh=cap(c=>ridgeCrumbFrame(c,x,y,w,0,true)).marks;const stressed=cap(c=>ridgeCrumbFrame(c,x,y,w,1,true)).marks;const gone=cap(c=>ridgeCrumbFrame(c,x,y,w,1,false)).marks;
 expect(fresh.some(m=>m.x===x&&m.y===y&&m.w===w)).toBe(true);expect(stressed).not.toEqual(fresh);
 expect(gone.every(m=>m.y+m.h<y)).toBe(true);
});
it('grip and chip feedback only actual supplied contact state',()=>{
 expect(cap(c=>ridgeGripFrame(c,100,100,1,0,false)).marks).toEqual([]);
 expect(cap(c=>ridgeGripFrame(c,100,100,1,1,true)).marks.length).toBe(8);
 expect(cap(c=>ridgeWallChipFrame(c,100,100,1,1,false)).marks).toEqual([]);
 expect(cap(c=>ridgeWallChipFrame(c,100,100,1,1,true)).marks.length).toBeGreaterThan(0);
});
it('full grounded far approach plaque does not reveal earned marks early',()=>{
 const [tx,ty]=L.read,x=p(tx+.5),f=p(ty+1);
 expect(road.rows[ty+1]?.[tx]).toBe('#');
 const before=cap(c=>ridgeApproachFrame(c,x,f,false)).marks,earned=cap(c=>ridgeApproachFrame(c,x,f,true)).marks;
 expect(before.some(m=>m.x===x-4&&m.y+m.h===f)).toBe(true);expect(earned.length).toBeGreaterThan(before.length);
});
