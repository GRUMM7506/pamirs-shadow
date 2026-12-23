import { expect, test, vi } from 'vitest';
import { MOVE, TILE } from '../src/config';
import { Input, type Action } from '../src/engine/input';
import type { Game } from '../src/game/game';
import { Play } from '../src/game/play';

import { OpticsShaftControl, OpticsShaftStatus } from '../src/game/entities/optics-shaft';
import { Gate } from '../src/game/entities/mech';
import { deserialize, newSave, serialize } from '../src/game/save';
import { OPTICS_SHAFT_WORDS } from '../src/story/expedition-optics-shaft';
import { LENS_GATE, LENS_LAYOUT, LENS_ROOM } from '../src/world/lens-route';
import { makePamirObservatory, OBSERVATORY_ROOM } from '../src/world/expedition-observatory';
import { makeOpticsShaft } from '../src/world/expedition-optics-shaft';
import { makeWindWhistle } from '../src/world/expedition-wind-whistle';
import { putRoom } from '../src/world/world';
import { mask } from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/ui/achievements',()=>({unlockAchievement:vi.fn(),checkAchievements:vi.fn()}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
  (globalThis as {ImageData?:unknown}).ImageData??=class {
    readonly data:Uint8ClampedArray;
    constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}
  };
});

const [tx,ty]=LENS_LAYOUT.control;
const f=ty+1;

function fixture(save=newSave(),flashes=true){
  putRoom(makePamirObservatory(true,true,true));
  putRoom(makeOpticsShaft(true,true));
  putRoom(makeWindWhistle(true,true,true));
  const input=new Input();
  const game={input,settings:{shake:false,vibrate:false,flashes,lang:'en'},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1),autosave=vi.fn();
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave,hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  const load=(x:number,y:number,id=OBSERVATORY_ROOM)=>p.loadRoom(id,{x:x*TILE-MOVE.hitboxW/2,y:y*TILE-MOVE.hitboxH});
  const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...keys));p.update();}};
  load(tx+.5,f);
  tick(8);
  const control=()=>p.ents.find((e):e is OpticsShaftControl=>e instanceof OpticsShaftControl)!;
  const gate=()=>p.ents.find((e):e is Gate=>e instanceof Gate&&e.flag===LENS_GATE)!;
  const tryUp=()=>{tick(1);tick(1,'up');};
  return{p,save,load,tick,control,gate,tryUp,autosave};
}

test('Fresh Up at the real foot plate needs a canonical current or old Leopard win, not unrelated progress',()=>{
  const s=newSave();
  Object.assign(s.flags,{p_observatory_shutter:1,p_observatory_beacon:1,'boss:dark':1,'q:observatory':2});
  const a=fixture(s),{p,tick,save,load,gate,control}=a;
  expect(control().nearControl(p)).toBe(true);
  a.tryUp();
  expect(save.flags[LENS_GATE]).toBeUndefined();
  expect(gate().isOpen(p)).toBe(false);
  s.flags['boss:leopard']=-1;
  a.tryUp();
  expect(save.flags[LENS_GATE]).toBeUndefined();
  s.bosses.push('leopard');
  load(tx+3.5,f);
  tick(8);
  a.tryUp();
  expect(save.flags[LENS_GATE]).toBeUndefined();
  load(tx+.5,f);
  tick(8);
  tick(1,'up','attack');
  expect(save.flags[LENS_GATE]).toBeUndefined();
  tick(1);
  tick(1,'up','jump');
  expect(save.flags[LENS_GATE]).toBeUndefined();
  tick(44,'up');
  expect(save.flags[LENS_GATE]).toBeUndefined();
  a.tryUp();
  expect(p.toast?.text).toBe(OPTICS_SHAFT_WORDS.en.opened);
  expect(save.flags[LENS_GATE]).toBe(1);
  expect(gate().isOpen(p)).toBe(true);
  expect(gate().solid.active).toBe(true);
  tick(45);
  expect(gate().solid.active).toBe(false);
  expect([save.abilities,save.coins,save.collected]).toEqual([[],0,[]]);
  expect(save.flags).toEqual({p_observatory_shutter:1,p_observatory_beacon:1,'boss:dark':1,
    'q:observatory':2,'boss:leopard':-1,[LENS_GATE]:1});
  expect(a.autosave).toHaveBeenCalledTimes(1);
});

test('Only an authentic opening plays two restrained indicators; quiet mode and reload show settled lamps with no full-screen flash',()=>{
  const s=newSave();
  s.flags['boss:leopard']=1;
  const a=fixture(s),{p,tick,control,tryUp}=a;
  const lamp=vi.spyOn(p.lightLayer,'add');
  control().lights(p);
  expect(lamp).not.toHaveBeenCalled();
  tryUp();
  const sequence=[control().signalVisible(p)];
  for(let i=1;i<56;i++){
    tick(1);
    sequence.push(control().signalVisible(p));
  }
  expect(sequence.flatMap((v,i)=>v&&!sequence[i-1]?[i]:[])).toEqual([0,28]);
  expect(sequence.filter(Boolean)).toHaveLength(28);
  expect(control().signaled).toBe(2);
  expect(p.flash).toBe(0);
  control().lights(p);
  expect(lamp).toHaveBeenCalledTimes(1);
  tryUp();
  expect(control().signaled).toBe(2);
  expect(a.autosave).toHaveBeenCalledTimes(1);
  const loaded=fixture(deserialize(serialize(s)));
  expect(loaded.gate().isOpen(loaded.p)).toBe(true);
  expect(loaded.gate().solid.active).toBe(false);
  expect(loaded.control().signaled).toBe(0);
  expect(loaded.control().signalVisible(loaded.p)).toBe(false);
  loaded.tryUp();
  expect(loaded.autosave).not.toHaveBeenCalled();
  const old=newSave();
  old.flags['boss:leopard']=1;
  const quiet=fixture(old,false);
  quiet.tryUp();
  expect(quiet.control().signaling).toBe(true);
  expect(quiet.control().signalVisible(quiet.p)).toBe(false);
  const steady=vi.spyOn(quiet.p.lightLayer,'add');
  quiet.control().lights(quiet.p);
  expect(steady).toHaveBeenCalledTimes(1);
  expect(quiet.p.flash).toBe(0);

  const [x,y]=LENS_LAYOUT.signal;
  loaded.load(x+.5,y+1,LENS_ROOM);
  expect(loaded.p.ents.filter(e=>e instanceof OpticsShaftStatus)).toHaveLength(2);
  expect(loaded.p.ents.some(e=>e instanceof OpticsShaftControl)).toBe(false);
});
