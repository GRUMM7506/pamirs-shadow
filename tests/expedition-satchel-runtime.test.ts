import {SHEARS_GATE,SHEARS_ROOM} from '../src/world/shears-route';
import {makeSatchel} from '../src/world/expedition-satchel';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import {Gate,gateOpen} from '../src/game/entities/mech';
import {ShepherdSatchel} from '../src/game/entities/shepherd-satchel';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import {AdjacentCells} from '../src/gfx/adjacent-cells';
import {SATCHEL_FREED,SATCHEL_WORDS,satchelFreed} from '../src/story/expedition-satchel';
import {
  satchelAllows,satchelCheckpoint,satchelCheckpointFallback,satchelCrossing,satchelGateProof,satchelLinked,satchelPair,
} from '../src/story/expedition-satchel-route';
import {roomInfos,travelStops} from '../src/ui/worldmap';
import {BROKEN_SPUR_ROOM} from '../src/world/expedition-broken-spur';
import {WATERLINE_ROCK_ROOM} from '../src/world/expedition-waterline-rock';
import {STEP_ROCK_GATE,STEP_ROOM,STEP_SPUR_GATE} from '../src/world/salt-step-route';
import {SATCHEL_GATE,SATCHEL_LAYOUT as S,SATCHEL_ROOM} from '../src/world/satchel-route';
import {getRoom} from '../src/world/world';
import {mask} from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/ui/achievements',()=>({checkAchievements:vi.fn(),unlockAchievement:vi.fn()}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object});
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
  (globalThis as {Path2D?:unknown}).Path2D??=class{rect():void{}};
  (globalThis as {ImageData?:unknown}).ImageData??=class{
    readonly data:Uint8ClampedArray;
    constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}
  };
});

const neighbors=()=>({spur:getRoom(BROKEN_SPUR_ROOM),rock:getRoom(WATERLINE_ROCK_ROOM)});
function slot(){
  const s=newSave();
  s.room=SATCHEL_ROOM;s.saveId='c_roof';s.coins=69;
  s.abilities=['wall'];s.visited=['c_roof',STEP_ROOM,SATCHEL_ROOM,BROKEN_SPUR_ROOM,WATERLINE_ROCK_ROOM];
  s.flags={[STEP_SPUR_GATE]:1,'q:asht_water':2,'hint:heal':1,'lamb:fold':1};
  s.collected=['coins:a_salt:53,7','heart:a_fold:3,14'];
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
    expect(ok(),p.def.id+': '+p.player.cx/TILE+'/'+p.player.bottom/TILE).toBe(true);
  };
  const walk=(to:number)=>{
    const right=p.player.cx/TILE<to;
    until(()=>right?p.player.cx/TILE>=to:p.player.cx/TILE<=to,550,right?'right':'left');
    tick(10);
  };
  const jump=(to:number,floor:number)=>{
    tick(2);
    for(let i=0;i<76;i++){
      if(i>0&&p.player.onGround&&p.player.bottom/TILE===floor&&Math.abs(p.player.cx/TILE-to)<.3){
        tick(5);return;
      }
      const keys:Action[]=Math.abs(p.player.cx/TILE-to)<.2?[]:[p.player.cx/TILE<to?'right':'left'];
      if(i<24)keys.push('jump');
      tick(1,...keys);
    }
    throw new Error('expected jump to '+to+'/'+floor+', got '+p.player.cx/TILE+'/'+p.player.bottom/TILE);
  };
  const up=()=>{tick(1);tick(1,'up');tick(1);};
  const bag=()=>{
    const actor=p.ents.find(e=>e instanceof ShepherdSatchel);
    if(!actor)throw new Error('missing physical ShepherdSatchel actor');
    return actor;
  };
  return {p,tick,place,at,until,walk,jump,up,bag,writes};
}
function actualGate(p:Play,x:number,y:number):Gate{
  const result=p.ents.find(e=>e instanceof Gate&&e.x===x*TILE&&e.y===y*TILE);
  if(!(result instanceof Gate))throw new Error('missing scoped Satchel gate');
  return result;
}
function paintedBag(actor:ShepherdSatchel,p:Play){
  const rect=vi.fn();
  actor.render({fillRect:rect} as unknown as CanvasRenderingContext2D,p,actor.x,actor.y);
  return rect.mock.calls.find(([, ,w,h])=>w===14&&h===10)?.slice(0,2);
}

