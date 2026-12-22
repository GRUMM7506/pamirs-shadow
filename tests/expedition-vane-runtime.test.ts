import { expect, test, vi } from 'vitest';
import { MOVE, TILE } from '../src/config';
import { Input, type Action } from '../src/engine/input';
import type { Game } from '../src/game/game';
import { Play } from '../src/game/play';
import { VANE_SETTLED, VaneMeasure, vaneExposed, vanePhase } from '../src/game/entities/shepherd-vane';
import { deserialize, newSave, serialize } from '../src/game/save';
import { VANE_WORDS } from '../src/story/expedition-shepherd-vane';
import { VANE_LAYOUT, VANE_ROOM } from '../src/world/vane-route';
import { makeShepherdVane } from '../src/world/expedition-shepherd-vane';
import { putRoom } from '../src/world/world';
import { mask } from './helpers';

vi.mock('../src/world/expedition-mode', () => ({ expedition: true, atlas: false }));
vi.mock('../src/ui/achievements', () => ({ unlockAchievement: vi.fn(), checkAchievements: vi.fn() }));
vi.hoisted(() => {
  const sink: unknown = new Proxy(function () {}, {
    get: (_t,k) => k === Symbol.toPrimitive ? () => 0 : k === 'length' ? 0 : sink,
    set: () => true, apply: () => sink, construct: () => sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas ??= sink;
  (globalThis as {document?:unknown}).document ??= sink;
  (globalThis as {ImageData?:unknown}).ImageData ??= class {
    readonly data: Uint8ClampedArray;
    constructor(readonly width:number,readonly height:number) { this.data = new Uint8ClampedArray(width*height*4); }
  };
});

function fixture(save=newSave(), x=22.5, floor=20) {
  putRoom(makeShepherdVane());
  const input = new Input();
  const game = {input,settings:{shake:false,vibrate:false,lang:'en'},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p = new Play(game,save,-1), autosave = vi.fn();
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave,hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  function load(x:number,floor:number) {
    p.loadRoom(VANE_ROOM,{x:x*TILE-MOVE.hitboxW/2,y:floor*TILE-MOVE.hitboxH});
  }
  const tick=(n:number,...keys:Action[])=>{
    for(let i=0;i<n;i++){input.feed(mask(...keys));p.update();}
  };
  load(x,floor);
  tick(10);
  const vane=()=>p.ents.find((e):e is VaneMeasure=>e instanceof VaneMeasure)!;
  const status=()=>[p.roomTime,p.player.cx/TILE,p.player.bottom/TILE,p.player.state,p.hp,vane().carrying].join(' // ');
  const until=(ok:()=>boolean,n:number,...keys:Action[])=>{
    for(let i=0;i<n&&!ok();i++)tick(1,...keys);
    expect(ok(),status()).toBe(true);
  };
  return {p,tick,load,vane,autosave,save,until,status};
}

test('Native calm traversal uses dry Up contacts, persists only itself, and deploys a true one-way deck',()=>{
  const w = fixture();
  const {p,tick,vane,save,autosave,until,status} = w;
  expect(vanePhase(93)).toBe('calm');
  expect(vanePhase(94)).toBe('warning');
  expect(vanePhase(125)).toBe('warning');
  expect(vanePhase(126)).toBe('gust');
  expect(vanePhase(152)).toBe('calm');
  expect(vane().bridge.active).toBe(false);
  tick(1,'up','jump');
  tick(48);
  expect(vane().carrying).toBe(false);
  expect(autosave).not.toHaveBeenCalled();
  p.roomTime=152;
  tick(1,'up');
  expect(vane().carrying).toBe(true);
  expect(save.flags[VANE_SETTLED]).toBeUndefined();
  until(()=>p.player.cx>=(VANE_LAYOUT.west[1]+.25)*TILE,48,'right');
  // The conservative approach lands on the far recovery tread. Its optional
  // second short hop is possible with only the base kit and without dropping the load.
  until(()=>p.player.cx>=30.25*TILE&&p.player.onGround,85,'right','jump');
  expect(vane().carrying,status()).toBe(true);
  if(p.player.bottom===23*TILE) {
    tick(1);
    until(()=>p.player.cx>=35*TILE,65,'right','jump');
  } else until(()=>p.player.cx>=35*TILE,65,'right');
  tick(19);
  expect(vane().ready(p,'receiver'),status()).toBe(true);
  tick(1,'up');
  expect(vane().carrying).toBe(false);
  expect(p.toast?.text).toBe(VANE_WORDS.en.settled);
  expect(save.flags).toEqual({[VANE_SETTLED]:1});
  expect(autosave).toHaveBeenCalledTimes(1);
  expect(p.map.solids).toContain(vane().bridge);
  expect(vane().bridge).toMatchObject({active:true,oneWay:true,x:27*TILE,y:22*TILE,w:(VANE_LAYOUT.east[0]-VANE_LAYOUT.west[1]-1)*TILE});
  expect([save.coins,save.collected,save.abilities,p.hp]).toEqual([0,[],[],5]);
  const again=fixture(deserialize(serialize(save)),35.5,22);
  again.tick(1,'up');
  expect(again.vane().bridge.active).toBe(true);
  expect(again.autosave).not.toHaveBeenCalled();
  again.until(()=>again.p.player.cx<30*TILE,85,'left');
  again.tick(12);
  expect(again.p.player.bottom).toBe(22*TILE);
});

test('Launching during warning into the gust returns the tethered load without HP loss or swallowing the route',()=>{
  const w=fixture(), {p,tick,vane,save,autosave,until,status}=w;
  p.roomTime=99-8*(VANE_LAYOUT.west[1]-25);
  tick(1,'up');
  expect(vane().carrying).toBe(true);
  until(()=>p.player.cx>=(VANE_LAYOUT.west[1]+.25)*TILE,48,'right');
  expect(vanePhase(p.roomTime)).toBe('warning');
  until(()=>!vane().carrying,35,'right','jump');
  expect(vanePhase(p.roomTime),status()).toBe('gust');
  expect(vaneExposed(p.player.cx,p.player.cy)).toBe(true);
  expect(p.player.pullX).toBeLessThan(-2);
  expect(p.toast?.text).toBe(VANE_WORDS.en.miss);
  expect(vane().canPickup()).toBe(false);
  tick(30);
  expect(vane().canPickup()).toBe(true);
  expect([save.flags[VANE_SETTLED],vane().bridge.active,p.hp,save.deaths]).toEqual([undefined,false,5,0]);
  expect(autosave).not.toHaveBeenCalled();
  expect([20,22,23,26].includes(p.player.bottom/TILE),status()).toBe(true);
  // Missing the load never removes the fixed recovery shelves.
  for(const [l,_r,y] of VANE_LAYOUT.recovery) expect(p.map.get(l,y)).not.toBe(0);
});
