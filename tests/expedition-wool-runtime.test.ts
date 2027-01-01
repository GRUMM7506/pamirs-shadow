import './helpers/quiet-passages';
import {YARN_QUEST as Q,YARN_TWIST as Y,YARN_COPY} from '../src/story/expedition-yarn-quest';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import {Gate,gateOpen} from '../src/game/entities/mech';
import {WoolYard} from '../src/game/entities/wool-yard';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import {AdjacentCells} from '../src/gfx/adjacent-cells';
import {
  WOOL_FOLD_ENTERED,woolAllows,woolCheckpoint,woolCheckpointFallback,woolCrossing,woolFoldArchiveFallback,
  woolFoldNeedsRecovery,woolFoldResume,woolGateProof,woolLinked,woolPair,
} from '../src/story/expedition-wool-route';
import {WOOL_CANOPY,WOOL_WORDS,woolCanopyDone} from '../src/story/expedition-wool';
import {roomInfos,travelStops} from '../src/ui/worldmap';
import {ASHT_FOLD_HEART,ASHT_FOLD_LAYOUT,ASHT_FOLD_ROOM} from '../src/world/asht-fold-route';
import {ASHT_ORCHARD_ROOM} from '../src/world/asht-orchard-route';
import {ASHT_SALT_LAMB,ASHT_SALT_PURSE,ASHT_SALT_ROOM} from '../src/world/asht-salt-route';
import {ASHT_WATER} from '../src/world/asht-water';
import {WATERLINE_ROCK_ROOM} from '../src/world/expedition-waterline-rock';
import {WOOL_FOLD_GATE,WOOL_LAYOUT as L,WOOL_ROOM,WOOL_WEST_GATE} from '../src/world/wool-route';
import {getRoom,putRoom} from '../src/world/world';
import {LINE_YARD_GATE} from '../src/world/line-route';
import {THRESHOLD} from '../src/world/panjakent-threshold';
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

const peers=()=>({rock:getRoom(WATERLINE_ROCK_ROOM),salt:getRoom(ASHT_SALT_ROOM),fold:getRoom(ASHT_FOLD_ROOM)});

function slot(){
  const s=newSave();
  s.room=WOOL_ROOM;s.saveId='c_roof';s.coins=65;
  s.visited=['c_roof',WOOL_ROOM,WATERLINE_ROCK_ROOM,ASHT_SALT_ROOM];
  s.flags={[WOOL_WEST_GATE]:1,[ASHT_WATER.quest]:2,[ASHT_SALT_LAMB]:1,'hint:heal':1};
  s.collected=[ASHT_SALT_PURSE];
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
  const yard=()=>{
    const actor=p.ents.find(e=>e instanceof WoolYard);
    if(!actor)throw new Error('expected native Wool Yard controller');
    return actor;
  };
  const until=(ok:()=>boolean,n:number,...keys:Action[])=>{
    for(let i=0;i<n&&!ok();i++)tick(1,...keys);
    expect(ok(),p.def.id+': '+p.player.cx/TILE+'/'+p.player.bottom/TILE).toBe(true);
  };
  const up=()=>{tick(1);tick(1,'up');tick(1);};
  return {p,at,place,yard,tick,until,up,writes};
}

