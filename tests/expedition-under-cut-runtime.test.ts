import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {Prop} from '../src/game/entities/props';
import {UnderCutRecords} from '../src/game/entities/under-cut-records';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import {CUT_PLAY_TICKS,CUT_RECORDINGS,CUT_WORDS,cutHasEarlyStep} from '../src/story/expedition-under-cut';
import {underCutAllows,backstageCheckpoints,underCutCheckpointFallback,underCutCrossing,underCutGateProof,underCutLinked,underCutPair} from '../src/story/expedition-under-cut-route';
import {UNDER_CUT_ROOM,UNDER_CUT_GATE,UNDER_CUT_LAYOUT as L} from '../src/world/under-cut-route';
import {UNDER_WAVES_ROOM,UNDER_WAVES_LAYOUT} from '../src/world/under-waves-route';
import {RETAKE_ROOM,RETAKE_LAYOUT} from '../src/world/retake-route';
import {CHALK_ROOM,CHALK_LAYOUT} from '../src/world/chalk-route';
import {UNDER_STAGE_ROOM} from '../src/world/under-stage-route';
import {FRAME_ROOM,FRAME_LAYOUT} from '../src/world/frame-route';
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
  const s=newSave();s.room=s.saveId=UNDER_HALL_ROOM;s.visited=[UNDER_HALL_ROOM,FRAME_ROOM,CHALK_ROOM,RETAKE_ROOM,UNDER_WAVES_ROOM];s.abilities=['double'];s.difficulty='normal';s.coins=71;s.collected=['older-item'];return s;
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
  return {hall:getRoom(UNDER_HALL_ROOM)!,frame:getRoom(FRAME_ROOM)!,chalk:getRoom(CHALK_ROOM)!,stage:getRoom(UNDER_STAGE_ROOM)!,retake:getRoom(RETAKE_ROOM)!,waves:getRoom(UNDER_WAVES_ROOM)!,cut:getRoom(UNDER_CUT_ROOM)!,drop:getRoom(UNDER_DROP_ROOM)!,roots:getRoom(FANN_ROOTS_ROOM)!};
}
function actor(p:Play):UnderCutRecords{
  const a=p.ents.find(e=>e instanceof UnderCutRecords);
  if(!(a instanceof UnderCutRecords))throw Error('missing UnderCutRecords');return a;
}
type Run=ReturnType<typeof run>;

test('Cut gates are independent exact actual Double, both reciprocal geometry and crossing coordinates, no preview leakage or forged flags',()=>{
  const n=live(),{waves,cut,chalk,retake}=n,s=slot(),flag=UNDER_CUT_GATE;
  expect([underCutPair(waves,cut),underCutPair(cut,waves),underCutPair(chalk,cut),underCutPair(cut,chalk),underCutPair(retake,cut)])
    .toEqual(['waves','waves','chalk','chalk',undefined]);
  expect([underCutLinked(cut,waves,'waves'),underCutLinked(cut,chalk,'chalk')]).toEqual([true,true]);
  expect([underCutCrossing(waves,cut,'waves','l',-1,8),underCutCrossing(cut,waves,'waves','r',150,8),
    underCutCrossing(chalk,cut,'chalk','d',74,34),underCutCrossing(cut,chalk,'chalk','u',74,-1),
    underCutCrossing(chalk,cut,'chalk','d',72,34),underCutCrossing(cut,waves,'waves','r',150,11),
    underCutCrossing(waves,cut,'waves','u',0,8)]).toEqual([true,true,true,true,false,false,false]);
  expect(underCutGateProof(cut,flag,s,[149,6])).toBe(true);
  expect(underCutGateProof(cut,flag,s,[73,0])).toBe(true);
  expect(underCutGateProof(chalk,flag,s,[73,33])).toBe(true);
  expect(underCutGateProof(waves,flag,s,[0,6])).toBe(true);
  expect(underCutGateProof(waves,flag,s,[43,0])).toBeUndefined();
  expect(previewOpenings(cut,waves,4,0)).toEqual([]);
  expect(underCutLinked(cut,{...waves,ents:waves.ents?.filter(e=>!(e.type==='gate'&&e.x===0))},'waves')).toBe(false);
  const broken={...chalk,rows:chalk.rows.map((r,y)=>y===32?r.slice(0,73)+'.'+r.slice(74):r)};
  expect(underCutLinked(cut,broken,'chalk')).toBe(false);
  expect(underCutGateProof(broken,flag,s,[73,33])).toBe(false);
  for(const bad of [1,true,'1',Infinity,NaN,-1]){
    s.abilities=[];s.flags[flag]=bad as number;
    expect([underCutAllows(s),underCutGateProof(cut,flag,s,[149,6]),underCutGateProof(cut,flag,s,[73,0]),
      underCutGateProof(chalk,flag,s,[73,33]),underCutGateProof(waves,flag,s,[0,6])]).toEqual([false,false,false,false,false]);
  }
},90000);

