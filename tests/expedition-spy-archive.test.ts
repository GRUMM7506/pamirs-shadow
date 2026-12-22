import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {CoinCache,SavePoint} from '../src/game/entities/items';
import {SpyAlbumView} from '../src/game/entities/sitora-lens';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import {hasGlyph,textWidth} from '../src/gfx/font';
import {expeditionLakeGoal} from '../src/story/expedition-lake-route';
import {SPY_ALBUM,SPY_WORDS,spyAlbumKnown} from '../src/story/expedition-spy';
import {spyCheckpoint,spyCheckpointReady,spyLinked,spyNetReady} from '../src/story/expedition-spy-checkpoint';
import {roomInfos,travelStops} from '../src/ui/worldmap';
import {BEACH_OVERLOOK_ROOM as BEACH} from '../src/world/expedition-beach-overlook';
import {UPPER_PIER_NET as NET,UPPER_PIER_ROOM as CROWN} from '../src/world/expedition-upper-pier';
import {WATER_GAUGE_WEST} from '../src/world/expedition-water-gauge';
import {FANN_SALT_LIFT_BRAKE} from '../src/world/fann-salt-lift';
import {SOGD_PUBLIC} from '../src/world/sogd-evacuation';
import {SPY_LAYOUT as S,SPY_ROOM as ID} from '../src/world/spy-route';
import {getRoom} from '../src/world/world';
import {mask} from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/ui/achievements',()=>({checkAchievements:vi.fn(),unlockAchievement:vi.fn()}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
  (globalThis as {ImageData?:unknown}).ImageData??=class {
    readonly data:Uint8ClampedArray;
    constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}
  };
});

type Save=ReturnType<typeof newSave>;
const live=()=>({spy:getRoom(ID)!,beach:getRoom(BEACH)!,crown:getRoom(CROWN)!});
function old():Save {
  const s=newSave();s.room=s.saveId=ID;s.coins=24;
  s.flags={[SOGD_PUBLIC]:1,[FANN_SALT_LIFT_BRAKE]:1,[WATER_GAUGE_WEST]:1,'boss:dark':1,[NET]:1,'c_manizha_printed':1,'l_hold_drained':1};
  s.bosses=['dark'];s.abilities=['swim','double'];s.collected=['lens:old-unrelated'];
  return s;
}

function run(s:Save,start:'save'|[number,number]='save',lang:'ru'|'tg'|'en'='en'){
  const input=new Input(),game={input,settings:{lang,shake:false,vibrate:false},setScene:vi.fn(),fadeTo:(_n:number,f:()=>void)=>f()} as unknown as Game;
  const p=new Play(game,s,-1),saved:Save[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},hintOnce:()=>{},autosave:()=>saved.push(deserialize(serialize(s)))});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(ID,typeof start==='string'?start:{x:start[0]*TILE-p.player.body.w/2,y:start[1]*TILE-p.player.body.h});
  const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...keys));p.update();}};
  return {p,saved,tick};
}

test('a slot needs an actual visit or local image, an exact dry linked room and both canonical returns',()=>{
  const {spy,beach,crown}=live(),s=old();
  expect(spyLinked(beach,spy)).toBe(true);
  expect(spyCheckpointReady(s,spy,beach,crown)).toBe(false);
  s.visited=[ID];
  expect(spyCheckpointReady(s,spy,beach,crown)).toBe(true);
  expect(roomInfos().get(ID)!.doors.map(d=>[d.side,d.to])).toEqual([['r',BEACH]]);
  const [sx,sy]=S.start,rows=[...spy.rows];
  rows[sy+1]=rows[sy+1]!.slice(0,sx)+'.'+rows[sy+1]!.slice(sx+1);
  expect(spyCheckpoint(s,{...spy,rows},beach,crown)).toBe(BEACH);
  const [gx,gy]=S.beach.spy;
  const wrongFlag={...spy,ents:spy.ents?.map(e=>e.type==='gate'&&e.x===gx&&e.y===gy?{...e,flag:SPY_ALBUM}:e)};
  expect(spyLinked(beach,wrongFlag)).toBe(false);
  const tornReturn={...crown,ents:crown.ents?.filter(e=>!(e.type==='gate'&&e.x===209&&e.y===23))};
  expect(spyCheckpoint(s,spy,beach,tornReturn)).toBe(CROWN);
});