test('three actual reciprocal mouths have independent positive proofs and no false routes',()=>{
  const w=getRoom(WOOL_ROOM)!,{rock,salt,fold}=peers();
  expect([woolLinked(w,rock,'rock'),woolLinked(w,salt,'salt'),woolLinked(w,fold,'fold')]).toEqual([true,true,true]);
  const pairs=[
    [rock!,'rock','l',0,8,'r',119,8],
    [salt!,'salt','d',74,16,'u',74,0],
    [fold!,'fold','u',74,0,'d',14,16],
  ] as const;
  for(const [other,b,leave,x,y,enter,ox,oy] of pairs){
    expect([woolPair(w,other),woolPair(other,w)]).toEqual([b,b]);
    expect(woolCrossing(w,other,b,leave,x,y)).toBe(true);
    expect(woolCrossing(other,w,b,enter,ox,oy)).toBe(true);
    expect(woolCrossing(w,other,b,enter,x,y)).toBe(false);
  }
  expect(woolCrossing(w,fold!,'fold','u',72,0)).toBe(false);
  expect(woolCrossing(w,rock!,'rock','l',0,11)).toBe(false);
  expect(roomInfos().get(WOOL_ROOM)?.doors.map(d=>d.to).sort()).toEqual([ASHT_FOLD_ROOM,ASHT_SALT_ROOM,WATERLINE_ROCK_ROOM].sort());
  expect(travelStops([WOOL_ROOM]).some(s=>s.id===WOOL_ROOM)).toBe(false);
  const s=slot();
  expect([woolAllows('rock',s),woolAllows('salt',s),woolAllows('fold',s)]).toEqual([true,true,false]);
  s.flags[ASHT_WATER.pin]=1;s.flags['boss:khurshed']=1;s.bosses=['khurshed'];
  expect(woolAllows('fold',s)).toBe(false);
  for(const value of [0,-1,Infinity,NaN,'1']){
    s.flags[WOOL_FOLD_GATE]=value as number;s.flags[WOOL_WEST_GATE]=value as number;
    expect([woolAllows('rock',s),woolAllows('salt',s),woolAllows('fold',s)]).toEqual([false,false,false]);
  }
  s.flags[WOOL_FOLD_GATE]=true as unknown as number;
  expect(woolAllows('fold',s)).toBe(true);
  expect(woolGateProof(w,WOOL_FOLD_GATE,s,[73,0])).toBe(true);
  expect(woolGateProof(rock!,WOOL_WEST_GATE,s)).toBeUndefined();
  expect(woolGateProof(rock!,WOOL_WEST_GATE,s,[43,0])).toBeUndefined();
  const bad={...w,rows:[...w.rows]};
  bad.rows[0]=bad.rows[0]!.slice(0,74)+'#'+bad.rows[0]!.slice(75);
  expect([woolLinked(bad,fold,'fold'),woolGateProof(bad,WOOL_FOLD_GATE,s,[73,0])]).toEqual([false,false]);
},85000);

test('Rock west route actually takes a no-kit slot into Wool and back at full health',()=>{
  const r=run();
  r.at(WATERLINE_ROCK_ROOM,[115,10]);
  r.p.save.flags[WOOL_WEST_GATE]=0;
  const gate=r.p.ents.find(e=>e instanceof Gate&&e.x===119*TILE&&e.y===6*TILE);
  expect(gate instanceof Gate&&gate.isOpen(r.p)).toBe(false);
  r.tick(65,'right');expect(r.p.def.id).toBe(WATERLINE_ROCK_ROOM);
  r.p.save.flags[WOOL_WEST_GATE]=1;
  r.until(()=>r.p.def.id===WOOL_ROOM,60,'right');r.tick(28);
  expect([r.p.hp,r.p.player.inWater,r.yard().picked]).toEqual([5,false,0]);
  r.until(()=>r.p.def.id===WATERLINE_ROCK_ROOM,90,'left');
  expect([r.p.hp,r.p.save.abilities,r.p.save.bosses,r.p.save.collected]).toEqual([5,[],[],[ASHT_SALT_PURSE]]);
},85000);

