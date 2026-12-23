import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {Gate} from '../src/game/entities/mech';
import {CloudLookout,cloudRibbonBend,CLOUD_RIBBON_POSTS} from '../src/game/entities/cloud-lookout';
import {windGust,WIND_ANCHOR} from '../src/game/player';
import {T} from '../src/engine/tilemap';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import {cloudPastureAllows,cloudPastureCheckpoint,cloudPastureCheckpointFallback,cloudPastureCrossing,cloudPastureGateProof,cloudPastureLinked} from '../src/story/expedition-cloud-pasture-route';
import {CLOUD_PASTURE_WORDS} from '../src/story/expedition-cloud-pasture';
import {lambCount,LAMB_IDS} from '../src/game/lore';
import {SHEARS_ROOM} from '../src/world/shears-route';
import {CLOUD_PASTURE_LAYOUT as C,CLOUD_PASTURE_GATE,CLOUD_PASTURE_ROOM} from '../src/world/cloud-pasture-route';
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
  s.room=CLOUD_PASTURE_ROOM;s.saveId='c_roof';s.coins=74;s.abilities=['wall'];
  s.visited=['c_roof',STEP_ROOM,SATCHEL_ROOM,SHEARS_ROOM,CLOUD_PASTURE_ROOM];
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

function lookout(p:Play):CloudLookout{
  const found=p.ents.find(e=>e instanceof CloudLookout);
  if(!(found instanceof CloudLookout))throw Error('missing authored cloud lookout marker');
  return found;
}
test('strict exact reciprocal gate and archive, unaffected old Shears hatch and unrelated receipts',()=>{
  const sh=getRoom(SHEARS_ROOM)!,cl=getRoom(CLOUD_PASTURE_ROOM)!,sat=getRoom(SATCHEL_ROOM)!,step=getRoom(STEP_ROOM)!;
  expect(cloudPastureLinked(sh,cl)).toBe(true);
  expect([cloudPastureCrossing(sh,cl,'r',120,10),cloudPastureCrossing(cl,sh,'l',-1,27)]).toEqual([true,true]);
  expect([cloudPastureCrossing(sh,cl,'l',120,10),cloudPastureCrossing(cl,sh,'l',-1,22)]).toEqual([false,false]);
  const s=slot();expect(cloudPastureCheckpoint(s,sh,cl)).toEqual(C.start);
  expect(cloudPastureGateProof(sh,CLOUD_PASTURE_GATE,s,[13,16])).toBeUndefined();
  expect(cloudPastureCheckpoint({...s,visited:s.visited.filter(id=>id!==CLOUD_PASTURE_ROOM)},sh,cl)).toBeUndefined();
  expect(cloudPastureCheckpointFallback(s,undefined,sh,sat,step)).toBe(SHEARS_ROOM);
  s.abilities=[];s.flags['ab:wall']=1;s.flags.a_shears_settled=1;s.flags.a_satchel_freed=1;s.flags['boss:khurshed']=1;
  expect(cloudPastureAllows(s)).toBe(false);
  expect(cloudPastureCheckpointFallback(s,getRoom('c_roof'),sh,sat,step)).toBe('c_roof');
  s.abilities=['wall'];for(const bad of [NaN,Infinity,0,-1,'1']){
    s.flags['design:west']=bad as number;expect(cloudPastureAllows(s)).toBe(false);
  }
  s.flags['design:west']=true as unknown as number;expect(cloudPastureAllows(s)).toBe(true);
  expect(cloudPastureGateProof(cl,CLOUD_PASTURE_GATE,s,[0,23])).toBe(true);
  const incomplete={...cl,ents:cl.ents?.filter(e=>e.type!=='gate')};
  expect(cloudPastureLinked(sh,incomplete)).toBe(false);
  expect(cloudPastureGateProof(incomplete,CLOUD_PASTURE_GATE,s,[0,23])).toBe(false);
  expect(cloudPastureCheckpoint(s,sh,incomplete)).toBeUndefined();
},85000);

