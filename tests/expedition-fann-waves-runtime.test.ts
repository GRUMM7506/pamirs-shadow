import './helpers/quiet-passages';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Input,type Action} from '../src/engine/input';
import {FannWavesTrial,FannWaveShade} from '../src/game/entities/fann-waves-trial';
import {LightBolt} from '../src/game/entities/items';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import {fannWavesCrossing,fannWavesLinked,fannWavesPair} from '../src/story/expedition-fann-waves-route';
import {FANN_WAVES_ENGRAVING,FANN_WAVES_TIMING as C,FANN_WAVES_WORDS,fannWavesEngraved} from '../src/story/expedition-fann-waves';
import {mineCheckpoints,mineCheckpoint} from '../src/story/expedition-fann-pipe-route';
import {expeditionWestGoal} from '../src/story/expedition-west-route';
import {FANN_WAVES_ROOM,FANN_WAVES_LAYOUT as L} from '../src/world/fann-waves';
import {FANN_CHAIN_ROOM} from '../src/world/fann-chain';
import {FANN_SUMP_ROOM} from '../src/world/fann-sump';
import {FANN_BUCKET_ROOM} from '../src/world/fann-bucket';
import {FANN_BELLOWS_ROOM} from '../src/world/fann-bellows';
import {getRoom} from '../src/world/world';
import {hasGlyph,wrapText,textWidth} from '../src/gfx/font';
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
  const s=newSave();s.room=FANN_CHAIN_ROOM;s.saveId='l_cave';s.visited=['l_cave','r_sogd_names',FANN_BELLOWS_ROOM,FANN_BUCKET_ROOM,FANN_CHAIN_ROOM];s.abilities=['swim','double'];s.bosses=['dark'];s.flags={'sogd_public:open':1,fann_echo_addressed:1};s.difficulty='normal';s.coins=71;s.collected=['older-item'];return s;
}
function run(s=slot(),lang:'ru'|'tg'|'en'='en'){
  const input=new Input(),game={input,settings:{lang,shake:false,vibrate:false,flashes:false},setScene:vi.fn(),
    fadeTo:(_n:number,f:()=>void)=>f()} as unknown as Game;
  const p=new Play(game,s,-1),writes:Save[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},hintOnce:()=>{},autosave:()=>writes.push(deserialize(serialize(s)))});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});p.enter();
  const x=()=>p.player.cx/TILE,feet=()=>p.player.bottom/TILE;
  const status=()=>JSON.stringify([p.def.id,x(),feet(),p.player.onGround,p.player.state,p.hp,p.player.inWater,p.player.swimming,p.player.air,p.player.cy/TILE,p.save.room,p.save.saveId]);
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
  return {p,s,writes,x,feet,status,tick,until,stand,walk,down,up,climb};
}
type Run=ReturnType<typeof run>;
const chain=FANN_CHAIN_ROOM,waves=FANN_WAVES_ROOM,sump=FANN_SUMP_ROOM;
function actor(j:Run):FannWavesTrial{
  const a=j.p.ents.find(e=>e instanceof FannWavesTrial);
  if(!(a instanceof FannWavesTrial))throw Error('missing FannWavesTrial');
  return a;
}
function descendChain(j:Run){
  j.walk(14.5);j.stand(chain,11);j.down(chain,14);
  for(const [x,f] of [[16.5,17],[14.5,20],[16.5,23],[14.5,26]] as const){j.walk(x);j.stand(chain,f);}
  j.walk(10.5);j.stand(chain,26);j.down(chain,29);
  for(const [x,f] of [[16.5,32],[14.5,35],[16.5,38],[14.5,41],[16.5,44]] as const){j.walk(x);j.stand(chain,f);}
  j.walk(22.5);j.stand(chain,44);j.down(chain,47);
  for(const [x,f] of [[16.5,50],[18.5,53],[16.5,56],[18.5,59],[16.5,62]] as const){j.walk(x);j.stand(chain,f);}
  j.walk(54.5);j.stand(chain,62);
}
function enterWaves(j:Run){
  j.until(()=>j.p.def.id===waves,120,'right');j.tick(10);j.stand(waves,11);
}
function descendArena(j:Run){
  j.walk(4.5);j.stand(waves,11);
  for(const f of [14,17,20,23,26,29])j.down(waves,f);
  j.walk(6.5);j.stand(waves,29);
}
function ascendArena(j:Run){
  j.walk(4.5);for(const f of [26,23,20,17,14,11])j.climb(4.5,f);
}
function launch(j:Run){
  const a=actor(j);j.up();expect(a.phase).toBe('warning');
  j.until(()=>a.phase==='live',C.warning+3);return a;
}
function status(j:Run,a:FannWavesTrial){
  return j.status()+' :: '+JSON.stringify([a.phase,a.round,a.clock,a.floorPhase,a.wave.map(e=>[e.cx/TILE,e.y/TILE,e.hp,e.motion,e.timer,e.dead,e.defeated])]);
}
function bank(j:Run,right:boolean){
  const target=right?18.5:12.5;
  if(j.feet()===32&&j.p.player.onGround){j.walk(right?16.5:13.5);j.climb(target,29);return;}
  if(right&&j.x()<13){j.walk(12.5);j.climb(18.5,29);}
  else if(!right&&j.x()>17){j.walk(18.5);j.climb(12.5,29);}
  else if(j.x()>13&&j.x()<18){
    j.walk(right?17.5:13.5);
    if(j.feet()===32)j.climb(target,29);
  }
}
function fightBank(j:Run,a:FannWavesTrial,right:boolean,leaveLast=false){
  const round=a.round;
  bank(j,right);
  let seenTell=false;
  for(let i=0;i<1300&&a.phase==='live'&&a.round===round;i++){
    const foes=a.wave.filter(e=>!e.dead&&(right?e.cx/TILE>=18:e.cx/TILE<13));
    const foe=foes.sort((x,y)=>Math.abs(x.cx-j.p.player.cx)-Math.abs(y.cx-j.p.player.cx))[0];
    if(!foe){j.tick(1);return seenTell;}
    if(leaveLast&&foes.length===1&&foe.hp<=2)return seenTell;
    if(j.p.hp<=0||j.p.def.id!==waves)throw Error('death '+status(j,a));
    if(j.p.player.state==='hurt'){j.tick(1);continue;}
    if(j.p.player.onGround&&j.feet()===32){bank(j,right);continue;}
    const dx=foe.cx-j.p.player.cx,dir:Action=dx>=0?'right':'left';
    if(foe.motion==='tell')seenTell=true;
    if(Math.abs(dx)>26||j.p.player.facing!==(dx>=0?1:-1)||j.x()<10){
      j.tick(1,j.x()<10?'right':dir);continue;
    }
    if(j.p.attackCd<=0){j.tick(1,'attack');j.tick(1);}else j.tick(1);
  }
  expect(a.phase!=='live'||a.round!==round||!a.wave.some(e=>!e.dead&&(right?e.cx/TILE>=18:e.cx/TILE<13)),status(j,a)).toBe(true);
  return seenTell;
}
test('real old Chain entry, actual Normal sword two rounds and exactly one engraving, replay/reentry/reload',()=>{
  const j=run(),old=JSON.parse(JSON.stringify(j.s.flags)),light=j.p.light;
  descendChain(j);enterWaves(j);descendArena(j);const a=launch(j);
  console.log('spawn',status(j,a));
  console.log('wave1left tell?',fightBank(j,a,false),status(j,a));
  console.log('wave1right tell?',fightBank(j,a,true),status(j,a));
  j.until(()=>a.phase==='live'&&a.round===1,C.warning+5);
  console.log('wave2right tell?',fightBank(j,a,true),status(j,a));
  console.log('wave2left tell?',fightBank(j,a,false),status(j,a));
  expect(a.phase).toBe('won');expect(fannWavesEngraved(j.s)).toBe(true);
  expect([j.p.hp,j.s.deaths,j.s.coins,j.s.collected,j.s.saveId,j.p.light,j.writes.length]).toEqual([5,0,71,['older-item'],'l_cave',light,1]);
  expect(j.s.flags).toEqual({...old,[FANN_WAVES_ENGRAVING]:1});
  expect(j.writes[0]?.flags[FANN_WAVES_ENGRAVING]).toBe(1);
  bank(j,false);j.walk(8.5);j.stand(waves,29);j.until(()=>a.lampDocked,100);
  expect(a.nameVisible(j.p)).toBe(true);j.up();expect(j.p.toast?.text).toBe(FANN_WAVES_WORDS.en.name);
  j.walk(6.5);j.stand(waves,29);j.up();expect(a.phase).toBe('warning');j.until(()=>a.phase==='live',C.warning+4);
  fightBank(j,a,false);fightBank(j,a,true);j.until(()=>a.phase==='live'&&a.round===1,C.warning+5);
  fightBank(j,a,true);fightBank(j,a,false);
  expect(a.phase).toBe('won');expect(j.writes).toHaveLength(1);expect(j.p.light).toBe(light);
  bank(j,false);ascendArena(j);expect(a.nameVisible(j.p)).toBe(false);
  j.until(()=>j.p.def.id===chain,120,'left');j.tick(10);j.stand(chain,62);
  j.until(()=>j.p.def.id===waves,100,'right');j.tick(10);j.stand(waves,11);
  expect(actor(j).phase).toBe('idle');expect(fannWavesEngraved(j.s)).toBe(true);expect(j.writes).toHaveLength(1);
  // Actual saved receipt, legitimate old root and visited new room,
  // independent Continue; no new checkpoint id or duplicated payout.
  const copy=deserialize(serialize(j.writes[0]!));copy.room=waves;
  const k=run(copy);k.stand(waves,11);expect(actor(k).phase).toBe('idle');expect(fannWavesEngraved(k.s)).toBe(true);
  expect(k.writes).toHaveLength(0);expect(k.s.saveId).toBe('l_cave');
});
test('actual no-kit old Chain entry, live platform warning and physical f32 catch, safe cancel and decline',()=>{
  const j=run();j.s.abilities=[];j.s.bosses=[];descendChain(j);enterWaves(j);descendArena(j);const a=actor(j);j.up();expect(a.phase).toBe('warning');
  j.until(()=>j.x()>=15.3,120,'right');j.tick(10);
  console.log('onto bridge',status(j,a));
  expect(a.lampX).toBeGreaterThan((L.lamp[0]+.5)*TILE);
  const light=vi.spyOn(j.p.lightLayer,'add');a.lights(j.p);
  expect(light).toHaveBeenCalledWith(a.lampX,a.lampY,92,'#ffcb80',.64,0,true);light.mockRestore();
  j.stand(waves,29);j.until(()=>a.floorPhase==='warning',150);expect(a.platform.active).toBe(true);
  j.until(()=>a.floorPhase==='open',100);expect(a.platform.active).toBe(false);j.until(()=>j.p.player.onGround&&j.feet()===32,75);
  const t=j.p.roomTime;j.tick(1);j.until(()=>j.x()<=6.6,160,'left','jump');j.tick(10);j.walk(6.5);j.stand(waves,29);j.up();
  expect(a.phase).toBe('idle');expect(a.platform.active).toBe(true);expect(j.p.roomTime-t).toBeLessThan(240);
  expect(j.p.ents.filter(e=>e instanceof FannWaveShade&&!e.dead)).toEqual([]);
  j.until(()=>a.lampDocked,90);expect(a.lampX).toBe((L.lamp[0]+.5)*TILE);
  expect(fannWavesEngraved(j.s)).toBe(false);expect(j.writes).toEqual([]);
  j.walk(8.5);j.stand(waves,29);expect(a.nameVisible(j.p)).toBe(false);j.up();expect(j.p.toast?.text).toBe(FANN_WAVES_WORDS.en.closed);
  ascendArena(j);j.until(()=>j.p.def.id===sump,900,'right');j.tick(12);j.stand(sump,11);
  j.tick(100,'right');j.stand(sump,11);expect(j.x()).toBeLessThan(6);
  j.until(()=>j.p.def.id===waves,100,'left');j.tick(12);j.stand(waves,11);
  j.until(()=>j.p.def.id===chain,900,'left');j.tick(12);j.stand(chain,62);
  expect([j.p.hp,j.s.coins,j.s.saveId,j.writes.length]).toEqual([5,71,'l_cave',0]);
});
test('actual final lethal LightBolt pending at hitstop, fresh grounded chain cancellation precedes award',()=>{
  const j=run();j.s.abilities=['light'];const light=j.p.light;descendChain(j);enterWaves(j);descendArena(j);const a=launch(j);
  fightBank(j,a,false);fightBank(j,a,true);
  j.until(()=>a.phase==='live'&&a.round===1,C.warning+5);
  fightBank(j,a,true);fightBank(j,a,false,true);
  const foe=a.wave.find(e=>!e.dead)!;expect(foe.hp).toBeGreaterThan(0);expect(foe.hp).toBeLessThanOrEqual(2);
  expect(a.wave.filter(e=>!e.dead)).toHaveLength(1);
  j.walk(6.5);j.stand(waves,29);j.tick(1,'right');j.tick(10);
  expect(j.p.player.facing).toBe(1);expect(Math.abs(j.x()-6.5)).toBeLessThan(.8);
  j.tick(1,'cast');expect(j.p.ents.some(e=>e instanceof LightBolt&&!e.dead)).toBe(true);
  j.until(()=>foe.dead&&foe.defeated,45);
  console.log('actual pending lethal bolt',status(j,a),j.p.hitstop);
  expect(a.phase).toBe('live');expect(j.p.hitstop).toBeGreaterThan(0);expect(j.writes).toEqual([]);
  j.tick(1,'up');j.tick(30);
  console.log('after deferred cancel',status(j,a),j.writes.length);
  expect(a.phase).toBe('idle');expect(fannWavesEngraved(j.s)).toBe(false);expect(j.writes).toEqual([]);expect(j.p.light).toBe(light-1);
});
test('exact physical ungated pairs, no forged mutual archive loop or fake receipt; both rooted paths retained',()=>{
  const w=getRoom(waves)!,c=getRoom(chain)!,s=getRoom(sump)!;
  expect(fannWavesPair(w,c)).toBe('chain');expect(fannWavesPair(w,s)).toBe('sump');
  expect(fannWavesLinked(w,c,'chain')).toBe(true);expect(fannWavesLinked(w,s,'sump')).toBe(true);
  expect(fannWavesCrossing(c,w,'chain','r',60,61)).toBe(true);expect(fannWavesCrossing(w,c,'chain','l',-1,10)).toBe(true);
  expect(fannWavesCrossing(w,s,'sump','r',90,10)).toBe(true);expect(fannWavesCrossing(s,w,'sump','l',-1,10)).toBe(true);
  expect(fannWavesCrossing(w,c,'chain','l',-1,11)).toBe(false);
  const damaged={...s,rows:s.rows.map((r,y)=>y===8?r.slice(0,1)+'#'+r.slice(2):r)};
  expect(fannWavesLinked(w,damaged,'sump')).toBe(false);
  const good=slot();good.visited.push(waves,sump);good.room=waves;
  expect(mineCheckpoints(good,getRoom)).toMatchObject({[chain]:true,[waves]:true,[sump]:true});
  expect(mineCheckpoint(good,waves,getRoom,getRoom(good.saveId))).toBe(waves);
  const other=slot();other.visited=['l_cave','r_sogd_names',FANN_BELLOWS_ROOM,sump,waves,chain];other.room=waves;
  expect(mineCheckpoints(other,getRoom)).toMatchObject({[chain]:true,[waves]:true,[sump]:true});
  const fake=slot();fake.visited=[chain,waves,sump];fake.abilities=['swim','double'];
  expect(mineCheckpoints(fake,getRoom)).toEqual({});
  const cold=slot();cold.abilities=[];cold.visited.push(waves,sump);expect(mineCheckpoints(cold,getRoom)).toEqual({});
  expect(mineCheckpoint(cold,sump,getRoom,getRoom(cold.saveId))).toBe('l_cave');
  for(const bad of [true,'1',2,-1,0,Infinity,NaN]){good.flags[FANN_WAVES_ENGRAVING]=bad as number;expect(fannWavesEngraved(good)).toBe(false);}
  good.flags[FANN_WAVES_ENGRAVING]=1;expect(fannWavesEngraved(good)).toBe(true);
  expect(fannWavesEngraved({...good,visited:[chain]})).toBe(false);
  for(const lang of ['ru','tg','en'] as const)for(const word of Object.values(FANN_WAVES_WORDS[lang])){
    expect([...word].filter(ch=>ch!==' '&&!hasGlyph(ch))).toEqual([]);
    expect(wrapText(word,170).every(line=>textWidth(line)<=170)).toBe(true);
  }
});
test('legal new Waves dry Continue, malformed no-Swim Sump correction once, actual Dash all four seams',()=>{
  const s=slot();s.room=waves;s.visited.push(waves);const j=run(s);j.stand(waves,11);
  expect(j.writes).toEqual([]);expect(j.s.saveId).toBe('l_cave');expect(j.x()).toBeCloseTo(44.5);
  expect(expeditionWestGoal(s,waves,getRoom)?.room).toBe(chain);
  const bad=slot();bad.room=sump;bad.visited.push(waves,sump);bad.abilities=[];
  const k=run(bad);expect(k.p.def.id).toBe('l_cave');expect(k.writes).toHaveLength(1);
  const d=run();d.s.abilities=['dash'];d.s.bosses=[];descendChain(d);d.walk(56.5);
  d.tick(2,'right');d.tick(1,'right','dash');expect(d.p.player.state).toBe('dash');
  d.until(()=>d.p.def.id===waves,40,'right');d.tick(30);d.stand(waves,11);
  d.walk(85.5);d.tick(2,'right');d.tick(1,'right','dash');expect(d.p.player.state).toBe('dash');
  d.until(()=>d.p.def.id===sump,40,'right');d.tick(30);d.stand(sump,11);
  d.tick(2,'left');d.tick(1,'left','dash');expect(d.p.player.state).toBe('dash');
  d.until(()=>d.p.def.id===waves,40,'left');d.tick(30);d.stand(waves,11);
  d.walk(3.5);d.tick(2,'left');d.tick(1,'left','dash');expect(d.p.player.state).toBe('dash');
  d.until(()=>d.p.def.id===chain,40,'left');d.tick(30);d.stand(chain,62);
  expect([d.p.hp,d.s.saveId,d.writes.length]).toEqual([5,'l_cave',0]);expect(fannWavesEngraved(d.s)).toBe(false);
});
test('fresh consent only, forged hit rejected, retreat/reenter resets, actual Normal death cleans enemies and no engraving',()=>{
  const j=run();j.s.abilities=[];
  descendChain(j);enterWaves(j);descendArena(j);const a=actor(j);
  j.tick(100);expect([a.phase,a.wave.length]).toEqual(['idle',0]);
  j.tick(1,'jump','up');j.tick(55);j.stand(waves,29);expect(a.phase).toBe('idle');
  j.tick(C.warning+12,'up');expect(a.phase).toBe('live');expect(a.wave).toHaveLength(2);
  const e=a.wave[0]!,hp=e.hp;expect(e.onHit(j.p,99,1,'melee')).toBe(false);expect(e.hp).toBe(hp);
  j.tick(1);j.up();expect(a.phase).toBe('idle');expect(a.wave).toEqual([]);expect(j.writes).toEqual([]);
  j.up();expect(a.phase).toBe('warning');ascendArena(j);
  expect(a.phase).toBe('idle');j.until(()=>j.p.def.id===chain,120,'left');j.tick(12);j.stand(chain,62);
  enterWaves(j);descendArena(j);const trial=launch(j);
  for(let i=0;i<2800&&j.p.deathT===0;i++){
    const dx=11.15-j.x();j.tick(1,...(Math.abs(dx)<.2?[]:[dx>0?'right' as const:'left' as const]));
  }
  expect(j.p.deathT).toBeGreaterThan(0);expect([trial.phase,trial.wave.length,trial.platform.active]).toEqual(['idle',0,true]);
  expect(j.p.ents.filter(e=>e instanceof FannWaveShade&&!e.dead)).toEqual([]);
  expect(fannWavesEngraved(j.s)).toBe(false);expect(j.s.deaths).toBe(1);expect(j.s.collected).toEqual(['older-item']);
});
test('actual old lawful Sump dry checkpoint swims via new raised western lip and returns, old air recovery intact',()=>{
  const s=slot();s.room=sump;s.visited=['l_cave','r_sogd_names',FANN_BELLOWS_ROOM,sump];
  const j=run(s);const old=JSON.parse(JSON.stringify(j.s.flags)),light=j.p.light;j.s.abilities=['swim'];
  j.stand(sump,11);expect(j.x()).toBeCloseTo(34.5);
  j.climb(31.5,10);j.climb(28.5,7);j.climb(24.5,4);
  j.until(()=>j.x()<=20.5,100,'left');j.until(()=>j.p.player.cy/TILE>=6.5,100,'down');
  j.until(()=>j.x()<=L.sumpLip[0]+.5,180,'left');
  j.until(()=>j.p.player.onGround&&!j.p.player.inWater&&j.feet()===L.sumpLip[2],80);j.stand(sump,8);
  j.walk(3.5);j.stand(sump,11);
  j.until(()=>j.p.def.id===waves,100,'left');j.tick(12);j.stand(waves,11);expect(actor(j).phase).toBe('idle');
  j.until(()=>j.p.def.id===sump,100,'right');j.tick(12);j.stand(sump,11);
  j.walk(4.5);j.climb(L.sumpLip[0]+.5,L.sumpLip[2]);j.stand(sump,8);
  j.until(()=>j.x()>=9.5,75,'right');j.until(()=>j.p.player.cy/TILE>=6.5,75,'down');
  j.until(()=>j.x()>=10.5,75,'right');
  for(let i=0;i<620&&j.p.player.air>60;i++)j.tick(1,j.p.player.cy/TILE<7.5?'down':'up');
  expect(j.p.player.air).toBeLessThanOrEqual(60);
  j.until(()=>j.p.map.at(j.p.player.cx,j.p.player.body.y+2)!==T.WATER,100,'up');
  const low=j.p.player.air;expect(low).toBeGreaterThan(0);j.until(()=>j.p.player.air===600,300,'up');
  console.log('actual old Sump new lip oxygen nadir',low);
  j.until(()=>j.p.player.cy/TILE>=6.5,75,'down');j.until(()=>j.x()>=20.5,160,'right');
  j.until(()=>j.p.map.at(j.p.player.cx,j.p.player.body.y+4)!==T.WATER,120,'up');
  j.until(()=>j.x()>=24.5,100,'right','jump');j.until(()=>j.p.player.onGround&&!j.p.player.inWater&&j.feet()===4,100);
  j.walk(34.5);j.stand(sump,11);
  expect([j.p.hp,j.s.flags,j.s.coins,j.s.collected,j.s.saveId,j.p.light,j.writes.length]).toEqual([5,old,71,['older-item'],'l_cave',light,0]);
});
