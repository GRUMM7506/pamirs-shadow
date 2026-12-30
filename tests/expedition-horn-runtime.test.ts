import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {Gate} from '../src/game/entities/mech';
import {HornCall,type HornPart} from '../src/game/entities/horn-call';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import {hornAllows,hornCheckpoint,hornCheckpointFallback,hornCrossing,hornGateProof,hornLinked,hornThreadsResume,HORN_THREADS_ENTERED} from '../src/story/expedition-horn-route';
import {HORN_CALLED,HORN_SIGNAL as S,HORN_WORDS,hornCalled} from '../src/story/expedition-horn';
import {lambCount,LAMB_IDS} from '../src/game/lore';
import {SHEARS_ROOM} from '../src/world/shears-route';
import {CLOUD_PASTURE_ROOM} from '../src/world/cloud-pasture-route';
import {HORN_LAYOUT as H,HORN_ROOM,HORN_CLOUD_GATE,HORN_THREADS_GATE} from '../src/world/horn-route';
import {LAKE_THREADS_ROOM,threadsCheckpoint} from '../src/world/expedition-lake-threads';
import {SATCHEL_ROOM} from '../src/world/satchel-route';
import {STEP_ROOM} from '../src/world/salt-step-route';
import {getRoom} from '../src/world/world';
import {mask} from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/ui/achievements',()=>({checkAchievements:vi.fn(),unlockAchievement:vi.fn()}));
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

function slot(){
  const s=newSave();
  s.room=HORN_ROOM;s.saveId='c_roof';s.coins=74;s.abilities=['wall'];
  s.visited=['c_roof',STEP_ROOM,SATCHEL_ROOM,SHEARS_ROOM,CLOUD_PASTURE_ROOM,HORN_ROOM,LAKE_THREADS_ROOM];
  s.flags={'design:west':1,'q:asht_water':2,'hint:heal':1};
  s.collected=['coins:a_salt:53,7'];
  return s;
}
function run(s=slot(),lang:Lang='en'){
  const input=new Input(),game={input,settings:{lang,shake:false,vibrate:false,flashes:false},
    setScene:vi.fn(),fadeTo:(_n:number,f:()=>void)=>f()} as unknown as Game;
  const p=new Play(game,s,-1),writes:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},hintOnce:()=>{},autosave:()=>writes.push(serialize(s))});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  const tick=(n:number,...actions:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...actions));p.update();}};
  const place=(cx:number,feet:number)=>{
    p.player.place(cx*TILE-p.player.body.w/2,feet*TILE-p.player.body.h);
    p.player.body.vx=p.player.body.vy=0;tick(3);
  };
  const at=(id:string,[x,y]:readonly[number,number])=>{
    p.loadRoom(id,{x:(x+.5)*TILE-p.player.body.w/2,y:(y+1)*TILE-p.player.body.h});tick(8);
  };
  const until=(ok:()=>boolean,n:number,...keys:Action[])=>{
    for(let i=0;i<n&&!ok();i++)tick(1,...keys);
    expect(ok(),p.def.id+': '+p.player.cx/TILE+'/'+p.player.bottom/TILE+' wall='+p.player.wallDir).toBe(true);
  };
  const up=()=>{tick(1);tick(1,'up');tick(1);};
  return {p,at,place,tick,until,up,writes};
}
function actualGate(p:Play,x:number,y:number):Gate{
  const found=p.ents.find(e=>e instanceof Gate&&e.x===x*TILE&&e.y===y*TILE);
  if(!(found instanceof Gate))throw new Error('expected actual authored gate');
  return found;
}

function call(p:Play,part:HornPart):HornCall{
  const a=p.ents.find(e=>e instanceof HornCall&&e.part===part);
  if(!(a instanceof HornCall))throw Error('missing horn '+part);
  return a;
}

