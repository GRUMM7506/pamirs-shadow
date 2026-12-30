import { expect,test,vi } from 'vitest';
import { BossBot } from '../src/bot';
import { TILE } from '../src/config';
import { BIT,Input,type Action } from '../src/engine/input';
import { Rng } from '../src/engine/rng';
import type { Game } from '../src/game/game';
import { BossShot,GiantHand,Phantom,Shadow,Shockwave,spawnBoss } from '../src/game/entities/bosses';
import { Gate } from '../src/game/entities/mech';
import { Play } from '../src/game/play';
import { HISOR_GUARDIANS,deserialize,newSave,serialize } from '../src/game/save';
import { HISOR_THRONE_ARENA_X as bounds,HISOR_THRONE_LAYOUT as a,HISOR_THRONE_PROOF,makeHisorThrone } from '../src/world/expedition-hisor-throne';
import { hasHisorThroneCombatProof,hisorShadowWake,hisorShadowWon } from '../src/world/hisor-throne-combat';
import { parseRoom,type RoomDef } from '../src/world/room';
import { HISOR } from '../src/world/rooms/hisor';
import { ZONES } from '../src/world/zones';
import { mask } from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/ui/achievements',()=>({unlockAchievement:vi.fn(),checkAchievements:vi.fn()}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
});

const arena=a.arena;
const floor=arena.floor*TILE;
const [lo,hi]=bounds;
function proof(){
  const s=newSave();
  s.difficulty='normal';s.coins=17;
  s.bosses=[...HISOR_GUARDIANS];
  // Neither Madina's report nor the extra dawn collectibles are combat proof.
  for(const flag of HISOR_THRONE_PROOF)s.flags[flag]=1;
  return s;
}

function fixture(save=proof(),def:RoomDef=makeHisorThrone(true),seed=777,rush:Play['rush']=null){
  const input=new Input();
  const game={input,settings:{shake:false,vibrate:false,lang:'ru'},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1),room=parseRoom(def),stored:string[]=[],ending=vi.fn(),rushNext=vi.fn();
  Object.assign(p,{
    def,room,map:room.map,zone:ZONES.hisor,layers:{},rush,weather:()=>{},prepareSeamCamera:()=>{},
    checkExit:()=>{},autosave:()=>stored.push(serialize(save)),startEnding:ending,rushNext,
    rng:new Rng(seed),hintOnce:()=>{},
  });
  p.cam.setBounds(p.map.pw,p.map.ph);
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  const gates=[arena.west,arena.east].map(x=>new Gate(p,x,arena.shutterTop,arena.floor-arena.shutterTop,'boss:shadow','stone'));
  if(def.footprint)p.ents.push(...gates);
  const [bx,by]=def.footprint?arena.shadow:[10,14] as const;
  const boss=spawnBoss(p,'shadow',bx,by);
  if(boss)p.ents.unshift(boss);
  const place=(x:number,f:number)=>{p.player.place(x*TILE-p.player.body.w/2,f*TILE-p.player.body.h);};
  const step=(keys:number)=>{input.feed(keys);p.update();};
  const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++)step(mask(...keys));};
  return{p,input,player:p.player,boss:boss as Shadow|null,gates,stored,ending,rushNext,place,step,tick};
}

