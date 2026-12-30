import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {CoinCache,Sign} from '../src/game/entities/items';
import {gateOpen} from '../src/game/entities/mech';
import {Workshop} from '../src/game/entities/sharif';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import {hasGlyph,textWidth} from '../src/gfx/font';
import {sillCheckpoint,sillCheckpointReady} from '../src/story/expedition-watermark-checkpoint';
import {SILL_BOBO_NOTE,SILL_ECHO_WORDS,SILL_LEDGER_NOTE,WATERMARK_COINS,WATERMARK_FLAG,WATERMARK_PURSE,watermarkOpened} from '../src/story/expedition-watermark';
import {makeSill} from '../src/world/expedition-sill';
import {GALLERY_LAYOUT} from '../src/world/expedition-gallery';
import {SOGD_PUBLIC} from '../src/world/sogd-evacuation';
import {SILL_LAYOUT as S} from '../src/world/sill-route';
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

const ID='k_sill_01',ARCH='k_sharif_arch',GALLERY='k_fann_gallery',LIFT='k_resonance_01';
const rooms=()=>({sill:getRoom(ID)!,arch:getRoom(ARCH)!,gallery:getRoom(GALLERY)!,lift:getRoom(LIFT)!});
type Save=ReturnType<typeof newSave>;
function run(s:Save,start:'save'|'start'|[number,number]='save',lang:'ru'|'tg'|'en'='en'){
  const input=new Input(),game={input,settings:{lang,shake:false,vibrate:false},setScene:vi.fn(),fadeTo:(_n:number,f:()=>void)=>f()} as unknown as Game;
  const p=new Play(game,s,-1),saved:Save[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},hintOnce:()=>{},autosave:()=>saved.push(deserialize(serialize(s)))});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(ID,typeof start==='string'?start:{x:start[0]*TILE-p.player.body.w/2,y:start[1]*TILE-p.player.body.h});
  const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...keys));p.update();}};
  const cache=()=>p.ents.find((e):e is CoinCache=>e instanceof CoinCache&&e.key===WATERMARK_PURSE);
  return {p,saved,tick,cache};
}
function old(abilities:Save['abilities']=['dash','double']):Save{
  const s=newSave();s.room=s.saveId=ID;s.abilities=abilities;s.coins=40;return s;
}
const setMark=(s:Save,value:unknown)=>Object.assign(s.flags,{[WATERMARK_FLAG]:value});

test('archive mark uses strict positive numeric or genuine boolean proof and does not confuse Gallery echo',()=>{
  for(const bad of [undefined,null,'1','true',NaN,Infinity,-2,0,false]){
    const s=old();setMark(s,bad);s.flags.gallery_read=1;s.flags.fann_echo_addressed=1;
    expect(watermarkOpened(s.flags)).toBe(false);
  }
  for(const good of [1,2,true])expect(watermarkOpened(setMark(old(),good))).toBe(true);
  const {gallery}=rooms();
  expect(gallery.ents?.filter(e=>e.type==='galleryEcho').map(e=>[e.role,e.x,e.y])).toEqual([
    ['caller',...GALLERY_LAYOUT.caller],['keeper',...GALLERY_LAYOUT.keeper],['traveler',...GALLERY_LAYOUT.traveler],
  ]);
  expect(gallery.ents?.some(e=>e.flag===WATERMARK_FLAG||e.key===WATERMARK_PURSE)).toBe(false);
});

test('known visit, true mark and exact old collected key are alternative history, never a missing ability',()=>{
  const {sill,arch,gallery}=rooms();
  for(const proof of ['visit','mark','purse'] as const){
    const s=old();
    if(proof==='visit')s.visited=[ID];
    else if(proof==='mark')setMark(s,true);
    else s.collected=[WATERMARK_PURSE];
    for(const kit of [['dash','double'],['light','double']] as Save['abilities'][]){
      s.abilities=kit;expect(sillCheckpointReady(s,sill,arch,gallery)).toBe(true);
    }
    for(const kit of [[],['double'],['dash'],['light'],['dash','light']] as Save['abilities'][]){
      s.abilities=kit;expect(sillCheckpointReady(s,sill,arch,gallery)).toBe(false);
    }
    s.abilities=['double','light','dash'];
    expect(sillCheckpointReady(s,makeSill(false,false),arch,gallery)).toBe(false);
    const [x,y]=S.start,rows=[...sill.rows],row=rows[y+1]!;
    rows[y+1]=row.slice(0,x)+'.'+row.slice(x+1);
    expect(sillCheckpointReady(s,{...sill,rows},arch,gallery)).toBe(false);
  }
  const raw=old(['double','light','dash']);
  raw.collected=['coins:k_sill_01:27,31'];setMark(raw,'1');
  expect(sillCheckpointReady(raw,sill,arch,gallery)).toBe(false);
});

