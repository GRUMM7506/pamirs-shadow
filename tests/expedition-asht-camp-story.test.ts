import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {AshtWater} from '../src/game/entities/asht-water';
import {LambPen} from '../src/game/entities/flock';
import {Npc,pickTalk} from '../src/game/entities/npcs';
import type {Game} from '../src/game/game';
import {LAMB_IDS,NPCS} from '../src/game/lore';
import {Play} from '../src/game/play';
import {questState,questsForJournal,QUESTS} from '../src/game/quests';
import {deserialize,newSave,serialize} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import {ASHT_CAMP_WORDS,ashtCampLines} from '../src/story/expedition-asht-camp';
import {DialogModal} from '../src/ui/dialog';
import {ASHT_CAMP_LAYOUT} from '../src/world/asht-camp-route';
import {ASHT_WATER as A} from '../src/world/asht-water';
import {makeAshtCamp} from '../src/world/expedition-asht-camp';
import {putRoom} from '../src/world/world';
import {mask} from './helpers';

const mode=vi.hoisted(()=>({expedition:true,atlas:false}));
vi.mock('../src/world/expedition-mode',()=>mode);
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

function camp(s=newSave(),lang:Lang='en'){
  putRoom(makeAshtCamp(true));
  const input=new Input(),game={input,settings:{lang,shake:false,vibrate:false},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,s,-1),saved:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>saved.push(serialize(s)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom('a_camp','save');
  const ticks=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...keys));p.update();}};
  const step=()=>{ticks(12);ticks(1,'confirm');ticks(1);ticks(1,'confirm');ticks(1);};
  const umed=p.ents.filter((e):e is Npc=>e instanceof Npc&&e.id==='umed');
  const stand=(x:number,f:number)=>{
    p.player.place(x*TILE-p.player.body.w/2,f*TILE-p.player.body.h);
    ticks(3);
    expect([p.player.onGround,p.player.inWater,p.player.bottom/TILE]).toEqual([true,false,f]);
  };
  const walkToUmed=()=>{
    for(let n=0;p.player.cx/TILE>29.4&&n<140;n++)ticks(1,'left');
    ticks(4);
    expect(umed[0]?.near(p)).toBe(true);
  };
  const open=async()=>{
    ticks(1);ticks(1,'up');
    await vi.waitFor(()=>expect(p.modal).toBeInstanceOf(DialogModal));
    return p.modal as DialogModal;
  };
  return {s,p,saved,ticks,step,open,stand,walkToUmed,umed,toast:vi.spyOn(p,'toastMsg')};
}

test.each(['ru','tg','en'] as const)('native %s introduction waits for its last line and is replayable via Continue',async lang=>{
  const j=camp(newSave(),lang);
  expect(j.umed.map(e=>[e.x/TILE,(e.y+e.h)/TILE])).toEqual([[28,11]]);
  j.walkToUmed();
  const dialog=await j.open();
  expect(dialog.script.map(l=>[l.who,l.text])).toEqual(ashtCampLines('first',lang));
  expect(dialog.script.map(l=>l.speakerName)).toEqual([ASHT_CAMP_WORDS[lang].name,ASHT_CAMP_WORDS[lang].hero,ASHT_CAMP_WORDS[lang].name]);
  j.step();j.step();
  expect([j.s.flags['talk:u1'],j.s.flags[A.quest],j.s.coins]).toEqual([undefined,undefined,0]);
  const replay=camp(deserialize(serialize(j.s)),lang);
  replay.walkToUmed();await replay.open();
  replay.step();replay.step();replay.step();
  expect(replay.s.flags['talk:u1']).toBe(1);
  expect(deserialize(replay.saved.at(-1)!).flags['talk:u1']).toBe(1);
  replay.s.abilities.push('swim');
  expect(pickTalk(replay.p,'umed')).toMatchObject({lines:ashtCampLines('rest',lang),key:null});
  expect(replay.s.flags[A.quest]).toBeUndefined();
});

