import { expect,test,vi } from 'vitest';
import { T } from '../src/engine/tilemap';
import { gateOpen } from '../src/game/entities/mech';
import type { Play } from '../src/game/play';
import { wrapText } from '../src/gfx/font';
import { CISTERN_LAYOUT,cistern } from '../src/world/expedition-cistern';
import { CLOTH_LAYOUT,cloth } from '../src/world/expedition-cloth';
import { gateInside } from '../src/world/expedition-gate-inside';
import { previewOpenings } from '../src/world/preview-passages';
import { boundaries,parseRoom } from '../src/world/room';
import { SOGD_PUBLIC } from '../src/world/sogd-evacuation';

// Gate helpers share the browser renderer module with the interactive gate.
vi.hoisted(() => {
  const sink:unknown=new Proxy(function(){}, {
    get:(_target,key)=>key===Symbol.toPrimitive?()=>0:key==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas ??= sink;
});

test('Gate Interior d221/d223 is open on both dry midpoint faces without touching Public',()=>{
  for(const [room,target,x,inner,i] of [[gateInside,cistern,89,88,3],[cistern,gateInside,0,1,-1]] as const) {
    const {map}=parseRoom(room);
    for(let y=6;y<=10;y++)for(const u of [x,inner])expect(map.get(u,y)).toBe(T.EMPTY);
    expect(map.get(x,11)).toBe(T.SOLID);
    const routes=previewOpenings(room,target,i,0);
    expect(routes).toHaveLength(4);
    for(const r of routes)expect(r.gates).toEqual([]);
  }
});

test('the real d218/d225 short hatch needs that exact persistent flag on both faces',()=>{
  for(const [r,edge,row,mouth] of [[cloth,33,CLOTH_LAYOUT.cisternShutter,CLOTH_LAYOUT.cisternMouth],[cistern,0,1,CISTERN_LAYOUT.mouth]] as const) {
    const {map,ents}=parseRoom(r);
    expect(ents.filter(e=>e.type==='gate')).toEqual([{type:'gate',x:mouth,y:row,w:4,h:1,flag:SOGD_PUBLIC,style:'shutter'}]);
    for(let x=mouth;x<mouth+4;x++) {
      expect(map.get(x,edge)).toBe(T.EMPTY);
      expect(map.get(x,row)).toBe(T.EMPTY);
    }
    for(const x of [mouth-1,mouth+4])expect(map.get(x,row)).toBe(T.SOLID);
  }
  for(const routes of [previewOpenings(cloth,cistern,0,2),previewOpenings(cistern,cloth,0,-1)]){
    expect(routes).toHaveLength(3);
    for(const r of routes){
      expect(r.gates).toEqual([SOGD_PUBLIC]);
      const proof={'sogd_edict:open':1,'sogd_cloth:open':1};
      const mode=(flags:Record<string,number>)=>({save:{flags}} as unknown as Play);
      expect(r.gates.every(flag=>gateOpen(mode(proof),flag))).toBe(false);
      expect(r.gates.every(flag=>gateOpen(mode({[SOGD_PUBLIC]:1}),flag))).toBe(true);
    }
  }
  const floor=parseRoom(cloth).map;
  for(let x=13;x<=21;x++)expect(floor.get(x,25)).toBe(T.SOLID);
  for(const [l,r,f] of CLOTH_LAYOUT.cisternSteps)for(let x=l;x<=r;x++)expect(floor.get(x,f)).toBe(T.ONEWAY);
  for(let x=17;x<=24;x++)expect(floor.get(x,31)).toBe(T.SOLID);
});

test('quiet start, dry tank, unique old heart and only the two corridors plus hatch',()=>{
  const {map,ents}=parseRoom(cistern);
  expect(ents).toContainEqual({type:'start',x:21,y:10});
  expect(map.get(21,11)).toBe(T.SOLID);
  expect(ents.filter(e=>e.type==='enemy')).toEqual([{type:'enemy',x:69,y:28,kind:'hopper'}]);
  expect(ents.filter(e=>e.type==='heart')).toEqual([{type:'heart',x:83,y:28,key:'heart:r_sogd_cistern:24,11'}]);
  expect(ents.filter(e=>['secret','coins','sogdEvacuation'].includes(e.type))).toEqual([]);
  expect(ents.find(e=>e.type==='hint')).toMatchObject({type:'hint',x:73,y:12,w:7,h:2,text:expect.stringContaining('{down}'),textTg:expect.stringContaining('{down}'),textEn:expect.stringContaining('{down}')});
  expect(cistern.rows.some(row=>row.includes('~'))).toBe(false);
  expect(map.get(69,29)).toBe(T.SOLID);
  expect(map.get(83,29)).toBe(T.SOLID);
  for(const b of boundaries(cistern))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    const seam=(x===0||x===89)&&y>=6&&y<=10 || y===0&&x>=13&&x<=16;
    expect(map.get(x,y),`${x},${y}`).toBe(seam?T.EMPTY:T.SOLID);
  }
  for(const sign of ents.filter(e=>e.type==='sign'))for(const t of [sign.text,sign.textTg,sign.textEn]){
    if(typeof t!=='string'||!t)throw new Error('Missing water carriers’ court translation');
    expect(wrapText(t,170).length,t).toBeLessThanOrEqual(5);
  }
});
