import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import {Gate} from '../src/game/entities/mech';
import {TugaiWavesRunner,TugaiWavesTrial} from '../src/game/entities/tugai-waves';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import {WAVES_PATTERN,wavesPatternKnown} from '../src/story/expedition-waves';
import {wavesCheckpoint,wavesCrossing,wavesLinked} from '../src/story/expedition-waves-checkpoint';
import {roomInfos,travelStops} from '../src/ui/worldmap';
import {getRoom} from '../src/world/world';
import {SPOOR_ROOM} from '../src/world/spoor-route';
import {WAVES_GATE,WAVES_LAYOUT as L,WAVES_ROOM} from '../src/world/waves-route';
import {TUGAI_NET_ROOM} from '../src/world/net-route';
import {makeTugaiWaves} from '../src/world/expedition-tugai-waves';
import {netLinked} from '../src/story/expedition-tugai-net-route';
import {TUGAI_OXBOW_COINS} from '../src/world/tugai-oxbow-route';
import {WATCH_SADDLE_DONE} from '../src/world/watch-saddle-route';
import {mask} from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/ui/achievements',()=>({checkAchievements:vi.fn(),unlockAchievement:vi.fn()}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
  (globalThis as {ImageData?:unknown}).ImageData??=class{
    readonly data:Uint8ClampedArray;
    constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}
  };
});

function slot(){
  const s=newSave();s.saveId=s.room=WAVES_ROOM;s.abilities=['double'];s.coins=52;
  s.visited=['v_camp','t_willow',SPOOR_ROOM,WAVES_ROOM];
  s.flags={'t_survey_route':1,'q:tugai_survey':2,[WATCH_SADDLE_DONE]:1,'boss:albasty':1,'hint:heal':1};
  s.collected=['wall:t_spoor:12,26',TUGAI_OXBOW_COINS];
  return s;
}
function run(s=slot()){
  const input=new Input(),game={input,settings:{lang:'en',shake:false,vibrate:false,flashes:false},setScene:vi.fn(),
    fadeTo:(_n:number,f:()=>void)=>f()} as unknown as Game;
  const p=new Play(game,s,-1),writes:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},hintOnce:()=>{},autosave:()=>writes.push(serialize(s))});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  const tick=(n:number,...actions:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...actions));p.update();}};
  const place=(cx:number,feet:number)=>{
    p.player.place(cx*TILE-p.player.body.w/2,feet*TILE-p.player.body.h);
    tick(2);
  };
  const at=(id:string,[x,y]:readonly[number,number])=>{
    p.loadRoom(id,{x:(x+.5)*TILE-p.player.body.w/2,y:(y+1)*TILE-p.player.body.h});tick(6);
  };
  const trial=()=>{
    const actor=p.ents.find(e=>e instanceof TugaiWavesTrial);
    if(!actor)throw new Error('expected native arena');
    return actor;
  };
  const until=(ok:()=>boolean,n:number,...keys:Action[])=>{
    for(let i=0;i<n&&!ok();i++)tick(1,...keys);
    expect(ok()).toBe(true);
  };
  const up=()=>{tick(1);tick(1,'up');tick(1);};
  return {p,at,place,trial,tick,until,up,writes};
}