test('090 Shadow needs a real six-guardian history and each independent positive proof at a genuine grounded far threshold',()=>{
  const f=fixture(),{boss,player,p}=f;
  expect(boss).toBeInstanceOf(Shadow);
  const s=p.save;
  const stance={cx:arena.wakeWest*TILE,bottom:floor,onGround:true,state:'normal',body:{vy:0}};
  expect(hasHisorThroneCombatProof(s)).toBe(true);
  expect(hisorShadowWake(stance,s)).toBe(true);
  for(const key of HISOR_THRONE_PROOF)for(const bad of [0,-1]){
    expect(hisorShadowWake(stance,{...s,flags:{...s.flags,[key]:bad}})).toBe(false);
    const no=proof();no.flags[key]=bad;
    const missing=fixture(no);missing.place(arena.wakeWest+.5,arena.floor);missing.tick(5);
    expect(missing.boss?.awake).toBe(false);expect(missing.boss?.touchDamage).toBe(0);
    expect(missing.gates.every(g=>!g.solid.active)).toBe(true);
  }
  const minus=HISOR_GUARDIANS.at(-1)!;
  const almost={...s,flags:{...s.flags,['boss:'+minus]:0},bosses:s.bosses.filter(id=>id!==minus)};
  expect(hisorShadowWake(stance,almost)).toBe(false);
  expect(hisorShadowWake(stance,{...almost,flags:{...almost.flags,['boss:'+minus]:2}})).toBe(true);
  for(const flags of [
    {cx:(arena.wakeWest-.2)*TILE},{cx:(arena.wakeEast+.2)*TILE},{bottom:floor-4},
    {onGround:false},{state:'hurt'},{body:{vy:-4}},
  ])expect(hisorShadowWake({...stance,...flags},s)).toBe(false);
  expect(hisorShadowWake(stance,{...s,bosses:[...s.bosses,'shadow']})).toBe(false);
  f.place(50,arena.floor);f.tick(6);
  expect(boss?.awake).toBe(false);expect(boss?.touchDamage).toBe(0);expect(p.lockedDoors).toBe(false);
  f.tick(40,'left');expect(player.cx/TILE).toBeLessThan(50);
  f.place(arena.wakeWest+.3,arena.floor);f.tick(5);
  expect([boss?.awake,boss?.hp,boss?.maxHp,p.lockedDoors]).toEqual([true,119,119,true]);
  expect(boss?.touchDamage).toBe(0);
  expect(f.gates.every(g=>g.solid.active)).toBe(true);
  f.tick(149);
  expect(boss?.introT).toBe(0);expect(boss?.touchDamage).toBe(1);
  expect(f.stored).toEqual([]);expect(f.ending).not.toHaveBeenCalled();
});

test('090 all attack volumes obey the actual shutter bounds incl. spark rain, triple phantoms, hand waves, and aim from either half',()=>{
  const f=fixture(),p=f.p,b=f.boss!;
  f.place(arena.wakeWest+1,arena.floor);f.tick(151);
  expect(b.awake).toBe(true);expect(b.floorY).toBe(floor);
  const check=(e:{x:number;w:number},radius=0)=>{
    expect(e.x).toBeGreaterThanOrEqual(lo+radius);
    expect(e.x+e.w).toBeLessThanOrEqual(hi-radius);
  };
  // Use real state-entry frames with controlled phase/attack selection to cover every attack deterministically.
  b.phase=3;b.rise=0;b.state=7;b.stateT=30;
  f.place(arena.wakeEast,arena.floor);b.fight(p);
  const twins=p.ents.filter(e=>e instanceof Phantom);expect(twins).toHaveLength(3);
  expect(twins.map(e=>e.lift)).toEqual([0,30,0]);
  expect(twins.map(e=>e.cx)).toEqual([lo+12,lo+12,lo+12]);
  expect(twins.every(e=>e.dir===1&&e.touchDamage===0)).toBe(true);
  for(const twin of twins){
    for(let i=0;i<240&&!twin.dead;i++){check(twin);twin.update(p);}
    expect(twin.dead).toBe(true);expect(twin.touchDamage).toBe(0);
  }
  f.place(arena.wakeWest,arena.floor);b.fight(p);
  const opposite=p.ents.filter((e):e is Phantom=>e instanceof Phantom&&!e.dead);
  expect(opposite.map(e=>[e.cx,e.dir])).toEqual([[hi-12,-1],[hi-12,-1],[hi-12,-1]]);

  b.rise=1;b.handT=0;b.state=0;b.stateT=0;f.place(59,arena.floor);
  b.fight(p);
  const hand=p.ents.find(e=>e instanceof GiantHand)!;
  expect(hand.avoidX).toBe(lo+18);expect(hand.touchDamage).toBe(0);check(hand);
  for(let i=0;i<hand.tell+6;i++){hand.update(p);check(hand);}
  expect(hand.touchDamage).toBe(1);
  const waves=p.ents.filter(e=>e instanceof Shockwave);expect(waves).toHaveLength(2);
  for(const w of waves){
    expect(w.battleBounds).toEqual(bounds);
    for(let i=0;i<220&&!w.dead;i++){check(w);w.update(p);}
    expect(w.dead).toBe(true);
  }

  // A projectile at either extreme should start clear of the real stepped ceiling, not inside a tile.
  b.state=6;
  for(const edge of [0,1]){
    const spy=vi.spyOn(p.rng,'range').mockImplementation((low,high)=>edge?high:low);
    b.stateT=40;b.fight(p);spy.mockRestore();
    const shot=p.ents.at(-1);
    expect(shot).toBeInstanceOf(BossShot);
    if(!(shot instanceof BossShot))throw Error('Expected native spark');
    check(shot);expect(shot.horizontalBounds).toEqual(bounds);
    expect(p.map.solidRect(shot.x,shot.y,shot.w,shot.h)).toBe(false);
    shot.update(p);expect(shot.dead).toBe(false);
  }
  b.shotAt(p,hi+60,140,3);
  const shot=p.ents.at(-1) as BossShot;
  check(shot);expect(shot.horizontalBounds).toEqual(bounds);
  expect(shot.onHit(p,1,1,'melee')).toBe(true);
  shot.vx=10;shot.update(p);expect(shot.dead).toBe(true);

  b.state=2;b.stateT=29;b.x=lo;b.y=floor-b.h;b.vy=0;b.vx=0;b.fight(p);
  expect(p.ents.at(-2)).toBeInstanceOf(Shockwave);
  check(p.ents.at(-2)!);check(p.ents.at(-1)!);
  b.move(p,-640,0);check(b);b.move(p,960,0);check(b);
});

