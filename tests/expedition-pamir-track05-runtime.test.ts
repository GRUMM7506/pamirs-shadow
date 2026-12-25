import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {Gate} from '../src/game/entities/mech';
import {PamirTrackIceRebound} from '../src/game/entities/pamir-track-ice-rebound';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import {PAMIR_TRACK05_ROOM as track,PAMIR_TRACK05_GATE} from '../src/world/pamir-track05-route';
import {PAMIR_TRACK04_ROOM as four,PAMIR_TRACK04_LAYOUT as F4} from '../src/world/pamir-track04-route';
import {PAMIR_TRACK03_ROOM as three} from '../src/world/pamir-track03-route';
import {PAMIR_TRACK02_ROOM as two} from '../src/world/pamir-track02-route';
import {PAMIR_TRACK_ROOM as one} from '../src/world/pamir-track-route';
import {WATCH_REAR_ROOM as rear} from '../src/world/expedition-watch-rear';
import {SNOW_BOWL_ROOM} from '../src/world/expedition-snow-bowl';
import {OBSERVATORY_BEACON_ROOM} from '../src/world/observatory-beacon-route';
import {OBSERVATORY as O} from '../src/world/observatory';
import {trackFiveLinked,trackFiveCrossing,trackFiveGateProof,trackFiveCheckpoint} from '../src/story/expedition-pamir-track-five-route';
import {TRACK_ICE_WORDS} from '../src/story/expedition-pamir-track-five';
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
 const s=newSave();s.room=four;s.saveId='c_roof';s.visited=['c_roof',rear,one,two,three,four];s.difficulty='normal';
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
      if(i>0&&p.player.onGround&&feet()===f&&close()){tick(5);return;}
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



