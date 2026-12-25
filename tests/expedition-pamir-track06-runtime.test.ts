import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {Gate} from '../src/game/entities/mech';
import {PamirTrackRings} from '../src/game/entities/pamir-track-rings';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import {PAMIR_TRACK06_ROOM as track,PAMIR_TRACK06_GATE} from '../src/world/pamir-track06-route';
import {PAMIR_TRACK05_ROOM as five} from '../src/world/pamir-track05-route';
import {PAMIR_TRACK04_ROOM as four} from '../src/world/pamir-track04-route';
import {PAMIR_TRACK03_ROOM as three} from '../src/world/pamir-track03-route';
import {PAMIR_TRACK02_ROOM as two} from '../src/world/pamir-track02-route';
import {PAMIR_TRACK_ROOM as one} from '../src/world/pamir-track-route';
import {WATCH_REAR_ROOM as rear} from '../src/world/expedition-watch-rear';
import {SNOW_BOWL_ROOM} from '../src/world/expedition-snow-bowl';
import {OBSERVATORY_BEACON_ROOM} from '../src/world/observatory-beacon-route';
import {OBSERVATORY as O} from '../src/world/observatory';
import {trackSixLinked,trackSixCrossing,trackSixGateProof,trackSixCheckpoint} from '../src/story/expedition-pamir-track-six-route';
import {TRACK_RINGS_WORDS} from '../src/story/expedition-pamir-track-six';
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
 const s=newSave();s.room=five;s.saveId='c_roof';s.visited=['c_roof',rear,one,two,three,four,five];s.difficulty='normal';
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