test('actual Player crosses both dry reciprocal gates without bag or rhythm and denies fake West/Wall',()=>{
  const r=run(),p=r.p;r.at(SHEARS_ROOM,[115,10]);
  const gate=actualGate(p,119,6);
  p.save.abilities=[];p.save.flags['ab:wall']=1;
  r.tick(40,'right');expect(p.def.id).toBe(SHEARS_ROOM);expect(gate.isOpen(p)).toBe(false);
  p.save.abilities=['wall'];p.save.flags['design:west']='1' as unknown as number;
  r.tick(30,'right');expect(p.def.id).toBe(SHEARS_ROOM);expect(gate.isOpen(p)).toBe(false);
  p.save.flags['design:west']=1;r.tick(40);expect(gate.solid.active).toBe(false);
  r.until(()=>p.def.id===CLOUD_PASTURE_ROOM,120,'right');r.tick(10);
  expect([p.hp,p.player.inWater,p.player.bottom/TILE]).toEqual([5,false,28]);
  expect([p.save.flags.a_shears_settled,p.save.flags.a_satchel_freed]).toEqual([undefined,undefined]);
  const back=actualGate(p,0,23);p.save.flags['design:west']=0;
  r.tick(40,'left');expect(p.def.id).toBe(CLOUD_PASTURE_ROOM);expect(back.isOpen(p)).toBe(false);
  p.save.flags['design:west']=1;r.tick(40);expect(back.solid.active).toBe(false);
  r.until(()=>p.def.id===SHEARS_ROOM,120,'left');r.tick(10);
  expect([p.hp,p.player.inWater,p.player.bottom/TILE,p.save.coins]).toEqual([5,false,11,74]);
},85000);

test('rendered cloth follows actual uniform gust while boots only change player displacement',()=>{
  const r=run(),p=r.p;r.at(CLOUD_PASTURE_ROOM,[30,27]);
  const actor=lookout(p),draw=()=>{
    const marks=vi.fn();actor.render({fillRect:marks} as unknown as CanvasRenderingContext2D,p,actor.x,actor.y);
    return marks.mock.calls.map(a=>a.slice());
  };
  for(const tx of CLOUD_RIBBON_POSTS)expect(p.map.get(tx,28)).toBe(T.SOLID);
  p.time=79;const peak=p.wind(),strong=draw();expect(peak).toBeCloseTo((p.def.wind??0)*windGust(79),5);
  p.time=236;const lull=p.wind(),weak=draw();expect(lull).toBeCloseTo((p.def.wind??0)*windGust(236),5);
  expect(Math.abs(cloudRibbonBend(p.def.wind??0,79))).toBeGreaterThan(Math.abs(cloudRibbonBend(p.def.wind??0,236)));
  expect(strong.length).toBeGreaterThan(weak.length);
  expect(strong).not.toEqual(weak);
  p.save.amulets.push('anchor');p.save.equipped.push('anchor');
  expect(p.wind()).toBeCloseTo(lull*WIND_ANCHOR,5);
  const stamp=draw();expect(stamp).toEqual(weak);
},85000);

test('grounded fresh view read, no forced local receipt and old paid/one-short flock untouched',()=>{
  for(const alreadyPaid of [false,true]){
    const s=slot();if(alreadyPaid)s.flags['lambs:reward']=1;
    for(const id of LAMB_IDS.slice(0,alreadyPaid?LAMB_IDS.length:LAMB_IDS.length-1))s.flags['lamb:'+id]=1;
    const r=run(s,'tg'),p=r.p;r.at(CLOUD_PASTURE_ROOM,C.lookout);
    const before=lambCount(s),flags={...s.flags},collected=[...s.collected],coins=s.coins;
    const say=vi.spyOn(p,'toastMsg');
    r.tick(1,'jump');r.tick(3);r.up();expect(say).not.toHaveBeenCalledWith(CLOUD_PASTURE_WORDS.tg.view,expect.anything());
    r.place(115.5,11);r.tick(12,'up');
    expect(say.mock.calls.filter(c=>c[0]===CLOUD_PASTURE_WORDS.tg.view)).toHaveLength(1);
    r.tick(1);r.tick(1,'up');expect(say.mock.calls.filter(c=>c[0]===CLOUD_PASTURE_WORDS.tg.view)).toHaveLength(2);
    expect([lambCount(s),s.flags,s.collected,s.coins,r.writes.length]).toEqual([before,flags,collected,coins,0]);
    const loaded=deserialize(serialize(s))!;expect([loaded.flags,loaded.collected,loaded.coins]).toEqual([flags,collected,coins]);
  }
},85000);

