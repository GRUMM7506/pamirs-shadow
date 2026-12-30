import {makeDryingBrake} from '../src/world/expedition-drying-brake';
import {LOW_ROOM} from '../src/world/low-route';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input} from '../src/engine/input';
import {Gate} from '../src/game/entities/mech';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import {hasGlyph,textWidth} from '../src/gfx/font';
import {DRYING_BRAKE_WORDS} from '../src/story/expedition-drying-brake';
import {dryingBrakeAllows,dryingBrakeCheckpoint,dryingBrakeCrossing,dryingBrakeGateProof,dryingBrakeLinked} from '../src/story/expedition-drying-brake-checkpoint';
import {roomInfos,travelStops} from '../src/ui/worldmap';
import {BRAKE_CANYON_GATE,BRAKE_DRYING_GATE,BRAKE_LAYOUT as B,BRAKE_ROOM as ID} from '../src/world/brake-route';
import {AVALANCHE_RIBS_ROOM as RIBS} from '../src/world/expedition-avalanche-ribs';
import {MILL_COUNTERWEIGHT_CLUTCH as CLUTCH} from '../src/world/expedition-mill-counterweight';
import {MILL_DRIVE_ROOM as DRIVE,MILL_DRIVE_BRAKE as BRAKE} from '../src/world/expedition-mill-drive';
import {MILL_DRYING_ROOM as DRYING} from '../src/world/expedition-mill-drying';
import {UPPER_BEACON as LANTERN} from '../src/world/varzob-cliff';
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
const rooms=()=>[getRoom(ID)!,getRoom(RIBS)!,getRoom(DRYING)!,getRoom(DRIVE)!] as const;
function archive():Slot{
  const s=newSave();s.room=ID;s.saveId='v_camp';s.visited=['v_camp'];
  s.coins=44;s.flags={'q:mill_flour':2,'l_hold_drained':1,v_dryer_shortcut:1};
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

test('the two older reciprocal apertures are independent and the optional Low face is explicit',()=>{
  const [room,ribs,drying]=rooms();const s=archive();
  expect(dryingBrakeLinked(room,ribs,'ribs')).toBe(true);
  expect(dryingBrakeLinked(room,drying,'drying')).toBe(true);
  expect(dryingBrakeCrossing(room,ribs,'ribs','u',13,0)).toBe(true);
  expect(dryingBrakeCrossing(ribs,room,'ribs','d',74,50)).toBe(true);
  expect(dryingBrakeCrossing(room,drying,'drying','l',30,26)).toBe(true);
  expect(dryingBrakeCrossing(drying,room,'drying','r',89,9)).toBe(true);
  expect(dryingBrakeCrossing(room,ribs,'ribs','u',17,0)).toBe(false);
  expect(dryingBrakeCrossing(room,drying,'drying','l',30,28)).toBe(false);
  expect(roomInfos().get(ID)?.doors.map(d=>d.to).sort()).toEqual([DRYING,RIBS,LOW_ROOM].sort());
  const [x,r,y]=B.low.brake;
  expect(makeDryingBrake(true,true,false).rows[y]?.slice(x,r+1)).toBe('####');
  expect(room.rows[y]?.slice(x,r+1)).toBe('....');
  expect(dryingBrakeAllows('ribs',s)||dryingBrakeAllows('drying',s)).toBe(false);
  s.abilities=['swim']; Object.assign(s.flags,{[LANTERN]:'1',[BRAKE]:1,[CLUTCH]:1});
  expect(dryingBrakeGateProof(room,BRAKE_CANYON_GATE,s)).toBe(false);
  Object.assign(s.flags,{[LANTERN]:true});
  expect(dryingBrakeGateProof(ribs,BRAKE_CANYON_GATE,s)).toBe(true);
  expect(dryingBrakeGateProof(drying,BRAKE_DRYING_GATE,s)).toBe(false);
  expect(dryingBrakeGateProof(drying,BRAKE_CANYON_GATE,s)).toBeUndefined();
  expect(dryingBrakeGateProof(getRoom('v_pass')!,BRAKE_CANYON_GATE,s)).toBeUndefined();
  s.abilities=['double'];
  expect(dryingBrakeGateProof(room,BRAKE_DRYING_GATE,s)).toBe(true);
  expect(dryingBrakeGateProof(room,BRAKE_CANYON_GATE,s)).toBe(false);
});

test('an old shortcut alone does not grant local travel, while a known visit only needs one genuine return',()=>{
  const fixture=rooms(),s=archive();
  s.abilities=['swim'];s.flags[LANTERN]=1;
  expect(dryingBrakeCheckpoint(s,...fixture)).toBe('v_camp');
  s.visited.push(ID);
  expect(dryingBrakeCheckpoint(s,...fixture)).toBe(ID);
  const [room,ribs,drying,drive]=fixture;
  const [x,y]=B.start,rows=[...room.rows];
  rows[y+1]=rows[y+1]!.slice(0,x)+'.'+rows[y+1]!.slice(x+1);
  expect(dryingBrakeCheckpoint(s,{...room,rows},ribs,drying,drive)).toBe('v_camp');
  expect(dryingBrakeCheckpoint(s,room,undefined,drying,drive)).toBe('v_camp');
  s.abilities=['double'];s.flags[CLUTCH]=1;s.flags[BRAKE]=1;
  expect(dryingBrakeCheckpoint(s,...fixture)).toBe(ID);
  expect(dryingBrakeCheckpoint(s,room,ribs,drying,undefined)).toBe('v_camp');
  s.visited=[DRYING];
  expect(dryingBrakeCheckpoint(s,...fixture)).toBe(DRYING);
});

test('native Continue is grounded, does not rewrite either quest or optional history, and has no travel stop',()=>{
  const s=archive();
  s.abilities=['swim'];s.visited.push(ID);s.flags[LANTERN]=1;
  const p=enter(deserialize(serialize(s))),[x,y]=B.start;
  expect([p.def.id,p.player.cx/TILE,p.player.bottom/TILE,p.player.onGround,p.hp]).toEqual([ID,x+.5,y+1,true,5]);
  expect([p.save.flags,p.save.coins,p.save.collected]).toEqual([s.flags,44,s.collected]);
  expect(travelStops(p.save.visited).some(r=>r.id===ID)).toBe(false);
  expect(p.ents.filter(e=>e instanceof Gate).find(e=>e.flag===BRAKE_DRYING_GATE)?.solid).toBeTruthy();
  s.flags[LANTERN]=-1;
  const old=enter(deserialize(serialize(s)));
  expect([old.def.id,old.player.onGround,old.hp]).toEqual(['v_camp',true,5]);
  expect([old.save.flags,old.save.coins,old.save.collected]).toEqual([s.flags,44,s.collected]);
},65000);

test.each(['ru','tg','en'] as const)('%s belt cue is short, supported and gives no false reward or exit',lang=>{
  const words=DRYING_BRAKE_WORDS[lang];
  expect(Object.values(words).flatMap(w=>[...w].filter(ch=>!hasGlyph(ch)))).toEqual([]);
  expect(textWidth(words.belt)).toBeLessThanOrEqual(170);
  expect(Object.values(words).join(' ')).not.toMatch(/Халим|Ҳалим|Halim|монет|coins|подарок|reward|туҳфа/iu);
});
