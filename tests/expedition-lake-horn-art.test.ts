import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {lakeHornArchitecture,lakeHornPreviewArchitecture} from '../src/gfx/expedition-lake-horn';
import {birdArchitecture} from '../src/gfx/expedition-bird';
import type {SceneGlow} from '../src/gfx/scenery';
import {makeLakeHorn} from '../src/world/expedition-lake-horn';
import {makeBird} from '../src/world/expedition-bird';
import {makeBeachOverlook} from '../src/world/expedition-beach-overlook';
import {makeCloudWheel} from '../src/world/expedition-cloud-wheel';
import {makeUpperPierRoom} from '../src/world/expedition-upper-pier';
import {LAKE_HORN_LAYOUT as H} from '../src/world/lake-horn-route';
import type {RoomDef} from '../src/world/room';

type Paint=ReturnType<typeof lakeHornArchitecture>;
type Mark={x:number;y:number;w:number;h:number;ink:string};
const lamp:SceneGlow={x:1,y:2,r:20,a:.2,color:'#fff',flicker:0};
const base:NonNullable<Paint>=(_c,g)=>{g.push(lamp);};
function draw(p:Paint){
  const marks:Mark[]=[],lights:SceneGlow[]=[];
  const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push({x,y,w,h,ink:c.fillStyle});}};
  p?.(c as unknown as CanvasRenderingContext2D,lights);
  return {marks,lights};
}
function edit(r:RoomDef,x:number,y:number,t:string){r.rows[y]=r.rows[y]!.slice(0,x)+t+r.rows[y]!.slice(x+1);}
const fixture=()=>({horn:makeLakeHorn(true,true,true),beach:makeBeachOverlook(true,true,true,true,true),bird:makeBird(true,true),wheel:makeCloudWheel(true,true,true,true)});
test('Static acoustic fixtures require actual dry support and add no live signal or light',()=>{
  const f=fixture(),r=f.horn,shot=()=>draw(lakeHornArchitecture(r,r,f,base)),v=11*TILE;
  const mouth=(m:Mark)=>m.x===Math.round((H.horn[0]+1.2)*TILE)-2&&m.y===v-24&&m.w===3&&m.h===3&&m.ink==='#4c7771';
  const pivot=(m:Mark)=>m.x===(H.reflector[0]+.5)*TILE-2&&m.y===v-23&&m.w===5&&m.h===5&&m.ink==='#4c7771';
  const gear=(m:Mark)=>m.x===174.5*TILE-2&&m.y===v-28&&m.w===5&&m.h===5&&m.ink==='#b7b28a';
  const a=shot();expect(a.lights).toEqual([]);
  expect(a.marks.every(m=>[m.x,m.y,m.w,m.h].every(Number.isFinite)&&m.w>0&&m.h>0)).toBe(true);
  expect(a.marks.some(mouth)).toBe(true);expect(a.marks.some(pivot)).toBe(true);expect(a.marks.some(gear)).toBe(true);
  edit(r,151,11,'.');expect(shot().marks.some(mouth)).toBe(false);
  edit(r,151,11,'#');edit(r,158,11,'.');expect(shot().marks.some(pivot)).toBe(false);
  edit(r,158,11,'#');edit(r,174,11,'.');expect(shot().marks.some(gear)).toBe(false);
});
test('All true reciprocal previews reuse static art and preserve old destination painters',()=>{
  const f=fixture(),r=f.horn;
  for(const dest of [f.beach,f.bird,f.wheel]){
    const preview=draw(lakeHornPreviewArchitecture(r,dest,base));
    expect(preview).toEqual(draw(lakeHornArchitecture(r,r,f,base)));
    const back=draw(lakeHornPreviewArchitecture(dest,r,base));
    expect(back).toEqual(draw(lakeHornArchitecture(dest,r,f,base)));
    expect(back.lights).toEqual([lamp]);expect(back.marks.length).toBeGreaterThan(0);
  }
  expect(lakeHornPreviewArchitecture(r,undefined,base)).toBe(base);
  expect(lakeHornPreviewArchitecture(r,makeBird(true,false),base)).toBe(base);
  expect(lakeHornPreviewArchitecture(r,makeCloudWheel(true,true,true,false),base)).toBe(base);
  expect(lakeHornPreviewArchitecture(f.beach,makeLakeHorn(false,true,true),base)).toBe(base);
  edit(f.bird,89,6,'#');expect(lakeHornPreviewArchitecture(r,f.bird,base)).toBe(base);
  edit(f.wheel,0,23,'#');expect(lakeHornPreviewArchitecture(f.wheel,r,base)).toBe(base);
});
test('Genuine linked east Bird bank restores the identical previous skiff and tender, no fake door',()=>{
  const f=fixture(),c=makeUpperPierRoom(true,true,true,true,true),closed=makeBird(true,false);
  const old=draw(birdArchitecture(closed,c,closed,base));
  const prior=birdArchitecture(f.bird,c,f.bird,base),shot=()=>draw(lakeHornArchitecture(f.bird,f.horn,f,prior));
  const a=shot(),u=72.5*TILE,v=11*TILE;
  const boat=(m:Mark)=>m.x===u-11&&m.y===v-12&&m.w===23&&m.ink==='#b6c4b9';
  const tender=(m:Mark)=>m.x===u+30&&m.w===3&&m.h===2&&m.ink==='#394849';
  const newBank=(m:Mark)=>m.x>=81*TILE&&m.x<89*TILE&&m.ink==='#344c4c';
  expect(old.marks.filter(boat)).toEqual(a.marks.filter(boat));expect(a.marks.filter(boat)).toHaveLength(1);
  expect(old.marks.filter(tender)).toEqual(a.marks.filter(tender));expect(a.marks.filter(tender)).toHaveLength(1);
  expect(a.marks.some(newBank)).toBe(true);
  expect(old.marks.some(newBank)).toBe(false);
  edit(f.bird,84,11,'.');expect(shot().marks.some(boat)).toBe(false);
});
test('Actual shaft cheek bolts disappear when adjacent stone or landing is removed',()=>{
  const f=fixture(),r=f.horn,shot=()=>draw(lakeHornArchitecture(r,r,f,base));
  const [l,z]=H.upper.shaft;
  const f0=H.upper.treads.find(y=>r.rows[y]?.[l]==='='&&r.rows[y]?.[l-1]==='#'&&r.rows[y+1]?.[l-1]==='#'&&r.rows[y+1]?.[l]==='.')!;
  expect(f0).toBeDefined();
  const bolt=(m:Mark)=>m.x===l*TILE+5&&m.y===f0*TILE+24&&m.ink==='#b7b28a'&&m.w===3;
  expect(shot().marks.some(bolt)).toBe(true);
  edit(r,l-1,f0+1,'.');expect(shot().marks.some(bolt)).toBe(false);
  expect(z-l).toBe(3);
});
