import './helpers/quiet-passages';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {Gate} from '../src/game/entities/mech';
import {LakeChimeTrial} from '../src/game/entities/lake-chime-trial';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import {LAKE_CHIME_LAYOUT as L,LAKE_CHIME_ROOM as chime,LAKE_CHIME_GATE} from '../src/world/lake-chime-route';
import {BIRD_ROOM as bird,BIRD_LAYOUT} from '../src/world/bird-route';
import {LAKE_HORN_ROOM as horn,LAKE_HORN_LAYOUT} from '../src/world/lake-horn-route';
import {LAKE_THREADS_ROOM} from '../src/world/expedition-lake-threads';
import {UPPER_PIER_ROOM} from '../src/world/expedition-upper-pier';
import {BEACH_OVERLOOK_ROOM} from '../src/world/expedition-beach-overlook';
import {CLOUD_WHEEL_ROOM} from '../src/world/expedition-cloud-wheel';
import {FANN_SALT_LIFT_BRAKE} from '../src/world/fann-salt-lift';
import {WATER_GAUGE_WEST} from '../src/world/expedition-water-gauge';
import {SOGD_PUBLIC} from '../src/world/sogd-evacuation';
import {lakeChimeAllows,lakeChimeLinked,lakeChimeCrossing,lakeChimeGateProof,lakeChimeCheckpoints} from '../src/story/expedition-lake-chime-route';
import {CHIME_WORDS} from '../src/story/expedition-lake-chime';
import {hasGlyph} from '../src/gfx/font';
import {getRoom} from '../src/world/world';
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

