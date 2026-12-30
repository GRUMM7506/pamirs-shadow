import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {Gate} from '../src/game/entities/mech';
import {PamirTrackGlove} from '../src/game/entities/pamir-track-glove';
import {PamirTrackGust} from '../src/game/entities/pamir-track-gust';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import {PAMIR_TRACK03_ROOM as track,PAMIR_TRACK03_GATE} from '../src/world/pamir-track03-route';
import {PAMIR_TRACK02_ROOM as two,PAMIR_TRACK02_LAYOUT as T2,PAMIR_TRACK02_WIND} from '../src/world/pamir-track02-route';
import {PAMIR_TRACK_ROOM as one} from '../src/world/pamir-track-route';
import {WATCH_REAR_ROOM as rear} from '../src/world/expedition-watch-rear';
import {SNOW_BOWL_ROOM} from '../src/world/expedition-snow-bowl';
import {OBSERVATORY_BEACON_ROOM} from '../src/world/observatory-beacon-route';
import {OBSERVATORY as O} from '../src/world/observatory';
import {trackAllows} from '../src/story/expedition-pamir-track-route';
import {trackTwoCheckpoint} from '../src/story/expedition-pamir-track-two-route';
import {trackThreeLinked,trackThreeCrossing,trackThreeGateProof,trackThreeCheckpoint} from '../src/story/expedition-pamir-track-three-route';
import {trackGustDeclining,trackGustValue} from '../src/story/expedition-pamir-track-two';
import {TRACK_GLOVE_WORDS} from '../src/story/expedition-pamir-track-three';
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
 const s=newSave();s.room=two;s.saveId='c_roof';s.visited=['c_roof',rear,one,two];s.difficulty='normal';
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

