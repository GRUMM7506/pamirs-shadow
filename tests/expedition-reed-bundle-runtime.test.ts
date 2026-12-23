import { expect, test, vi } from 'vitest';
import { MOVE, TILE } from '../src/config';
import { Input, type Action } from '../src/engine/input';
import type { Game } from '../src/game/game';
import { Play } from '../src/game/play';

import { ReedBundle } from '../src/game/entities/reed-bundle';
import { newSave } from '../src/game/save';
import { makeReedBundles } from '../src/world/expedition-reed-bundles';
import { REED_LAYOUT, REED_ROOM } from '../src/world/reed-bundles-route';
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


function fixture(x:number,foot:number){
  putRoom(makeReedBundles());
  const save=newSave();
  save.abilities.push('double');
  const input=new Input();
  const game={input,settings:{shake:false,vibrate:false,lang:'en'},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1), autosave=vi.fn();
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave,hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  const load=(cx:number,floor:number)=>p.loadRoom(REED_ROOM,{x:cx*TILE-MOVE.hitboxW/2,y:floor*TILE-MOVE.hitboxH});
  load(x,foot);
  const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...keys));p.update();}};
  const bundle=(kind:'heavy'|'light')=>p.ents.find((e):e is ReedBundle=>e instanceof ReedBundle&&e.kind===kind)!;
  const status=()=>[p.player.cx/TILE,p.player.bottom/TILE,p.player.body.vx,p.player.body.vy,p.player.onGround,
    p.player.wading,p.hp,bundle('heavy').phase,bundle('heavy').contactTicks,bundle('light').y/TILE].join('/');
  const until=(go:()=>boolean,max:number,...keys:Action[])=>{
    for(let n=0;n<max&&!go();n++)tick(1,...keys);
    expect(go(),status()).toBe(true);
  };
  return{bundle,tick,until,p,save,load,status,autosave};
}

test('A genuine short landing flexes the dark-bound bundle; an early jump does not sink it',()=>{
  const {heavy}=REED_LAYOUT;
  const a=fixture(heavy.x+1.5,heavy.y-2),h=a.bundle('heavy');
  expect(h.solid).toMatchObject({active:true,oneWay:true,y:heavy.y*TILE});
  a.until(()=>h.contactTicks===5,40);
  expect(h.phase).toBe('loading');
  expect(a.p.player.bottom).toBe(h.y);
  expect(h.y).toBeGreaterThan(heavy.y*TILE);
  a.tick(1,'jump');
  expect(a.p.player.bottom).toBeLessThan(h.y);
  expect(h.released).toBe(0);
  a.tick(7,'jump');
  expect(h.phase).toBe('floating');
  expect(h.solid.active).toBe(true);
  expect(h.y).toBe(heavy.y*TILE);
  expect(a.autosave).not.toHaveBeenCalled();
});

test('A late jump waits out actual weight; the sunk bundle drops into a real one-tile shallows without harm or Swimming',()=>{
  const {heavy,pool}=REED_LAYOUT;
  const a=fixture(heavy.x+1.5,heavy.y-2),h=a.bundle('heavy');
  a.until(()=>h.contactTicks===9,45);
  expect(h.released).toBe(0);
  a.tick(1);
  expect([h.phase,h.released]).toEqual(['sinking',1]);
  a.until(()=>!h.solid.active,80);
  expect(h.y).toBe(pool.surface*TILE);
  a.until(()=>a.p.player.wading&&a.p.player.onGround,55);
  expect(a.p.player.bottom).toBe(pool.bed*TILE);
  expect([a.p.player.swimming,a.p.hp,a.save.deaths,a.save.flags]).toEqual([false,5,0,{}]);
  a.tick(50);
  expect(h.solid.active).toBe(false); // No forced upward move through the stranded player.
  expect(a.p.player.bottom).toBe(pool.bed*TILE);
  a.until(()=>a.p.player.cx<(heavy.x-.5)*TILE,60,'left');
  a.until(()=>h.phase==='floating',100);
  expect(h.y).toBe(h.top);
  expect([a.save.abilities,a.autosave.mock.calls.length,h.released]).toEqual([['double'],0,1]);
});

test('The pale wrapping supports an ordinary landing and a repeatable jump, without changing saves',()=>{
  const {light,heavy}=REED_LAYOUT;
  const a=fixture(light.x+2,light.y-2),l=a.bundle('light');
  a.until(()=>a.p.player.bottom===l.top+2,40);
  a.tick(50);
  expect([l.solid.active,a.p.player.bottom,l.released]).toEqual([true,l.top+2,0]);
  expect(a.bundle('heavy').contactTicks).toBe(0);
  a.tick(8,'jump');
  expect(a.p.player.bottom).toBeLessThan(l.y);
  a.until(()=>a.p.player.bottom===l.top+2,70);
  expect([a.p.player.inWater,a.p.hp,a.save.flags,a.save.abilities]).toEqual([false,5,{},['double']]);
  a.load(heavy.x+1.5,heavy.y-2);
  expect(a.bundle('heavy').phase).toBe('floating');
  expect(a.bundle('heavy').released).toBe(0);
});

test('The real bank approach can use a quick heavy rebound, land on the light tie, then clear to the far bank with Double alone',()=>{
  const a=fixture(21.65,REED_LAYOUT.west[2]),{p}=a;
  const heavy=a.bundle('heavy'),light=a.bundle('light');
  a.tick(8);
  expect(p.player.onGround).toBe(true);
  a.until(()=>p.player.cx>=24.3*TILE,36,'right','jump');
  a.until(()=>heavy.contactTicks===1,45,'jump');
  a.tick(1,'right');
  a.tick(1,'jump','right');
  a.until(()=>p.player.cx>=30.25*TILE,40,'right','jump');
  a.until(()=>p.player.bottom===light.top+2,67);
  expect(heavy.released).toBe(0);
  expect(p.player.inWater).toBe(false);
  a.tick(1,'jump','right');
  a.tick(19,'jump','right');
  a.tick(1,'right');
  a.tick(1,'jump','right');
  a.until(()=>p.player.onGround&&p.player.bottom===REED_LAYOUT.east[2]*TILE&&p.player.cx>37*TILE,70,'right','jump');
  expect([p.hp,a.save.abilities,a.save.flags]).toEqual([5,['double'],{}]);
});