test('a local album records no independent movement proof and malformed imported values do not count',()=>{
  const {spy,beach,crown}=live(),s=old();
  for(const raw of [null,undefined,false,'1',0,-1,NaN,Infinity]){
    Object.assign(s.flags,{[SPY_ALBUM]:raw});
    expect(spyAlbumKnown(s.flags)).toBe(false);
    expect(spyCheckpointReady(s,spy,beach,crown)).toBe(false);
  }
  Object.assign(s.flags,{[SPY_ALBUM]:true,[NET]:'1'});
  expect(spyAlbumKnown(s.flags)).toBe(true);
  expect(spyNetReady(s.flags)).toBe(false);
  expect(spyCheckpoint(s,spy,beach,crown)).toBe(CROWN);
  Object.assign(s.flags,{[NET]:true});
  expect(spyNetReady(s.flags)).toBe(true);
  expect(spyCheckpointReady(s,spy,beach,crown)).toBe(true);
});

test('native Continue restores the room or existing checkpoint and never captures a photograph on load',()=>{
  const s=old();s.visited=[ID];
  const offered=run(deserialize(serialize(s)));offered.tick(12);
  expect([offered.p.def.id,offered.p.player.cx/TILE,offered.p.player.bottom/TILE,offered.p.player.onGround,offered.p.hp]).toEqual([ID,54.5,11,true,5]);
  expect([offered.p.modal,offered.p.save.flags[SPY_ALBUM],offered.saved.length]).toEqual([null,undefined,0]);
  expect(offered.p.ents.some(e=>e instanceof CoinCache||e instanceof SavePoint)).toBe(false);
  expect(travelStops(offered.p.save.visited).some(r=>r.id===ID)).toBe(false);
  expect(expeditionLakeGoal(offered.p.save,ID)).toBeNull();
  expect(expeditionLakeGoal(offered.p.save,'l_wreck')).toEqual(expeditionLakeGoal(s,'l_wreck'));
  s.flags[NET]=-1;s.flags[SPY_ALBUM]=2;
  const detached=run(deserialize(serialize(s)));detached.tick(10);
  expect([detached.p.def.id,detached.p.save.room,detached.p.save.saveId,detached.p.player.bottom/TILE]).toEqual([CROWN,CROWN,CROWN,28]);
  expect([detached.p.save.flags,detached.p.save.coins,detached.p.save.collected]).toEqual([s.flags,24,s.collected]);
  expect(detached.saved).toHaveLength(1);
},65000);

test('an archived image reopens from the actual grounded lens without a second capture, item or story step',()=>{
  const s=old();s.flags[SPY_ALBUM]=2;s.visited=[ID];
  const [x,y]=S.lens,j=run(s,[x-.8,y+1],'tg');
  j.tick(8);j.tick(1,'up');j.tick(6);
  expect(j.p.modal).toBeInstanceOf(SpyAlbumView);
  j.tick(1,'down');j.tick(3);
  expect(j.p.modal).toBeNull();
  expect([s.flags[SPY_ALBUM],s.flags[NET],s.coins,s.collected,j.saved.length]).toEqual([2,1,24,['lens:old-unrelated'],0]);
},40000);

test.each(['ru','tg','en'] as const)('native %s album and lens controls are compact and avoid premature inferences',lang=>{
  const words=SPY_WORDS[lang];
  expect(Object.values(words).flatMap(w=>[...w].filter(ch=>!hasGlyph(ch)))).toEqual([]);
  expect(textWidth(words.aim)).toBeLessThanOrEqual(282);
  expect(textWidth(words.same)).toBeLessThanOrEqual(282);
  expect(words.above).not.toBe(words.below);
  expect(Object.values(words).join(' ')).not.toMatch(/Саодат|Маниж|Saodat|Manizha|белую лодку|white boat|қаиқи сафед/iu);
});
