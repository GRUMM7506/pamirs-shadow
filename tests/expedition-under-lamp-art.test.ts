import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {underLampArchitecture} from '../src/gfx/expedition-under-lamp';
import {lampHallLetter,lampWindowFrame,type LampWindowPhase} from '../src/gfx/under-lamp-window';
import {underCutArchitecture} from '../src/gfx/expedition-under-cut';
import {frameArchitecture} from '../src/gfx/expedition-frame';
import {expeditionUnderHallArchitecture} from '../src/gfx/expedition-under-hall';
import {makeUnderLamp} from '../src/world/expedition-under-lamp';
import {makeUnderCut} from '../src/world/expedition-under-cut';
import {makeUnderWaves} from '../src/world/expedition-under-waves';
import {makeChalk} from '../src/world/expedition-chalk';
import {makeFrame} from '../src/world/expedition-frame';
import {makeUnderHall} from '../src/world/expedition-under-hall';
import {UNDER_LAMP_LAYOUT as L} from '../src/world/under-lamp-route';
import {UNDER_LAMP_TIMING as T,UNDER_LAMP_HALL_SLATE,UNDER_LAMP_LETTER,underLampLetterEarned} from '../src/story/expedition-under-lamp';
import type {RoomDef} from '../src/world/room';
import type {SceneGlow} from '../src/gfx/scenery';

