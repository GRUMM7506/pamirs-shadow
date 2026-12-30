import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import {Npc} from '../src/game/entities/npcs';
import {Observatory} from '../src/game/entities/observatory';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {Player,windGust} from '../src/game/player';
import {EXPEDITION_QUESTS,questsDone,questsForJournal} from '../src/game/quests';
import {deserialize,newSave,serialize} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import {drawGalleryShutter,expeditionObservatoryShutterArchitecture,GALLERY_MOUNTS,VANE_APRON_TIE} from '../src/gfx/expedition-observatory-shutter';
import {drawText,wrapText} from '../src/gfx/font';
import {PauseMenu} from '../src/ui/pause';
import {paintScenery,type SceneGlow,type ScenePlan} from '../src/gfx/scenery';
import {STAR_SHUTTER_COPY,STAR_SHUTTER_FARHOD,STAR_SHUTTER_JOURNAL} from '../src/story/expedition-observatory-shutter';
import {DialogModal} from '../src/ui/dialog';
import {setLang} from '../src/ui/i18n';
import {OBSERVATORY as O} from '../src/world/observatory';
import {makePamirObservatory,OBSERVATORY_LAYOUT} from '../src/world/expedition-observatory';
import {makeObservatoryEaves} from '../src/world/expedition-observatory-eaves';
import {makeObservatoryShutter,observatoryShutter} from '../src/world/expedition-observatory-shutter';
import {parseRoom} from '../src/world/room';
import {PAMIR} from '../src/world/rooms/pamir';
import {getRoom,putRoom} from '../src/world/world';
import {mask,TestHost} from './helpers';

const mode=vi.hoisted(()=>({expedition:true,atlas:false}));
vi.mock('../src/world/expedition-mode',()=>mode);
vi.mock('../src/ui/achievements',()=>({unlockAchievement:vi.fn(),checkAchievements:vi.fn()}));
vi.mock('../src/gfx/font',async original=>{
  const mod=await original<typeof import('../src/gfx/font')>();
  return {...mod,drawText:vi.fn(mod.drawText)};
});
const canvas=vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
  (globalThis as {ImageData?:unknown}).ImageData??=class {
    readonly data:Uint8ClampedArray;
    constructor(readonly w:number,readonly h:number){this.data=new Uint8ClampedArray(w*h*4);}
  };
  return sink as CanvasRenderingContext2D;
});

function setup(lang:Lang='en',save=newSave()){
  const def=observatoryShutter,{map}=parseRoom(def),player=new Player(),host=new TestHost(map,save.abilities);
  const a=new Observatory(40,24,'shutter'),toasts=vi.fn(),autosave=vi.fn();
  const p={def,map,player,input:host.input,game:{settings:{lang}},save,rush:false,time:235,
    toastMsg:toasts,autosave,has:(id:string)=>save.abilities.some(v=>v===id)} as unknown as Play;
  const tick=(...keys:Action[])=>{host.input.feed(mask(...keys));player.update(host);a.update(p);};
  const place=(x=39.1,f=25)=>{
    player.place(x*TILE-player.body.w/2,f*TILE-player.body.h);
    tick();
  };
  place();
  return {p,a,save,player,map,tick,place,toasts,autosave};
}

