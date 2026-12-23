import {makeSaltStep} from '../src/world/expedition-salt-step';
import {SATCHEL_ROOM,SATCHEL_GATE} from '../src/world/satchel-route';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import {Gate,gateOpen} from '../src/game/entities/mech';
import {SaltStudy} from '../src/game/entities/salt-study';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import {AdjacentCells} from '../src/gfx/adjacent-cells';
import {
  saltStepAllows,saltStepCheckpoint,saltStepCheckpointFallback,saltStepCrossing,saltStepGateProof,saltStepLinked,saltStepPair,
} from '../src/story/expedition-salt-step-route';
import {SALT_STUDY_WORDS} from '../src/story/expedition-salt-step';
import {roomInfos,travelStops} from '../src/ui/worldmap';
import {BROKEN_SPUR_ROOM} from '../src/world/expedition-broken-spur';
import {WATERLINE_ROCK_LAYOUT,WATERLINE_ROCK_ROOM} from '../src/world/expedition-waterline-rock';
import {STEP_LAYOUT as S,STEP_ROCK_GATE,STEP_ROOM,STEP_SPUR_GATE} from '../src/world/salt-step-route';
import {getRoom,putRoom} from '../src/world/world';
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

const peers=()=>({spur:getRoom(BROKEN_SPUR_ROOM),rock:getRoom(WATERLINE_ROCK_ROOM)});
function slot(){
  const s=newSave();
  s.room=STEP_ROOM;s.saveId='c_roof';s.coins=74;
  s.visited=['c_roof',BROKEN_SPUR_ROOM,WATERLINE_ROCK_ROOM,STEP_ROOM];
  s.flags={[STEP_SPUR_GATE]:1,'q:asht_water':2,'hint:heal':1};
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

test('old Salt Step pairs keep independent scopes and the new Satchel face stays solid when not linked',()=>{
  const step=getRoom(STEP_ROOM)!,{rock,spur}=peers();
  expect([saltStepLinked(step,spur,'spur'),saltStepLinked(step,rock,'rock')]).toEqual([true,true]);
  expect([saltStepPair(step,spur!),saltStepPair(rock!,step)]).toEqual(['spur','rock']);
  expect([
    saltStepCrossing(step,spur!,'spur','r',89,42),saltStepCrossing(spur!,step,'spur','l',0,59),
    saltStepCrossing(rock!,step,'rock','u',14,17),saltStepCrossing(step,rock!,'rock','d',44,67),
  ]).toEqual([true,true,true,true]);
  expect([
    saltStepCrossing(step,spur!,'spur','r',89,39),saltStepCrossing(spur!,step,'spur','r',0,59),
    saltStepCrossing(rock!,step,'rock','u',17,17),saltStepCrossing(step,rock!,'rock','u',44,67),
  ]).toEqual([false,false,false,false]);
  expect(roomInfos().get(STEP_ROOM)?.doors.map(d=>d.to).sort()).toEqual([BROKEN_SPUR_ROOM,WATERLINE_ROCK_ROOM,SATCHEL_ROOM].sort());
  expect(travelStops([STEP_ROOM]).some(s=>s.id===STEP_ROOM)).toBe(false);
  const [sx,st,sb]=S.satchel;
  const unlinked=makeSaltStep(true,true);
  for(let y=st;y<=sb;y++) {
    expect(unlinked.rows[y]?.[sx]).toBe('#');
    expect(step.rows[y]?.[sx]).toBe('.');
  }
  expect(step.ents?.filter(e=>e.type==='gate'&&e.x===sx&&e.y===st).map(e=>[e.w,e.h,e.flag])).toEqual([[1,5,SATCHEL_GATE]]);

  const s=slot();s.flags[STEP_ROCK_GATE]=1;s.flags['ab:wall']=1;
  expect([saltStepAllows('spur',s),saltStepAllows('rock',s)]).toEqual([true,false]);
  s.abilities=['double','light'];
  expect(saltStepAllows('rock',s)).toBe(false);
  s.abilities.push('wall');
  for(const v of [0,-1,Infinity,NaN,'1']){
    s.flags[STEP_SPUR_GATE]=v as number;
    expect([saltStepAllows('spur',s),saltStepAllows('rock',s)]).toEqual([false,false]);
  }
  s.flags[STEP_SPUR_GATE]=true as unknown as number;
  expect([saltStepAllows('spur',s),saltStepAllows('rock',s)]).toEqual([true,true]);
  expect(saltStepGateProof(rock!,STEP_SPUR_GATE,s,[WATERLINE_ROCK_LAYOUT.spur[0],0])).toBeUndefined();
  expect(saltStepGateProof(spur!,STEP_SPUR_GATE,s)).toBeUndefined();
  const malformed={...step,rows:[...step.rows]};
  malformed.rows[67]=malformed.rows[67]!.slice(0,44)+'#'+malformed.rows[67]!.slice(45);
  expect([saltStepLinked(malformed,rock,'rock'),saltStepGateProof(malformed,STEP_ROCK_GATE,s,[43,67])]).toEqual([false,false]);
},85000);

test('the actual no-kit Spur route works in both directions, refusing malformed West and preserving old receipts',()=>{
  const r=run();r.at(BROKEN_SPUR_ROOM,[3,61]);
  r.p.save.flags[STEP_SPUR_GATE]='1' as unknown as number;
  const gate=actualGate(r.p,0,57);
  expect(gateOpen(r.p,STEP_SPUR_GATE)).toBe(true);
  expect(gate.isOpen(r.p)).toBe(false);
  r.tick(75,'left');expect(r.p.def.id).toBe(BROKEN_SPUR_ROOM);
  r.p.save.flags[STEP_SPUR_GATE]=1;expect(gate.isOpen(r.p)).toBe(true);
  r.until(()=>r.p.def.id===STEP_ROOM,95,'left');r.tick(28);
  expect([r.p.hp,r.p.player.bottom/TILE,r.p.player.inWater,r.p.save.abilities]).toEqual([5,45,false,[]]);
  r.until(()=>r.p.def.id===BROKEN_SPUR_ROOM,105,'right');r.tick(12);
  expect([r.p.hp,r.p.player.bottom/TILE,r.p.save.abilities,r.p.save.collected]).toEqual([5,62,[],slot().collected]);
},85000);

test('Rock rejects fake Wall and West independently, then a real held Wall ascent and dry drop return work',()=>{
  const r=run(),p=r.p;r.at(WATERLINE_ROCK_ROOM,[14,20]);
  const rockGate=actualGate(p,13,17);
  p.save.flags['ab:wall']=1;p.save.flags[STEP_ROCK_GATE]=1;
  const star=vi.spyOn(p,'perk').mockImplementation(id=>id==='starjump');
  expect(rockGate.isOpen(p)).toBe(false);
  r.tick(30,'jump');r.tick(22);expect(p.def.id).toBe(WATERLINE_ROCK_ROOM);
  star.mockRestore();
  p.save.abilities=['wall'];p.save.flags[STEP_SPUR_GATE]=0;
  expect(rockGate.isOpen(p)).toBe(false);
  p.save.flags[STEP_SPUR_GATE]=1;
  expect(rockGate.isOpen(p)).toBe(true);
  r.tick(35);expect(rockGate.solid.active).toBe(false);
  r.place(13.55,21);
  const movement=vi.spyOn(p,'event');
  r.tick(1,'left');r.tick(1,'left','jump');
  r.until(()=>p.player.wallDir===-1,45,'left','jump');
  r.tick(2,'left');r.tick(1,'right','jump');
  r.until(()=>p.def.id===STEP_ROOM,80,'right','jump');r.tick(38);
  expect([p.player.inWater,p.hp]).toEqual([false,5]);
  expect(movement.mock.calls.some(([event])=>event==='walljump')).toBe(true);
  expect([62,65]).toContain(p.player.bottom/TILE);
  const stepGate=actualGate(p,43,67);
  p.save.abilities=[];expect(stepGate.isOpen(p)).toBe(false);
  r.place(44.5,65);
  r.tick(1,'down','jump');r.tick(22);expect(p.def.id).toBe(STEP_ROOM);
  p.save.abilities=['wall'];r.place(44.5,65);
  r.tick(1,'down','jump');r.until(()=>p.def.id===WATERLINE_ROCK_ROOM,60);
  r.tick(30);
  expect([p.hp,p.player.inWater,p.player.bottom/TILE,p.save.abilities,p.save.coins]).toEqual([5,false,21,['wall'],74]);
},85000);

test('visited saves require an authorized return and use the matching dry stand; stale archives use an old safe save',()=>{
  const step=getRoom(STEP_ROOM),neighbors=peers(),s=slot();
  expect(saltStepCheckpoint(s,step,neighbors)).toEqual(S.start);
  expect(saltStepCheckpoint(s,step,{rock:neighbors.rock})).toBeUndefined();
  const rockOnly=deserialize(serialize(s));rockOnly.abilities=['wall'];
  expect(saltStepCheckpoint(rockOnly,step,{rock:neighbors.rock})).toEqual(S.rockStart);
  expect(saltStepCheckpoint({...rockOnly,visited:[WATERLINE_ROCK_ROOM]},step,neighbors)).toBeUndefined();
  const full=run(s);full.p.enter();full.tick(8);
  expect([full.p.def.id,full.p.player.cx/TILE,full.p.player.bottom/TILE,full.p.player.onGround])
    .toEqual([STEP_ROOM,S.start[0]+.5,S.start[1]+1,true]);

  const original=neighbors.spur!;
  try{
    const [x,y]=S.spur.spur;
    putRoom({...original,ents:original.ents?.filter(e=>!(e.type==='gate'&&e.x===x&&e.y===y))});
    const r=run(rockOnly);r.p.enter();r.tick(8);
    expect([r.p.def.id,r.p.player.cx/TILE,r.p.player.bottom/TILE,r.p.player.onGround])
      .toEqual([STEP_ROOM,S.rockStart[0]+.5,S.rockStart[1]+1,true]);
  }finally{putRoom(original);}
  const stale=slot();stale.flags[STEP_SPUR_GATE]=0;
  expect(saltStepCheckpointFallback(stale,getRoom('c_roof'))).toBe('c_roof');
  const recover=run(stale);recover.p.enter();recover.tick(8);
  expect([recover.p.def.id,recover.p.save.coins,recover.p.save.collected]).toEqual(['c_roof',74,slot().collected]);
},85000);

test('strict physical preview agrees with an exact Salt Step gate, never a permissive generic West flag',()=>{
  const r=run();r.at(STEP_ROOM,[88,44]);const p=r.p;
  const adjacent=(p as unknown as {adjacent?:AdjacentCells}).adjacent;
  if(!(adjacent instanceof AdjacentCells))throw new Error('expected real Play adjacency');
  const open=(flag:string)=>gateOpen(p,flag);
  const view=()=>adjacent.margin(false,p.save.visited,open,p.player.cx,p.player.cy);
  const east=actualGate(p,89,40);
  expect(view()).toMatchObject({x:64,selected:{room:{id:BROKEN_SPUR_ROOM}}});
  p.save.flags[STEP_SPUR_GATE]='1' as unknown as number;
  expect([open(STEP_SPUR_GATE),east.isOpen(p)]).toEqual([true,false]);
  expect(view()).toMatchObject({x:0,y:0,selected:undefined});
  p.save.flags[STEP_SPUR_GATE]=true as unknown as number;
  expect(view()).toMatchObject({x:64,selected:{room:{id:BROKEN_SPUR_ROOM}}});
},85000);

test('actual Player slides on salt, brakes on rough stone, and reads only by a grounded deliberate Up',()=>{
  const r=run(slot(),'tg'),p=r.p;
  const flags={...p.save.flags},collected=[...p.save.collected];
  r.at(STEP_ROOM,[25,42]);
  expect([p.map.get(24,43),p.map.get(19,43),p.player.onIce,p.player.onGround]).toEqual([T.ICE,T.SOLID,true,true]);
  r.tick(12,'left');const iceX=p.player.cx;
  r.tick(8);expect(p.player.cx).toBeLessThan(iceX-4);
  // Native floor friction changes once the entire body clears the I row.
  r.until(()=>p.player.cx/TILE<19.3,80,'left');r.tick(1,'left');
  expect([p.player.onIce,p.player.onGround]).toEqual([false,true]);
  const roughX=p.player.cx;
  r.tick(12);expect(roughX-p.player.cx).toBeLessThan(9);
  expect(Math.abs(p.player.body.vx)).toBeLessThan(.72);

  r.until(()=>p.player.cx/TILE<=14.6,75,'left');r.tick(14);
  expect([p.player.bottom/TILE,p.player.onGround,p.ents.some(e=>e instanceof SaltStudy)]).toEqual([43,true,true]);
  expect(p.toast?.text).not.toBe(SALT_STUDY_WORDS.tg.account);
  r.tick(1,'jump');r.tick(4);r.up();expect(p.toast?.text).not.toBe(SALT_STUDY_WORDS.tg.account);
  r.tick(42);r.up();expect(p.toast?.text).toBe(SALT_STUDY_WORDS.tg.account);
  r.up();
  expect([r.writes.length,p.save.flags,p.save.coins,p.save.collected,p.hp]).toEqual([0,flags,74,collected,5]);
  const reload=run(deserialize(serialize(p.save)),'tg');reload.p.enter();reload.tick(8);
  expect(reload.p.toast?.text).not.toBe(SALT_STUDY_WORDS.tg.account);
},85000);