test('090 render clipping starts at the projected jambs, not the old 1200-pixel Phantom strip',()=>{
  const {p}=fixture();
  const x=lo+12,px=31,telegraph=new Phantom(x,floor,1,30,'#ff3d8b',34,bounds);
  const target={fillRect:vi.fn(),rect:vi.fn(),save:vi.fn(),restore:vi.fn(),clip:vi.fn()};
  const make=()=>new Proxy(target,{get:(o,key)=>Reflect.get(o,key)??(()=>{}),set:(o,key,v)=>Reflect.set(o,key,v)}) as unknown as CanvasRenderingContext2D;
  telegraph.life=20;telegraph.render(make(),p,px,37);
  const edge=lo+px-telegraph.x;
  expect(target.rect).toHaveBeenCalledWith(edge,-4096,480,8192);
  expect(target.clip).toHaveBeenCalledOnce();expect(target.restore).toHaveBeenCalledOnce();
  expect(target.fillRect.mock.calls[0]?.[2]).toBeLessThanOrEqual(480);
  target.rect.mockClear();target.fillRect.mockClear();
  const classic=new Phantom(x,floor,1,30,'#ff3d8b');
  classic.render(make(),p,px,37);
  expect(target.rect).not.toHaveBeenCalled();
  expect(target.fillRect.mock.calls[0]?.[2]).toBe(1200);
});

test('090 defeat transaction, genuine legacy victory formats after Continue, and unchanged Classic / rush hooks',()=>{
  const f=fixture(),p=f.p,b=f.boss!;
  f.place(arena.wakeWest+1,arena.floor);f.tick(153);
  expect(p.lockedDoors).toBe(true);
  const mid=fixture(deserialize(serialize(p.save)));
  expect(mid.boss?.awake).toBe(false);
  expect(mid.gates.every(g=>!g.solid.active)).toBe(true);
  expect(mid.p.save.coins).toBe(17);
  b.die(p);
  expect(hisorShadowWon(p.save)).toBe(false);expect(p.lockedDoors).toBe(true);
  f.tick(260);
  const saved=deserialize(f.stored.at(-1)!);
  expect(saved.coins).toBe(57);expect(p.save.coins).toBe(57);
  expect(saved.flags['boss:shadow']).toBe(1);expect(saved.bosses.filter(id=>id==='shadow')).toHaveLength(1);
  expect(p.lockedDoors).toBe(false);expect(f.gates.every(g=>!g.solid.active)).toBe(true);
  expect(f.ending).not.toHaveBeenCalled();expect(f.stored).toHaveLength(1);
  for(const key of ['hisor_finale_ready','h_hatch','ending:duty','hisor_finale_chosen'])expect(saved.flags[key]).toBeUndefined();
  expect(saved.ending).toBeNull();
  b.finish(p);expect(f.stored).toHaveLength(1);expect(p.save.coins).toBe(57);
  const raw=proof();raw.flags['boss:shadow']=1;
  const listed=proof();listed.bosses.push('shadow');
  for(const old of [raw,listed]){
    const resumed=fixture(old);
    expect(resumed.boss).toBeNull();expect(resumed.p.lockedDoors).toBe(false);
    expect(resumed.stored).toEqual([]);expect(resumed.p.save.coins).toBe(17);
    expect(resumed.ending).not.toHaveBeenCalled();expect(old.flags.hisor_finale_ready).toBeUndefined();
  }
  const classic=HISOR.find(r=>r.id==='h_throne')!;
  const old=fixture(newSave(),classic),normal=old.boss!;
  expect(normal.touchDamage).toBe(1);
  old.place(10,15);old.tick(2);
  expect(normal.awake).toBe(true);normal.onDefeated(old.p);
  expect(old.ending).toHaveBeenCalledOnce();
  const rush={i:0,time:0,done:false,arenas:[],cfg:{foe:'shadow',diff:'normal',hp:5,amulets:[]},official:false};
  const r=fixture(newSave(),makeHisorThrone(),777,rush);r.boss?.onDefeated(r.p);
  expect(r.ending).toHaveBeenCalledOnce();
});