function trial(j:Run):PamirTrackIceRebound{
 const a=j.p.ents.find(e=>e instanceof PamirTrackIceRebound);
 if(!(a instanceof PamirTrackIceRebound))throw Error('missing trial '+j.status());
 return a;
}
function live(){
 return {rear:getRoom(rear),track:getRoom(one),bowl:getRoom(SNOW_BOWL_ROOM),beacon:getRoom(OBSERVATORY_BEACON_ROOM)};
}
test('exact true side pair, strict native gate proof and rooted old independent archives',()=>{
 const s=slot(),n=live(),a=getRoom(four),b=getRoom(track);
 if(!a||!b)throw Error('rooms absent');
 expect(trackFiveLinked(a,b)).toBe(true);expect(trackFiveCrossing(a,b,'l',29,59)).toBe(true);expect(trackFiveCrossing(b,a,'r',90,9)).toBe(true);
 expect(trackFiveCrossing(b,a,'r',90,5)).toBe(false);expect(trackFiveLinked(a,{...b,rows:b.rows.map((r,i)=>i===11?r.slice(0,89)+'.':r)})).toBe(false);
 expect(trackFiveCheckpoint(s,n,getRoom(two),getRoom(three),a,b)).toBe(four);
 s.visited.push(track);expect(trackFiveCheckpoint(s,n,getRoom(two),getRoom(three),a,b)).toBe(track);
 const alt=slot(true);alt.visited.push(track);expect(trackFiveCheckpoint(alt,n,getRoom(two),getRoom(three),a,b)).toBe(track);
 expect(trackFiveCheckpoint({...alt,visited:[one,two,three,four,track]},n,getRoom(two),getRoom(three),a,b)).not.toBe(track);
 s.abilities=['double'];s.flags['ab:hook']=1;expect(trackFiveGateProof(a,PAMIR_TRACK05_GATE,s,[30,57],a,b)).toBe(false);
 s.abilities=['hook'];s.bosses=['dark'];for(const bad of ['1',0,-1,Infinity,NaN,false]){
   s.flags['boss:leopard']=bad as number;expect(trackFiveGateProof(b,PAMIR_TRACK05_GATE,s,[89,6],a,b)).toBe(false);
 }
 s.flags['boss:leopard']=true as unknown as number;expect(trackFiveGateProof(b,PAMIR_TRACK05_GATE,s,[89,6],a,b)).toBe(true);
 for(const w of Object.values(TRACK_ICE_WORDS))for(const line of Object.values(w))for(const ch of line)expect(ch===' '||hasGlyph(ch),ch).toBe(true);
},85000);
function priorMouth(j:Run){
 j.stand(four,12);fine(j,32.5,12);
 for(const f of [...F4.shaft.treads.slice(1),62])j.down(four,f);
 fine(j,32.5,62);
}
function enter(j:Run){
 j.until(()=>j.p.def.id===track,90,'left');j.tick(10);j.stand(track,11);
}
function control(j:Run){
 fine(j,82.5,11);fine(j,74.5,11);fine(j,66.5,13);fine(j,59.5,13);j.climb(57.5,10);
 fine(j,48.5,10);fine(j,44.5,13);fine(j,30.5,13);j.climb(28.5,11);fine(j,21.5,11);
 for(const f of [14,17,20,23,26,29,32,35,38,40])j.down(track,f);
 j.until(()=>j.x()>=31.8,150,'right');j.until(()=>j.p.player.body.vx<=0,90,'left');j.tick(4);console.log('control stance',j.status(),j.p.player.body.vx);j.stand(track,40);
}
function approach(j:Run,hold=9){
 const a=trial(j);j.up();expect(a.phase).toBe('armed');
 j.until(()=>j.x()>=43.5,130,'right');j.stand(track,40);expect(j.p.player.onIce).toBe(true);
 j.tick(1,'right','jump');expect(a.phase).toBe('flight');expect(a.momentum).toBeGreaterThanOrEqual(1.6);
 j.tick(hold,'right','jump');
}
function strike(j:Run,at=47.25){
 j.until(()=>j.x()>=at,60,'right');j.tick(1,'right','down','attack');
 console.log('strike',j.status(),trial(j).phase,trial(j).strikeWitness,j.p.player.body.vy);
}
function recover(j:Run){
 if(j.feet()===43){fine(j,51.5,43);j.tick(2);j.until(()=>j.feet()<=39.95,45,'jump');j.until(()=>j.x()<=49.5,60,'left','jump');j.stand(track,40);j.until(()=>j.x()<=46.5,90,'left');j.stand(track,42);}
 if(j.feet()===47){fine(j,45.5,47);j.climb(45.5,44);}
 if(j.feet()===44)j.climb(45.5,42);
 if(j.feet()===42){
   fine(j,44.5,42);j.tick(2);j.until(()=>j.feet()<=39.95,45,'jump');j.until(()=>j.x()<=42.5,60,'left','jump');j.stand(track,40);
 }
 j.until(()=>j.x()<=37.2,130,'left');j.until(()=>j.p.player.body.vx>=0,90,'right');j.tick(4);console.log('retry stance',j.status(),j.p.player.body.vx);
}
function retreat(j:Run){
 fine(j,21.5,40);for(const f of [38,35,32,29,26,23,20,17,14,11])j.climb(21.5,f);
 fine(j,28.5,11);fine(j,32.5,13);fine(j,45.5,13);j.climb(48.5,10);
 fine(j,57.5,10);fine(j,60.5,13);fine(j,70.5,13);j.climb(73.5,11);fine(j,82.5,11);
 j.until(()=>j.p.def.id===four,100,'right');j.tick(10);j.stand(four,62);
 fine(j,32.5,62);for(const f of [60,57,54,51,48,45,42,39,36,33,30,27,24,21,18,15,12])j.climb(32.5,f);
 fine(j,20.5,12);j.stand(four,12);
}
test('actual reciprocal old04 route, true icy ground launch strike and reversal, late and low misses, no reward or persistent key',()=>{
 const s=slot(),j=run(s),p=j.p;s.abilities=['hook'];priorMouth(j);enter(j);control(j);
 const a=trial(j),toast=vi.spyOn(p,'toastMsg');j.up();expect(a.phase).toBe('idle');expect(toast).toHaveBeenCalledWith(TRACK_ICE_WORDS.en.need,expect.anything());
 s.abilities=['hook','pogo'];
 approach(j,9);j.tick(1,'right','down','attack');j.tick(60,'right');j.until(()=>p.player.onGround,90);expect(a.strikeWitness).toBe(false);expect(a.earned).toBe(false);expect(j.feet()).toBe(43);
 const early=p.roomTime;recover(j);console.log('early catch return',p.roomTime-early);expect(p.roomTime-early).toBeLessThan(240);
 approach(j,5);strike(j);j.until(()=>p.player.onGround&&j.feet()>=44,90,'right');expect(a.strikeWitness).toBe(false);expect(a.phase).toBe('miss');
 const late=p.roomTime;recover(j);console.log('late catch return',p.roomTime-late,j.status());expect(p.roomTime-late).toBeLessThan(240);
 approach(j,7);strike(j);expect(a.strikeWitness).toBe(true);j.until(()=>p.player.onGround&&j.feet()>=42,100,'left');expect(a.earned).toBe(false);expect(j.feet()).toBe(42);
 const low=p.roomTime;recover(j);console.log('low catch return',p.roomTime-low,j.status());expect(p.roomTime-low).toBeLessThan(240);
 approach(j,12);j.until(()=>p.player.onGround&&p.player.body.vy>=0,100,'right','jump');
 expect(j.feet()).toBe(37);expect(a.strikeWitness).toBe(false);expect(a.earned).toBe(false);
 console.log('direct arrival no strike',j.status(),a.phase);j.until(()=>j.x()<=45.5,80,'left');j.tick(8);j.until(()=>p.player.onGround,80);if(j.feet()===37)j.down(track,42);recover(j);
 const before={flags:{...s.flags},coins:s.coins,collected:[...s.collected],light:p.light},count=j.writes.length,gain=vi.spyOn(p,'gainLight');
 approach(j,9);strike(j);expect(a.strikeWitness).toBe(true);expect(p.player.body.vy).toBe(-5.2);
 j.until(()=>p.player.onGround&&p.player.body.vy>=0&&j.feet()===37,100,'left');
 console.log('actual rebound',j.status(),a.phase,a.reverseDistance);
 expect(a.earned).toBe(true);expect(a.reversalWitness).toBe(true);expect(a.reverseDistance).toBeGreaterThanOrEqual(TILE);
 fine(j,45.5,37);j.up();expect(toast).toHaveBeenCalledWith(TRACK_ICE_WORDS.en.done,expect.anything());j.up();
 expect({flags:s.flags,coins:s.coins,collected:s.collected,light:p.light}).toEqual(before);expect(j.writes.length).toBe(count);expect(gain).not.toHaveBeenCalled();
 // Drop onto the ordinary lower supports and retreat without Pogo.
 s.abilities=['hook'];j.down(track,42);recover(j);retreat(j);
 const restored=deserialize(serialize(s));restored.abilities=['wall','swim','double','hook'];restored.room=track;
 const ok=run(restored);ok.stand(track,11);expect(ok.x()).toBe(82.5);expect(trial(ok).earned).toBe(false);
},85000);
test('cold both side gates independently block and reopen, true overlapping body safe, old Observatory lawful archive and durable fallback',()=>{
 const s=slot(true),j=run(s),p=j.p;s.abilities=['hook'];priorMouth(j);
 const left=gate(j,30,57);expect(left.solid.active).toBe(false);
 s.abilities=[];s.flags['ab:hook']=1;j.tick(4);expect(left.solid.active).toBe(true);j.tick(60,'left');j.stand(four,62);expect(j.x()).toBeGreaterThan(30);
 s.abilities=['hook'];s.bosses=[];s.flags['boss:leopard']='1' as unknown as number;j.tick(4);expect(left.solid.active).toBe(true);
 s.bosses=['leopard'];j.tick(34);expect(left.solid.active).toBe(false);
 j.until(()=>p.player.x<31*TILE&&p.player.x+p.player.body.w>30*TILE,60,'left');s.abilities=[];j.tick(1);expect(left.solid.active).toBe(false);
 s.abilities=['hook'];enter(j);fine(j,82.5,11);const right=gate(j,89,6);s.bosses=[];j.tick(4);expect(right.solid.active).toBe(true);
 j.tick(60,'right');j.stand(track,11);expect(j.x()).toBeLessThan(89);
 s.bosses=['leopard'];j.tick(34);expect(right.solid.active).toBe(false);
 j.until(()=>p.player.x+p.player.body.w>89*TILE&&p.player.x<90*TILE,60,'right');s.abilities=[];j.tick(1);expect(right.solid.active).toBe(false);
 s.abilities=['hook'];j.until(()=>p.def.id===four,90,'right');j.tick(12);j.stand(four,62);
 const raw=deserialize(serialize(s));raw.abilities=['hook','double'];raw.room=track;
 const ok=run(raw);ok.stand(track,11);expect(ok.x()).toBe(82.5);
 const bad=deserialize(serialize(raw));bad.visited=bad.visited.filter(id=>id!==track);
 const fallback=run(bad);fallback.stand(four,12);expect(fallback.x()).toBe(20.5);
},85000);
