import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {tugaiCottonArchitecture} from '../src/gfx/expedition-tugai-cotton';
import {cottonBaleFrame,cottonLineFrame,type CottonBalePhase} from '../src/gfx/tugai-cotton-trial';
import {tugaiNetArchitecture} from '../src/gfx/expedition-tugai-net';
import {makeTugaiCotton} from '../src/world/expedition-tugai-cotton';
import {makeTugaiNet} from '../src/world/expedition-tugai-net';
import {makeTugaiSpoor} from '../src/world/expedition-tugai-spoor';
import {makeTugaiWaves} from '../src/world/expedition-tugai-waves';
import {TUGAI_COTTON_LAYOUT as L} from '../src/world/cotton-route';
import {cottonLinked} from '../src/story/expedition-tugai-cotton-route';
import type {RoomDef} from '../src/world/room';
import type {SceneGlow} from '../src/gfx/scenery';

type Painter=ReturnType<typeof tugaiCottonArchitecture>;
type Mark={x:number;y:number;w:number;h:number;ink:string};
const glow:SceneGlow={x:1,y:2,r:20,a:.2,color:'#fff',flicker:0};
const base:NonNullable<Painter>=(c,g)=>{c.fillRect(8,10,3,4);g.push(glow);};
function draw(p:Painter){
  const marks:Mark[]=[],lights:SceneGlow[]=[];
  const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push({x,y,w,h,ink:c.fillStyle});}};
  p?.(c as unknown as CanvasRenderingContext2D,lights);return {marks,lights};
}
function edit(r:RoomDef,x:number,y:number,t:string){r.rows[y]=r.rows[y]!.slice(0,x)+t+r.rows[y]!.slice(x+1);}
function setup(){
  const cotton=makeTugaiCotton(true),net=makeTugaiNet(true,true,true);
  expect(cottonLinked(cotton,net)).toBe(true);
  return {cotton,net,shot:()=>draw(tugaiCottonArchitecture(cotton,cotton,net,base))};
}
const px=(n:number)=>Math.round(n*TILE);
const originX=px(L.origin[0]+.5),originY=px(L.origin[1]+1)-11;
const anchorX=px(L.anchor[0]+.5),anchorY=px(L.anchor[1]+.5);
const shelfX=px(L.shelf[0]+.5);
const catchX=px(L.catch[0]+.5),catchY=px(L.catch[1]+1)-11;
test('Every loading strip sits on its exact real stepped floor, never a painted smooth slope across a hole',()=>{
  const {cotton,shot}=setup(),marks=shot().marks;
  expect(shot().lights).toEqual([]);
  for(const [l,h,f] of L.run){
    const x=Math.floor((l+h)/2),strip=(m:Mark)=>m.x===px(x)+1&&m.y===px(f)-4&&m.w===14&&m.h===4;
    expect(cotton.rows[f]?.[x]).toBe('#');expect(cotton.rows[f-1]?.[x]).toBe('.');
    expect(marks.some(strip)).toBe(true);
    edit(cotton,x,f,'.');expect(shot().marks.some(strip)).toBe(false);edit(cotton,x,f,'#');
  }
  const [l,t,h,b]=L.water;
  for(let x=l;x<=h;x++)expect(cotton.rows[t]?.[x]).toBe('~');
  expect(cotton.rows[b+1]?.slice(l,h+1)).toBe('#'.repeat(h-l+1));
  const reed=(m:Mark)=>m.x===px(l+.5)-7&&m.y===px(b+1)-3&&m.w===14&&m.h===3&&m.ink==='#526f60';
  expect(marks.some(reed)).toBe(true);edit(cotton,l,b,'.');expect(shot().marks.some(reed)).toBe(false);edit(cotton,l,b,'~');
  expect(marks.every(m=>[m.x,m.y,m.w,m.h].every(Number.isFinite)&&m.w>0&&m.h>0)).toBe(true);
});
test('The actual shelf eye, lower catch stake and top release have distinct, grounded, native mounts',()=>{
  const {cotton,shot}=setup(),marks=shot().marks,[cx,cy]=L.control,[tx,ty]=L.catch;
  const shelf=(m:Mark)=>m.x===shelfX-21&&m.y===anchorY-5&&m.w===43&&m.h===8;
  const top=(m:Mark)=>m.x===px(cx+.5)-17&&m.y===px(cy+1)-35&&m.w===35&&m.h===7;
  const catchPost=(m:Mark)=>m.x===px(tx+.5)-6&&m.y===px(ty+1)-22&&m.w===13&&m.h===9;
  expect(cotton.rows[L.shelf[1]+1]?.slice(L.shelf[0]-1,L.shelf[0]+2)).toBe('###');
  expect(marks.some(shelf)).toBe(true);expect(marks.some(top)).toBe(true);expect(marks.some(catchPost)).toBe(true);
  edit(cotton,L.shelf[0],L.shelf[1]+1,'.');expect(shot().marks.some(shelf)).toBe(false);
  edit(cotton,L.shelf[0],L.shelf[1]+1,'#');edit(cotton,cx,cy+1,'.');expect(shot().marks.some(top)).toBe(false);
  edit(cotton,cx,cy+1,'#');edit(cotton,tx,ty+1,'.');expect(shot().marks.some(catchPost)).toBe(false);
});
test('Cotton is a single irregular tied bale at native radius, its cloth and straps rotate together without invented wet state',()=>{
  const shot=(p:CottonBalePhase,a:number,x=originX,y=originY)=>draw(c=>cottonBaleFrame(c,x,y,a,p)).marks;
  const initial=shot('idle',0),rolled=shot('rolling',Math.PI/4);
  expect(initial.length).toBeGreaterThan(30);expect(initial).not.toEqual(rolled);
  expect(initial.some(m=>m.ink==='#e9dac0')).toBe(true);expect(initial.some(m=>m.ink==='#9f8155')).toBe(true);
  expect(shot('rolling',0)).toEqual(shot('retrieving',0)); // dry interruption is not fake wetness
  expect(shot('rolling',0)).toEqual(shot('rolling',0,originX+13,originY+7).map(m=>({...m,x:m.x-13,y:m.y-7})));
  for(let i=0;i<360;i+=3){
    const marks=shot('rolling',i*Math.PI/180);
    expect(marks.every(m=>m.x>=originX-11&&m.x+m.w<=originX+12&&m.y>=originY-11&&m.y+m.h<=originY+12&&m.h===1)).toBe(true);
  }
  expect(draw(c=>cottonBaleFrame(c,originX,originY,NaN,'idle')).marks).toEqual([]);
});
test('Draw-line follows actual endpoints; no free-roll rope or remote false meter, local eye tracks progress',()=>{
  const line=(phase:CottonBalePhase,progress:number)=>draw(c=>cottonLineFrame(c,anchorX,anchorY,catchX,catchY,phase,progress)).marks;
  expect(line('idle',0)).toEqual([]);expect(line('rolling',0)).toEqual([]);
  const a=line('caught',0),b=line('pulling',.5),r=line('retrieving',.5);
  expect(a.length).toBeGreaterThan(10);expect(a).not.toEqual(b);expect(r).not.toEqual(b);
  expect(b.every(m=>m.x>=anchorX-4&&m.x+m.w<=catchX+3&&m.y>=anchorY-3&&m.y+m.h<=catchY+5)).toBe(true);
  const pin=(m:Mark)=>m.ink==='#cfad76'&&m.y===anchorY-1&&m.w===2&&m.h===3;
  expect(line('pulling',0).find(pin)?.x).toBe(anchorX-2);expect(line('pulling',1).find(pin)?.x).toBe(anchorX+2);
  expect(line('settled',1)).not.toEqual(line('pulling',1));
});
test('Old Net painter stays identical prefix, new rigging chamber is grounded and future Moor is unmarked solid stone',()=>{
  const {cotton,net,shot}=setup(),oldNet=makeTugaiNet(true,true,false),spoor=makeTugaiSpoor(true,true,true),waves=makeTugaiWaves(true,true);
  const old=tugaiNetArchitecture(oldNet,oldNet,{spoor,waves},base),prior=tugaiNetArchitecture(net,net,{spoor,waves},base);
  expect(draw(old)).toEqual(draw(prior));
  const priorDraw=draw(prior),joined=draw(tugaiCottonArchitecture(net,cotton,net,prior));
  expect(joined.marks.slice(0,priorDraw.marks.length)).toEqual(priorDraw.marks);
  expect(joined.lights).toEqual(priorDraw.lights);
  const extra=joined.marks.slice(priorDraw.marks.length),[,,floor]=L.netRigging.base;
  expect(extra.length).toBeGreaterThan(50);
  expect(extra.every(m=>m.x>=0&&m.x+m.w<=31*TILE&&m.y>=39*TILE&&m.y+m.h<=px(floor))).toBe(true);
  const pallet=(m:Mark)=>m.x===px(12.5)-18&&m.y===px(floor)-8&&m.w===37&&m.h===6;
  expect(extra.some(pallet)).toBe(true);
  expect(tugaiCottonArchitecture(oldNet,cotton,oldNet,base)).toBe(base);
  expect(tugaiCottonArchitecture(cotton,cotton,oldNet,base)).toBe(base);
  expect(tugaiCottonArchitecture(makeTugaiCotton(false),cotton,net,base)).toBe(base);
  for(const [x,t,b] of [L.moor,L.fare]){
    expect(cotton.rows.slice(t,b+1).every(row=>row[x]==='#')).toBe(true);
    expect(shot().marks.every(m=>m.x>=TILE||m.y+m.h<=px(t)||m.y>=px(b+1))).toBe(true);
  }
});
