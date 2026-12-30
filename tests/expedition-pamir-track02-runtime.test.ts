import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {Gate} from '../src/game/entities/mech';
import {PamirTrackTrial} from '../src/game/entities/pamir-track-trial';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import {PAMIR_TRACK_LAYOUT as O1,PAMIR_TRACK_ROOM as one} from '../src/world/pamir-track-route';
import {WATCH_REAR_ROOM as rear} from '../src/world/expedition-watch-rear';
import {SNOW_BOWL_ROOM} from '../src/world/expedition-snow-bowl';
import {OBSERVATORY_BEACON_ROOM} from '../src/world/observatory-beacon-route';
import {OBSERVATORY as O} from '../src/world/observatory';
import {trackAllows,trackCheckpoint} from '../src/story/expedition-pamir-track-route';
import {trackTwoLinked,trackTwoCrossing,trackTwoGateProof,trackTwoCheckpoint} from '../src/story/expedition-pamir-track-two-route';
import {PAMIR_TRACK02_LAYOUT as L,PAMIR_TRACK02_ROOM as two,PAMIR_TRACK02_GATE,pamirTrack02Wind,PAMIR_TRACK02_WIND} from '../src/world/pamir-track02-route';
import {PamirTrackGust} from '../src/game/entities/pamir-track-gust';
import {TRACK_GUST_WORDS,trackGustValue,trackGustDeclining,type GustIndex} from '../src/story/expedition-pamir-track-two';
import {getRoom} from '../src/world/world';
import {hasGlyph} from '../src/gfx/font';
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


