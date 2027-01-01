import './helpers/quiet-passages';
import { expect,test,vi } from 'vitest';
import { sound } from '../src/audio/sound';
import { MOVE,TILE } from '../src/config';
import { Input,type Action } from '../src/engine/input';
import { T } from '../src/engine/tilemap';
import type { Game } from '../src/game/game';
import { Play } from '../src/game/play';
import { deserialize,newSave,serialize } from '../src/game/save';
import { Workshop } from '../src/game/entities/sharif';
import { SHARIF_BOOT,sharifBootProof,sharifBootStepWords } from '../src/story/expedition-sharif-boot';
import { setLang } from '../src/ui/i18n';
import { FANN_TRAIL as F } from '../src/world/fann-trail';
import { SOGD_PUBLIC } from '../src/world/sogd-evacuation';
import { RESONANCE_LIFT_ROOM } from '../src/world/resonance-lift-route';
import { SHARIF_ARCH_LAYOUT as A,SHARIF_ARCH_ROOM } from '../src/world/sharif-arch-route';
import { mask } from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/ui/achievements',()=>({unlockAchievement:vi.fn(),checkAchievements:vi.fn()}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object});
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
  (globalThis as {ImageData?:unknown}).ImageData??=class {
    readonly data:Uint8ClampedArray;
    constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}
  };
});

