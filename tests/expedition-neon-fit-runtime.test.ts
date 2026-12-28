import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {NeonSign} from '../src/game/entities/mech';
import type {Play} from '../src/game/play';
import {EXPEDITION} from '../src/world/expedition';
import {parseRoom} from '../src/world/room';
vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.hoisted(()=>{
 const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,set:()=>true,apply:()=>sink,construct:()=>sink as object});
 (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
 (globalThis as {document?:unknown}).document??=sink;
 (globalThis as {ImageData?:unknown}).ImageData??=class {readonly data:Uint8ClampedArray;constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}};
});
const market=EXPEDITION.find(r=>r.id==='c_market')!;
test('the original buried 6px one-way solid stays at its old position, without fragment or light spill',()=>{
  const p={def:market,map:parseRoom(market).map,lightLayer:{add:vi.fn()}} as unknown as Play;
  const n=new NeonSign(p,2,3,6,'ПЕРЕУЛОК','#76d7c9',240,0,true);
  const before={...n.solid};const fillRect=vi.fn();const c={fillRect} as unknown as CanvasRenderingContext2D;
  n.render(c,p,2*TILE,3*TILE);n.lights(p);n.update(p);
  expect(fillRect).not.toHaveBeenCalled();expect(p.lightLayer.add).not.toHaveBeenCalled();
  expect(p.map.solids).toContain(n.solid);
  expect(n.solid).toEqual({x:2*TILE,y:3*TILE,w:6*TILE,h:6,oneWay:true,active:true,dx:0,dy:0});
  expect(n.solid).toEqual(before);
});

test('the existing fruit sign period and one-way width are preserved',()=>{
  const p={map:parseRoom(market).map} as unknown as Play;
  const n=new NeonSign(p,24,6,4,'МЕВА','#ff5577',190,0,false);
  // Preselect the real on/off state to avoid starting audio/particles in this native test.
  for(const [t,on] of [[0,true],[117,true],[118,false],[189,false],[190,true]] as const){
    n.t=t;n.on=on;n.update(p);expect(n.solid.active).toBe(on);
    expect(n.solid).toMatchObject({x:24*TILE,y:6*TILE,w:4*TILE,h:6,oneWay:true});
  }
});
