import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {TeaRest} from '../src/game/entities/tea-rest';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import {teaAllows,teaCheckpoint,teaCheckpointFallback,teaCrossing,teaGateProof,teaLinked,teaPair} from '../src/story/expedition-tea-route';
import {TEA_COOL_TICKS,TEA_SERVED,TEA_WORDS,teaServed,teaStoryKnown} from '../src/story/expedition-tea';
import {HORN_CALLED} from '../src/story/expedition-horn';
import {SATCHEL_FREED} from '../src/story/expedition-satchel';
import {lambCount,LAMB_IDS} from '../src/game/lore';
import {SHEARS_ROOM} from '../src/world/shears-route';
import {CLOUD_PASTURE_ROOM} from '../src/world/cloud-pasture-route';
import {HORN_ROOM,HORN_LAYOUT as H} from '../src/world/horn-route';
import {TEA_ROOM,TEA_GATE,TEA_LAYOUT as L} from '../src/world/tea-route';
import {LAKE_THREADS_ROOM} from '../src/world/expedition-lake-threads';
import {SATCHEL_ROOM} from '../src/world/satchel-route';
import {STEP_ROOM} from '../src/world/salt-step-route';
import {getRoom} from '../src/world/world';
import {mask} from './helpers';
import {hasGlyph,textWidth} from '../src/gfx/font';
import {fitToast} from '../src/ui/toastfit';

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
  s.room=TEA_ROOM;s.saveId='c_roof';s.coins=74;s.abilities=['wall'];
  s.visited=['c_roof',STEP_ROOM,SATCHEL_ROOM,SHEARS_ROOM,CLOUD_PASTURE_ROOM,HORN_ROOM,LAKE_THREADS_ROOM,TEA_ROOM];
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
function tea(p:Play):TeaRest{
  const a=p.ents.find(e=>e instanceof TeaRest);
  if(!(a instanceof TeaRest))throw Error('missing TeaRest');
  return a;
}
function atStation(r:ReturnType<typeof run>,key:'kettle'|'sill'|'elder'):void{
  r.place(L[key][0]+.5,L[key][1]+1);
}

test('mounted reciprocal Tea gates and strict Wall/West proof preserve both old Horn archive paths',()=>{
  const h=getRoom(HORN_ROOM)!,t=getRoom(TEA_ROOM)!,cl=getRoom(CLOUD_PASTURE_ROOM)!,th=getRoom(LAKE_THREADS_ROOM)!;
  const s=slot(),neighbors={cloud:cl,threads:th};
  expect(teaPair(h,t)).toBe(true);expect(teaPair(t,h)).toBe(true);expect(teaPair(t,cl)).toBe(false);
  expect(teaLinked(h,t)).toBe(true);
  expect([teaCrossing(h,t,'u',44,-1),teaCrossing(t,h,'d',14,34)]).toEqual([true,true]);
  expect([teaCrossing(h,t,'d',44,-1),teaCrossing(t,h,'d',17,34),teaCrossing(t,h,'d',14,31)]).toEqual([false,false,false]);
  expect(teaCheckpoint(s,h,t)).toEqual(L.start);
  expect(teaGateProof(h,TEA_GATE,s,[43,0])).toBe(true);
  expect(teaGateProof(t,TEA_GATE,s,[13,33])).toBe(true);
  expect(teaGateProof(h,TEA_GATE,s,[43,1])).toBeUndefined();
  expect(teaGateProof(cl,TEA_GATE,s,[149,6])).toBeUndefined();
  expect(teaCheckpointFallback(s,getRoom('c_roof'),h,neighbors)).toBe('c_roof');
  expect(teaCheckpointFallback(s,undefined,h,neighbors)).toBe(HORN_ROOM);
  const broken={...t,ents:t.ents?.filter(e=>e.type!=='gate')};
  expect(teaLinked(h,broken)).toBe(false);expect(teaCheckpoint(s,h,broken)).toBeUndefined();
  expect(teaCheckpoint({...s,visited:s.visited.filter(id=>id!==TEA_ROOM)},h,t)).toBeUndefined();
  s.abilities=[];s.flags['ab:wall']=1;s.flags[TEA_SERVED]=1;
  expect(teaAllows(s)).toBe(false);expect(teaCheckpoint(s,h,t)).toBeUndefined();
  expect(teaCheckpointFallback(s,undefined,h,neighbors)).toBe(HORN_ROOM);
  const r=run(s);r.p.loadRoom(HORN_ROOM,'save');
  expect([r.p.player.cx/TILE,r.p.player.bottom/TILE]).toEqual([H.threadsStart[0]+.5,H.threadsStart[1]+1]);
  s.abilities=['wall'];
  for(const bad of ['1',Infinity,NaN,0,-1]){
    s.flags['design:west']=bad as number;
    expect(teaAllows(s)).toBe(false);expect(teaCheckpoint(s,h,t)).toBeUndefined();
  }
  s.flags['design:west']=true as unknown as number;expect(teaAllows(s)).toBe(true);
},85000);

