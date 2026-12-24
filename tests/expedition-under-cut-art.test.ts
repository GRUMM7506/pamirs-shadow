import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {underCutArchitecture} from '../src/gfx/expedition-under-cut';
import {cutCueFrame,cutRecordingFrame,type CutRecordingPhase} from '../src/gfx/under-cut-recordings';
import {chalkArchitecture} from '../src/gfx/expedition-chalk';
import {retakeArchitecture} from '../src/gfx/expedition-retake';
import {wavesArchitecture} from '../src/gfx/expedition-under-waves';
import {makeUnderCut} from '../src/world/expedition-under-cut';
import {makeUnderWaves} from '../src/world/expedition-under-waves';
import {makeRetake} from '../src/world/expedition-retake';
import {makeChalk} from '../src/world/expedition-chalk';
import {makeFrame} from '../src/world/expedition-frame';
import {makeUnderStage} from '../src/world/expedition-under-stage';
import {UNDER_CUT_LAYOUT as L} from '../src/world/under-cut-route';
import {CUT_RECORDINGS} from '../src/story/expedition-under-cut';
import type {RoomDef} from '../src/world/room';
import type {SceneGlow} from '../src/gfx/scenery';

type Painter=ReturnType<typeof underCutArchitecture>;
type Mark={x:number;y:number;w:number;h:number;ink:string};
const lamp:SceneGlow={x:1,y:2,r:20,a:.2,color:'#fff',flicker:0};
const base:NonNullable<Painter>=(_c,g)=>{g.push(lamp);};
const draw=(p:Painter)=>{
  const marks:Mark[]=[],lights:SceneGlow[]=[];
  const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push({x,y,w,h,ink:c.fillStyle});}};
  p?.(c as unknown as CanvasRenderingContext2D,lights);
  return {marks,lights};
};
function edit(r:RoomDef,x:number,y:number,t:string){r.rows[y]=r.rows[y]!.slice(0,x)+t+r.rows[y]!.slice(x+1);}
const center=(x:number)=>(x+.5)*TILE;
const feet=(y:number)=>(y+1)*TILE;
function setup(){
  const cut=makeUnderCut(true,true),waves=makeUnderWaves(true,true),chalk=makeChalk(true,true,true);
  return {cut,waves,chalk,shot:()=>draw(underCutArchitecture(cut,cut,{waves,chalk},base))};
}
test('The three rooted projectors have exactly identical clear matte screens and a dry lower reward slate',()=>{
  const {cut,shot}=setup(),a=shot(),marks=a.marks;
  expect(a.lights).toEqual([]);
  expect(marks.length).toBeGreaterThan(400);
  expect(marks.every(m=>[m.x,m.y,m.w,m.h].every(Number.isFinite)&&m.w>0&&m.h>0)).toBe(true);
  const screen=(m:Mark)=>m.w===89&&m.h===47&&m.ink==='#403941';
  const lower=(m:Mark)=>m.w===59&&m.h===45&&m.ink==='#3e363f';
  const screens=marks.filter(screen);
  expect(screens).toEqual(L.stations.map(([x,y])=>({x:center(x)-44,y:feet(y)-52,w:89,h:47,ink:'#403941'})));
  // No static ink within the projected rectangle, beyond the blank
  // matte itself. No hero, no future timeline, and no answer symbol.
  for(const s of screens){
    const inside=(m:Mark)=>m.x<s.x+s.w&&m.x+m.w>s.x&&m.y<s.y+s.h&&m.y+m.h>s.y;
    expect(marks.slice(marks.indexOf(s)+1).filter(inside)).toEqual([]);
  }
  const [cx,cy]=L.cue;
  const cue={x:center(cx)-29,y:feet(cy)-53,w:59,h:45,ink:'#3e363f'};
  expect(marks.filter(lower)).toEqual([cue]);
  const lowInside=(m:Mark)=>m.x<cue.x+cue.w&&m.x+m.w>cue.x&&m.y<cue.y+cue.h&&m.y+m.h>cue.y;
  expect(marks.slice(marks.findIndex(lower)+1).filter(lowInside)).toEqual([]);
  edit(cut,L.stations[1][0]+2,11,'.');expect(shot().marks.filter(screen)).toHaveLength(2);
  edit(cut,cx,47,'.');expect(shot().marks.filter(lower)).toHaveLength(0);
});
test('Each different production mount has a real physical root, independently of the three matte panels',()=>{
  const {cut,shot}=setup();
  const mounted=[
    {x:center(L.stations[0][0])-77,y:feet(L.stations[0][1])-48,w:22,h:6,ink:'#302831'},
    {x:center(L.stations[1][0])-33,y:feet(L.stations[1][1])-96,w:67,h:6,ink:'#302831'},
    {x:center(L.stations[2][0])+56,y:feet(L.stations[2][1])-13,w:24,h:6,ink:'#302831'},
  ];
  const has=(m:Mark)=>shot().marks.some(q=>q.x===m.x&&q.y===m.y&&q.w===m.w&&q.h===m.h&&q.ink===m.ink);
  expect(mounted.map(has)).toEqual([true,true,true]);
  edit(cut,L.stations[0][0]-5,11,'.');
  edit(cut,L.stations[1][0],4,'.');
  edit(cut,L.stations[2][0]+5,11,'.');
  expect(mounted.map(has)).toEqual([false,false,false]);
  expect(shot().marks.filter(m=>m.w===89&&m.h===47&&m.ink==='#403941')).toHaveLength(3);
});
test('Only exact reciprocal secret doors receive editing props and no old scene receives an extra reveal',()=>{
  const {cut,waves,chalk}=setup();
  expect(underCutArchitecture({...cut,secret:false},cut,{waves,chalk},base)).toBe(base);
  expect(underCutArchitecture(makeUnderCut(false,false),cut,{waves,chalk},base)).toBe(base);
  expect(underCutArchitecture(cut,cut,{waves:makeUnderWaves(true,false),chalk:makeChalk(true,true,false)},base)).toBe(base);
  const retake=makeRetake(true,true,true),stage=makeUnderStage(true,true),frame=makeFrame(true,true);
  const chalkPrior=retakeArchitecture(chalk,retake,{chalk,stage},chalkArchitecture(chalk,frame,chalk,base));
  const old=draw(chalkPrior),combined=draw(underCutArchitecture(chalk,cut,{waves,chalk},chalkPrior));
  expect(combined.marks.slice(0,old.marks.length)).toEqual(old.marks);
  expect(combined.lights).toEqual(old.lights);
  expect(combined.marks.slice(old.marks.length).every(m=>m.x>=72*TILE&&m.x+m.w<=78*TILE&&m.y>=29*TILE&&m.y+m.h<=34*TILE)).toBe(true);
  const wavesPrior=wavesArchitecture(waves,retake,waves,base);
  const wOld=draw(wavesPrior),wCombined=draw(underCutArchitecture(waves,cut,{waves,chalk},wavesPrior));
  expect(wCombined.marks.slice(0,wOld.marks.length)).toEqual(wOld.marks);
  expect(wCombined.marks.slice(wOld.marks.length).every(m=>m.x>=TILE&&m.x+m.w<=4*TILE&&m.y>=11*TILE-3&&m.y+m.h<=11*TILE)).toBe(true);
  edit(cut,149,6,'#');expect(underCutArchitecture(waves,cut,{waves,chalk},wavesPrior)).toBe(wavesPrior);
  edit(cut,73,0,'#');expect(underCutArchitecture(chalk,cut,{waves,chalk},chalkPrior)).toBe(chalkPrior);
});
test('The recording reveals only elapsed hero and steps; inactive records are visually identical',()=>{
  const shot=(i:number,t:number,p:CutRecordingPhase='playing')=>draw((c)=>cutRecordingFrame(c,100,100,i,t,p)).marks;
  for(const p of ['idle','seen','choosing','solved'] as const){
    const a=shot(0,0,p);
    expect(shot(1,108,p)).toEqual(a);
    expect(shot(2,52,p)).toEqual(a);
  }
  for(const [i,r] of CUT_RECORDINGS.entries()){
    const data=Array.from({length:109},(_,t)=>shot(i,t));
    for(let t=0;t<=108;t++){
      const marks=data[t]!;
      const hero=marks.some(m=>m.ink==='#c18d91');
      expect(hero, `${i}:${t}`).toBe(t>=r.heroStart&&t<=r.heroEnd);
      // Only the persistent step marker in the lower event row, with
      // equal geometry/color for early, ordinary, and late steps.
      const disclosed=marks.filter(m=>m.y===87&&m.w===3&&m.h===3);
      expect(disclosed).toHaveLength(r.steps.filter(s=>s<=t).length);
      expect(marks.every(m=>m.x>=56&&m.x+m.w<=145&&m.y>=48&&m.y+m.h<=94&&m.w>0&&m.h>0)).toBe(true);
    }
  }
  expect(shot(1,23).some(m=>m.ink==='#edcaad'&&m.y>=76&&m.y<=82)).toBe(true);
  expect(shot(1,23).some(m=>m.ink==='#c18d91')).toBe(false);
  expect(shot(1,16).some(m=>m.y===87&&m.w===3&&m.h===3)).toBe(false);
  expect(draw(c=>cutCueFrame(c,100,100,false)).marks).toEqual([]);
  expect(draw(c=>cutCueFrame(c,100,100,true)).marks.length).toBeGreaterThan(8);
});