function slot(room:string=horn):Save{
 const s=newSave();s.room=s.saveId=room;s.coins=74;s.abilities=['swim','double'];s.difficulty='normal';
 s.visited=[UPPER_PIER_ROOM,LAKE_THREADS_ROOM,room,...(room===horn?[BEACH_OVERLOOK_ROOM]:[])];
 s.flags={[SOGD_PUBLIC]:1,[FANN_SALT_LIFT_BRAKE]:1,[WATER_GAUGE_WEST]:1,[LAKE_CHIME_GATE]:1,'boss:dark':1};
 s.bosses=['dark'];s.collected=['preserved:old'];return s;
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

function actor(j:Run):LakeChimeTrial{
 const a=j.p.ents.find(e=>e instanceof LakeChimeTrial);
 if(!(a instanceof LakeChimeTrial))throw Error('missing actor '+j.status());
 return a;
}
function hornRoof(j:Run){
 fine(j,14.5,28);for(const f of [26,23,20])j.climb(14.5,f);
}
function fromHorn(j:Run){
 j.stand(horn,48);fine(j,14.5,48);for(const f of LAKE_HORN_LAYOUT.lower.treads)j.climb(14.5,f);
 hornRoof(j);j.tick(2);j.until(()=>j.p.def.id===chime,65,'jump');j.stand(chime,47);
}
function lowerTo(j:Run,x:number){
 j.walk(x);fine(j,x,47);j.tick(2);
 j.tick(1,'down','jump');
}
function birdRoof(j:Run){
 fine(j,44.5,11);for(const f of [9,6,3])j.climb(44.5,f);
}
function chimeRise(j:Run){
 fine(j,104.5,47);
 for(const f of [44,41,38,35,32,29,26,23,20,17,14,11]){
   if(f===35)fine(j,108.5,38);if(f===23)fine(j,102.5,26);
   j.climb(f===35||f===32?108.5:f===23?102.5:104.5,f);
 }
}
function chimeDown(j:Run){
 fine(j,104.5,11);j.tick(60);
 for(const f of [14,17,20,23,26,29,32,35,38,41,44,47]){
   if(f===23)fine(j,102.5,20);if(f===35)fine(j,108.5,32);
   j.down(chime,f);if(f===38)fine(j,104.5,38);
 }
}
function eastToIsland(j:Run){
 j.until(()=>j.x()<=77.5,160,'left');j.stand(chime,13);
 j.until(()=>j.x()<=73.5,100,'left');j.until(()=>j.p.player.onGround&&j.feet()===15,100);
 expect(j.p.player.inWater).toBe(true);
 j.until(()=>j.x()<=64.5,200,'left');j.climb(62.5,13);j.climb(59.5,11);fine(j,57.5,11);
}
function islandToWest(j:Run){
 j.until(()=>j.x()<=50.5,100,'left');j.until(()=>j.p.player.onGround&&j.feet()===15,100);
 expect(j.p.player.inWater).toBe(true);j.until(()=>j.x()<=40.5,200,'left');j.climb(38.5,13);j.climb(34.5,11);fine(j,33.5,11);
}
function westToIsland(j:Run){
 j.until(()=>j.x()>=38.5,160,'right');j.stand(chime,13);
 j.until(()=>j.x()>=42.5,100,'right');j.until(()=>j.p.player.onGround&&j.feet()===15,100);
 j.until(()=>j.x()>=50.5,200,'right');j.climb(52.5,13);j.climb(55.5,11);fine(j,57.5,11);
}
function islandToEast(j:Run){
 j.until(()=>j.x()>=65.5,100,'right');j.until(()=>j.p.player.onGround&&j.feet()===15,100);
 j.until(()=>j.x()>=75.5,200,'right');j.climb(77.5,13);j.climb(81.5,11);fine(j,82.5,11);
}
function live(){
 const b=getRoom(bird),h=getRoom(horn),c=getRoom(chime);
 return {chime:c,bird:b,horn:h,crown:getRoom(UPPER_PIER_ROOM),threads:getRoom(LAKE_THREADS_ROOM),
  hornNeighbors:{bird:b,beach:getRoom(BEACH_OVERLOOK_ROOM),wheel:getRoom(CLOUD_WHEEL_ROOM)}};
}
test('strict independent new physical faces, both rooted historical archives and impossible circular imports',()=>{
 const n=live(),b=n.bird!,h=n.horn!,c=n.chime!,s=slot(bird);
 for(const [kind,other,from,into] of [['bird',b,[103,50],[43,0]],['horn',h,[163,50],[13,17]]] as const){
  expect(lakeChimeLinked(c,other,kind)).toBe(true);
  for(const bad of ['1',0,-1,NaN,Infinity,false]){
   s.flags[LAKE_CHIME_GATE]=bad as number;expect(lakeChimeAllows(s)).toBe(false);
   expect(lakeChimeGateProof(c,LAKE_CHIME_GATE,s,from,n)).toBe(false);
   expect(lakeChimeGateProof(other,LAKE_CHIME_GATE,s,into,n)).toBe(false);
  }
  s.flags[LAKE_CHIME_GATE]=true as unknown as number;
  expect(lakeChimeGateProof(c,LAKE_CHIME_GATE,s,from,n)).toBe(true);
  expect(lakeChimeCrossing(c,other,kind,'d',from[0]+1,from[1]+1)).toBe(true);
  expect(lakeChimeCrossing(other,c,kind,'u',into[0]+1,into[1]-1)).toBe(true);
  expect(lakeChimeLinked(c,{...other,ents:other.ents?.filter(e=>e.x!==into[0]||e.y!==into[1])},kind)).toBe(false);
 }
 expect(lakeChimeCheckpoints(s,n)[bird]).toEqual(BIRD_LAYOUT.start);
 s.visited.push(chime,horn);expect(lakeChimeCheckpoints(s,n)[chime]).toEqual(L.start);
 expect(lakeChimeCheckpoints(s,n)[horn]).toEqual(LAKE_HORN_LAYOUT.start);
 const independent=slot(horn);expect(lakeChimeCheckpoints(independent,n)[horn]).toEqual(LAKE_HORN_LAYOUT.start);
 independent.visited.push(chime,bird);expect(lakeChimeCheckpoints(independent,n)[chime]).toEqual(L.start);
 const forged=slot();forged.visited=[bird,horn,chime];forged.flags[WATER_GAUGE_WEST]=0;expect(lakeChimeCheckpoints(forged,n)).toEqual({});
 forged.room=forged.saveId=chime;const j=run(forged);expect(j.p.def.id).not.toBe(chime);
 for(const lang of Object.values(CHIME_WORDS))for(const line of Object.values(lang))for(const ch of line)expect(ch===' '||hasGlyph(ch),ch).toBe(true);
},85000);
test('actual legal Horn entry, Net-only no-kit traverse, paired visible water replies, wrong/held/interrupted attempts and actual ordinary reciprocal return',()=>{
 const s=slot(),j=run(s),p=j.p;
 expect(p.def.id).toBe(horn);s.abilities=[];fromHorn(j);const a=actor(j);
 expect(s.visited).toContain(chime);expect(a.settings).toEqual([1,1]);
 j.walk(104.5);chimeRise(j);j.walk(82.5);fine(j,82.5,11);j.tick(30,'up');j.tick(1);
 expect(a.settings).toEqual([2,1]);eastToIsland(j);
 const writes=j.writes.length,before={flags:{...s.flags},coins:s.coins,collected:[...s.collected]},toast=vi.spyOn(p,'toastMsg');
 j.up();j.until(()=>a.phase==='miss',180);expect(a.arrived).toEqual([true,false]);expect(a.reflected).toEqual([true,false]);
 islandToWest(j);j.up();j.up();expect(a.settings).toEqual([2,0]);westToIsland(j);
 j.up();j.tick(8,'right');j.until(()=>a.phase==='miss',90);expect(a.arrived).toEqual([]);
 fine(j,57.5,11);j.up();j.until(()=>a.phase==='matched',180);
 expect(a.reflected).toEqual([true,true]);expect(a.arrived).toEqual([true,true]);expect(toast).toHaveBeenCalledWith(CHIME_WORDS.en.matched,expect.anything());
 j.up();expect(toast).toHaveBeenCalledWith(CHIME_WORDS.en.done,expect.anything());
 expect({flags:s.flags,coins:s.coins,collected:s.collected}).toEqual(before);expect(j.writes.length).toBe(writes);expect(p.player.air).toBe(600);
 islandToEast(j);j.walk(104.5);chimeDown(j);lowerTo(j,104.5);j.until(()=>p.def.id===bird,100);j.stand(bird,3);
 j.down(bird,6);j.down(bird,9);j.down(bird,11);j.walk(54.5);birdRoof(j);j.until(()=>p.def.id===chime,65,'jump');j.stand(chime,47);
 expect(actor(j).settings).toEqual([1,1]);expect(actor(j).phase).toBe('idle');
 lowerTo(j,164.5);j.until(()=>p.def.id===horn,100);j.stand(horn,20);
 expect(p.hp).toBe(5);expect(p.save.abilities).toEqual([]);
},85000);

function birdFromStart(j:Run){
 j.stand(bird,65);fine(j,44.5,65);
 for(const f of BIRD_LAYOUT.lower.treads)j.climb(44.5,f);
 j.walk(77.5);fine(j,77.5,47);
 for(const f of BIRD_LAYOUT.east.treads)j.climb(77.5,f);
 j.walk(36.5);fine(j,36.5,38);
 for(const f of BIRD_LAYOUT.west.treads)j.climb(36.5,f);
 j.walk(47.5);fine(j,47.5,26);
 for(const f of BIRD_LAYOUT.upper.treads)j.climb(47.5,f);
 birdRoof(j);
}
test('legal old Bird checkpoint reaches cold roof, then genuine Net hatch and native anti-pinch while X aligned',()=>{
 const s=slot(bird),j=run(s),p=j.p;expect(p.def.id).toBe(bird);
 s.abilities=[];birdFromStart(j);
 // Diagnostic withdrawal only after a genuine older archive and real ascent.
 s.flags[LAKE_CHIME_GATE]='1' as unknown as number;j.tick(10);
 const g=gate(j,43,0);expect(g.solid.active).toBe(true);
 j.tick(60,'jump');j.tick(20);j.stand(bird,3);
 s.flags[LAKE_CHIME_GATE]=1;j.tick(34);expect(g.solid.active).toBe(false);
 j.until(()=>p.def.id===chime,65,'jump');j.stand(chime,47);
 const lower=gate(j,103,50);expect(lower.solid.active).toBe(false);
 fine(j,104.5,47);s.flags[LAKE_CHIME_GATE]=0;j.tick(5);expect(lower.solid.active).toBe(true);
 j.tick(2);j.tick(1,'down','jump');j.stand(chime,50);j.climb(104.5,47);
 s.flags[LAKE_CHIME_GATE]=1;j.tick(34);expect(lower.solid.active).toBe(false);
 // Withdraw the proof on the exact real body contact, not a synthetic position.
 j.tick(2);j.tick(1,'down','jump');
 j.until(()=>p.player.bottom>50*TILE&&p.player.y<51*TILE,35);
 s.flags[LAKE_CHIME_GATE]='1' as unknown as number;j.tick(1);
 expect(lower.solid.active).toBe(false);expect(p.def.id).toBe(chime);
 // Reopen while traversing and retain genuine physical return; no teleport.
 s.flags[LAKE_CHIME_GATE]=1;j.until(()=>p.def.id===bird,100);j.stand(bird,3);
},85000);
