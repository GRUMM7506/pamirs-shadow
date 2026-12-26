import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import {KILN_TIMING,KilnBeetle,KilnBolt,KilnCrawler,KilnTrial} from '../src/game/entities/kiln-trial';
import {Gate} from '../src/game/entities/mech';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import {KILN_STAMP,KILN_WORDS,kilnStampKnown} from '../src/story/expedition-kiln';
import {kilnAllows,kilnCheckpointFallback,kilnCheckpointReady,kilnCrossing,kilnGateProof,kilnLinked} from '../src/story/expedition-kiln-route';
import {roomInfos,travelStops} from '../src/ui/worldmap';
import {WATER_GAUGE_ROOM,waterGaugeCheckpoint} from '../src/world/expedition-water-gauge';
import {FANN_SALT_LIFT_BRAKE} from '../src/world/fann-salt-lift';
import {KILN_GATE,KILN_LAYOUT as L,KILN_ROOM} from '../src/world/kiln-route';
import {RIM_KILN_ROAD_ROOM,RIM_KILN_ROAD_GATE} from '../src/world/kiln-rim-road-route';
import {SOGD_PUBLIC} from '../src/world/sogd-evacuation';
import {getRoom} from '../src/world/world';
import {mask} from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/ui/achievements',()=>({checkAchievements:vi.fn(),unlockAchievement:vi.fn()}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object});
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
  (globalThis as {ImageData?:unknown}).ImageData??=class{
    readonly data:Uint8ClampedArray;
    constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}
  };
});

function slot(){
  const s=newSave();
  s.room=KILN_ROOM;s.saveId='c_roof';s.coins=61;
  s.abilities=['light','swim','double'];s.bosses=['dark'];
  s.visited=['c_roof',WATER_GAUGE_ROOM,KILN_ROOM];
  s.flags={[SOGD_PUBLIC]:1,[FANN_SALT_LIFT_BRAKE]:1,'q:asht_water':2,'hint:heal':1};
  return s;
}
function run(s=slot(),lang:Lang='en'){
  const input=new Input(),game={input,settings:{lang,shake:false,vibrate:false,flashes:false},
    setScene:vi.fn(),fadeTo:(_n:number,f:()=>void)=>f()} as unknown as Game;
  const p=new Play(game,s,-1),writes:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},hintOnce:()=>{},autosave:()=>writes.push(serialize(s))});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  const tick=(n:number,...actions:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...actions));p.update();}};
  const place=(cx:number,feet=11)=>{
    p.player.place(cx*TILE-p.player.body.w/2,feet*TILE-p.player.body.h);
    p.player.body.vx=p.player.body.vy=0;tick(3);
  };
  const at=(id:string,[x,y]:readonly[number,number])=>{
    p.loadRoom(id,{x:(x+.5)*TILE-p.player.body.w/2,y:(y+1)*TILE-p.player.body.h});tick(7);
  };
  const trial=()=>{
    const actor=p.ents.find(e=>e instanceof KilnTrial);
    if(!actor)throw new Error('expected native Kiln controller');
    return actor;
  };
  const until=(ok:()=>boolean,n:number,...keys:Action[])=>{
    for(let i=0;i<n&&!ok();i++)tick(1,...keys);
    expect(ok(),p.def.id+': '+p.player.cx/TILE+'/'+p.player.bottom/TILE).toBe(true);
  };
  const up=()=>{tick(1);tick(1,'up');tick(1);};
  return {p,at,place,trial,tick,until,up,writes};
}
type Run=ReturnType<typeof run>;

function start(r:Run):KilnTrial{
  r.at(KILN_ROOM,L.gong);r.up();
  const t=r.trial();expect(t.phase).toBe('shadow');return t;
}
function hitAll(r:Run,t:KilnTrial):void{
  for(const e of t.wave)expect(e.onHit(r.p,e.hp,1,'melee')).toBe(true);
}
function secondWave(r:Run,t:KilnTrial):KilnBeetle{
  hitAll(r,t);
  r.until(()=>t.phase==='intermission',30);
  expect([t.wait,t.wave.length,t.bolts.length]).toEqual([KILN_TIMING.intermission,0,0]);
  r.tick(KILN_TIMING.intermission-1);
  expect([t.wait,t.wave.length]).toEqual([1,0]);
  r.tick(1);
  const foe=t.wave[0];
  expect(t.phase).toBe('lit');expect(foe).toBeInstanceOf(KilnBeetle);
  return foe as KilnBeetle;
}

