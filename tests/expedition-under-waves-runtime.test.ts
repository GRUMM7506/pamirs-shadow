import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {Prop} from '../src/game/entities/props';
import {UnderWavesTrial,UnderWavesShadow} from '../src/game/entities/under-waves-trial';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import {UNDER_WAVES_COMPLETED,UNDER_WAVES_TIMING as C,UNDER_WAVES_WORDS,underWavesCompleted} from '../src/story/expedition-under-waves';
import {underWavesAllows,underWavesCheckpoint,underWavesCheckpointFallback,underWavesCrossing,underWavesGateProof,underWavesLinked,underWavesPair} from '../src/story/expedition-under-waves-route';
import {UNDER_WAVES_ROOM,UNDER_WAVES_GATE,UNDER_WAVES_LAYOUT as L} from '../src/world/under-waves-route';
import {RETAKE_ROOM} from '../src/world/retake-route';
import {CHALK_ROOM} from '../src/world/chalk-route';
import {UNDER_STAGE_ROOM} from '../src/world/under-stage-route';
import {underStageWon} from '../src/story/expedition-under-stage';
import {FRAME_ROOM} from '../src/world/frame-route';
import {UNDER_HALL_ROOM} from '../src/world/under-hall-route';
import {UNDER_DROP_ROOM} from '../src/world/under-drop-route';
import {FANN_ROOTS_ROOM} from '../src/world/fann-roots';
import {previewOpenings} from '../src/world/preview-passages';
import {getRoom} from '../src/world/world';
import {hasGlyph,textWidth} from '../src/gfx/font';
import {fitToast} from '../src/ui/toastfit';
import {mask} from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/ui/achievements',()=>({unlockAchievement:vi.fn(),checkAchievements:vi.fn()}));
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
type Save=ReturnType<typeof newSave>;
function slot():Save{
  const s=newSave();s.room=s.saveId=UNDER_HALL_ROOM;s.visited=[UNDER_HALL_ROOM,FRAME_ROOM,CHALK_ROOM,RETAKE_ROOM];s.abilities=['double'];s.difficulty='normal';s.coins=71;s.collected=['older-item'];return s;
}
function run(s=slot(),lang:'ru'|'tg'|'en'='en'){
  const input=new Input(),game={input,settings:{lang,shake:false,vibrate:false,flashes:false},setScene:vi.fn(),
    fadeTo:(_n:number,f:()=>void)=>f()} as unknown as Game;
  const p=new Play(game,s,-1),writes:Save[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},hintOnce:()=>{},autosave:()=>writes.push(deserialize(serialize(s)))});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});p.enter();
  const x=()=>p.player.cx/TILE,feet=()=>p.player.bottom/TILE;
  const status=()=>JSON.stringify([p.def.id,x(),feet(),p.player.onGround,p.player.state,p.hp,p.save.room,p.save.saveId]);
  const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...keys));p.update();}};
  const until=(ok:()=>boolean,n:number,...keys:Action[])=>{
    for(let i=0;i<n&&!ok();i++)tick(1,...keys);
    expect(ok(),status()).toBe(true);
  };
  const stand=(room:string,f:number)=>{
    until(()=>p.player.onGround&&feet()===f,90);
    expect([p.def.id,p.hp,p.player.inWater,p.map.solidRect(p.player.x,p.player.y,p.player.body.w,p.player.body.h)],status())
      .toEqual([room,5,false,false]);
  };
  const walk=(target:number,tol=.2)=>{
    const start=p.def.id;
    for(let i=0;i<55;i++){
      const d=target-x();if(Math.abs(d)<=tol&&Math.abs(p.player.body.vx)<.72)return;
      if(Math.abs(d)<=tol){tick(8);continue;}
      const prev=status();tick(Math.max(1,Math.min(70,Math.floor((Math.abs(d)-tol)*6))),d>0?'right':'left');tick(9);
      if(p.def.id!==start)throw Error('walk room changed '+target+' '+prev+' => '+status()+' deaths='+p.save.deaths);
    }
    throw Error('walk '+target+' '+status());
  };
  const place=(px:number,f:number)=>{p.player.body.vx=p.player.body.vy=0;p.player.place(px*TILE-p.player.body.w/2,f*TILE-p.player.body.h);tick(4);};
  const at=(room:string,[px,py]:readonly[number,number])=>{p.loadRoom(room,{x:(px+.5)*TILE-p.player.body.w/2,y:(py+1)*TILE-p.player.body.h});tick(8);};
  const down=(room:string,f:number)=>{tick(2,'down','jump');tick(25);stand(room,f);};
  const up=()=>{tick(1);tick(1,'up');tick(1);};
  const climb=(target:number,f:number,doubleAt=0)=>{
    tick(2);const close=()=>Math.abs(x()-target)<.21;
    for(let i=0;i<95;i++){
      if(i>0&&p.player.onGround&&feet()===f&&close()){tick(8);return;}
      const keys:Action[]=close()?[]:[x()<target?'right':'left'];
      if(doubleAt?i<doubleAt-1||(i>=doubleAt&&i<doubleAt+19):i<24)keys.push('jump');
      tick(1,...keys);
    }
    expect([feet(),Math.round(x())],status()).toEqual([f,Math.round(target)]);
  };
  return {p,s,writes,x,feet,status,tick,until,stand,walk,place,at,down,up,climb};
}
function live(){
  return {hall:getRoom(UNDER_HALL_ROOM)!,frame:getRoom(FRAME_ROOM)!,chalk:getRoom(CHALK_ROOM)!,stage:getRoom(UNDER_STAGE_ROOM)!,retake:getRoom(RETAKE_ROOM)!,waves:getRoom(UNDER_WAVES_ROOM)!,drop:getRoom(UNDER_DROP_ROOM)!,roots:getRoom(FANN_ROOTS_ROOM)!};
}
function actor(p:Play):UnderWavesTrial{
  const a=p.ents.find(e=>e instanceof UnderWavesTrial);
  if(!(a instanceof UnderWavesTrial))throw Error('missing UnderWavesTrial');return a;
}