function trial(j:Run):PamirTrackRings{
 const a=j.p.ents.find(e=>e instanceof PamirTrackRings);
 if(!(a instanceof PamirTrackRings))throw Error('missing trial '+j.status());
 return a;
}
function live(){
 return {rear:getRoom(rear),track:getRoom(one),bowl:getRoom(SNOW_BOWL_ROOM),beacon:getRoom(OBSERVATORY_BEACON_ROOM)};
}
test('exact true vertical pair and rooted old independent archives, actual strict ownership',()=>{
 const s=slot(),n=live(),a=getRoom(five),b=getRoom(track);
 if(!a||!b)throw Error('rooms absent');
 expect(trackSixLinked(a,b)).toBe(true);expect(trackSixCrossing(a,b,'d',44,51)).toBe(true);expect(trackSixCrossing(b,a,'u',14,-1)).toBe(true);
 expect(trackSixCrossing(b,a,'u',17,-1)).toBe(false);expect(trackSixLinked(a,{...b,rows:b.rows.map((r,i)=>i===1?r.slice(0,13)+'####'+r.slice(17):r)})).toBe(false);
 expect(trackSixCheckpoint(s,n,getRoom(two),getRoom(three),getRoom(four),a,b)).toBe(five);
 s.visited.push(track);expect(trackSixCheckpoint(s,n,getRoom(two),getRoom(three),getRoom(four),a,b)).toBe(track);
 const alt=slot(true);alt.visited.push(track);expect(trackSixCheckpoint(alt,n,getRoom(two),getRoom(three),getRoom(four),a,b)).toBe(track);
 expect(trackSixCheckpoint({...alt,visited:[one,two,three,four,five,track]},n,getRoom(two),getRoom(three),getRoom(four),a,b)).not.toBe(track);
 for(const missing of [one,two,three,four,five])expect(trackSixCheckpoint({...alt,visited:alt.visited.filter(id=>id!==missing)},n,getRoom(two),getRoom(three),getRoom(four),a,b)).not.toBe(track);
 s.abilities=['double'];s.flags['ab:hook']=1;expect(trackSixGateProof(a,PAMIR_TRACK06_GATE,s,[43,50],a,b)).toBe(false);
 s.abilities=['hook'];s.bosses=['dark'];for(const bad of ['1',0,-1,Infinity,NaN,false]){
   s.flags['boss:leopard']=bad as number;expect(trackSixGateProof(b,PAMIR_TRACK06_GATE,s,[13,0],a,b)).toBe(false);
 }
 s.flags['boss:leopard']=true as unknown as number;expect(trackSixGateProof(b,PAMIR_TRACK06_GATE,s,[13,0],a,b)).toBe(true);
 for(const w of Object.values(TRACK_RINGS_WORDS))for(const line of Object.values(w))for(const ch of line)expect(ch===' '||hasGlyph(ch),ch).toBe(true);
},85000);
function priorMouth(j:Run){
 j.stand(five,11);fine(j,74.5,11);fine(j,66.5,13);fine(j,59.5,13);j.climb(57.5,10);
 fine(j,48.5,10);fine(j,44.5,13);fine(j,30.5,13);j.climb(28.5,11);fine(j,21.5,11);
 for(const f of [14,17,20,23,26,29,32,35,38,40])j.down(five,f);
 j.until(()=>j.x()>=45.5,300,'right');j.until(()=>j.p.player.onGround&&j.feet()===42,100);
 fine(j,45.5,42);j.down(five,44);j.down(five,47);fine(j,44.5,47);
}
function enter(j:Run){
 j.tick(1,'down','jump');j.until(()=>j.p.def.id===track,100,'down','jump');j.tick(70);j.stand(track,3);
}
function control(j:Run){
 for(const f of [6,9,12])j.down(track,f);
 fine(j,20.5,12);fine(j,28.5,12);j.climb(31.5,10);fine(j,36.5,10);fine(j,40.5,12);fine(j,43.5,12);
}
function rise(j:Run){
 fine(j,38.5,12);j.climb(36.5,10);fine(j,30.5,10);fine(j,28.5,12);fine(j,16.5,12);
 j.climb(16.5,9);j.climb(16.5,6);j.climb(14.5,3);
}
function retry(j:Run){
 if(j.feet()===11){j.until(()=>j.x()<=60.5,100,'left');j.until(()=>j.p.player.onGround&&j.feet()===13,100);}
 if(j.feet()===13){j.until(()=>j.x()<=57.5,70,'left');j.until(()=>j.p.player.onGround&&j.feet()===16,70);}
 j.stand(track,16);fine(j,46.5,16);j.climb(46.5,14);j.climb(43.5,12);fine(j,43.5,12);
}
function first(j:Run,held=false){
 const a=trial(j);j.up();expect(a.phase).toBe('armed');
 j.tick(1,'right','dash');expect(j.p.player.hookTarget).toMatchObject({x:48.5*TILE,y:7.5*TILE});
 expect(a.firstWitness).toBe(true);
 j.until(()=>j.p.player.state==='normal',55,...(held?['right','dash'] as const:['right'] as const));
 console.log('first actual pop',j.status(),a.phase,j.p.player.hookT,j.p.player.body.vy,j.p.player.stateT);
 expect(j.p.player.body.vy).toBe(-5);
 if(held)expect(a.phase).toBe('miss');else expect(a.firstReleased).toBe(true);
}
function second(j:Run,earned=true){
 const q=j.p.player,a=trial(j),t=j.p.roomTime;
 j.until(()=>q.body.vy>0&&q.aimAnchor(j.p)?.x===57.5*TILE,55,'right');
 console.log('fall window',j.p.roomTime-t,j.status(),q.body.vy,q.aimAnchor(j.p));
 j.tick(1,'right','dash');expect(q.hookTarget).toMatchObject({x:57.5*TILE,y:9.5*TILE});
 if(earned)expect(a.secondWitness).toBe(true);
 j.until(()=>q.state==='normal',55,'right');expect(q.body.vy).toBe(-5);
 if(earned)expect(a.secondReleased).toBe(true);
 j.until(()=>q.onGround&&q.body.vy>=0&&j.feet()===11,100,'right');j.stand(track,11);
 console.log('second actual landing',j.status(),a.phase,a.fallingCatch);
 expect(a.earned).toBe(earned);
}
test('actual old lawful ingress, first native pop and falling second, failed held/early/late, true local read and old return',()=>{
 const s=slot(),j=run(s),p=j.p;s.abilities=['hook'];priorMouth(j);enter(j);control(j);
 const a=trial(j),toast=vi.spyOn(p,'toastMsg');
 first(j);j.tick(12,'right');expect(p.player.body.vy).toBeLessThan(0);expect(p.player.aimAnchor(p)).toBeNull();
 j.tick(1,'right','dash');j.until(()=>p.player.onGround&&j.feet()===16,90,'right');expect(a.earned).toBe(false);expect(a.secondWitness).toBe(false);
 const early=p.roomTime;retry(j);console.log('early catch retry',p.roomTime-early);expect(p.roomTime-early).toBeLessThan(240);
 first(j);j.until(()=>p.player.onGround&&j.feet()===16,100,'right');expect(a.earned).toBe(false);
 j.until(()=>j.x()>=59.2,80,'right');expect(p.player.aimAnchor(p)).toBeNull();j.tick(1,'right','dash');expect(a.secondWitness).toBe(false);
 const late=p.roomTime;retry(j);console.log('late catch retry',p.roomTime-late);expect(p.roomTime-late).toBeLessThan(240);
 // Real buffered dash during the first pull is rejected rather than
 // retroactively pretending it was a later falling regrapple.
 j.up();expect(a.phase).toBe('armed');j.tick(1,'right','dash');j.tick(7,'right');j.tick(1,'right','dash');
 j.until(()=>p.player.state==='normal',55,'right');expect(a.firstWitness).toBe(true);expect(a.firstReleased).toBe(false);expect(a.phase).toBe('miss');
 j.until(()=>p.player.onGround&&j.feet()===16,100,'right');retry(j);
 // The second genuine ring alone can be reached from the lower catch,
 // but it cannot stand in for an ordered first-then-second chain.
 j.up();j.until(()=>j.x()>=56.5,200,'right');j.until(()=>p.player.onGround&&j.feet()===16,100);fine(j,56.5,16);
 j.tick(1,'right','dash');expect(p.player.hookTarget).toMatchObject({x:57.5*TILE,y:9.5*TILE});expect(a.firstWitness).toBe(false);expect(a.phase).toBe('miss');
 j.until(()=>p.player.state==='normal',55,'right');j.until(()=>p.player.onGround&&p.player.body.vy>=0&&j.feet()===11,100,'right');expect(a.earned).toBe(false);retry(j);
 // A native held first button still allows normal physical traversal;
 // it must not create the optional paired proof.
 first(j,true);second(j,false);expect(a.earned).toBe(false);retry(j);
 const before={coins:s.coins,flags:{...s.flags},collected:[...s.collected],light:p.light},count=j.writes.length;
 first(j);second(j,true);fine(j,65.5,11);j.up();expect(toast).toHaveBeenCalledWith(TRACK_RINGS_WORDS.en.done,expect.anything());j.up();
 expect({coins:s.coins,flags:s.flags,collected:s.collected,light:p.light}).toEqual(before);expect(j.writes.length).toBe(count);
 retry(j);rise(j);j.tick(1);j.until(()=>p.def.id===five,80,'jump');j.tick(60);j.stand(five,47);
 const restored=deserialize(serialize(s));restored.abilities=['wall','swim','double','hook'];restored.room=track;
 const ok=run(restored);ok.stand(track,12);expect(ok.x()).toBe(20.5);expect(trial(ok).earned).toBe(false);
},85000);
test('actual cold both vertical gates and body overlap, lawful Observatory root and fallback',()=>{
 const s=slot(true),j=run(s),p=j.p;s.abilities=['hook'];priorMouth(j);
 const lower=gate(j,43,50);expect(lower.solid.active).toBe(false);
 s.abilities=[];s.flags['ab:hook']=1;j.tick(4);expect(lower.solid.active).toBe(true);j.down(five,50);j.climb(44.5,47);
 s.abilities=['hook'];s.bosses=[];s.flags['boss:leopard']='1' as unknown as number;j.tick(4);expect(lower.solid.active).toBe(true);
 s.bosses=['leopard'];j.tick(34);expect(lower.solid.active).toBe(false);
 j.tick(1,'down','jump');j.until(()=>p.player.bottom>50*TILE&&p.player.cy<51*TILE,35,'down','jump');s.abilities=[];j.tick(1);expect(lower.solid.active).toBe(false);
 s.abilities=['hook'];j.until(()=>p.def.id===track,90,'down','jump');j.tick(70);j.stand(track,3);
 const roof=gate(j,13,0);s.bosses=[];j.tick(4);expect(roof.solid.active).toBe(true);j.tick(1);j.tick(55,'jump');j.tick(20);j.stand(track,3);
 s.bosses=['leopard'];j.tick(34);expect(roof.solid.active).toBe(false);j.tick(1);j.tick(1,'jump');
 j.until(()=>p.player.y<TILE&&p.player.bottom>0&&p.player.cy>0,35,'jump');s.abilities=[];j.tick(1);expect(roof.solid.active).toBe(false);
 j.until(()=>p.player.y>=TILE&&p.player.onGround,100);j.tick(4);expect(roof.solid.active).toBe(true);j.stand(track,3);
 s.abilities=['hook'];j.tick(34);j.tick(1);j.until(()=>p.def.id===five,80,'jump');j.tick(60);j.stand(five,47);
 const raw=deserialize(serialize(s));raw.abilities=['hook','double'];raw.room=track;const ok=run(raw);ok.stand(track,12);expect(ok.x()).toBe(20.5);
 const bad=deserialize(serialize(raw));bad.visited=bad.visited.filter(id=>id!==track);const fallback=run(bad);fallback.stand(five,11);expect(fallback.x()).toBe(82.5);
},85000);
