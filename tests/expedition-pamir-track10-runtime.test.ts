import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {Gate} from '../src/game/entities/mech';
import {PamirTrackSnow} from '../src/game/entities/pamir-track-snow';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize,writeSlot,loadSlot,slotSnapshot,ngPlusSave} from '../src/game/save';
import {PAMIR_TRACK10_ROOM as track,PAMIR_TRACK10_GATE,PAMIR_TRACK10_LAYOUT as L} from '../src/world/pamir-track10-route';
import {PAMIR_TRACK09_ROOM as nine,PAMIR_TRACK09_LAYOUT as N} from '../src/world/pamir-track09-route';
import {PAMIR_TRACK08_ROOM as eight} from '../src/world/pamir-track08-route';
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
import {trackTenLinked,trackTenCrossing,trackTenGateProof,trackTenCheckpoint,TRACK_SNOW_KEY,trackSnowReleased} from '../src/story/expedition-pamir-track-ten-route';
import {TRACK_SNOW_WORDS} from '../src/story/expedition-pamir-track-ten';
import {getRoom} from '../src/world/world';
import {parseRoom} from '../src/world/room';
import {replayTrackSnow} from '../src/world/pamir-track-snow-replay';
import type {Ability} from '../src/game/player';
import {hasGlyph} from '../src/gfx/font';
import {buildHeroSprites} from '../src/gfx/hero';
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
buildHeroSprites();
const bytes=new Map<string,string>();
vi.stubGlobal('localStorage',{getItem:(k:string)=>bytes.get(k)??null,setItem:(k:string,v:string)=>bytes.set(k,v),removeItem:(k:string)=>bytes.delete(k)});
type Save=ReturnType<typeof newSave>;


function slot(beacon=false):Save{
 const s=newSave();s.room=nine;s.saveId='c_roof';s.visited=['c_roof',rear,one,two,three,four,five,six,seven,eight,nine];s.difficulty='normal';
 s.abilities=beacon?['hook','double','pogo']:['wall','swim','double','hook','pogo'];
 s.bosses=beacon?['leopard']:['dark','leopard'];s.coins=77;s.collected=['old'];
 s.flags=beacon?{[O.shutter]:1}:{'sogd_public:open':1,'design:lift':1,'design:west':1,'design:net':1};
 return s;
}
function run(s=slot(),lang:'ru'|'tg'|'en'='en',slotId=-1,preview=false){
  const input=new Input(),game={input,settings:{lang,shake:false,vibrate:false,flashes:false},setScene:vi.fn(),
    fadeTo:(_n:number,f:()=>void)=>f()} as unknown as Game;
  const p=new Play(game,s,slotId,preview),writes:Save[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},hintOnce:()=>{}});
  const save=p.autosave.bind(p);vi.spyOn(p,'autosave').mockImplementation(()=>{writes.push(deserialize(serialize(s)));save();});
  p.enter();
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







