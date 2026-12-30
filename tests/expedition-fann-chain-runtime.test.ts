import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Input,type Action} from '../src/engine/input';
import {FannChainTrial} from '../src/game/entities/fann-chain-trial';
import {Gate,MovingPlatform} from '../src/game/entities/mech';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import {chainCrossing,chainLinked,chainPair,chainCheckpoint} from '../src/story/expedition-fann-chain-route';
import {CHAIN_WORDS,CHAIN_WIND_TICKS} from '../src/story/expedition-fann-chain';
import {expeditionWestGoal} from '../src/story/expedition-west-route';
import {FANN_CHAIN_ROOM,FANN_CHAIN_LAYOUT as L} from '../src/world/fann-chain';
import {makeFannChain} from '../src/world/expedition-fann-chain';
import {FANN_WAVES_ROOM,FANN_WAVES_LAYOUT as W} from '../src/world/fann-waves';
import {fannWavesLinked,fannWavesCrossing} from '../src/story/expedition-fann-waves-route';
import {FANN_BUCKET_ROOM} from '../src/world/fann-bucket';
import {FANN_BELLOWS_ROOM} from '../src/world/fann-bellows';
import {FANN_SIPHON_GATE} from '../src/world/fann-siphon';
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
  const s=newSave();s.room=FANN_BUCKET_ROOM;s.saveId='l_cave';s.visited=['l_cave','r_sogd_names',FANN_BELLOWS_ROOM,FANN_BUCKET_ROOM];s.abilities=['swim','double'];s.bosses=['dark'];s.flags={'sogd_public:open':1,fann_echo_addressed:1};s.difficulty='normal';s.coins=71;s.collected=['older-item'];return s;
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
const chain=FANN_CHAIN_ROOM,bucket=FANN_BUCKET_ROOM;
function actor(j:Run):FannChainTrial{
  const a=j.p.ents.find(e=>e instanceof FannChainTrial);
  if(!(a instanceof FannChainTrial))throw Error('missing chain trial');
  return a;
}
function gate(j:Run,x:number,y:number):Gate{
  const a=j.p.ents.find(e=>e instanceof Gate&&e.x===x*TILE&&e.y===y*TILE);
  if(!(a instanceof Gate))throw Error('missing gate '+x+','+y);
  return a;
}
function lift(j:Run){
  const a=j.p.ents.find(e=>e instanceof MovingPlatform&&e.x===71*TILE);
  if(!(a instanceof MovingPlatform))throw Error('missing moving bucket');
  return a;
}
function bucketApproach(j:Run){
  j.stand(bucket,113);j.until(()=>j.x()<=70.4,180,'left');j.tick(10);
  if(j.feet()!==113){j.stand(bucket,114);j.climb(68.5,113);}
  j.walk(63.5);j.stand(bucket,113);
}
function bucketReturn(j:Run){
  j.walk(68.5);j.stand(bucket,113);j.until(()=>j.x()>=76.6,125,'right');j.tick(10);
  if(j.feet()!==113){j.stand(bucket,114);j.climb(78.5,113);}
  j.walk(85.5);j.stand(bucket,113);
}
function intoChain(j:Run,dash=false){
  if(dash){
    j.tick(2,'left');j.tick(1,'left','dash');expect(j.p.player.state).toBe('dash');
  }
  j.until(()=>j.p.def.id===chain,100,'left');j.tick(16);j.stand(chain,11);j.walk(50.5);j.stand(chain,11);
}
function intoBucket(j:Run,dash=false){
  j.walk(56.5);j.stand(chain,11);
  if(dash){
    j.tick(2,'right');j.tick(1,'right','dash');expect(j.p.player.state).toBe('dash');
  }
  j.until(()=>j.p.def.id===bucket,110,'right');j.tick(16);j.stand(bucket,113);
}
function descend(j:Run){
  j.walk(14.5);j.stand(chain,11);j.down(chain,14);
  for(const [x,f] of [[16.5,17],[14.5,20],[16.5,23],[14.5,26]] as const){j.walk(x);j.stand(chain,f);}
  j.walk(10.5);j.stand(chain,26);j.down(chain,29);
  for(const [x,f] of [[16.5,32],[14.5,35],[16.5,38],[14.5,41],[16.5,44]] as const){j.walk(x);j.stand(chain,f);}
  j.walk(22.5);j.stand(chain,44);j.down(chain,47);
  for(const [x,f] of [[16.5,50],[18.5,53],[16.5,56],[18.5,59],[16.5,62]] as const){j.walk(x);j.stand(chain,f);}
  j.walk(12.5);j.stand(chain,62);
}
function ascend(j:Run){
  j.walk(16.5);j.stand(chain,62);
  for(const [x,f] of [[18.5,59],[16.5,56],[18.5,53],[16.5,50],[18.5,47]] as const){j.climb(x,f);j.stand(chain,f);}
  j.walk(22.5);j.climb(22.5,44);j.walk(14.5);j.climb(14.5,41);
  for(const [x,f] of [[16.5,38],[14.5,35],[16.5,32],[14.5,29]] as const){j.climb(x,f);j.stand(chain,f);}
  j.walk(10.5);j.climb(10.5,26);j.walk(16.5);j.climb(16.5,23);
  for(const [x,f] of [[14.5,20],[16.5,17],[14.5,14],[14.5,11]] as const){j.climb(x,f);j.stand(chain,f);}
  j.walk(50.5);j.stand(chain,11);
}
test('exact ungated dry pair, true faces, no incidental route and old lawful archive requirement',()=>{
  const c=getRoom(chain)!,b=getRoom(bucket)!;expect(chainPair(c,b)).toBe(true);expect(chainLinked(c,b)).toBe(true);
  expect(chainCrossing(c,b,'r',60,10)).toBe(true);expect(chainCrossing(b,c,'l',59,112)).toBe(true);
  expect(chainCrossing(b,c,'l',59,107)).toBe(false);expect(chainCrossing(c,b,'r',60,11)).toBe(false);
  const bad={...b,rows:b.rows.map((r,y)=>y===109?r.slice(0,61)+'#'+r.slice(62):r)};
  expect(chainLinked(c,bad)).toBe(false);
  const fakeGate={...b,ents:[...(b.ents??[]),{type:'gate',x:60,y:108,w:1,h:5,flag:'fake'}]};
  expect(chainLinked(c,fakeGate)).toBe(false);expect(chainLinked({...c,x:c.x+1},b)).toBe(false);
  const unlinked=makeFannChain(true,false),waves=getRoom(FANN_WAVES_ROOM)!,[ex,et,eb]=W.chain;
  for(let y=et;y<=eb;y++){
    expect(unlinked.rows[y]?.[ex]).toBe('#');
    expect(c.rows[y]?.[ex]).toBe('.');
    expect(c.rows[y]?.[ex-1]).toBe('.');
  }
  expect(fannWavesLinked(waves,c,'chain')).toBe(true);
  expect(fannWavesLinked(waves,unlinked,'chain')).toBe(false);
  expect(fannWavesCrossing(c,waves,'chain','r',ex+1,eb)).toBe(true);
  expect(fannWavesCrossing(c,waves,'chain','r',ex+1,eb+1)).toBe(false);
  expect(c.ents?.filter(e=>e.type==='gate'||e.type==='save')).toEqual([]);
  const good=slot();good.room=chain;good.visited.push(chain);
  expect(chainCheckpoint(good,c,b,getRoom('l_cave'))).toBe(chain);
  const forged=slot();forged.room=chain;forged.visited.push(chain);forged.abilities=[];
  expect(chainCheckpoint(forged,c,b,getRoom('l_cave'))).toBe('l_cave');
  const absent=slot();absent.room=chain;absent.visited=['l_cave',chain];
  expect(chainCheckpoint(absent,c,b,getRoom('l_cave'))).toBe('l_cave');
  for(const lang of ['ru','tg','en'] as const)for(const word of Object.values(CHAIN_WORDS[lang])){
    expect([...word].filter(c=>c!==' '&&!hasGlyph(c))).toEqual([]);
    expect(wrapText(word,170).every(line=>textWidth(line)<=170)).toBe(true);
  }
});
test('actual old Bucket and legal Chain Continue dry, malformed archive corrected once, old gates and hints preserved',()=>{
  const old=run();old.stand(bucket,113);
  expect(old.writes).toEqual([]);expect(old.s.saveId).toBe('l_cave');
  for(const [x,y] of [[89,108],[13,0]] as const){
    expect(gate(old,x,y).flag).toBe(FANN_SIPHON_GATE);expect(gate(old,x,y).isOpen(old.p)).toBe(true);
  }
  expect(old.p.ents.filter(e=>e instanceof MovingPlatform)).toHaveLength(3);
  expect(expeditionWestGoal(old.s,bucket,getRoom)?.room).toBe('k_lift');
  const valid=slot();valid.room=chain;valid.visited.push(chain);
  const j=run(deserialize(serialize(valid)));j.stand(chain,11);expect(j.x()).toBeCloseTo(50.5);
  expect(actor(j).phase).toBe('idle');expect(j.writes).toEqual([]);expect(j.s.saveId).toBe('l_cave');
  expect(expeditionWestGoal(j.s,chain,getRoom)?.room).toBe(bucket);
  const bad=slot();bad.room=chain;bad.visited.push(chain);bad.abilities=['swim'];
  const z=run(bad);expect(z.p.def.id).toBe('l_cave');expect(z.writes).toHaveLength(1);
  expect(z.writes[0]?.room).toBe('l_cave');expect(z.writes[0]?.saveId).toBe('l_cave');
});
test('real old Bucket→Chain no-kit, full stair circuit, interrupt and rewind, exact 75-tick wet to dry dock and fresh grounded name',()=>{
  const j=run();j.s.abilities=[];j.s.bosses=[];const old=JSON.parse(JSON.stringify(j.s.flags)),light=j.p.light;
  bucketApproach(j);expect(lift(j).solid.active).toBe(true);intoChain(j);descend(j);
  const a=actor(j),wet=(L.wet[0]+.5)*TILE,dry=(L.dry[0]+.5)*TILE;
  expect([a.phase,a.progress,a.weightX,a.weightY]).toEqual(['idle',0,wet,(L.wet[1]+.5)*TILE]);
  expect(j.p.map.at(a.weightX,a.weightY)).toBe(T.WATER);
  j.walk(41.5);j.stand(chain,62);expect(a.nameVisible(j.p)).toBe(false);j.up();expect(j.p.toast?.text).toBe(CHAIN_WORDS.en.closed);
  j.walk(12.5);j.stand(chain,62);j.tick(1,'jump','up');j.tick(60);j.stand(chain,62);expect(a.phase).toBe('idle');
  // Press at a different mount, then keep holding while approaching: no
  // fresh grounded act at the winch and no hidden automatic wind.
  j.walk(8.5);j.tick(1,'up');j.until(()=>j.x()>=12.3,75,'right','up');j.tick(85,'up');
  expect(a.phase).toBe('idle');j.tick(1);j.walk(12.5);j.stand(chain,62);
  j.tick(20,'up');expect(a.phase).toBe('moving');expect(a.progress).toBeCloseTo(20/CHAIN_WIND_TICKS);
  const partial=a.weightX;expect(partial).toBeGreaterThan(wet);expect(partial).toBeLessThan(dry);
  j.tick(1);expect(a.phase).toBe('returning');
  j.tick(4,'up');expect(a.weightX).toBeLessThan(partial);
  j.tick(90,'up');expect([a.phase,a.weightX]).toEqual(['idle',wet]);
  j.tick(1);j.tick(25,'up');j.tick(4,'right','up');expect(a.phase).toBe('returning');
  j.tick(45);j.walk(12.5);j.stand(chain,62);expect(a.weightX).toBe(wet);
  j.tick(CHAIN_WIND_TICKS-1,'up');expect(a.phase).toBe('moving');expect(a.weightX).toBeLessThan(dry);
  j.tick(1,'up');expect([a.phase,a.progress,a.weightX]).toEqual(['docked',1,dry]);
  expect(j.p.map.at(a.weightX,a.weightY)).toBe(T.EMPTY);expect(a.nameVisible(j.p)).toBe(false);
  expect(j.p.toast?.text).toBe(CHAIN_WORDS.en.docked);j.tick(50,'up');
  j.tick(1);j.walk(41.5);j.stand(chain,62);expect(a.nameVisible(j.p)).toBe(true);
  j.up();expect(j.p.toast?.text).toBe(CHAIN_WORDS.en.name);
  expect([j.s.flags,j.s.coins,j.s.collected,j.s.saveId,j.p.light,j.p.hp,j.writes.length]).toEqual([old,71,['older-item'],'l_cave',light,5,0]);
  // The previously sealed face is now a genuine dry shortcut. Stop before
  // the new seam to verify the old counterweight remains docked on this visit.
  j.walk(57.5);j.stand(chain,62);expect(j.x()).toBeLessThan(59);
  expect(j.p.map.raw(W.chain[0],W.chain[1])).toBe(T.EMPTY);
  expect(j.p.map.raw(W.chain[0],W.chain[2]+1)).toBe(T.SOLID);
  expect(a.phase).toBe('docked');
  ascend(j);expect(a.nameVisible(j.p)).toBe(false);expect(a.phase).toBe('docked');
  intoBucket(j);bucketReturn(j);
  bucketApproach(j);intoChain(j);expect([actor(j).phase,actor(j).weightX]).toEqual(['idle',wet]);
  intoBucket(j);bucketReturn(j);
  expect([j.p.hp,j.s.flags,j.s.coins,j.s.collected,j.s.saveId,j.p.light,j.writes.length]).toEqual([5,old,71,['older-item'],'l_cave',light,0]);
});
test('both live Dash seam directions from lawful old Bucket while previous gates remain cold without full kit',()=>{
  const j=run();j.s.abilities=['dash'];j.s.bosses=[];
  expect(gate(j,89,108).isOpen(j.p)).toBe(false);expect(gate(j,13,0).isOpen(j.p)).toBe(false);
  bucketApproach(j);intoChain(j,true);intoBucket(j,true);bucketReturn(j);
  expect([j.p.hp,j.s.saveId,j.writes.length]).toEqual([5,'l_cave',0]);
  expect(gate(j,89,108).isOpen(j.p)).toBe(false);expect(gate(j,13,0).isOpen(j.p)).toBe(false);
});