test('168 exact reciprocal side seam and physical positions need learned Wall and a strict West receipt',()=>{
  const step=getRoom(STEP_ROOM)!,satchel=getRoom(SATCHEL_ROOM)!;
  expect(satchelLinked(step,satchel)).toBe(true);
  expect([satchelPair(step,satchel),satchelPair(satchel,step)]).toEqual([true,true]);
  expect([satchelCrossing(step,satchel,'l',29,8),satchelCrossing(satchel,step,'r',150,76)]).toEqual([true,true]);
  expect([satchelCrossing(step,satchel,'r',29,8),satchelCrossing(step,satchel,'l',28,8),
    satchelCrossing(satchel,step,'r',150,79)]).toEqual([false,false,false]);
  expect(roomInfos().get(SATCHEL_ROOM)?.doors.map(d=>d.to).sort()).toEqual([STEP_ROOM,SHEARS_ROOM].sort());
  expect(travelStops([SATCHEL_ROOM]).some(t=>t.id===SATCHEL_ROOM)).toBe(false);
  const unlinked=makeSatchel(true);
  for(let x=S.future[0];x<=S.future[1];x++){
    expect(unlinked.rows[S.future[2]]?.[x]).toBe('#');
    expect(satchel.rows[S.future[2]]?.[x]).toBe('.');
  }
  expect(satchel.ents?.filter(e=>e.type==='gate'&&e.x===S.future[0]&&e.y===S.future[2]).map(e=>[e.w,e.h,e.flag])).toEqual([[4,1,SHEARS_GATE]]);

  const s=slot();expect(satchelAllows(s)).toBe(true);
  s.flags['ab:wall']=1;s.flags[SATCHEL_GATE]=1;s.abilities=['double','light'];
  expect(satchelAllows(s)).toBe(false);
  s.abilities.push('wall');
  for(const n of [0,-1,NaN,Infinity,'1']){
    s.flags[STEP_SPUR_GATE]=n as number;
    expect(satchelAllows(s)).toBe(false);
  }
  s.flags[STEP_SPUR_GATE]=true as unknown as number;
  expect(satchelAllows(s)).toBe(true);
  expect(satchelGateProof(step,SATCHEL_GATE,s,[30,6])).toBe(true);
  expect(satchelGateProof(satchel,SATCHEL_GATE,s,[149,74])).toBe(true);
  expect(satchelGateProof(step,STEP_ROCK_GATE,s,[43,67])).toBeUndefined();
  expect(satchelGateProof(step,SATCHEL_GATE,s)).toBeUndefined();
  const broken={...satchel,rows:[...satchel.rows]};
  broken.rows[77]=broken.rows[77]!.slice(0,148)+'#'+broken.rows[77]!.slice(149);
  expect([satchelLinked(step,broken),satchelGateProof(broken,SATCHEL_GATE,s,[149,74])]).toEqual([false,false]);
},85000);

test('actual Salt Step input crosses and returns dry before freeing a bag; fake Wall and false West do not cross',()=>{
  const r=run(),p=r.p;
  p.save.abilities=[];p.save.flags['ab:wall']=1;p.save.flags[SATCHEL_GATE]=1;
  r.at(STEP_ROOM,[33,10]);
  const gate=actualGate(p,30,6),skin=vi.spyOn(p,'perk').mockImplementation(v=>v==='starjump');
  expect(gate.isOpen(p)).toBe(false);
  r.tick(65,'left');expect(p.def.id).toBe(STEP_ROOM);
  skin.mockRestore();
  p.save.abilities=['wall'];p.save.flags[STEP_SPUR_GATE]='1' as unknown as number;
  expect([gateOpen(p,SATCHEL_GATE),gate.isOpen(p)]).toEqual([true,false]);
  r.tick(38,'left');expect(p.def.id).toBe(STEP_ROOM);
  p.save.flags[STEP_SPUR_GATE]=1;
  r.tick(35);expect(gate.solid.active).toBe(false);
  r.until(()=>p.def.id===SATCHEL_ROOM,80,'left');r.tick(25);
  expect([p.player.onGround,p.player.bottom/TILE,p.player.inWater,p.hp,r.bag().slide]).toEqual([true,79,false,5,0]);
  expect(satchelFreed(p.save)).toBe(false);
  r.until(()=>p.def.id===STEP_ROOM,95,'right');r.tick(12);
  expect([p.hp,p.player.bottom/TILE,p.save.coins,p.save.collected,p.save.flags[SATCHEL_FREED]])
    .toEqual([5,11,69,slot().collected,undefined]);
},85000);

test('visited Satchel Continue uses real dry eastern shelf; invalid or unvisited addresses reuse an authorized older stop',()=>{
  const step=getRoom(STEP_ROOM),satchel=getRoom(SATCHEL_ROOM),s=slot();
  expect(satchelCheckpoint(s,step,satchel)).toEqual(S.start);
  expect(satchelCheckpoint({...s,visited:[STEP_ROOM]},step,satchel)).toBeUndefined();
  expect(satchelCheckpoint({...s,abilities:[]},step,satchel)).toBeUndefined();
  const good=run(deserialize(serialize(s)));good.p.enter();good.tick(8);
  expect([good.p.def.id,good.p.player.cx/TILE,good.p.player.bottom/TILE,good.p.player.onGround])
    .toEqual([SATCHEL_ROOM,S.start[0]+.5,S.start[1]+1,true]);

  const stepOnly=slot();stepOnly.saveId='';stepOnly.abilities=[];
  expect(satchelCheckpointFallback(stepOnly,undefined,step,neighbors())).toBe(STEP_ROOM);
  const staged=run(stepOnly);staged.p.enter();staged.tick(8);
  expect([staged.p.def.id,staged.p.player.onGround,satchelFreed(staged.p.save)]).toEqual([STEP_ROOM,true,false]);

  const noWest=slot();noWest.flags[STEP_SPUR_GATE]=0;
  expect(satchelCheckpointFallback(noWest,getRoom('c_roof'),step,neighbors())).toBe('c_roof');
  expect(satchelCheckpointFallback({...noWest,visited:[]},undefined,step,neighbors())).toBe('c_roof');
  const stale=run(noWest);stale.p.enter();stale.tick(8);
  expect([stale.p.def.id,stale.p.save.coins,stale.p.save.collected]).toEqual(['c_roof',69,slot().collected]);
},85000);

