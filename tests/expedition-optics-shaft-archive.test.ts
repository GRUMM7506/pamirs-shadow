import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input} from '../src/engine/input';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import {hasGlyph,textWidth} from '../src/gfx/font';
import {OPTICS_SHAFT_WORDS,opticsPostPeak,opticsShaftAuthorized} from '../src/story/expedition-optics-shaft';
import {opticsShaftCheckpoint,opticsShaftCrossing,opticsShaftGateProof,opticsShaftLinked} from '../src/story/expedition-optics-shaft-checkpoint';
import {roomInfos,travelStops} from '../src/ui/worldmap';
import {OBSERVATORY_PEAK_GATE,OBSERVATORY_ROOM} from '../src/world/expedition-observatory';
import {WIND_WHISTLE_ROOM} from '../src/world/expedition-wind-whistle';
import {LENS_GATE,LENS_LAYOUT as L,LENS_ROOM} from '../src/world/lens-route';
import {OBSERVATORY as OBS} from '../src/world/observatory';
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
const live=()=>[getRoom(LENS_ROOM)!,getRoom(OBSERVATORY_ROOM)!,getRoom(WIND_WHISTLE_ROOM)!] as const;
function archive():Slot {
  const s=newSave();s.room=LENS_ROOM;s.saveId='v_camp';s.visited=['v_camp'];
  s.coins=42;
  s.flags={[LENS_GATE]:1,'q:observatory':2,[OBS.beacon]:1};s.bosses=['leopard'];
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

test('both authored physical optics pairs are reciprocal and their exact faces reject wrong movement',()=>{
  const [lens,star,whistle]=live();
  expect(opticsShaftLinked(lens,star,'star')).toBe(true);
  expect(opticsShaftLinked(lens,whistle,'whistle')).toBe(true);
  expect(opticsShaftCrossing(lens,star,'star','d',44,101)).toBe(true);
  expect(opticsShaftCrossing(star,lens,'star','u',44,17)).toBe(true);
  expect(opticsShaftCrossing(lens,whistle,'whistle','r',59,9)).toBe(true);
  expect(opticsShaftCrossing(whistle,lens,'whistle','l',0,26)).toBe(true);
  expect(opticsShaftCrossing(lens,star,'star','d',47,101)).toBe(false);
  expect(opticsShaftCrossing(whistle,lens,'whistle','r',0,26)).toBe(false);
  expect(opticsShaftLinked(lens,{...star,ents:star.ents?.filter(e=>e.flag!==LENS_GATE)},'star')).toBe(false);
  expect(roomInfos().get(LENS_ROOM)?.doors.map(d=>d.to).sort()).toEqual([OBSERVATORY_ROOM,WIND_WHISTLE_ROOM].sort());
});

test('numeric or historical true optics receipts need genuine Leopard, independently of Farhod or Light',()=>{
  const [lens,star,whistle]=live(),s=archive();
  expect([lens,star,whistle].map(r=>opticsShaftGateProof(r,LENS_GATE,s))).toEqual([true,true,true]);
  s.bosses=[]; Object.assign(s.flags,{'boss:leopard':'1'});
  expect(opticsPostPeak(s)).toBe(false);
  expect(opticsShaftAuthorized(s)).toBe(false);
  Object.assign(s.flags,{'boss:leopard':true});
  expect(opticsShaftAuthorized(s)).toBe(true);
  for(const value of ['1',-1,0,false,Infinity,NaN]){
    Object.assign(s.flags,{[LENS_GATE]:value});
    expect(opticsShaftAuthorized(s)).toBe(false);
  }
  Object.assign(s.flags,{[LENS_GATE]:true});
  s.flags['q:observatory']=0;s.flags[OBS.beacon]=0;
  expect(opticsShaftAuthorized(s)).toBe(true);
  expect(opticsShaftGateProof(star,OBSERVATORY_PEAK_GATE,s)).toBeUndefined();
  expect(star.ents?.filter(e=>e.type==='npc'&&e.id==='astronom')).toHaveLength(1);
  expect(star.ents?.filter(e=>e.type==='fresco'&&e.id==='pamir_star')).toHaveLength(1);
});

test('safe old optics position needs known visit and one genuine exit; no sparse address authorizes access',()=>{
  const [lens,star,whistle]=live(),s=archive();
  expect(opticsShaftCheckpoint(s,lens,star,whistle)).toBe('v_camp');
  s.visited.push(LENS_ROOM);
  expect(opticsShaftCheckpoint(s,lens,undefined,whistle)).toBe(LENS_ROOM);
  expect(opticsShaftCheckpoint(s,lens,star,undefined)).toBe(LENS_ROOM);
  expect(opticsShaftCheckpoint(s,lens,undefined,undefined)).toBe('v_camp');
  const [x,y]=L.start,rows=[...lens.rows];
  rows[y+1]=rows[y+1]!.slice(0,x)+'.'+rows[y+1]!.slice(x+1);
  expect(opticsShaftCheckpoint(s,{...lens,rows},star,whistle)).toBe('v_camp');
});

test('native Continue is grounded and preserves old observatory story and receipts without creating Travel',()=>{
  const s=archive();s.visited.push(LENS_ROOM);
  const stored=deserialize(serialize(s)),before={...stored.flags};
  const first=enter(stored),[x,y]=L.start;
  expect([first.def.id,first.player.cx/TILE,first.player.bottom/TILE,first.player.onGround,first.hp]).toEqual([LENS_ROOM,x+.5,y+1,true,5]);
  expect([first.save.flags,first.save.bosses,first.save.coins,first.save.collected]).toEqual([{...before,'boss:leopard':1},s.bosses,42,s.collected]);
  expect(travelStops(first.save.visited).some(r=>r.id===LENS_ROOM)).toBe(false);
  s.bosses=[];
  const stale=enter(deserialize(serialize(s)));
  expect([stale.def.id,stale.player.onGround,stale.hp]).toEqual(['v_camp',true,5]);
  expect([stale.save.flags,stale.save.bosses,stale.save.coins,stale.save.collected]).toEqual([s.flags,[],42,s.collected]);
},65000);

test.each(['ru','tg','en'] as const)('%s cues use native glyphs and reveal only the actual shutter',lang=>{
  const words=OPTICS_SHAFT_WORDS[lang];
  expect(Object.values(words).flatMap(w=>[...w].filter(ch=>!hasGlyph(ch)))).toEqual([]);
  expect(textWidth(words.open)).toBeLessThanOrEqual(220);
  expect(Object.values(words).join(' ')).not.toMatch(/Сафар|Хуршед|Safar|Khurshed|Фарход|Farhod/iu);
});