function trial(j:Run):PamirTrackSnow{
 const a=j.p.ents.find(e=>e instanceof PamirTrackSnow);if(!(a instanceof PamirTrackSnow))throw Error('missing trial '+j.status());return a;
}
function grounding(j:Run,f:number){return j.p.player.onGround&&j.p.player.body.vy>=0&&j.feet()===f;}
function pogo(j:Run,hold=11){
 const a=trial(j),q=j.p.player,start=j.p.roomTime;j.up();expect(a.phase).toBe('armed');
 j.until(()=>j.x()>=38.5,100,'right');j.tick(1,'right','jump');j.tick(hold,'right','jump');
 j.until(()=>q.cx+12>L.facet[0]*TILE&&q.bottom>=L.facet[2]*TILE-20&&q.bottom<=L.facet[2]*TILE-6&&q.body.vy>0,70,'right');
 j.tick(1,'right','down','attack');console.log('native pogo',j.status(),a.phase,q.body.vy,q.body.vx);expect(a.phase).toBe('bounce');
 j.until(()=>grounding(j,42),100,'right');expect(a.completedBands).toBe(1);console.log('band1',j.status(),j.p.roomTime-start);fine(j,48.5,42);
}
function hooks(j:Run){
 const a=trial(j),q=j.p.player;j.tick(1,'right','dash');expect(a.phase).toBe('first');
 j.until(()=>a.firstReleased,60,'right');j.until(()=>q.body.vy>0&&q.aimAnchor(j.p)?.x===(L.second[0]+.5)*TILE,65,'right');
 j.tick(1,'right','dash');expect(a.phase).toBe('second');j.until(()=>a.secondReleased,60,'right');
 j.until(()=>grounding(j,43),100,'right');expect(a.completedBands).toBe(2);console.log('band2',j.status());fine(j,67.5,43);
}
function overhang(j:Run,delay=20,proof=true){
 const a=trial(j);j.until(()=>j.x()>=70.5,90,'right');j.tick(1,'right','jump');j.tick(delay,'right','jump');j.tick(1,'right');
 console.log('double before',j.status(),a.phase);j.tick(1,'right','jump');j.until(()=>grounding(j,37)||j.p.player.onGround&&j.p.player.body.vy>=0&&j.feet()>=44,130,'right','jump');
 console.log('band3',j.status(),a.phase,a.completedBands,a.doubleX);if(delay===20){if(proof)expect(a.phase).toBe('ready');fine(j,82.5,37);}
}
function diagnostic(slotId=-1,preview=false,raw?:number){
 const s=slot();s.room=track;s.visited.push(track);if(raw!==undefined)s.flags[TRACK_SNOW_KEY]=raw;
 if(slotId>=0)writeSlot(slotId,s);const j=run(s,'en',slotId,preview);j.p.player.place(35.5*TILE-j.p.player.body.w/2,45*TILE-j.p.player.body.h);j.tick(4);j.stand(track,45);return j;
}
test('actual mounted Pogo, both native rings and delayed Double, explicit fresh final Up only',()=>{
 const j=diagnostic(0),a=trial(j);pogo(j);hooks(j);overhang(j);
 const before=slotSnapshot(0).save,checkpoint=j.s.saveId,count=j.writes.length;
 expect(trackSnowReleased(j.s)).toBe(false);expect(loadSlot(0)?.flags[TRACK_SNOW_KEY]).toBeUndefined();j.tick(10);expect(slotSnapshot(0).save).toBe(before);
 j.up();expect(a.released).toBe(true);expect(j.s.flags[TRACK_SNOW_KEY]).toBe(1);expect(loadSlot(0)?.flags[TRACK_SNOW_KEY]).toBe(1);expect(j.writes.length).toBe(count+1);expect(j.s.saveId).toBe(checkpoint);
 j.tick(30,'up');j.up();expect(j.writes.length).toBe(count+1);expect(ngPlusSave(j.s).flags[TRACK_SNOW_KEY]).toBeUndefined();
},85000);

