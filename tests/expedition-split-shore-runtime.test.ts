import { expect, test, vi } from 'vitest';
import { MOVE, TILE } from '../src/config';
import { Input, type Action } from '../src/engine/input';
import type { Game } from '../src/game/game';
import { Play } from '../src/game/play';

import { SplitShoreMark } from '../src/game/entities/split-shore-mark';
import { Current } from '../src/game/entities/mech';
import { deserialize, newSave, serialize } from '../src/game/save';
import { SPLIT_SHORE_MARK, SPLIT_SHORE_WORDS } from '../src/story/expedition-split-shore';
import { makeSplitChannels } from '../src/world/expedition-split-channels';
import { SPLIT_LAYOUT, SPLIT_ROOM } from '../src/world/split-route';
import { SURVEY } from '../src/world/tugai-survey';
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



const [tx,ty]=SPLIT_LAYOUT.shoreMark;
const {left,right,row}=SPLIT_LAYOUT.shallows;
const floor=ty+1;
function fixture(save=newSave(),x:number=tx+.5,foot:number=floor){
  // Isolated optional detail fixture; actual two-room entry/return is covered by route tests.
  putRoom(makeSplitChannels(true));
  const input=new Input();
  const game={input,settings:{shake:false,vibrate:false,lang:'en'},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1),autosave=vi.fn();
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave,hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  const load=(cx:number,f:number)=>p.loadRoom(SPLIT_ROOM,{x:cx*TILE-MOVE.hitboxW/2,y:f*TILE-MOVE.hitboxH});
  load(x,foot);
  const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...keys));p.update();}};
  tick(8);
  const mark=()=>p.ents.find((e):e is SplitShoreMark=>e instanceof SplitShoreMark)!;
  const status=()=>[p.player.cx/TILE,p.player.bottom/TILE,p.player.onGround,p.player.wading,p.player.swimming,p.hp].join('/');
  const until=(go:()=>boolean,max:number,...keys:Action[])=>{
    for(let n=0;n<max&&!go();n++)tick(1,...keys);
    expect(go(),status()).toBe(true);
  };
  return{mark,p,save,tick,until,load,status,autosave};
}

test('A fresh dry supported Up copies only the wing trace, not Arzu progress or a reward',()=>{
  const s=newSave(),a=fixture(s,tx-1.3),{p,tick,until}=a;
  // Preserve the three real prior observations and the archived quest status exactly.
  const prior={[SURVEY.quest]:2,[SURVEY.bridge]:1,[SURVEY.reeds]:1,[SURVEY.route]:1};
  Object.assign(s.flags,prior);
  s.coins=55;
  tick(1,'up');
  expect(s.flags).toEqual(prior);
  until(()=>a.mark().nearMark(p),35,'right','up');
  expect(s.flags).toEqual(prior);
  tick(5);
  tick(1,'up','attack');
  expect(s.flags).toEqual(prior);
  tick(1);
  tick(1,'up','jump');
  expect(s.flags).toEqual(prior);
  tick(43,'up');
  expect(s.flags).toEqual(prior);
  expect(a.mark().nearMark(p),a.status()).toBe(true);
  tick(1);
  tick(1,'up');
  expect(p.toast?.text).toBe(SPLIT_SHORE_WORDS.en.traced);
  expect(s.flags).toEqual({...prior,[SPLIT_SHORE_MARK]:1});
  expect([s.coins,s.collected,s.abilities,p.hp]).toEqual([55,[],[],5]);
  expect(a.autosave).toHaveBeenCalledTimes(1);
  const restored=fixture(deserialize(serialize(s)));
  restored.tick(1,'up');
  expect(restored.autosave).not.toHaveBeenCalled();
  expect(restored.save.flags).toEqual(s.flags);
});

test('The true one-tile wet return has a bounded east drift and both ends dry out without Swimming',()=>{
  const s=newSave();
  s.abilities.push('double');
  const a=fixture(s,(left+right+1)/2,row+1),{p,tick,until}=a;
  expect(p.ents.filter(e=>e instanceof Current)).toHaveLength(1);
  expect(p.current(left*TILE,row*TILE)).toBe(.3);
  expect(p.current((right+1)*TILE-1,(row+1)*TILE-1)).toBe(.3);
  expect(p.current(left*TILE-1,row*TILE)).toBe(0);
  expect(p.current((right+1)*TILE,row*TILE)).toBe(0);
  expect(p.current(left*TILE,row*TILE-1)).toBe(0);
  expect(p.current(left*TILE,(row+1)*TILE)).toBe(0);
  expect([p.player.onGround,p.player.wading,p.player.swimming,p.player.bottom/TILE]).toEqual([true,true,false,row+1]);
  const before=p.player.cx;
  tick(32);
  expect(p.player.cx).toBeGreaterThan(before);
  expect(p.player.cx-before).toBeLessThan(TILE);
  until(()=>p.player.cx>(right+1.5)*TILE&&!p.player.inWater,110,'right');
  until(()=>p.player.cx<(left-.5)*TILE&&!p.player.inWater,130,'left');
  expect([p.hp,s.flags,s.coins,s.abilities,a.autosave.mock.calls.length]).toEqual([5,{},0,['double'],0]);
});
