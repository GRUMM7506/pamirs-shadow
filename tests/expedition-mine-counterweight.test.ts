import './helpers/quiet-passages';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Player,type Ability} from '../src/game/player';
import type {Action} from '../src/engine/input';
import type {Play} from '../src/game/play';
import {MineCounterweight,MineCounterweightGate} from '../src/game/entities/mine-counterweight';
import {newSave} from '../src/game/save';
import {MINE_COUNTERWEIGHT as A,MINE_HATCH_FLAG,mineCounterweightMounted,mineCounterweightReady} from '../src/world/mine-hatch';
import {oldMine,makeOldMine} from '../src/world/expedition-old-mine';
import {checkRoomShape,parseRoom} from '../src/world/room';
import {mask,TestHost} from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/audio/sound',()=>({sound:{sfx:vi.fn()}}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
});
// Real Player, native Gate and carrier; full Play/lever/browser remain separate.
function fixture(lift=true,flag=1,start:number=A.low,initial:'high'|'low'='high',kit:Ability[]=[]){
  const def=lift?oldMine:makeOldMine(false),{map}=parseRoom(def),player=new Player(),host=new TestHost(map,kit),save=newSave();
  save.flags[MINE_HATCH_FLAG]=flag;save.abilities=kit;save.coins=41;
  const ctx={def,player,map,save,input:host.input,rush:false,shake:vi.fn()} as unknown as Play;
  const gate=lift?new MineCounterweightGate(ctx):null;
  const cage=lift?new MineCounterweight(ctx):null;
  // Start at one legitimate endpoint to isolate ready/opposite arrival. No
  // phase or player position is changed during any measured journey.
  if(cage&&initial==='low')cage.y=cage.solid.y=cage.target=A.low*TILE;
  let time=0;const x=()=>player.cx/TILE,f=()=>player.bottom/TILE,ground=(f0:number)=>player.onGround&&f()===f0;
  const state=()=>JSON.stringify({x:x(),f:f(),ground:player.onGround,cage:cage?cage.y/TILE:null,target:cage?cage.target/TILE:null,time});
  const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){
    host.input.feed(mask(...keys));player.update(host);gate?.update(ctx);if(cage){cage.t++;cage.update(ctx);}time++;
    expect(map.solidRect(player.x,player.y,player.body.w,player.body.h),state()).toBe(false);
    expect(player.inWater,state()).toBe(false);
  }};
  const until=(want:()=>boolean,max:number,...keys:Action[])=>{for(let i=0;i<max&&!want();i++)tick(1,...keys);expect(want(),state()).toBe(true);};
  const walk=(to:number)=>{const dir=to>x()?1:-1;until(()=>dir*(to-x())<=.35,120,dir===1?'right':'left');tick(7);expect(Math.abs(x()-to),state()).toBeLessThanOrEqual(.5);};
  player.place(22.5*TILE-player.body.w/2,start*TILE-player.body.h);tick(6);expect(ground(start)).toBe(true);
  return {ctx,player,host,cage,save,x,f,ground,tick,until,walk,state,clock:()=>time};
}
type J=ReturnType<typeof fixture>;
function oldAscent(j:J){const t=j.clock();for(const f of [73,70,67,64,61,58,55,52,49]){j.tick(1);j.until(()=>j.ground(f),65,'jump');j.tick(1);}return j.clock()-t;}
function ride(j:J,from:number,to:number){
  const cage=j.cage!;const start=j.clock();let wait=0;
  if(cage.y!==from*TILE){j.tick(1,'up');j.walk(16.7);const waiting=j.clock();j.until(()=>cage.y===from*TILE,100);wait=j.clock()-waiting;j.tick(1);}
  j.walk(15);expect(j.ground(from)&&cage.riding(j.ctx),j.state()).toBe(true);
  j.tick(1,'up');j.until(()=>cage.y===to*TILE,100);
  expect(j.f(),j.state()).toBe(to);j.tick(1);j.walk(22.5);expect(j.ground(to),j.state()).toBe(true);
  return {total:j.clock()-start,wait};
}