function priorMouth(j:Run){
 j.stand(nine,45);fine(j,20.5,45);j.climb(16.5,44);
 for(const f of N.shaft.treads.slice(0,-1).reverse())j.climb(15.5,f);
 fine(j,16.5,11);j.climb(16.5,9);j.climb(16.5,6);j.climb(14.5,3);
}
function enter(j:Run){
 j.tick(1);j.until(()=>j.p.def.id===track,70,'jump');j.tick(10);j.stand(track,49);fine(j,47.5,49);
}
function control(j:Run){fine(j,32.5,49);j.climb(32.5,47);j.climb(32.5,44);fine(j,35.5,45);}
function returnNine(j:Run){
 fine(j,35.5,45);j.climb(33.5,44);j.down(track,47);j.down(track,49);fine(j,44.5,49);j.until(()=>j.p.def.id===nine,90,'down','jump');j.tick(8);j.stand(nine,3);
 j.down(nine,6);j.down(nine,9);j.down(nine,11);fine(j,15.5,11);for(const f of N.shaft.treads.slice(1))j.down(nine,f);fine(j,26.5,45);
}
function neighbors(){return {rear:getRoom(rear),track:getRoom(one),bowl:getRoom(SNOW_BOWL_ROOM),beacon:getRoom(OBSERVATORY_BEACON_ROOM)};}
test('exact linked hatches, independent genuine old roots and malformed values',()=>{
 const s=slot(),a=getRoom(nine),b=getRoom(track);if(!a||!b)throw Error('rooms absent');
 expect(trackTenLinked(a,b)).toBe(true);expect(trackTenCrossing(a,b,'u',14,-1)).toBe(true);expect(trackTenCrossing(b,a,'d',44,51)).toBe(true);expect(trackTenCrossing(b,a,'d',42,51)).toBe(false);
 expect(trackTenLinked(a,{...b,rows:b.rows.map((r,i)=>i===49?r.slice(0,44)+'.'+r.slice(45):r)})).toBe(false);
 const checkpoint=(s:Save)=>trackTenCheckpoint(s,neighbors(),getRoom(two),getRoom(three),getRoom(four),getRoom(five),getRoom(six),getRoom(seven),getRoom(eight),a,b);
 expect(checkpoint(s)).toBe(nine);s.visited.push(track);expect(checkpoint(s)).toBe(track);
 const alt=slot(true);alt.visited.push(track);expect(checkpoint(alt)).toBe(track);
 for(const missing of [one,two,three,four,five,six,seven,eight,nine])expect(checkpoint({...alt,visited:alt.visited.filter(id=>id!==missing)})).not.toBe(track);
 s.abilities=['double'];s.flags['ab:hook']=1;expect(trackTenGateProof(a,PAMIR_TRACK10_GATE,s,[13,0],a,b)).toBe(false);
 s.abilities=['hook'];s.bosses=[];s.flags['boss:leopard']='1' as unknown as number;expect(trackTenGateProof(b,PAMIR_TRACK10_GATE,s,[43,50],a,b)).toBe(false);
 for(const value of [2,-1,0,Infinity,NaN,'1',true,null]){s.flags[TRACK_SNOW_KEY]=value as number;expect(trackSnowReleased(s)).toBe(false);}
 for(const lang of ['ru','tg','en'] as const)for(const line of Object.values(TRACK_SNOW_WORDS[lang]))for(const ch of line)if(/^[А-Яа-яЁёҒғҚқҶҷҲҳӢӣӮӯ]$/u.test(ch))expect(hasGlyph(ch),ch).toBe(true);
});
test('actual old09 to10 ingress Hook-only, complete ordered challenge with real kit, immediate ordinary write then natural return',()=>{
 const s=slot(true);writeSlot(1,s);const j=run(s,'en',1);priorMouth(j);s.abilities=['hook'];j.tick(2);enter(j);control(j);
 const a=trial(j);j.up();expect(a.phase).toBe('idle');expect(trackSnowReleased(s)).toBe(false);
 s.abilities=['hook','pogo','double'];pogo(j);hooks(j);overhang(j);
 const before=slotSnapshot(1).save,count=j.writes.length,checkpoint=s.saveId,coins=s.coins,items=[...s.collected],light=j.p.light;
 expect(loadSlot(1)?.flags[TRACK_SNOW_KEY]).toBeUndefined();expect(trackSnowReleased(s)).toBe(false);
 j.up();expect(a.released).toBe(true);expect(j.writes.length).toBe(count+1);expect(slotSnapshot(1).save).not.toBe(before);
 const persisted=loadSlot(1)!;expect(persisted.flags[TRACK_SNOW_KEY]).toBe(1);expect(persisted.saveId).toBe(checkpoint);expect(persisted.coins).toBe(coins);expect(persisted.collected).toEqual(items);expect(j.p.light).toBe(light);
 const continued=run(persisted,'en',1);expect(trackSnowReleased(continued.s)).toBe(true);
 // Actual end shelf→lower catch: step right off hard ledge; lower corridor returns left.
 j.until(()=>j.x()>=86.4,80,'right');j.until(()=>grounding(j,49),90);j.until(()=>j.x()<=33,450,'left');fine(j,32.5,49);j.climb(32.5,47);j.climb(32.5,44);fine(j,35.5,45);returnNine(j);
 expect(trackSnowReleased(s)).toBe(true);
},85000);
test('preview local completion writes no durable flag, imported malformed normalized only by genuine release',()=>{
 for(const [slotId,preview,raw] of [[-1,true,undefined],[2,false,'1' as unknown as number]] as const){
  const j=diagnostic(slotId,preview,raw);pogo(j);hooks(j);overhang(j);const count=j.writes.length;expect(trackSnowReleased(j.s)).toBe(false);j.up();expect(trial(j).released).toBe(true);
  expect(j.writes.length).toBe(count+(slotId>=0?1:0));expect(trackSnowReleased(j.s)).toBe(slotId>=0);
  if(slotId>=0)expect(loadSlot(slotId)?.flags[TRACK_SNOW_KEY]).toBe(1);
 }
},85000);
function recoverC(j:Run){
 const t=j.p.roomTime;
 if(j.feet()===44&&j.x()>75.7)j.until(()=>j.p.player.onGround&&j.feet()>=46,100,'left');
 if(j.feet()===49){fine(j,74.5,49);j.climb(74.5,46);}
 if(j.feet()===46)j.climb(74.5,44);
 fine(j,73.5,44);j.tick(2);j.until(()=>j.feet()<=42.95,45,'jump');j.until(()=>j.x()<=71.5,60,'left','jump');j.stand(track,43);
 fine(j,70.5,43);console.log('C retry',j.p.roomTime-t);expect(j.p.roomTime-t).toBeLessThan(240);
}
test('actual genuine early and late Double denied; real previous band fresh retries, then true final release',()=>{
 const j=diagnostic(),a=trial(j);pogo(j);hooks(j);
 for(const d of [8,35]){
  overhang(j,d);expect(a.phase).toBe('miss');expect(a.completedBands).toBe(2);expect(trackSnowReleased(j.s)).toBe(false);
  recoverC(j);expect(a.phase).toBe('miss');j.tick(8);expect(a.phase).toBe('miss');j.up();expect(a.phase).toBe('band2');fine(j,67.5,43);
 }
 overhang(j);j.up();expect(a.released).toBe(true);expect(trackSnowReleased(j.s)).toBe(false);
},85000);
test('actual low early Pogo and wrong rising Hook fail, with real short return and fresh retry; no forged skipped band',()=>{
 const j=diagnostic(),a=trial(j),q=j.p.player;j.up();j.until(()=>j.x()>=38.5,100,'right');j.tick(1,'right','jump');j.tick(5,'right','jump');
 j.until(()=>q.cx+12>L.facet[0]*TILE&&q.bottom>=L.facet[2]*TILE-20&&q.bottom<=L.facet[2]*TILE-6&&q.body.vy>0,80,'right');j.tick(1,'right','down','attack');
 j.until(()=>grounding(j,49),130,'right');expect(a.phase).toBe('miss');expect(a.completedBands).toBe(0);let t=j.p.roomTime;
 fine(j,40.5,49);j.climb(40.5,47);j.tick(2);j.until(()=>j.feet()<=44.95,45,'jump');j.until(()=>j.x()<=37.5,50,'left','jump');j.stand(track,45);fine(j,35.5,45);
 console.log('A retry',j.p.roomTime-t);expect(j.p.roomTime-t).toBeLessThan(240);pogo(j);
 j.tick(1,'right','dash');j.until(()=>a.firstReleased,60,'right');j.tick(8,'right');expect(q.aimAnchor(j.p)).toBeNull();j.tick(1,'right','dash');j.until(()=>grounding(j,49),140,'right');expect(a.phase).toBe('miss');expect(a.completedBands).toBe(1);t=j.p.roomTime;
 fine(j,50.5,49);j.climb(50.5,46);j.climb(50.5,44);j.tick(2);j.until(()=>j.feet()<=41.95,45,'jump');j.until(()=>j.x()<=48.5,55,'left','jump');j.stand(track,42);fine(j,48.5,42);
 console.log('B retry',j.p.roomTime-t);expect(j.p.roomTime-t).toBeLessThan(240);expect(a.phase).toBe('miss');j.up();expect(a.phase).toBe('band1');hooks(j);overhang(j);j.up();expect(a.released).toBe(true);
},85000);
test('actual later-band direct arrival without earlier proof does not give rope or save',()=>{
 const j=diagnostic(3),a=trial(j);j.until(()=>grounding(j,47),90,'right');fine(j,40.5,47);j.down(track,49);j.until(()=>j.x()>=74.5,350,'right');j.stand(track,49);recoverC(j);fine(j,67.5,43);overhang(j,20,false);
 expect(a.phase).toBe('idle');expect(a.completedBands).toBe(0);const count=j.writes.length,before=slotSnapshot(3).save;j.up();expect(a.released).toBe(false);expect(j.writes.length).toBe(count);expect(slotSnapshot(3).save).toBe(before);
},85000);
test('actual cold roof and bottom with genuine physical overlap protection',()=>{
 const s=slot(true),j=run(s);priorMouth(j);const roof=gate(j,13,0);
 expect(roof.solid.active).toBe(false);s.abilities=['double'];s.flags['ab:hook']=1;j.tick(4);expect(roof.solid.active).toBe(true);j.tick(40,'jump');j.stand(nine,3);
 s.abilities=['hook'];s.bosses=[];s.flags['boss:leopard']='1' as unknown as number;j.tick(4);expect(roof.solid.active).toBe(true);s.bosses=['leopard'];j.tick(40);expect(roof.solid.active).toBe(false);
 j.until(()=>j.p.player.y<TILE&&j.p.player.bottom>0,35,'jump');s.abilities=[];j.tick(1);expect(roof.solid.active).toBe(false);expect(j.p.def.id).toBe(nine);s.abilities=['hook'];j.stand(nine,3);j.tick(1);j.until(()=>j.p.def.id===track,60,'jump');j.tick(10);j.stand(track,49);
 fine(j,44.5,49);const bottom=gate(j,43,50);s.bosses=[];j.tick(4);expect(bottom.solid.active).toBe(true);j.tick(30,'down','jump');expect(j.p.def.id).toBe(track);j.stand(track,50);
 s.bosses=['leopard'];j.tick(40);expect(bottom.solid.active).toBe(false);j.until(()=>j.p.def.id===nine,80,'down','jump');j.tick(10);j.stand(nine,3);
},85000);

