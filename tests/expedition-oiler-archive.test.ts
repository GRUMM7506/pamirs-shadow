import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {CoinCache,SavePoint,Sign} from '../src/game/entities/items';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import {hasGlyph,textWidth} from '../src/gfx/font';
import {OILER_NOTE,OILER_REPAIR,OILER_WORDS,oilerRepaired} from '../src/story/expedition-oiler';
import {oilerCheckpointReady,oilerLinked} from '../src/story/expedition-oiler-checkpoint';
import {makeFannSaltLift} from '../src/world/expedition-fann-salt-lift';
import {makeOiler} from '../src/world/expedition-oiler';
import {FANN_SALT_LIFT_BRAKE as BRAKE,saltLiftCheckpoint} from '../src/world/fann-salt-lift';
import {OILER_LAYOUT as O,OILER_ROOM as ID} from '../src/world/oiler-route';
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

const LIFT='k_lift';
const live=()=>({lift:getRoom(LIFT)!,oiler:getRoom(ID)!});
type Save=ReturnType<typeof newSave>;
function old():Save{
  const s=newSave();s.room=s.saveId=ID;s.coins=61;
  s.flags={'sogd_public:open':1,fann_echo_addressed:1,'boss:dark':1};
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

test('a valid old room needs the real open pair, safe f16 seat, main credentials and an actually callable upper cage',()=>{
  const s=old(),{lift,oiler}=live();
  expect(oilerLinked(lift,oiler)).toBe(true);
  expect(oilerLinked(makeFannSaltLift(true,false),oiler)).toBe(false);
  expect(oilerLinked(lift,makeOiler(false))).toBe(false);
  s.flags[BRAKE]=1;
  expect(oilerCheckpointReady(s,oiler,lift)).toBe(false);
  s.visited=[ID];
  expect(oilerCheckpointReady(s,oiler,lift)).toBe(true);
  const [cx,cy]=O.returnCall;
  const noCall={...lift,ents:lift.ents?.filter(e=>!(e.type==='fannSaltCall'&&e.x===cx&&e.y===cy))};
  expect(oilerLinked(noCall,oiler)).toBe(true);
  expect(oilerCheckpointReady(s,oiler,noCall)).toBe(false);
  const [x,y]=O.start,rows=[...oiler.rows],row=rows[y+1]!;
  rows[y+1]=row.slice(0,x)+'.'+row.slice(x+1);
  expect(oilerCheckpointReady(s,{...oiler,rows},lift)).toBe(false);
  const [l,r,f]=O.lift.lift,inward=[...lift.rows];
  expect(lift.rows[f-1]!.slice(l,r+1)).toBe('='.repeat(r-l+1));
  inward[f-1]=inward[f-1]!.slice(0,l)+'#'+inward[f-1]!.slice(l+1);
  expect(oilerLinked({...lift,rows:inward},oiler)).toBe(false);
  s.abilities=['double'];expect(oilerCheckpointReady(s,oiler,lift)).toBe(false);
});

test('Oiler repair and existing brake are strict independent receipts',()=>{
  const s=old(),{lift,oiler}=live();
  for(const value of [null,undefined,false,0,-1,'1',NaN,Infinity]){
    Object.assign(s.flags,{[OILER_REPAIR]:value});
    s.flags[BRAKE]=1;
    expect(oilerRepaired(s.flags)).toBe(false);
    expect(oilerCheckpointReady(s,oiler,lift)).toBe(false);
  }
  Object.assign(s.flags,{[OILER_REPAIR]:true});
  expect(oilerRepaired(s.flags)).toBe(true);
  for(const value of [-1,0,'1',Infinity]){
    Object.assign(s.flags,{[BRAKE]:value});
    expect(oilerCheckpointReady(s,oiler,lift)).toBe(false);
  }
  s.flags[BRAKE]=1;
  expect(oilerCheckpointReady(s,oiler,lift)).toBe(true);
});

test('native Continue restores a real old repair to dry machinery without replay; malformed upper archives use original lower return',()=>{
  const s=old();s.flags[OILER_REPAIR]=2;s.flags[BRAKE]=1;
  const j=run(deserialize(serialize(s)));j.tick(14);
  expect([j.p.def.id,j.p.player.cx/TILE,j.p.player.bottom/TILE,j.p.player.onGround,j.p.hp]).toEqual([ID,19.5,16,true,5]);
  expect([j.p.save.flags,j.p.save.coins,j.p.save.collected,j.saved.length]).toEqual([s.flags,61,s.collected,0]);
  expect(j.p.ents.some(e=>e instanceof CoinCache||e instanceof SavePoint)).toBe(false);
  expect(j.p.toast?.text).not.toBe(OILER_WORDS.en.returnClack);
  const blocked=old();blocked.visited=[ID];blocked.flags[OILER_REPAIR]=1;blocked.flags[BRAKE]=-1;
  const k=run(deserialize(serialize(blocked)));k.tick(14);
  expect([k.p.def.id,k.p.player.bottom/TILE,k.p.save.room,k.p.save.saveId]).toEqual([LIFT,166,LIFT,LIFT]);
  expect([k.p.save.flags,k.p.save.coins,k.p.save.collected,k.saved.length]).toEqual([blocked.flags,61,blocked.collected,1]);
  expect(k.p.toast?.text).not.toBe(OILER_WORDS.en.returnClack);
  const bare=old();bare.flags={};bare.bosses=[];bare.abilities=[];
  expect(saltLiftCheckpoint(bare)).toBe('r_sogd_names');
  const normalFallback=run(deserialize(serialize(bare)),'save','en',LIFT);
  const z=run(bare);z.tick(12);normalFallback.tick(12);
  // Both use the existing full progression check after the Hall-of-Names candidate.
  expect([z.p.def.id,z.p.player.bottom,normalFallback.p.def.id,normalFallback.p.player.bottom])
    .toEqual(['l_cave',normalFallback.p.player.bottom,'l_cave',normalFallback.p.player.bottom]);
  expect(z.p.save.visited).not.toContain(ID);
  expect([z.p.save.flags,z.p.save.coins,z.p.save.collected]).toEqual([{},61,['preserved:old']]);
},60000);

test.each(['ru','tg','en'] as const)('native %s note and repair cues fit the font without directions or a future route',lang=>{
  const j=run(old(),'start',lang),w=OILER_WORDS[lang];
  const sign=j.p.ents.find((e):e is Sign=>e instanceof Sign)!;
  const expected=lang==='ru'?OILER_NOTE.text:lang==='tg'?OILER_NOTE.textTg:OILER_NOTE.textEn;
  expect([sign?.text,sign?.wall,sign?.dir]).toEqual([expected,true,null]);
  expect(sign.lines.every(l=>textWidth(l)<=170)).toBe(true);
  expect(sign.lines.length).toBeLessThanOrEqual(3);
  expect([expected,...Object.values(w)].flatMap(a=>[...a].filter(ch=>!hasGlyph(ch)))).toEqual([]);
  expect([expected,...Object.values(w)].join(' ')).not.toMatch(/налево|направо|\bleft\b|\bright\b|ба чап|ба рост/iu);
});
