import {YARN_QUEST as Q,YARN_FLOCK as Y,YARN_COPY} from '../src/story/expedition-yarn-quest';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {Gate} from '../src/game/entities/mech';
import {ShearsYard} from '../src/game/entities/shears-yard';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import {shearsAllows,shearsCheckpoint,shearsCheckpointFallback,shearsCrossing,shearsGateProof,shearsLinked} from '../src/story/expedition-shears-route';
import {SHEARS_SETTLED,SHEARS_TIMING as W,SHEARS_WORDS,shearsSettled} from '../src/story/expedition-shears';
import {lambCount,LAMB_IDS} from '../src/game/lore';
import {SHEARS_LAYOUT as S,SHEARS_GATE,SHEARS_ROOM} from '../src/world/shears-route';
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
  s.room=SHEARS_ROOM;s.saveId='c_roof';s.coins=74;s.abilities=['wall'];
  s.visited=['c_roof',STEP_ROOM,SATCHEL_ROOM,SHEARS_ROOM];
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

function yard(p:Play):ShearsYard{
  const result=p.ents.find(e=>e instanceof ShearsYard);
  if(!(result instanceof ShearsYard))throw Error('missing authored shears actor');
  return result;
}
test('exact reciprocal proof and safe archive depend on owned Wall and strict West only',()=>{
  const sat=getRoom(SATCHEL_ROOM)!,sh=getRoom(SHEARS_ROOM)!;
  expect(shearsLinked(sat,sh)).toBe(true);
  expect([shearsCrossing(sat,sh,'u',164,-1),shearsCrossing(sh,sat,'d',14,17)]).toEqual([true,true]);
  expect([shearsCrossing(sat,sh,'u',167,-1),shearsCrossing(sh,sat,'u',14,17)]).toEqual([false,false]);
  const s=slot();expect(shearsCheckpoint(s,sat,sh)).toEqual(S.start);
  s.abilities=[];s.flags['ab:wall']=1;s.flags[SHEARS_GATE]=1;s.flags.a_satchel_freed=1;
  expect(shearsAllows(s)).toBe(false);
  s.abilities=['wall'];
  for(const v of [NaN,Infinity,-1,0,'1']){s.flags['design:west']=v as number;expect(shearsAllows(s)).toBe(false)}
  s.flags['design:west']=true as unknown as number;
  expect(shearsGateProof(sh,SHEARS_GATE,s,[13,16])).toBe(true);
  expect(shearsGateProof(sat,SHEARS_GATE,s,[149,74])).toBeUndefined();
  expect(shearsCheckpointFallback({...s,abilities:[]},getRoom('c_roof'),sat,getRoom(STEP_ROOM))).toBe('c_roof');
  expect(shearsCheckpoint({...s,visited:[]},sat,sh)).toBeUndefined();
  const incomplete={...sh,rows:[...sh.rows]};
  incomplete.rows[16]=incomplete.rows[16]!.slice(0,14)+'#'+incomplete.rows[16]!.slice(15);
  expect(shearsLinked(sat,incomplete)).toBe(false);
},85000);

test('native Wall entry and deliberate dry return need no optional rhythm or bag receipt',()=>{
  const r=run(),p=r.p;r.at(SATCHEL_ROOM,[164,3]);
  const gate=actualGate(p,163,0);expect(gate.isOpen(p)).toBe(true);
  p.save.abilities=[];p.save.flags['ab:wall']=1;
  expect(gate.isOpen(p)).toBe(false);
  r.tick(70,'left','jump');expect(p.def.id).toBe(SATCHEL_ROOM);
  p.save.abilities=['wall'];r.tick(35);expect(gate.solid.active).toBe(false);
  r.place(163.55,4);r.tick(2);
  r.until(()=>p.player.wallDir===-1,28,'left','jump');r.tick(2,'left');
  r.until(()=>p.def.id===SHEARS_ROOM,45,'right','jump');r.tick(35);
  expect([p.hp,p.player.inWater,shearsSettled(p.save)]).toEqual([5,false,false]);
  r.place(14.5,14);r.tick(1,'down','jump');
  r.until(()=>p.def.id===SATCHEL_ROOM,55);
  expect([p.hp,p.save.coins,p.save.flags.a_satchel_freed,p.save.flags[SHEARS_SETTLED]]).toEqual([5,74,undefined,undefined]);
},85000);

test('invalid rhythm resets without motion or receipt',()=>{
  const r=run(),p=r.p;r.at(SHEARS_ROOM,S.station);const a=yard(p),origin=[...a.positions];
  const clear=()=>expect([a.phase,a.positions,r.writes.length,shearsSettled(p.save)]).toEqual(['idle',origin,0,false]);
  r.tick(12,'up');r.tick(1);clear();
  r.tick(1,'up');r.tick(8);r.tick(1,'up');r.tick(1);clear();
  r.tick(1,'up');r.tick(30);clear();
  r.tick(1,'up');r.tick(18);r.tick(1,'up');expect(a.phase).toBe('pause');
  r.tick(5);r.tick(1,'up');r.tick(1);clear();
  r.tick(1,'up');r.tick(18);r.tick(1,'up');r.tick(20,'right');clear();
  r.at(SHEARS_ROOM,S.station);r.tick(1,'jump');r.tick(4);r.up();
  expect(yard(p).phase).toBe('idle');
},85000);