type Run=ReturnType<typeof run>;
function launch(j:Run):UnderWavesTrial{
  j.at(UNDER_WAVES_ROOM,L.clapper);j.stand(UNDER_WAVES_ROOM,31);const t=actor(j.p);
  expect(j.p.ents.some(e=>e instanceof Prop)).toBe(false);
  j.up();expect(t.phase).toBe('warning');j.until(()=>t.phase==='live',C.warning+4);return t;
}
function fight(j:Run,t:UnderWavesTrial,round:0|1|2):void{
  expect([t.phase,t.round,t.wave.length]).toEqual(['live',round,round+1]);
  expect(t.wave.every(e=>e instanceof UnderWavesShadow&&e.challengeOnly&&e.hp===3&&e.touchDamage===0)).toBe(true);
  // All damage is actual sword hitbox vs the moving native Enemy.
  // Tactical moves and attacks are ordinary input, never e.onHit or HP edits.
  if(j.x()<39.25)j.until(()=>j.x()>=39.25,65,'right');j.tick(2);
  let attackWait=0;
  for(let i=0;i<1200&&t.phase==='live'&&t.round===round;i++){
    attackWait=Math.max(0,attackWait-1);
    const foe=t.wave.filter(e=>!e.dead).sort((a,b)=>Math.abs(a.cx-j.p.player.cx)-Math.abs(b.cx-j.p.player.cx))[0];
    if(!foe){j.tick(1);continue;}
    const dx=foe.cx-j.p.player.cx,dir=dx>0?'right':'left';
    // Keep a sword's reach and use fresh attacks rather than held repeats.
    if(Math.abs(dx)>30||j.p.player.facing!==(dx>0?1:-1)){j.tick(1,dir);continue;}
    if(Math.abs(dx)<8){
      j.tick(1,dx>0&&j.x()>38.7?'left':'right');continue;
    }
    if(attackWait===0){j.tick(1,'attack');attackWait=18;}else j.tick(1);
    if(j.p.hp<=0||j.p.def.id!==UNDER_WAVES_ROOM)throw Error('death in wave '+round+' '+j.status());
  }
  expect(t.phase!=='live'||t.round!==round,j.status()+' '+JSON.stringify(t.wave.map(e=>[e.hp,e.motion,e.cx]))).toBe(true);
}

