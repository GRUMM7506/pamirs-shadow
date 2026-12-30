import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {fannPipeArchitecture} from '../src/gfx/expedition-fann-pipe';
import {pipeTrialFrame,type PipeTrialPhase} from '../src/gfx/fann-pipe-trial';
import {fannToolsArchitecture} from '../src/gfx/expedition-fann-tools';
import {fannSiphonArchitecture} from '../src/gfx/expedition-fann-siphon';
import {makeFannPipe} from '../src/world/expedition-fann-pipe';
import {makeFannTools} from '../src/world/expedition-fann-tools';
import {makeFannSiphon} from '../src/world/expedition-fann-siphon';
import {makeFannSump} from '../src/world/expedition-fann-sump';
import {FANN_PIPE_LAYOUT as P} from '../src/world/fann-pipe';
import {pipeLinked} from '../src/story/expedition-fann-pipe-route';
import type {RoomDef} from '../src/world/room';
import type {SceneGlow} from '../src/gfx/scenery';

type Painter=ReturnType<typeof fannPipeArchitecture>;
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
function setup(){
  const pipe=makeFannPipe(true,true),tools=makeFannTools(true,true),siphon=makeFannSiphon(true);
  const shot=()=>draw(fannPipeArchitecture(pipe,pipe,{tools,siphon},base));
  expect(pipeLinked(pipe,tools,'tools')).toBe(true);
  expect(pipeLinked(pipe,siphon,'siphon')).toBe(true);
  return {pipe,tools,siphon,shot};
}
const lowX=(P.strike[0]+P.strike[2]/2)*TILE,lowY=P.strike[1]*TILE;
const highX=(P.high[0]+.5)*TILE,highY=P.high[2]*TILE;
test('The true strike face is attached to a real ceiling above actual water, not painted as a walkable slope',()=>{
  const {pipe,shot}=setup(),marks=shot().marks,[x,y,w]=P.strike,[,bank,bf]=P.launch;
  expect(marks.length).toBeGreaterThan(350);
  expect(shot().lights).toEqual([]);
  expect(marks.every(m=>[m.x,m.y,m.w,m.h].every(Number.isFinite)&&m.w>0&&m.h>0)).toBe(true);
  const tip=(m:Mark)=>m.x===x*TILE+10&&m.y===y*TILE&&m.w===w*TILE-19&&m.h===2&&m.ink==='#cfb6a0';
  expect(marks.some(tip)).toBe(true);
  expect(pipe.rows[y]?.slice(x,x+w)).toBe('.'.repeat(w));
  expect(pipe.rows[bf]?.slice(x,x+w)).toBe('~'.repeat(w));
  expect(marks.some(m=>m.ink==='#ecd0a6'||m.ink==='#d4a173')).toBe(false); // static art no genuine hit/success
  edit(pipe,bank,bf,'.');expect(shot().marks.some(tip)).toBe(false);
  edit(pipe,bank,bf,'#');edit(pipe,x,bf,'.');expect(shot().marks.some(tip)).toBe(false);
  edit(pipe,x,bf,'~');let roof=y-1;while(pipe.rows[roof]?.[x]==='.')roof--;
  edit(pipe,x+1,roof,'.');expect(shot().marks.some(tip)).toBe(false);
});
test('Upper one-way bracket has two physical anchors and its plate vanishes if actual supports are absent',()=>{
  const {pipe,shot}=setup(),[l,h,f]=P.high;
  const cap=(m:Mark)=>m.x===highX-7&&m.y===f*TILE-3&&m.w===15&&m.h===5;
  const anchor=(m:Mark)=>m.x===(h+1)*TILE-5&&m.y===f*TILE+31&&m.w===7&&m.h===15;
  expect(shot().marks.some(cap)).toBe(true);expect(shot().marks.some(anchor)).toBe(true);
  edit(pipe,h+1,f+2,'.');expect(shot().marks.some(cap)).toBe(false);
  edit(pipe,h+1,f+2,'#');edit(pipe,l,f,'.');expect(shot().marks.some(anchor)).toBe(false);
});
test('Muted feedback has four distinct true shapes, bounded local timing and no strobe or screen-wide mark',()=>{
  const shot=(phase:PipeTrialPhase,p:number)=>draw(c=>pipeTrialFrame(c,lowX,lowY,highX,highY,phase,p)).marks;
  const idle=shot('idle',0),armed=shot('armed',0),miss=shot('miss',0),landed=shot('landed',0);
  // Distinguishable state drawings even if their palettes are ignored.
  const shape=(a:Mark[])=>a.map(({x,y,w,h})=>[x,y,w,h]);
  expect(new Set([idle,armed,miss,landed].map(a=>JSON.stringify(shape(a)))).size).toBe(4);
  const timer=(m:Mark)=>m.x===highX+12&&m.w===3&&m.ink==='#ecd0a6';
  const long=armed.find(timer),half=shot('armed',.5).find(timer),zero=shot('armed',1).find(timer);
  expect(long?.h).toBe(18);expect(half?.h).toBe(9);expect(zero).toBeUndefined();
  expect(shot('idle',1)).toEqual(idle);expect(shot('miss',1)).toEqual(miss);expect(shot('landed',1)).toEqual(landed);
  for(let i=0;i<=100;i++){
    const marks=shot('armed',i/100);
    expect(marks.every(m=>m.w<=8&&m.h<=20&&m.w>0&&m.h>0&&(
      m.x>=lowX-14&&m.x+m.w<=lowX+14&&m.y>=lowY-33&&m.y+m.h<=lowY+7||
      m.x>=highX-14&&m.x+m.w<=highX+17&&m.y>=highY-33&&m.y+m.h<=highY+1
    ))).toBe(true);
  }
  expect(draw(c=>pipeTrialFrame(c,lowX,lowY,highX,lowY+1,'armed',0)).marks).toEqual([]);
});
test('Only exact independent reciprocal seams add native art; old Tools and Siphon painters stay identical before scoped trims',()=>{
  const {pipe,tools,siphon}=setup(),oldTools=makeFannTools(true,false),oldSiphon=makeFannSiphon(false),sump=makeFannSump(true,true);
  const priorT=fannToolsArchitecture(tools,tools,sump,base),oldT=fannToolsArchitecture(oldTools,oldTools,sump,base);
  expect(draw(priorT)).toEqual(draw(oldT));
  const linkT=draw(fannPipeArchitecture(tools,pipe,{tools,siphon},priorT)),beforeT=draw(priorT);
  expect(linkT.marks.slice(0,beforeT.marks.length)).toEqual(beforeT.marks);
  expect(linkT.marks.slice(beforeT.marks.length).every(m=>m.x>=88*TILE&&m.x+m.w<=90*TILE&&m.y>=6*TILE&&m.y+m.h<=11*TILE)).toBe(true);
  const priorS=fannSiphonArchitecture(siphon),oldS=fannSiphonArchitecture(oldSiphon);
  expect(draw(priorS)).toEqual(draw(oldS));
  const linkS=draw(fannPipeArchitecture(siphon,pipe,{tools,siphon},priorS)),beforeS=draw(priorS);
  expect(linkS.marks.slice(0,beforeS.marks.length)).toEqual(beforeS.marks);
  const collar=linkS.marks.slice(beforeS.marks.length);
  expect(collar.length).toBeGreaterThan(20);
  expect(collar.every(m=>m.x>=12*TILE&&m.x+m.w<=27*TILE&&m.y>=13*TILE&&m.y+m.h<=51*TILE)).toBe(true);
  expect(fannPipeArchitecture(makeFannPipe(false,false),pipe,{tools,siphon},base)).toBe(base);
  expect(fannPipeArchitecture(pipe,pipe,{tools:oldTools,siphon:oldSiphon},base)).toBe(base);
  expect(fannPipeArchitecture(makeFannPipe(true,false),pipe,{tools},base)).not.toBe(base);
  expect(fannPipeArchitecture(makeFannPipe(false,true),pipe,{siphon},base)).not.toBe(base);
  edit(pipe,P.roof[0],P.roof[2],'#');
  expect(fannPipeArchitecture(siphon,pipe,{tools,siphon},priorS)).toBe(priorS);
  expect(fannPipeArchitecture(tools,pipe,{tools,siphon},priorT)).not.toBe(priorT);
});