test('deliberate Salt drop and jump return need West and no old water receipt',()=>{
  const r=run();r.at(WOOL_ROOM,[74,13]);
  expect(r.p.map.get(74,14)).toBe(T.ONEWAY);
  const gate=r.p.ents.find(e=>e instanceof Gate&&e.x===73*TILE&&e.y===16*TILE);
  expect(gate instanceof Gate&&gate.isOpen(r.p)).toBe(true);
  r.tick(1,'down','jump');
  r.until(()=>r.p.def.id===ASHT_SALT_ROOM,90);r.tick(28);
  expect([r.p.player.inWater,r.p.player.bottom/TILE,r.p.hp]).toEqual([false,3,5]);
  r.until(()=>r.p.def.id===WOOL_ROOM,55,'jump');r.tick(26);
  expect([r.p.hp,r.p.save.flags[ASHT_WATER.flowing],r.p.save.flags[ASHT_WATER.quest],r.p.save.collected])
    .toEqual([5,undefined,2,[ASHT_SALT_PURSE]]);
},85000);

test('the water-only approach enters Fold before victory, restores on the true dry collar and returns without battle',()=>{
  const s=slot();s.flags={[ASHT_WATER.flowing]:1};s.visited=[WOOL_ROOM,'c_roof'];
  const r=run(s);
  r.at(WOOL_ROOM,[74,2]);
  expect(r.p.player.bottom/TILE).toBe(3);
  r.until(()=>r.p.def.id===ASHT_FOLD_ROOM,38,'jump');r.tick(32);
  const [x,y]=ASHT_FOLD_LAYOUT.woolCollar.start;
  expect([r.p.save.flags[WOOL_FOLD_ENTERED],r.p.bossActive,r.p.lockedDoors,r.p.save.bosses,r.p.hp])
    .toEqual([1,null,false,[],5]);
  expect(r.p.save.visited.includes(ASHT_FOLD_ROOM)).toBe(true);
  expect(r.p.save.collected.includes(ASHT_FOLD_HEART)).toBe(false);
  expect(r.p.ents.filter(e=>e instanceof Gate&&e.flag==='all:boss:khurshed')
    .every(e=>e instanceof Gate&&!e.isOpen(r.p))).toBe(true);
  const archived=deserialize(serialize({...r.p.save,room:ASHT_FOLD_ROOM}));
  const restored=run(archived);restored.p.enter();restored.tick(12);
  expect([restored.p.def.id,restored.p.player.cx/TILE,restored.p.player.bottom/TILE,restored.p.bossActive])
    .toEqual([ASHT_FOLD_ROOM,x+.5,y+1,null]);
  restored.tick(1,'down','jump');
  restored.until(()=>restored.p.def.id===WOOL_ROOM,70);
  expect([restored.p.hp,restored.p.save.bosses,restored.p.save.collected]).toEqual([5,[],[ASHT_SALT_PURSE]]);
},85000);

test('old Fold east archive remains east; stale Wool-origin proof cannot teleport there',()=>{
  const w=getRoom(WOOL_ROOM),ps=peers(),s=slot();
  s.room=ASHT_FOLD_ROOM;s.visited.push(ASHT_ORCHARD_ROOM,ASHT_FOLD_ROOM);
  s.flags[ASHT_WATER.flowing]=1;
  const original=run(s);original.p.enter();original.tick(8);
  expect(original.p.player.cx/TILE).toBe(ASHT_FOLD_LAYOUT.start[0]+.5);
  const newer=deserialize(serialize(s));newer.flags[WOOL_FOLD_ENTERED]=1;
  expect(woolFoldResume(newer,w,ps.fold)).toEqual(ASHT_FOLD_LAYOUT.woolCollar.start);
  newer.flags[WOOL_FOLD_GATE]=0;
  expect(woolFoldNeedsRecovery(newer,w,ps.fold)).toBe(true);
  expect(woolFoldArchiveFallback(newer,w,ps)).toBe(WOOL_ROOM);
  const stale=run(newer);stale.p.enter();stale.tick(8);
  expect([stale.p.def.id,stale.p.player.cx/TILE]).toEqual([WOOL_ROOM,L.start[0]+.5]);

  const westOnly=slot();expect(woolCheckpoint(westOnly,w,{salt:ps.salt})).toEqual([69,10]);
  const waterOnly=slot();waterOnly.flags={[WOOL_FOLD_GATE]:1};
  expect(woolCheckpoint(waterOnly,w,ps)).toEqual([69,10]);
  expect(woolCheckpoint({...waterOnly,visited:[]},w,ps)).toBeUndefined();
  expect(woolCheckpointFallback({...waterOnly,visited:[],collected:[]})).toBe('c_roof');

  const won=slot();won.room=ASHT_FOLD_ROOM;won.visited.push(ASHT_FOLD_ROOM);
  won.bosses=['khurshed'];won.flags[WOOL_FOLD_ENTERED]=1;
  expect(woolFoldNeedsRecovery(won,w,ps.fold)).toBe(false);
  const victorious=run(won);victorious.p.enter();victorious.tick(8);
  expect(victorious.p.player.cx/TILE).toBe(ASHT_FOLD_LAYOUT.start[0]+.5);
},85000);

