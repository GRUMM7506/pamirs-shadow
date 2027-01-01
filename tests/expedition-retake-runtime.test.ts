import './helpers/quiet-passages';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {RetakeTrace} from '../src/game/entities/retake-trace';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import {retakeAllows,retakeCheckpoint,retakeCheckpointFallback,retakeCrossing,retakeGateProof,retakeLinked,retakePair} from '../src/story/expedition-retake-route';
import {RETAKE_CUE as C,RETAKE_WORDS} from '../src/story/expedition-retake';
import {RETAKE_ROOM,RETAKE_LAYOUT as L,RETAKE_STAGE_GATE,RETAKE_CHALK_GATE} from '../src/world/retake-route';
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
  const s=newSave();s.room=s.saveId=UNDER_HALL_ROOM;s.visited=[UNDER_HALL_ROOM,FRAME_ROOM,CHALK_ROOM];s.coins=71;s.collected=['older-item'];return s;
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
  return {hall:getRoom(UNDER_HALL_ROOM)!,frame:getRoom(FRAME_ROOM)!,chalk:getRoom(CHALK_ROOM)!,stage:getRoom(UNDER_STAGE_ROOM)!,retake:getRoom(RETAKE_ROOM)!,drop:getRoom(UNDER_DROP_ROOM)!,roots:getRoom(FANN_ROOTS_ROOM)!};
}
function actor(p:Play):RetakeTrace{
  const a=p.ents.find(e=>e instanceof RetakeTrace);
  if(!(a instanceof RetakeTrace))throw Error('missing RetakeTrace');return a;
}

test('strict independent genuine victory and Double proofs, exact reciprocal secret mouths and archived addresses',()=>{
  const n=live(),{retake,stage,chalk}=n,s=slot();
  s.visited.push(RETAKE_ROOM);
  expect([retakePair(retake,stage),retakePair(chalk,retake),retakePair(stage,chalk),retakeLinked(retake,stage,'stage'),retakeLinked(retake,chalk,'chalk')])
    .toEqual(['stage','chalk',undefined,true,true]);
  expect([retakeCrossing(stage,retake,'stage','d',104,34),retakeCrossing(retake,stage,'stage','u',104,-1),
    retakeCrossing(chalk,retake,'chalk','r',90,8),retakeCrossing(retake,chalk,'chalk','l',-1,25),
    retakeCrossing(stage,retake,'stage','u',104,33),retakeCrossing(retake,stage,'stage','u',107,0),
    retakeCrossing(chalk,retake,'chalk','r',90,11)]).toEqual([true,true,true,true,false,false,false]);
  for(const bad of [true,'1',Infinity,NaN,0,-1]){
    s.flags['boss:tigran']=bad as number;s.flags['ab:double']=bad as number;
    expect([retakeAllows('stage',s),retakeAllows('chalk',s),retakeGateProof(stage,RETAKE_STAGE_GATE,s,[89,8]),
      retakeGateProof(stage,RETAKE_STAGE_GATE,s,[103,33]),retakeGateProof(retake,RETAKE_STAGE_GATE,s,[103,0]),
      retakeGateProof(chalk,RETAKE_CHALK_GATE,s,[89,6]),retakeGateProof(retake,RETAKE_CHALK_GATE,s,[0,23])]).toEqual([false,false,false,false,false,false,false]);
    expect(retakeCheckpoint(s,retake,n)).toBeUndefined();
  }
  s.flags['boss:tigran']=1;
  expect([retakeAllows('stage',s),retakeAllows('chalk',s),retakeCheckpoint(s,retake,n)]).toEqual([true,false,L.start]);
  delete s.flags['boss:tigran'];s.bosses=['tigran'];
  expect(retakeCheckpoint(s,retake,n)).toEqual(L.start);
  s.bosses=[];s.abilities=['double'];
  expect([retakeAllows('stage',s),retakeAllows('chalk',s),retakeCheckpoint(s,retake,n)]).toEqual([false,true,L.start]);
  expect(retakeGateProof(stage,RETAKE_STAGE_GATE,s,[29,4])).toBeUndefined();
  expect(retakeGateProof(chalk,RETAKE_CHALK_GATE,s,[0,6])).toBeUndefined();
  expect(retakeLinked(retake,{...stage,ents:stage.ents?.filter(e=>e.x!==89)},'stage')).toBe(false);
  expect(retakeLinked({...retake,secret:false},chalk,'chalk')).toBe(false);
  expect(retakeCheckpoint({...s,visited:[RETAKE_ROOM,CHALK_ROOM]},retake,n)).toBeUndefined();
  expect(retakeCheckpointFallback(s,n.hall,retake,n)).toBe(UNDER_HALL_ROOM);
  expect(previewOpenings(chalk,retake,3,0)).toEqual([]);
},85000);

