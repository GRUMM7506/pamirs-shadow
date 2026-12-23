import {makeShepherdVane} from '../src/world/expedition-shepherd-vane';
import {LOW_ROOM} from '../src/world/low-route';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input} from '../src/engine/input';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import {hasGlyph,textWidth} from '../src/gfx/font';
import {dryingBrakeGateProof} from '../src/story/expedition-drying-brake-checkpoint';
import {VANE_WORDS} from '../src/story/expedition-shepherd-vane';
import {shepherdVaneAllowed,shepherdVaneCheckpoint,shepherdVaneCrossing,shepherdVaneGateProof,shepherdVaneLinked} from '../src/story/expedition-shepherd-vane-checkpoint';
import {roomInfos,travelStops} from '../src/ui/worldmap';
import {BRAKE_CANYON_GATE,BRAKE_ROOM} from '../src/world/brake-route';
import {AVALANCHE_RIBS_ROOM as RIBS} from '../src/world/expedition-avalanche-ribs';
import {UPPER_BEACON as BEACON} from '../src/world/varzob-cliff';
import {VANE_LAYOUT as V,VANE_RIBS_GATE,VANE_ROOM as ID} from '../src/world/vane-route';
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
const live=()=>[getRoom(ID)!,getRoom(RIBS)!] as const;
function archive():Slot {
  const s=newSave();s.room=ID;s.saveId='v_camp';s.visited=['v_camp'];
  s.abilities=['swim'];s.coins=42;
  s.flags={[BEACON]:1,'q:mill_flour':2,v_dryer_shortcut:1,v_shepherd_weight:1};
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

test('both real mouths on the older Vane seam remain independent of the later Low link',()=>{
  const [vane,ribs]=live();
  expect(shepherdVaneLinked(vane,ribs)).toBe(true);
  expect(shepherdVaneCrossing(vane,ribs,'u',14)).toBe(true);
  expect(shepherdVaneCrossing(ribs,vane,'d',134)).toBe(true);
  expect(shepherdVaneCrossing(ribs,vane,'d',74)).toBe(false);
  expect(shepherdVaneCrossing(vane,ribs,'d',14)).toBe(false);
  expect(shepherdVaneLinked(vane,{...ribs,ents:ribs.ents?.filter(e=>e.flag!==VANE_RIBS_GATE)})).toBe(false);
  expect(roomInfos().get(ID)?.doors.map(d=>d.to).sort()).toEqual([RIBS,LOW_ROOM].sort());
  const [x,right,y]=V.low.vane;
  expect(makeShepherdVane(true,false).rows[y]?.slice(x,right+1)).toBe('####');
  expect(vane.rows[y]?.slice(x,right+1)).toBe('....');
});

test('real Swimming and the upper lantern, not weight or old Brake values, permit the Vane door',()=>{
  const [vane,ribs]=live(),s=archive(),brake=getRoom(BRAKE_ROOM)!;
  expect(VANE_RIBS_GATE).not.toBe(BRAKE_CANYON_GATE);
  expect(shepherdVaneGateProof(ribs,VANE_RIBS_GATE,s)).toBe(true);
  expect(shepherdVaneGateProof(brake,VANE_RIBS_GATE,s)).toBeUndefined();
  expect(shepherdVaneGateProof(ribs,BRAKE_CANYON_GATE,s)).toBeUndefined();
  expect(dryingBrakeGateProof(ribs,BRAKE_CANYON_GATE,s)).toBe(true);
  for(const suspect of ['1',NaN,Infinity,-1,0,false]) {
    Object.assign(s.flags,{[BEACON]:suspect});
    expect(shepherdVaneGateProof(vane,VANE_RIBS_GATE,s)).toBe(false);
  }
  Object.assign(s.flags,{[BEACON]:true});
  expect(shepherdVaneAllowed(s)).toBe(true);
  s.abilities=[];expect(shepherdVaneAllowed(s)).toBe(false);
});

test('archive requires a genuine visit, a dry start, and a real way out; a stored weight is not evidence',()=>{
  const [vane,ribs]=live(),s=archive();
  expect(shepherdVaneCheckpoint(s,vane,ribs)).toBe('v_camp');
  s.visited.push(ID);delete s.flags.v_shepherd_weight;
  expect(shepherdVaneCheckpoint(s,vane,ribs)).toBe(ID);
  const [x,y]=V.start,rows=[...vane.rows];
  rows[y+1]=rows[y+1]!.slice(0,x)+'.'+rows[y+1]!.slice(x+1);
  expect(shepherdVaneCheckpoint(s,{...vane,rows},ribs)).toBe('v_camp');
  expect(shepherdVaneCheckpoint(s,vane,undefined)).toBe('v_camp');
});

test('actual Continue uses the solid f20 rest but never creates a new samovar or awards an imported address',()=>{
  const s=archive();s.visited.push(ID);
  const p=enter(deserialize(serialize(s))),[x,y]=V.start;
  expect([p.def.id,p.player.cx/TILE,p.player.bottom/TILE,p.player.onGround,p.hp]).toEqual([ID,x+.5,y+1,true,5]);
  expect(travelStops(p.save.visited).some(r=>r.id===ID)).toBe(false);
  expect([p.save.flags,p.save.coins,p.save.collected]).toEqual([s.flags,42,s.collected]);
  s.abilities=[];
  const stale=enter(deserialize(serialize(s)));
  expect([stale.def.id,stale.player.onGround,stale.hp]).toEqual(['v_camp',true,5]);
  expect([stale.save.flags,stale.save.coins,stale.save.collected]).toEqual([s.flags,42,s.collected]);
},65000);

test.each(['ru','tg','en'] as const)('%s local cues render in native glyphs, without promising the sealed next route',lang=>{
  const words=VANE_WORDS[lang];
  expect(Object.values(words).flatMap(w=>[...w].filter(ch=>!hasGlyph(ch)))).toEqual([]);
  expect(textWidth(words.take)).toBeLessThanOrEqual(180);
  expect(Object.values(words).join(' ')).not.toMatch(/путь открыт|way is open|роҳ кушода|coins|монет|Halim/iu);
});