test('only the exact dry pair and actual learned Light admit an empty-charge hero, before Bronze',()=>{
  const k=getRoom(KILN_ROOM)!,g=getRoom(WATER_GAUGE_ROOM)!;
  const r=run();
  expect(kilnLinked(k,g)).toBe(true);
  expect(kilnCrossing(g,k,'l',25)).toBe(true);expect(kilnCrossing(g,k,'r',25)).toBe(false);
  expect(kilnCrossing(k,g,'r',8)).toBe(true);expect(kilnCrossing(k,g,'r',11)).toBe(false);
  expect(roomInfos().get(KILN_ROOM)?.doors.map(d=>d.to)).toEqual([RIM_KILN_ROAD_ROOM,WATER_GAUGE_ROOM]);
  expect(travelStops([KILN_ROOM]).some(x=>x.id===KILN_ROOM)).toBe(false);
  expect(k.rows[0]?.slice(13,17)).toBe('....');
  const bad={...g,rows:[...g.rows]};
  bad.rows[24]='#'+bad.rows[24]!.slice(1);
  expect(kilnLinked(k,bad)).toBe(false);
  expect(kilnGateProof(bad,KILN_GATE,r.p.save,[0,23])).toBe(false);
  expect(kilnGateProof(g,KILN_GATE,r.p.save,[0,22])).toBeUndefined();

  r.at(WATER_GAUGE_ROOM,[5,27]);
  r.p.save.flags[KILN_GATE]=1;r.p.save.abilities=['swim','double'];r.p.lighting=true;
  expect(kilnAllows(r.p.save)).toBe(false);
  const gate=r.p.ents.find(e=>e instanceof Gate&&e.flag===KILN_GATE) as Gate;
  expect(gate).toBeInstanceOf(Gate);expect(gate.isOpen(r.p)).toBe(false);
  r.tick(70,'left');expect(r.p.def.id).toBe(WATER_GAUGE_ROOM);
  r.p.save.abilities.push('light');r.p.light=0;
  expect(gate.isOpen(r.p)).toBe(true);
  r.until(()=>r.p.def.id===KILN_ROOM,75,'left');r.tick(32);
  const roof=r.p.ents.find(e=>e instanceof Gate&&e.flag===RIM_KILN_ROAD_GATE) as Gate;expect(roof).toBeInstanceOf(Gate);expect(roof.isOpen(r.p)).toBe(false);expect(roof.solid.active).toBe(true);
  expect([r.p.hp,r.p.light,r.p.player.inWater,r.trial().phase]).toEqual([5,0,false,'idle']);
  r.until(()=>r.p.def.id===WATER_GAUGE_ROOM,100,'right');
  expect([r.p.hp,r.p.save.bosses,r.p.save.flags[KILN_STAMP]]).toEqual([5,['dark'],undefined]);
},85000);