test('two actual clicks and silence move the flock before a single local save; old roster preserved',()=>{
  for(const alreadyPaid of [false,true]){
    const s=slot();if(alreadyPaid)s.flags['lambs:reward']=1;
    for(const id of LAMB_IDS.slice(0,alreadyPaid?LAMB_IDS.length:LAMB_IDS.length-1))s.flags['lamb:'+id]=1;
    const r=run(s,'tg'),p=r.p,before=lambCount(s),flags={...s.flags};r.at(SHEARS_ROOM,S.station);
    const a=yard(p),origin=[...a.positions];
    const draw=()=>{
      const marks=vi.fn();a.render({fillRect:marks} as unknown as CanvasRenderingContext2D,p,a.x,a.y);
      return marks.mock.calls.map(x=>x.slice());
    };
    r.tick(1,'up');const closed=draw();r.tick(W.early);const open=draw();
    expect(open).not.toEqual(closed);
    r.tick(1,'up');expect(a.phase).toBe('pause');
    r.tick(W.pause-1);expect([a.positions,r.writes.length]).toEqual([origin,0]);
    expect(shearsSettled(s)).toBe(false);
    r.tick(1);expect(a.phase).toBe('moving');
    r.tick(10);expect(a.positions.every((x,i)=>x>origin[i]!)).toBe(true);
    expect(shearsSettled(s)).toBe(false);
    r.until(()=>shearsSettled(s),200);
    expect(a.positions).toEqual([75.5*TILE,78.5*TILE,81.5*TILE]);
    expect([r.writes.length,s.flags,s.coins,lambCount(s),p.toast?.text]).toEqual([1,{...flags,[SHEARS_SETTLED]:1},74,before,SHEARS_WORDS.tg.done]);
    r.up();expect(r.writes).toHaveLength(1);
    const restored=run(deserialize(r.writes[0]!));restored.p.enter();restored.tick(8);
    expect([yard(restored.p).positions,restored.writes.length,lambCount(restored.p.save)]).toEqual([a.positions,0,before]);
  }
},85000);

test('reload during unfinished motion does not award anything',()=>{
  const r=run();r.at(SHEARS_ROOM,S.station);const a=yard(r.p);
  r.tick(1,'up');r.tick(18);r.tick(1,'up');r.tick(W.pause+10);
  expect(a.phase).toBe('moving');expect(r.writes).toHaveLength(0);
  r.at(SHEARS_ROOM,S.station);
  expect([yard(r.p).phase,shearsSettled(r.p.save),r.writes.length]).toEqual(['idle',false,0]);
},85000);

test('Yarn earns passive observation only from a visibly alert and then calm settled flock',()=>{
  const s=slot();s.flags[SHEARS_SETTLED]=1;s.flags[Q]=1;s.flags['lambs:reward']=1;
  s.collected.push('coins:a_shears:old-tally');const r=run(s);
  r.at(SHEARS_ROOM,S.station);const actor=yard(r.p),dest=[75.5,78.5,81.5].map(x=>x*TILE);
  expect(r.p.cam.x+r.p.cam.viewW).toBeLessThan(dest[0]!);r.up();expect(r.p.toast?.raw??r.p.toast?.text).toBe(YARN_COPY.en.follow);
  r.until(()=>r.p.player.cx/TILE>=70.5,260,'right');expect(actor.positions.some((x,i)=>x>dest[i]!)).toBe(true);
  expect(actor.heads.some(h=>h<0)).toBe(true);
  r.place(72.5,11);r.up();expect(s.flags[Y]).toBeUndefined();expect(r.p.toast?.raw??r.p.toast?.text).toBe(YARN_COPY.en.early);
  r.until(()=>actor.watchPhase==='settling',80);
  expect(actor.heads.every(h=>h<0)).toBe(true);expect(actor.positions.every((x,i)=>x>dest[i]!&&x-14>=r.p.cam.x&&x+14<=r.p.cam.x+r.p.cam.viewW)).toBe(true);
  const raised=[...actor.heads];r.tick(13);expect(s.flags[Y]).toBeUndefined();expect(actor.heads.some((h,i)=>h>raised[i]!)).toBe(true);
  r.tick(1,'attack');expect(actor.watchPhase).toBe('alert');expect(s.flags[Y]).toBeUndefined();
  // Leave before the flock settles; waiting away cannot mint the receipt.
  r.place(62.5,11);r.tick(100);expect(actor.watchPhase).toBe('away');expect(s.flags[Y]).toBeUndefined();
  r.place(72.5,11);r.until(()=>actor.watchPhase==='settling',100);expect(s.flags[Y]).toBeUndefined();
  r.until(()=>s.flags[Y]===1,100); // no Up after approaching
  expect(actor.watchPhase).toBe('seen');expect(actor.positions).toEqual(dest);expect(actor.heads).toEqual([4,4,4]);
  r.place(62.5,11);r.tick(30);r.at(SHEARS_ROOM,[72,10]);r.tick(100);
  expect(s.flags[Y]).toBe(1);expect(s.flags[Q]).toBe(1);
  expect(s.flags[SHEARS_SETTLED]).toBe(1);expect(s.coins).toBe(74);expect(s.flags['lambs:reward']).toBe(1);
  expect(s.collected.filter(k=>k==='coins:a_shears:old-tally')).toHaveLength(1);
});