test('the exact reversible Double pair recognizes only owned Double and safe visited Continue',()=>{
  const s=slot(),w=getRoom(WAVES_ROOM),sp=getRoom(SPOOR_ROOM),willow=getRoom('t_willow');
  expect(wavesLinked(w,sp)).toBe(true);
  expect(wavesCrossing(w!,sp!,'r',8)).toBe(true);
  expect(wavesCrossing(sp!,w!,'l',42)).toBe(true);
  expect(wavesCrossing(sp!,w!,'l',8)).toBe(false);
  expect(roomInfos().get(WAVES_ROOM)?.doors.map(d=>d.to).sort()).toEqual([SPOOR_ROOM,TUGAI_NET_ROOM].sort());
  expect(makeTugaiWaves(true).rows[0]?.slice(13,17)).toBe('####');
  expect(w?.rows[0]?.slice(13,17)).toBe('....');
  expect(netLinked(getRoom(TUGAI_NET_ROOM),w,'waves')).toBe(true);
  expect(travelStops(s.visited).some(r=>r.id===WAVES_ROOM)).toBe(false);
  const old={nest:getRoom('t_nest'),oxbow:getRoom('t_oxbow'),split:getRoom('t_split'),reed:getRoom('t_reed'),basket:getRoom('t_basket')};
  expect(wavesCheckpoint(s,w,sp,willow,old)).toBe(WAVES_ROOM);
  const stale=deserialize(serialize(s));stale.visited=stale.visited.filter(id=>id!==WAVES_ROOM);
  expect(wavesCheckpoint(stale,w,sp,willow,old)).toBe(SPOOR_ROOM);
  const r=run(s);r.p.enter();r.tick(8);
  expect([r.p.def.id,r.p.player.cx/TILE,r.p.player.bottom/TILE,r.p.player.onGround]).toEqual([WAVES_ROOM,L.start[0]+.5,11,true]);
  expect(r.p.map.get(13,0)).toBe(T.EMPTY);
  expect(r.p.map.solidRect(13*TILE+1,1,4*TILE-2,TILE-2)).toBe(false);
  expect(r.trial().phase).toBe('idle');
  s.abilities=[];s.flags[WAVES_GATE]=1;
  expect(wavesCheckpoint(s,w,sp,willow,old)).toBe('v_camp');
  for(const [id,[x,t,b],anchor] of [[WAVES_ROOM,L.spoor.waves,L.start],[SPOOR_ROOM,L.spoor.spoor,[2,44]]] as const){
    r.at(id,anchor);
    const gate=r.p.ents.find(e=>e instanceof Gate&&e.x===x*TILE&&e.y===t*TILE);
    if(!(gate instanceof Gate))throw new Error('missing native Double gate');
    expect([gate.isOpen(r.p),gate.solid.active,b-t]).toEqual([false,true,4]);
    s.abilities=['double'];expect(gate.isOpen(r.p)).toBe(true);
    s.abilities=[];
  }
},85000);

test('the actual distant arena stays asleep; no automatic waves, fresh gong, rope or east retreat abort immediately',()=>{
  const r=run();r.at(WAVES_ROOM,L.gong);
  r.tick(100);expect([r.trial().phase,r.trial().wave.length]).toEqual(['idle',0]);
  r.tick(1,'jump');r.tick(4);r.tick(1,'up');r.tick(24);
  expect(r.trial().phase).toBe('idle');
  r.at(WAVES_ROOM,L.gong);r.up();
  const t=r.trial();
  expect([t.phase,t.round]).toEqual(['warning',0]);
  expect(t.warning).toBeGreaterThan(35);
  r.place(76,11);
  r.until(()=>t.phase==='live',70);
  const first=[...t.wave];
  expect(first.map(v=>v.direction)).toEqual([1,1]);
  expect(first.every(v=>v.hp>0&&!v.dead&&v.challengeOnly)).toBe(true);
  r.place(L.rope[0]+.5,11);r.up();
  expect([t.phase,t.wave.length,wavesPatternKnown(r.p.save),r.writes.length]).toEqual(['idle',0,false,0]);
  expect(first.every(v=>v.dead&&v.hp>0&&v.touchDamage===0)).toBe(true);

  r.place(L.gong[0]+.5,11);r.up();
  expect(t.phase).toBe('warning');
  r.place(86,11);
  expect(t.phase).toBe('idle');
  expect(wavesPatternKnown(r.p.save)).toBe(false);
},85000);

