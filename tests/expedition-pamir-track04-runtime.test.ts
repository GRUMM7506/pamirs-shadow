import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {Gate} from '../src/game/entities/mech';
import {PamirTrackOverhang} from '../src/game/entities/pamir-track-overhang';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import {PAMIR_TRACK04_ROOM as track,PAMIR_TRACK04_GATE} from '../src/world/pamir-track04-route';
import {PAMIR_TRACK03_ROOM as three} from '../src/world/pamir-track03-route';
import {PAMIR_TRACK02_ROOM as two} from '../src/world/pamir-track02-route';
import {PAMIR_TRACK_ROOM as one} from '../src/world/pamir-track-route';
import {WATCH_REAR_ROOM as rear} from '../src/world/expedition-watch-rear';
import {SNOW_BOWL_ROOM} from '../src/world/expedition-snow-bowl';
import {OBSERVATORY_BEACON_ROOM} from '../src/world/observatory-beacon-route';
import {OBSERVATORY as O} from '../src/world/observatory';
import {trackFourLinked,trackFourCrossing,trackFourGateProof,trackFourCheckpoint} from '../src/story/expedition-pamir-track-four-route';
import {TRACK_OVERHANG_WORDS} from '../src/story/expedition-pamir-track-four';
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
 const s=newSave();s.room=three;s.saveId='c_roof';s.visited=['c_roof',rear,one,two,three];s.difficulty='normal';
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