test.each([['ru',0],['tg',1],['en',2]] as const)('true gallery actor: localized %s refusal and calm receipt, exactly one write', (lang,i)=>{
  const j=setup(lang);
  const {save,p,tick,toasts,autosave}=j;
  tick('up');expect(toasts.mock.lastCall?.[0]).toBe(STAR_SHUTTER_COPY.mission[i]);
  save.flags[O.quest]=-1;
  tick();tick('up');expect(save.flags[O.shutter]).toBeUndefined();
  save.flags[O.quest]=2;
  tick();tick('up');expect(toasts.mock.lastCall?.[0]).toBe(STAR_SHUTTER_COPY.hook[i]);
  save.abilities.push('hook');p.time=78;
  expect(windGust(p.time)).toBeGreaterThan(.63);
  tick();tick('up');expect(toasts.mock.lastCall?.[0]).toBe(STAR_SHUTTER_COPY.gust[i]);
  expect(autosave).not.toHaveBeenCalled();
  p.time=235;expect(windGust(p.time)).toBeLessThanOrEqual(.63);
  tick('up');expect(save.flags[O.shutter]).toBeUndefined(); // hold is not a fresh action
  tick();tick('up');expect(toasts.mock.lastCall?.[0]).toBe(STAR_SHUTTER_COPY.settled[i]);
  expect(save.flags[O.shutter]).toBe(1);expect(save.flags[O.beacon]).toBeUndefined();
  expect(save.coins).toBe(0);expect(autosave).toHaveBeenCalledTimes(1);
  const resumed=setup(lang,deserialize(serialize(save)));
  resumed.tick('up');expect(resumed.autosave).not.toHaveBeenCalled();
  expect(resumed.toasts).not.toHaveBeenCalled();
});

test('the hook cannot operate the shutter in midair, across a real blocking tile or on a one-way prop',()=>{
  const j=setup();
  j.save.abilities.push('hook');j.save.flags[O.quest]=1;
  j.map.set(40,24,T.SOLID); // Between the player and the target only; feet still on original fixed stone.
  j.tick('up');expect(j.player.onGround).toBe(true);expect(j.autosave).not.toHaveBeenCalled();
  j.map.set(40,24,T.EMPTY);
  j.map.set(39,25,T.ONEWAY);
  j.tick();j.tick('up');expect(j.autosave).not.toHaveBeenCalled();
  j.map.set(39,25,T.SOLID);
  j.tick();j.tick('jump');j.tick('up');expect(j.player.onGround).toBe(false);
  expect(j.autosave).not.toHaveBeenCalled();
});

test('the old imported latch stays put without a quest, and Classic keeps its original line',()=>{
  const old=newSave();old.flags[O.shutter]=1;
  const j=setup('tg',old);j.tick('up');expect(j.autosave).not.toHaveBeenCalled();expect(j.toasts).not.toHaveBeenCalled();
  mode.expedition=false;
  try{
    const classic=setup('en');classic.save.abilities.push('hook');classic.save.flags[O.quest]=1;
    classic.tick('up');
    expect(classic.toasts.mock.lastCall?.[0]).toBe('Ставня закреплена. Проход к сигнальной лампе открыт.');
    expect(classic.save.flags[O.shutter]).toBe(1);
  }finally{mode.expedition=true;}
});

function paintSpy(){
  let balance=0,archives=0;
  const rects:{x:number;y:number;w:number;h:number;color:string}[]=[],glows:SceneGlow[]=[];
  const c={fillStyle:'',strokeStyle:'',lineWidth:1,beginPath(){},moveTo(){},lineTo(){},stroke(){},drawImage(){archives++;},
    save(){balance++;},restore(){balance--;},fillRect(x:number,y:number,w:number,h:number){rects.push({x,y,w,h,color:this.fillStyle});}};
  return {c:c as unknown as CanvasRenderingContext2D,rects,glows,balance:()=>balance,archives:()=>archives};
}

