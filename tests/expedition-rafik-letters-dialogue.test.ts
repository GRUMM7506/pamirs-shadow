import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {Npc,pickTalk} from '../src/game/entities/npcs';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {lettersDelivered} from '../src/game/quests';
import {DialogModal} from '../src/ui/dialog';
import type {Lang} from '../src/game/settings';
import {RAFIK_ENVELOPE_IDS,letterReceipt,letterPossession,LETTERS_QUEST,LETTERS_REPORT,LETTERS_OFFER} from '../src/story/expedition-rafik-letters';
import {deserialize,newSave,serialize} from '../src/game/save';
import {mask} from './helpers';

const mode=vi.hoisted(()=>({expedition:true,atlas:false}));
vi.mock('../src/world/expedition-mode',()=>mode);
vi.mock('../src/ui/achievements',()=>({unlockAchievement:vi.fn(),checkAchievements:vi.fn()}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object});
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
  (globalThis as {ImageData?:unknown}).ImageData??=class {
    readonly data:Uint8ClampedArray;
    constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}
  };
});

function walker(room:string,x:number,floor:number,s=newSave(),lang:Lang='en'){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,s,-1),stored:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>stored.push(serialize(s)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(room,{x:x*TILE-p.player.body.w/2,y:floor*TILE-p.player.body.h});
  function ticks(n:number,...actions:Action[]){for(let i=0;i<n;i++){input.feed(mask(...actions));p.update();}}
  const npc=(id:string)=>p.ents.filter((e):e is Npc=>e instanceof Npc&&e.id===id);
  const xAt=()=>p.player.cx/TILE,foot=()=>p.player.bottom/TILE;
  async function open(id:string){
    expect(npc(id)).toHaveLength(1);ticks(3);
    expect(npc(id)[0]!.near(p)).toBe(true);
    ticks(1,'up');
    await vi.waitFor(()=>expect(p.modal).toBeInstanceOf(DialogModal));
    return p.modal as DialogModal;
  }
  function step(){ticks(12);ticks(1,'confirm');ticks(1);ticks(1,'confirm');ticks(1);}
  function finish(){for(let i=0;i<30&&p.modal;i++)step();expect(p.modal).toBeNull();}
  return {p,s,stored,ticks,npc,xAt,foot,open,step,finish};
}

const cases=[
  {id:'kampir',room:'l_village',x:62.5,f:11,bosses:[],flags:{'talk:k1':1}},
  {id:'baliqchi',room:'v_camp',x:20.5,f:30,bosses:[],flags:{'talk:f1':1,'talk:expedition:float':1}},
  {id:'baliqchi',room:'l_pier',x:80.5,f:11,bosses:['serpent','dev','nahang'],flags:{v_float_delivered:1,'talk:f2':1,'talk:f3':1}},
  {id:'sogdian',room:'r_market',x:9.5,f:28,bosses:['serpent','dev','nahang','bronze'],flags:{'talk:s1':1,'talk:s2':1,'talk:s3':1,'song:fire':1}},
  {id:'bolo',room:'p_camp',x:26.5,f:38,bosses:['serpent','dev','nahang','bronze','dark'],flags:{'talk:z1':1,'talk:z2':1,'talk:z3':1}},
  {id:'astronom',room:'p_star',x:56.5,f:42,bosses:['serpent','dev','nahang','bronze','dark','leopard'],
    flags:{'talk:o1':1,'talk:o2':1,'talk:o3':1,'song:stars':1,'q:observatory':2}},
] as const;
for(const spec of cases){
  test('restored letter to '+spec.id+' at '+spec.room+' • real NPC/input, final line only, valid history no duplicate',async()=>{
    const s=newSave();s.coins=41;s.bosses=[...spec.bosses];Object.assign(s.flags,spec.flags);
    s.flags[LETTERS_QUEST]=1;s.flags[letterPossession(spec.id)]=1;
    const j=walker(spec.room,spec.x,spec.f,s,'tg');
    expect(pickTalk(j.p,spec.id)).toMatchObject({key:letterReceipt(spec.id),gift:{coins:25},commitOnFinish:true});
    const first=await j.open(spec.id);
    expect(first.script).toHaveLength(3);
    j.step();
    expect(s.flags[letterReceipt(spec.id)]).toBeUndefined();expect(s.coins).toBe(41);
    // Interrupted ordinary session, from the same checkpoint/legitimate saved state.
    const resumed=walker(spec.room,spec.x,spec.f,deserialize(serialize(s)),'en');
    const second=await resumed.open(spec.id);
    expect(second.script).toHaveLength(3);resumed.finish();
    expect(resumed.s.flags[letterReceipt(spec.id)]).toBe(1);
    expect(resumed.s.coins).toBe(66);expect(lettersDelivered(resumed.s)).toBe(1);
    expect(deserialize(resumed.stored.at(-1)!).flags[letterReceipt(spec.id)]).toBe(1);
    expect(pickTalk(resumed.p,spec.id).key).not.toBe(letterReceipt(spec.id));
    const old=deserialize(serialize(resumed.s));Reflect.deleteProperty(old.flags,letterPossession(spec.id));
    const archived=walker(spec.room,spec.x,spec.f,old,'ru');
    expect(pickTalk(archived.p,spec.id).key).not.toBe(letterReceipt(spec.id));
    expect(archived.s.coins).toBe(66);
    // Missing/wrong item and malformed historic receipt cannot select the reward.
    const invalid=newSave();invalid.bosses=[...spec.bosses];Object.assign(invalid.flags,spec.flags);
    invalid.flags[letterPossession('bobo')]=1;
    const wrong=walker(spec.room,spec.x,spec.f,invalid);
    expect(pickTalk(wrong.p,spec.id).key).not.toBe(letterReceipt(spec.id));
    invalid.flags[letterPossession(spec.id)]=1;
    (invalid.flags as Record<string,unknown>)[letterReceipt(spec.id)]='1';
    expect(pickTalk(wrong.p,spec.id).key).not.toBe(letterReceipt(spec.id));
  });
}