function trial(j:Run):PamirTrackOverhang{
 const a=j.p.ents.find(e=>e instanceof PamirTrackOverhang);
 if(!(a instanceof PamirTrackOverhang))throw Error('missing trial '+j.status());
 return a;
}
function live(){
 return {rear:getRoom(rear),track:getRoom(one),bowl:getRoom(SNOW_BOWL_ROOM),beacon:getRoom(OBSERVATORY_BEACON_ROOM)};
}
test('exact real reciprocal vertical physical proof and rooted independent old archives',()=>{
 const s=slot(),n=live(),a=getRoom(three),b=getRoom(track);
 expect(a&&b).toBeTruthy();if(!a||!b)throw Error('rooms absent');
 expect(trackFourLinked(a,b)).toBe(true);expect(trackFourCrossing(a,b,'d',134,34)).toBe(true);expect(trackFourCrossing(b,a,'u',14,-1)).toBe(true);
 expect(trackFourCrossing(b,a,'u',17,-1)).toBe(false);expect(trackFourLinked(a,{...b,rows:b.rows.map((r,i)=>i===1?r.slice(0,13)+'####'+r.slice(17):r)})).toBe(false);
 expect(trackFourCheckpoint(s,n,getRoom(two),a,b)).toBe(three);
 s.visited.push(track);expect(trackFourCheckpoint(s,n,getRoom(two),a,b)).toBe(track);
 const alt=slot(true);alt.visited.push(track);expect(trackFourCheckpoint(alt,n,getRoom(two),a,b)).toBe(track);
 expect(trackFourCheckpoint({...alt,visited:[one,two,three,track]},n,getRoom(two),a,b)).not.toBe(track);
 s.abilities=['double'];s.flags['ab:hook']=1;expect(trackFourGateProof(a,PAMIR_TRACK04_GATE,s,[133,33],a,b)).toBe(false);
 s.abilities=['hook'];s.bosses=['dark'];for(const bad of ['1',0,-1,Infinity,NaN,false]){
   s.flags['boss:leopard']=bad as number;expect(trackFourGateProof(b,PAMIR_TRACK04_GATE,s,[13,0],a,b)).toBe(false);
 }
 s.flags['boss:leopard']=true as unknown as number;expect(trackFourGateProof(b,PAMIR_TRACK04_GATE,s,[13,0],a,b)).toBe(true);
 for(const w of Object.values(TRACK_OVERHANG_WORDS))for(const line of Object.values(w))for(const ch of line)expect(ch===' '||hasGlyph(ch),ch).toBe(true);
},85000);
function priorMouth(j:Run){
 j.stand(three,30);fine(j,44.5,30);
 for(const f of [27,24,21,18,15])j.climb(44.5,f);
 fine(j,67.5,15);fine(j,93.5,15);j.climb(96.5,13);j.climb(98.5,11);
 fine(j,102.5,11);fine(j,108.5,14);fine(j,116.5,14);j.climb(119.5,11);fine(j,134.5,11);
 for(const f of [14,17,20,23,26,29,32])j.down(three,f);
}
function enter(j:Run){
 j.tick(1,'down','jump');j.until(()=>j.p.def.id===track,80,'down','jump');j.tick(45);j.stand(track,3);
 for(const f of [6,9,12])j.down(track,f);
 fine(j,20.5,12);
}
function control(j:Run){
 fine(j,32.5,12);for(const f of [15,18,21,24,27,30,33,36,39,42,45,48,51,54])j.down(track,f);
 fine(j,40.5,55);j.stand(track,55);
}
function rise(j:Run){
 fine(j,36.5,55);j.climb(33.5,54);fine(j,32.5,54);
 for(const f of [51,48,45,42,39,36,33,30,27,24,21,18,15,12])j.climb(32.5,f);
 fine(j,16.5,12);j.climb(16.5,9);j.climb(16.5,6);j.climb(14.5,3);
}
function leap(j:Run,delay:number):number{
 const a=trial(j);j.up();expect(a.phase).toBe('armed');
 j.until(()=>j.x()>=43.5,100,'right');const launched=j.p.roomTime;
 j.tick(1,'right','jump');expect(a.takeoffWitness).toBe(true);
 j.tick(delay,'right','jump');j.tick(1,'right');
 console.log('double input',delay,j.status(),a.phase,a.emergenceWitness);
 j.tick(1,'right','jump');j.until(()=>j.p.player.onGround&&j.p.player.body.vy>=0,120,'right','jump');
 console.log('land',delay,j.status(),a.phase,a.secondWitness);
 return launched;
}
function retry(j:Run){
 if(j.feet()===62){
   j.until(()=>j.x()<=48.5,100,'left');j.tick(4);j.stand(track,62);j.climb(48.5,57,18);
 }
 j.stand(track,57);j.until(()=>j.x()<=47.5,50,'left');j.tick(2);
 j.tick(1);j.until(()=>j.feet()<=54.95,60,'jump');j.until(()=>j.x()<=44.5,60,'left','jump');j.stand(track,55);j.until(()=>j.x()<=41,70,'left');j.tick(5);fine(j,40.5,55);
}
test('actual old 03 approach and no-Double retreat, genuine early and late failures, second jump and true local net',()=>{
 const s=slot(),j=run(s),p=j.p;expect(p.def.id).toBe(three);
 s.abilities=['hook'];priorMouth(j);enter(j);control(j);
 const a=trial(j),toast=vi.spyOn(p,'toastMsg');
 j.up();expect(a.phase).toBe('idle');expect(toast).toHaveBeenCalledWith(TRACK_OVERHANG_WORDS.en.need,expect.anything());
 s.abilities=['hook','double'];const early=leap(j,8);
 expect(a.phase).toBe('miss');expect(a.stretched).toBe(false);expect(a.emergenceWitness).toBe(false);expect(j.feet()).toBe(57);
 retry(j);console.log('early total',p.roomTime-early);expect(p.roomTime-early).toBeLessThan(240);
 const late=leap(j,35);expect(a.phase).toBe('miss');expect(a.stretched).toBe(false);expect(j.feet()).toBe(62);
 const caught=p.roomTime;retry(j);console.log('late total',p.roomTime-late,'catch return',p.roomTime-caught);expect(p.roomTime-caught).toBeLessThan(240);
 const before={flags:{...s.flags},coins:s.coins,collected:[...s.collected]},count=j.writes.length;
 leap(j,20);expect(a.phase).toBe('landed');expect(a.takeoffWitness&&a.emergenceWitness&&a.secondWitness).toBe(true);expect(j.feet()).toBe(49);
 fine(j,54.5,49);j.tick(1,'up');expect(a.phase).toBe('stretching');j.tick(12,'right');expect(a.phase).toBe('landed');expect(a.progress).toBe(0);expect(a.net.active).toBe(false);fine(j,54.5,49);j.tick(1);j.tick(1,'up');expect(a.phase).toBe('stretching');j.tick(15,'up');expect(a.stretched).toBe(false);j.tick(15,'up');expect(a.stretched).toBe(true);expect(a.net.active).toBe(true);
 expect(toast).toHaveBeenCalledWith(TRACK_OVERHANG_WORDS.en.done,expect.anything());expect({flags:s.flags,coins:s.coins,collected:s.collected}).toEqual(before);expect(j.writes.length).toBe(count);
 // The stretched deck really supports a descent. No second jump is needed for retreat.
 s.abilities=['hook'];j.until(()=>j.x()<=49.5,100,'left');j.until(()=>p.player.onGround&&j.feet()===52,100);expect(a.net.active).toBe(true);
 j.until(()=>j.x()<=44.5,90,'left');j.stand(track,55);rise(j);j.tick(1);j.until(()=>p.def.id===three,80,'jump');j.tick(60);j.stand(three,32);
 const imported=deserialize(serialize(s));imported.abilities=['wall','swim','double','hook'];imported.room=track;
 const ret=run(imported);ret.stand(track,12);expect(ret.x()).toBe(20.5);expect(trial(ret).stretched).toBe(false);
},85000);
test('real cold both new hatches, true AABB closure and legitimate old Observatory archive',()=>{
 const s=slot(true),j=run(s),p=j.p;s.abilities=['hook'];priorMouth(j);
 const lower=gate(j,133,33);expect(lower.solid.active).toBe(false);
 s.abilities=[];s.flags['ab:hook']=1;j.tick(4);expect(lower.solid.active).toBe(true);j.down(three,33);
 j.climb(134.5,32);
 s.abilities=['hook'];s.bosses=[];s.flags['boss:leopard']='1' as unknown as number;j.tick(4);expect(lower.solid.active).toBe(true);
 s.bosses=['leopard'];j.tick(34);expect(lower.solid.active).toBe(false);
 j.tick(1,'down','jump');j.until(()=>p.player.bottom>33*TILE&&p.player.cy<34*TILE,35,'down','jump');
 s.abilities=[];j.tick(1);expect(lower.solid.active).toBe(false);expect(p.def.id).toBe(three);
 s.abilities=['hook'];j.until(()=>p.def.id===track,90,'down','jump');j.tick(45);j.stand(track,3);
 const roof=gate(j,13,0);s.bosses=[];j.tick(4);expect(roof.solid.active).toBe(true);
 j.tick(1);j.tick(55,'jump');j.tick(20);j.stand(track,3);s.bosses=['leopard'];j.tick(34);expect(roof.solid.active).toBe(false);
 j.tick(1);j.tick(1,'jump');j.until(()=>p.player.y<TILE&&p.player.bottom>0&&p.player.cy>0,35,'jump');
 s.abilities=[];j.tick(1);expect(roof.solid.active).toBe(false);expect(p.def.id).toBe(track);
 j.until(()=>p.player.y>=TILE&&p.player.onGround,100);j.tick(4);expect(roof.solid.active).toBe(true);j.stand(track,3);
 s.abilities=['hook'];j.tick(34);j.tick(1);j.until(()=>p.def.id===three,80,'jump');j.tick(60);j.stand(three,32);
 const raw=deserialize(serialize(s));raw.abilities=['hook','double'];raw.room=track;
 expect(trackFourCheckpoint(raw,live(),getRoom(two),getRoom(three),getRoom(track))).toBe(track);
 const ok=run(raw);ok.stand(track,12);expect(ok.x()).toBe(20.5);
 const invalid=deserialize(serialize(raw));invalid.visited=invalid.visited.filter(id=>id!==track);
 const fallback=run(invalid);fallback.stand(three,30);expect(fallback.x()).toBe(47.5);
},85000);