test('actual Continue verifies a safe dry start, route kit and prior visits, with no wave replay',()=>{
  const k=getRoom(KILN_ROOM),g=getRoom(WATER_GAUGE_ROOM),s=slot();
  expect(waterGaugeCheckpoint(s)).toBe(WATER_GAUGE_ROOM);
  expect(kilnCheckpointReady(s,k,g)).toBe(true);
  for(const changed of [{...s,abilities:['swim','double'] as typeof s.abilities},
    {...s,visited:[WATER_GAUGE_ROOM]},{...s,bosses:[]},{...s,flags:{}}]){
    expect(kilnCheckpointReady(changed,k,g)).toBe(false);
  }
  expect(kilnCheckpointFallback({...s,visited:[WATER_GAUGE_ROOM]})).toBe(WATER_GAUGE_ROOM);
  const r=run(deserialize(serialize(s)));r.p.enter();r.tick(9);
  expect([r.p.def.id,r.p.player.cx/TILE,r.p.player.bottom/TILE,r.p.player.onGround,r.trial().phase])
    .toEqual([KILN_ROOM,L.start[0]+.5,11,true,'idle']);
  expect(r.p.map.raw(13,0)).toBe(T.EMPTY);
  const roof=r.p.ents.find(e=>e instanceof Gate&&e.flag===RIM_KILN_ROAD_GATE) as Gate;expect(roof).toBeInstanceOf(Gate);expect(roof.isOpen(r.p)).toBe(false);expect(roof.solid.active).toBe(true);
},85000);

test('only a new grounded Up starts two actual nonfarmable Crawlers; cancellation and lower retreat clean up',()=>{
  const r=run();r.at(KILN_ROOM,L.gong);
  r.tick(100);expect([r.trial().phase,r.trial().wave.length]).toEqual(['idle',0]);
  r.tick(1,'jump');r.tick(4);r.tick(1,'up');r.tick(45);
  expect(r.trial().phase).toBe('idle');
  r.up();
  const t=r.trial(),foes=[...t.wave];
  expect([t.phase,foes.length]).toEqual(['shadow',2]);
  expect(foes.every(e=>e instanceof KilnCrawler&&e.challengeOnly&&e.hp===3&&e.touchDamage===0)).toBe(true);
  r.place(L.cancel[0]+.5);r.up();
  expect([t.phase,t.wave.length,r.writes.length,r.p.save.coins]).toEqual(['idle',0,0,61]);
  expect(foes.every(e=>e.dead&&e.hp>0&&e.touchDamage===0)).toBe(true);

  r.place(L.gong[0]+.5);r.up();expect(t.phase).toBe('shadow');
  r.place(37.5);expect(r.p.map.get(37,11)).toBe(T.ONEWAY);
  r.tick(1,'down','jump');
  r.until(()=>r.p.player.bottom>12*TILE,30);
  expect([t.phase,t.wave.length,kilnStampKnown(r.p.save)]).toEqual(['idle',0,false]);
},85000);

test('real crawler wind-up serializes and a timed jump can evade the enabled dash',()=>{
  const r=run(),t=start(r);
  r.place(35.5);
  r.until(()=>t.wave.some(e=>e.state===1),60);
  const e=t.wave.find(e=>e.state===1)!;
  expect(e.windup).toBe(KILN_TIMING.crawlTell);
  for(let i=0;i<22;i++){
    expect(t.wave.filter(a=>a.state===1||a.state===2)).toHaveLength(1);
    expect(e.touchDamage).toBe(0);r.tick(1);
  }
  expect(r.p.hp).toBe(5);
  r.tick(10,'jump');
  expect([e.state,e.touchDamage,r.p.hp]).toEqual([2,1,5]);
  expect(r.p.player.bottom).toBeLessThan(11*TILE-9);
},85000);

test('the second wave is independently lit and fires just one low bounded real Shot after its full tell',()=>{
  const r=run(),t=start(r),e=secondWave(r,t);
  r.place(54.5);
  r.until(()=>e.state===1,65);
  expect([e.windup,t.bolts.length]).toEqual([KILN_TIMING.boltTell,0]);
  r.tick(KILN_TIMING.boltTell-1);expect(t.bolts).toHaveLength(0);
  r.tick(1);
  const bolt=t.bolts[0]!;
  expect([t.bolts.length,bolt instanceof KilnBolt,bolt.cy,bolt.vy,Math.abs(bolt.vx)])
    .toEqual([1,true,11*TILE-8,0,2.05]);
  r.tick(24,'jump');expect(r.p.hp).toBe(5);
  r.place(L.cancel[0]+.5);r.up();
  expect([t.phase,t.bolts.length,bolt.dead,bolt.touchDamage,r.writes.length]).toEqual(['idle',0,true,0,0]);

  // Identical position and enemy: staying on the floor takes exactly one
  // actual native collision, unlike the jump above.
  const standing=run(),attempt=start(standing);
  secondWave(standing,attempt);standing.place(54.5);
  standing.until(()=>standing.p.hp===4,110);
  expect(attempt.bolts[0]?.dead).toBe(true);
},85000);