function fixture(save=newSave(),room=RESONANCE_LIFT_ROOM,x0=60.5,f0=62) {
  save.flags[SOGD_PUBLIC]=1;save.flags[F.quest]=1;save.flags[F.chalk]=1;save.flags[F.rim]=1;
  const input=new Input();
  const game={input,settings:{shake:false,vibrate:false,lang:'en'},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1),seen:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>seen.push(serialize(save)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(room,{x:x0*TILE-MOVE.hitboxW/2,y:f0*TILE-MOVE.hitboxH});
  const x=()=>p.player.cx/TILE,feet=()=>p.player.bottom/TILE;
  const status=()=>[p.def.id,x(),feet(),p.hp,p.player.state].join(' / ');
  const tick=(n:number,...keys:Action[])=>{
    for(let i=0;i<n;i++){input.feed(mask(...keys));p.update();}
  };
  const until=(done:()=>boolean,n:number,...keys:Action[])=>{
    for(let i=0;i<n&&!done();i++)tick(1,...keys);
    expect(done(),status()).toBe(true);
  };
  const walk=(target:number)=>{
    const right=x()<target;
    until(()=>right?x()>=target:x()<=target,430,right?'right':'left');
  };
  const enter=()=>{
    until(()=>p.def.id===SHARIF_ARCH_ROOM,350,'right');
    tick(12);
    expect([feet(),p.hp],status()).toEqual([11,5]);
    expect(p.ents.some(e=>e instanceof Workshop)).toBe(false);
  };
  return {p,save,seen,tick,until,walk,x,feet,enter,status};
}
const fixed=SHARIF_BOOT.fixed,heard=SHARIF_BOOT.heard,tested=SHARIF_BOOT.tested;
const noUnauthorized=(save:ReturnType<typeof newSave>)=>{
  expect([save.flags.fj_sharif_open,save.flags.fj_sharif_call,save.flags.fj_sharif_map,save.coins]).toEqual([undefined,undefined,undefined,0]);
};

test('native approach from Heel, actual legs on boards hear only once and real return stays quiet',()=>{
  const j=fixture(),sfx=vi.spyOn(sound,'sfx').mockImplementation(()=>{});
  setLang('en');
  try {
    j.enter();
    expect([j.save.flags[heard],j.save.flags[tested],j.save.flags[fixed]]).toEqual([undefined,undefined,undefined]);
    j.walk(7.5);j.tick(22);
    expect(j.save.flags[heard]).toBeUndefined();
    expect(sfx.mock.calls.filter(([name])=>name==='clink')).toHaveLength(0);
    j.until(()=>j.save.flags[heard]===1,140,'right');
    expect(j.x()).toBeGreaterThan(A.board[0]);
    expect(j.x()).toBeLessThan(A.board[1]);
    expect([j.feet(),j.p.player.onGround]).toEqual([11,true]);
    expect(j.p.toast?.text).toBe('The heel struck. A board answered from below.');
    expect(sfx.mock.calls.filter(([name])=>name==='clink')).toHaveLength(1);
    expect(j.seen.filter(save=>deserialize(save).flags[heard]===1)).toHaveLength(1);
    j.walk(19);
    j.until(()=>j.p.def.id===RESONANCE_LIFT_ROOM,260,'left');
    j.tick(12);
    expect([j.feet(),j.p.hp,j.p.save.deaths]).toEqual([62,5,0]);
    expect(j.seen.filter(save=>deserialize(save).flags[heard]===1)).toHaveLength(1);
    expect([j.save.flags[tested],j.save.flags[fixed]]).toEqual([undefined,undefined]);
    noUnauthorized(j.save);
  } finally {
    setLang('ru');sfx.mockRestore();
  }
});

test.each([2,true])('true native old repair %s gives distinct quiet step, tested only once and receipts stay literal',(legacy)=>{
  const s=newSave();
  s.flags[fixed]=legacy as number;
  s.flags[heard]=7;
  const j=fixture(deserialize(serialize(s))),sfx=vi.spyOn(sound,'sfx').mockImplementation(()=>{});
  setLang('tg');
  try {
    j.enter();
    expect([j.save.flags[fixed],j.save.flags[heard],j.save.flags[tested]]).toEqual([legacy,7,undefined]);
    j.walk(10.2);
    expect(j.save.flags[tested]).toBeUndefined();
    sfx.mockClear();
    j.until(()=>j.save.flags[tested]===1,160,'right');
    expect(j.p.toast?.text).toBe('Пас аз таъмир садои пошна ҳамвортар шуд.');
    expect(sfx.mock.calls.some(([name,pitch])=>name==='step'&&pitch!==undefined&&pitch<0.95)).toBe(true);
    expect(sfx.mock.calls.some(([name])=>name==='clink')).toBe(false);
    expect(j.seen.filter(save=>deserialize(save).flags[tested]===1)).toHaveLength(1);
    const preserved=fixture(deserialize(serialize(j.save)));
    preserved.enter();preserved.walk(18.75);
    expect(preserved.seen.filter(save=>deserialize(save).flags[tested]===1)).toHaveLength(0);
    expect([preserved.save.flags[fixed],preserved.save.flags[heard],preserved.save.flags[tested]]).toEqual([legacy,7,1]);
    noUnauthorized(preserved.save);
  } finally {
    setLang('ru');sfx.mockRestore();
  }
});

test('resting on the board, vertical jump/landing and native movement below the board cannot prove a step',()=>{
  // Restrict injected POSITION to a negative fixture. All successful awards use the reciprocal seam above.
  const j=fixture(newSave(),SHARIF_ARCH_ROOM,14.5,11);
  expect(j.p.map.get(14,11)).toBe(T.ONEWAY);
  j.tick(40);
  j.tick(24,'jump');j.tick(35);
  expect(j.feet()).toBe(11);
  j.tick(1,'down','jump');
  j.until(()=>j.p.player.onGround&&j.feet()===14,100);
  j.walk(16.5);j.walk(12.5);j.walk(16.5);
  expect(j.feet()).toBe(14);
  expect([j.save.flags[heard],j.save.flags[tested],j.save.flags[fixed],j.seen.length]).toEqual([undefined,undefined,undefined,0]);
  noUnauthorized(j.save);
});

test('negative or malformed old repair never impersonates the repaired boot',()=>{
  for(const falseFlag of [false,0,-1,'1',Infinity,null,undefined])expect(sharifBootProof(falseFlag)).toBe(false);
  for(const expected of [true,1,2])expect(sharifBootProof(expected)).toBe(true);
  const s=newSave();s.flags[fixed]=-1;
  const j=fixture(s);
  j.enter();j.walk(18.8);
  expect([j.save.flags[fixed],j.save.flags[heard],j.save.flags[tested]]).toEqual([-1,1,undefined]);
  expect(sharifBootStepWords(false)).toBe('Каблук стукнул. Снизу отозвалась доска.');
  noUnauthorized(j.save);
});