test('strict independent Double gate both exact mouths and old archive, no stage or prior trace proof; exact receipt',()=>{
  const n=live(),{retake,waves,stage}=n,s=slot();s.visited.push(UNDER_WAVES_ROOM);
  expect([underWavesPair(retake,waves),underWavesPair(waves,retake),underWavesPair(waves,stage),underWavesLinked(retake,waves)])
    .toEqual([true,true,false,true]);
  expect([underWavesCrossing(retake,waves,'d',104,51),underWavesCrossing(waves,retake,'u',44,-1),
    underWavesCrossing(waves,retake,'l',44,0),underWavesCrossing(retake,waves,'d',107,51)]).toEqual([true,true,false,false]);
  s.abilities=[];
  for(const bad of [1,true,'1',Infinity,NaN,-1]){
    s.flags['ab:double']=bad as number;
    expect([underWavesAllows(s),underWavesGateProof(retake,UNDER_WAVES_GATE,s,[103,50]),
      underWavesGateProof(waves,UNDER_WAVES_GATE,s,[43,0]),underWavesCheckpoint(s,waves,n)]).toEqual([false,false,false,undefined]);
  }
  s.abilities=['double'];
  expect([underWavesAllows(s),underWavesCheckpoint(s,waves,n),underStageWon(s)]).toEqual([true,L.start,false]);
  expect(underWavesGateProof(retake,UNDER_WAVES_GATE,s,[0,23])).toBeUndefined();
  expect(underWavesLinked(retake,{...waves,ents:waves.ents?.filter(e=>e.type!=='gate')})).toBe(false);
  expect(underWavesCheckpoint({...s,visited:[RETAKE_ROOM,UNDER_WAVES_ROOM]},waves,n)).toBeUndefined();
  const old={...s,bosses:['tigran'],visited:[UNDER_STAGE_ROOM,RETAKE_ROOM,UNDER_WAVES_ROOM]};
  expect(underWavesCheckpoint(old,waves,n)).toEqual(L.start);
  expect(underWavesCheckpointFallback(s,n.hall,n)).toBe(UNDER_HALL_ROOM);
  for(const bad of [true,'1',2,NaN,Infinity,0,-1]){
    s.flags[UNDER_WAVES_COMPLETED]=bad as number;expect(underWavesCompleted(s)).toBe(false);
  }
  s.flags[UNDER_WAVES_COMPLETED]=1;expect(underWavesCompleted(s)).toBe(true);
  expect(underWavesCompleted({...s,visited:[]})).toBe(false);
  expect(underWavesCompleted({...s,visited:UNDER_WAVES_ROOM as unknown as string[]})).toBe(false);
  expect(previewOpenings(retake,waves,3,3)).toEqual([]);
},85000);

