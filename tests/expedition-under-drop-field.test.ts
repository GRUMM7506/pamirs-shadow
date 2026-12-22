import { expect, test, vi } from 'vitest';
import { TILE } from '../src/config';
import { Input, type Action } from '../src/engine/input';
import { Shot, Sign } from '../src/game/entities/items';
import { DeadPixel, Static } from '../src/game/entities/under';
import type { Game } from '../src/game/game';
import { Play } from '../src/game/play';
import { newSave } from '../src/game/save';
import { UNDER_DROP_RETURN_SIGN } from '../src/story/expedition-under-drop';
import { SOGD_PUBLIC } from '../src/world/sogd-evacuation';
import { mask } from './helpers';

vi.mock('../src/world/expedition-mode', () => ({expedition:true,atlas:false}));
vi.mock('../src/ui/achievements', () => ({unlockAchievement:vi.fn(),checkAchievements:vi.fn()}));
vi.hoisted(() => {
  const sink:unknown = new Proxy(function(){}, {
    get: (_target,key) => key === Symbol.toPrimitive ? () => 0 : key === 'length' ? 0 : sink,
    set: () => true, apply: () => sink, construct: () => sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas ??= sink;
  (globalThis as {document?:unknown}).document ??= sink;
  (globalThis as {ImageData?:unknown}).ImageData ??= class {
    readonly data:Uint8ClampedArray;
    constructor(readonly width:number, readonly height:number) {this.data = new Uint8ClampedArray(width*height*4);}
  };
});

function roots() {
  const save = newSave();
  save.room = save.saveId = 'k_root';
  save.flags[SOGD_PUBLIC] = 1;
  const input = new Input();
  const game = {input,settings:{shake:false,vibrate:false,lang:'tg'},
    fadeTo:(_frames:number,fn:()=>void)=>fn(),setScene:vi.fn()} as unknown as Game;
  const p = new Play(game,save,-1);
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:vi.fn(),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom('k_root','save');
  const x = () => p.player.cx/TILE, floor = () => p.player.bottom/TILE;
  const tick = (n:number,...actions:Action[]) => {
    for(let i=0;i<n;i++){input.feed(mask(...actions));p.update();}
  };
  const status = () => `${p.def.id}: x=${x()} feet=${floor()} hp=${p.hp}`;
  const until = (condition:()=>boolean,max:number,...actions:Action[]) => {
    for(let i=0;i<max&&!condition();i++)tick(1,...actions);
    expect(condition(),status()).toBe(true);
  };
  return {p,x,floor,tick,until,status};
}
type Walk = ReturnType<typeof roots>;

function walk(j:Walk,to:number,settle=10){
  const dir = j.x() < to ? 'right' : 'left';
  j.until(() => dir==='right'?j.x()>=to:j.x()<=to,420,dir);
  j.tick(settle);
}

function drop(j:Walk,to:number){
  j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.player.onGround&&j.floor()===to,80);
}

function jump(j:Walk,to:number,floor:number){
  j.tick(2);
  for(let i=0;i<65;i++){
    const close=Math.abs(j.x()-to)<.23;
    if(i>0&&j.p.player.onGround&&j.floor()===floor&&close){j.tick(5);return;}
    const controls:Action[]=close?[]:j.x()<to?['right']:['left'];
    if(i<24)controls.push('jump');
    j.tick(1,...controls);
  }
  expect([j.floor(),Math.round(j.x())],j.status()).toEqual([floor,Math.round(to)]);
}

function enter(j:Walk) {
  j.tick(10);
  walk(j,134.5);
  for(const f of [31,34,37,40,43,46,48])if(j.floor()<f)drop(j,f);
  j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.def.id==='x_drop',70);
  j.tick(22);
  expect([j.floor(),j.p.hp,j.p.save.abilities],j.status()).toEqual([2,5,[]]);
  const noise=j.p.ents.filter((e):e is Static=>e instanceof Static);
  const pixel=j.p.ents.filter((e):e is DeadPixel=>e instanceof DeadPixel);
  expect([noise.length,pixel.length]).toEqual([1,1]);
  return {noise:noise[0]!,pixel:pixel[0]!};
}

function signDeck(j:Walk) {
  walk(j,44.5);
  for(const f of [5,8,11,14,17,20,23])drop(j,f);
  walk(j,48.4);
}

function returnRoots(j:Walk) {
  walk(j,44.5);
  for(const f of [20,17,14,11,8,5,2])jump(j,44.5,f);
  j.tick(2);
  j.until(()=>j.p.def.id==='k_root',55,'jump');
  j.tick(22);
}

test('the real Roots arrival, local sign and reciprocal route remain quiet without confronting either visible foe',()=>{
  const j=roots(),{noise,pixel}=enter(j);
  j.tick(105);
  expect([noise.windup,pixel.windup,j.p.hp]).toEqual([0,0,5]);
  signDeck(j);
  j.tick(105);
  const signs=j.p.ents.filter((e):e is Sign=>e instanceof Sign);
  expect(signs.map(s=>[s.text,s.show>.8,s.dir])).toEqual([
    [UNDER_DROP_RETURN_SIGN.textTg,true,null],
  ]);
  expect([noise.windup,pixel.windup,j.p.hp],j.status()).toEqual([0,0,5]);
  returnRoots(j);
  expect([j.p.hp,j.p.save.deaths,j.p.save.abilities,j.p.save.coins]).toEqual([5,0,[],0]);
});

test('real Static signals before shifting, and ordinary jumps retreat safely',()=>{
  const j=roots(),{noise}=enter(j);
  signDeck(j);
  j.tick(100);
  j.until(()=>noise.windup===22,120,'right');
  const start=noise.cx;
  for(let i=0;i<40;i++){
    const controls:Action[]=j.x()>51.6?['left']:[];
    if(i<24)controls.push('jump');
    j.tick(1,...controls);
  }
  expect(noise.state,j.status()).toBe(0);
  expect(Math.abs(noise.cx-start),j.status()).toBeGreaterThan(12);
  if(j.floor()>23)jump(j,51.6,23);
  returnRoots(j);
  expect([j.p.hp,j.p.save.deaths,j.p.save.abilities]).toEqual([5,0,[]]);
});

test('Broken Pixel signals a real four-way volley and a dry ordinary loop evades both enemies',()=>{
  const j=roots(),{noise,pixel}=enter(j);
  signDeck(j);
  j.tick(100);
  walk(j,56.6,12);
  expect(j.floor(),j.status()).toBe(25);
  j.until(()=>pixel.windup===30,55,'right','jump');
  expect(noise.dead).toBe(false);
  expect(j.p.ents.some(e=>e instanceof Shot&&!e.dead)).toBe(false);
  walk(j,66.4,0);
  let volley=0;
  for(let i=0;i<18;i++){
    j.tick(1);
    volley=Math.max(volley,j.p.ents.filter(e=>e instanceof Shot&&!e.dead).length);
  }
  expect(volley).toBe(4);
  expect(j.p.hp,j.status()).toBe(5);
  jump(j,60.3,27);
  jump(j,55.6,25);
  jump(j,51.6,23);
  returnRoots(j);
  expect([j.p.hp,j.p.save.deaths,j.p.save.abilities]).toEqual([5,0,[]]);
});