test('fresh grounded Up catches only three physical skeins, with visible calm at the exposed catch',()=>{
  const r=run(slot(),'tg');r.at(WOOL_ROOM,L.loom);
  const t=r.yard(),original={...r.p.save.flags};
  r.up();expect([t.picked,r.writes.length,r.p.toast?.text]).toEqual([0,0,WOOL_WORDS.tg.loose]);
  r.place(L.yarn[0][0]+.5,11);
  r.tick(1,'jump');r.tick(4);r.up();
  expect(t.picked).toBe(0);r.tick(45);r.up();
  expect(t.picked).toBe(1);r.up();expect(t.picked).toBe(1);

  r.place(L.yarn[1][0]+.5,11);
  r.until(()=>t.strongGust&&t.t%144<32,160);
  const startX=r.p.player.cx;r.up();
  expect([t.picked,r.p.player.cx,r.p.toast?.text]).toEqual([1,startX,WOOL_WORDS.tg.wait]);
  r.tick(10,'jump');expect(r.p.player.cx).toBeGreaterThan(startX+1);
  r.tick(38);r.place(L.yarn[1][0]+.5,11);
  r.until(()=>!t.strongGust,160);r.up();expect(t.picked).toBe(3);

  r.place(L.stake[0]+.5,23);r.up();
  expect([r.p.toast?.text,t.picked,r.writes.length]).toEqual([WOOL_WORDS.tg.stake,3,0]);
  r.place(L.yarn[2][0]+.5,23);r.up();
  expect([t.picked,r.p.toast?.text,woolCanopyDone(r.p.save)]).toEqual([7,WOOL_WORDS.tg.gathered,false]);
  r.place(L.loom[0]+.5,11);
  r.tick(14);expect(r.p.save.flags).toEqual(original);
  r.up();expect([r.writes.length,woolCanopyDone(r.p.save),r.p.toast?.text]).toEqual([1,true,WOOL_WORDS.tg.done]);
  expect(r.p.save.flags).toEqual({...original,[WOOL_CANOPY]:1});
  expect([r.p.save.coins,r.p.save.collected,r.p.save.bosses,r.p.save.abilities]).toEqual([65,[ASHT_SALT_PURSE],[],[]]);
  r.up();expect(r.writes).toHaveLength(1);
  const restored=run(deserialize(r.writes[0]!));restored.p.enter();restored.tick(8);
  expect([restored.yard().picked,woolCanopyDone(restored.p.save),restored.writes.length]).toEqual([0,true,0]);
},85000);

test('an unfinished trip loses no inventory, and a chamber or reload cannot finish it',()=>{
  const r=run();r.at(WOOL_ROOM,L.yarn[0]);r.up();
  expect([r.yard().picked,r.writes.length]).toEqual([1,0]);
  r.at(WOOL_ROOM,L.loom);r.up();
  expect([r.yard().picked,woolCanopyDone(r.p.save),r.writes.length,r.p.save.collected])
    .toEqual([0,false,0,[ASHT_SALT_PURSE]]);
  r.at(ASHT_SALT_ROOM,[76,27]);
  expect(r.p.ents.some(e=>e instanceof WoolYard)).toBe(false);
  expect(r.p.map.get(76,28)).toBe(T.SOLID);
},85000);