function glove(j:Run):PamirTrackGlove{
 const a=j.p.ents.find(e=>e instanceof PamirTrackGlove);
 if(!(a instanceof PamirTrackGlove))throw Error('missing glove '+j.status());
 return a;
}
function live(){
 return {rear:getRoom(rear),track:getRoom(one),bowl:getRoom(SNOW_BOWL_ROOM),beacon:getRoom(OBSERVATORY_BEACON_ROOM)};
}
function twoToRoof(j:Run){
 j.stand(two,28);j.walk(21.5);fine(j,21.5,28);
 j.until(()=>trackGustDeclining(0,j.p.time+25)&&Math.abs(trackGustValue(0,j.p.time+25))<=PAMIR_TRACK02_WIND*.63&&
    Math.abs(trackGustValue(0,j.p.time+25))>=PAMIR_TRACK02_WIND*.55,400);
 j.until(()=>j.x()>=23.5,100,'right');j.tick(1,'right','jump');j.tick(32,'right','jump');j.stand(two,28);
 fine(j,38.5,28);j.climb(41.5,25);fine(j,52.5,25);fine(j,55.5,28);fine(j,66.5,28);j.climb(69.5,25);fine(j,77.5,25);fine(j,80.5,28);
 fine(j,85.5,28);for(const f of T2.shaft.treads.slice(0,-1).reverse())j.climb(85.5,f);
 fine(j,78.5,10);j.climb(78.5,7);j.climb(78.5,4);fine(j,74.5,4);
}
function enter(j:Run){
 j.tick(2,'jump');j.until(()=>j.p.def.id===track||j.p.player.onGround&&j.feet()===3&&j.p.player.body.vy>=0,80,'jump');
 if(j.p.def.id===two){j.stand(two,3);j.tick(1);j.tick(1,'jump');j.until(()=>j.p.def.id===track,80,'jump');}
 j.tick(45);j.until(()=>j.p.player.onGround,80);if(j.feet()===32)j.climb(44.5,30);
 j.stand(track,30);fine(j,44.5,30);
 for(const f of [27,24,21,18,15])j.climb(44.5,f);
 j.walk(67.5);fine(j,67.5,15);
}
function swap(j:Run){
 const a=glove(j);j.up();expect(a.phase).toBe('armed');
 j.tick(1,'right','jump');j.until(()=>j.p.player.wallDir===1,45,'right','jump');
 j.tick(1,'right');expect(a.contactSides).toEqual([1]);
 j.tick(1,'left','jump');expect(a.wallJumps).toBe(1);
 j.until(()=>j.p.player.wallDir===-1,60,'left','jump');j.tick(1,'left');expect(a.contactSides).toEqual([1,-1]);
 j.tick(1,'right','jump');expect(a.wallJumps).toBe(2);
 j.until(()=>j.p.player.onGround&&j.p.player.body.vy>=0,80,'right','jump');j.stand(track,8);
}
function dash(j:Run,delay:number){
 const a=glove(j);j.tick(1,'right');j.until(()=>j.x()>=77.5,120,'right');j.stand(track,8);
 expect(a.iceWitness).toBe(true);
 const releasedAt=j.p.roomTime;j.tick(1,'right','jump');expect(a.iceLaunch).toBe(true);
 if(delay)j.tick(delay,'right','jump');
 const dashedAt=j.p.roomTime;j.tick(1,'right','dash','jump');
 if(delay===0||delay===45){
   j.until(()=>j.p.player.state!=='dash',24,'right','jump');
   j.until(()=>j.p.player.onGround&&j.p.player.body.vy>=0,120,'left');
 }else j.until(()=>j.p.player.onGround&&j.p.player.body.vy>=0,120,'right','jump');
 console.log('dash phase',delay,j.status(),a.phase,a.wallJumps,a.dashWitness,a.dashDistance);return {releasedAt,dashedAt};
}
function retry(j:Run){
 const t=j.p.roomTime;
 j.stand(track,15);
 j.until(()=>j.x()<=67.8,240,'left');j.tick(8);fine(j,67.5,15);
 console.log('retry from catch',j.p.roomTime-t);expect(j.p.roomTime-t).toBeLessThan(240);
}
test('exact physical new pair, intentional inward plank, two independent old archive roots and malformed proof denied',()=>{
 const n=live(),b=getRoom(two)!,c=getRoom(track)!,s=slot();
 expect(trackTwoCheckpoint(s,n,b)).toBe(two);expect(trackThreeLinked(b,c)).toBe(true);
 expect(trackThreeCrossing(b,c,'u',74,-1)).toBe(true);expect(trackThreeCrossing(c,b,'d',44,34)).toBe(true);
 expect(trackThreeCrossing(c,b,'d',47,34)).toBe(false);
 const wrong={...c,rows:c.rows.map((row,y)=>y===32?row.slice(0,43)+'....'+row.slice(47):row)};
 expect(trackThreeLinked(b,wrong)).toBe(false);
 s.visited.push(track);expect(trackThreeCheckpoint(s,n,b,c)).toBe(track);
 const alt=slot(true);alt.visited.push(track);expect(trackThreeCheckpoint(alt,n,b,c)).toBe(track);
 expect(trackThreeCheckpoint({...alt,visited:[one,two,track]},n,b,c)).not.toBe(track);
 s.abilities=['double','wall'];s.flags['ab:hook']=1;expect(trackThreeGateProof(b,PAMIR_TRACK03_GATE,s,[73,0],b,c)).toBe(false);
 s.abilities.push('hook');s.bosses=['dark'];
 for(const bad of ['1',0,-1,Infinity,NaN,false]){
   s.flags['boss:leopard']=bad as number;expect(trackAllows(s)).toBe(false);
   expect(trackThreeGateProof(c,PAMIR_TRACK03_GATE,s,[43,33],b,c)).toBe(false);
 }
 s.flags['boss:leopard']=true as unknown as number;expect(trackThreeGateProof(c,PAMIR_TRACK03_GATE,s,[43,33],b,c)).toBe(true);
 for(const w of Object.values(TRACK_GLOVE_WORDS))for(const line of Object.values(w))for(const ch of line)expect(ch===' '||hasGlyph(ch),ch).toBe(true);
},85000);
test('actual legal old 02 approach, Hook-only reciprocal route, real wall and ice dash misses and successful glove without payout',()=>{
 const s=slot(),j=run(s),p=j.p;expect(p.def.id).toBe(two);s.abilities=['hook'];twoToRoof(j);enter(j);
 const a=glove(j),toast=vi.spyOn(p,'toastMsg');j.up();expect(a.phase).toBe('idle');expect(toast).toHaveBeenCalledWith(TRACK_GLOVE_WORDS.en.need,expect.anything());
 s.abilities=['hook','wall','dash'];swap(j);const early=dash(j,0);expect(a.earned).toBe(false);retry(j);
 console.log('total early recovery',p.roomTime-early.releasedAt,'from dash',p.roomTime-early.dashedAt);expect(p.roomTime-early.dashedAt).toBeLessThan(240);expect(p.roomTime-early.releasedAt).toBeLessThan(240);
 swap(j);const late=dash(j,45);expect(a.earned).toBe(false);retry(j);
 console.log('total late recovery',p.roomTime-late.releasedAt,'from dash',p.roomTime-late.dashedAt);expect(p.roomTime-late.dashedAt).toBeLessThan(240);expect(p.roomTime-late.releasedAt).toBeLessThan(240);
 swap(j);dash(j,25);expect(a.earned).toBe(true);expect(a.dashDistance).toBeGreaterThanOrEqual(32);j.stand(track,8);
 j.walk(91.5);fine(j,91.5,8);const before={flags:{...s.flags},coins:s.coins,collected:[...s.collected]},count=j.writes.length;
 j.up();expect(toast).toHaveBeenCalledWith(TRACK_GLOVE_WORDS.en.done,expect.anything());j.up();
 expect({flags:s.flags,coins:s.coins,collected:s.collected}).toEqual(before);expect(j.writes.length).toBe(count);
 s.abilities=['hook'];j.until(()=>j.x()<=84.5,100,'left');j.until(()=>p.player.onGround&&j.feet()===15,100);fine(j,44.5,15);
 for(const f of [18,21,24,27,30,32])j.down(track,f);
 j.tick(1,'down','jump');j.until(()=>p.def.id===two,80,'down','jump');j.tick(80);j.stand(two,3);
 j.down(two,10);expect(p.ents.find(e=>e instanceof PamirTrackGust)).toBeInstanceOf(PamirTrackGust);expect(p.hp).toBe(5);
 const imported=deserialize(serialize(s));imported.abilities=['wall','swim','double','hook'];imported.room=track;
 const ret=run(imported);ret.stand(track,30);expect(ret.x()).toBe(47.5);expect(glove(ret).earned).toBe(false);
},85000);
test('real cold vertical gates, full body anti-pinch, old independent Observatory archive and actual legal new address',()=>{
 const s=slot(true),j=run(s),p=j.p;expect(p.def.id).toBe(two);s.abilities=['hook'];twoToRoof(j);
 const roof=gate(j,73,0);
 s.abilities=[];s.flags['ab:hook']=1;j.tick(4);expect(roof.solid.active).toBe(true);
 j.climb(74.5,3);j.tick(2);j.tick(70,'jump');j.tick(20);j.stand(two,3);
 s.abilities=['hook'];s.bosses=[];s.flags['boss:leopard']='1' as unknown as number;j.tick(3);expect(roof.solid.active).toBe(true);
 j.tick(1);j.tick(60,'jump');j.tick(20);j.stand(two,3);
 s.bosses=['leopard'];j.tick(34);expect(roof.solid.active).toBe(false);
 j.tick(1);j.tick(1,'jump');j.until(()=>p.player.y<TILE&&p.player.bottom>0&&p.player.cy>0,35,'jump');
 s.abilities=[];j.tick(1);expect(roof.solid.active).toBe(false);expect(p.def.id).toBe(two);
 j.until(()=>p.player.y>=TILE&&p.player.onGround,100);j.tick(4);expect(roof.solid.active).toBe(true);j.stand(two,3);
 s.abilities=['hook'];j.tick(34);j.tick(1);j.until(()=>p.def.id===track,70,'jump');
 j.tick(50);j.until(()=>p.player.onGround,80);if(j.feet()===32)j.climb(44.5,30);j.stand(track,30);fine(j,44.5,30);
 const lower=gate(j,43,33);expect(lower.solid.active).toBe(false);s.abilities=[];j.tick(4);
 expect(lower.solid.active).toBe(true);j.down(track,32);j.down(track,33);j.climb(44.5,30);
 s.abilities=['hook'];j.tick(34);j.down(track,32);j.tick(1);j.tick(1,'down','jump');
 j.until(()=>p.player.bottom>33*TILE&&p.player.cy<34*TILE,35,'down','jump');
 s.bosses=[];j.tick(1);expect(lower.solid.active).toBe(false);expect(p.def.id).toBe(track);
 s.bosses=['leopard'];j.until(()=>p.def.id===two,100,'down','jump');j.tick(80);j.stand(two,3);
 const raw=deserialize(serialize(s));raw.abilities=['hook','double'];raw.room=track;
 expect(trackThreeCheckpoint(raw,live(),getRoom(two),getRoom(track))).toBe(track);
 const old=run(raw);old.stand(track,30);expect(old.x()).toBe(47.5);expect(glove(old).phase).toBe('idle');
 const invalid=deserialize(serialize(raw));invalid.visited=invalid.visited.filter(id=>id!==track);
 expect(trackThreeCheckpoint(invalid,live(),getRoom(two),getRoom(track))).toBe(two);
 const fallback=run(invalid);fallback.stand(two,28);expect(fallback.x()).toBe(5.5);
},85000);
