import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {CoinCache,SavePoint,Sign} from '../src/game/entities/items';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import {hasGlyph,textWidth} from '../src/gfx/font';
import {expeditionLakeGoal} from '../src/story/expedition-lake-route';
import {RIGGER_FLOAT,RIGGER_NOTE,RIGGER_WORDS,riggerFloatPlaced,riggerFloatReady} from '../src/story/expedition-rigger';
import {riggerCheckpointReady,riggerLinked} from '../src/story/expedition-rigger-checkpoint';
import {travelStops} from '../src/ui/worldmap';
import {makeLakeThreads} from '../src/world/expedition-lake-threads';
import {makeRigger} from '../src/world/expedition-rigger';
import {UPPER_PIER_NET,makeUpperPierRoom} from '../src/world/expedition-upper-pier';
import {WATER_GAUGE_WEST} from '../src/world/expedition-water-gauge';
import {FANN_SALT_LIFT_BRAKE} from '../src/world/fann-salt-lift';
import {RIGGER_LAYOUT as R,RIGGER_ROOM as ID} from '../src/world/rigger-route';
import {SOGD_PUBLIC} from '../src/world/sogd-evacuation';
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

const CROWN='l_crown',THREADS='l_threads';
type Save=ReturnType<typeof newSave>;
const live=()=>({rigger:getRoom(ID)!,crown:getRoom(CROWN)!,threads:getRoom(THREADS)!});
const resolved=(s:Save)=>{const {rigger,crown,threads}=live();return riggerCheckpointReady(s,rigger,crown,threads);};
function old():Save{
  const s=newSave();s.room=s.saveId=ID;s.coins=63;
  s.flags={[SOGD_PUBLIC]:1,[FANN_SALT_LIFT_BRAKE]:1,[WATER_GAUGE_WEST]:1,'boss:dark':1,'c_manizha_printed':1,'l_hold_drained':1};
  s.bosses=['dark'];s.abilities=['swim','double'];s.collected=['preserved:old'];
  return s;
}
function run(s:Save,start:'save'|'start'='save',lang:'ru'|'tg'|'en'='en',room:string=ID){
  const input=new Input(),game={input,settings:{lang,shake:false,vibrate:false},setScene:vi.fn(),fadeTo:(_n:number,f:()=>void)=>f()} as unknown as Game;
  const p=new Play(game,s,-1),saved:Save[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},hintOnce:()=>{},autosave:()=>saved.push(deserialize(serialize(s)))});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(room,start);
  const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...keys));p.update();}};
  return {p,saved,tick};
}

test('only authentic local stages survive archive import; ready is not yet placed',()=>{
  for(const bad of [undefined,null,false,-4,0,0.5,1.5,'1','2',NaN,Infinity]){
    const s=old();Object.assign(s.flags,{[RIGGER_FLOAT]:bad});
    expect([riggerFloatReady(s.flags),riggerFloatPlaced(s.flags),resolved(s)]).toEqual([false,false,false]);
  }
  for(const stage of [true,1,2,3]){
    const s=old();Object.assign(s.flags,{[RIGGER_FLOAT]:stage});
    expect([riggerFloatReady(s.flags),riggerFloatPlaced(s.flags),resolved(s)]).toEqual([true,typeof stage==='number'&&stage>=2,true]);
  }
  const s=old();s.visited=[ID];expect(resolved(s)).toBe(true);
  s.flags[UPPER_PIER_NET]=1;
  Object.assign(s.flags,{[WATER_GAUGE_WEST]:'1'});
  expect(resolved(s)).toBe(false);
  s.flags[WATER_GAUGE_WEST]=1; s.flags[FANN_SALT_LIFT_BRAKE]=-1;
  expect(resolved(s)).toBe(false);
});

