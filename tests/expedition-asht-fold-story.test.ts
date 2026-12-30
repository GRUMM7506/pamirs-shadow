import {expect,test,vi} from 'vitest';
import {TILE,UI_W} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {Khurshed,KhurshedNpc} from '../src/game/entities/bosses3';
import {Lamb} from '../src/game/entities/flock';
import {Upgrade} from '../src/game/entities/items';
import {Gate} from '../src/game/entities/mech';
import {Npc,pickTalk} from '../src/game/entities/npcs';
import type {Game} from '../src/game/game';
import {NPCS} from '../src/game/lore';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import {hasGlyph,textWidth,wrapText} from '../src/gfx/font';
import {ashtCampLines} from '../src/story/expedition-asht-camp';
import {ASHT_BROTHER_ANSWERED as ANSWER,ASHT_BROTHER_INVITED as INVITE,ASHT_BROTHER_INVITE_TALK as INVITE_TALK,ASHT_BROTHER_REPLY_TALK as REPLY_TALK,ASHT_FOLD_CHALLENGE,ashtFoldLines} from '../src/story/expedition-asht-fold';
import {DialogModal} from '../src/ui/dialog';
import {ASHT_FOLD_HEART as HEART,ASHT_FOLD_LAMB as LAMB,ASHT_FOLD_LAYOUT as L} from '../src/world/asht-fold-route';
import {ASHT_WATER as A} from '../src/world/asht-water';
import {CLIFF} from '../src/world/varzob-cliff';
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
function walker(s=newSave(),room='a_fold',lang:Lang='en',entry:'start'|'save'='start'){
  const input=new Input(),game={input,settings:{lang,shake:false,vibrate:false},fadeTo:(_f:number,cb:()=>void)=>cb(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,s,-1),saved:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>saved.push(serialize(s)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(room,entry);
  const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...keys));p.update();}};
  const place=(x:number,foot:number)=>{
    p.player.body.vx=p.player.body.vy=0;
    p.player.place(x*TILE-p.player.body.w/2,foot*TILE-p.player.body.h);
    tick(3);
    expect([p.player.onGround,p.player.bottom/TILE]).toEqual([true,foot]);
  };
  const status=()=>JSON.stringify([p.def.id,p.player.cx/TILE,p.player.bottom/TILE,p.hp,s.flags,s.collected]);
  const until=(done:()=>boolean,n:number,...keys:Action[])=>{
    for(let i=0;i<n&&!done();i++)tick(1,...keys);
    expect(done(),status()).toBe(true);
  };
  const open=async()=>{
    tick(1);tick(1,'up');
    await vi.waitFor(()=>expect(p.modal).toBeInstanceOf(DialogModal));
    return p.modal as DialogModal;
  };
  const step=()=>{tick(12);tick(1,'confirm');tick(1);tick(1,'confirm');tick(1);};
  const actors=()=>p.ents.filter((e):e is KhurshedNpc=>e instanceof KhurshedNpc);
  return {s,p,saved,tick,place,until,open,step,actors,status};
}
function legacyWon(){
  const s=newSave();s.bosses=['khurshed'];s.flags['boss:khurshed']=-1;return s;
}

test.each(['ru','tg','en'] as const)('%s authored challenge is shown only at a grounded voluntary crossing and is not a modal or receipt',lang=>{
  const j=walker(newSave(),'a_fold',lang);
  const b=j.p.ents.find((e):e is Khurshed=>e instanceof Khurshed)!;
  j.place(L.wake+1,L.lane[2]);j.tick(20);
  expect([b.awake,j.p.bossIntro,j.p.lockedDoors,j.p.modal]).toEqual([false,null,false,null]);
  j.until(()=>b.awake,40,'left');
  expect(j.p.player.onGround).toBe(true);
  expect(j.p.bossIntro?.sub).toBe(ASHT_FOLD_CHALLENGE[lang]);
  expect(j.p.bossActive).toBe(b);
  expect(j.p.modal).toBeNull();
  expect(j.s.flags['boss:khurshed']).toBeUndefined();
  expect(j.s.flags['talk:kh1']).toBeUndefined();
  expect(j.s.flags[INVITE]).toBeUndefined();

  const won=walker(legacyWon(),'a_fold',lang,'save');
  won.place(L.wake+1,L.lane[2]);won.tick(30,'left');
  expect(won.p.bossIntro).toBeNull();
  expect(won.p.ents.some(e=>e instanceof Khurshed)).toBe(false);
});

test('Classic and Rush keep the previous boss card even if a developer loads the authored map',()=>{
  const j=walker();
  try {
    mode.expedition=false;
    const classic=new Khurshed(j.p,L.boss[0],L.boss[1]);
    classic.wake(j.p);
    expect(j.p.bossIntro?.sub).toBe(classic.sub);
  } finally{mode.expedition=true;}
  Object.assign(j.p,{rush:{}});
  const rush=new Khurshed(j.p,L.boss[0],L.boss[1]);
  rush.wake(j.p);
  expect(j.p.bossIntro?.sub).toBe(rush.sub);
});

