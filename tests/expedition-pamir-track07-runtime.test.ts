import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {Gate} from '../src/game/entities/mech';
import {PamirTrackContinuous} from '../src/game/entities/pamir-track-continuous';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import {PAMIR_TRACK07_ROOM as track,PAMIR_TRACK07_GATE} from '../src/world/pamir-track07-route';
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
import {trackSevenLinked,trackSevenCrossing,trackSevenGateProof,trackSevenCheckpoint} from '../src/story/expedition-pamir-track-seven-route';
import {TRACK_CONTINUOUS_WORDS} from '../src/story/expedition-pamir-track-seven';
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
 const s=newSave();s.room=six;s.saveId='c_roof';s.visited=['c_roof',rear,one,two,three,four,five,six];s.difficulty='normal';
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





function trial(j:Run):PamirTrackContinuous{
 const a=j.p.ents.find(e=>e instanceof PamirTrackContinuous);
 if(!(a instanceof PamirTrackContinuous))throw Error('missing trial '+j.status());
 return a;
}
function live(){
 return {rear:getRoom(rear),track:getRoom(one),bowl:getRoom(SNOW_BOWL_ROOM),beacon:getRoom(OBSERVATORY_BEACON_ROOM)};
}
test('exact true reciprocal vertical pair, both old roots and real ability membership',()=>{
 const s=slot(),n=live(),a=getRoom(six),b=getRoom(track);
 if(!a||!b)throw Error('rooms absent');
 expect(trackSevenLinked(a,b)).toBe(true);expect(trackSevenCrossing(a,b,'d',74,51)).toBe(true);expect(trackSevenCrossing(b,a,'u',74,-1)).toBe(true);
 expect(trackSevenCrossing(b,a,'u',77,-1)).toBe(false);expect(trackSevenLinked(a,{...b,rows:b.rows.map((r,i)=>i===1?r.slice(0,73)+'####'+r.slice(77):r)})).toBe(false);
 const check=(s:Save)=>trackSevenCheckpoint(s,n,getRoom(two),getRoom(three),getRoom(four),getRoom(five),a,b);
 expect(check(s)).toBe(six);s.visited.push(track);expect(check(s)).toBe(track);
 const alt=slot(true);alt.visited.push(track);expect(check(alt)).toBe(track);
 expect(check({...alt,visited:[one,two,three,four,five,six,track]})).not.toBe(track);
 for(const missing of [one,two,three,four,five,six])expect(check({...alt,visited:alt.visited.filter(id=>id!==missing)})).not.toBe(track);
 s.abilities=['double'];s.flags['ab:hook']=1;expect(trackSevenGateProof(a,PAMIR_TRACK07_GATE,s,[73,50],a,b)).toBe(false);
 s.abilities=['hook'];s.bosses=['dark'];for(const bad of ['1',0,-1,Infinity,NaN,false]){
   s.flags['boss:leopard']=bad as number;expect(trackSevenGateProof(b,PAMIR_TRACK07_GATE,s,[73,0],a,b)).toBe(false);
 }
 s.flags['boss:leopard']=true as unknown as number;expect(trackSevenGateProof(b,PAMIR_TRACK07_GATE,s,[73,0],a,b)).toBe(true);
 for(const w of Object.values(TRACK_CONTINUOUS_WORDS))for(const line of Object.values(w))for(const ch of line)expect(ch===' '||hasGlyph(ch),ch).toBe(true);
},85000);
function priorMouth(j:Run){
 j.stand(six,12);fine(j,28.5,12);j.climb(31.5,10);fine(j,36.5,10);fine(j,40.5,12);fine(j,43.5,12);
 fine(j,50.5,16);fine(j,59.5,16);j.climb(59.5,13);j.tick(2);j.until(()=>j.feet()<=10.95,45,'jump');j.until(()=>j.x()>=62.5,55,'right','jump');j.stand(six,11);
 fine(j,81.5,11);for(const f of [14,17,20,23,26,29,32,35,38,41,44,47])j.down(six,f);fine(j,74.5,47);
}
function enter(j:Run){
 j.tick(1,'down','jump');j.until(()=>j.p.def.id===track,100,'down','jump');j.tick(70);j.stand(track,3);
}
function control(j:Run){
 for(const f of [6,9,11])j.down(track,f);fine(j,82.5,11);fine(j,74.5,11);fine(j,70.5,11);fine(j,66.5,13);fine(j,60.5,13);
 j.climb(58.5,10);fine(j,46.5,10);fine(j,43.5,13);fine(j,30.5,13);j.climb(28.5,11);fine(j,13.5,11);
 for(const f of [14,17,20,23,26,29,32,35,38,41,44,47])j.down(track,f);fine(j,23.5,48);
}
function rise(j:Run){
 fine(j,18.5,48);j.climb(16.5,47);for(const f of [44,41,38,35,32,29,26,23,20,17,14,11])j.climb(13.5,f);
 fine(j,28.5,11);fine(j,32.5,13);fine(j,43.5,13);j.climb(46.5,10);fine(j,58.5,10);fine(j,61.5,13);fine(j,68.5,13);j.climb(71.5,11);
 fine(j,76.5,11);j.climb(76.5,9);j.climb(76.5,6);j.climb(74.5,3);
}
function swap(j:Run){
 const a=trial(j);j.up();expect(a.phase).toBe('armed');
 j.tick(1,'right','jump');j.until(()=>j.p.player.wallDir===1,45,'right','jump');j.tick(1,'right');expect(a.contactSides).toEqual([1]);
 j.tick(1,'left','jump');expect(a.wallJumps).toBe(1);j.until(()=>j.p.player.wallDir===-1,55,'left','jump');j.tick(1,'left');expect(a.contactSides).toEqual([1,-1]);
 j.tick(1,'right','jump');expect(a.wallJumps).toBe(2);
}
function hit(j:Run){
 const q=j.p.player,a=trial(j);j.until(()=>j.x()>=25.875&&q.body.vy>0,70,'right','jump');
 j.tick(1,'right','down','attack');console.log('actual strike',j.status(),a.phase,a.strikeX/TILE,a.strikeY/TILE,q.body.vy);
 expect(a.strikeWitness).toBe(true);expect(q.body.vy).toBe(-5.2);
}
function hook(j:Run,earned=true){
 const q=j.p.player,a=trial(j);j.tick(3,'right');expect(q.aimAnchor(j.p)).toMatchObject({x:32.5*TILE,y:38.5*TILE});
 j.tick(1,'right','dash');expect(q.hookTarget).toMatchObject({x:32.5*TILE,y:38.5*TILE});
 if(earned){expect(a.hookWitness).toBe(true);expect(a.pogoRise).toBeGreaterThanOrEqual(4);}
 j.until(()=>q.state==='normal',60,'right');expect(q.body.vy).toBe(-5);
 if(earned)expect(a.hookReleased).toBe(true);
 j.until(()=>q.onGround&&j.feet()===41&&q.body.vy>=0,90,'right');
 console.log('actual series landing',j.status(),a.phase,a.pogoRise);expect(a.earned).toBe(earned);
}
function retry(j:Run){
 if(j.feet()===41){
   j.until(()=>j.x()<=24.5||j.p.player.onGround&&j.feet()===48,150,'left');j.until(()=>j.p.player.onGround&&j.feet()===48,90);
 }
 fine(j,23.5,48);j.stand(track,48);
}
test('actual Hook-only old06 ingress and no optional skills, early/late physical misses, true airborne wall/Pogo/Hook and local flag',()=>{
 const s=slot(),j=run(s),p=j.p;s.abilities=['hook'];priorMouth(j);enter(j);control(j);
 const a=trial(j),toast=vi.spyOn(p,'toastMsg');
 j.up();expect(a.phase).toBe('idle');expect(toast).toHaveBeenCalledWith(TRACK_CONTINUOUS_WORDS.en.need,expect.anything());
 s.abilities=['hook','wall','pogo'];
 swap(j);j.tick(1,'right','down','attack');j.until(()=>p.player.onGround&&j.feet()===41&&p.player.body.vy>=0,90,'right');
 expect(a.strikeWitness).toBe(false);expect(a.earned).toBe(false);expect(a.phase).toBe('miss');
 const early=p.roomTime;retry(j);console.log('early catch retry',p.roomTime-early);expect(p.roomTime-early).toBeLessThan(240);
 swap(j);hit(j);j.until(()=>p.player.onGround&&p.player.body.vy>=0&&j.feet()===48,120,'right');
 expect(p.player.aimAnchor(p)).toBeNull();j.tick(1,'right','dash');expect(a.earned).toBe(false);expect(a.hookWitness).toBe(false);
 const late=p.roomTime;retry(j);console.log('late catch retry',p.roomTime-late);expect(p.roomTime-late).toBeLessThan(240);
 // Real Hook before the required Pogo is a physical shortcut only.
 swap(j);j.until(()=>j.x()>=25.875&&p.player.body.vy>0,70,'right','jump');
 expect(p.player.aimAnchor(p)).toMatchObject({x:32.5*TILE,y:38.5*TILE});j.tick(1,'right','dash');
 expect(p.player.hookTarget).toMatchObject({x:32.5*TILE,y:38.5*TILE});expect(a.phase).toBe('miss');expect(a.strikeWitness).toBe(false);
 j.until(()=>p.player.state==='normal',60,'right');j.until(()=>p.player.onGround&&j.feet()===41&&p.player.body.vy>=0,100,'right');expect(a.earned).toBe(false);retry(j);
 // Actually touch the facet after both wall jumps. A subsequent genuine
 // Hook from grounded support cannot fill in the interrupted sequence.
 swap(j);j.until(()=>p.player.onGround&&j.feet()===41&&p.player.body.vy>=0,90,'right');
 expect(a.phase).toBe('miss');j.until(()=>j.x()>=27.5,60,'right');
 expect(p.player.aimAnchor(p)).toMatchObject({x:32.5*TILE,y:38.5*TILE});j.tick(1,'right','dash');
 expect(p.player.hookTarget).toMatchObject({x:32.5*TILE,y:38.5*TILE});j.until(()=>p.player.state==='normal',60,'right');
 j.until(()=>p.player.onGround&&j.feet()===41&&p.player.body.vy>=0,100,'right');expect(a.earned).toBe(false);retry(j);
 const before={coins:s.coins,flags:{...s.flags},collected:[...s.collected],light:p.light},count=j.writes.length,gain=vi.spyOn(p,'gainLight');
 swap(j);hit(j);hook(j);expect(a.contactSides).toEqual([1,-1]);expect(a.wallJumps).toBe(2);fine(j,37.5,41);j.up();expect(toast).toHaveBeenCalledWith(TRACK_CONTINUOUS_WORDS.en.done,expect.anything());j.up();
 expect({coins:s.coins,flags:s.flags,collected:s.collected,light:p.light}).toEqual(before);expect(j.writes.length).toBe(count);expect(gain).not.toHaveBeenCalled();
 s.abilities=['hook'];retry(j);rise(j);j.tick(1);j.until(()=>p.def.id===six,100,'jump');j.tick(60);j.stand(six,47);
 const restored=deserialize(serialize(s));restored.abilities=['wall','swim','double','hook'];restored.room=track;
 const ok=run(restored);ok.stand(track,11);expect(ok.x()).toBe(82.5);expect(trial(ok).earned).toBe(false);
},85000);
test('actual cold vertical faces, overlapping body protection and independent old Observatory archive fallback',()=>{
 const s=slot(true),j=run(s),p=j.p;s.abilities=['hook'];priorMouth(j);
 const lower=gate(j,73,50);expect(lower.solid.active).toBe(false);
 s.abilities=[];s.flags['ab:hook']=1;j.tick(4);expect(lower.solid.active).toBe(true);j.down(six,50);j.climb(74.5,47);
 s.abilities=['hook'];s.bosses=[];s.flags['boss:leopard']='1' as unknown as number;j.tick(4);expect(lower.solid.active).toBe(true);
 s.bosses=['leopard'];j.tick(34);expect(lower.solid.active).toBe(false);j.tick(1,'down','jump');
 j.until(()=>p.player.bottom>50*TILE&&p.player.cy<51*TILE,35,'down','jump');s.abilities=[];j.tick(1);expect(lower.solid.active).toBe(false);
 s.abilities=['hook'];j.until(()=>p.def.id===track,90,'down','jump');j.tick(70);j.stand(track,3);
 const roof=gate(j,73,0);s.bosses=[];j.tick(4);expect(roof.solid.active).toBe(true);j.tick(1);j.tick(55,'jump');j.tick(20);j.stand(track,3);
 s.bosses=['leopard'];j.tick(34);expect(roof.solid.active).toBe(false);j.tick(1);j.tick(1,'jump');
 j.until(()=>p.player.y<TILE&&p.player.bottom>0&&p.player.cy>0,35,'jump');s.abilities=[];j.tick(1);expect(roof.solid.active).toBe(false);
 j.until(()=>p.player.y>=TILE&&p.player.onGround,100);j.tick(4);expect(roof.solid.active).toBe(true);j.stand(track,3);
 s.abilities=['hook'];j.tick(34);j.tick(1);j.until(()=>p.def.id===six,80,'jump');j.tick(60);j.stand(six,47);
 const raw=deserialize(serialize(s));raw.abilities=['hook','double'];raw.room=track;const ok=run(raw);ok.stand(track,11);expect(ok.x()).toBe(82.5);
 const bad=deserialize(serialize(raw));bad.visited=bad.visited.filter(id=>id!==track);const fallback=run(bad);fallback.stand(six,12);expect(fallback.x()).toBe(20.5);
},85000);