test('native sword defeats both packs; earned stamp only records after deliberate dry Up, once, with no loot',()=>{
  const r=run(slot(),'tg'),t=start(r),original={...r.p.save.flags},initialLight=r.p.light;
  function defeat(e:(typeof t.wave)[number]){
    for(let i=0;i<7&&!e.dead;i++){
      const dir=e.cx/TILE>33?-1:1;
      r.place(e.cx/TILE-dir*1.18);r.p.player.facing=dir;
      r.tick(1,'attack');r.tick(24);
    }
    expect([e.dead,e.hp<=0]).toEqual([true,true]);
  }

  [...t.wave].forEach(defeat);
  r.until(()=>t.phase==='lit',130);
  [...t.wave].forEach(defeat);
  r.until(()=>t.phase==='earned',30);
  expect([t.bolts.length,r.writes.length,kilnStampKnown(r.p.save),r.p.save.coins,r.p.light])
    .toEqual([0,0,false,61,initialLight]);
  r.place(L.stamp[0]+.5);r.tick(20);
  expect(r.p.save.flags).toEqual(original);
  r.up();expect([r.writes.length,kilnStampKnown(r.p.save),r.p.toast?.text]).toEqual([1,true,KILN_WORDS.tg.read]);
  expect(r.p.save.flags).toEqual({...original,[KILN_STAMP]:1});
  r.up();expect(r.writes).toHaveLength(1);
  const restored=run(deserialize(r.writes[0]!));
  restored.p.enter();restored.tick(8);expect(restored.trial().phase).toBe('idle');
  expect([restored.trial().wave.length,kilnStampKnown(restored.p.save),restored.p.save.coins]).toEqual([0,true,61]);
},85000);

test('positive/nonfinite despawn, cancel on final hit and actual death do not issue a stamp',()=>{
  for(const hp of [2,-Infinity,NaN]){
    const r=run(),t=start(r);
    t.wave[0]!.dead=true;t.wave[0]!.hp=hp;
    r.tick(2);expect([t.phase,t.wave.length,r.writes.length,kilnStampKnown(r.p.save)]).toEqual(['idle',0,0,false]);
  }

  const r=run(),t=start(r),e=secondWave(r,t);
  r.place(54.5);r.until(()=>t.bolts.length===1,75);
  const bolt=t.bolts[0]!;
  r.place(L.cancel[0]+.5);expect(e.onHit(r.p,e.hp,1,'melee')).toBe(true);
  // The combat loop has accepted this last native hit; the controller sees this same frame.
  r.p.input.feed(mask('up'));t.update(r.p);
  expect([t.phase,t.wave.length,bolt.dead,bolt.touchDamage,kilnStampKnown(r.p.save),r.writes.length])
    .toEqual(['idle',0,true,0,false,0]);

  const d=run(),dt=start(d);secondWave(d,dt);
  d.place(54.5);d.until(()=>dt.bolts.length===1,75);
  const db=dt.bolts[0]!;
  d.p.damage(20,d.p.player.cx,true);
  expect([d.p.deathT>0,d.p.save.deaths,dt.phase,db.dead,db.touchDamage,kilnStampKnown(d.p.save)])
    .toEqual([true,1,'idle',true,0,false]);

  // An earlier genuine victory cannot mint the stamp by reloading before its read.
  const reload=run(),rt=start(reload);secondWave(reload,rt);hitAll(reload,rt);
  reload.until(()=>rt.phase==='earned',30);reload.at(KILN_ROOM,L.stamp);reload.up();
  expect([reload.trial().phase,reload.writes.length,kilnStampKnown(reload.p.save)]).toEqual(['idle',0,false]);
},85000);
