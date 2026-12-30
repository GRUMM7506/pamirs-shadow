import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {hornArchitecture} from '../src/gfx/expedition-horn';
import type {SceneGlow} from '../src/gfx/scenery';
import {makeCloudPasture} from '../src/world/expedition-cloud-pasture';
import {makeHorn} from '../src/world/expedition-horn';
import {makeLakeThreads} from '../src/world/expedition-lake-threads';
import {HORN_LAYOUT as H} from '../src/world/horn-route';
import type {RoomDef} from '../src/world/room';

type Paint=ReturnType<typeof hornArchitecture>;
const lamp:SceneGlow={x:1,y:2,r:20,a:.2,color:'#fff',flicker:0};
const base:NonNullable<Paint>=(_c,g)=>{g.push(lamp);};
function draw(p:Paint){
  const marks:{x:number;y:number;w:number;h:number;ink:string}[]=[],lights:SceneGlow[]=[];
  const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){
    marks.push({x,y,w,h,ink:c.fillStyle});
  }};
  p?.(c as unknown as CanvasRenderingContext2D,lights);
  return {marks,lights};
}
function edit(r:RoomDef,x:number,y:number,to:string){
  const s=r.rows[y]!;r.rows[y]=s.slice(0,x)+to+s.slice(x+1);
}
const pair=()=>({horn:makeHorn(true,true),cloud:makeCloudPasture(true,true),threads:makeLakeThreads(true,true,true)});

test('Native pen is pegged to true dry stone and shaft knees reach their actual jamb, no horn or lamb state',()=>{
  const s=pair(),shot=()=>draw(hornArchitecture(s.horn,s.horn,s,base));
  const a=shot(),[x,,f]=H.pen,[l]=H.lowerSpine.shaft;
  const post=(m:typeof a.marks[number])=>m.x>=x*TILE&&m.x<(x+1)*TILE&&m.y===f*TILE-28&&m.h===28;
  expect(a.lights).toEqual([]);
  expect(a.marks.some(post)).toBe(true);
  for(const [tx,y] of [H.upperCall,H.lowerCall,H.lamb]){
    expect(a.marks.some(m=>m.x>=tx*TILE&&m.x<(tx+1)*TILE&&m.y>=y*TILE-12&&m.h>=10)).toBe(false);
  }
  const y=H.lowerSpine.treads.find(f=>s.horn.rows[f]?.[l]==='='&&s.horn.rows[f]?.[l-1]==='#')!;
  expect(y).toBeDefined();
  const knee=(m:typeof a.marks[number])=>m.ink==='#bdaa7c'&&m.x>=l*TILE&&m.x<(l+2)*TILE&&m.y===y*TILE+4;
  expect(a.marks.some(knee)).toBe(true);
  const [ul]=H.upperSpine.shaft;
  const hung=(m:typeof a.marks[number])=>m.x>=ul*TILE&&m.x<(ul+1)*TILE&&m.y===38*TILE+5&&m.h>=4*TILE;
  expect(a.marks.some(hung)).toBe(true);
  edit(s.horn,ul-1,38,'.');
  expect(shot().marks.some(hung)).toBe(false);
  edit(s.horn,x,f,'.');
  expect(shot().marks.some(post)).toBe(false);
  edit(s.horn,l-1,y,'.');
  expect(shot().marks.some(knee)).toBe(false);
});

test('True reciprocal Cloud and Threads collars retain previous graphics, and closed/unlinked fixtures do not get new art',()=>{
  const s=pair(),cloud=draw(hornArchitecture(s.cloud,s.horn,s,base)),
    lake=draw(hornArchitecture(s.threads,s.horn,s,base));
  expect(cloud.lights).toEqual([lamp]);expect(lake.lights).toEqual([lamp]);
  expect(cloud.marks.length).toBeGreaterThan(0);expect(lake.marks.length).toBeGreaterThan(0);
  const [lx]=H.threads.threads;
  const hanger=(m:typeof lake.marks[number])=>m.x>=lx*TILE&&m.x<(lx+1)*TILE&&m.y===3*TILE+5&&m.h>=7*TILE;
  expect(lake.marks.some(hanger)).toBe(true);
  edit(s.threads,lx-1,3,'.');
  expect(draw(hornArchitecture(s.threads,s.horn,s,base)).marks.some(hanger)).toBe(false);
  expect(cloud.marks.every(m=>m.x>=144*TILE&&m.y>=6*TILE&&m.y+m.h<=11*TILE)).toBe(true);
  expect(lake.marks.every(m=>m.x>=102*TILE&&m.x+m.w<=108*TILE&&m.y<13*TILE)).toBe(true);
  expect(hornArchitecture(s.cloud,makeHorn(false,true),s,base)).toBe(base);
  expect(hornArchitecture(s.threads,makeHorn(true,false),s,base)).toBe(base);
  expect(hornArchitecture(makeHorn(),makeHorn(),s,base)).toBe(base);
});