type Painter=ReturnType<typeof underLampArchitecture>;
type Mark={x:number;y:number;w:number;h:number;ink:string};
const lampGlow:SceneGlow={x:1,y:2,r:20,a:.2,color:'#fff',flicker:0};
const base:NonNullable<Painter>=(_c,g)=>{g.push(lampGlow);};
function draw(p:Painter){
  const marks:Mark[]=[],lights:SceneGlow[]=[];
  const c={fillStyle:'',save(){},restore(){},beginPath(){},rect(){},clip(){},fillRect(x:number,y:number,w:number,h:number){marks.push({x,y,w,h,ink:c.fillStyle});}};
  p?.(c as unknown as CanvasRenderingContext2D,lights);
  return {marks,lights};
}
function edit(r:RoomDef,x:number,y:number,t:string){r.rows[y]=r.rows[y]!.slice(0,x)+t+r.rows[y]!.slice(x+1);}
const center=(x:number)=>(x+.5)*TILE;
const floor=L.deck*TILE,start=center(L.control[0]),finish=center(L.brake[0]);
function setup(){
  const lamp=makeUnderLamp(true,true),cut=makeUnderCut(true,true,true),frame=makeFrame(true,true,true);
  return {lamp,cut,frame,shot:()=>draw(underLampArchitecture(lamp,lamp,{cut,frame},base))};
}
test('The rear projection is mounted across two true dry banks; the dark gap and lower catch are never painted as a bridge',()=>{
  const {lamp,shot}=setup(),a=shot(),marks=a.marks;
  expect(a.lights).toEqual([]);
  expect(marks.length).toBeGreaterThan(800);
  expect(marks.every(m=>[m.x,m.y,m.w,m.h].every(Number.isFinite)&&m.w>0&&m.h>0)).toBe(true);
  const panel=(m:Mark)=>m.ink==='#403941'&&m.w>400&&m.h===54;
  const screen=marks.find(panel);
  expect(screen).toEqual({x:center(L.control[0]-3)+8,y:floor-61,w:center(L.brake[0]+3)-center(L.control[0]-3)-15,h:54,ink:'#403941'});
  // Any screen pixels after the matte belong only to its local border.
  // No static glow, aperture, engraved answer or floor-covering bridge.
  expect(marks.some(m=>m.ink==='#84705e')).toBe(false);
  expect(marks.some(m=>m.ink==='#e4c49e')).toBe(false);
  const [l,h,g]=L.gap,[,,n]=L.net;
  expect(marks.filter(m=>m.x>=l*TILE&&m.x+m.w<=(h+1)*TILE&&m.y>=g*TILE&&m.y+m.h<=n*TILE)).toEqual([]);
  const stop=(m:Mark)=>m.x===finish-14&&m.y===floor-3&&m.w===29&&m.h===3;
  expect(marks.some(stop)).toBe(true);
  edit(lamp,L.brake[0],L.deck,'.');expect(shot().marks.some(stop)).toBe(false);
  edit(lamp,L.control[0]-3,L.deck,'.');expect(shot().marks.some(panel)).toBe(false);
});
test('Alternating side knees and the real safety weave disappear if their wall or net support is removed',()=>{
  const {lamp,shot}=setup();
  const [l,h,f]=L.switchback.treads[1]!;
  const left=(m:Mark)=>m.x===l*TILE&&m.y===f*TILE+7&&m.w===3&&m.h===3&&m.ink==='#98796c';
  const [nl,,nf]=L.net;
  const net=(m:Mark)=>m.x===nl*TILE+1&&m.y===nf*TILE+5&&m.w===2&&m.h===3;
  expect(shot().marks.some(left)).toBe(true);expect(shot().marks.some(net)).toBe(true);
  edit(lamp,l-1,f,'.');expect(shot().marks.some(left)).toBe(false);
  edit(lamp,nl,nf,'.');expect(shot().marks.some(net)).toBe(false);
  expect(shot().marks.some(m=>m.ink==='#84705e')).toBe(false);
  expect(h).toBeGreaterThan(l);
});
test('Only exact reciprocal true pairs get new collars, and all old source painter strokes remain intact',()=>{
  const {lamp,frame,cut}=setup(),waves=makeUnderWaves(true,true),chalk=makeChalk(true,true,true),hall=makeUnderHall(true,true,true);
  const cutBefore=makeUnderCut(true,true,false);
  const priorC=underCutArchitecture(cut,cut,{waves,chalk},base);
  const oldC=draw(underCutArchitecture(cutBefore,cutBefore,{waves,chalk},base)),priorCDraw=draw(priorC);
  expect(priorCDraw).toEqual(oldC);
  const linkedC=draw(underLampArchitecture(cut,lamp,{cut,frame},priorC));
  expect(linkedC.marks.slice(0,priorCDraw.marks.length)).toEqual(priorCDraw.marks);
  expect(linkedC.marks.slice(priorCDraw.marks.length).every(m=>m.x>=TILE&&m.x+m.w<=4*TILE&&m.y>=11*TILE-3&&m.y+m.h<=11*TILE)).toBe(true);
  const frameBefore=makeFrame(true,true,false);
  const priorF=frameArchitecture(frame,hall,frame,base),oldF=draw(frameArchitecture(frameBefore,hall,frameBefore,base)),priorFDraw=draw(priorF);
  const outside=(m:Mark)=>m.x+m.w<=43*TILE||m.x>=47*TILE||m.y+m.h<47*TILE-5||m.y>=50*TILE;
  expect(priorFDraw.marks.filter(outside)).toEqual(oldF.marks.filter(outside));
  const linkedF=draw(underLampArchitecture(frame,lamp,{cut,frame},priorF));
  expect(linkedF.marks.slice(0,priorFDraw.marks.length)).toEqual(priorFDraw.marks);
  expect(linkedF.marks.slice(priorFDraw.marks.length).every(m=>m.x>=42*TILE&&m.x+m.w<=48*TILE&&m.y>=47*TILE&&m.y+m.h<=50*TILE)).toBe(true);
  expect(underLampArchitecture(makeUnderLamp(false,false),lamp,{cut,frame},base)).toBe(base);
  expect(underLampArchitecture({...lamp,secret:false},lamp,{cut,frame},base)).toBe(base);
  edit(lamp,89,6,'#');expect(underLampArchitecture(cut,lamp,{cut,frame},priorC)).toBe(priorC);
  edit(lamp,43,0,'#');expect(underLampArchitecture(frame,lamp,{cut,frame},priorF)).toBe(priorF);
  expect(underLampArchitecture(hall,lamp,{cut,frame},base)).toBe(base);
});
test('All 241 sampled phase frames keep the exact aperture, bounded panel, fixed contrast and no flashing or fake floor',()=>{
  const phases:readonly [LampWindowPhase,number][]=[['warning',T.warning],['moving',T.travel],['brake',T.brake]];
  const shot=(x:number,phase:LampWindowPhase,p:number)=>draw(c=>lampWindowFrame(c,start,finish,floor,x,T.halfWidth,phase,p)).marks;
  expect(shot(start,'idle',0).some(m=>m.ink==='#302a33')).toBe(false);
  const hueSets=new Set<string>();
  for(const [phase,n] of phases)for(let t=0;t<=n;t++){
    const x=phase==='warning'?start:phase==='moving'?start+(finish-start)*t/n:finish;
    const marks=shot(x,phase,t/n);
    const interval=marks.find(m=>m.ink==='#302a33');
    expect(interval).toEqual({x:Math.round(x-T.halfWidth),y:floor-51,w:T.halfWidth*2,h:42,ink:'#302a33'});
    expect(marks.every(m=>m.x>=start-36&&m.x+m.w<=finish+36&&m.y>=floor-60&&m.y+m.h<=floor-5&&m.w>0&&m.h>0)).toBe(true);
    const hues=[...new Set(marks.map(m=>m.ink))].sort();
    // Ignore the optional nonzero elapsed ruler fill on tick zero.
    hueSets.add(hues.filter(h=>h!=='#a38a73').join(','));
  }
  expect(hueSets.size).toBe(1);
  expect(shot(start-1,'moving',.5)).toEqual([]);
  expect(shot(NaN,'moving',.5)).toEqual([]);
});
test('Existing authored Hall slate alone has a tiny locally earned T; the base stays unchanged until exact numeric proof and visit',()=>{
  const {lamp,cut,frame}=setup(),hall=makeUnderHall(true,true,true);
  const p=expeditionUnderHallArchitecture(hall)!;
  const old=draw(c=>p(c)),same=draw(underLampArchitecture(hall,lamp,{cut,frame},c=>p(c)));
  expect(same).toEqual(old);
  const [x,y]=UNDER_LAMP_HALL_SLATE,u=center(x),v=(y+1)*TILE;
  expect(hall.rows[y+1]?.slice(x-1,x+2)).toBe('###');
  const snapshot=(flag:unknown,visited:string[],shown=true)=>{
    const valid=underLampLetterEarned({flags:{[UNDER_LAMP_LETTER]:flag as number},visited});
    return draw(c=>lampHallLetter(c,u,v,valid&&shown)).marks;
  };
  for(const bad of [0,2,-1,true,'1',undefined,NaN,Infinity])expect(snapshot(bad,['x_lamp'])).toEqual([]);
  expect(snapshot(1,[])).toEqual([]);expect(snapshot(1,['x_lamp'],false)).toEqual([]);
  const earned=snapshot(1,['x_lamp']);
  expect(earned.some(m=>m.ink==='#e4c49e')).toBe(true);
  expect(earned.every(m=>m.x>=u-7&&m.x+m.w<=u+8&&m.y>=v-24&&m.y+m.h<=v-6)).toBe(true);
});