test('all mounted gallery treads use true sockets; no fake collision, seam decal or added light',()=>{
  const j=paintSpy(),r=observatoryShutter,{map}=parseRoom(r);
  const art=expeditionObservatoryShutterArchitecture(r);
  paintScenery(j.c,{items:[],architecture:art,zid:'pamir',seed:0},j.glows);
  expect(j.balance()).toBe(0);expect(j.glows).toEqual([]);
  expect(j.rects.some(a=>a.x<5*TILE)).toBe(false);
  for(const [x,f,socket,rock] of GALLERY_MOUNTS){
    expect(map.get(x,f)).toBe(T.ONEWAY);expect(map.get(socket,rock)).toBe(T.SOLID);
    const px=Math.round((socket+(socket<x?1:.25))*TILE)-2,py=Math.round((rock+.24)*TILE)-2;
    expect(j.rects.some(a=>a.x===px&&a.y===py&&a.color==='#776565')).toBe(true);
  }
  const tie=VANE_APRON_TIE;
  expect(map.get(tie.treadX,tie.treadY)).toBe(T.ONEWAY);
  expect(map.get(tie.stoneX,tie.stoneY)).toBe(T.SOLID);
  expect(j.rects.find(a=>a.color==='#4c3b43'&&a.h>10)?.y).toBe(tie.treadY*TILE+5);
  expect(j.rects.some(a=>a.color==='#ac8373'&&a.y+a.h===tie.stoneY*TILE-3)).toBe(true);
  expect(expeditionObservatoryShutterArchitecture({...r,x:10,y:0})).toBeUndefined();
  for(const fixed of [false,true]){
    const leaf=paintSpy();drawGalleryShutter(leaf.c,648,400,.94,21,fixed);
    expect(leaf.rects.find(a=>a.color==='#715044')?.w).toBe(fixed?8:31);
    expect(leaf.rects.every(a=>a.y>=22*TILE&&a.y+a.h<=25*TILE)).toBe(true);
  }
});

test('native Farhod Gallery assignment retried after interruption, committed only at final line, no extra payout',async()=>{
  putRoom(makePamirObservatory(true,true));putRoom(makeObservatoryEaves(true,true));putRoom(makeObservatoryShutter(false));
  const s=newSave();s.bosses=['dark','leopard'];s.abilities.push('hook','light','double','wall');s.coins=17;
  Object.assign(s.flags,{p_watch_route_ready:1,pamir_rope_set:1,pamir_relief_done:1,p_return_report_sent:1});
  const run=(save= s)=>{
    const i=new Input(),lang='tg';
    const g={input:i,settings:{shake:false,vibrate:false,lang},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
    const p=new Play(g,save,-1);
    Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:vi.fn(),hintOnce:()=>{}});
    vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
    p.loadRoom('p_star','save');
    const a=p.ents.find(e=>e instanceof Npc&&e.id==='astronom') as Npc;
    expect(a.x/TILE).toBe(OBSERVATORY_LAYOUT.dome[0]);
    const b=p.player.body;
    p.player.place(a.cx-b.w/2,(OBSERVATORY_LAYOUT.dome[1]+1)*TILE-b.h);
    const ticks=(n:number,...keys:Action[])=>{
      for(let f=0;f<n;f++){i.feed(mask(...keys));p.update();}
    };
    const step=()=>{ticks(12);ticks(1,'confirm');ticks(1);ticks(1,'confirm');ticks(1);};
    const open=async()=>{
      ticks(4);ticks(1,'up');
      await vi.waitFor(()=>expect(p.modal).toBeInstanceOf(DialogModal));
      return (p.modal as DialogModal).script.map(l=>l.text);
    };
    return {step,open};
  };
  const first=run();
  expect(await first.open()).toEqual(STAR_SHUTTER_FARHOD.tg);
  first.step();expect(s.flags[O.quest]).toBeUndefined();
  expect(s.flags['talk:q_observatory_start']).toBeUndefined();
  const old=deserialize(serialize(s));old.flags['talk:q_observatory_start']=1;
  const again=run(old);expect(await again.open()).toEqual(STAR_SHUTTER_FARHOD.tg);
  again.step();again.step();expect(old.flags[O.quest]).toBeUndefined();
  again.step();expect(old.flags[O.quest]).toBe(1);expect(old.coins).toBe(17);
  expect(old.flags[O.shutter]).toBeUndefined();expect(old.flags[O.beacon]).toBeUndefined();
  expect(old.flags['talk:q_observatory_start']).toBe(1);
  const fresh=deserialize(serialize(s)),finish=run(fresh);
  expect(await finish.open()).toEqual(STAR_SHUTTER_FARHOD.tg);
  finish.step();finish.step();
  expect(fresh.flags['talk:q_observatory_start']).toBeUndefined();
  finish.step();
  expect(fresh.flags['talk:q_observatory_start']).toBe(1);expect(fresh.flags[O.quest]).toBe(1);
  setLang('en');
  try{
    const q=questsForJournal().find(q=>q.id==='observatory')!;
    old.routeGuidance='explore';expect(q.hint(old)).toBe(STAR_SHUTTER_JOURNAL.explore[2]);
    old.routeGuidance='hints';expect(q.hint(old)).toBe(STAR_SHUTTER_JOURNAL.hint[2]);
    old.flags[O.shutter]=1;expect(q.hint(old)).toBe(STAR_SHUTTER_JOURNAL.recorded[2]);
    old.flags[O.beacon]=1;expect(q.hint(old)).not.toBe(STAR_SHUTTER_JOURNAL.recorded[2]);
  }finally{setLang('ru');}
});