test('only the completed legacy flock dialogue grants one canonical heart, including an aborted old talk marker',async()=>{
  const s=newSave();s.flags['talk:u1']=1;s.flags['talk:u3']=1;
  for(const id of LAMB_IDS.slice(0,-1))s.flags['lamb:'+id]=1;
  s.flags['lamb:fold']=-1;
  const partial=camp(s);
  expect(pickTalk(partial.p,'umed').gift).toBeUndefined();
  s.flags['lamb:fold']=1;
  partial.walkToUmed();
  await partial.open();partial.step();
  expect([s.maxHp,s.flags['lambs:reward']]).toEqual([5,undefined]);
  const replay=camp(deserialize(serialize(s)));
  replay.walkToUmed();await replay.open();
  replay.step();replay.step();
  expect([replay.s.maxHp,replay.s.flags['lambs:reward'],replay.s.coins,replay.s.flags[A.quest]]).toEqual([6,1,0,undefined]);
  const done=camp(deserialize(replay.saved.at(-1)!));
  expect(pickTalk(done.p,'umed').gift).toBeUndefined();
  expect(done.s.maxHp).toBe(6);
});

test('positive old valve proof never pays on inspection and +45 ends only on the fourth line once',async()=>{
  const s=newSave();s.coins=9;s.flags[A.quest]=1;s.flags[A.pin]=1;s.flags[A.flowing]=1;s.flags['talk:u1']=1;s.flags['lamb:trail']=1;
  s.flags['talk:q_asht_water_done']=1; // an older build recorded a dialogue opening
  const j=camp(s,'tg');
  const trough=j.p.ents.find((e):e is AshtWater=>e instanceof AshtWater&&e.part==='trough');
  const pen=j.p.ents.find(e=>e instanceof LambPen);
  expect([(trough?.x??0)/TILE,(pen?.x??0)/TILE]).toEqual([ASHT_CAMP_LAYOUT.trough[0],ASHT_CAMP_LAYOUT.pen[0]]);
  j.stand(14.5,11);j.ticks(1,'up');
  expect(j.toast).not.toHaveBeenCalledWith(ASHT_CAMP_WORDS.tg.wet,expect.any(String));
  j.stand(14.5,20);j.ticks(1,'up');
  expect(Reflect.get(pen!,'watering')).toBeGreaterThan(0);
  expect(Reflect.get(pen!,'n')).toBe(1);
  expect(j.toast).toHaveBeenLastCalledWith(ASHT_CAMP_WORDS.tg.wet,expect.any(String));
  expect([s.flags[A.quest],s.coins]).toEqual([1,9]);
  const talk=camp(s,'tg');talk.walkToUmed();await talk.open();talk.step();talk.step();talk.step();
  expect([s.flags[A.quest],s.coins]).toEqual([1,9]);
  talk.step();
  expect([s.flags[A.quest],s.coins]).toEqual([2,54]);
  expect(talk.toast).toHaveBeenCalledWith(ASHT_CAMP_WORDS.tg.coins,expect.any(String));
  const done=camp(deserialize(talk.saved.at(-1)!),'tg');
  expect(pickTalk(done.p,'umed')).toMatchObject({key:null,lines:ashtCampLines('settled','tg')});
  expect(done.s.coins).toBe(54);
});

test('grounded dry read, pen and journal respect positive proof, discovery, and existing Classic',()=>{
  const s=newSave();s.flags[A.flowing]=-1;s.flags[A.quest]=1;
  const j=camp(s);
  const unvisited=deserialize(serialize(s));unvisited.visited=[];
  const q=questsForJournal().find(q=>q.id==='asht_water')!;
  expect(questState(unvisited,q)).toBe('unknown');
  expect(questState(s,q)).toBe('active');
  expect(q.hint(s)).not.toMatch(/Оқсукон|Oqsukon/);
  j.stand(14.5,20);j.ticks(1,'up');
  expect(j.toast).toHaveBeenLastCalledWith(ASHT_CAMP_WORDS.en.dry,expect.any(String));
  expect([s.coins,s.flags[A.quest],s.flags[A.flowing]]).toEqual([0,1,-1]);
  try{
    mode.expedition=false;
    s.flags[A.quest]=0;
    expect(pickTalk(j.p,'umed').lines).toBe(NPCS.umed!.talks[0]!.lines);
    expect(questsForJournal()).toBe(QUESTS);
  }finally{mode.expedition=true;}
});