test('internal preview keeps invisible neighbors hidden until discovered and the true reciprocal proof is open',()=>{
  const r=run();r.at(STEP_ROOM,[32,10]);const p=r.p;
  const adjacent=(p as unknown as {adjacent?:AdjacentCells}).adjacent;
  if(!(adjacent instanceof AdjacentCells))throw new Error('expected actual Play preview');
  const selected=()=>((adjacent as unknown as {current?:{room:{id:string}}}).current?.room.id);
  const open=(f:string)=>gateOpen(p,f), drawn={drawImage:vi.fn()} as unknown as CanvasRenderingContext2D;
  const paint=(visits:readonly string[])=>adjacent.update(false,visits,open,0,0,544,270,p.player.cx,p.player.cy);
  paint(p.save.visited.filter(id=>id!==SATCHEL_ROOM));expect(selected()).toBeUndefined();
  paint(p.save.visited);expect(selected()).toBe(SATCHEL_ROOM);
  p.save.flags[STEP_SPUR_GATE]='1' as unknown as number;
  expect(open(SATCHEL_GATE)).toBe(true);
  paint(p.save.visited);expect(selected()).toBeUndefined();
  adjacent.draw(drawn,0,0);expect(drawn.drawImage).not.toHaveBeenCalled();
},85000);

test('two ordinary hops reach the supported strap; only a stopped grounded Up with sight frees and moves the satchel once',()=>{
  const r=run(slot(),'tg'),p=r.p,oldFlags={...p.save.flags};
  r.at(SATCHEL_ROOM,S.start);
  r.walk(142.5);r.jump(139.5,76);r.walk(136.65);r.jump(132.5,73);r.walk(130.1);
  const actor=r.bag(),initial=paintedBag(actor,p);
  expect([p.hp,p.player.onGround,p.map.get(130,73),actor.slide,satchelFreed(p.save)]).toEqual([5,true,T.ONEWAY,0,false]);
  expect(initial).toEqual([actor.x-7,actor.y-10]);
  r.tick(40);expect(r.writes).toHaveLength(0);
  r.tick(1,'jump');r.tick(4);r.up();expect(satchelFreed(p.save)).toBe(false);
  r.tick(45);expect(p.player.onGround).toBe(true);
  p.map.set(128,72,T.SOLID);
  try{
    r.up();expect([satchelFreed(p.save),r.writes.length]).toEqual([false,0]);
  }finally{p.map.set(128,72,T.EMPTY);}

  r.up();
  expect([satchelFreed(p.save),r.writes.length,p.toast?.text]).toEqual([true,1,SATCHEL_WORDS.tg.freed]);
  expect(actor.slide).toBeGreaterThan(0);
  r.tick(26);
  expect([actor.slide,paintedBag(actor,p)]).toEqual([0,[124.5*TILE-7,actor.y-10]]);
  r.walk(124.5);r.up();
  expect(p.toast?.text).toBe(SATCHEL_WORDS.tg.note);
  expect([r.writes.length,p.save.flags,p.save.coins,p.save.collected,p.save.abilities,p.save.bosses])
    .toEqual([1,{...oldFlags,[SATCHEL_FREED]:1},69,slot().collected,['wall'],[]]);

  const replay=run(deserialize(r.writes[0]!),'en');replay.p.enter();replay.tick(8);
  expect([replay.bag().slide,satchelFreed(replay.p.save),replay.writes.length,paintedBag(replay.bag(),replay.p)])
    .toEqual([0,true,0,[124.5*TILE-7,actor.y-10]]);
},85000);

test('a missed launch lands dry, cannot reach the bag from below, and retries with ordinary jumps',()=>{
  const r=run(),p=r.p;
  r.at(SATCHEL_ROOM,[138,75]);r.walk(134.65);r.tick(25);
  expect([p.player.bottom/TILE,p.player.inWater,p.hp]).toEqual([82,false,5]);
  r.walk(129.5);r.up();expect([satchelFreed(p.save),r.writes.length]).toEqual([false,0]);
  r.walk(137.45);r.jump(137.5,79);r.jump(137.5,76);
  r.walk(136.65);r.jump(132.5,73);r.walk(129.9);
  expect([p.player.onGround,p.player.bottom/TILE,p.hp,satchelFreed(p.save)]).toEqual([true,73,5,false]);
},85000);
