import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input} from '../src/engine/input';
import {CoinCache,SavePoint} from '../src/game/entities/items';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import {hasGlyph,textWidth} from '../src/gfx/font';
import {FLUME_DRIVE_FLAG as STOP,FLUME_WORDS,flumeDriveKnown} from '../src/story/expedition-flume';
import {flumeCheckpoint,flumeCheckpointReady} from '../src/story/expedition-flume-checkpoint';
import {flumeAllows,flumeLinked} from '../src/story/expedition-flume-pairs';
import {travelStops} from '../src/ui/worldmap';
import {CLOUD_WHEEL_ROOM as WHEEL} from '../src/world/expedition-cloud-wheel';
import {MILL_DRIVE_RETURN as RETURN} from '../src/world/expedition-mill-drive';
import {MILL_SLUICE_ROOM as SLUICE} from '../src/world/expedition-mill-sluice';
import {MILL_STORE_PURSE,MILL_STORE_ROOM as STORE} from '../src/world/expedition-mill-store';
import {UPPER_BEACON as BEACON} from '../src/world/varzob-cliff';
import {FLUME_LAYOUT as F,FLUME_ROOM as FLUME} from '../src/world/flume-route';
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

type Save=ReturnType<typeof newSave>;
const live=()=>[getRoom(FLUME)!,getRoom(WHEEL)!,getRoom(STORE)!,getRoom(SLUICE)!,getRoom('l_shore')!] as const;
function old():Save{
  const s=newSave();
  s.room=FLUME;s.saveId='l_cave';s.visited=['l_cave'];s.coins=41;
  s.collected=[MILL_STORE_PURSE];
  s.flags={'q:mill_flour':2, 'qi:mill_flour':1, c_manizha_printed:1};
  return s;
}

test('the four live faces have independent Fann/Lake/Mill proofs and no substitute earned in another lane',()=>{
  const [flume,wheel,store,sluice,shore]=live(),s=old();
  for(const [branch,room] of [['wheel',wheel],['store',store],['sluice',sluice],['shore',shore]] as const){
    expect(flumeLinked(flume,room,branch)).toBe(true);
    expect(flumeAllows(branch,s)).toBe(false);
  }
  s.abilities=['swim'];
  expect((['wheel','store','sluice','shore'] as const).map(branch=>flumeAllows(branch,s))).toEqual([false,true,false,false]);
  s.flags[STOP]=1;s.flags[RETURN]=1;s.flags[BEACON]=1;
  expect(flumeAllows('wheel',s)).toBe(true);
  expect(flumeAllows('shore',s)).toBe(true);
  expect(flumeAllows('sluice',s)).toBe(false);
  s.abilities=['double'];
  expect(flumeAllows('wheel',s)).toBe(true);
  expect(flumeAllows('store',s)).toBe(false);
  expect(flumeAllows('shore',s)).toBe(false);
  expect(flumeAllows('sluice',s)).toBe(true);
});

test('raw old stamps cannot stand in for a Flume visit, but a visit with a real return keeps its safe start',()=>{
  const rooms=live(),s=old();
  s.abilities=['swim'];s.flags[STOP]=1;s.flags[BEACON]=1;
  expect(flumeCheckpointReady(s,...rooms)).toBe(false);
  expect(flumeCheckpoint(s,...rooms)).toBe('l_cave');
  s.visited.push(STORE);
  expect(flumeCheckpoint(s,...rooms)).toBe(STORE);
  s.visited.push(FLUME);
  expect(flumeCheckpointReady(s,...rooms)).toBe(true);
  expect(flumeCheckpoint(s,...rooms)).toBe(FLUME);
  s.abilities=[];
  expect(flumeCheckpoint(s,...rooms)).toBe(STORE);
  expect([s.flags,s.coins,s.collected]).toEqual([{...old().flags,[STOP]:1,[BEACON]:1},41,[MILL_STORE_PURSE]]);
});

test('a dry archive stand and live reciprocal return both matter',()=>{
  const [flume,wheel,store,sluice,shore]=live(),s=old();
  s.visited.push(FLUME);s.abilities=['double'];s.flags[RETURN]=1;
  expect(flumeCheckpointReady(s,flume,wheel,store,sluice,shore)).toBe(true);
  const [x,y]=F.start,rows=[...flume.rows];
  for(const [dy,ch] of [[0,'~'],[1,'.']] as const){
    rows[y+dy]=flume.rows[y+dy]!.slice(0,x)+ch+flume.rows[y+dy]!.slice(x+1);
    expect(flumeCheckpoint(s,{...flume,rows},wheel,store,sluice,shore)).toBe('l_cave');
    rows[y+dy]=flume.rows[y+dy]!;
  }
  expect(flumeCheckpoint(s,flume,wheel,store,undefined,shore)).toBe('l_cave');
  expect(flumeCheckpoint(s,flume,wheel,store,sluice,undefined)).toBe(FLUME);
  s.flags[RETURN]=-1;
  expect(flumeCheckpoint(s,flume,wheel,store,sluice,shore)).toBe('l_cave');
});

test('grounded native Continue preserves canonical Halim receipts and does not invent a Flume reward or travel stop',()=>{
  const start=(s:Save)=>{
    const input=new Input(),game={input,settings:{lang:'en',shake:false,vibrate:false},setScene:vi.fn(),fadeTo:(_n:number,f:()=>void)=>f()} as unknown as Game;
    const p=new Play(game,s,-1);
    Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},hintOnce:()=>{},autosave:()=>{}});
    vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
    p.enter();
    for(let i=0;i<10;i++){input.feed(0);p.update();}
    return p;
  };
  const s=old();s.visited.push(FLUME);s.abilities=['swim'];
  const first=start(deserialize(serialize(s))),[x,y]=F.start;
  expect([first.def.id,first.player.cx/TILE,first.player.bottom/TILE,first.player.onGround,first.hp]).toEqual([FLUME,x+.5,y+1,true,5]);
  expect(first.ents.some(e=>e instanceof CoinCache||e instanceof SavePoint)).toBe(false);
  expect(travelStops(first.save.visited).some(r=>r.id===FLUME)).toBe(false);
  expect([first.save.flags,first.save.coins,first.save.collected]).toEqual([s.flags,41,[MILL_STORE_PURSE]]);
  s.abilities=[];s.visited.push(STORE);
  const second=start(deserialize(serialize(s)));
  expect([second.def.id,second.player.onGround,second.hp]).toEqual([STORE,true,5]);
  expect(second.ents.filter(e=>'id' in e&&e.id==='halim')).toHaveLength(1);
  expect([second.save.flags,second.save.coins,second.save.collected]).toEqual([s.flags,41,[MILL_STORE_PURSE]]);
},65000);

test('accepts historical numeric/true stop receipts without accepting truthy junk',()=>{
  for(const value of [true,1,2])expect(flumeDriveKnown({[STOP]:value})).toBe(true);
  for(const value of [false,-1,0,'1',Infinity,NaN,null,undefined])expect(flumeDriveKnown({[STOP]:value})).toBe(false);
});

test.each(['ru','tg','en'] as const)('%s cues use only native glyphs without advertising another route or payout',lang=>{
  const words=FLUME_WORDS[lang];
  expect(Object.values(words).flatMap(w=>[...w].filter(ch=>!hasGlyph(ch)))).toEqual([]);
  expect(textWidth(words.use)).toBeLessThanOrEqual(180);
  expect(Object.values(words).join(' ')).not.toMatch(/Халим|Ҳалим|Halim|монет|coins|подарок|reward|туҳфа/iu);
});
