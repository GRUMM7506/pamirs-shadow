import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {BirdLookout} from '../src/game/entities/bird-lookout';
import {UpperPierCrane} from '../src/game/entities/upper-pier-crane';
import {Gate} from '../src/game/entities/mech';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import {birdAllows,birdCheckpoint,birdCheckpointFallback,birdCrossing,birdGateProof,birdLinked,birdPair} from '../src/story/expedition-bird-route';
import {BIRD_QUIET,BIRD_WAIT,BIRD_RETURN,BIRD_WORDS} from '../src/story/expedition-bird';
import {spyNetReady} from '../src/story/expedition-spy-checkpoint';
import {RIGGER_FLOAT} from '../src/story/expedition-rigger';
import {UPPER_PIER_ROOM,UPPER_PIER_LAYOUT as P,UPPER_PIER_NET} from '../src/world/expedition-upper-pier';
import {BIRD_ROOM,BIRD_GATE,BIRD_LAYOUT as L} from '../src/world/bird-route';
import {LAKE_THREADS_ROOM} from '../src/world/expedition-lake-threads';
import {ordinaryLadderCheckpoint,ORDINARY_LADDER_ROOM} from '../src/world/expedition-ordinary-ladder';
import {WATER_GAUGE_WEST} from '../src/world/expedition-water-gauge';
import {FANN_SALT_LIFT_BRAKE} from '../src/world/fann-salt-lift';
import {SOGD_PUBLIC} from '../src/world/sogd-evacuation';
import {getRoom} from '../src/world/world';
import {hasGlyph,textWidth} from '../src/gfx/font';
import {fitToast} from '../src/ui/toastfit';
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
  const s=newSave();s.room=s.saveId=BIRD_ROOM;s.coins=74;s.abilities=['swim','double'];
  s.visited=[UPPER_PIER_ROOM,LAKE_THREADS_ROOM,BIRD_ROOM];
  s.flags={[SOGD_PUBLIC]:1,[FANN_SALT_LIFT_BRAKE]:1,[WATER_GAUGE_WEST]:1,[UPPER_PIER_NET]:1,'boss:dark':1,[RIGGER_FLOAT]:2};
  s.bosses=['dark'];s.collected=['preserved:old'];return s;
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
function bird(p:Play):BirdLookout{
  const a=p.ents.find(e=>e instanceof BirdLookout);
  if(!(a instanceof BirdLookout))throw Error('missing BirdLookout');
  return a;
}
test('only genuine reciprocal, mounted Net seam and strict old Crown access restore Bird archive',()=>{
  const c=getRoom(UPPER_PIER_ROOM)!,b=getRoom(BIRD_ROOM)!,t=getRoom(LAKE_THREADS_ROOM)!;
  const s=slot();
  expect([birdPair(c,b),birdPair(b,c),birdPair(c,t),birdLinked(c,b)]).toEqual([true,true,false,true]);
  expect([birdCrossing(c,b,'u',164,16),birdCrossing(b,c,'d',44,68),birdCrossing(c,b,'d',164,16),birdCrossing(c,b,'u',167,16)]).toEqual([true,true,false,false]);
  expect(birdCheckpoint(s,c,b,t)).toEqual(L.start);
  expect(birdCheckpointFallback(s,undefined,c,t)).toBe(UPPER_PIER_ROOM);
  expect(birdGateProof(c,BIRD_GATE,s,[163,17])).toBe(true);
  expect(birdGateProof(b,BIRD_GATE,s,[43,67])).toBe(true);
  expect(birdGateProof(c,BIRD_GATE,s,[164,17])).toBeUndefined();
  const broken={...b,ents:b.ents?.filter(e=>e.type!=='gate')};
  expect(birdLinked(c,broken)).toBe(false);expect(birdCheckpoint(s,c,broken,t)).toBeUndefined();
  expect(birdCheckpoint({...s,visited:[]},c,b,t)).toBeUndefined();
  expect(birdCheckpoint(s,c,b,undefined)).toBeUndefined();
  for(const key of [WATER_GAUGE_WEST,FANN_SALT_LIFT_BRAKE,SOGD_PUBLIC]){
    s.flags[key]='1' as unknown as number;expect(birdCheckpoint(s,c,b,t)).toBeUndefined();s.flags[key]=1;
  }
  for(const net of ['1',0,-1,Infinity,NaN]){
    s.flags[UPPER_PIER_NET]=net as number;expect([birdAllows(s),spyNetReady(s.flags)]).toEqual([false,false]);
    expect(birdCheckpoint(s,c,b,t)).toBeUndefined();expect(birdCheckpointFallback(s,undefined,c,t)).toBe(UPPER_PIER_ROOM);
  }
  s.visited.push('c_roof');expect(birdCheckpointFallback(s,getRoom('c_roof'),c,t)).toBe('c_roof');
  expect(birdCheckpointFallback(s,b,c,t)).toBe(UPPER_PIER_ROOM);
  for(const net of [true,1,.5,9]){
    s.flags[UPPER_PIER_NET]=net as number;expect(birdAllows(s)).toBe(true);expect(birdCheckpoint(s,c,b,t)).toEqual(L.start);
  }
},85000);