test('Rafik actual first-city offer after adapted intro, not before; interrupted offer has no acceptance',async()=>{
  const s=newSave();s.flags.c_dispatch_done=1;
  const j=walker('c_bazaar',8.5,11,s);
  expect(pickTalk(j.p,'rafik').key).toBe('talk:expedition:restored');
  await j.open('rafik');j.finish();
  expect(pickTalk(j.p,'rafik')).toMatchObject({key:LETTERS_OFFER,commitOnFinish:true,gift:{quest:'letters'}});
  await j.open('rafik');j.step();
  expect(s.flags[LETTERS_QUEST]).toBeUndefined();
  const resumed=walker('c_bazaar',8.5,11,deserialize(serialize(s)));
  await resumed.open('rafik');resumed.finish();
  expect(resumed.s.flags[LETTERS_QUEST]).toBe(1);
  expect(resumed.s.flags[LETTERS_OFFER]).toBe(1);
});

test('Rafik original +1 heart once at legal Hisor stop: seven not enough, all eight, interruption and Continue',async()=>{
  const s=newSave();s.coins=41; s.bosses=['serpent','dev','nahang','bronze','dark','leopard'];s.abilities=['dash','pogo','swim','double','wall','light','hook'];
  Object.assign(s.flags,{'talk:r5':1,'talk:r6':1,[LETTERS_QUEST]:1});
  // Model old legally delivered envelopes. This test isolates final dialogue;
  // full eight-item itinerary is a separate end-to-end requirement.
  for(const id of RAFIK_ENVELOPE_IDS.slice(0,-1))s.flags[letterReceipt(id)]=1;
  const j=walker('h_gate',27.5,15,s);
  expect(pickTalk(j.p,'rafik').key).not.toBe(LETTERS_REPORT);
  s.flags[letterReceipt('astronom')]=1;
  // Original native late dialogue has priority; consume any genuine remaining exchange.
  for(let i=0;i<6&&pickTalk(j.p,'rafik').key!==LETTERS_REPORT;i++){await j.open('rafik');j.finish();}
  expect(pickTalk(j.p,'rafik')).toMatchObject({key:LETTERS_REPORT,commitOnFinish:true,gift:{heart:true,done:'letters'}});
  const hp=s.maxHp;await j.open('rafik');j.step();
  expect(s.maxHp).toBe(hp);expect(s.flags[LETTERS_QUEST]).toBe(1);
  const re=walker('h_gate',27.5,15,deserialize(serialize(s)),'en');
  await re.open('rafik');re.finish();
  expect(re.s.maxHp).toBe(hp+1);expect(re.s.coins).toBe(41);expect(re.s.flags[LETTERS_QUEST]).toBe(2);
  const settled=walker('h_gate',27.5,15,deserialize(re.stored.at(-1)!));
  expect(pickTalk(settled.p,'rafik').key).not.toBe(LETTERS_REPORT);
  expect(settled.s.maxHp).toBe(hp+1);
});

test.each([
  ['bread','kampir','l_village',62.5,11,'k2','k3','Share as you share bread'],
  ['fire','sogdian','r_market',9.5,28,'s2','s3','answer for its light'],
  ['wind','chopon','p_kishlak',21.5,8,'h1','h3','night runs long'],
  ['stars','astronom','p_star',56.5,42,'o1','o3','names beside you'],
] as const)('incomplete old receipt song:%s needs the actual canonical singer and a completed dialogue',async(verse,id,room,x,floor,prior,heard,words)=>{
  const s=newSave();s.abilities=['dash','pogo','swim','double','wall','light','hook'];
  s.bosses=['serpent','dev','nahang','bronze','dark','leopard','shadow'];s.coins=42;
  s.flags['talk:'+prior]=1;
  s.flags['talk:'+heard]=1;s.flags['q:observatory']=2;
  // Old unrelated gifts were already collected; this isolates the missing song.
  s.flags['talk:s4']=1;s.flags['talk:o2']=1;
  const all=['water','bread','fire','dark','wind','stars','last'];
  for(const line of all)if(line!==verse)s.flags['song:'+line]=1;
  const hp=s.maxHp;
  const first=walker(room,x,floor,s,'en');
  const modal=await first.open(id);
  expect(modal.script.map(l=>l.text).join(' ')).toContain(words);
  expect(s.flags['song:'+verse]).toBeUndefined();expect(s.maxHp).toBe(hp);
  const again=walker(room,x,floor,deserialize(serialize(s)),'en');
  await again.open(id);again.finish();
  expect(again.s.flags['song:'+verse]).toBe(1);expect(again.s.flags['song:all']).toBe(1);expect(again.s.maxHp).toBe(hp+1);
  const later=walker(room,x,floor,deserialize(serialize(again.s)),'en');
  expect(pickTalk(later.p,id).gift?.song).not.toBe(verse);
  await later.open(id);later.finish();expect(later.s.maxHp).toBe(hp+1);
  expect(later.s.coins).toBe(42);
});
