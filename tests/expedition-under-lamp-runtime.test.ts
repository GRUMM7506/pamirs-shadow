import './helpers/quiet-passages';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {Prop} from '../src/game/entities/props';
import {UnderLampTrial,UnderLampLetter} from '../src/game/entities/under-lamp-trial';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import {UNDER_LAMP_TIMING as C,UNDER_LAMP_WORDS,UNDER_LAMP_HALL_SLATE,UNDER_LAMP_LETTER,underLampLetterEarned} from '../src/story/expedition-under-lamp';
import {underLampAllows,underLampCrossing,underLampGateProof,underLampLinked,underLampPair} from '../src/story/expedition-under-lamp-route';
import {backstageCheckpoints,underLampCheckpointFallback} from '../src/story/expedition-under-cut-route';
import {UNDER_LAMP_ROOM,UNDER_LAMP_GATE,UNDER_LAMP_LAYOUT as L} from '../src/world/under-lamp-route';
import {UNDER_CUT_ROOM,UNDER_CUT_LAYOUT} from '../src/world/under-cut-route';
import {UNDER_WAVES_ROOM} from '../src/world/under-waves-route';
import {RETAKE_ROOM} from '../src/world/retake-route';
import {CHALK_ROOM} from '../src/world/chalk-route';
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
  const s=newSave();s.room=s.saveId=UNDER_HALL_ROOM;s.visited=[UNDER_HALL_ROOM,FRAME_ROOM,CHALK_ROOM,RETAKE_ROOM,UNDER_WAVES_ROOM,UNDER_CUT_ROOM];s.abilities=['double'];s.difficulty='normal';s.coins=71;s.collected=['older-item'];return s;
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
  return {hall:getRoom(UNDER_HALL_ROOM)!,frame:getRoom(FRAME_ROOM)!,chalk:getRoom(CHALK_ROOM)!,stage:getRoom(UNDER_STAGE_ROOM)!,retake:getRoom(RETAKE_ROOM)!,waves:getRoom(UNDER_WAVES_ROOM)!,cut:getRoom(UNDER_CUT_ROOM)!,lamp:getRoom(UNDER_LAMP_ROOM)!,drop:getRoom(UNDER_DROP_ROOM)!,roots:getRoom(FANN_ROOTS_ROOM)!};
}
function actor(p:Play):UnderLampTrial{
  const a=p.ents.find(e=>e instanceof UnderLampTrial);
  if(!(a instanceof UnderLampTrial))throw Error('missing UnderLampTrial');return a;
}
type Run=ReturnType<typeof run>;
const receipt=UNDER_LAMP_LETTER;
const start=(L.control[0]+.5)*TILE,finish=(L.brake[0]+.5)*TILE;