test('two strictly reciprocal links and independent safe historic archives',()=>{
  const h=getRoom(HORN_ROOM)!,cl=getRoom(CLOUD_PASTURE_ROOM)!,th=getRoom(LAKE_THREADS_ROOM)!;
  const s=slot(),neighbors={cloud:cl,threads:th};
  expect([hornLinked(h,cl,'cloud'),hornLinked(h,th,'threads')]).toEqual([true,true]);
  expect([hornCrossing(cl,h,'cloud','r',150,10),hornCrossing(h,cl,'cloud','l',-1,10),
    hornCrossing(th,h,'threads','u',104,-1),hornCrossing(h,th,'threads','d',44,85)]).toEqual([true,true,true,true]);
  expect([hornCrossing(th,h,'threads','d',104,-1),hornCrossing(h,th,'threads','d',47,85),
    hornCrossing(cl,h,'cloud','r',150,11)]).toEqual([false,false,false]);
  expect(hornCheckpoint(s,h,neighbors)).toEqual(H.start);
  expect(hornGateProof(cl,HORN_CLOUD_GATE,s,[0,23])).toBeUndefined();
  expect(hornGateProof(th,HORN_THREADS_GATE,s,[0,6])).toBeUndefined();
  expect(hornThreadsResume(s,h,th)).toBeUndefined();
  s.abilities=[];s.flags['ab:wall']=1;s.flags[HORN_CALLED]=1;s.flags.a_shears_settled=1;s.flags['boss:khurshed']=1;
  expect([hornAllows('cloud',s),hornAllows('threads',s)]).toEqual([false,true]);
  expect(hornCheckpoint(s,h,neighbors)).toEqual(H.threadsStart);
  const old=threadsCheckpoint(s);
  for(const bad of [2,'1',true,Infinity]){s.flags[HORN_THREADS_ENTERED]=bad as number;expect(hornThreadsResume(s,h,th)).toBeUndefined();}
  s.flags[HORN_THREADS_ENTERED]=1;
  expect(hornThreadsResume(s,h,th)).toEqual(H.threadsResume);
  expect(threadsCheckpoint(s)).toBe(old);
  expect(hornThreadsResume({...s,visited:s.visited.filter(id=>id!==HORN_ROOM)},h,th)).toBeUndefined();
  const broken={...th,ents:th.ents?.filter(e=>!(e.type==='gate'&&e.x===103&&e.y===0))};
  expect(hornLinked(h,broken,'threads')).toBe(false);
  expect(hornThreadsResume(s,h,broken)).toBeUndefined();
  for(const bad of [NaN,Infinity,0,-1,'1']){
    s.flags[HORN_THREADS_GATE]=bad as number;
    expect([hornAllows('threads',s),hornAllows('cloud',s),hornThreadsResume(s,h,th)]).toEqual([false,false,undefined]);
  }
  expect(hornCheckpointFallback(s,getRoom('c_roof'),h,neighbors)).toBe('c_roof');
  s.flags[HORN_THREADS_GATE]=true as unknown as number;
  expect(hornGateProof(th,HORN_THREADS_GATE,s,[103,0])).toBe(true);
},85000);

test('native Cloud gate both directions denies fake Wall even with valid Threads route',()=>{
  const r=run(),p=r.p;r.at(CLOUD_PASTURE_ROOM,[145,10]);
  const gate=actualGate(p,149,6);
  p.save.abilities=[];p.save.flags['ab:wall']=1;r.tick(60,'right');
  expect(gate.isOpen(p)).toBe(false);expect(p.def.id).toBe(CLOUD_PASTURE_ROOM);
  p.save.abilities=['wall'];r.tick(40);expect(gate.solid.active).toBe(false);
  r.until(()=>p.def.id===HORN_ROOM,120,'right');r.tick(5);
  expect([p.hp,p.player.inWater,p.player.bottom/TILE]).toEqual([5,false,11]);
  r.until(()=>p.def.id===CLOUD_PASTURE_ROOM,120,'left');r.tick(5);
  expect([p.hp,p.player.inWater,p.player.bottom/TILE,p.save.flags[HORN_CALLED],p.save.flags[HORN_THREADS_ENTERED]]).toEqual([5,false,11,undefined,undefined]);
},85000);

test('native no-kit Threads roof and real reciprocal arrival receipt, archived east shelf',()=>{
  const s=slot();s.abilities=[];s.visited=s.visited.filter(id=>id!==HORN_ROOM);
  const r=run(s),p=r.p;r.at(LAKE_THREADS_ROOM,[104,2]);
  const gate=actualGate(p,103,0);
  s.flags[HORN_THREADS_GATE]='1' as unknown as number;r.tick(40,'jump');
  expect(p.def.id).toBe(LAKE_THREADS_ROOM);expect(gate.isOpen(p)).toBe(false);
  s.flags[HORN_THREADS_GATE]=1;r.tick(40);expect(gate.solid.active).toBe(false);
  r.until(()=>p.def.id===HORN_ROOM,60,'jump');r.tick(12);
  expect([p.hp,p.player.inWater,s.flags[HORN_THREADS_ENTERED],s.flags[HORN_CALLED]]).toEqual([5,false,undefined,undefined]);
  r.place(44.5,81);r.tick(1,'down','jump');r.until(()=>p.def.id===LAKE_THREADS_ROOM,65);
  expect([p.hp,s.flags[HORN_THREADS_ENTERED],s.flags[HORN_CALLED],s.coins,s.saveId]).toEqual([5,1,undefined,74,'c_roof']);
  const restored=deserialize(serialize(s))!,next=run(restored).p;
  next.loadRoom(LAKE_THREADS_ROOM,'save');
  expect([next.def.id,next.player.cx/TILE,next.player.bottom/TILE]).toEqual([LAKE_THREADS_ROOM,100.5,11]);
  expect(restored.flags['boss:dark']).toBeUndefined();
},85000);

