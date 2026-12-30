import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {Gate,MovingPlatform} from '../src/game/entities/mech';
import {PamirTrackShadow} from '../src/game/entities/pamir-track-shadow';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import {PAMIR_TRACK08_ROOM as track,PAMIR_TRACK08_GATE} from '../src/world/pamir-track08-route';
import {PAMIR_TRACK07_ROOM as seven} from '../src/world/pamir-track07-route';
import {PAMIR_TRACK06_ROOM as six} from '../src/world/pamir-track06-route';
import {PAMIR_TRACK05_ROOM as five} from '../src/world/pamir-track05-route';
import {PAMIR_TRACK04_ROOM as four} from '../src/world/pamir-track04-route';
import {PAMIR_TRACK03_ROOM as three} from '../src/world/pamir-track03-route';
import {PAMIR_TRACK02_ROOM as two} from '../src/world/pamir-track02-route';
import {PAMIR_TRACK_ROOM as one} from '../src/world/pamir-track-route';
import {WATCH_REAR_ROOM as rear} from '../src/world/expedition-watch-rear';
import {SNOW_BOWL_ROOM} from '../src/world/expedition-snow-bowl';
import {OBSERVATORY_BEACON_ROOM} from '../src/world/observatory-beacon-route';
import {OBSERVATORY as O} from '../src/world/observatory';
import {trackEightLinked,trackEightCrossing,trackEightGateProof,trackEightCheckpoint} from '../src/story/expedition-pamir-track-eight-route';
import {TRACK_SHADOW_WORDS} from '../src/story/expedition-pamir-track-eight';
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
 const s=newSave();s.room=seven;s.saveId='c_roof';s.visited=['c_roof',rear,one,two,three,four,five,six,seven];s.difficulty='normal';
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