function enterFromCut(j:Run):void{
  j.walk(104.5);j.climb(100.5,11);j.walk(10.5);
  j.until(()=>j.p.def.id===UNDER_LAMP_ROOM,160,'left');j.stand(UNDER_LAMP_ROOM,11);
}
function descend(j:Run):void{
  j.walk(14.5);j.stand(UNDER_LAMP_ROOM,11);j.down(UNDER_LAMP_ROOM,15);
  for(const [x,f] of [[17.5,19],[14.5,23],[17.5,27],[14.5,31],[17.5,35],[14.5,39],[17.5,41]] as const){j.walk(x);j.stand(UNDER_LAMP_ROOM,f);}
  j.walk(34.5);j.stand(UNDER_LAMP_ROOM,41);
}
function ascend(j:Run):void{
  j.walk(14.5);j.climb(14.5,39);
  for(const [x,f] of [[17.5,35],[14.5,31],[17.5,27],[14.5,23],[17.5,19],[14.5,15],[14.5,11]] as const)j.climb(x,f,18);
  j.stand(UNDER_LAMP_ROOM,11);
}
function returnAcrossGap(j:Run):void{
  j.walk(48.5);j.climb(43.5,41,18);j.walk(34.5);j.stand(UNDER_LAMP_ROOM,41);
}
function ready(j:Run,a:UnderLampTrial):void{
  j.up();expect(a.phase).toBe('warning');
  j.until(()=>a.phase==='moving',C.warning+2);
  expect(a.apertureX).toBe(start);
}
function follow(j:Run,a:UnderLampTrial,mode:'solve'|'short'|'overshoot'='solve'):void{
  let leap=-1;
  let last='';
  for(let i=0;i<C.travel+C.brake+10&&a.phase!=='idle';i++){
    const q=j.p.player,keys:Action[]=[];
    const t=a.tick;
    if(a.phase==='moving'){
      const target=start+(finish-start)*Math.min(1,(t+1)/C.travel);
      if(q.cx<=target+2&&(mode==='overshoot'||q.cx<finish-4))keys.push('right');
      if(leap===-1&&q.cx>=43*TILE&&q.onGround){leap=0;}
      if(leap>=0){
        if(mode==='short'?leap<5:leap<17||(leap>=18&&leap<38))keys.push('jump');
        leap++;
      }
    }else if(a.phase==='brake'){
      if(mode==='overshoot'||q.cx<finish-6)keys.push('right');
    }
    last=JSON.stringify({phase:a.phase,t,x:j.x(),f:j.feet(),ap:a.apertureX,jumped:a.jumped,crossed:a.crossed,quiet:a.quiet,leap,vx:q.body.vx,keys});
    j.tick(1,...keys);
  }
  expect(a.phase,last+' '+j.status()).toBe('idle');
  if(mode==='solve')expect(underLampLetterEarned(j.s),last+' '+j.status()).toBe(true);
}
function roofToFrame(j:Run):void{
  j.walk(44.5);j.climb(44.5,7,18);j.climb(44.5,3,18);
  j.tick(2);j.until(()=>j.p.def.id===FRAME_ROOM,90,'jump');j.tick(45);j.stand(FRAME_ROOM,47);
}
function frameToLamp(j:Run):void{
  j.walk(44.5);j.stand(FRAME_ROOM,47);j.tick(60);j.stand(FRAME_ROOM,47);
  j.tick(2,'down','jump');j.until(()=>j.p.def.id===UNDER_LAMP_ROOM,90);j.stand(UNDER_LAMP_ROOM,3);
  for(const f of [7,11])j.down(UNDER_LAMP_ROOM,f);
}

test('Lamp gates exact reciprocal Double only, four mouth coordinates and cold proof, no optional receipt or forged flag',()=>{
  const n=live(),{lamp,frame,cut,retake}=n,s=slot(),flag=UNDER_LAMP_GATE;
  expect([underLampPair(cut,lamp),underLampPair(lamp,cut),underLampPair(frame,lamp),underLampPair(lamp,frame),underLampPair(retake,lamp)])
    .toEqual(['cut','cut','frame','frame',undefined]);
  expect([underLampLinked(lamp,cut,'cut'),underLampLinked(lamp,frame,'frame')]).toEqual([true,true]);
  expect([underLampCrossing(cut,lamp,'cut','l',-1,8),underLampCrossing(lamp,cut,'cut','r',90,8),
    underLampCrossing(frame,lamp,'frame','d',44,51),underLampCrossing(lamp,frame,'frame','u',44,-1),
    underLampCrossing(frame,lamp,'frame','d',42,51),underLampCrossing(cut,lamp,'cut','l',-1,11)])
    .toEqual([true,true,true,true,false,false]);
  expect([underLampGateProof(cut,flag,s,[0,6]),underLampGateProof(lamp,flag,s,[89,6]),underLampGateProof(frame,flag,s,[43,50]),underLampGateProof(lamp,flag,s,[43,0])])
    .toEqual([true,true,true,true]);
  expect(underLampGateProof(cut,flag,s,[149,6])).toBeUndefined();
  expect(previewOpenings(lamp,cut,2,0)).toEqual([]);
  const damaged={...frame,rows:frame.rows.map((r,y)=>y===49?r.slice(0,43)+'#'+r.slice(44):r)};
  expect(underLampLinked(lamp,damaged,'frame')).toBe(false);
  expect(underLampGateProof(damaged,flag,s,[43,50])).toBe(false);
  for(const bad of [1,true,'1',Infinity,NaN,-1]){
    s.abilities=[];s.flags[flag]=bad as number;s.flags[receipt]=1;s.visited.push(UNDER_LAMP_ROOM);
    expect([underLampAllows(s),underLampGateProof(cut,flag,s,[0,6]),underLampGateProof(lamp,flag,s,[89,6]),
      underLampGateProof(frame,flag,s,[43,50]),underLampGateProof(lamp,flag,s,[43,0])]).toEqual([false,false,false,false,false]);
  }
},90000);