test('Backstage archive graph requires a rooted visited path, admits both routes without the old independent root, does not count cycles',()=>{
  const n=live(),s=slot();
  s.visited=[UNDER_HALL_ROOM,FRAME_ROOM,CHALK_ROOM,UNDER_CUT_ROOM,UNDER_WAVES_ROOM];
  const viaChalk=backstageCheckpoints(s,n);
  expect([viaChalk[FRAME_ROOM],viaChalk[CHALK_ROOM],viaChalk[UNDER_CUT_ROOM],viaChalk[UNDER_WAVES_ROOM],viaChalk[RETAKE_ROOM]])
    .toEqual([FRAME_LAYOUT.start,CHALK_LAYOUT.start,L.start,UNDER_WAVES_LAYOUT.start,undefined]);
  s.visited=[UNDER_STAGE_ROOM,RETAKE_ROOM,UNDER_WAVES_ROOM,UNDER_CUT_ROOM,CHALK_ROOM];s.bosses=['tigran'];
  const viaStage=backstageCheckpoints(s,n);
  expect([viaStage[RETAKE_ROOM],viaStage[UNDER_WAVES_ROOM],viaStage[UNDER_CUT_ROOM],viaStage[CHALK_ROOM],viaStage[FRAME_ROOM]])
    .toEqual([RETAKE_LAYOUT.start,UNDER_WAVES_LAYOUT.start,L.start,CHALK_LAYOUT.start,undefined]);
  s.visited.push(FRAME_ROOM);expect(backstageCheckpoints(s,n)[FRAME_ROOM]).toEqual(FRAME_LAYOUT.start);
  s.bosses=[];s.visited=[FRAME_ROOM,CHALK_ROOM,RETAKE_ROOM,UNDER_WAVES_ROOM,UNDER_CUT_ROOM];
  expect(Object.values(backstageCheckpoints(s,n)).every(v=>v===undefined)).toBe(true);
  s.visited=[UNDER_HALL_ROOM,FRAME_ROOM,CHALK_ROOM,UNDER_WAVES_ROOM]; // missing either Cut or Retake intermediate
  expect(backstageCheckpoints(s,n)[UNDER_WAVES_ROOM]).toBeUndefined();
  s.visited.push(UNDER_CUT_ROOM);s.abilities=[];s.flags[UNDER_CUT_GATE]=1;
  expect(backstageCheckpoints(s,n)[UNDER_CUT_ROOM]).toBeUndefined();
  expect(underCutCheckpointFallback(s,n.hall,n)).toBe(UNDER_HALL_ROOM);
},90000);

function enterFromWaves(j:Run):void{
  j.until(()=>j.p.def.id===UNDER_CUT_ROOM,400,'left');j.tick(8);j.stand(UNDER_CUT_ROOM,11);
}
function traverseRecess(j:Run,dir:'left'|'right'):void{
  j.walk(dir==='left'?104.5:100.5);
  j.climb(dir==='left'?100.5:104.5,11);
}
function cutToChalk(j:Run):void{
  j.walk(74.5);
  for(const f of [7,3])j.climb(74.5,f,18);
  j.tick(2);j.until(()=>j.p.def.id===CHALK_ROOM,90,'jump');
  j.tick(12);
}
function chalkToCut(j:Run):void{
  j.walk(74.5);j.stand(CHALK_ROOM,32);
  j.tick(2,'down','jump');j.until(()=>j.p.def.id===UNDER_CUT_ROOM,90);j.stand(UNDER_CUT_ROOM,3);
  for(const f of [7,11])j.down(UNDER_CUT_ROOM,f);
}
function downToCue(j:Run):void{
  j.walk(14.5);j.stand(UNDER_CUT_ROOM,11);
  for(const f of L.lower.treads.slice(1))j.down(UNDER_CUT_ROOM,f);
  j.walk(45.5);j.stand(UNDER_CUT_ROOM,47);
}

