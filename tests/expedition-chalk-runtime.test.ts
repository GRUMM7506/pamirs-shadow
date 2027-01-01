import './helpers/quiet-passages';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {ChalkEcho} from '../src/game/entities/chalk-echo';
import {Gate} from '../src/game/entities/mech';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import {chalkAllows,chalkCheckpoint,chalkCheckpointFallback,chalkCrossing,chalkGateProof,chalkLinked,chalkPair} from '../src/story/expedition-chalk-route';
import {CHALK_CUE as C,CHALK_WORDS} from '../src/story/expedition-chalk';
import {frameCheckpoint,frameGateProof} from '../src/story/expedition-frame-route';
import {underStageWon} from '../src/story/expedition-under-stage';
import {CHALK_ROOM,CHALK_GATE,CHALK_LAYOUT as L} from '../src/world/chalk-route';
import {FRAME_ROOM} from '../src/world/frame-route';
import {UNDER_HALL_ROOM,UNDER_HALL_PURSE} from '../src/world/under-hall-route';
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
  const s=newSave();s.room=s.saveId=UNDER_HALL_ROOM;s.visited=[UNDER_HALL_ROOM,FRAME_ROOM];s.coins=71;s.collected=['older-item'];return s;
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
    for(let i=0;i<55;i++){
      const d=target-x();if(Math.abs(d)<=tol&&Math.abs(p.player.body.vx)<.72)return;
      if(Math.abs(d)<=tol){tick(8);continue;}
      tick(Math.max(1,Math.min(70,Math.floor((Math.abs(d)-tol)*6))),d>0?'right':'left');tick(9);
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
  return {hall:getRoom(UNDER_HALL_ROOM)!,frame:getRoom(FRAME_ROOM)!,chalk:getRoom(CHALK_ROOM)!,drop:getRoom(UNDER_DROP_ROOM)!,roots:getRoom(FANN_ROOTS_ROOM)!};
}
function actor(p:Play):ChalkEcho{
  const a=p.ents.find(e=>e instanceof ChalkEcho);
  if(!(a instanceof ChalkEcho))throw Error('missing ChalkEcho');return a;
}

test('strict authentic Double, actual pair and opaque secret previews; prior Hall/Frame guards unaffected',()=>{
  const {hall,frame,chalk,drop,roots}=live(),s=slot();s.visited.push(CHALK_ROOM);
  expect([chalkPair(frame,chalk),chalkPair(chalk,frame),chalkPair(hall,chalk),chalkLinked(frame,chalk)]).toEqual([true,true,false,true]);
  expect([chalkCrossing(frame,chalk,'r',90,25),chalkCrossing(chalk,frame,'l',-1,8),
    chalkCrossing(frame,chalk,'l',90,25),chalkCrossing(frame,chalk,'r',90,28),chalkCrossing(chalk,frame,'l',-1,11)]).toEqual([true,true,false,false,false]);
  for(const fake of [1,true,'1',Infinity,NaN,-1]){
    s.flags['ab:double']=fake as number;
    expect([chalkAllows(s),chalkGateProof(frame,CHALK_GATE,s,[89,23]),chalkGateProof(chalk,CHALK_GATE,s,[0,6])]).toEqual([false,false,false]);
    expect(chalkCheckpoint(s,hall,frame,chalk,drop,roots)).toBeUndefined();
  }
  s.abilities='double' as unknown as Save['abilities'];expect(chalkAllows(s)).toBe(false);
  s.abilities=['double'];expect(chalkAllows(s)).toBe(true);
  expect(chalkCheckpoint(s,hall,frame,chalk,drop,roots)).toEqual(L.start);
  expect(chalkGateProof(frame,CHALK_GATE,s,[73,0])).toBeUndefined();
  expect(frameGateProof(frame,CHALK_GATE,s,[73,0])).toBe(true);
  expect(chalkGateProof(chalk,CHALK_GATE,s,[0,7])).toBeUndefined();
  const missing={...chalk,ents:chalk.ents?.filter(e=>e.type!=='gate')};
  expect(chalkLinked(frame,missing)).toBe(false);expect(chalkCheckpoint(s,hall,frame,missing,drop,roots)).toBeUndefined();
  expect(chalkCheckpoint(s,{...hall,secret:false},frame,chalk,drop,roots)).toBeUndefined();
  expect(chalkCheckpoint({...s,visited:[FRAME_ROOM,CHALK_ROOM],collected:[UNDER_HALL_PURSE]},hall,frame,chalk,drop,roots)).toBeUndefined();
  expect(chalkCheckpoint({...s,visited:[UNDER_HALL_ROOM,CHALK_ROOM]},hall,frame,chalk,drop,roots)).toBeUndefined();
  expect(chalkCheckpoint(s,hall,frame,chalk,undefined,roots)).toBeUndefined();
  expect(previewOpenings(frame,chalk,3,1)).toEqual([]);expect(previewOpenings(chalk,frame,-1,0)).toEqual([]);
  expect(frameCheckpoint(s,hall,frame,drop,roots)).toBeDefined();
  expect(chalkCheckpointFallback(s,hall,hall,frame,drop,roots)).toBe(UNDER_HALL_ROOM);
  expect(chalkCheckpointFallback(s,undefined,hall,frame,drop,roots)).toBe(FRAME_ROOM);
  expect(underStageWon(s)).toBe(false);
},85000);