test('actual old visited Continue stays on dry return collar only when reciprocal proof remains',()=>{
  const s=slot(),p=run(s).p;p.loadRoom(s.room,'save');
  expect([p.def.id,p.player.cx/TILE,p.player.bottom/TILE]).toEqual([CLOUD_PASTURE_ROOM,C.start[0]+.5,C.start[1]+1]);
  const old=slot();old.flags['design:west']=0;
  const prior=run(old).p;prior.loadRoom(old.room,'save');expect(prior.def.id).toBe('c_roof');
},85000);

test('native view respects actual blocking wall and roof is only painted into open distant sky',()=>{
  const r=run(),p=r.p;r.at(CLOUD_PASTURE_ROOM,C.lookout);
  const actor=lookout(p);
  const draw=()=>{
    const marks:string[]=[],ctx={fillStyle:'',fillRect(){marks.push(this.fillStyle)}};
    actor.render(ctx as unknown as CanvasRenderingContext2D,p,actor.x,actor.y);
    return marks;
  };
  // The vista is a low horizon, not a detached island in the sky:
  // its actual ridge extends to the foreground margin just above f11.
  const rows:{color:string,y:number,h:number}[]=[];
  const horizon={fillStyle:'',fillRect(_x:number,y:number,_w:number,h:number){rows.push({color:this.fillStyle,y,h});}};
  actor.render(horizon as unknown as CanvasRenderingContext2D,p,actor.x,actor.y);
  const ridge=rows.filter(q=>q.color==='#af9798'||q.color==='#a18483');
  expect(ridge.length).toBeGreaterThan(12);
  expect(Math.min(...ridge.map(q=>q.y))).toBeGreaterThan(10*TILE-3);
  expect(Math.max(...ridge.map(q=>q.y+q.h))).toBe(11*TILE-4);
  expect(draw()).toContain('#776f75');
  p.map.set(124,9,T.SOLID);expect(draw()).not.toContain('#776f75');p.map.set(124,9,T.EMPTY);
  p.save.amulets.push('anchor');p.save.equipped.push('anchor');
  r.place(114.5,11);
  const say=vi.spyOn(p,'toastMsg');
  r.up();expect(say).toHaveBeenCalledWith(CLOUD_PASTURE_WORDS.en.view,expect.anything());say.mockClear();
  r.place(114.5,11);
  const block={x:115*TILE,y:10*TILE+1,w:2,h:14,active:true,oneWay:false,dx:0,dy:0};
  p.map.solids.push(block);r.up();
  expect(say).not.toHaveBeenCalledWith(CLOUD_PASTURE_WORDS.en.view,expect.anything());
  block.active=false;r.place(114.5,11);r.up();
  expect(say).toHaveBeenCalledWith(CLOUD_PASTURE_WORDS.en.view,expect.anything());
  r.at(CLOUD_PASTURE_ROOM,C.start);expect(draw()).not.toContain('#776f75');
},85000);

test('ambient wind cannot involuntarily bounce a fresh arrival out; left input still returns',()=>{
  const s=slot();s.room=SHEARS_ROOM;s.visited=s.visited.filter(id=>id!==CLOUD_PASTURE_ROOM);
  const r=run(s),p=r.p;r.at(SHEARS_ROOM,[115,10]);
  const flags={...s.flags},collected=[...s.collected],coins=s.coins;
  r.until(()=>p.def.id===CLOUD_PASTURE_ROOM,120,'right');
  expect([p.hp,p.player.inWater]).toEqual([5,false]);
  // No extra movement after crossing: a lull/peak can carry the visitor to
  // the physical western margin, but should not count as a return command.
  expect(p.save.visited.filter(id=>id===CLOUD_PASTURE_ROOM)).toHaveLength(1);
  for(let t=0;t<120;t++){
    r.tick(1);
    expect(p.def.id,'unexpected room bounce at tick '+t).toBe(CLOUD_PASTURE_ROOM);
    expect([p.hp,p.player.inWater,p.player.bottom/TILE]).toEqual([5,false,28]);
    expect(p.player.cx/TILE).toBeGreaterThanOrEqual(0);
  }
  r.until(()=>p.def.id===SHEARS_ROOM,90,'left');r.tick(10);
  expect([p.hp,p.player.inWater,p.player.bottom/TILE]).toEqual([5,false,11]);
  expect([p.save.flags,p.save.collected,p.save.coins]).toEqual([flags,collected,coins]);
  expect(p.save.visited.filter(id=>id===CLOUD_PASTURE_ROOM)).toHaveLength(1);
},85000);