test.each(['ru','tg','en'] as const)('%s revised story uses the actual pixel glyphs and safe card width',lang=>{
  const scenes=['tea','acknowledge','namesake','invite','reply','quiet'] as const;
  expect(scenes.map(s=>ashtFoldLines(s,lang).length)).toEqual([3,2,2,4,4,1]);
  for(const [,line] of [...scenes.flatMap(beat=>ashtFoldLines(beat,lang)),...ashtCampLines('report',lang)]){
    const box=wrapText(line,UI_W-120);
    expect(box.length,line).toBeLessThanOrEqual(2);
    expect(box.every(row=>textWidth(row)<=UI_W-120),line).toBe(true);
    expect([...line].filter(c=>!hasGlyph(c)),line).toEqual([]);
  }
  const title=ASHT_FOLD_CHALLENGE[lang];
  expect([...title].filter(c=>!hasGlyph(c))).toEqual([]);
  expect(textWidth(title)).toBeLessThanOrEqual(UI_W-88);
});

test('a real legacy shepherd victory spawns exactly one tea NPC and opens the shard gate, not another boss',()=>{
  const s=legacyWon(),j=walker(s,'a_fold','en','save');
  expect(j.p.def.id).toBe('a_fold');
  expect(j.actors().map(e=>[e.x/TILE,(e.y+e.h)/TILE])).toEqual([[L.tea[0],L.tea[1]+1]]);
  expect(j.p.ents.some(e=>e instanceof Khurshed)).toBe(false);
  const gates=j.p.ents.filter((e):e is Gate=>e instanceof Gate);
  expect(gates.map(e=>[e.flag,e.solid.active])).toEqual(expect.arrayContaining([['all:boss:khurshed',false],['boss:khurshed',false]]));
  const wrong=newSave();wrong.bosses=['shadow'];wrong.flags['boss:khurshed']=-1;
  const shadow=walker(wrong);
  expect(shadow.actors()).toHaveLength(0);
  expect(shadow.p.ents.some(e=>e instanceof Khurshed)).toBe(true);
  expect(shadow.p.ents.some(e=>e instanceof Gate&&e.flag==='all:boss:khurshed'&&e.solid.active)).toBe(true);
});

test('tea and acknowledgement persist on final lines; physical flow alone never offers the invitation',async()=>{
  const s=legacyWon();s.flags[A.quest]=1;s.flags[A.flowing]=1;
  const j=walker(s,'a_fold','ru');j.place(L.tea[0]+.5,15);
  expect((await j.open()).script.map(l=>l.text)).toEqual(ashtFoldLines('tea','ru').map(l=>l[1]));
  j.step();j.step();expect(s.flags['talk:kh1']).toBeUndefined();j.step();
  expect(s.flags['talk:kh1']).toBe(1);
  expect((await j.open()).script.map(l=>l.text)).toEqual(ashtFoldLines('acknowledge','ru').map(l=>l[1]));
  j.step();expect(s.flags['talk:kh2']).toBeUndefined();j.step();
  expect([s.flags['talk:kh2'],s.flags[INVITE],s.coins,s.heartShards,s.flags[LAMB]]).toEqual([1,undefined,0,0,undefined]);
  expect(pickTalk(j.p,'khurshed').key).toBeNull();
},15000);

test.each(['ru','tg','en'] as const)('%s native invitation survives an old opening marker and interruption, then records once',async lang=>{
  const s=legacyWon();s.flags['talk:kh1']=1;s.flags['talk:kh2']=1;s.flags[INVITE_TALK]=1;s.flags[A.quest]=2;
  const j=walker(s,'a_fold',lang);j.place(L.tea[0]+.5,15);
  const modal=await j.open();
  expect(modal.script.map(l=>l.text)).toEqual(ashtFoldLines('invite',lang).map(l=>l[1]));
  j.step();j.step();j.step();
  expect(s.flags[INVITE]).toBeUndefined();
  const replay=walker(deserialize(serialize(s)),'a_fold',lang,'save');
  replay.place(L.tea[0]+.5,15);await replay.open();
  replay.step();replay.step();replay.step();replay.step();
  const saved=deserialize(replay.saved.at(-1)!);
  expect([saved.flags[INVITE],saved.flags[ANSWER],saved.coins,saved.heartShards,saved.flags[LAMB]]).toEqual([1,undefined,0,0,undefined]);
  delete saved.flags['talk:kh_open_door']; // a durable receipt still suppresses a missing decorative talk marker
  const done=walker(saved,'a_fold',lang,'save');
  expect(pickTalk(done.p,'khurshed').key).toBeNull();
},20000);

