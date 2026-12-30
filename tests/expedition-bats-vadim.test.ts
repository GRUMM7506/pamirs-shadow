import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input} from '../src/engine/input';
import {T,Tilemap} from '../src/engine/tilemap';
import type {Game} from '../src/game/game';
import {Npc,pickTalk} from '../src/game/entities/npcs';
import {NPCS,npcPlace} from '../src/game/lore';
import {Play} from '../src/game/play';
import {Player} from '../src/game/player';
import {lettersDelivered,questTalk} from '../src/game/quests';
import {deserialize,newSave,serialize} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import {vadimWestLinked,VADIM_WORDS} from '../src/story/expedition-vadim';
import {DialogModal} from '../src/ui/dialog';
import {VADIM_BATS,VADIM_SOMON} from '../src/world/bats-vadim';
import {FANN_TRAIL as F} from '../src/world/fann-trail';
import type {RoomDef} from '../src/world/room';
import {getRoom,putRoom} from '../src/world/world';
import {mask,TestHost} from './helpers';

const mode=vi.hoisted(()=>({expedition:true,atlas:false}));
vi.mock('../src/world/expedition-mode',()=>mode);
vi.mock('../src/ui/achievements',()=>({unlockAchievement:vi.fn(),checkAchievements:vi.fn()}));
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

const bats:RoomDef={id:'k_bats',zone:'caves',x:-21,y:12,w:6,h:2,footprint:['001111','111001'],rows:[]};
const somon:RoomDef={id:'c_teahouse',zone:'city',x:4,y:5,w:2,h:1,footprint:['11'],rows:[]};
function fixture(s=newSave(),lang:Lang='en',def=bats){
  const a=def.id==='k_bats'?VADIM_BATS:VADIM_SOMON;
  const player=new Player(),map=new Tilemap(180,34),host=new TestHost(map,s.abilities);
  for(let x=a.x-3;x<a.x+4;x++)map.set(x,a.y+1,T.SOLID);
  player.place(a.x*TILE+7-player.body.w/2,(a.y+1)*TILE-player.body.h);
  const saves:string[]=[];
  const state={
    save:s,def,player,game:{settings:{lang},input:host.input},input:host.input,rush:false,
    map,modal:null as DialogModal|null,questNote:null as null|{head:string;name:string},
    toastMsg:vi.fn(),ring:vi.fn(),parts:{burst:vi.fn()},heal:vi.fn(),
    autosave:()=>saves.push(serialize(s)),
  };
  const p=state as unknown as Play,npc=new Npc(p,a.x,a.y,'spelunker');
  function tick(bits=0){
    host.input.feed(bits);
    const modal=state.modal;
    if(!modal){player.update(host);npc.update(p);return;}
    modal.update(p);if(modal.done)state.modal=null;
  }
  const open=async ()=>{
    tick();tick(mask('up'));
    await vi.waitFor(()=>expect(state.modal).toBeInstanceOf(DialogModal));
    return state.modal!;
  };
  const step=()=>{
    for(let i=0;i<9;i++)tick();
    tick(mask('confirm'));tick();tick(mask('confirm'));tick();
  };
  const finish=()=>{
    const m=state.modal!;
    for(let i=0;i<12&&!m.done;i++)step();
    expect(m.done).toBe(true);
  };
  return {p,state,s,npc,tick,open,step,finish,saves};
}

test.each(['ru','tg','en'] as const)('native %s schema: acquired Light with no fuel is valid, refusal and interrupted lines do not accept',async lang=>{
  const j=fixture(newSave(),lang);
  const first=await j.open();
  expect(first.script[0]?.speakerName).toBe(VADIM_WORDS[lang].name);
  j.finish();
  expect(j.s.flags['talk:v1']).toBe(1);
  expect(j.s.flags[F.quest]).toBeUndefined();
  await j.open();j.finish();
  expect(j.s.flags['talk:v2']).toBe(1); // the older echo anecdote was not removed
  await j.open();j.finish();
  expect(j.s.flags[F.quest]).toBeUndefined();
  j.s.abilities.push('light');
  j.p.light=0;
  const offer=await j.open();
  expect(offer.script).toHaveLength(3);
  expect(offer.lines.every(lines=>lines.length<=4)).toBe(true);
  expect(vadimWestLinked()).toBe(true);
  const linked={ru:'сверяй её с тем',tg:'нишонаҳои рӯи санг',en:'check it against the marks'} as const;
  expect(offer.script.at(-1)?.text).toContain(linked[lang]);
  j.step();
  expect(j.s.flags['talk:q_fann_trail_start']).toBeUndefined();
  expect(j.s.flags[F.quest]).toBeUndefined();
  const old=deserialize(serialize(j.s));
  old.flags['talk:q_fann_trail_start']=1;
  const replay=fixture(old,lang);
  await replay.open();replay.step();replay.step();
  expect(replay.s.flags[F.quest]).toBeUndefined();
  replay.finish();
  expect(replay.s.flags[F.quest]).toBe(1);
  expect(replay.saves.map(deserialize).map(s=>s.flags[F.quest])).toEqual([1]);
  expect(replay.state.questNote?.name).toBe(VADIM_WORDS[lang].quest);
  expect(replay.s.coins).toBe(0);
  expect(pickTalk(replay.p,'spelunker').key).not.toBe('talk:q_fann_trail_start');
});

