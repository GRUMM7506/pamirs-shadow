import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input} from '../src/engine/input';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import {hasGlyph,textWidth} from '../src/gfx/font';
import {nestLedgeAllowed,nestLedgeCheckpoint,nestLedgeCrossing,nestLedgeGateProof,nestLedgeLinked} from '../src/story/expedition-nest-ledge-checkpoint';
import {NEST_LEDGE_WORDS} from '../src/story/expedition-nest-ledge';
import {roomInfos,travelStops} from '../src/ui/worldmap';
import {BRAKE_ROOM} from '../src/world/brake-route';
import {AVALANCHE_RIBS_ROOM} from '../src/world/expedition-avalanche-ribs';
import {EAGLE_NEST_COINS,EAGLE_NEST_PURSE,EAGLE_NEST_ROOM,EAGLE_NEST_WALL} from '../src/world/expedition-eagle-nest';
import {MILL_DRIVE_ROOM} from '../src/world/expedition-mill-drive';
import {MILL_DRYING_ROOM} from '../src/world/expedition-mill-drying';
import {LOW_BRAKE_GATE,LOW_EAGLE_GATE,LOW_LAYOUT as L,LOW_ROOM,LOW_VANE_GATE} from '../src/world/low-route';
import {VANE_ROOM} from '../src/world/vane-route';
import {UPPER_BEACON as BEACON} from '../src/world/varzob-cliff';
import {getRoom} from '../src/world/world';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/ui/achievements',()=>({checkAchievements:vi.fn(),unlockAchievement:vi.fn()}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
  (globalThis as {ImageData?:unknown}).ImageData??=class{
    readonly data:Uint8ClampedArray;
    constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}
  };
});

type Slot=ReturnType<typeof newSave>;
const low=()=>getRoom(LOW_ROOM)!;
const getOld=()=>({brake:getRoom(BRAKE_ROOM)!,vane:getRoom(VANE_ROOM)!,eagle:getRoom(EAGLE_NEST_ROOM)!,
  ribs:getRoom(AVALANCHE_RIBS_ROOM)!,drying:getRoom(MILL_DRYING_ROOM)!,drive:getRoom(MILL_DRIVE_ROOM)!});
function archive():Slot {
  const s=newSave();s.room=LOW_ROOM;s.saveId='v_camp';s.visited=['v_camp'];
  s.abilities=['swim'];s.coins=42;
  s.flags={[BEACON]:1,'q:mill_flour':2,v_dryer_shortcut:1,v_shepherd_weight:1,v_low_red_lantern:1};
  return s;
}
function enter(s:Slot){
  const input=new Input(),game={input,settings:{lang:'en',shake:false,vibrate:false},setScene:vi.fn(),
    fadeTo:(_n:number,f:()=>void)=>f()} as unknown as Game;
  const play=new Play(game,s,-1);
  Object.assign(play,{weather:()=>{},prepareSeamCamera:()=>{},hintOnce:()=>{},autosave:()=>{}});
  vi.spyOn(play.heroView,'update').mockImplementation(()=>{});
  play.enter();
  for(let i=0;i<8;i++){input.feed(0);play.update();}
  return play;
}

test('all three exact reciprocal openings, but no other face or direction, permit crossing',()=>{
  const room=low(),{brake,vane,eagle}=getOld();
  for(const [branch,a,lowSpan,dir,exit] of [
    ['brake',brake,L.brake.low,'u','d'],['vane',vane,L.vane.low,'u','d'],['eagle',eagle,L.eagle.low,'d','u'],
  ] as const){
    expect(nestLedgeLinked(room,a,branch)).toBe(true);
    expect(nestLedgeCrossing(room,a,branch,dir,lowSpan[0])).toBe(true);
    expect(nestLedgeCrossing(room,a,branch,exit,lowSpan[0])).toBe(false);
    expect(nestLedgeCrossing(room,a,branch,dir,lowSpan[1]+1)).toBe(false);
  }
  expect(nestLedgeCrossing(eagle,room,'eagle','u',L.eagle.eagle[0])).toBe(true);
  expect(nestLedgeCrossing(brake,room,'brake','d',L.brake.brake[0])).toBe(true);
  expect(nestLedgeCrossing(vane,room,'vane','d',L.vane.vane[0])).toBe(true);
  expect(roomInfos().get(LOW_ROOM)?.doors.map(d=>d.to).sort()).toEqual([BRAKE_ROOM,VANE_ROOM,EAGLE_NEST_ROOM].sort());
  const [l,r,y]=L.eagle.eagle,rows=[...eagle.rows];
  rows[y]=rows[y]!.slice(0,l)+'#'.repeat(r-l+1)+rows[y]!.slice(r+1);
  expect(nestLedgeLinked(room,{...eagle,rows},'eagle')).toBe(false);
});