function actualAdjacent(p:Play):AdjacentCells{
  const probe=p as unknown as {adjacent?:AdjacentCells};
  if(!(probe.adjacent instanceof AdjacentCells))throw new Error('actual Play did not mount adjacent cells');
  return probe.adjacent;
}

test('actual Wool preview and camera refuse a malformed West flag even when the old generic reader says open',()=>{
  const r=run();r.at(WOOL_ROOM,[1,10]);
  const p=r.p, adjacent=actualAdjacent(p), visited=p.save.visited;
  // Use the actual generic reader used by Play.render/prepareSeamCamera.
  const open=(flag:string)=>gateOpen(p,flag);
  const actualGate=p.ents.find(e=>e instanceof Gate&&e.x===0&&e.y===6*TILE);
  if(!(actualGate instanceof Gate))throw new Error('missing real west gate');
  const cx=p.player.cx,cy=p.player.cy;
  const wide=()=>adjacent.margin(false,visited,open,cx,cy);
  const update=()=>adjacent.update(false,visited,open,-64,0,480,270,cx,cy);
  const visible=()=>((adjacent as unknown as {current?:{room:{id:string}}}).current?.room.id);
  const frame={drawImage:vi.fn()} as unknown as CanvasRenderingContext2D;
  Reflect.deleteProperty(p,'prepareSeamCamera');
  const prepare=(p as unknown as {prepareSeamCamera():void}).prepareSeamCamera.bind(p);

  // Historical true and finite positive values still accept the valid pair.
  for(const v of [true,2]){
    p.save.flags[WOOL_WEST_GATE]=v as number;
    expect(actualGate.isOpen(p)).toBe(true);
    expect(wide()).toMatchObject({x:-64,y:0,selected:{room:{id:WATERLINE_ROCK_ROOM}}});
    prepare();expect(p.cam.minX).toBe(-64);
    update();expect(visible()).toBe(WATERLINE_ROCK_ROOM);
  }

  // In particular the previous generic route really returns true for the
  // string; it must not grant the live camera or retain its previously selected preview.
  p.save.flags[WOOL_WEST_GATE]='1' as unknown as number;
  expect(open(WOOL_WEST_GATE)).toBe(true);
  expect(new AdjacentCells(p.def,true,true).margin(false,visited,open,cx,cy))
    .toMatchObject({x:-64,selected:{room:{id:WATERLINE_ROCK_ROOM}}});
  expect(actualGate.isOpen(p)).toBe(false);
  expect(wide()).toMatchObject({x:0,y:0,selected:undefined});
  prepare();expect(p.cam.minX).toBe(0);
  update();expect(visible()).toBeUndefined();
  adjacent.draw(frame,-64,0);
  expect(frame.drawImage).not.toHaveBeenCalled();

  for(const v of [Infinity,NaN,-1,0]){
    p.save.flags[WOOL_WEST_GATE]=v;
    expect(wide().x).toBe(0);update();expect(visible()).toBeUndefined();
  }
},85000);