test('upper audible cue physically stops at rock; no lamb receipt from held input or airway',()=>{
  const r=run(),p=r.p;r.at(HORN_ROOM,H.upperCall);const high=call(p,'upper'),low=call(p,'lower');
  const said=vi.spyOn(p,'toastMsg');
  const before=low.lambX,draw=()=>{
    const marks=vi.fn();high.render({fillRect:marks} as unknown as CanvasRenderingContext2D,p,high.x,high.y);
    return marks.mock.calls.map(x=>x.slice());
  };
  const idle=draw();r.tick(1,'up');
  expect([high.phase,high.arrived,low.lambX]).toEqual(['calling',false,before]);
  expect(said).toHaveBeenCalledWith(HORN_WORDS.en.high,expect.anything());
  expect(high.span).toBeGreaterThan(0);expect(high.span).toBeLessThanOrEqual(S.upperRange);
  r.tick(3,'up');expect(draw()).not.toEqual(idle);
  r.tick(120,'up');expect([high.phase,low.lambX,hornCalled(p.save),r.writes.length]).toEqual(['idle',before,false,0]);
  r.tick(1);r.tick(1,'jump');r.tick(4);r.up();
  expect(high.phase).toBe('idle');
},85000);

test('lower LOS call moves actual lamb only after signal; local save after arrival, old roster untouched',()=>{
  for(const paid of [false,true]){
    const s=slot();if(paid)s.flags['lambs:reward']=1;
    for(const id of LAMB_IDS.slice(0,paid?LAMB_IDS.length:LAMB_IDS.length-1))s.flags['lamb:'+id]=1;
    const r=run(s,'tg'),p=r.p;r.at(HORN_ROOM,H.lowerCall);
    const said=vi.spyOn(p,'toastMsg');
    const a=call(p,'lower'),before=a.lambX,flags={...s.flags},coins=s.coins,collected=[...s.collected],roster=lambCount(s);
    const wall={x:58*TILE,y:44*TILE,w:2,h:16,active:true,oneWay:false,dx:0,dy:0};
    p.map.solids.push(wall);r.up();
    expect([a.phase,a.arrived]).toEqual(['calling',false]);
    expect(said).toHaveBeenCalledWith(HORN_WORDS.tg.blocked,expect.anything());r.tick(100);
    expect([hornCalled(s),a.lambX,r.writes.length]).toEqual([false,before,0]);wall.active=false;
    r.up();expect([a.phase,a.arrived,a.lambX]).toEqual(['calling',true,before]);
    r.until(()=>a.phase==='moving',100);expect([a.lambX,hornCalled(s),r.writes.length]).toEqual([before,false,0]);
    r.tick(10,'up');expect(a.lambX).toBeGreaterThan(before);expect(hornCalled(s)).toBe(false);
    r.until(()=>hornCalled(s),130);
    expect([a.lambX,r.writes.length,p.save.coins,p.save.collected,lambCount(s)]).toEqual([70.5*TILE,1,coins,collected,roster]);
    expect(s.flags).toEqual({...flags,[HORN_CALLED]:1});
    expect(said).toHaveBeenCalledWith(HORN_WORDS.tg.done,expect.anything());
    r.tick(1);r.up();expect(r.writes.length).toBe(1);
    const loaded=deserialize(serialize(s))!,next=run(loaded);next.at(HORN_ROOM,H.lowerCall);
    expect([call(next.p,'lower').lambX,next.writes.length]).toEqual([70.5*TILE,0]);next.up();expect(next.writes.length).toBe(0);
  }
},85000);

test('interrupted lower call, actual room reload and death do not award local completion',()=>{
  const r=run(),p=r.p;r.at(HORN_ROOM,H.lowerCall);let a=call(p,'lower');const start=a.lambX;
  r.up();r.tick(8);r.at(HORN_ROOM,H.lowerCall);a=call(p,'lower');
  expect([a.phase,a.lambX,hornCalled(p.save),r.writes.length]).toEqual(['idle',start,false,0]);
  r.up();r.until(()=>a.phase==='moving',110);r.tick(5);
  r.at(HORN_ROOM,H.lowerCall);a=call(p,'lower');
  expect([a.phase,a.lambX,hornCalled(p.save),r.writes.length]).toEqual(['idle',start,false,0]);
  r.up();r.until(()=>a.phase==='moving',110);p.hp=0;a.update(p);
  expect([a.phase,a.lambX,hornCalled(p.save),r.writes.length]).toEqual(['idle',start,false,0]);
},85000);

test('old legal Threads save without Horn receipt still restores the original western start',()=>{
  const s=slot();s.room=LAKE_THREADS_ROOM;s.bosses=['dark'];s.abilities=['swim','double'];
  Object.assign(s.flags,{'sogd_public:open':1,fann_echo_addressed:1,'design:lift':1,'design:west':1});
  expect(threadsCheckpoint(s)).toBe(LAKE_THREADS_ROOM);
  const p=run(s).p;p.loadRoom(LAKE_THREADS_ROOM,'save');
  expect([p.def.id,p.player.cx/TILE,p.player.bottom/TILE,s.flags[HORN_THREADS_ENTERED]]).toEqual([LAKE_THREADS_ROOM,8.5,11,undefined]);
  const next=slot();next.abilities=[];next.flags['design:west']=1;
  const q=run(next).p;q.loadRoom(HORN_ROOM,'save');
  expect([q.def.id,q.player.cx/TILE,q.player.bottom/TILE]).toEqual([HORN_ROOM,50.5,81]);
},85000);