test.each([['ru',0],['tg',1],['en',2]] as const)('real Pause navigation opens the %s active Observatory row and its quiet pending status', (lang,i)=>{
  putRoom(makeObservatoryEaves(true,true));putRoom(makeObservatoryShutter(false));
  setLang(lang);
  try{
    const save=newSave(),input=new Input(),p={save,input,def:observatoryShutter,rush:null,game:{input}} as unknown as Play;
    const pause=new PauseMenu();
    const act=(...keys:Action[])=>{input.feed(mask(...keys));pause.update(p);input.feed(0);pause.update(p);};
    for(let k=0;k<3;k++)act('down');
    act('confirm');expect(pause.page).toBe('journal');
    act('right');expect(pause.tab).toBe(1);
    expect(pause.errands(p).some(q=>q.id==='observatory')).toBe(false);
    save.flags['talk:q_observatory_start']=1;
    expect(pause.errands(p).some(q=>q.id==='observatory')).toBe(false);
    save.flags[O.quest]=1;save.flags[O.shutter]=7;
    const list=pause.errands(p),line=list.findIndex(q=>q.id==='observatory');
    expect(line).toBeGreaterThan(0);
    for(let k=0;k<line;k++)act('down');
    expect(list[pause.sub]?.id).toBe('observatory');
    const words=STAR_SHUTTER_JOURNAL;
    const read=()=>{
      const mock=vi.mocked(drawText);mock.mockClear();pause.render(canvas,p);
      return mock.mock.calls.map(row=>row[1]);
    };
    expect(read()).toEqual(expect.arrayContaining([words.title[i],words.giver[i],`1 ${words.of[i]} 2`,...wrapText(words.recorded[i],200)]));
    save.flags[O.beacon]=1;
    expect(read()).toEqual(expect.arrayContaining([`2 ${words.of[i]} 2`,...wrapText(words.beacon[i],200)]));
    save.flags[O.quest]=2;
    expect(read()).toEqual(expect.arrayContaining([words.done[i],...wrapText(words.after[i],200)]));
  }finally{setLang('ru');}
});