test('actual Frame side gate denies fake Double then genuine crossing and reverse; archives retain real old Hall and Frame',()=>{
  const s=slot();s.flags['ab:double']='1' as unknown as number;
  const j=run(s),p=j.p;j.at(FRAME_ROOM,[86,27]);j.stand(FRAME_ROOM,28);
  const gate=p.ents.find(e=>e instanceof Gate&&e.x===89*TILE&&e.y===23*TILE) as Gate|undefined;
  expect(gate).toBeInstanceOf(Gate);expect(gate!.isOpen(p)).toBe(false);
  j.tick(90,'right');expect([p.def.id,s.visited,s.room,s.saveId]).toEqual([FRAME_ROOM,[UNDER_HALL_ROOM,FRAME_ROOM],UNDER_HALL_ROOM,UNDER_HALL_ROOM]);
  s.abilities=['double'];j.tick(8);
  j.until(()=>p.def.id===CHALK_ROOM,100,'right');j.tick(10);j.stand(CHALK_ROOM,11);
  j.until(()=>p.def.id===FRAME_ROOM,100,'left');j.tick(10);j.stand(FRAME_ROOM,28);
  expect([s.visited,s.room,s.saveId,s.coins,s.collected,underStageWon(s),j.writes.length])
    .toEqual([[UNDER_HALL_ROOM,FRAME_ROOM,CHALK_ROOM],UNDER_HALL_ROOM,UNDER_HALL_ROOM,71,['older-item'],false,0]);
  const archival=deserialize(serialize(s));archival.room=CHALK_ROOM;
  const ok=run(archival);ok.tick(15);ok.stand(CHALK_ROOM,11);
  expect([ok.x(),archival.room,archival.saveId,ok.writes.length]).toEqual([8.5,CHALK_ROOM,UNDER_HALL_ROOM,0]);
  const invalid=deserialize(serialize(archival));invalid.abilities=[];
  const old=run(invalid);old.tick(15);old.stand(UNDER_HALL_ROOM,11);
  expect([old.x(),invalid.room,invalid.saveId,invalid.flags,invalid.coins,invalid.collected])
    .toEqual([20.5,UNDER_HALL_ROOM,UNDER_HALL_ROOM,{'ab:double':'1'},71,['older-item']]);
  // An unproven direct Chalk address cannot acquire a visit, even if the
  // earlier Frame checkpoint really exists; without tea anchor return Frame.
  const bare=deserialize(serialize(s));bare.room=bare.saveId=CHALK_ROOM;bare.visited=bare.visited.filter(id=>id!==CHALK_ROOM);
  const back=run(bare);back.tick(15);back.stand(FRAME_ROOM,11);
  expect([bare.room,bare.saveId,back.x(),bare.visited.includes(CHALK_ROOM)]).toEqual([FRAME_ROOM,FRAME_ROOM,80.5,false]);
},85000);

