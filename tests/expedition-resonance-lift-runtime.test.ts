import './helpers/quiet-passages';
import { expect,test,vi } from 'vitest';
import { sound } from '../src/audio/sound';
import { MOVE,TILE } from '../src/config';
import { Input,type Action } from '../src/engine/input';
import { T } from '../src/engine/tilemap';
import type { Game } from '../src/game/game';
import { Play } from '../src/game/play';
import { newSave } from '../src/game/save';
import { ResonanceLift } from '../src/game/entities/resonance-lift';
import { FANN_TRAIL as F } from '../src/world/fann-trail';
import { RESONANCE_LIFT_LAYOUT as L,RESONANCE_LIFT_ROOM } from '../src/world/resonance-lift-route';
import { SOGD_PUBLIC } from '../src/world/sogd-evacuation';
import { TRAIL_MIRROR_ROOM } from '../src/world/expedition-trail-mirror';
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

function fixture() {
  const save=newSave(),input=new Input();
  const game={input,settings:{shake:false,vibrate:false,lang:'ru'},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  save.flags[SOGD_PUBLIC]=1;save.flags[F.quest]=1;save.flags[F.chalk]=1;save.flags[F.rim]=1;
  const p=new Play(game,save,-1);
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>{},hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(TRAIL_MIRROR_ROOM,{x:6.5*TILE-MOVE.hitboxW/2,y:11*TILE-MOVE.hitboxH});
  const x=()=>p.player.cx/TILE,feet=()=>p.player.bottom/TILE;
  const status=()=>[p.def.id,x(),feet(),p.hp,p.player.state].join(' / ');
  const tick=(n:number,...keys:Action[])=>{
    for(let i=0;i<n;i++){
      input.feed(mask(...keys));p.update();
      if(p.def.id===RESONANCE_LIFT_ROOM)
        expect(p.map.solidRect(p.player.x,p.player.y,p.player.body.w,p.player.body.h),status()).toBe(false);
    }
  };
  const until=(done:()=>boolean,n:number,...keys:Action[])=>{
    let frames=0;
    for(;frames<n&&!done();frames++)tick(1,...keys);
    expect(done(),status()).toBe(true);
    return frames;
  };
  const walk=(target:number)=>{
    const right=x()<target;
    until(()=>right?x()>=target:x()<=target,400,right?'right':'left');
  };
  const cabin=()=>{
    const lifts=p.ents.filter(e=>e instanceof ResonanceLift);
    expect(lifts).toHaveLength(1);
    return lifts[0]!;
  };
  const enter=()=>{
    until(()=>p.def.id===RESONANCE_LIFT_ROOM,140,'left');
    tick(4);
    expect([feet(),cabin().y/TILE,p.hp],status()).toEqual([28,28,5]);
  };
  return {p,save,tick,until,walk,cabin,x,feet,enter,status};
}

test('actual Mirror arrival, quiet lumber vs metal underfoot, two no-gear trips and safe Mirror return',()=>{
  const j=fixture(),sfx=vi.spyOn(sound,'sfx').mockImplementation(()=>{});
  try {
    j.enter();
    const e=j.cabin();
    expect(j.save.abilities).toEqual([]);
    j.walk(52.25);
    expect(sfx.mock.calls.some(([name])=>name==='step')).toBe(true);
    expect(sfx.mock.calls.some(([name])=>name==='clink')).toBe(false);
    // If arrival takes too long, use the actual broad upper dock to wait.
    j.tick(7);
    j.until(()=>e.y===e.high,610);
    if(e.t%L.lift.period>40)j.until(()=>e.t%L.lift.period===0,610);
    j.walk(48.6);
    j.tick(6);
    expect(e.supports(j.p),j.status()).toBe(true);
    expect(sfx.mock.calls.some(([name])=>name==='clink')).toBe(true);
    let carried=0,maxDelta=0;
    while(e.y!==e.low&&carried<400){
      const old=e.y;
      j.tick(1);
      maxDelta=Math.max(maxDelta,Math.abs(e.y-old));
      expect(j.p.player.bottom,j.status()).toBe(e.y);
      carried++;
    }
    expect(e.y).toBe(e.low);
    expect(maxDelta).toBeLessThanOrEqual(4);
    j.walk(55.5);j.tick(8);
    expect([j.feet(),e.supports(j.p)],j.status()).toEqual([62,false]);
    const wait=j.until(()=>e.y!==e.low,120);
    expect(wait).toBeGreaterThan(15);
    j.until(()=>e.y===e.low,610);
    j.walk(48.6);j.tick(6);
    expect(e.supports(j.p),j.status()).toBe(true);
    j.until(()=>e.y===e.high,400);
    expect(j.p.player.bottom).toBe(e.high);
    j.until(()=>j.p.def.id===TRAIL_MIRROR_ROOM,370,'right');
    j.tick(14);
    expect([j.feet(),j.p.hp,j.p.save.deaths,j.p.player.air]).toEqual([11,5,0,600]);
  } finally {
    sfx.mockRestore();
  }
});

test('missed upper cabin has dry catch, accessible lower dock and ordinary retry without getting stuck',()=>{
  const j=fixture();
  j.enter();
  const e=j.cabin();
  j.walk(52.4);j.tick(8);j.until(()=>e.y===e.high,610);
  if(e.t%L.lift.period>40)j.until(()=>e.t%L.lift.period===0,610);
  j.walk(49.6);j.tick(5);
  expect(e.supports(j.p),j.status()).toBe(true);
  // A fresh native drop through the one-way deck goes past the boarded surface.
  // This intentionally reaches the miss floor while the cabin remains well above.
  j.tick(1,'down','jump');
  j.until(()=>j.feet()===63&&j.p.player.onGround,130);
  expect([j.p.hp,j.p.save.deaths,j.p.player.inWater]).toEqual([5,0,false]);
  j.tick(31,'jump','right');j.tick(20);
  expect(j.feet(),j.status()).toBe(62);
  expect(e.supports(j.p),j.status()).toBe(false);
  j.until(()=>e.y===e.low,610);
  j.walk(48.5);j.tick(5);
  expect(e.supports(j.p),j.status()).toBe(true);
  j.until(()=>e.y===e.high,410);
  expect([j.feet(),j.p.hp,j.p.save.deaths]).toEqual([28,5,0]);
  j.until(()=>j.p.def.id===TRAIL_MIRROR_ROOM,430,'right');
});

test('full authored sweep, maximum rider extents and every cabin endpoint avoid solids/water',()=>{
  const j=fixture();
  j.enter();
  const e=j.cabin(),p=j.p;
  expect([e.w,e.h,e.high/TILE,e.low/TILE]).toEqual([144,8,28,62]);
  for(let cabinY=e.high;cabinY<=e.low;cabinY++){
    expect(p.map.solidRect(e.x,cabinY-MOVE.hitboxH,e.w,e.h+MOVE.hitboxH),String(cabinY)).toBe(false);
    expect(p.map.touches(e.x,cabinY-MOVE.hitboxH,e.w,e.h+MOVE.hitboxH,T.WATER),String(cabinY)).toBe(false);
  }
  const atDock=new Map<number,number>();
  for(let i=0;i<L.lift.period;i++){
    j.tick(1);
    atDock.set(e.y,(atDock.get(e.y)??0)+1);
  }
  expect(atDock.get(e.high)).toBeGreaterThanOrEqual(ResonanceLift.dwell);
  expect(atDock.get(e.low)).toBeGreaterThanOrEqual(ResonanceLift.dwell);
  expect(j.p.hp).toBe(5);
});