test('counterweight cuts only exact owned boxes/docks, preserves old actors and all three exterior faces',()=>{
 const cold=makeOldMine(false);
 expect(checkRoomShape(oldMine)).toEqual([]);expect(mineCounterweightMounted(oldMine)).toBe(true);expect(mineCounterweightMounted(cold)).toBe(false);
 expect(oldMine.ents?.slice(0,cold.ents!.length)).toEqual(cold.ents);
 expect(oldMine.ents?.slice(cold.ents!.length)).toEqual([A.hatch,A.hoist]);
 let changed=0;
 for(let y=0;y<cold.rows.length;y++)for(let x=0;x<cold.rows[y]!.length;x++)if(cold.rows[y]![x]!==oldMine.rows[y]![x]){
   changed++;expect(oldMine.footprint?.[Math.floor(y/17)]?.[Math.floor(x/30)]).toBe('1');
   const within=[A.shaft,A.upperMouth,A.lowerMouth].some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
   const dock=[A.upperDock,A.lowerDock].some(([l,r,f])=>x>=l&&x<=r&&y===f);
   expect(within||dock,`${x},${y}`).toBe(true);
   expect(oldMine.rows[y]![x]).toBe(dock?'=':'.');
 }
 expect(changed).toBe(215);
 for(const bad of [undefined,0,-1,true,'1',Infinity,NaN])expect(mineCounterweightReady({[MINE_HATCH_FLAG]:bad as number})).toBe(false);
 expect(mineCounterweightReady({[MINE_HATCH_FLAG]:1})).toBe(true);
 for(const remove of ['platform','gate'] as const){
   const entity=remove==='platform'?A.hoist:A.hatch;
   const ent=oldMine.ents!.filter(e=>!(e.type===entity.type&&e.x===entity.x&&e.y===entity.y));
   expect(mineCounterweightMounted({...oldMine,ents:ent})).toBe(false);
   expect(mineCounterweightMounted({...oldMine,ents:[...oldMine.ents!,{...entity}]})).toBe(false);
 }
});

test('warm ascent including walking and any call wait saves at least 30%, while old dry stair timing is unchanged cold and warm',()=>{
  for(const kit of [[],['double'] as Ability[]]){
    const old=oldAscent(fixture(false,1,A.low,'high',kit));
    expect(oldAscent(fixture(true,0,A.low,'high',kit))).toBe(old);
    expect(oldAscent(fixture(true,1,A.low,'high',kit))).toBe(old);
    for(const initial of ['high','low'] as const){
      const j=fixture(true,1,A.low,initial,kit),got=ride(j,A.low,A.high);
      expect(got.total).toBeLessThanOrEqual(old*.70);expect(got.wait).toBeLessThan(12);
      expect(j.save.flags).toEqual({[MINE_HATCH_FLAG]:1});expect(j.save.coins).toBe(41);expect(j.save.collected).toEqual([]);
      const back=ride(j,A.high,A.low);expect(back.wait).toBe(0);expect(j.ground(A.low)).toBe(true);
      expect(j.host.events).not.toContain('hazard');
    }
  }
});

test('absent dock or midride dismount returns to dry original railbed; cold upper shutter blocks, never takes old route away',()=>{
  for(const miss of ['absent','midride'] as const){
    const j=fixture(true,1,miss==='absent'?A.high:A.low,'low');
    if(miss==='midride'){j.walk(15);j.tick(1,'up');j.until(()=>j.cage!.y/TILE<=65,60);}
    j.until(()=>j.x()<10.8,150,'left');j.tick(110);expect(j.ground(79),j.state()).toBe(true);
    j.walk(22.5);j.until(()=>j.ground(76),65,'jump');j.tick(1);
    expect(j.ground(76),j.state()).toBe(true);expect(j.save.coins).toBe(41);expect(j.save.collected).toEqual([]);
  }
  const cold=fixture(true,0,A.high);cold.tick(1,'up');cold.tick(100,'left');
  expect(cold.cage?.solid.active).toBe(false);expect(cold.x()).toBeGreaterThan(17);expect(cold.ground(49)).toBe(true);
  cold.walk(22.5);expect(cold.ground(49)).toBe(true);
});