test('malformed Net cannot open the new Bird gate; genuine grounded winch interaction repairs only Net',()=>{
  const s=slot();s.flags[UPPER_PIER_NET]='1' as unknown as number;
  const r=run(s),p=r.p;
  r.at(UPPER_PIER_ROOM,P.winch);
  const crane=p.ents.find(e=>e instanceof UpperPierCrane&&e.winch) as UpperPierCrane;
  expect(crane).toBeInstanceOf(UpperPierCrane);
  expect(crane.deployed(p)).toBe(false);
  const g=p.ents.find(e=>e instanceof Gate&&e.x===163*TILE&&e.y===17*TILE) as Gate;
  expect(g).toBeInstanceOf(Gate);expect(g.isOpen(p)).toBe(false);
  for(const at of [[191,32],[193,67],[202,67],[209,23]] as const)expect(birdGateProof(p.def,UPPER_PIER_NET,s,at)).toBeUndefined();
  expect(ordinaryLadderCheckpoint(s)).toBe(ORDINARY_LADDER_ROOM);
  expect(s.flags[UPPER_PIER_NET]).toBe('1');expect(r.writes.length).toBe(0);
  s.flags[WATER_GAUGE_WEST]='1' as unknown as number;r.up();
  expect(crane.deployed(p)).toBe(false);expect(r.writes.length).toBe(0);
  s.flags[WATER_GAUGE_WEST]=1;r.up();
  expect([crane.deployed(p),g.isOpen(p),s.flags[UPPER_PIER_NET],r.writes.length,s.flags[RIGGER_FLOAT]]).toEqual([true,true,1,1,2]);
  r.up();expect(r.writes.length).toBe(1);
},85000);

test('native quiet approach, voluntary skiff sighting, real startle and retreat recovery leave all slots untouched',()=>{
  const r=run(slot(),'tg'),p=r.p,s=p.save;
  r.at(BIRD_ROOM,L.lookout);s.abilities=[];const a=bird(p),said=vi.spyOn(p,'toastMsg');
  const snapshot={flags:{...s.flags},coins:s.coins,collected:[...s.collected],abilities:[...s.abilities]};
  r.up();expect(said).toHaveBeenCalledWith(BIRD_WORDS.tg.viewPlain,expect.anything());
  r.place(L.perch[0]+.5-1.7,11);
  // Grounded stand may already have accumulated a few live ticks.
  const original=a.quiet;r.tick(BIRD_QUIET-original-1);expect(a.phase).toBe('perched');
  r.tick(1);expect(a.phase).toBe('calm');
  expect(said).toHaveBeenCalledWith(BIRD_WORDS.tg.calm,expect.anything());
  r.place(L.lookout[0]+.5,11);r.up();expect(said).toHaveBeenCalledWith(BIRD_WORDS.tg.viewQuiet,expect.anything());
  r.place(L.perch[0]+.5-1.5,11);r.tick(1,'attack');expect(a.phase).toBe('startled');
  r.tick(150);expect(a.phase).toBe('startled');
  r.place(L.lookout[0]+.5,11);r.tick(BIRD_WAIT);
  expect(a.phase).toBe('returning');
  r.tick(BIRD_RETURN);expect(a.phase).toBe('perched');
  const after={flags:s.flags,coins:s.coins,collected:s.collected,abilities:s.abilities};
  expect(after).toEqual(snapshot);expect(r.writes.length).toBe(0);expect(p.hp).toBe(5);
  const restored=deserialize(serialize(s));const next=run(restored);
  next.at(BIRD_ROOM,L.perch);expect(bird(next.p).phase).toBe('perched');
},85000);

test('native localized Bird words retain supported glyphs and fit narrow HUD',()=>{
  for(const words of Object.values(BIRD_WORDS))for(const word of Object.values(words)){
    for(const ch of word)expect(ch===' '||hasGlyph(ch),ch).toBe(true);
    for(const [l,r] of [[80,360],[280,360]] as const){
      const fit=fitToast(word,l,r);expect(fit.lines.join(' ')).toBe(word);
      for(const line of fit.lines)expect(textWidth(line)).toBeLessThanOrEqual(300);
    }
  }
});