test('Davlat finishes his original greeting, keeps the wind-song, then answers once even after an old reply marker',async()=>{
  const s=newSave();s.flags[CLIFF.crossing]=1;s.flags['boss:dark']=1;s.flags['boss:leopard']=1;s.flags[INVITE]=1;s.flags[REPLY_TALK]=1;
  const j=walker(s,'p_kishlak','en');j.place(21.5,8);
  expect(pickTalk(j.p,'chopon').key).toBe('talk:h1');
  const first=await j.open();j.step();
  expect(s.flags['talk:h1']).toBeUndefined();
  for(let i=1;i<first.script.length;i++)j.step();
  expect(s.flags['talk:h1']).toBe(1);
  expect(pickTalk(j.p,'chopon').key).toBe('talk:h3');
  const wind=await j.open();for(let i=0;i<wind.script.length;i++)j.step();
  expect(s.flags['song:wind']).toBe(1);
  const reply=await j.open();
  expect(reply.script.map(l=>l.text)).toEqual(ashtFoldLines('reply','en').map(l=>l[1]));
  j.step();j.step();j.step();
  expect(s.flags[ANSWER]).toBeUndefined();
  const replay=walker(deserialize(serialize(s)),'p_kishlak','en','save');
  replay.place(21.5,8);await replay.open();
  replay.step();replay.step();replay.step();replay.step();
  expect([replay.s.flags[ANSWER],replay.s.flags['song:wind'],replay.s.coins]).toEqual([1,1,0]);
  const oldDone=deserialize(replay.saved.at(-1)!);delete oldDone.flags['talk:davlat_open_door'];
  const done=walker(oldDone,'p_kishlak','en','save');
  expect(pickTalk(done.p,'chopon').key).toBe('talk:h2'); // The Leopard response remains unchanged.
  expect(done.p.ents.filter(e=>e instanceof Npc&&e.id==='chopon')).toHaveLength(1);
},25000);

test('the hidden old shard and grounded lamb are separate native rewards; neither requires a conversation',()=>{
  const old=legacyWon();old.flags[A.flowing]=1;
  const j=walker(old);
  const shard=j.p.ents.find((e):e is Upgrade=>e instanceof Upgrade&&e.key===HEART)!;
  const lamb=j.p.ents.find((e):e is Lamb=>e instanceof Lamb&&e.id==='fold')!;
  const add=vi.spyOn(j.p.lightLayer,'add');
  shard.lights(j.p);expect(add).not.toHaveBeenCalled();
  expect(lamb.groundedRescue).toBe(true);
  type Walker=ReturnType<typeof walker>;
  const jumpTo=(w:Walker,x:number,floor:number)=>{
    const reached=()=>w.p.def.id==='a_fold'&&w.p.player.onGround&&w.p.player.bottom/TILE===floor&&
      Math.abs(w.p.player.cx/TILE-x)<.2;
    w.tick(2);
    for(let i=0;i<55&&(i===0||!reached());i++){
      const dx=w.p.player.cx/TILE-x,keys:Action[]=[];
      if(Math.abs(dx)>=.2)keys.push(dx<0?'right':'left');
      if(i<24)keys.push('jump');
      w.tick(1,...keys);
    }
    expect(reached(),w.status()).toBe(true);
    w.tick(5);
  };
  // Start at the dry east shoulder, not inside the newly working hatch.
  // With water on, both ordinary hops must stay in Fold.
  j.place(18.5,15);
  jumpTo(j,15.5,14);
  j.until(()=>j.p.player.cx/TILE<=14.25,25,'left');
  j.tick(10);
  jumpTo(j,12.5,15);
  j.until(()=>j.s.collected.includes(HEART),70,'left');
  expect([j.s.heartShards,j.s.flags[LAMB],j.s.flags['talk:kh1'],j.s.coins]).toEqual([1,undefined,undefined,0]);
  const resume=walker(deserialize(j.saved.at(-1)!),'a_fold','en','save');
  expect(resume.p.ents.some(e=>e instanceof Upgrade&&e.key===HEART)).toBe(false);
  resume.place(20.5,15);
  jumpTo(resume,L.lamb[0]+.5,L.lamb[1]+1);
  resume.until(()=>resume.s.flags[LAMB]===1,30,'left');
  expect([resume.s.heartShards,resume.s.collected,resume.s.flags['lambs:reward'],resume.s.flags[INVITE]]).toEqual([1,[HEART],undefined,undefined]);
  const both=walker(deserialize(resume.saved.at(-1)!),'a_fold','en','save');
  expect(both.p.ents.some(e=>e instanceof Lamb&&e.id==='fold')).toBe(false);
});

test('bare archived Fold address falls back; raw unrelated flags and Classic conversation remain unchanged',()=>{
  const s=newSave();s.room=s.saveId='a_fold';s.visited=['a_orchard'];s.flags[A.quest]=2;s.flags['boss:shadow']=1;
  const j=walker(s,'a_fold','en','save');
  expect(j.p.def.id).toBe('a_orchard');
  expect(s.flags[INVITE]).toBeUndefined();
  const old=walker(legacyWon());
  try{
    mode.expedition=false;
    expect(pickTalk(old.p,'khurshed').lines).toBe(NPCS.khurshed!.talks[0]!.lines);
  }finally{mode.expedition=true;}
});