test('grounded fresh Up at each station, real cooling and strict one-time local completion',()=>{
  for(const paid of [false,true]){
    const s=slot();if(paid)s.flags['lambs:reward']=1;
    for(const id of LAMB_IDS.slice(0,paid?LAMB_IDS.length:LAMB_IDS.length-1))s.flags['lamb:'+id]=1;
    const r=run(s,paid?'tg':'en'),p=r.p,w=TEA_WORDS[paid?'tg':'en'];
    r.at(TEA_ROOM,L.kettle);const a=tea(p),said=vi.spyOn(p,'toastMsg'),flags={...s.flags},coin=s.coins,collected=[...s.collected],roster=lambCount(s);
    atStation(r,'elder');r.up();expect(a.phase).toBe('idle');expect(said).toHaveBeenCalledWith(w.empty,expect.anything());
    atStation(r,'kettle');r.tick(1,'jump');r.tick(4);r.up();expect(a.phase).toBe('idle');
    atStation(r,'kettle');r.up();expect(a.phase).toBe('hot');
    atStation(r,'elder');r.up();expect(a.phase).toBe('hot');expect(said).toHaveBeenCalledWith(w.refuse,expect.anything());
    atStation(r,'sill');r.tick(1,'up');expect([a.phase,a.age]).toEqual(['cooling',0]);
    r.tick(TEA_COOL_TICKS-1,'up');expect([a.phase,a.age]).toEqual(['cooling',TEA_COOL_TICKS-1]);
    r.tick(3,'up');expect(a.phase).toBe('ready');
    expect([teaServed(s),r.writes.length]).toEqual([false,0]);
    atStation(r,'sill');r.up();expect(a.phase).toBe('cooled');
    atStation(r,'elder');r.up();expect(a.phase).toBe('served');expect(said).toHaveBeenCalledWith(w.thanks,expect.anything());
    expect([s.flags,s.coins,s.collected,s.saveId,lambCount(s),p.hp,r.writes.length])
      .toEqual([{...flags,[TEA_SERVED]:1},coin,collected,'c_roof',roster,5,1]);
    r.up();expect(r.writes.length).toBe(1);
    // The optional story is available after later witnesses without a second service.
    s.flags[SATCHEL_FREED]=1;s.flags[HORN_CALLED]=1;expect(teaStoryKnown(s)).toBe(true);
    r.up();expect(said).toHaveBeenCalledWith(w.memory,expect.anything());expect(r.writes.length).toBe(1);
    const next=run(deserialize(serialize(s))!);next.at(TEA_ROOM,L.elder);expect(tea(next.p).phase).toBe('served');
    next.up();expect(next.writes.length).toBe(0);
  }
},85000);

test('blocked LOS, blocked wind, modal, reentry, reload and death cannot award service',()=>{
  const r=run(),p=r.p;r.at(TEA_ROOM,L.kettle);const a=tea(p);
  atStation(r,'kettle');
  p.player.place((L.kettle[0]+.5)*TILE-18-p.player.body.w/2,11*TILE-p.player.body.h);
  const block={x:(L.kettle[0]+.5)*TILE-8,y:10*TILE-4,w:2,h:16,active:true,oneWay:false,dx:0,dy:0};
  p.map.solids.push(block);r.up();expect(a.phase).toBe('idle');block.active=false;
  atStation(r,'kettle');r.up();expect(a.phase).toBe('hot');
  atStation(r,'sill');r.up();expect(a.phase).toBe('cooling');
  const windWall={x:(L.sill[0]+.5)*TILE+15,y:11*TILE-21,w:2,h:5,active:true,oneWay:false,dx:0,dy:0};
  p.map.solids.push(windWall);const prior=a.age;r.tick(150);expect(a.age).toBe(prior);
  windWall.active=false;
  // Direct entity update of the already mounted, live actor isolates the
  // pause contract from modal-specific render/game-loop implementation.
  const modal=p.modal;Object.assign(p,{modal:{}});a.update(p);expect(a.age).toBe(prior);Object.assign(p,{modal});
  r.tick(5);expect(a.age).toBeGreaterThan(prior);
  const reloaded=run(deserialize(serialize(p.save))!);reloaded.at(TEA_ROOM,L.kettle);expect(tea(reloaded.p).phase).toBe('idle');
  r.at(HORN_ROOM,H.start);r.at(TEA_ROOM,L.kettle);expect(tea(p).phase).toBe('idle');
  r.up();expect(tea(p).phase).toBe('hot');
  p.hp=0;tea(p).update(p);expect(tea(p).phase).toBe('idle');
  expect([r.writes.length,teaServed(p.save)]).toEqual([0,false]);
},85000);

test('strict prior receipts and local tea flag reject truthy artifacts',()=>{
  const s=slot();
  for(const bad of [true,2,'1',Infinity,NaN,-1]){
    s.flags[SATCHEL_FREED]=bad as number;s.flags[HORN_CALLED]=1;s.flags[TEA_SERVED]=bad as number;
    expect([teaStoryKnown(s),teaServed(s)]).toEqual([false,false]);
    s.flags[SATCHEL_FREED]=1;s.flags[HORN_CALLED]=bad as number;expect(teaStoryKnown(s)).toBe(false);
  }
  s.flags[SATCHEL_FREED]=s.flags[HORN_CALLED]=s.flags[TEA_SERVED]=1;
  expect([teaStoryKnown(s),teaServed(s)]).toEqual([true,true]);
});

test('all localized words fit the HUD lanes with native Tajik and other glyphs',()=>{
  for(const words of Object.values(TEA_WORDS))for(const word of Object.values(words)){
    for(const char of word)expect(char===' '||hasGlyph(char),char).toBe(true);
    for(const [left,right] of [[80,360],[280,360]] as const){
      const fit=fitToast(word,left,right);
      expect(fit.lines.join(' ')).toEqual(word);
      for(const line of fit.lines)expect(textWidth(line)).toBeLessThanOrEqual(300);
    }
  }
});