test('genuine still dual observation, wrong local choice, held Up, actual Double gap and local contour, dry return/reload',()=>{
  const s=slot();s.abilities=['double'];const j=run(s,'en'),p=j.p;const w=CHALK_WORDS.en;
  j.at(FRAME_ROOM,[85,27]);j.until(()=>p.def.id===CHALK_ROOM,120,'right');j.tick(10);j.stand(CHALK_ROOM,11);
  // Real upper corridor and descent from the actual entrance.
  j.walk(45.5);j.stand(CHALK_ROOM,13);j.climb(50.5,11);
  j.walk(65.5);for(const f of L.shaft.treads)j.down(CHALK_ROOM,f);
  j.walk(67.5);j.stand(CHALK_ROOM,29);
  const a=actor(p),said=vi.spyOn(p,'toastMsg'),before={...s.flags},writes=j.writes.length;
  // Block only the ray to the distant candidate, while observer and both
  // native hard supports remain in place. A whole first/repeat cycle can't grant observation.
  const wall={x:74*TILE,y:27*TILE,w:2,h:32,active:true,oneWay:false,dx:0,dy:0};
  p.map.solids.push(wall);j.until(()=>a.cycle===C.first,150);j.tick(C.second-C.first+2);
  expect([a.observed,a.watching,a.solved]).toEqual([false,false,false]);wall.active=false;
  // A genuinely moved foot before the second pulse interrupts observation.
  j.until(()=>a.cycle===C.first,150);expect(a.watching).toBe(true);j.tick(3,'right');
  expect(a.watching).toBe(false);j.walk(69.5);j.until(()=>a.cycle===C.second,150);expect(a.observed).toBe(false);
  // With no observation, actual candidate press asks to watch the chalk.
  j.walk(69.5);j.up();expect(said).toHaveBeenLastCalledWith(w.need,expect.anything());
  j.walk(67.5);j.until(()=>a.cycle===C.first,150);j.tick(C.second-C.first);
  expect([a.observed,a.solved]).toEqual([true,false]);expect(said).toHaveBeenLastCalledWith(w.ready,expect.anything());
  j.walk(69.5);said.mockClear();j.tick(1,'up');expect([a.observed,a.solved]).toEqual([false,false]);
  expect(said).toHaveBeenCalledTimes(1);expect(said).toHaveBeenLastCalledWith(w.noisy,expect.anything());
  j.tick(35,'up');expect(said).toHaveBeenCalledTimes(1);
  j.tick(1);j.walk(67.5);j.until(()=>a.cycle===C.first,150);
  const phase=a.cycle,time=a.quietTicks,modal=p.modal;Object.assign(p,{modal:{}});a.update(p);
  expect([a.cycle,a.quietTicks]).toEqual([phase,time]);Object.assign(p,{modal});
  j.tick(C.second-C.first);expect(a.observed).toBe(true);
  // Actual Double crossing of the safe gap, not a teleport to the answer.
  j.walk(71.5);j.climb(77.5,29,22);j.walk(81.5);j.stand(CHALK_ROOM,29);expect(a.observed).toBe(true);
  said.mockClear();j.tick(1,'up');expect([a.observed,a.solved]).toEqual([true,true]);
  expect(said).toHaveBeenLastCalledWith(w.silent,expect.anything());j.tick(35,'up');expect(said).toHaveBeenCalledTimes(1);
  j.tick(1);j.walk(84.5);j.up();expect(said).toHaveBeenLastCalledWith(w.contour,expect.anything());
  // Render only the local reveal outside footprint pulse windows.
  j.until(()=>!a.firstPulse&&!a.secondPulse,125);
  const fills=vi.fn(),draw=()=>a.render({fillRect:fills} as unknown as CanvasRenderingContext2D,p,a.x,a.y);
  draw();expect(fills.mock.calls.length).toBeGreaterThan(0);
  j.walk(77.5);j.climb(71.5,29,22);j.walk(65.5);j.until(()=>!a.firstPulse&&!a.secondPulse,125);
  fills.mockClear();draw();expect(fills).not.toHaveBeenCalled();
  for(const [f,d] of [[26,0],[23,0],[19,18],[15,18],[11,18]] as const)j.climb(65.5,f,d);
  j.walk(25.5);j.stand(CHALK_ROOM,13);j.climb(20.5,11);
  j.until(()=>p.def.id===FRAME_ROOM,260,'left');j.tick(10);j.stand(FRAME_ROOM,28);
  expect([s.flags,s.coins,s.collected,s.saveId,j.writes.length,underStageWon(s)]).toEqual([before,71,['older-item'],UNDER_HALL_ROOM,writes,false]);
  const next=run(deserialize(serialize(s)));next.at(CHALK_ROOM,L.observer);
  expect([actor(next.p).solved,actor(next.p).observed]).toEqual([false,false]);
},120000);

test('localized cues preserve native Tajik glyphs and fit HUD lanes',()=>{
  for(const words of Object.values(CHALK_WORDS))for(const word of Object.values(words)){
    for(const ch of word)expect(ch===' '||hasGlyph(ch),ch).toBe(true);
    for(const [l,r] of [[80,360],[280,360]] as const){
      const fit=fitToast(word,l,r);expect(fit.lines.join(' ')).toBe(word);
      for(const line of fit.lines)expect(textWidth(line)).toBeLessThanOrEqual(300);
    }
  }
});
