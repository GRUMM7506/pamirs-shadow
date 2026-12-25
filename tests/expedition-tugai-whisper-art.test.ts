import {describe,it,expect} from 'vitest';
import {TILE} from '../src/config';
import {tugaiWhisperArchitecture} from '../src/gfx/expedition-tugai-whisper';
import {whisperStemFrame,whisperFeatherFrame,whisperFenceFrame} from '../src/gfx/tugai-whisper';
import {makeTugaiWhisper} from '../src/world/expedition-tugai-whisper';
import {makeReedSea} from '../src/world/expedition-reed-sea';
import {makeTugaiSwamp} from '../src/world/expedition-tugai-swamp';
import {makeTugaiCamp} from '../src/world/expedition-tugai-camp';
import {TUGAI_WHISPER_LAYOUT as L} from '../src/world/whisper-route';
import {whisperLinked} from '../src/story/expedition-whisper-route';
import type {SceneGlow} from '../src/gfx/scenery';
type Mark={col:string,x:number,y:number,w:number,h:number};
function cap(f:(c:CanvasRenderingContext2D,lights:SceneGlow[])=>void):{marks:Mark[],lights:SceneGlow[]}{
 const marks:Mark[]=[],lights:SceneGlow[]=[];
 const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push({col:c.fillStyle,x,y,w,h});}};
 f(c as unknown as CanvasRenderingContext2D,lights);return{marks,lights};
}
const r=makeTugaiWhisper(true,true,true),reed=makeReedSea(true,true,true,true),swamp=makeTugaiSwamp(true,true,true,true),camp=makeTugaiCamp(true,true,true,true);
describe('Whisper native art',()=>{
 it('requires all three actual pair mounts independently and preserves old painters/lights as exact prefix',()=>{
  const base=(c:CanvasRenderingContext2D,lights:SceneGlow[])=>{c.fillStyle='#dedede';c.fillRect(1,2,3,4);lights.push({x:4,y:5,r:6,a:.3,color:'#fff',flicker:0});};
  expect(whisperLinked(r,reed,'reeds')).toBe(true);expect(whisperLinked(r,swamp,'swamp')).toBe(true);expect(whisperLinked(r,camp,'camp')).toBe(true);
  expect(tugaiWhisperArchitecture(makeReedSea(true,true,true),r,undefined,swamp,camp,base)).toBe(base);
  expect(tugaiWhisperArchitecture(makeTugaiSwamp(true,true,true),r,reed,undefined,camp,base)).toBe(base);
  expect(tugaiWhisperArchitecture(makeTugaiCamp(true,true,true),r,reed,swamp,undefined,base)).toBe(base);
  const before=cap(base);
  for(const old of [reed,swamp,camp]){
   const after=cap(tugaiWhisperArchitecture(old,r,reed,swamp,camp,base)!);
   expect(after.marks.slice(0,before.marks.length)).toEqual(before.marks);
   expect(after.lights).toEqual(before.lights);
   expect(after.marks.length).toBeGreaterThan(before.marks.length);
  }
  expect(tugaiWhisperArchitecture(reed,{...r,secret:false},reed,swamp,camp,base)).toBe(base);
 });
 it('uses real underlying root and actual overhead platform, preserves wet under-root channel',()=>{
  const [x,y]=L.root,center=(x+.5)*TILE,f=(y+1)*TILE;
  expect(r.rows[y+1]?.[x]).toBe('#');
  const {marks,lights}=cap(tugaiWhisperArchitecture(r,r,reed,swamp,camp)!);
  expect(marks.some(m=>m.x===center-7&&m.y===f-21&&m.y+m.h===f)).toBe(true);
  const [a,b,h]=L.overhead;
  expect(r.rows[h]?.slice(a,b+1)).toBe('='.repeat(b-a+1));
  expect(marks.some(m=>m.x===a*TILE&&m.y===h*TILE+3&&m.w===(b-a+1)*TILE)).toBe(true);
  const [l,,z,bottom]=L.partition;
  expect(r.rows[bottom]?.slice(l,z+1)).toBe('#'.repeat(z-l+1));
  for(let j=bottom+1;j<=L.water[3];j++)expect(r.rows[j]?.slice(l,z+1)).toBe('~'.repeat(z-l+1));
  expect(marks.some(m=>m.x>=l*TILE&&m.x+m.w<=(z+1)*TILE&&m.y>=(bottom+1)*TILE+3&&m.h>=8)).toBe(false);
  expect(lights).toEqual([]);
 });
 it('actual supplied transverse reed bends left/right and stills progressively, never swaps root',()=>{
  const [tx,ty]=L.root,x=(tx+.5)*TILE,v=(ty+1)*TILE,y=v-40;
  const left=cap(c=>whisperStemFrame(c,x,y,'idle',0,-1)).marks,right=cap(c=>whisperStemFrame(c,x,y,'idle',0,1)).marks;
  const quiet=cap(c=>whisperStemFrame(c,x,y,'quiet',1,1)).marks;
  expect(left).not.toEqual(right);expect(right).not.toEqual(quiet);
  const extent=(ms:Mark[])=>Math.max(...ms.map(m=>m.x+m.w));
  expect(extent(right)).toBeGreaterThan(extent(quiet));
  expect(left.filter(m=>m.y+m.h>=v-3)).toEqual(right.filter(m=>m.y+m.h>=v-3));
 });
 it('blue feathers remain grounded and whole panel opens only on actual earned state',()=>{
  const [tx,ty]=L.root,x=(tx-.5)*TILE,f=(ty+1)*TILE;
  const feather=cap(c=>whisperFeatherFrame(c,x,f,'quiet',.5)).marks;
  expect(feather.some(m=>m.col==='#487d9c')).toBe(true);
  expect(feather.every(m=>m.y+m.h<=f&&m.y>=f-17)).toBe(true);
  const [fx,fy]=L.fence,u=(fx+.5)*TILE,v=(fy+1)*TILE;
  const before=cap(c=>whisperFenceFrame(c,u,v,false,0)).marks;
  expect(cap(c=>whisperFenceFrame(c,u,v,false,1)).marks).toEqual(before);
  const opened=cap(c=>whisperFenceFrame(c,u,v,true,1)).marks;
  expect(opened.length).toBeLessThan(before.length);expect(opened.filter(m=>m.y+m.h===v)).toEqual(before.filter(m=>m.y+m.h===v));
 });
});