test('Six-vertex archive graph admits both Lamp paths without circular proof, no-Double malformed old Hall fallback',()=>{
  const s=slot(),n=live();
  s.visited=[UNDER_HALL_ROOM,FRAME_ROOM,UNDER_LAMP_ROOM,UNDER_CUT_ROOM];
  const viaFrame=backstageCheckpoints(s,n);
  expect([viaFrame[FRAME_ROOM],viaFrame[UNDER_LAMP_ROOM],viaFrame[UNDER_CUT_ROOM],viaFrame[CHALK_ROOM],viaFrame[RETAKE_ROOM]])
    .toEqual([FRAME_LAYOUT.start,L.start,UNDER_CUT_LAYOUT.start,undefined,undefined]);
  s.visited=[UNDER_STAGE_ROOM,RETAKE_ROOM,UNDER_WAVES_ROOM,UNDER_CUT_ROOM,UNDER_LAMP_ROOM,FRAME_ROOM];s.bosses=['tigran'];
  const viaCut=backstageCheckpoints(s,n);
  expect([viaCut[UNDER_CUT_ROOM],viaCut[UNDER_LAMP_ROOM],viaCut[FRAME_ROOM],viaCut[CHALK_ROOM]])
    .toEqual([UNDER_CUT_LAYOUT.start,L.start,FRAME_LAYOUT.start,undefined]);
  s.bosses=[];s.visited=[FRAME_ROOM,CHALK_ROOM,RETAKE_ROOM,UNDER_WAVES_ROOM,UNDER_CUT_ROOM,UNDER_LAMP_ROOM];
  expect(Object.values(backstageCheckpoints(s,n)).every(v=>v===undefined)).toBe(true);
  s.visited=[UNDER_HALL_ROOM,FRAME_ROOM,UNDER_CUT_ROOM]; // missing the bridge (Lamp and Chalk)
  expect(backstageCheckpoints(s,n)[UNDER_CUT_ROOM]).toBeUndefined();
  s.visited.push(UNDER_LAMP_ROOM);s.abilities=[];s.flags[UNDER_LAMP_GATE]=1;s.flags[receipt]=1;
  expect(backstageCheckpoints(s,n)[UNDER_LAMP_ROOM]).toBeUndefined();
  expect(underLampCheckpointFallback(s,n.hall,n)).toBe(UNDER_HALL_ROOM);
},90000);

test('Actual Cut -> Lamp -> Frame and back, Stage-rooted legal Frame previously absent, no trial or Hall receipt required',()=>{
  const s=slot();s.room=UNDER_CUT_ROOM;s.visited=[UNDER_STAGE_ROOM,RETAKE_ROOM,UNDER_WAVES_ROOM,UNDER_CUT_ROOM];s.bosses=['tigran'];
  const j=run(s);j.stand(UNDER_CUT_ROOM,11);enterFromCut(j);
  expect(actor(j.p).phase).toBe('idle');roofToFrame(j);
  expect([s.visited.includes(FRAME_ROOM),s.visited.includes(UNDER_HALL_ROOM),s.visited.includes(CHALK_ROOM),underLampLetterEarned(s)])
    .toEqual([true,false,false,false]);
  const saved=deserialize(serialize(s));saved.room=FRAME_ROOM;
  const r=run(saved);r.stand(FRAME_ROOM,11);expect(r.x()).toBe(FRAME_LAYOUT.start[0]+.5);expect(r.writes).toHaveLength(0);
  frameToLamp(j);j.walk(72.5);j.until(()=>j.p.def.id===UNDER_CUT_ROOM,150,'right');j.stand(UNDER_CUT_ROOM,11);
  expect([s.saveId,s.flags,s.coins,s.collected,j.writes.length]).toEqual([UNDER_HALL_ROOM,{},71,['older-item'],0]);
},150000);