test('genuine new seam gate blocks a forged flag, actual down ingress and full ordinary ladder + Double return, archival dry address',()=>{
  const s=slot();s.abilities=[];s.flags['ab:double']=1;const j=run(s),p=j.p;
  j.at(RETAKE_ROOM,[108,46]);j.walk(104.5);j.stand(RETAKE_ROOM,47);
  j.down(RETAKE_ROOM,50);j.tick(60);expect(p.def.id).toBe(RETAKE_ROOM);expect(s.visited.includes(UNDER_WAVES_ROOM)).toBe(false);
  j.climb(104.5,47);s.abilities=['double'];j.tick(35);j.tick(2,'down','jump');
  j.until(()=>p.def.id===UNDER_WAVES_ROOM,90);j.stand(UNDER_WAVES_ROOM,3);
  for(const f of L.entry.treads.slice(1))j.down(UNDER_WAVES_ROOM,f);
  j.walk(32.5);for(const f of L.stairs.treads.slice(1))j.down(UNDER_WAVES_ROOM,f);
  j.walk(36.5);j.stand(UNDER_WAVES_ROOM,31);j.tick(50);expect(actor(p).phase).toBe('idle');
  j.walk(32.5);for(const f of [...L.stairs.treads].reverse().slice(1))j.climb(32.5,f);
  j.walk(44.5);j.climb(44.5,7,18);j.climb(44.5,3,18);
  j.tick(2);j.until(()=>p.def.id===RETAKE_ROOM,90,'jump');j.tick(10);j.stand(RETAKE_ROOM,47);
  expect([s.room,s.saveId,s.coins,s.collected,s.flags,j.writes.length]).toEqual([UNDER_HALL_ROOM,UNDER_HALL_ROOM,71,['older-item'],{'ab:double':1},0]);
  const archived=deserialize(serialize(s));archived.room=UNDER_WAVES_ROOM;
  const a=run(archived);a.tick(8);a.stand(UNDER_WAVES_ROOM,11);expect(a.x()).toBe(40.5);expect(actor(a.p).phase).toBe('idle');
  const bad=deserialize(serialize(archived));bad.abilities=[];
  const b=run(bad);b.tick(8);b.stand(UNDER_HALL_ROOM,11);expect(b.x()).toBe(20.5);
  expect(b.writes).toHaveLength(1);
  expect([b.writes[0]!.room,b.writes[0]!.saveId,b.writes[0]!.coins,b.writes[0]!.flags])
    .toEqual([UNDER_HALL_ROOM,UNDER_HALL_ROOM,71,{'ab:double':1}]);
  const oldRetake=deserialize(serialize(s));oldRetake.room=RETAKE_ROOM;oldRetake.abilities=[];
  const r=run(oldRetake);r.stand(UNDER_HALL_ROOM,11);expect(r.writes).toHaveLength(1);
  expect([r.writes[0]!.room,r.writes[0]!.saveId,underWavesCompleted(r.writes[0]!),r.writes[0]!.coins])
    .toEqual([UNDER_HALL_ROOM,UNDER_HALL_ROOM,false,71]);
},120000);

test('voluntary fresh Up, native actual takeoff delayed replay and clapper/side retreat cancel, no idle damage',()=>{
  const j=run(),p=j.p;j.at(UNDER_WAVES_ROOM,L.clapper);const t=actor(p),said=vi.spyOn(p,'toastMsg');
  j.tick(90);expect([t.phase,p.hp,t.wave.length]).toEqual(['idle',5,0]);
  j.tick(1,'jump');j.tick(5);j.tick(1,'up');j.tick(45);expect(t.phase).toBe('idle');
  j.tick(1);j.tick(1,'up');expect(t.phase).toBe('warning');expect(t.wave).toHaveLength(0);
  j.tick(20,'up');expect(t.phase).toBe('warning'); // held Up doesn't cancel
  j.until(()=>t.phase==='live',C.warning);const enemy=t.wave[0]!;
  j.tick(100);expect([p.hp,enemy.touchDamage,t.phase]).toEqual([5,0,'live']);
  j.until(()=>j.x()>=39.25,65,'right');j.tick(2);j.stand(UNDER_WAVES_ROOM,31);j.tick(1,'jump');
  expect(t.recordedJumps).toBe(1);expect(enemy.pending).toBeDefined();
  const due=enemy.pending!.due;
  expect(due-t.clock).toBe(C.replay[0]-1);
  // No second takeoff yet, no movement fabricated from the Up or jump key alone.
  j.tick(4,'jump');expect([t.recordedJumps,enemy.replayed,enemy.touchDamage]).toEqual([1,0,0]);
  j.until(()=>t.clock===due-1,80);expect(enemy.replayed).toBe(0);
  j.tick(1);expect([enemy.replayed,enemy.motion,enemy.pending]).toEqual([1,'replay',undefined]);
  expect(enemy.vy).toBeLessThan(0);expect(enemy.y+enemy.h).toBeLessThan(31*TILE);
  j.walk(36.5);j.stand(UNDER_WAVES_ROOM,31);j.up();
  expect([t.phase,t.wave.length,enemy.dead,enemy.touchDamage,j.writes.length,underWavesCompleted(p.save)]).toEqual(['idle',0,true,0,0,false]);
  expect(said).toHaveBeenLastCalledWith(UNDER_WAVES_WORDS.en.abort,expect.anything());
  j.up();j.until(()=>t.phase==='live',C.warning+4);const e=t.wave[0]!;
  j.walk(32.5);expect([t.phase,e.dead,e.touchDamage,j.writes.length]).toEqual(['idle',true,0,0]);
},85000);