test('real Chalk gate rejects forged Double, then actual directional ingress and return, old anchor/Continue preserved',()=>{
  const s=slot();s.flags['ab:double']=1;const j=run(s),p=j.p;
  j.at(CHALK_ROOM,[86,10]);j.tick(80,'right');
  expect(p.def.id).toBe(CHALK_ROOM);expect(s.visited.includes(RETAKE_ROOM)).toBe(false);
  s.abilities=['double'];j.until(()=>p.def.id===RETAKE_ROOM,100,'right');j.tick(10);j.stand(RETAKE_ROOM,28);
  expect([s.room,s.saveId,s.coins,s.collected,underStageWon(s)]).toEqual([UNDER_HALL_ROOM,UNDER_HALL_ROOM,71,['older-item'],false]);
  j.until(()=>p.def.id===CHALK_ROOM,100,'left');j.tick(10);j.stand(CHALK_ROOM,11);
  const archive=deserialize(serialize(s));archive.room=RETAKE_ROOM;
  const ok=run(archive);ok.tick(15);ok.stand(RETAKE_ROOM,11);expect(ok.x()).toBe(98.5);
  const invalid=deserialize(serialize(archive));invalid.abilities=[];
  const back=run(invalid);back.tick(15);back.stand(UNDER_HALL_ROOM,11);expect(back.x()).toBe(20.5);
  expect([s.room,s.saveId,s.flags,s.coins,s.collected,j.writes.length]).toEqual([UNDER_HALL_ROOM,UNDER_HALL_ROOM,{'ab:double':1},71,['older-item'],0]);
},85000);

test('returning trace requires actual opposite horizontal Dash and local reflection, missed and held tests, reload clears private state',()=>{
  const s=slot();s.abilities=['double','dash'];const j=run(s),p=j.p;
  j.at(CHALK_ROOM,[85,10]);j.until(()=>p.def.id===RETAKE_ROOM,120,'right');j.tick(8);j.stand(RETAKE_ROOM,28);
  j.walk(14.5);for(const f of [...L.westShaft.treads].reverse().slice(1))j.climb(14.5,f);
  // Walk normal into dry net and recover to other side without a hidden key.
  j.walk(26.5);j.walk(35.5);j.stand(RETAKE_ROOM,13);j.climb(38.5,11);
  j.walk(53.5);j.tick(12,'right');j.tick(55);j.stand(RETAKE_ROOM,14);j.climb(58.5,11);
  const a=actor(p),said=vi.spyOn(p,'toastMsg'),before={...s.flags},writes=j.writes.length;
  expect(a.solved).toBe(false);
  // Actual early dash during outgoing trace, same path but wrong temporal relation.
  j.until(()=>a.cycle===C.outStart+12,150);j.tick(10,'left','dash');j.tick(15);
  expect(a.solved).toBe(false);
  // The failed dash may land on the dry catch; jump back right before retry.
  if(j.feet()!==11)j.climb(58.5,11);else{
    if(j.x()<54)j.climb(58.5,11,22);
    j.walk(58.5);
  }
  j.walk(58.05,.12);j.until(()=>a.cycle===C.backStart+13,150);
  const pause=a.cycle,modal=p.modal;Object.assign(p,{modal:{}});a.update(p);expect(a.cycle).toBe(pause);Object.assign(p,{modal});
  // A real moving leftbound dash, with its active state and visible trace exchanging sides.
  j.tick(9,'left','dash');expect(a.solved,j.status()+' '+JSON.stringify([a.cycle,a.ghostX])).toBe(true);
  expect(said).toHaveBeenLastCalledWith(RETAKE_WORDS.en.ready,expect.anything());
  j.tick(15);
  if(j.feet()!==11)j.climb(58.5,11);else if(j.x()<54)j.climb(58.5,11,22);
  j.walk(104.5);for(const f of L.rightShaft.treads.slice(1))j.down(RETAKE_ROOM,f);
  j.walk(95.5);for(const f of L.lowerShaft.treads.slice(1))j.down(RETAKE_ROOM,f);
  j.walk(108.5);j.stand(RETAKE_ROOM,47);
  said.mockClear();j.tick(1,'up');expect(said).toHaveBeenLastCalledWith(RETAKE_WORDS.en.signed,expect.anything());
  j.tick(35,'up');expect(said).toHaveBeenCalledTimes(1);
  expect([s.flags,s.coins,s.collected,s.saveId,j.writes.length,underStageWon(s)]).toEqual([before,71,['older-item'],UNDER_HALL_ROOM,writes,false]);
  const a2=run(deserialize(serialize(s)));a2.at(RETAKE_ROOM,L.start);expect(actor(a2.p).solved).toBe(false);
},120000);

