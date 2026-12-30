import { expect, test, vi } from 'vitest';
import { MOVE, TILE } from '../src/config';
import { Input, type Action } from '../src/engine/input';
import type { Game } from '../src/game/game';
import { Play } from '../src/game/play';
import { NEST_LEDGE_LANTERN, NestLedgeLantern } from '../src/game/entities/nest-ledge-lantern';
import { deserialize, newSave, serialize } from '../src/game/save';
import { NEST_LEDGE_WORDS } from '../src/story/expedition-nest-ledge';
import { LOW_LAYOUT, LOW_ROOM } from '../src/world/low-route';
import { makeNestLedge } from '../src/world/expedition-nest-ledge';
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

function fixture(save=newSave(),x:number=LOW_LAYOUT.tether.x+.5,floor:number=LOW_LAYOUT.tether.top){
  // This isolated fixture verifies the hanging rope, not a neighboring doorway.
  putRoom(makeNestLedge());
  const input=new Input();
  const game={input,settings:{shake:false,vibrate:false,lang:'en'},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1),autosave=vi.fn();
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave,hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  const load=(x:number,y:number)=>p.loadRoom(LOW_ROOM,{x:x*TILE-MOVE.hitboxW/2,y:y*TILE-MOVE.hitboxH});
  const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...keys));p.update();}};
  load(x,floor);
  tick(8);
  const cord=()=>p.ents.find((e):e is NestLedgeLantern=>e instanceof NestLedgeLantern)!;
  const status=()=>[p.player.cx/TILE,p.player.bottom/TILE,p.player.body.vy,p.player.state,p.hp,cord().catches].join(' // ');
  const walk=(tx:number)=>{
    const goingRight=p.player.cx<tx*TILE;
    for(let i=0;i<100&&(goingRight?p.player.cx<tx*TILE:p.player.cx>tx*TILE);i++)tick(1,goingRight?'right':'left');
    tick(8);
  };
  return{p,save,tick,load,cord,status,autosave,walk};
}

test('Native Upper input catches a real fall only next to the fixed rope; there is an ordinary dry landing without abilities',()=>{
  for(const useRope of [false,true]){
    const a=fixture(),{p,tick,save,cord,status}=a;
    const start=p.player.bottom;
    expect(start).toBe(LOW_LAYOUT.tether.top*TILE);
    tick(12,'up');
    expect(cord().catches).toBe(0);
    tick(1,'down','jump');
    let caught=false,last=p.player.bottom;
    for(let i=0;i<120&&(i===0||!p.player.onGround);i++) {
      tick(1,...(useRope?['up'] as const:[]));
      expect(p.player.bottom,status()).toBeGreaterThanOrEqual(last);
      last=p.player.bottom;
      if(cord().catches&&!caught) {
        expect(p.player.body.vy).toBeCloseTo(1.05);
        caught=true;
      }
    }
    expect(p.player.bottom,status()).toBe((LOW_LAYOUT.lantern[1]+1)*TILE);
    expect(cord().catches).toBe(useRope?1:0);
    expect(caught).toBe(useRope);
    expect(p.player.onGround).toBe(true);
    expect([save.abilities,save.flags[NEST_LEDGE_LANTERN],p.hp,save.deaths]).toEqual([[],undefined,5,0]);
    expect(a.autosave).not.toHaveBeenCalled();
  }
  const away=fixture(newSave(),20.25);
  away.tick(1,'down','jump');
  away.tick(90,'up');
  expect(away.cord().catches).toBe(0);
  expect(away.p.player.bottom).toBe((LOW_LAYOUT.lantern[1]+1)*TILE);
});

test('Red light needs a fresh dry Up on the real shelf, never consumes old progress or repeats on reload',()=>{
  const s=newSave();
  s.flags.v_upper_lantern=1;
  s.flags.mill_brake=1;
  s.flags.v_shepherd_weight=1;
  const a=fixture(s),{p,tick,save,cord,walk}=a;
  tick(1,'down','jump');
  tick(90,'up');
  expect(cord().catches).toBe(1);
  expect(save.flags[NEST_LEDGE_LANTERN]).toBeUndefined();
  walk(LOW_LAYOUT.lantern[0]+.5);
  expect(cord().nearLantern(p),a.status()).toBe(true);
  const lamp=vi.spyOn(p.lightLayer,'add');
  cord().lights(p);
  expect(lamp).not.toHaveBeenCalled();
  tick(1,'up');
  expect(p.toast?.text).toBe(NEST_LEDGE_WORDS.en.lit);
  expect(save.flags).toEqual({v_upper_lantern:1,mill_brake:1,v_shepherd_weight:1,[NEST_LEDGE_LANTERN]:1});
  expect([save.abilities,save.coins,save.collected]).toEqual([[],0,[]]);
  expect(a.autosave).toHaveBeenCalledTimes(1);
  cord().lights(p);
  expect(lamp).toHaveBeenCalledTimes(2);
  const reload=fixture(deserialize(serialize(save)),LOW_LAYOUT.lantern[0]+.5,LOW_LAYOUT.lantern[1]+1);
  reload.tick(1,'up');
  expect(reload.save.flags[NEST_LEDGE_LANTERN]).toBe(1);
  expect(reload.autosave).not.toHaveBeenCalled();
});