test('safe archive tests the actual one-way Crown seam, actual outward Threads and the dry start',()=>{
  const s=old(),{rigger,crown,threads}=live();s.visited=[ID];
  expect(riggerLinked(crown,rigger)).toBe(true);
  expect(riggerLinked(crown,makeRigger(false))).toBe(false);
  expect(riggerLinked(makeUpperPierRoom(true,true,true,false),rigger)).toBe(false);
  expect(riggerCheckpointReady(s,rigger,crown,makeLakeThreads(true,false))).toBe(false);
  expect(riggerCheckpointReady(s,rigger,crown,undefined)).toBe(false);
  const [l,r,y]=R.crown.crown;
  expect(crown.rows[y]!.slice(l,r+1)).toBe('='.repeat(r-l+1));
  const cap=[...crown.rows];cap[y-1]=cap[y-1]!.slice(0,l)+'#'+cap[y-1]!.slice(l+1);
  expect(riggerLinked({...crown,rows:cap},rigger)).toBe(false);
  const [x,j]=R.start,rows=[...rigger.rows],row=rows[j+1]!;
  rows[j+1]=row.slice(0,x)+'.'+row.slice(x+1);
  expect(riggerCheckpointReady(s,{...rigger,rows},crown,threads)).toBe(false);
});

test('native Continue does not place a float or make the hut a tea stop; invalid input follows the old route',()=>{
  const legitimate=old();legitimate.flags[RIGGER_FLOAT]=1;
  const j=run(deserialize(serialize(legitimate)));j.tick(15);
  expect([j.p.def.id,j.p.player.cx/TILE,j.p.player.bottom/TILE,j.p.player.onGround,j.p.hp]).toEqual([ID,19.5,19,true,5]);
  expect([j.p.save.flags,j.p.save.coins,j.p.save.collected,j.saved.length]).toEqual([legitimate.flags,63,legitimate.collected,0]);
  expect(riggerFloatPlaced(j.p.save.flags)).toBe(false);
  expect(j.p.ents.some(e=>e instanceof CoinCache||e instanceof SavePoint)).toBe(false);
  expect(travelStops(j.p.save.visited).map(r=>r.id)).not.toContain(ID);
  expect(expeditionLakeGoal(j.p.save,'l_wreck')).toEqual(expeditionLakeGoal(legitimate,'l_wreck'));
  expect(expeditionLakeGoal(j.p.save,ID)).toBeNull();
  const malformed=old();malformed.flags[RIGGER_FLOAT]=-1;
  const k=run(deserialize(serialize(malformed)));k.tick(14);
  expect([k.p.def.id,k.p.player.bottom/TILE,k.p.save.room,k.p.save.saveId]).toEqual([CROWN,28,CROWN,CROWN]);
  expect([k.p.save.flags,k.p.save.coins,k.p.save.collected,k.saved.length]).toEqual([malformed.flags,63,malformed.collected,1]);
  const partial=old();partial.flags[RIGGER_FLOAT]=2;partial.flags[WATER_GAUGE_WEST]=-1;
  const p=run(deserialize(serialize(partial))),normal=run(deserialize(serialize(partial)),'save','en',CROWN);
  p.tick(10);normal.tick(10);
  expect([p.p.def.id,p.p.player.bottom]).toEqual([normal.p.def.id,normal.p.player.bottom]);
  expect(p.p.def.id).not.toBe(ID);
  expect(p.p.save.flags[RIGGER_FLOAT]).toBe(2);
  expect(p.p.save.flags[UPPER_PIER_NET]).toBeUndefined();
},65000);

test.each(['ru','tg','en'] as const)('native %s cord note and cues fit the font without false exits or knot directions',lang=>{
  const j=run(old(),'start',lang),words=RIGGER_WORDS[lang];
  const sign=j.p.ents.find((e):e is Sign=>e instanceof Sign)!;
  const expected=lang==='ru'?RIGGER_NOTE.text:lang==='tg'?RIGGER_NOTE.textTg:RIGGER_NOTE.textEn;
  expect([sign?.text,sign?.wall,sign?.dir]).toEqual([expected,true,null]);
  expect(sign.lines.every(l=>textWidth(l)<=170)).toBe(true);
  expect(sign.lines.length).toBeLessThanOrEqual(3);
  expect([expected,...Object.values(words)].flatMap(a=>[...a].filter(ch=>!hasGlyph(ch)))).toEqual([]);
  expect([expected,...Object.values(words)].join(' ')).not.toMatch(/налево|направо|\b(?:turn|go|pull|step|move) (?:left|right)\b|ба чап|ба рост|Overlook|Козырёк|Соябон/iu);
});
