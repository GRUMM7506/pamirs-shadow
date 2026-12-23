import {expect,test} from 'vitest';
import {
  drawKhurshedAsht,drawKhurshedAshtRam,drawKhurshedPendingTracks,drawKhurshedStandSweep,KHURSHED_ASHT_EYE,
  type KhurshedAshtOptions,type KhurshedAshtPose,
} from '../src/gfx/khurshed-asht';

type Mark={x:number;y:number;w:number;h:number;ink:string};
function nativePixels(draw:(c:CanvasRenderingContext2D)=>void):Mark[]{
  const stamps:Mark[]=[];
  const canvas={fillStyle:'',fillRect(x:number,y:number,w:number,h:number){
    stamps.push({x,y,w,h,ink:canvas.fillStyle});
  }};
  draw(canvas as unknown as CanvasRenderingContext2D);
  return stamps;
}
function frame(pose:KhurshedAshtPose,t:number,o:KhurshedAshtOptions={},f=1){
  return nativePixels(c=>drawKhurshedAsht(c,0,0,f,pose,t,o));
}
function bounds(a:Mark[]){
  return [Math.min(...a.map(s=>s.x)),Math.min(...a.map(s=>s.y)),
    Math.max(...a.map(s=>s.x+s.w)),Math.max(...a.map(s=>s.y+s.h))];
}
function assertMirror(right:Mark[],left:Mark[]){
  expect(left).toEqual(right.map(k=>({...k,x:-k.x-k.w})));
}

test('The grounded Asht silhouette is substantially larger, while the rolling sprite stays at its exact 48×44 hit silhouette',()=>{
  const [l,t,r,b]=bounds(frame('stand',15,{crook:true}));
  expect([r!-l!,b!-t!]).toEqual([68,103]); // Same-origin old authored idle measured 58×85.
  expect(b).toBe(0);
  expect(bounds(frame('ball',44,{spin:1.5}))).toEqual([-24,-44,24,0]);
  expect(bounds(frame('sit',50,{wave:64}))[3]).toBe(0);
});

test('Walk, windup, leap, recovery, surrender, hit and staff call are distinct without painting under the feet; both facings mirror',()=>{
  const poses:readonly [KhurshedAshtPose,number,KhurshedAshtOptions][]=[
    ['stand',9,{walk:true}],['squat',20,{crook:true,cock:true}],['air',17,{}],
    ['bump',17,{red:true}],['throw',17,{}],['flat',31,{dizzy:true}],
    ['sit',50,{wave:64}],['sit',35,{tea:true,crook:true,sip:true}],['stand',16,{white:true}],
    ['stand',31,{crook:true,summon:{phase:'call',elapsed:45,duration:60}}],
    ['stand',31,{crook:true,summon:{phase:'release',elapsed:61,duration:60}}],
    ['stand',31,{crook:true,summon:{phase:'recovery',elapsed:244,duration:60}}],
  ];
  const fingerprints=[];
  for(const [pose,t,o] of poses){
    const right=frame(pose,t,o),left=frame(pose,t,o,-1);
    assertMirror(right,left);
    const [l,top,r,bottom]=bounds(right);
    expect(top).toBeGreaterThanOrEqual(-120);
    expect(bottom).toBeLessThanOrEqual(0);
    expect(l).toBeGreaterThanOrEqual(-48);expect(r).toBeLessThanOrEqual(49);
    expect(right.length).toBeLessThan(1800);
    expect(right.every(m=>[m.x,m.y,m.w,m.h].every(Number.isInteger))).toBe(true);
    expect(KHURSHED_ASHT_EYE[1]).toBeLessThan(0);
    if(o.white)expect(right.every(m=>m.ink==='#ffffff')).toBe(true);
    fingerprints.push(JSON.stringify(right));
  }
  expect(new Set(fingerprints).size).toBe(poses.length);
  expect(frame('stand',0,{walk:true})).not.toEqual(frame('stand',9,{walk:true}));
});

test('The new ram hoof, stride and retreat shapes stay clear of the ground, and a delayed pad cue stops exactly at release',()=>{
  const run=(state:'hoof'|'charge'|'recover',t:number,f=1)=>nativePixels(c=>drawKhurshedAshtRam(c,0,0,f,state,t));
  const hoof=run('hoof',5),charge=run('charge',5),recover=run('recover',5);
  expect(hoof).not.toEqual(charge);
  expect(charge).not.toEqual(recover);
  for(const state of ['hoof','charge','recover'] as const){
    const d=run(state,5),b=bounds(d);
    assertMirror(d,run(state,5,-1));
    expect(b[3]).toBeLessThanOrEqual(0);
    expect(b[1]).toBeGreaterThanOrEqual(-24);
    expect(d.some(s=>s.ink==='#dec695')).toBe(true); // visible curled horn
  }
  const marks=(t:number,d:number)=>nativePixels(c=>drawKhurshedPendingTracks(c,0,0,1,t,d));
  expect(marks(59,60)).toHaveLength(8);
  expect(marks(60,60)).toEqual([]);
  expect(marks(60,134)).toHaveLength(6); // the other mouth remains pending during first release
});

test('The late-stage low/high/whistle and open recovery remain distinct at neutral brightness and on the same mirrored rig',()=>{
  const snapshots=new Set<string>();
  for(const [beat,phase,duration] of [
    ['low','tell',42],['high','tell',42],['ram','tell',56],
    ['low','active',56],['high','active',56],['open','open',104],
  ] as const){
    for(const elapsed of [0,5,12,29,duration-1]){
      const o:KhurshedAshtOptions={crook:true,finalStand:{beat,phase,elapsed,duration}};
      const r=frame('stand',20+elapsed,o);
      const [l,t,x,b]=bounds(r);
      assertMirror(r,frame('stand',20+elapsed,o,-1));
      expect([l!>=-42,t!>=-128,x!<=48,b!<=0]).toEqual([true,true,true,true]);
      expect(r.every(m=>m.ink!=='#ffffff')).toBe(true);
      expect(r.length).toBeLessThan(1800);
      if(elapsed===12)snapshots.add(JSON.stringify(r));
    }
  }
  expect(snapshots.size).toBe(6);
});

test('Late sweep previews mirror at the exact lane heights and never outlast the pending beat',()=>{
  const sweep=(height:number,dir:number,to:number,elapsed=25)=>
    nativePixels(c=>drawKhurshedStandSweep(c,0,to,height,dir,elapsed,42));
  const low=sweep(-10,1,155),high=sweep(-46,1,155);
  expect(low.length).toBe(12);
  expect(high).toEqual(low.map(k=>({...k,y:k.y-36})));
  assertMirror(low,sweep(-10,-1,-155));
  const rail=sweep(-10,1,0);
  expect(rail).toHaveLength(3);
  expect(rail.every(k=>k.x>=-12&&k.x+k.w<=12)).toBe(true); // within the native 24px-wide launch frame
  expect(sweep(-10,1,155,42)).toEqual([]);
});