test('Observatory roster requires both real Eaves faces; the archived letters note and Atlas keep their separate contracts',()=>{
  const eaves=getRoom('p_star_eaves')!,gallery=getRoom('p_star_shutter')!;
  const survey=getRoom('t_survey_fork')!,camp=getRoom('a_camp')!,fann=getRoom('k_bats')!,sharif=getRoom('k_sharif_shop')!;
  const base=[...EXPEDITION_QUESTS.map(q=>q.id),'rafik_rating','stone','line','letters'];
  const chains=['fann_trail','boot','yarn'];
  const independent=['tugai_survey','lambs','asht_water'];
  const ids=()=>questsForJournal().map(q=>q.id);
  try{
    putRoom(makeObservatoryEaves(true,false));putRoom(observatoryShutter);
    // The live world already has independent survey and camp journals.
    // Closing Eaves must remove ONLY Observatory, not those other quests.
    expect(ids()).toEqual([...base,...chains,...independent]);
    const notes=questsForJournal().filter(q=>q.id==='letters');
    expect(notes).toHaveLength(1);
    expect(notes[0].giver).toBe('rafik');
    const fresh=newSave(),finishedLetters=newSave();finishedLetters.flags['q:letters']=2;
    expect(notes[0].done(fresh)).toBe(false);
    expect(notes[0].done(finishedLetters)).toBe(true);
    const counted=questsDone(fresh);
    expect(counted[1]).toBe(ids().length-1);
    expect(questsDone(finishedLetters)).toEqual(counted);
    expect(questsForJournal().slice(0,EXPEDITION_QUESTS.length)).toEqual(EXPEDITION_QUESTS);
    // Preserve the exact new base plus three independent accepted rows with the other
    // authored sections absent, then restore the real independent rooms.
    putRoom({...survey,x:survey.x+1000});putRoom({...camp,x:camp.x+1000});
    putRoom({...fann,x:fann.x+1000});putRoom({...sharif,x:sharif.x+1000});
    expect(ids()).toEqual(base);
    putRoom(survey);putRoom(camp);putRoom(fann);putRoom(sharif);
    putRoom(makeObservatoryEaves(true,true));
    expect(ids()).toEqual([...base,...chains,'observatory',...independent]);
    expect(questsForJournal().filter(q=>q.id==='observatory')).toHaveLength(1);
    // Copper's separate secret collar cannot change that journal roster.
    putRoom(makeObservatoryShutter(true,true));
    expect(ids()).toEqual([...base,...chains,'observatory',...independent]);
    mode.atlas=true;
    try{expect(questsForJournal()).toBe(EXPEDITION_QUESTS);}finally{mode.atlas=false;}
    // Exact transitional Classic title/hint are exercised on the real archive169 registry.
  }finally{mode.atlas=false;mode.expedition=true;putRoom(survey);putRoom(camp);putRoom(eaves);putRoom(gallery);putRoom(fann);putRoom(sharif);}
});

test('actual Play room load selects the authored Gallery plan before the same-ID archive painter',()=>{
  const r=observatoryShutter,archived=PAMIR.find(d=>d.id===r.id)!;
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang:'en'}} as unknown as Game;
  const paintPlay=(rush=false)=>{
    const p=new Play(game,newSave(),-1);
    if(rush)p.rush={i:0,time:0,done:false,arenas:[],cfg:{foe:'',diff:'',hp:5,amulets:[]},official:false};
    Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>{},hintOnce:()=>{}});
    p.loadRoom(r.id,{x:72,y:424});
    const j=paintSpy();
    // Use the same selected plan that Play supplies to its tile bake, not a direct painter call.
    paintScenery(j.c,(p as unknown as {scenery:ScenePlan}).scenery,j.glows);
    return j;
  };
  const brandedTie=(j:ReturnType<typeof paintPlay>)=>j.rects.some(a=>a.color==='#ac8373'&&a.y===VANE_APRON_TIE.stoneY*TILE-4);
  try {
    putRoom(r);
    const live=paintPlay();
    expect(brandedTie(live)).toBe(true);
    expect(live.archives()).toBe(0);
    expect(live.glows).toEqual([]);
    const rush=paintPlay(true);
    expect(brandedTie(rush)).toBe(false);expect(rush.archives()).toBe(1);
    mode.atlas=true;
    const atlas=paintPlay();
    expect(brandedTie(atlas)).toBe(false);expect(atlas.archives()).toBe(1);
    mode.atlas=false;
    putRoom(archived);
    const alias=paintPlay();
    expect(brandedTie(alias)).toBe(false);expect(alias.archives()).toBe(1);
    mode.expedition=false;
    const classic=paintPlay();
    expect(brandedTie(classic)).toBe(false);expect(classic.archives()).toBe(1);
  } finally {mode.expedition=true;mode.atlas=false;putRoom(r);}
});