test('all localized observations preserve native glyphs and fit HUD lanes',()=>{
  for(const words of Object.values(RETAKE_WORDS))for(const word of Object.values(words)){
    for(const ch of word)expect(ch===' '||hasGlyph(ch),ch).toBe(true);
    for(const [l,r] of [[80,360],[280,360]] as const){
      const f=fitToast(word,l,r);expect(f.lines.join(' ')).toBe(word);
      for(const line of f.lines)expect(textWidth(line)).toBeLessThanOrEqual(300);
    }
  }
});

test('historically won Stage independently permits kit-free actual down/up crossing and old samovar remains anchor',()=>{
  const s=slot();s.visited=[UNDER_HALL_ROOM,UNDER_STAGE_ROOM];s.bosses=['tigran'];
  const j=run(s),p=j.p;j.at(UNDER_STAGE_ROOM,[80,14]);j.walk(104.5);j.stand(UNDER_STAGE_ROOM,15);
  for(const f of L.stageTreads.slice(1))j.down(UNDER_STAGE_ROOM,f);
  j.tick(2,'down','jump');j.until(()=>p.def.id===RETAKE_ROOM,95);j.stand(RETAKE_ROOM,3);
  for(const f of L.entry.treads.slice(1))j.down(RETAKE_ROOM,f);
  j.walk(58.5);j.climb(53.5,11);j.walk(38.5);j.walk(30.5);j.stand(RETAKE_ROOM,13);j.climb(26.5,11);
  j.walk(14.5);for(const f of L.westShaft.treads.slice(1))j.down(RETAKE_ROOM,f);
  j.walk(2.5);j.tick(90,'left');expect(p.def.id).toBe(RETAKE_ROOM);j.stand(RETAKE_ROOM,28);
  expect(actor(p).solved).toBe(false);
  j.walk(14.5);for(const f of [...L.westShaft.treads].reverse().slice(1))j.climb(14.5,f);
  j.walk(26.5);j.walk(35.5);j.stand(RETAKE_ROOM,13);j.climb(38.5,11);
  j.walk(53.5);j.climb(58.5,11);j.walk(104.5);
  for(const f of [8,6,3])j.climb(104.5,f);
  j.tick(2);j.until(()=>p.def.id===UNDER_STAGE_ROOM,95,'jump');j.tick(10);j.stand(UNDER_STAGE_ROOM,30);
  expect([s.room,s.saveId,s.coins,s.collected,s.bosses,j.writes.length]).toEqual([UNDER_HALL_ROOM,UNDER_HALL_ROOM,71,['older-item'],['tigran'],0]);
  const a=deserialize(serialize(s));a.room=RETAKE_ROOM;const archive=run(a);
  archive.tick(15);archive.stand(RETAKE_ROOM,11);expect(archive.x()).toBe(98.5);
  a.bosses=[];delete a.flags['boss:tigran'];
  const invalid=run(a);invalid.tick(15);invalid.stand(UNDER_HALL_ROOM,11);expect(invalid.x()).toBe(20.5);
},120000);

test('late opposite dash, fake Dash flag and ordinary returning-phase jump do not reveal a take',()=>{
  const s=slot();s.abilities=['dash','double'];const j=run(s),p=j.p;
  j.at(RETAKE_ROOM,[58,10]);j.stand(RETAKE_ROOM,11);
  const a=actor(p);
  j.until(()=>a.cycle===C.backEnd-1,150);j.tick(9,'left','dash');expect(a.solved).toBe(false);
  // Reset local test fixture between independent negative attempts;
  // ordinary and kit-free returns are exercised by the route tests above.
  j.tick(30);j.place(58.5,11);j.stand(RETAKE_ROOM,11);
  // A valid ordinary jump can transit the same gap, but it is not a Dash.
  j.until(()=>a.cycle===C.backStart+13,150);j.climb(53.5,11);expect(a.solved).toBe(false);
  j.place(58.5,11);j.stand(RETAKE_ROOM,11);
  s.abilities=['double'];s.flags['ab:dash']=1;
  j.until(()=>a.cycle===C.backStart+13,150);j.tick(9,'left','dash');
  expect(p.player.state).not.toBe('dash');expect(a.solved).toBe(false);
  j.tick(50);j.stand(RETAKE_ROOM,14);
},85000);