test('Actual cold Cut side and Frame catch reject forged Double; ordinary return and durable previous Hall fallback',()=>{
  const s=slot();s.abilities=[];s.flags[UNDER_LAMP_GATE]=1;const j=run(s);
  j.at(UNDER_CUT_ROOM,[8,10]);j.tick(90,'left');j.stand(UNDER_CUT_ROOM,11);expect(j.x()).toBeGreaterThan(1);j.walk(8.5);
  j.at(FRAME_ROOM,[60,46]);j.walk(44.5);j.stand(FRAME_ROOM,47);j.tick(60);j.stand(FRAME_ROOM,47);
  j.down(FRAME_ROOM,50);j.tick(60);j.climb(44.5,47);j.walk(60.5);j.stand(FRAME_ROOM,47);
  expect(s.visited.includes(UNDER_LAMP_ROOM)).toBe(false);
  const old=deserialize(serialize(s));old.room=UNDER_LAMP_ROOM;old.visited.push(UNDER_LAMP_ROOM);
  const r=run(old);r.stand(UNDER_HALL_ROOM,11);expect(r.writes).toHaveLength(1);
  expect([r.writes[0]!.room,r.writes[0]!.saveId,r.writes[0]!.coins,r.writes[0]!.flags]).toEqual([UNDER_HALL_ROOM,UNDER_HALL_ROOM,71,{[UNDER_LAMP_GATE]:1}]);
  // Isolated cold Lamp fixtures test the two reverse mouths and a fake
  // ability at an otherwise genuine trial position; never a public route.
  j.at(UNDER_LAMP_ROOM,[85,10]);j.tick(90,'right');j.stand(UNDER_LAMP_ROOM,11);
  expect(j.x()).toBeLessThan(89);j.walk(72.5);
  j.at(UNDER_LAMP_ROOM,[44,2]);j.stand(UNDER_LAMP_ROOM,3);j.tick(24,'jump');j.tick(60);j.stand(UNDER_LAMP_ROOM,3);
  j.down(UNDER_LAMP_ROOM,7);j.down(UNDER_LAMP_ROOM,11);
  j.at(UNDER_LAMP_ROOM,L.control);j.up();j.tick(220);expect(actor(j.p).phase).toBe('idle');
  expect([underLampLetterEarned(s),s.flags,j.writes.length]).toEqual([false,{[UNDER_LAMP_GATE]:1},0]);
},150000);

