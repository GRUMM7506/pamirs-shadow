import './helpers/quiet-passages';
import {expect,test,vi} from 'vitest';
import {TILE,MOVE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Input,type Action} from '../src/engine/input';
import {FannPipeTrial} from '../src/game/entities/fann-pipe-trial';
import {Gate} from '../src/game/entities/mech';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import {pipeAllows,pipeCrossing,pipeGateProof,pipeLinked,pipePair,mineCheckpoint,mineCheckpoints} from '../src/story/expedition-fann-pipe-route';
import {PIPE_WORDS} from '../src/story/expedition-fann-pipe';
import {expeditionWestGoal} from '../src/story/expedition-west-route';
import {FANN_PIPE_ROOM,FANN_PIPE_GATE,FANN_PIPE_LAYOUT as L} from '../src/world/fann-pipe';
import {FANN_SUMP_ROOM} from '../src/world/fann-sump';
import {FANN_TOOLS_ROOM} from '../src/world/fann-tools';
import {FANN_BELLOWS_ROOM} from '../src/world/fann-bellows';
import {FANN_SIPHON_ROOM,FANN_SIPHON_GATE} from '../src/world/fann-siphon';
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
  const s=newSave();s.room=FANN_TOOLS_ROOM;s.saveId='l_cave';s.visited=['l_cave','r_sogd_names',FANN_BELLOWS_ROOM,FANN_SUMP_ROOM,FANN_TOOLS_ROOM];s.abilities=['swim','double'];s.bosses=['dark'];s.flags={'sogd_public:open':1,fann_echo_addressed:1};s.difficulty='normal';s.coins=71;s.collected=['older-item'];return s;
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
  const at=(room:string,[px,py]:readonly[number,number])=>{p.loadRoom(room,{x:(px+.5)*TILE-p.player.body.w/2,y:(py+1)*TILE-p.player.body.h});tick(8);};
  const down=(room:string,f:number)=>{tick(2,'down','jump');tick(25);stand(room,f);};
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
  return {p,s,writes,x,feet,status,tick,until,stand,walk,at,down,climb};
}
type Run=ReturnType<typeof run>;
const pipe=FANN_PIPE_ROOM,tools=FANN_TOOLS_ROOM,sump=FANN_SUMP_ROOM,siphon=FANN_SIPHON_ROOM;
function actor(j:Run):FannPipeTrial{
  const a=j.p.ents.find(e=>e instanceof FannPipeTrial);
  if(!(a instanceof FannPipeTrial))throw Error('missing pipe actor');
  return a;
}
function gate(j:Run,x:number,y:number):Gate{
  const a=j.p.ents.find(e=>e instanceof Gate&&e.x===x*TILE&&e.y===y*TILE);
  if(!(a instanceof Gate))throw Error('missing gate '+x+','+y);
  return a;
}
function swimTo(j:Run,x:number,cy:number):void{
  const room=j.p.def.id;
  for(let i=0;i<220;i++){
    const q=j.p.player,dx=x-j.x(),dy=cy-q.cy/TILE,keys:Action[]=[];
    if(Math.abs(dx)>.33)keys.push(dx<0?'left':'right');
    if(Math.abs(dy)>.25)keys.push(dy<0?'up':'down');
    if(!keys.length)return;
    const d=Math.abs(dx)+Math.abs(dy);j.tick(d>5?13:d>1.35?7:3,...keys);
    expect([j.p.def.id,j.p.hp],j.status()).toEqual([room,5]);
  }
  throw Error('could not swim '+x+'/'+cy+' '+j.status());
}
function toolsApproach(j:Run){
  j.stand(tools,11);j.walk(46.5);j.stand(tools,13);j.climb(49.5,11);j.walk(86.5);j.stand(tools,11);
}
function enterPipe(j:Run){
  j.until(()=>j.p.def.id===pipe,100,'right');
  j.tick(10,'right');j.stand(pipe,28);j.walk(34.5);j.stand(pipe,28);
}
function upperPipe(j:Run){
  for(const f of [26,23,20,17,14,11])j.climb(35.5,f);
  j.stand(pipe,11);
}
function lowerPipe(j:Run){
  j.walk(35.5);j.stand(pipe,11);
  for(const f of [14,17,20,23,26,28])j.down(pipe,f);
}
function highWater(j:Run){
  j.walk(34.5);j.climb(32.5,8);j.climb(29.5,5);
  j.until(()=>j.p.player.swimming,110,'left','down');
  swimTo(j,14.5,6.5);
}
function headClear(j:Run):boolean{
  const q=j.p.player;return j.p.map.at(q.cx,q.body.y+2)!==T.WATER;
}
function surface(j:Run):boolean{
  const q=j.p.player;return j.p.map.at(q.cx,q.body.y+4)!==T.WATER;
}
function recoverAir(j:Run):number{
  expect(headClear(j),j.status()).toBe(false);
  while(j.p.player.air>60){
    j.tick(1,j.p.player.cy/TILE<6.5?'down':'up');
    // Actual air depletion in the bell approach, not a timer mutation.
    expect(j.p.hp,j.status()).toBe(5);
    if(headClear(j))throw Error('unexpected early air '+j.status());
  }
  j.until(()=>headClear(j),100,'up');
  const low=j.p.player.air;expect(low).toBeGreaterThan(0);
  j.until(()=>j.p.player.air===MOVE.airMax,300,'up');return low;
}
function pipeAir(j:Run){
  swimTo(j,10.5,7.0);
  const low=recoverAir(j);expect(low).toBeLessThanOrEqual(60);console.log('Pipe low air before true recovery:',low);
  expect(j.p.player.air).toBe(600);
  swimTo(j,10.5,6.5);swimTo(j,24.5,6.5);
  j.until(()=>surface(j),120,'up');j.until(()=>j.x()>=28.5,80,'right','jump');j.tick(15);j.stand(pipe,5);
  j.walk(34.5);j.stand(pipe,11);
}
function siphonAir(j:Run){
  swimTo(j,14.5,48.5);swimTo(j,19.5,48.5);
  expect(headClear(j),j.status()).toBe(false);
  j.until(()=>j.p.player.air<=60,600,'down');j.until(()=>headClear(j),100,'up');
  const low=j.p.player.air;expect(low).toBeGreaterThan(0);expect(low).toBeLessThanOrEqual(60);console.log('Siphon low air before true recovery:',low);
  j.until(()=>j.p.player.air===600,300,'up');
  swimTo(j,19.5,48.9);swimTo(j,14.5,48.9);
  console.log('siphon reentry after recovery',j.status());
  j.until(()=>j.p.player.cy/TILE<=24.5,320,'up');console.log('siphon elbow',j.status());
  j.until(()=>j.x()>=23.5,120,'right');console.log('siphon shaft',j.status());
  j.until(()=>surface(j),180,'up');console.log('surface',j.status());j.tick(24,'up','jump');j.tick(20);j.stand(siphon,13);
  j.climb(23.5,12);j.stand(siphon,12);
}
function lowerRecovery(j:Run){
  j.until(()=>j.p.player.swimming,90);
  swimTo(j,40.5,29.5);j.until(()=>surface(j),120,'up');j.until(()=>j.x()<=38.5,80,'left','jump');
  j.tick(16);if(j.feet()===26)j.walk(38.5);j.stand(pipe,28);j.walk(39.1,.16);
}
function launch(j:Run,mode:'early'|'late'|'correct'|'short'):void{
  j.walk(39.1,.16);j.stand(pipe,28);
  if(mode==='early'){j.tick(8,'right','jump');j.tick(1,'right','jump','down','attack');j.tick(15,'right','jump');j.tick(30,'right');return;}
  j.tick(24,'right','jump');
  const q=j.p.player;
  if(mode==='late'){
    j.until(()=>q.bottom>L.strike[1]*TILE+2,30,'right');
    j.tick(1,'right','down','attack');j.tick(30,'right');return;
  }
  j.until(()=>q.body.vy>0&&q.bottom>=L.strike[1]*TILE-20&&q.bottom<=L.strike[1]*TILE+2&&j.x()>42.5,30,'right');
  j.tick(1,'right','down','attack');expect([actor(j).phase,q.body.vy]).toEqual(['armed',-MOVE.pogoVel]);
  if(mode==='short'){j.tick(50);return;}
  j.until(()=>actor(j).phase==='landed',44,'right');
}
test('exact physical pairs and gate restrictions, malformed geometry, rooted archive graph both ways',()=>{
  const t=getRoom(tools)!,p=getRoom(pipe)!,s=getRoom(siphon)!,warm={abilities:['swim'] as ('swim')[]},cold={abilities:[] as never[],flags:{'ab:swim':1}};
  const neighbors={pipe:p,tools:t,siphon:s};
  expect(pipeAllows(warm)).toBe(true);expect(pipeAllows(cold)).toBe(false);
  expect(pipePair(t,p)).toBe('tools');expect(pipePair(s,p)).toBe('siphon');
  expect(pipeLinked(p,t,'tools')).toBe(true);expect(pipeLinked(p,s,'siphon')).toBe(true);
  for(const [room,x,y] of [[t,89,6],[p,30,23],[p,13,0],[s,13,50],[s,22,14]] as const){
    expect(pipeGateProof(room,FANN_PIPE_GATE,warm,[x,y],neighbors)).toBe(true);
    expect(pipeGateProof(room,FANN_PIPE_GATE,cold,[x,y],neighbors)).toBe(false);
  }
  expect(pipeCrossing(t,p,'tools','r',90,10)).toBe(true);expect(pipeCrossing(p,t,'tools','l',29,27)).toBe(true);
  expect(pipeCrossing(s,p,'siphon','d',14,51)).toBe(true);expect(pipeCrossing(p,s,'siphon','u',14,-1)).toBe(true);
  expect(pipeCrossing(p,t,'tools','l',29,22)).toBe(false);expect(pipeCrossing(p,s,'siphon','u',12,-1)).toBe(false);
  const damaged={...s,rows:s.rows.map((r,y)=>y===13?r.slice(0,22)+'.'+r.slice(23):r)};
  expect(pipeLinked(p,damaged,'siphon')).toBe(false);expect(pipeGateProof(p,FANN_PIPE_GATE,warm,[13,0],{...neighbors,siphon:damaged})).toBe(false);
  const a=slot();a.visited.push(pipe);a.room=pipe;
  expect(mineCheckpoint(a,pipe,getRoom,getRoom(a.saveId))).toBe(pipe);
  const b=slot();b.visited=['l_cave','r_sogd_names',siphon,pipe,tools,sump];
  expect(mineCheckpoints(b,getRoom)).toMatchObject({[pipe]:true,[tools]:true,[sump]:true,[siphon]:true});
  const fake=slot();fake.visited=[pipe,tools,sump];fake.abilities=['swim'];fake.bosses=[];
  expect(mineCheckpoints(fake,getRoom)).toEqual({});expect(mineCheckpoint(fake,pipe,getRoom)).not.toBe(pipe);
  for(const lang of ['ru','tg','en'] as const)for(const word of Object.values(PIPE_WORDS[lang])){
    expect([...word].filter(c=>c!==' '&&!hasGlyph(c))).toEqual([]);
    expect(wrapText(word,170).every(line=>textWidth(line)<=170)).toBe(true);
  }
});
test('lawful native Pipe Continue from either historical root, invalid archive corrected once',()=>{
  const a=slot();a.visited.push(pipe);a.room=pipe;
  const j=run(deserialize(serialize(a)));j.stand(pipe,11);expect(j.writes).toEqual([]);
  expect(actor(j).phase).toBe('idle');expect(j.s.saveId).toBe('l_cave');
  const b=slot();b.room=pipe;b.visited=['l_cave','r_sogd_names',siphon,pipe,tools];
  const k=run(deserialize(serialize(b)));k.stand(pipe,11);expect(k.writes).toEqual([]);
  expect(expeditionWestGoal(b,pipe,getRoom)?.room).toBe(tools);
  const bad=slot();bad.room=pipe;bad.visited.push(pipe);bad.abilities=['swim'];
  const z=run(bad);expect(z.p.def.id).toBe('l_cave');expect(z.writes).toHaveLength(1);
  expect(z.writes[0]?.room).toBe('l_cave');expect(z.writes[0]?.saveId).toBe('l_cave');
});
test('cold forged Swim from actual old Tools checkpoint cannot pass; isolated reverse and Siphon intake preserve old dry passage',()=>{
  const j=run();j.s.abilities=[];j.s.flags['ab:swim']=1;toolsApproach(j);
  expect(gate(j,89,6).isOpen(j.p)).toBe(false);j.tick(90,'right');j.stand(tools,11);expect(j.x()).toBeLessThan(89);
  j.walk(82.5);j.stand(tools,11);
  // Reverse negative fixtures only; real inbound route independently tested.
  j.at(pipe,[34,27]);expect(gate(j,30,23).isOpen(j.p)).toBe(false);j.tick(90,'left');j.stand(pipe,28);expect(j.x()).toBeGreaterThan(31);
  upperPipe(j);lowerPipe(j);
  j.at(siphon,[26,11]);j.walk(23.5);j.stand(siphon,12);expect(gate(j,22,14).isOpen(j.p)).toBe(false);
  j.down(siphon,14);j.climb(23.5,12);j.walk(26.5);j.stand(siphon,12);
  expect(gate(j,0,6).flag).toBe(FANN_SIPHON_GATE);expect(gate(j,0,6).isOpen(j.p)).toBe(false);
});
test('real old Tools→Pipe with Swim+Pogo, early short late misses and water recovery, genuine strike lands f23 and no reward',()=>{
  const j=run();j.s.abilities=['swim','pogo'];const old=JSON.parse(JSON.stringify(j.s.flags)),light=j.p.light;
  toolsApproach(j);enterPipe(j);const a=actor(j);
  for(const mode of ['early','late','short'] as const){
    launch(j,mode);expect(a.phase).toBe(mode==='short'?'miss':'idle');lowerRecovery(j);
    expect(j.p.hp).toBe(5);
  }
  launch(j,'correct');j.stand(pipe,23);expect(a.phase).toBe('landed');expect(j.p.toast?.text).toBe(PIPE_WORDS.en.landed);
  expect([j.s.flags,j.s.coins,j.s.collected,j.s.saveId,j.p.light,j.p.hp,j.writes.length]).toEqual([old,71,['older-item'],'l_cave',light,5,0]);
  j.tick(2,'down','jump');j.until(()=>j.p.player.swimming,120);lowerRecovery(j);
  j.walk(34.5);j.until(()=>j.p.def.id===tools,100,'left');j.tick(12);j.stand(tools,11);
  j.until(()=>j.p.def.id===pipe,130,'right');j.tick(9,'right');j.stand(pipe,28);
  expect(actor(j).phase).toBe('idle');
});
test('real Swim-only ordinary bypass Tools→Pipe→Siphon new dry intake and both wet seams, two low-air recoveries, old gate stays cold',()=>{
  const j=run();j.s.abilities=['swim'];j.s.bosses=[];const old=JSON.parse(JSON.stringify(j.s.flags)),light=j.p.light;
  toolsApproach(j);enterPipe(j);expect(actor(j).phase).toBe('idle');
  // Without Pogo, even a real Down+Attack at the known contact and a real
  // surface jump cannot take the f23 ledge; regular travel remains possible.
  j.walk(39.1,.16);j.tick(24,'right','jump');j.tick(5,'right');j.tick(1,'right','down','attack');
  j.until(()=>j.p.player.swimming,100,'right');expect(actor(j).phase).toBe('idle');
  swimTo(j,49.5,29.5);j.until(()=>surface(j),100,'up');j.tick(24,'up','jump');j.tick(30);
  expect(j.feet(),j.status()).not.toBe(23);expect(actor(j).phase).toBe('idle');
  lowerRecovery(j);upperPipe(j);highWater(j);pipeAir(j);
  highWater(j);j.until(()=>j.p.def.id===siphon,150,'up');
  expect(Math.abs(j.p.player.body.vy)).toBeLessThanOrEqual(MOVE.swimSpeed+.15);
  siphonAir(j);expect(gate(j,0,6).isOpen(j.p)).toBe(false);expect(gate(j,133,0).isOpen(j.p)).toBe(false);
  j.walk(23.5);j.stand(siphon,12);expect(gate(j,22,14).isOpen(j.p)).toBe(true);
  j.tick(2,'down','jump');j.until(()=>j.p.player.swimming,90,'down');
  swimTo(j,23.5,24.5);swimTo(j,14.5,24.5);swimTo(j,14.5,49.0);
  j.until(()=>j.p.def.id===pipe,100,'down');expect(Math.abs(j.p.player.body.vy)).toBeLessThanOrEqual(MOVE.swimSpeed+.15);
  j.tick(7,'down');swimTo(j,14.5,6.5);pipeAir(j);
  lowerPipe(j);j.until(()=>j.p.def.id===tools,110,'left');j.tick(12);j.stand(tools,11);
  expect([j.p.hp,j.s.flags,j.s.coins,j.s.collected,j.s.saveId,j.p.light,j.writes.length]).toEqual([5,old,71,['older-item'],'l_cave',light,0]);
});