test('a missing opposing Wool shutter disables only that picture, not an old generic Yard preview',()=>{
  const original=getRoom(WATERLINE_ROCK_ROOM)!;
  const [x,y]=L.rock.rock;
  try{
    putRoom({...original,ents:original.ents?.filter(e=>!(e.type==='gate'&&e.x===x&&e.y===y))});
    const r=run();r.at(WOOL_ROOM,[1,10]);const p=r.p;
    const open=(flag:string)=>gateOpen(p,flag);
    expect(woolLinked(p.def,getRoom(WATERLINE_ROCK_ROOM),'rock')).toBe(false);
    expect(open(WOOL_WEST_GATE)).toBe(true);
    expect(new AdjacentCells(p.def,true,true).margin(false,p.save.visited,open,p.player.cx,p.player.cy).x).toBe(-64);
    const actual=actualAdjacent(p);
    expect(actual.margin(false,p.save.visited,open,p.player.cx,p.player.cy)).toMatchObject({x:0,y:0,selected:undefined});
    actual.update(false,p.save.visited,open,-64,0,480,270,p.player.cx,p.player.cy);
    expect((actual as unknown as {current?:unknown}).current).toBeUndefined();
  }finally{putRoom(original);}

  const old=run();
  old.p.save.flags[THRESHOLD.witnessed]=1;old.p.save.visited.push('r_threshold_yard','r_line');
  old.at('r_threshold_yard',[1,10]);
  const open=(flag:string)=>gateOpen(old.p,flag), visited=old.p.save.visited;
  const sx=20,sy=10*TILE;
  expect(open(LINE_YARD_GATE)).toBe(true);
  expect(actualAdjacent(old.p).margin(false,visited,open,sx,sy))
    .toMatchObject(new AdjacentCells(old.p.def,true,true).margin(false,visited,open,sx,sy));
  expect(actualAdjacent(old.p).margin(false,visited,open,sx,sy))
    .toMatchObject({x:-64,y:0,selected:{room:{id:'r_line'}}});
},85000);

test('accepted Yarn matches the visible repaired frame only after a fresh look at it',()=>{
  const s=slot();s.flags[WOOL_CANOPY]=1;s.flags[Q]=1;const r=run(s);
  r.at(WOOL_ROOM,[49,10]);r.up();expect(s.flags[Y]).toBeUndefined();expect(r.p.toast?.raw??r.p.toast?.text).toBe(YARN_COPY.en.firstLook);
  r.place(46.5,11);r.up();expect(r.yard().sampleRead).toBe(true);expect(s.flags[Y]).toBeUndefined();
  r.place(43.5,11);r.up();expect(s.flags[Y]).toBeUndefined();expect(r.p.toast?.raw??r.p.toast?.text).toBe(YARN_COPY.en.wrong);
  r.place(49.5,11);r.up();expect(s.flags[Y]).toBe(1);expect(s.flags[Q]).toBe(1);
  expect(s.flags[WOOL_CANOPY]).toBe(1);expect(s.coins).toBe(65);
  r.up();expect(s.flags[Y]).toBe(1);
});

test('Yarn shows why the crooked frame prevents comparison until the existing canopy is repaired',()=>{
  const s=slot();s.flags[Q]=1;const r=run(s);
  r.at(WOOL_ROOM,[43,10]);r.up();expect(s.flags[Y]).toBeUndefined();expect(r.p.toast?.raw??r.p.toast?.text).toBe(YARN_COPY.en.folded);
  r.place(46.5,11);r.up();expect(r.p.toast?.raw??r.p.toast?.text).toBe(YARN_COPY.en.folded);expect(r.yard().sampleRead).toBe(false);
  expect(s.flags[WOOL_CANOPY]).toBeUndefined();expect(s.coins).toBe(65);
  // Existing repair receives its normal three real skeins, not fixture flags.
  r.place(31.5,11);r.up();
  r.place(61.5,11);r.until(()=>!r.yard().strongGust,144);r.up();
  r.place(14.5,23);r.up();r.place(46.5,11);r.up();
  expect(s.flags[WOOL_CANOPY]).toBe(1);expect(s.flags[Y]).toBeUndefined();
  r.up();expect(r.yard().sampleRead).toBe(true);
  r.place(43.5,11);r.up();expect(s.flags[Y]).toBeUndefined();expect(r.p.toast?.raw??r.p.toast?.text).toBe(YARN_COPY.en.wrong);
  r.place(49.5,11);r.up();expect(s.flags[Y]).toBe(1);
});