function trial(j:Run):PamirTrackShadow{
 const a=j.p.ents.find(e=>e instanceof PamirTrackShadow);
 if(!(a instanceof PamirTrackShadow))throw Error('missing trial '+j.status());
 return a;
}
function deck(j:Run):MovingPlatform{
 const b=j.p.ents.find(e=>e instanceof MovingPlatform);
 if(!(b instanceof MovingPlatform))throw Error('missing native platform '+j.status());
 return b;
}
function live(){
 return {rear:getRoom(rear),track:getRoom(one),bowl:getRoom(SNOW_BOWL_ROOM),beacon:getRoom(OBSERVATORY_BEACON_ROOM)};
}
test('exact true reciprocal side pair, both old roots and strict ability membership',()=>{
 const s=slot(),n=live(),a=getRoom(seven),b=getRoom(track);
 if(!a||!b)throw Error('rooms absent');
 expect(trackEightLinked(a,b)).toBe(true);expect(trackEightCrossing(a,b,'l',-1,42)).toBe(true);expect(trackEightCrossing(b,a,'r',120,25)).toBe(true);
 expect(trackEightCrossing(b,a,'r',120,22)).toBe(false);expect(trackEightLinked(a,{...b,rows:b.rows.map((r,i)=>i===28?r.slice(0,119)+'.':r)})).toBe(false);
 const check=(s:Save)=>trackEightCheckpoint(s,n,getRoom(two),getRoom(three),getRoom(four),getRoom(five),getRoom(six),a,b);
 expect(check(s)).toBe(seven);s.visited.push(track);expect(check(s)).toBe(track);
 const alt=slot(true);alt.visited.push(track);expect(check(alt)).toBe(track);
 expect(check({...alt,visited:[one,two,three,four,five,six,seven,track]})).not.toBe(track);
 for(const missing of [one,two,three,four,five,six,seven])expect(check({...alt,visited:alt.visited.filter(id=>id!==missing)})).not.toBe(track);
 s.abilities=['double'];s.flags['ab:hook']=1;expect(trackEightGateProof(a,PAMIR_TRACK08_GATE,s,[0,40],a,b)).toBe(false);
 s.abilities=['hook'];s.bosses=['dark'];for(const bad of ['1',0,-1,Infinity,NaN,false]){
   s.flags['boss:leopard']=bad as number;expect(trackEightGateProof(b,PAMIR_TRACK08_GATE,s,[119,23],a,b)).toBe(false);
 }
 s.flags['boss:leopard']=true as unknown as number;expect(trackEightGateProof(b,PAMIR_TRACK08_GATE,s,[119,23],a,b)).toBe(true);
 for(const w of Object.values(TRACK_SHADOW_WORDS))for(const line of Object.values(w))for(const ch of line)expect(ch===' '||hasGlyph(ch),ch).toBe(true);
},85000);
function priorMouth(j:Run){
 j.stand(seven,11);fine(j,74.5,11);fine(j,70.5,11);fine(j,66.5,13);fine(j,60.5,13);j.climb(58.5,10);fine(j,46.5,10);
 fine(j,43.5,13);fine(j,30.5,13);j.climb(28.5,11);fine(j,13.5,11);
 for(const f of [14,17,20,23,26,29,32,35,38,41,44])j.down(seven,f);
 fine(j,5.5,44);fine(j,2.5,45);
}
function enter(j:Run){
 j.until(()=>j.p.def.id===track,90,'left');j.tick(10);j.stand(track,28);
}
function control(j:Run){
 fine(j,113.5,28);fine(j,109.5,28);j.climb(107.5,25);fine(j,100.5,25);fine(j,97.5,28);fine(j,79.5,28);
}
function returnEast(j:Run){
 fine(j,97.5,28);fine(j,98.5,28);j.climb(101.5,25);fine(j,107.5,25);fine(j,110.5,28);fine(j,113.5,28);
}
function settled(j:Run,target:number,f:number){
 for(let i=0;i<360;i++){const d=target-j.x(),v=j.p.player.body.vx;if(j.p.player.onGround&&j.feet()===f&&Math.abs(d)<.08&&Math.abs(v)<.08)return;
   if(Math.abs(v)>.3||Math.abs(d)<.08)j.tick(1);else j.tick(1,d>0?'right':'left');}
 throw Error('settle '+target+' '+j.status());
}
function attempt(j:Run,phase:number,arm=true){
 const a=trial(j),d=deck(j);if(arm)settled(j,79.5,28);
 if(arm){console.log('arming',j.status(),j.p.player.body.vx,a.deckX,d.x,j.p.ents.indexOf(a),j.p.ents.indexOf(d),d.solid);j.up();expect(a.phase).toBe('armed');}
 settled(j,78.5,28);j.until(()=>d.t%220===phase,260);
 expect(a.shadowX).toBe(d.solid.x);expect(a.deckX).toBe(d.solid.x);expect(a.shadowY).toBe(32*TILE);
 j.tick(1,'left','jump');j.until(()=>j.p.player.onGround&&j.p.player.body.vy>=0,100,'left','jump');
 console.log('launch phase/actual landing',phase,j.status(),a.phase,d.x/TILE,d.solid.dx);
}
function retry(j:Run){
 // From far shelf or the lower native catch, return without optional proof.
 if(j.feet()===25){
   j.until(()=>j.x()>=65.5,90,'right');j.until(()=>j.p.player.onGround&&j.feet()>=27,90);
 }
 if(j.feet()===27){
   j.until(()=>j.x()>=65.5,60,'right');j.until(()=>j.p.player.onGround&&j.feet()>=29,90);
 }
 if(j.feet()===29){
   j.until(()=>j.x()>=65.5,60,'right');j.until(()=>j.p.player.onGround&&j.feet()===32,90);
 }
 if(j.feet()===28){fine(j,79.5,28);return;}
 if(j.feet()===32){fine(j,76.5,32);j.climb(76.5,30);}
 j.stand(track,30);j.tick(2);j.until(()=>j.feet()<=27.95,45,'jump');j.until(()=>j.x()>=79.5,55,'right','jump');j.stand(track,28);fine(j,79.5,28);
}
function ride(j:Run,earned=true){
 const a=trial(j),d=deck(j);j.stand(track,26);
 if(earned)expect(a.boardWitness).toBe(true);
 const start=d.solid.x;
 j.until(()=>d.solid.x<=63.5*TILE,130);
 console.log('native ride',start-d.solid.x,a.rideDistance,j.status(),a.phase);
 expect(j.p.player.platformDx).toBe(d.solid.dx);expect(a.shadowX).toBe(d.solid.x);
 if(earned){expect(a.rideDistance).toBeGreaterThanOrEqual(96);expect(a.phase).toBe('ride');}
 j.tick(1,'left','jump');j.until(()=>j.p.player.onGround&&j.p.player.body.vy>=0,100,'left','jump');j.stand(track,25);
 console.log('far actual release landing',j.status(),a.phase,a.departureWitness);
 expect(a.earned).toBe(earned);
}
test('actual Hook-only prior07 ingress, exact native shadow follows early/late misses, real carry/departure and local tent, no payout',()=>{
 const s=slot(),j=run(s),p=j.p;s.abilities=['hook'];priorMouth(j);enter(j);control(j);
 const a=trial(j),d=deck(j),toast=vi.spyOn(p,'toastMsg');
 for(const phase of [134,24]){
   attempt(j,phase);j.stand(track,32);expect(a.boardWitness).toBe(false);expect(a.earned).toBe(false);
   const started=p.roomTime;retry(j);console.log('catch retry',phase,p.roomTime-started);expect(p.roomTime-started).toBeLessThan(240);
 }
 // Early departure after a genuine board but before actual travel:
 attempt(j,204);j.stand(track,26);expect(a.boardWitness).toBe(true);expect(a.rideDistance).toBeLessThan(96);
 j.tick(1);j.tick(1,'left','jump');j.until(()=>p.player.onGround&&p.player.body.vy>=0,100,'left','jump');
 expect(a.earned).toBe(false);expect(a.departureWitness).toBe(false);expect(a.phase).toBe('miss');
 if(j.feet()===26){j.tick(1,'right');j.until(()=>p.player.onGround&&[28,30,32].includes(j.feet()),150,'right');}
 else if(j.feet()===27||j.feet()===29){j.until(()=>j.x()>=65.5,70,'right');j.until(()=>p.player.onGround&&j.feet()===32,90);}
 retry(j);
 // A real physical traversal without the voluntary local proof stays
 // perfectly legal and does not reveal the outline.
 attempt(j,204,false);ride(j,false);fine(j,59.5,25);j.up();expect(a.earned).toBe(false);retry(j);
 const before={coins:s.coins,flags:{...s.flags},collected:[...s.collected],light:p.light},count=j.writes.length,gain=vi.spyOn(p,'gainLight');
 attempt(j,204);ride(j);fine(j,59.5,25);j.up();expect(toast).toHaveBeenCalledWith(TRACK_SHADOW_WORDS.en.done,expect.anything());j.up();
 expect({coins:s.coins,flags:s.flags,collected:s.collected,light:p.light}).toEqual(before);expect(j.writes.length).toBe(count);expect(gain).not.toHaveBeenCalled();
 expect(a.shadowX).toBe(d.solid.x);retry(j);returnEast(j);j.until(()=>p.def.id===seven,100,'right');j.tick(10);j.stand(seven,45);
 const restored=deserialize(serialize(s));restored.abilities=['wall','swim','double','hook'];restored.room=track;
 const ok=run(restored);ok.stand(track,28);expect(ok.x()).toBe(113.5);expect(trial(ok).earned).toBe(false);
},85000);
test('actual side cold faces, real overlap protection and independent Observatory old root and fallback',()=>{
 const s=slot(true),j=run(s),p=j.p;s.abilities=['hook'];priorMouth(j);
 const left=gate(j,0,40);expect(left.solid.active).toBe(false);
 s.abilities=[];s.flags['ab:hook']=1;j.tick(4);expect(left.solid.active).toBe(true);j.tick(55,'left');j.stand(seven,45);expect(j.x()).toBeGreaterThan(0);
 s.abilities=['hook'];s.bosses=[];s.flags['boss:leopard']='1' as unknown as number;j.tick(4);expect(left.solid.active).toBe(true);
 s.bosses=['leopard'];j.tick(34);expect(left.solid.active).toBe(false);
 j.until(()=>p.player.x<TILE&&p.player.x+p.player.body.w>0,60,'left');s.abilities=[];j.tick(1);expect(left.solid.active).toBe(false);
 s.abilities=['hook'];enter(j);fine(j,113.5,28);const right=gate(j,119,23);s.bosses=[];j.tick(4);expect(right.solid.active).toBe(true);
 j.tick(60,'right');j.stand(track,28);expect(j.x()).toBeLessThan(119);
 s.bosses=['leopard'];j.tick(34);expect(right.solid.active).toBe(false);
 j.until(()=>p.player.x+p.player.body.w>119*TILE&&p.player.x<120*TILE,60,'right');s.abilities=[];j.tick(1);expect(right.solid.active).toBe(false);
 s.abilities=['hook'];j.until(()=>p.def.id===seven,100,'right');j.tick(12);j.stand(seven,45);
 const raw=deserialize(serialize(s));raw.abilities=['hook','double'];raw.room=track;const ok=run(raw);ok.stand(track,28);expect(ok.x()).toBe(113.5);
 const bad=deserialize(serialize(raw));bad.visited=bad.visited.filter(id=>id!==track);const fallback=run(bad);fallback.stand(seven,11);expect(fallback.x()).toBe(82.5);
},85000);
