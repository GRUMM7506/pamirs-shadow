import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {fannToolsArchitecture} from '../src/gfx/expedition-fann-tools';
import {toolsHammer,toolsNote} from '../src/gfx/fann-tools-sort';
import {fannSumpArchitecture} from '../src/gfx/expedition-fann-sump';
import {makeFannTools} from '../src/world/expedition-fann-tools';
import {makeFannSump} from '../src/world/expedition-fann-sump';
import {makeFannBellows} from '../src/world/expedition-fann-bellows';
import {FANN_TOOLS_LAYOUT as S} from '../src/world/fann-tools';
import {SHELF_NOTCHES,TOOL_NOTCHES} from '../src/story/expedition-fann-tools';
import {toolsLinked} from '../src/story/expedition-fann-tools-route';
import type {RoomDef} from '../src/world/room';
import type {SceneGlow} from '../src/gfx/scenery';

type Painter=ReturnType<typeof fannToolsArchitecture>;
type Mark={x:number;y:number;w:number;h:number;ink:string};
const glow:SceneGlow={x:1,y:2,r:20,a:.2,color:'#fff',flicker:0};
const base:NonNullable<Painter>=(_c,g)=>{g.push(glow);};
function draw(p:Painter){
  const marks:Mark[]=[],lights:SceneGlow[]=[];
  const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push({x,y,w,h,ink:c.fillStyle});}};
  p?.(c as unknown as CanvasRenderingContext2D,lights);
  return {marks,lights};
}
function edit(r:RoomDef,x:number,y:number,t:string){r.rows[y]=r.rows[y]!.slice(0,x)+t+r.rows[y]!.slice(x+1);}
const center=(x:number)=>(x+.5)*TILE, floor=(y:number)=>(y+1)*TILE;
function setup(){
  const tools=makeFannTools(true),sump=makeFannSump(true,true),bellows=makeFannBellows(true);
  const shot=()=>draw(fannToolsArchitecture(tools,tools,sump,base));
  expect(toolsLinked(tools,sump)).toBe(true);
  return {tools,sump,bellows,shot};
}
test('Two grounded empty work benches and two matching notch racks have no baked hammers or premature note',()=>{
  const {tools,shot}=setup(),a=shot(),marks=a.marks;
  expect(a.lights).toEqual([]);
  expect(marks.length).toBeGreaterThan(600);
  expect(marks.every(m=>[m.x,m.y,m.w,m.h].every(Number.isFinite)&&m.w>0&&m.h>0)).toBe(true);
  const bench=(x:number,y:number)=>(m:Mark)=>m.x===center(x)-27&&m.y===floor(y)-16&&m.w===55&&m.h===7&&m.ink==='#31283a';
  for(const [x,y] of S.tools)expect(marks.some(bench(x,y))).toBe(true);
  const badge=(x:number,y:number)=>(m:Mark)=>m.x===center(x)+21-8&&m.y===floor(y)-31-4&&m.w===17&&m.h===11&&m.ink==='#b38c6c';
  for(const [i,[x,y]] of S.shelves.entries()){
    const u=center(x)+21,v=floor(y)-31;
    expect(marks.some(badge(x,y))).toBe(true);
    const marksN=marks.filter(m=>m.x>=u-7&&m.x+m.w<=u+8&&m.y===v&&m.w===3&&m.h===4&&m.ink==='#30283b');
    expect(marksN).toHaveLength(SHELF_NOTCHES[i]!);
  }
  // The paper and bright steel belong only to genuinely positioned
  // actor art. The shelf's own pale badge cuts are permitted, not a
  // second static hammer hidden behind the dynamic sprite.
  expect(marks.some(m=>m.ink==='#a294a7'||m.ink==='#cbb79b')).toBe(false);
  const [nx,ny]=S.note,note=(m:Mark)=>m.x===center(nx)-15&&m.y===floor(ny)-42&&m.w===31&&m.h===30;
  expect(marks.some(note)).toBe(true);
  for(const [x,y] of [S.tools[0],S.shelves[1],S.note])edit(tools,x,y+1,'.');
  const after=shot().marks;
  expect(after.some(bench(...S.tools[0]))).toBe(false);
  expect(after.some(bench(...S.tools[1]))).toBe(true);
  expect(after.some(badge(...S.shelves[1]))).toBe(false);
  expect(after.some(badge(...S.shelves[0]))).toBe(true);
  expect(after.some(note)).toBe(false);
});
test('Bench, rack and held hammers use the same pixel silhouette and metal, only true notch counts differ',()=>{
  const u=100,v=100;
  for(const [pose,headY] of [['bench',v-41],['rack',v-42],['held',v-17]] as const){
    for(const direction of [1,-1] as const){
      const pics=TOOL_NOTCHES.map(n=>draw(c=>toolsHammer(c,u,v,n,pose,direction)).marks);
      const notch=(m:Mark)=>m.y===headY+1&&m.w===3&&m.h===4&&m.ink==='#30283b';
      const lip=(m:Mark)=>m.y===headY+4&&m.w===3&&m.h===1&&m.ink==='#d2c1c5';
      expect(pics[0]!.filter(notch)).toHaveLength(2);
      expect(pics[1]!.filter(notch)).toHaveLength(1);
      expect(pics[0]!.filter(m=>!notch(m)&&!lip(m))).toEqual(pics[1]!.filter(m=>!notch(m)&&!lip(m)));
      const steel=pics[0]!.find(m=>m.ink==='#a294a7');
      expect(steel?.w).toBe(15);expect(steel?.h).toBe(7);
      expect(pics[0]!.every(m=>m.w>0&&m.h>0)).toBe(true);
    }
  }
  expect(draw(c=>toolsHammer(c,NaN,v,1,'rack')).marks).toEqual([]);
  expect(draw(c=>toolsNote(c,u,v,false)).marks).toEqual([]);
  const note=draw(c=>toolsNote(c,u,v,true)).marks;
  expect(note.some(m=>m.ink==='#cbb79b')).toBe(true);
  expect(note.every(m=>m.x>=u-10&&m.x+m.w<=u+10&&m.y>=v-37&&m.y+m.h<=v-14)).toBe(true);
});
test('Alternating knees and catch trim are rooted; future sealed pipe and rim never receive a visual doorway',()=>{
  const {tools,shot}=setup();
  const [l,,f]=S.shaft.treads[1]!;
  const bolt=(m:Mark)=>m.x===l*TILE+1&&m.y===f*TILE+6&&m.w===5&&m.h===3;
  expect(shot().marks.some(bolt)).toBe(true);
  edit(tools,l-1,f,'.');expect(shot().marks.some(bolt)).toBe(false);
  const [gl,,gf]=S.recess;
  const catchMark=(m:Mark)=>m.x===gl*TILE-4&&m.y===(gf-2)*TILE+4&&m.w===5&&m.h===3&&m.ink==='#31283a';
  expect(shot().marks.some(catchMark)).toBe(true);
  edit(tools,gl,gf,'.');expect(shot().marks.some(catchMark)).toBe(false);
  const a=shot().marks;
  expect(a.some(m=>m.x>=89*TILE||m.y>=11*TILE&&m.x>=13*TILE&&m.x+m.w<=17*TILE)).toBe(false);
});
test('Old Sump art stays byte-identical before the narrow real new approach; only exact reciprocal live rooms get furniture',()=>{
  const {tools,sump,bellows}=setup(),old=makeFannSump(true,false);
  const oldArt=fannSumpArchitecture(old,old,bellows,base),prior=fannSumpArchitecture(sump,sump,bellows,base);
  const oldShot=draw(oldArt),priorShot=draw(prior);
  expect(priorShot).toEqual(oldShot);
  const linked=draw(fannToolsArchitecture(sump,tools,sump,prior));
  expect(linked.marks.slice(0,priorShot.marks.length)).toEqual(priorShot.marks);
  const collar=linked.marks.slice(priorShot.marks.length);
  expect(collar.length).toBeGreaterThan(0);
  expect(collar.every(m=>m.x>=114*TILE&&m.x+m.w<=120*TILE&&m.y>=43*TILE-4&&m.y+m.h<=45*TILE)).toBe(true);
  expect(fannToolsArchitecture(makeFannTools(false),tools,sump,base)).toBe(base);
  expect(fannToolsArchitecture(tools,tools,old,base)).toBe(base);
  expect(fannToolsArchitecture({...tools,x:tools.x+1},tools,sump,base)).toBe(base);
  edit(tools,S.west[0],S.west[1],'#');expect(fannToolsArchitecture(sump,tools,sump,prior)).toBe(prior);
});