test('the carried letter pays +25 only on the closing line, whereas an archived delivered marker is never repaid',async()=>{
  const s=newSave();s.abilities.push('light');s.flags['qi:let_spelunker']=1;
  const j=fixture(s);
  expect(lettersDelivered(s)).toBe(0);
  const owned=await j.open();
  expect(owned.script[0]?.text).toContain('a letter from your mum');
  j.step();j.step();
  expect(s.coins).toBe(0);
  expect(lettersDelivered(s)).toBe(0);
  const interrupted=fixture(deserialize(serialize(s)));
  await interrupted.open();interrupted.finish();
  expect(interrupted.s.coins).toBe(25);
  expect(lettersDelivered(interrupted.s)).toBe(1);
  expect(interrupted.s.flags['qi:let_spelunker']).toBe(1);
  expect(pickTalk(interrupted.p,'spelunker').key).toBe('talk:q_fann_trail_start');
  const historical=newSave();historical.flags['qi:let_spelunker']=1;historical.flags['talk:q_let_spelunker']=1;
  historical.coins=0; // coins can have been spent; history, not balance proves delivery
  const replay=fixture(deserialize(serialize(historical)));
  expect(lettersDelivered(replay.s)).toBe(1);
  const next=await replay.open();
  expect(next.script[0]?.text).not.toContain('a letter from your mum');
  replay.finish();
  expect(replay.s.coins).toBe(0);
});

test('only canonical proof finishing conversation pays +65, even with a stale old opening marker',async()=>{
  const s=newSave();s.abilities.push('light');
  s.flags[F.quest]=1;s.flags['talk:q_fann_trail_done']=1;
  const j=fixture(s);
  expect(pickTalk(j.p,'spelunker').key).not.toBe('talk:q_fann_trail_done');
  s.flags[F.rope]=1;
  await j.open();j.step();j.step();
  expect(s.coins).toBe(0);
  expect(s.flags[F.quest]).toBe(1);
  j.finish();
  expect(s.flags[F.quest]).toBe(2);
  expect(s.coins).toBe(65);
  expect(j.saves.map(deserialize).map(saved=>saved.coins)).toEqual([65]);
  expect(pickTalk(j.p,'spelunker').key).not.toBe('talk:q_fann_trail_done');
});

test('real Somon spawn is reachable and prioritizes the authentic Dark line before pending letter or scheme',async()=>{
  const s=newSave();s.abilities.push('light');s.bosses.push('dark');s.flags['talk:v3']=1;s.flags['qi:let_spelunker']=1;
  const game={input:new Input(),settings:{shake:false,vibrate:false,lang:'en'}} as unknown as Game;
  const p=new Play(game,s,-1);
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{}});
  p.loadRoom('c_teahouse','save');
  const npcs=p.ents.filter((e):e is Npc=>e instanceof Npc&&e.id==='spelunker');
  expect(npcs).toHaveLength(1);
  expect([npcs[0]?.x,(npcs[0]?.y??0)+(npcs[0]?.h??0)]).toEqual([22*TILE,13*TILE]);
  expect([p.map.get(22,11),p.map.get(22,12),p.map.get(22,13)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  expect(npcPlace(s,'spelunker')).toEqual({room:'c_teahouse',x:19,y:14}); // unchanged Classic relocation data
  const j=fixture(s,'en',somon);
  expect(pickTalk(j.p,'spelunker').key).toBe('talk:v3');
  const song=await j.open();expect(song.script).toHaveLength(4);
  j.step();j.step();j.step();
  expect(s.flags['song:dark']).toBeUndefined();
  expect(s.coins).toBe(0);
  j.finish();
  expect(s.flags['song:dark']).toBe(1);
  expect(s.flags[F.quest]).toBeUndefined();
  expect(pickTalk(j.p,'spelunker').key).toBe('talk:q_let_spelunker');
  await j.open();j.finish();
  expect(pickTalk(j.p,'spelunker').key).toBe('talk:q_fann_trail_start');
});

test('Classic and an unrelated lookalike room retain the baseline dispatch rules',()=>{
  const s=newSave();s.abilities.push('light');s.flags['qi:let_spelunker']=1;
  const classic={...bats,x:-2,footprint:undefined};
  const j=fixture(s,'en',classic);
  expect(pickTalk(j.p,'spelunker').key).not.toBe('talk:q_let_spelunker');
  mode.expedition=false;
  try{
    const old=pickTalk(j.p,'spelunker');
    expect(old.key).toBe('talk:q_let_spelunker');
    expect(old.lines).toEqual(questTalk(s,'spelunker')!.lines);
    expect(old.commitOnFinish).toBeUndefined();
    s.flags['talk:q_let_spelunker']=1;s.abilities=[];
    expect(pickTalk(j.p,'spelunker').lines).toEqual(NPCS.spelunker!.talks[0]!.lines);
  }finally{mode.expedition=true;}
});


test('a physically sealed pre-link Bats wall keeps the historical closed-passage offer',()=>{
  const live=getRoom('k_bats')!;
  putRoom({...live,rows:live.rows.map(row=>'#'+row.slice(1))});
  try{
    expect(vadimWestLinked()).toBe(false);
    const s=newSave();s.abilities.push('light');
    const j=fixture(s);
    expect(pickTalk(j.p,'spelunker').lines.at(-1)?.[1]).toContain('Rock still seals the west passage.');
  }finally{putRoom(live);}
});