function slot(beacon=false):Save{
 const s=newSave();s.room=one;s.saveId='c_roof';s.visited=['c_roof',rear,one];s.difficulty='normal';
 s.abilities=beacon?['hook','double']:['wall','swim','double','hook'];
 s.bosses=beacon?['leopard']:['dark','leopard'];s.coins=77;s.collected=['old'];
 s.flags=beacon?{[O.shutter]:1}:{'sogd_public:open':1,'design:lift':1,'design:west':1,'design:net':1};
 return s;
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
function gate(j:Run,x:number,y:number):Gate{
  const e=j.p.ents.find(a=>a instanceof Gate&&a.x===x*TILE&&a.y===y*TILE);
  if(!(e instanceof Gate))throw Error('missing gate '+x+'/'+y+' '+j.status());
  return e;
}
function fine(j:Run,target:number,f:number){
  for(let i=0;i<350;i++){
    if(Math.abs(j.x()-target)<.125&&j.p.player.onGround&&j.feet()===f){j.tick(4);return;}
    j.tick(1,...(Math.abs(j.x()-target)<.125?[]:[j.x()<target?'right' as const:'left' as const]));
  }
  throw Error('fine '+target+'/'+f+' '+j.status());
}

function actor(j:Run):PamirTrackTrial{
 const a=j.p.ents.find(e=>e instanceof PamirTrackTrial);
 if(!(a instanceof PamirTrackTrial))throw Error('missing actor '+j.status());
 return a;
}
function live(){
 return {rear:getRoom(rear),track:getRoom(one),bowl:getRoom(SNOW_BOWL_ROOM),beacon:getRoom(OBSERVATORY_BEACON_ROOM)};
}

function gust(j:Run):PamirTrackGust{
 const a=j.p.ents.find(e=>e instanceof PamirTrackGust);
 if(!(a instanceof PamirTrackGust))throw Error('missing gust '+j.status());
 return a;
}
function oneToCollar(j:Run){
 j.stand(one,11);fine(j,13.5,11);for(const f of O1.shaft.treads.slice(1))j.down(one,f);
 fine(j,17.5,43);const a=actor(j);j.up();expect(a.phase).toBe('ready');
 j.until(()=>a.phase==='outbound',90,'right');j.until(()=>j.p.player.cx-a.sledX>=46,50,'right');j.tick(1);
 j.until(()=>j.x()>=31.5,90);j.tick(3,'right');expect(a.windowOpen).toBe(true);
 j.tick(1,'right','jump');expect(a.released).toBe(true);j.until(()=>a.deckOpen,80,'right','jump');j.stand(one,40);
 j.walk(54.5);fine(j,57.5,43);fine(j,58.5,45);
}
function oneToTwo(j:Run){
 oneToCollar(j);j.until(()=>j.p.def.id===two,80,'right');j.stand(two,28);
}
function lowerShaft(j:Run){
 fine(j,38.5,28);j.climb(41.5,25);fine(j,52.5,25);fine(j,55.5,28);fine(j,66.5,28);j.climb(69.5,25);fine(j,77.5,25);fine(j,80.5,28);
 fine(j,85.5,28);for(const f of L.shaft.treads.slice(0,-1).reverse())j.climb(85.5,f);
}
function shaftLower(j:Run){
 fine(j,85.5,10);for(const f of L.shaft.treads.slice(1))j.down(two,f);
 fine(j,80.5,28);j.climb(77.5,25);fine(j,69.5,25);fine(j,66.5,28);fine(j,54.5,28);j.climb(52.5,25);fine(j,41.5,25);fine(j,38.5,28);
}
function waitFor(j:Run,i:GustIndex,weak:boolean){
 // Real native time advances from sheltered flag, never set time directly.
 j.until(()=>weak?
   trackGustDeclining(i,j.p.time+25)&&Math.abs(trackGustValue(i,j.p.time+25))<=PAMIR_TRACK02_WIND*.63&&
   Math.abs(trackGustValue(i,j.p.time+25))>=PAMIR_TRACK02_WIND*.55:
   Math.abs(trackGustValue(i,j.p.time+25))>=PAMIR_TRACK02_WIND*.98,400);
}
function jumpGap(j:Run,i:GustIndex,dir:'right'|'left'){
 const a=gust(j),edge=i===0?23.5:dir==='left'?98.5:94.5;
 j.until(()=>dir==='right'?j.x()>=edge:j.x()<=edge,100,dir);
 expect(j.p.wind()).toBe(pamirTrack02Wind(j.p.player.cx,j.p.player.cy,j.p.time));
 const launch=[j.x(),j.p.time,j.p.wind(),a.crossings,a.phase];
 j.tick(1,dir,'jump');const witness=a.flight;expect(witness,JSON.stringify(launch)).not.toBeNull();
 j.tick(32,dir,'jump');j.until(()=>j.p.player.onGround&&j.p.player.body.vy>=0,90);
 console.log('gap launch',launch,'land',j.status(),'actor',a.phase,a.crossings,a.waningWitnesses);
}
test('new strict physical pair, both genuine old archive roots, no raw Hook/boss substitution or guessed visited chain',()=>{
 const n=live(),r=n.track!,t=getRoom(two)!,s=slot();
 expect(trackCheckpoint(s,n)).toBe(one);expect(trackTwoLinked(r,t)).toBe(true);
 expect(trackTwoCrossing(r,t,'r',60,42)).toBe(true);expect(trackTwoCrossing(t,r,'l',-1,25)).toBe(true);
 expect(trackTwoCrossing(t,r,'l',-1,28)).toBe(false);
 expect(trackTwoLinked(r,{...t,ents:t.ents?.filter(e=>e.type!=='gate')})).toBe(false);
 s.visited.push(two);expect(trackTwoCheckpoint(s,n,t)).toBe(two);
 expect(trackTwoCheckpoint({...s,visited:[two]},n,t)).not.toBe(two);
 const b=slot(true);b.visited.push(two);expect(trackTwoCheckpoint(b,n,t)).toBe(two);
 s.abilities=['wall','swim','double'];s.flags['ab:hook']=1;expect(trackTwoGateProof(r,PAMIR_TRACK02_GATE,s,[59,40],r,t)).toBe(false);
 s.abilities.push('hook');s.bosses=['dark'];for(const bad of ['1',0,-1,NaN,Infinity,false]){
  s.flags['boss:leopard']=bad as number;expect(trackAllows(s)).toBe(false);
  expect(trackTwoGateProof(t,PAMIR_TRACK02_GATE,s,[0,23],r,t)).toBe(false);
 }
 s.flags['boss:leopard']=true as unknown as number;expect(trackTwoGateProof(t,PAMIR_TRACK02_GATE,s,[0,23],r,t)).toBe(true);
 for(const w of Object.values(TRACK_GUST_WORDS))for(const line of Object.values(w))for(const ch of line)expect(ch===' '||hasGlyph(ch),ch).toBe(true);
},85000);
test('actual old Sled archive to 02 and real ordered opposing gust passes, fold and safe retreat to reset 01',()=>{
 const s=slot(),j=run(s),p=j.p;expect(p.def.id).toBe(one);s.abilities=['hook'];oneToTwo(j);
 const a=gust(j);j.walk(21.5);fine(j,21.5,28);
 expect(p.wind()).toBe(0);j.up();expect(a.phase).toBe('outward');
 waitFor(j,0,false);jumpGap(j,0,'right');expect(a.crossings).toBe(0);expect(j.feet()).toBeGreaterThan(28);
 const early=p.roomTime;
 j.climb(24.5,30);j.climb(22.5,28);fine(j,21.5,28);
 console.log('lower catch recovery ticks',p.roomTime-early);
 waitFor(j,0,true);jumpGap(j,0,'right');expect(a.crossings).toBe(1);j.stand(two,28);
 lowerShaft(j);fine(j,91.5,10);jumpGap(j,1,'right');expect(a.crossings).toBe(2);j.stand(two,10);
 j.walk(100.5);fine(j,100.5,10);j.up();expect(a.turnWitness).toBe(true);
 waitFor(j,1,false);jumpGap(j,1,'left');expect(a.crossings).toBe(2);expect(j.feet()).toBeGreaterThan(10);
 const late=p.roomTime;
 j.climb(97.5,13);fine(j,97.2,13);j.tick(1);
 for(let i=0;i<45&&j.feet()>9.95;i++){const keys:Action[]=['jump'];if(j.x()>97.3)keys.push('left');else if(j.x()<97.05)keys.push('right');j.tick(1,...keys);}
 expect(j.feet()).toBeLessThanOrEqual(9.95);j.until(()=>j.x()>=99.5,50,'right','jump');j.until(()=>j.p.player.onGround&&j.feet()===10,100);
 fine(j,100.5,10);console.log('upper near recovery ticks',p.roomTime-late);expect(p.roomTime-late).toBeLessThan(240);
 // A genuinely weak but rising flow permits a physical landing; it is
 // still the wrong phase and must not produce the optional final proof.
 j.until(()=>!trackGustDeclining(1,p.time+25)&&Math.abs(trackGustValue(1,p.time+25))>=PAMIR_TRACK02_WIND*.52&&
   Math.abs(trackGustValue(1,p.time+25))<=PAMIR_TRACK02_WIND*.58,400);
 jumpGap(j,1,'left');j.stand(two,10);expect(a.crossings).toBe(2);expect(a.phase).toBe('miss');
 // Actual helpful return to the same flag, not an invented shortcut.
 fine(j,91.5,10);j.until(()=>j.x()>=94.5,100,'right');j.tick(1,'right','jump');j.tick(32,'right','jump');j.stand(two,10);
 expect(a.crossings).toBe(2);fine(j,100.5,10);
 waitFor(j,1,true);jumpGap(j,1,'left');expect(a.crossings).toBe(3);j.stand(two,10);
 expect([a.waningWitnesses[0],a.waningWitnesses[2]]).toEqual([true,true]);
 j.walk(74.5);fine(j,74.5,10);const before={flags:{...s.flags},coins:s.coins,collected:[...s.collected]},count=j.writes.length;
 j.tick(4,'up');expect(a.phase).toBe('folding');j.tick(1);expect(a.phase).toBe('ready');expect(a.foldProgress).toBe(0);
 j.tick(40,'up');expect(a.phase).toBe('folded');expect(a.foldProgress).toBe(1);
 j.up();expect({flags:s.flags,coins:s.coins,collected:s.collected}).toEqual(before);expect(j.writes.length).toBe(count);expect(p.hp).toBe(5);
 shaftLower(j);fine(j,27.5,28);j.until(()=>j.x()<=27.5,100,'left');j.tick(1,'left','jump');j.until(()=>j.x()<=22.5,90,'left','jump');j.stand(two,28);
 j.until(()=>p.def.id===one,200,'left');j.stand(one,45);expect(actor(j).deckOpen).toBe(false);
 fine(j,58.5,45);j.climb(57.5,43);j.tick(2);j.until(()=>j.feet()<=39.95,45,'jump');j.until(()=>j.x()<=55.5,40,'left','jump');j.stand(one,40);
 j.until(()=>j.x()<=48.5,100,'left');j.until(()=>p.player.onGround&&j.feet()===48,100);
 j.until(()=>j.x()<=25.5,240,'left');j.tick(1,'left','jump');j.until(()=>j.x()<=21.5,60,'left','jump');j.until(()=>p.player.onGround&&j.feet()===46,100,'jump');
 j.tick(1);j.tick(1,'left','jump');j.until(()=>j.x()<=17.5,50,'left','jump');j.until(()=>p.player.onGround&&j.feet()===43,100,'jump');expect(p.hp).toBe(5);
},85000);
test('actual second seam with each cold proof, real body overlap and restored old independent legal address',()=>{
 const s=slot(true),j=run(s),p=j.p;expect(p.def.id).toBe(one);s.abilities=['hook'];oneToCollar(j);
 const g=gate(j,59,40);s.abilities=[];s.flags['ab:hook']=1;j.tick(4);expect(g.solid.active).toBe(true);
 j.tick(60,'right');j.stand(one,45);
 s.abilities=['hook'];s.bosses=[];s.flags['boss:leopard']='1' as unknown as number;j.tick(4);expect(g.solid.active).toBe(true);
 j.tick(20,'right');expect(p.def.id).toBe(one);
 s.bosses=['leopard'];j.tick(34);expect(g.solid.active).toBe(false);
 j.until(()=>p.player.x+p.player.body.w>59*TILE&&p.player.cx<60*TILE,80,'right');
 s.abilities=[];j.tick(1);expect(g.solid.active).toBe(false);expect(p.def.id).toBe(one);
 j.until(()=>p.player.x+p.player.body.w<=59*TILE,80,'left');j.tick(4);expect(g.solid.active).toBe(true);
 s.abilities=['hook'];j.tick(34);j.until(()=>p.def.id===two,100,'right');j.stand(two,28);
 const rev=gate(j,0,23);j.walk(5.5);fine(j,5.5,28);s.abilities=[];j.tick(4);expect(rev.solid.active).toBe(true);
 j.tick(80,'left');j.stand(two,28);s.abilities=['hook'];j.tick(34);expect(rev.solid.active).toBe(false);
 const imported=deserialize(serialize(s));imported.abilities=['hook','double'];imported.room=two;
 expect(trackTwoCheckpoint(imported,live(),getRoom(two))).toBe(two);
 const ret=run(imported);ret.stand(two,28);expect(ret.x()).toBe(5.5);expect(gust(ret).phase).toBe('idle');
 const absent=deserialize(serialize(imported));absent.visited=absent.visited.filter(id=>id!==two);
 expect(trackTwoCheckpoint(absent,live(),getRoom(two))).toBe(one);const old=run(absent);old.stand(one,11);expect(old.x()).toBe(5.5);
 const malformed=deserialize(serialize(imported));malformed.bosses=[];malformed.flags['boss:leopard']='1' as unknown as number;
 expect(trackTwoCheckpoint(malformed,live(),getRoom(two))).not.toBe(two);const denied=run(malformed);expect(denied.p.def.id).not.toBe(two);
 j.until(()=>p.def.id===one,100,'left');j.stand(one,45);expect(actor(j).deckOpen).toBe(false);
},85000);