test('actual replay uses production actor, native input and actual physical geometry, not synthesized receipt',()=>{
 const d=getRoom(track)!;const ab=new Set<Ability>(['hook','pogo','double']);
 expect(replayTrackSnow(d,parseRoom(d).map,ab)).toBe(true);
 for(const missing of ab)expect(replayTrackSnow(d,parseRoom(d).map,new Set([...ab].filter(a=>a!==missing)))).toBe(false);
 for(const [x,y] of [[L.facet[0],L.facet[2]],[L.band1[0],L.band1[2]],[L.band2[0],L.band2[2]],[L.band3[0],L.band3[2]],[L.ceiling[0],L.ceiling[2]]]){
  const bad={...d,rows:d.rows.map((r,i)=>i===y?r.slice(0,x)+'.'+r.slice(x+1):r)};
  expect(replayTrackSnow(bad,parseRoom(bad).map,ab)).toBe(false);
 }
 const bad={...d,ents:d.ents?.map(e=>e.type==='anchor'&&e.x===L.first[0]?{...e,x:e.x+1}:e)};
 expect(replayTrackSnow(bad,parseRoom(bad).map,ab)).toBe(false);
});

// prompt() already chooses its own keyboard icon, or no icon on touch.
// Localized strings must contain only the action, not an unsupported token.
test('snow trial action prompts never duplicate the input glyph',()=>{
 for(const lang of ['ru','tg','en'] as const)
  for(const key of ['start','retry','pull'] as const)
   expect(TRACK_SNOW_WORDS[lang][key]).not.toMatch(/[{}]/u);
});
