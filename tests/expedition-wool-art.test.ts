import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {woolArchitecture} from '../src/gfx/expedition-wool';
import type {SceneGlow} from '../src/gfx/scenery';
import {ASHT_FOLD_LAYOUT} from '../src/world/asht-fold-route';
import {makeAshtFold} from '../src/world/expedition-asht-fold';
import {makeAshtSalt} from '../src/world/expedition-asht-salt';
import {makeWaterlineRock} from '../src/world/expedition-waterline-rock';
import {makeWool} from '../src/world/expedition-wool';
import type {RoomDef} from '../src/world/room';
import {WOOL_LAYOUT as W} from '../src/world/wool-route';

type Mark={x:number;y:number;w:number;h:number;ink:string};
type Painter=NonNullable<ReturnType<typeof woolArchitecture>>;
const priorLight:SceneGlow={x:1,y:2,r:13,a:.1,color:'#fff',flicker:0};
const prior:Painter=(_c,g)=>g.push(priorLight);
function draw(p:ReturnType<typeof woolArchitecture>){
  const marks:Mark[]=[],lights:SceneGlow[]=[];
  const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){
    marks.push({x,y,w,h,ink:c.fillStyle});
  }};
  p?.(c as unknown as CanvasRenderingContext2D,lights);
  return {marks,lights};
}
const live=()=>({wool:makeWool(true,true,true),rock:makeWaterlineRock(true),salt:makeAshtSalt(true,true),fold:makeAshtFold(true,true)});
const covers=(m:Mark,x:number,y:number)=>m.x<=x&&m.x+m.w>x&&m.y<=y&&m.y+m.h>y;
function tile(r:RoomDef,x:number,y:number,value:string){r.rows[y]=r.rows[y]!.slice(0,x)+value+r.rows[y]!.slice(x+1);}

test('Bare Wool loom has the exact two grounded canopy mounts, an open center and a rightward fabric strip',()=>{
  const s=live(),f=(W.loom[1]+1)*TILE;
  const shot=()=>draw(woolArchitecture(s.wool,s.wool,s,prior));
  const o=shot(),l=(W.loom[0]-3)*TILE,r=(W.loom[0]+3)*TILE,tx=(W.loom[0]+.5)*TILE;
  expect(o.lights).toEqual([]);
  for(const x of [l,r]){
    expect(o.marks.some(m=>covers(m,x,f-2))).toBe(true);
    expect(o.marks.some(m=>covers(m,x,f-3*TILE+3))).toBe(true);
  }
  expect(o.marks.some(m=>covers(m,tx,f-24))).toBe(false);
  const streamer=(W.gust[0]+2.5)*TILE;
  expect(o.marks.some(m=>m.ink==='#846b5a'&&m.x>=streamer+8&&m.x<=streamer+16)).toBe(true);
  expect(o.marks.some(m=>m.ink==='#846b5a'&&m.x<streamer)).toBe(false);
  for(const [x,y] of W.yarn)expect(o.marks.some(m=>covers(m,(x+.5)*TILE,(y+.5)*TILE))).toBe(false);
  tile(s.wool,W.loom[0]-3,W.loom[1]+1,'.');
  expect(shot().marks.some(m=>covers(m,l,f-20))).toBe(false);
});

test('Each real linked apron retains its prior art; Fold adds only the roof-held collar and Salt leaves its old valve clear',()=>{
  const s=live();
  for(const room of [s.rock,s.salt,s.fold]){
    const a=draw(woolArchitecture(room,s.wool,s,prior)),bare=draw(woolArchitecture(room,s.wool,s));
    expect(a.lights).toEqual([priorLight]);
    expect(a.marks).toEqual(bare.marks);
    expect(a.marks.length).toBeGreaterThan(10);
    expect(woolArchitecture(room,makeWool(),s,prior)).toBe(prior);
  }
  const a=ASHT_FOLD_LAYOUT.woolCollar,fold=draw(woolArchitecture(s.fold,s.wool,s)).marks;
  expect(fold.every(m=>m.x>=a.deck[0]*TILE&&m.x+m.w<=(a.deck[1]+1)*TILE&&
    m.y>=(a.cap[2]+1)*TILE&&m.y+m.h<=a.deck[2]*TILE+4)).toBe(true);
  expect(fold.some(m=>m.y+m.h===a.deck[2]*TILE+4&&m.h>24)).toBe(true);
  const salt=draw(woolArchitecture(s.salt,s.wool,s)).marks;
  expect(salt.some(m=>m.x<73*TILE&&m.y>=27*TILE)).toBe(false);
  expect(salt.every(m=>m.y+m.h<=28*TILE)).toBe(true);
  const foot=(m:Mark)=>m.x>=76*TILE&&m.x+m.w<77*TILE&&m.y+m.h===28*TILE&&m.h>=3*TILE;
  expect(salt.some(foot)).toBe(true);
  tile(s.salt,76,28,'.');
  expect(draw(woolArchitecture(s.salt,s.wool,s)).marks.some(foot)).toBe(false);
});