test('actual Waves -> Cut -> Chalk and back, no puzzle required, valid archived Stage-rooted Chalk without Frame, old room/save untouched',()=>{
  const s=slot();s.room=UNDER_WAVES_ROOM;s.bosses=['tigran'];s.visited=[UNDER_STAGE_ROOM,RETAKE_ROOM,UNDER_WAVES_ROOM];
  const j=run(s);j.stand(UNDER_WAVES_ROOM,11);enterFromWaves(j);
  expect(actor(j.p).solved).toBe(false);expect(j.p.ents.some(e=>e instanceof Prop)).toBe(false);
  j.walk(115.5);traverseRecess(j,'left');j.walk(90.5);cutToChalk(j);
  // Genuine arrival from below into the previous catch. The existing
  // upper rim remains accessible with a normal Double and no solved clue.
  j.tick(45);j.stand(CHALK_ROOM,32);
  const archive=deserialize(serialize(s));archive.room=CHALK_ROOM;
  const resumed=run(archive);resumed.stand(CHALK_ROOM,11);expect(resumed.x()).toBe(CHALK_LAYOUT.start[0]+.5);expect(resumed.writes).toHaveLength(0);
  j.climb(71.5,29,18);chalkToCut(j);
  j.walk(90.5);traverseRecess(j,'right');j.walk(135.5);j.until(()=>j.p.def.id===UNDER_WAVES_ROOM,120,'right');j.stand(UNDER_WAVES_ROOM,11);
  expect([s.saveId,s.coins,s.collected,s.flags,j.writes.length,s.visited.includes(UNDER_CUT_ROOM),s.visited.includes(CHALK_ROOM)])
    .toEqual([UNDER_HALL_ROOM,71,['older-item'],{},0,true,true]);
},200000);

test('real cold Chalk lip and Waves side gates with forged flag, safe ordinary returns, old malformed Cut archive preserves Hall and saves once',()=>{
  const s=slot();s.abilities=[];s.flags[UNDER_CUT_GATE]=1;
  const j=run(s);j.at(UNDER_WAVES_ROOM,[8,10]);j.tick(90,'left');j.stand(UNDER_WAVES_ROOM,11);
  expect(j.x()).toBeGreaterThan(1);expect(s.visited.includes(UNDER_CUT_ROOM)).toBe(false);
  j.walk(8.5);
  j.at(CHALK_ROOM,[71,28]);j.walk(74.5);j.stand(CHALK_ROOM,32);j.tick(60);j.stand(CHALK_ROOM,32);
  j.down(CHALK_ROOM,33);j.tick(45);expect(j.p.def.id).toBe(CHALK_ROOM);
  j.climb(74.5,32);j.climb(77.5,29);j.stand(CHALK_ROOM,29);
  expect(s.visited.includes(UNDER_CUT_ROOM)).toBe(false);
  const b=deserialize(serialize(s));b.room=UNDER_CUT_ROOM;b.visited.push(UNDER_CUT_ROOM);
  const r=run(b);r.stand(UNDER_HALL_ROOM,11);expect(r.writes).toHaveLength(1);
  expect([r.writes[0]!.room,r.writes[0]!.saveId,r.writes[0]!.coins,r.writes[0]!.flags])
    .toEqual([UNDER_HALL_ROOM,UNDER_HALL_ROOM,71,{[UNDER_CUT_GATE]:1}]);
},150000);