test('real swords defeat both alternating packs and reveal one local pattern; replay and old awards stay independent',()=>{
  const r=run(),original={...r.p.save.flags};r.at(WAVES_ROOM,L.gong);r.up();
  const t=r.trial();
  const defeat=(foe:TugaiWavesRunner)=>{
    // Narrow native melee fixture starts immediately at the target's dry bank.
    for(let n=0;n<7&&!foe.dead;n++){
      const facing=foe.cx/TILE<35?1:-1;
      r.place(foe.cx/TILE-facing*1.25,11);
      r.p.player.facing=facing;
      r.tick(1,'attack');r.tick(25);
    }
    expect(foe.dead).toBe(true);
    expect(foe.hp).toBeLessThanOrEqual(0);
  };
  r.until(()=>t.phase==='live',75);
  const first=[...t.wave];expect(first.map(e=>e.direction)).toEqual([1,1]);
  first.forEach(defeat);
  expect([t.round,wavesPatternKnown(r.p.save),r.writes.length]).toEqual([1,false,0]);
  r.until(()=>t.phase==='live',150);
  const second=[...t.wave];expect(second.map(e=>e.direction)).toEqual([-1,-1]);
  second.forEach(defeat);
  r.until(()=>wavesPatternKnown(r.p.save),40);
  expect(t.phase).toBe('idle');
  expect(r.p.save.flags).toEqual({...original,[WAVES_PATTERN]:1});
  expect([r.p.save.coins,r.p.save.collected,r.writes.length]).toEqual([52,slot().collected,1]);

  const restored=run(deserialize(r.writes[0]!));restored.p.enter();restored.tick(8);
  expect([wavesPatternKnown(restored.p.save),restored.trial().phase,restored.trial().wave.length]).toEqual([true,'idle',0]);
  restored.place(L.gong[0]+.5,11);restored.up();expect(restored.trial().phase).toBe('warning');
  restored.place(L.rope[0]+.5,11);restored.up();
  expect([wavesPatternKnown(restored.p.save),restored.trial().phase,restored.writes.length]).toEqual([true,'idle',0]);
},85000);

test('positive-HP despawn and a true final-hit/rope ordering fixture never award the belt',()=>{
  const r=run();r.at(WAVES_ROOM,L.gong);r.up();
  const t=r.trial();
  r.until(()=>t.phase==='live',75);
  t.wave[0]!.dead=true; // controlled positive-HP despawn, not a combat success
  r.tick(2);
  expect([t.phase,wavesPatternKnown(r.p.save),r.writes.length]).toEqual(['idle',false,0]);
  r.up();r.until(()=>t.phase==='live',75);
  for(const foe of t.wave)expect(foe.onHit(r.p,foe.hp,1,'melee')).toBe(true);
  r.until(()=>t.round===1&&t.phase==='live',140);
  r.place(L.rope[0]+.5,11);
  for(const foe of t.wave)expect(foe.onHit(r.p,foe.hp,1,'melee')).toBe(true);
  // Feed a fresh Up directly at the controller on that final combat tick,
  // without waiting through the sword hitstop and allowing victory first.
  r.p.input.feed(mask('up'));
  t.update(r.p);
  expect([t.phase,wavesPatternKnown(r.p.save),r.writes.length,r.p.save.coins]).toEqual(['idle',false,0,52]);
},85000);

test('after real first-pack kills, a grounded step to the white rope cancels the second warning before anything spawns',()=>{
  const r=run();r.at(WAVES_ROOM,L.gong);r.up();
  const t=r.trial();
  r.until(()=>t.phase==='live',75);
  const first=[...t.wave];
  expect(first).toHaveLength(2);
  // Controlled staging for this unit: place just outside rope reach, then
  // drive the normal rightward walk and fresh Up. Enemy deaths use onHit.
  r.place(77.2,11);
  for(const foe of first)expect(foe.onHit(r.p,foe.hp,1,'melee')).toBe(true);
  r.until(()=>t.round===1&&t.phase==='warning',60);
  expect([t.wave.length,r.p.player.onGround,r.p.player.bottom/TILE]).toEqual([0,true,11]);
  expect(Math.abs(r.p.player.cx/TILE-(L.rope[0]+.5))).toBeGreaterThan(21/TILE);
  r.until(()=>Math.abs(r.p.player.cx/TILE-(L.rope[0]+.5))<.8,32,'right');
  expect([t.phase,t.round,t.wave.length,r.p.player.onGround]).toEqual(['warning',1,0,true]);
  expect(t.warning).toBeGreaterThan(0);
  r.up();
  expect([t.phase,t.round,t.warning,t.wave.length,r.writes.length]).toEqual(['idle',0,0,0,0]);
  r.tick(75);
  expect(r.p.ents.filter(e=>e instanceof TugaiWavesRunner&&!e.dead)).toHaveLength(0);
  expect([wavesPatternKnown(r.p.save),r.p.save.coins,r.writes.length]).toEqual([false,52,0]);
},85000);