test('normal Continue honors the dry inherited anchor and satisfies the source-specific fallback without rewriting receipts',()=>{
  const accepted=old(['light','double']);setMark(accepted,true);
  const j=run(deserialize(serialize(accepted)));j.tick(24);
  expect([j.p.def.id,j.p.player.cx/TILE,j.p.player.bottom/TILE,j.p.player.onGround,j.p.hp]).toEqual([ID,3.5,11,true,5]);
  expect(j.p.ents.some(e=>e instanceof Workshop)).toBe(false);
  expect([j.p.save.flags,j.p.save.coins,j.p.save.collected,j.saved.length]).toEqual([accepted.flags,40,[],0]);
  const {sill,arch,gallery,lift}=rooms(),oldGallery=old(['double']);
  oldGallery.flags[SOGD_PUBLIC]=1;oldGallery.visited=[GALLERY];oldGallery.collected=[WATERMARK_PURSE];
  expect(sillCheckpoint(oldGallery,sill,arch,gallery,lift)).toBe(GALLERY);
  const galleryContinue=run(deserialize(serialize(oldGallery)));galleryContinue.tick(12);
  expect([galleryContinue.p.def.id,galleryContinue.p.save.collected,galleryContinue.p.save.coins]).toEqual([GALLERY,[WATERMARK_PURSE],40]);
  const earlierTea=old([]);earlierTea.saveId=ARCH;earlierTea.visited=[ARCH];setMark(earlierTea,-1);
  expect(sillCheckpoint(earlierTea,sill,arch,gallery,lift)).toBe(ARCH);
  const teaContinue=run(deserialize(serialize(earlierTea)));teaContinue.tick(10);
  expect([teaContinue.p.def.id,teaContinue.p.player.bottom/TILE,teaContinue.p.save.flags[WATERMARK_FLAG]]).toEqual([ARCH,15,-1]);
},25000);

test('relocated purse keeps +32 and its old key once, independent of native unlock, without glowing or accepting a hit from outside',()=>{
  const s=old();s.visited=[ID];setMark(s,2);
  const outside=run(s),c=outside.cache()!;
  expect([c.amount,c.key,c.cx/TILE,c.purse]).toEqual([WATERMARK_COINS,WATERMARK_PURSE,S.cache[0]+.5,true]);
  expect(c.onHit(outside.p)).toBe(false);
  const add=vi.spyOn(outside.p.lightLayer,'add');
  c.lights(outside.p);expect(add).not.toHaveBeenCalled();
  expect([s.coins,s.collected,s.flags[WATERMARK_FLAG]]).toEqual([40,[],2]);
  const visit=run(s,[26.25,32]);visit.tick(28,'right');
  expect([s.coins,s.collected,s.flags[WATERMARK_FLAG]]).toEqual([72,[WATERMARK_PURSE],2]);
  expect(visit.saved).toHaveLength(1);
  const saved=deserialize(serialize(visit.saved[0]!));Reflect.deleteProperty(saved.flags,WATERMARK_FLAG);
  const reopened=run(saved,[26.25,32]);reopened.tick(28,'right');
  expect([reopened.cache(),saved.coins,saved.collected,watermarkOpened(saved.flags)]).toEqual([undefined,72,[WATERMARK_PURSE],false]);
  const raw=old();setMark(raw,'1');
  const blocked=run(raw,[26.25,32]);blocked.tick(20,'right');
  expect([gateOpen(blocked.p,WATERMARK_FLAG),raw.coins,raw.collected]).toEqual([false,40,[]]);
},25000);

test.each(['ru','tg','en'] as const)('the %s notes render through native signs without giving the material order',lang=>{
  const j=run(old(),'start',lang);
  const localized=(note:typeof SILL_BOBO_NOTE|typeof SILL_LEDGER_NOTE)=>lang==='ru'?note.text:lang==='tg'?note.textTg:note.textEn;
  const signs=j.p.ents.filter((e):e is Sign=>e instanceof Sign);
  expect(signs.map(s=>[s.text,s.wall,s.dir])).toEqual([[localized(SILL_LEDGER_NOTE),true,null],[localized(SILL_BOBO_NOTE),true,null]]);
  const words=SILL_ECHO_WORDS[lang];
  expect(new Set(words.materials).size).toBe(3);
  for(const word of words.materials)expect(signs[0]?.text).not.toContain(word);
  const strings=[...signs.map(s=>s.text),...words.materials,words.strike,words.retry,words.open];
  expect(strings.flatMap(s=>[...s].filter(ch=>!hasGlyph(ch)))).toEqual([]);
  expect(signs.every(s=>s.lines.length<=3&&s.lines.every(line=>textWidth(line)<=170))).toBe(true);
});