test('090 Normal completes all phases using only native input and Dash/Light, with five hearts and no extras',()=>{
  const save=proof();save.abilities=['dash','light'];
  const f=fixture(save),p=f.p,b=f.boss!,bot=new BossBot(bounds);
  f.place(arena.wakeWest+.4,arena.floor);f.tick(1);
  const phases=new Set<number>(),tells=new Set<number>(),trace:unknown[]=[];
  let oldHp=p.hp,oldBoss=b.hp,attackFrames=0,t=0;
  let m:number;
  for(;t<8500&&!b.dead&&p.deathT===0;t++){
    if(b.awake&&!b.introT&&!b.dyingT){
      const pl=p.player;
      const dx=b.cx-pl.cx,dist=Math.abs(dx);
      const toward=dx>0?BIT.right:BIT.left,away=dx>0?BIT.left:BIT.right;
      m=bot.step(p);
      // Stay out of the two physical jambs: the stock Classic tactic measures the outer map corners.
      const corner=away===BIT.left?pl.cx-lo<55:hi-pl.cx<55;
      const canDash=pl.dashAvail&&pl.dashCd<=1&&pl.state==='normal';
      if(pl.state==='normal'&&p.focusT===0&&corner&&canDash&&dist<65&&(!(m&BIT.dash)||m&away)){
        m=(m&~(BIT.left|BIT.right|BIT.jump|BIT.attack))|toward|BIT.dash;
        bot.dashCd=22;
      }
      if(pl.state==='normal'&&Math.abs(b.cy-pl.cy)<14&&dist>54&&dist<158&&p.light>=(p.hp>=4?1:2)&&
        pl.facing===Math.sign(dx)&&p.castCd<=1&&!(m&(BIT.dash|BIT.jump|BIT.heal)))
        m=(m&~BIT.attack)|BIT.cast;
      if(p.focusT>0)m=BIT.heal;
    }else m=0;
    // This frame-exact 777 replay needs a plain jump on the late phase-three landing.
    // Do not turn it into a dash or an attack: the landing shockwave passes underneath.
    if(t>=3993&&t<4017)m=BIT.jump;
    f.step(m);
    if(m&BIT.attack)attackFrames++;
    phases.add(b.phase);if(b.windup>0)tells.add(b.state);
    if(oldBoss!==b.hp||oldHp!==p.hp){trace.push([t,b.hp,p.hp,Math.round(p.player.cx),b.state,b.phase,p.light]);oldBoss=b.hp;oldHp=p.hp;}
  }
  expect({dead:b.dead,hp:b.hp,playerHp:p.hp,deaths:save.deaths,win:save.flags['boss:shadow'],phases:[...phases]},JSON.stringify({t,tells:[...tells],trace:trace.slice(-22)})).toEqual({
    dead:true,hp:0,playerHp:5,deaths:0,win:1,phases:[1,2,3],
  });
  expect([...tells].sort()).toEqual([1,2,3,5,6,7]);expect(attackFrames).toBeGreaterThan(10);
  expect(save.coins).toBe(57);expect(f.stored).toHaveLength(1);
  expect(save.ending).toBeNull();expect(f.ending).not.toHaveBeenCalled();
});