test('legacy genuine upper light opens exactly the new passages without changing the Eagle wall hatch or rewards',()=>{
  const {brake,vane,eagle}=getOld(),s=archive();
  for(const [room,flag] of [[brake,LOW_BRAKE_GATE],[vane,LOW_VANE_GATE],[eagle,LOW_EAGLE_GATE]] as const){
    expect(nestLedgeGateProof(room,flag,s)).toBe(true);
    Object.assign(s.flags,{[BEACON]:'1'});
    expect(nestLedgeGateProof(room,flag,s)).toBe(false);
    Object.assign(s.flags,{[BEACON]:true});
  }
  expect(nestLedgeGateProof(eagle,EAGLE_NEST_WALL,s)).toBeUndefined();
  expect(eagle.ents?.some(e=>e.type==='gate'&&e.flag===EAGLE_NEST_WALL)).toBe(true);
  expect(eagle.ents?.filter(e=>[EAGLE_NEST_COINS,EAGLE_NEST_PURSE].some(k=>e.key===k)).map(e=>e.amount)).toEqual([5,30]);
  s.abilities=[];expect(nestLedgeAllowed(s)).toBe(false);
});

test('the lit red lamp and address alone do not reopen Low; true known visits can take any single real return',()=>{
  const room=low(),old=getOld(),s=archive();
  expect(nestLedgeCheckpoint(s,room,old)).toBe('v_camp');
  s.visited.push(LOW_ROOM);delete s.flags.v_low_red_lantern;
  for(const k of ['brake','vane','eagle'] as const)
    expect(nestLedgeCheckpoint(s,room,{...old,brake:undefined,vane:undefined,eagle:undefined,[k]:old[k]})).toBe(LOW_ROOM);
  expect(nestLedgeCheckpoint(s,room,{...old,brake:undefined,vane:undefined,eagle:undefined})).toBe('v_camp');
  s.visited.push(EAGLE_NEST_ROOM);s.abilities=[];
  expect(nestLedgeCheckpoint(s,room,old)).toBe(EAGLE_NEST_ROOM);
});

test('native Continue keeps Low dry and health/legacy progress intact, with no new Travel destination',()=>{
  const s=archive();s.visited.push(LOW_ROOM);
  const first=enter(deserialize(serialize(s))),[x,y]=L.start;
  expect([first.def.id,first.player.cx/TILE,first.player.bottom/TILE,first.player.onGround,first.hp]).toEqual([LOW_ROOM,x+.5,y+1,true,5]);
  expect([first.save.flags,first.save.coins,first.save.collected]).toEqual([s.flags,42,s.collected]);
  expect(travelStops(first.save.visited).some(r=>r.id===LOW_ROOM)).toBe(false);
  s.flags[BEACON]=-1;
  const stale=enter(deserialize(serialize(s)));
  expect([stale.def.id,stale.player.onGround,stale.hp]).toEqual(['v_camp',true,5]);
  expect([stale.save.flags,stale.save.coins,stale.save.collected]).toEqual([s.flags,42,s.collected]);
},65000);

test.each(['ru','tg','en'] as const)('%s cues use native glyphs and do not claim an opened route',lang=>{
  const words=NEST_LEDGE_WORDS[lang];
  expect(words.brake).toContain('↑');
  expect(Object.values(words).flatMap(w=>[...w].filter(ch=>!hasGlyph(ch)))).toEqual([]);
  expect(textWidth(words.brake)).toBeLessThanOrEqual(300);
  expect(Object.values(words).join(' ')).not.toMatch(/путь открыт|way is open|роҳ кушода|coins|монет/iu);
});