test('three real timed recordings, interruption and held Up, explicit compare/wrong/retry/correct, physical lower cue and no reward; reload resets',()=>{
  expect(CUT_RECORDINGS.map((_,i)=>cutHasEarlyStep(i))).toEqual([false,true,false]);
  const s=slot();s.room=UNDER_WAVES_ROOM;const j=run(s);j.stand(UNDER_WAVES_ROOM,11);enterFromWaves(j);
  const p=j.p,a=actor(p),said=vi.spyOn(p,'toastMsg'),light=p.light;
  j.walk(115.5);j.up();expect([a.playing,a.seen]).toEqual([0,[false,false,false]]);
  j.tick(20);expect(a.heroVisible).toBe(true);expect(a.visibleSteps).toEqual([]);
  j.tick(3,'right');j.tick(25);expect([a.playing,a.seen]).toEqual([null,[false,false,false]]);
  j.walk(115.5);j.tick(1,'up');j.tick(CUT_PLAY_TICKS+6,'up');expect([a.playing,a.seen,a.reviewing,a.choosing]).toEqual([null,[true,false,false],0,false]);
  expect(a.visibleSteps).toEqual(CUT_RECORDINGS[0].steps);
  j.tick(2);traverseRecess(j,'left');j.walk(90.5);j.up();expect(a.playing).toBe(1);
  j.until(()=>a.tick===17,25);expect([a.heroVisible,a.visibleSteps]).toEqual([false,[17]]);
  j.until(()=>a.tick===45,50);expect([a.heroVisible,a.visibleSteps]).toEqual([true,[17]]);
  j.tick(65);expect(a.seen).toEqual([true,true,false]);
  j.walk(20.5);j.up();expect(a.choosing).toBe(false);expect(said).toHaveBeenLastCalledWith(CUT_WORDS.en.need,expect.anything());
  j.walk(50.5);j.up();j.until(()=>a.tick===78,100);expect(a.heroVisible).toBe(false);expect(a.visibleSteps).toEqual(CUT_RECORDINGS[2].steps);
  j.tick(40);expect(a.seen).toEqual([true,true,true]);
  j.walk(20.5);j.up();expect(a.choosing).toBe(true);
  j.walk(50.5);j.up();expect([a.choosing,a.solved]).toEqual([false,false]);expect(said).toHaveBeenLastCalledWith(CUT_WORDS.en.wrong,expect.anything());
  j.walk(20.5);j.up();expect(a.choosing).toBe(true);
  j.walk(90.5);j.up();expect([a.choosing,a.solved]).toEqual([false,true]);
  expect(a.cueVisible(p)).toBe(false);
  downToCue(j);expect(a.cueVisible(p)).toBe(true);
  j.up();expect(said).toHaveBeenLastCalledWith(CUT_WORDS.en.cue,expect.anything());
  j.up();expect([s.coins,s.flags,s.collected,j.writes.length,p.light]).toEqual([71,{},['older-item'],0,light]);
  j.walk(14.5);for(const f of [...L.lower.treads].reverse().slice(1))j.climb(14.5,f,18);
  j.stand(UNDER_CUT_ROOM,11);
  const saved=deserialize(serialize(s));saved.room=UNDER_CUT_ROOM;
  const r=run(saved);r.stand(UNDER_CUT_ROOM,11);expect(r.x()).toBe(L.start[0]+.5);
  expect([actor(r.p).seen,actor(r.p).choosing,actor(r.p).solved,r.writes.length]).toEqual([[false,false,false],false,false,0]);
},240000);

test('Cut UI copy remains readable in all languages',()=>{
  for(const lang of ['ru','tg','en'] as const)for(const txt of Object.values(CUT_WORDS[lang])){
    expect([...txt].every(c=>c===' '||hasGlyph(c))).toBe(true);
    for(const [l,r] of [[80,360],[280,360]] as const){const f=fitToast(txt,l,r);expect(f.lines.join(' ')).toBe(txt);
      for(const line of f.lines)expect(textWidth(line)).toBeLessThanOrEqual(300);}
  }
});

test('historically won Stage real full path to Retake to Waves to Cut to Chalk, no Frame and no earlier route visit, legal archive',()=>{
  const s=slot();s.room=UNDER_STAGE_ROOM;s.bosses=['tigran'];s.visited=[UNDER_STAGE_ROOM];
  const j=run(s);j.stand(UNDER_STAGE_ROOM,11);
  j.walk(104.5);j.stand(UNDER_STAGE_ROOM,15);
  for(const f of RETAKE_LAYOUT.stageTreads.slice(1))j.down(UNDER_STAGE_ROOM,f);
  j.tick(2,'down','jump');j.until(()=>j.p.def.id===RETAKE_ROOM,90);j.stand(RETAKE_ROOM,3);
  for(const f of RETAKE_LAYOUT.entry.treads.slice(1))j.down(RETAKE_ROOM,f);
  j.walk(104.5);for(const f of RETAKE_LAYOUT.rightShaft.treads.slice(1))j.down(RETAKE_ROOM,f);
  j.walk(95.5);for(const f of RETAKE_LAYOUT.lowerShaft.treads.slice(1))j.down(RETAKE_ROOM,f);
  j.walk(104.5);j.stand(RETAKE_ROOM,47);
  j.tick(2,'down','jump');j.until(()=>j.p.def.id===UNDER_WAVES_ROOM,90);j.stand(UNDER_WAVES_ROOM,3);
  for(const f of UNDER_WAVES_LAYOUT.entry.treads.slice(1))j.down(UNDER_WAVES_ROOM,f);
  enterFromWaves(j);expect(actor(j.p).solved).toBe(false);
  j.walk(115.5);traverseRecess(j,'left');j.walk(90.5);cutToChalk(j);j.tick(45);j.stand(CHALK_ROOM,32);
  expect([s.visited.includes(FRAME_ROOM),s.visited.includes(UNDER_HALL_ROOM),s.coins,s.bosses,s.flags,j.writes.length])
    .toEqual([false,false,71,['tigran'],{},0]);
  const saved=deserialize(serialize(s));saved.room=CHALK_ROOM;
  const r=run(saved);r.stand(CHALK_ROOM,11);expect(r.x()).toBe(CHALK_LAYOUT.start[0]+.5);
  expect(r.writes).toHaveLength(0);
},200000);
