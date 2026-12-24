import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {retakeArchitecture} from '../src/gfx/expedition-retake';
import {chalkArchitecture} from '../src/gfx/expedition-chalk';
import {expeditionUnderStageArchitecture} from '../src/gfx/expedition-under-stage';
import type {SceneGlow} from '../src/gfx/scenery';
import {makeRetake} from '../src/world/expedition-retake';
import {makeChalk} from '../src/world/expedition-chalk';
import {makeFrame} from '../src/world/expedition-frame';
import {makeUnderStage} from '../src/world/expedition-under-stage';
import {RETAKE_LAYOUT as R} from '../src/world/retake-route';
import type {RoomDef} from '../src/world/room';

type Paint=ReturnType<typeof retakeArchitecture>;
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
const fixture=()=>({retake:makeRetake(true,true),chalk:makeChalk(true,true),stage:makeUnderStage(true,true)});
test('Actual safety net and dry catch, grounded lower blank slate with no baked reflected pose',()=>{
  const s=fixture(),r=s.retake,shot=()=>draw(retakeArchitecture(r,r,s,base));
  const a=shot(),u=(R.view[0]+.5)*TILE,v=(R.view[1]+1)*TILE;
  const [l,h,f]=R.gap;
  const net=(m:Mark)=>m.x===l*TILE&&m.y===f*TILE+4&&m.w===5&&m.h===13&&m.ink==='#302831';
  const catchMark=(m:Mark)=>m.x===l*TILE+2&&m.y===R.gapFloor*TILE-2&&m.w===12;
  const slate=(m:Mark)=>m.x===u-20&&m.y===v-44&&m.w===41&&m.h===37&&m.ink==='#3e363f';
  expect(a.lights).toEqual([]);
  expect(a.marks.every(m=>[m.x,m.y,m.w,m.h].every(Number.isFinite)&&m.w>0&&m.h>0)).toBe(true);
  expect(a.marks.some(net)).toBe(true);expect(a.marks.some(catchMark)).toBe(true);expect(a.marks.some(slate)).toBe(true);
  const center=a.marks.filter(m=>m.x<=u&&m.x+m.w>u&&m.y<=v-24&&m.y+m.h>v-24);
  expect(center.at(-1)).toEqual({x:u-20,y:v-44,w:41,h:37,ink:'#3e363f'});
  edit(r,l-1,f,'.');expect(shot().marks.some(net)).toBe(false);
  edit(r,l-1,f,'#');edit(r,h,f+1,'~');expect(shot().marks.some(net)).toBe(false);
  edit(r,h,f+1,'.');edit(r,l,R.gapFloor,'.');expect(shot().marks.some(net)).toBe(false);
  expect(shot().marks.some(catchMark)).toBe(false);
  edit(r,R.view[0],R.view[1]+1,'.');expect(shot().marks.some(slate)).toBe(false);
});
test('Actual Stage and Chalk painters stay exact prefixes; new scenery never reaches the old fight or puzzle',()=>{
  const s=fixture(),r=s.retake,f=makeFrame(true,true);
  const oldStage=expeditionUnderStageArchitecture(s.stage),priorStage=draw(oldStage);
  const combinedStage=draw(retakeArchitecture(s.stage,r,s,oldStage));
  expect(combinedStage.marks.slice(0,priorStage.marks.length)).toEqual(priorStage.marks);
  const stage=combinedStage.marks.slice(priorStage.marks.length);
  expect(stage.length).toBeGreaterThan(0);
  expect(stage.every(m=>m.x>=90*TILE&&m.x+m.w<=112*TILE&&m.y>=8*TILE&&m.y+m.h<=33*TILE)).toBe(true);
  const oldChalk=chalkArchitecture(s.chalk,f,s.chalk,base),priorChalk=draw(oldChalk);
  const combinedChalk=draw(retakeArchitecture(s.chalk,r,s,oldChalk));
  expect(combinedChalk.marks.slice(0,priorChalk.marks.length)).toEqual(priorChalk.marks);
  const chalk=combinedChalk.marks.slice(priorChalk.marks.length);
  expect(chalk.length).toBeGreaterThan(0);
  expect(chalk.every(m=>m.x>=71*TILE&&m.x+m.w<=89*TILE&&m.y>=6*TILE&&m.y+m.h<=11*TILE)).toBe(true);
  const closedStage=makeUnderStage(true,false),closedChalk=makeChalk(true,false);
  expect(retakeArchitecture(closedStage,r,s,base)).toBe(base);
  expect(retakeArchitecture(closedChalk,r,s,base)).toBe(base);
  expect(retakeArchitecture(s.stage,makeRetake(true,false),s,base)).toBe(base);
  edit(s.stage,R.curtain[0],R.curtain[1],'#');expect(retakeArchitecture(s.stage,r,s,base)).toBe(base);
  edit(s.chalk,89,6,'#');expect(retakeArchitecture(s.chalk,r,s,base)).toBe(base);
});
test('Real shaft knees disappear when their supporting lower wall tile is removed',()=>{
  const s=fixture(),r=s.retake,shot=()=>draw(retakeArchitecture(r,r,s,base));
  const [l]=R.westShaft.span;
  const f=R.westShaft.treads.find(y=>r.rows[y]?.[l]==='='&&r.rows[y]?.[l-1]==='#'&&r.rows[y+1]?.[l-1]==='#'&&r.rows[y+1]?.[l]==='.')!;
  expect(f).toBeDefined();
  const bolt=(m:Mark)=>m.x===l*TILE+5&&m.y===f*TILE+24&&m.w===3&&m.ink==='#98796c';
  expect(shot().marks.some(bolt)).toBe(true);
  edit(r,l-1,f+1,'.');expect(shot().marks.some(bolt)).toBe(false);
});