test('native actual collision damage in warned lunge, real death clears all and reload stays idle',()=>{
  const j=run(),t=launch(j),p=j.p,e=t.wave[0]!;
  j.until(()=>j.x()>=39.25,65,'right');j.tick(2);j.until(()=>e.motion==='tell',75);
  expect(e.touchDamage).toBe(0);
  j.until(()=>p.hp===4,100);
  expect(e.motion).toBe('lunge');
  // Actual native collision with the final heart, not a direct death call.
  j.place(40.5,31);j.tick(20);p.hp=1;p.player.invuln=0;
  j.until(()=>p.deathT>0,350);
  expect([p.save.deaths,t.phase,t.wave.length,e.dead,e.touchDamage,underWavesCompleted(p.save),j.writes.length]).toEqual([1,'idle',0,true,0,false,0]);
  const next=run(deserialize(serialize(p.save)));next.at(UNDER_WAVES_ROOM,L.clapper);expect(actor(next.p).phase).toBe('idle');
},85000);

test('all three real waves defeated with ordinary sword input, only Double, exact once receipt and no combat farming',()=>{
  const j=run(),t=launch(j),p=j.p,s=j.s;p.light=0;const before={...s.flags},light=p.light;
  for(const r of [0,1,2] as const){
    fight(j,t,r);if(r<2)j.until(()=>t.phase==='live'&&t.round===r+1,C.warning+40);
    expect(p.hp).toBeGreaterThan(0);
  }
  expect([t.phase,t.wave.length,underWavesCompleted(s),j.writes.length,s.coins,p.light,s.collected,underStageWon(s)])
    .toEqual(['idle',0,true,1,71,light,['older-item'],false]);
  expect(s.flags).toEqual({...before,[UNDER_WAVES_COMPLETED]:1});
  const saved=deserialize(serialize(s));saved.room=UNDER_WAVES_ROOM;
  const restored=run(saved);restored.stand(UNDER_WAVES_ROOM,11);expect(actor(restored.p).phase).toBe('idle');
  expect(underWavesCompleted(saved)).toBe(true);
  // Actual repeat of the completed show is still voluntary and cannot award again.
  const repeat=launch(restored);restored.p.light=0;const repeatLight=restored.p.light;
  for(const r of [0,1,2] as const){
    fight(restored,repeat,r);if(r<2)restored.until(()=>repeat.phase==='live'&&repeat.round===r+1,C.warning+40);
  }
  expect([j.writes.length,restored.writes.length,saved.flags,saved.coins,restored.p.light])
    .toEqual([1,0,{...before,[UNDER_WAVES_COMPLETED]:1},71,repeatLight]);
},120000);

test('bad despawn never records and all localized words fit native HUD',()=>{
  const j=run(),t=launch(j);
  for(const fake of [NaN,0,-1]){
    const e=t.wave[0]!;e.dead=true;e.hp=fake;j.tick(3);
    expect([t.phase,t.wave.length,j.writes.length,underWavesCompleted(j.s)]).toEqual(['idle',0,0,false]);
    if(fake!==-1){j.up();j.until(()=>t.phase==='live',C.warning+4);}
  }
  for(const words of Object.values(UNDER_WAVES_WORDS))for(const word of Object.values(words)){
    for(const ch of word)expect(ch===' '||hasGlyph(ch),ch).toBe(true);
    for(const [l,r] of [[80,360],[280,360]] as const){const f=fitToast(word,l,r);expect(f.lines.join(' ')).toBe(word);
      for(const line of f.lines)expect(textWidth(line)).toBeLessThanOrEqual(300);}
  }
},85000);