test('actual timed aperture from Cut, early/late misses, real jump/stop, single durable receipt; Hall real new letter',()=>{
  const s=slot();s.room=UNDER_CUT_ROOM;const j=run(s);j.stand(UNDER_CUT_ROOM,11);enterFromCut(j);
  expect(j.p.ents.some(e=>e instanceof Prop)).toBe(false);
  descend(j);const p=j.p,a=actor(p),said=vi.spyOn(p,'toastMsg'),light=p.light;
  // A fresh Up while moving before the warning ends must not start a run.
  j.up();expect(a.phase).toBe('warning');j.tick(3,'right');expect(a.phase).toBe('idle');
  expect(said).toHaveBeenLastCalledWith(UNDER_LAMP_WORDS.en.early,expect.anything());
  j.walk(34.5);ready(j,a);j.tick(20);expect(a.phase).toBe('idle');
  expect(said).toHaveBeenLastCalledWith(UNDER_LAMP_WORDS.en.miss,expect.anything());
  expect(underLampLetterEarned(s)).toBe(false);
  j.walk(34.5);ready(j,a);follow(j,a,'short');expect(underLampLetterEarned(s)).toBe(false);
  j.tick(55);j.stand(UNDER_LAMP_ROOM,44);j.climb(43.5,41);j.walk(34.5);
  ready(j,a);follow(j,a,'overshoot');expect(underLampLetterEarned(s)).toBe(false);
  returnAcrossGap(j);
  ready(j,a);follow(j,a);
  expect([s.flags,s.coins,s.collected,j.writes.length,p.light]).toEqual([{[receipt]:1},71,['older-item'],1,light]);
  expect(j.writes[0]!.flags[receipt]).toBe(1);expect(j.writes[0]!.saveId).toBe(UNDER_HALL_ROOM);
  expect(said).toHaveBeenLastCalledWith(UNDER_LAMP_WORDS.en.done,expect.anything());expect(a.letterVisible).toBe(true);
  // Actual successful brake pose: the earned projected glyph is in the
  // rear panel above the hero, not hidden behind their body. Hall's
  // existing low slate uses its separate unchanged mounted position.
  const projected: Array<{y:number;h:number}>=[];
  const raster={fillStyle:'',fillRect(_x:number,y:number,_w:number,h:number){
    if(this.fillStyle==='#e4c49e')projected.push({y,h});
  }};
  a.render(raster as unknown as CanvasRenderingContext2D,p,a.x,a.y);
  expect(projected).toHaveLength(2);
  expect(projected.every(mark=>mark.y>=L.deck*TILE-51&&mark.y+mark.h<=p.player.y-2)).toBe(true);
  returnAcrossGap(j);ready(j,a);follow(j,a);
  expect(j.writes).toHaveLength(1);expect(said).toHaveBeenLastCalledWith(UNDER_LAMP_WORDS.en.again,expect.anything());expect(a.letterVisible).toBe(false);
  returnAcrossGap(j);ascend(j);roofToFrame(j);
  // Restore the actual earned old Hall slot. The existing slate must be
  // reached by native movement from its original samovar, not placed.
  const saved=deserialize(serialize(j.writes[0]!));saved.room=saved.saveId=UNDER_HALL_ROOM;
  const h=run(saved),note=h.p.ents.find(e=>e instanceof UnderLampLetter);
  expect(note).toBeInstanceOf(UnderLampLetter);expect((note as UnderLampLetter).visible(h.p)).toBe(false);
  h.walk(27.5);h.stand(UNDER_HALL_ROOM,14);h.climb(33.5,11,18);h.walk(34.5);h.stand(UNDER_HALL_ROOM,11);
  const say=vi.spyOn(h.p,'toastMsg');h.up();
  expect((note as UnderLampLetter).visible(h.p)).toBe(true);
  expect(say).toHaveBeenLastCalledWith(UNDER_LAMP_WORDS.en.hall,expect.anything());
  expect([h.s.flags,h.s.coins,h.s.collected,h.writes.length]).toEqual([{[receipt]:1},71,['older-item'],0]);
},240000);

test('Hall letter exact numeric proof + genuine visit only; no prior slate entity with malformed or absent receipts, native glyphs fit',()=>{
  for(const bad of [true,'1',2,NaN,Infinity,0,-1]){
    const s=slot();s.visited.push(UNDER_LAMP_ROOM);s.flags[receipt]=bad as number;
    expect(underLampLetterEarned(s)).toBe(false);const j=run(s);
    expect(j.p.ents.some(e=>e instanceof UnderLampLetter)).toBe(false);
  }
  const s=slot();s.flags[receipt]=1;const j=run(s);
  expect(underLampLetterEarned(s)).toBe(false);expect(j.p.ents.some(e=>e instanceof UnderLampLetter)).toBe(false);
  s.visited.push(UNDER_LAMP_ROOM);expect(underLampLetterEarned(s)).toBe(true);
  const readyHall=run(s),note=readyHall.p.ents.find(e=>e instanceof UnderLampLetter);
  expect(note).toBeInstanceOf(UnderLampLetter);expect(UNDER_LAMP_HALL_SLATE).toEqual([34,10]);
  for(const words of Object.values(UNDER_LAMP_WORDS))for(const txt of Object.values(words)){
    expect([...txt].every(c=>c===' '||hasGlyph(c))).toBe(true);
    for(const [l,r] of [[80,360],[280,360]] as const){const f=fitToast(txt,l,r);expect(f.lines.join(' ')).toBe(txt);
      for(const line of f.lines)expect(textWidth(line)).toBeLessThanOrEqual(300);}
  }
},120000);
