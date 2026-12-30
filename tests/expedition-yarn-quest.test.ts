import {afterEach,expect,test,vi} from 'vitest';

afterEach(()=>{vi.unstubAllEnvs();vi.resetModules();});

test('Yarn: live camp, both physical stops, independent proofs and explicit report in Expedition',async()=>{
  vi.stubEnv('PAMIR_WORLD','expedition');vi.resetModules();
  const {getRoom}=await import('../src/world/world');
  const {newSave,deserialize,serialize}=await import('../src/game/save');
  const {questsForJournal,questState,questsDone}=await import('../src/game/quests');
  const {YARN_QUEST:Q,YARN_TWIST:T,YARN_FLOCK:F,yarnJournalLinked,yarnCanOffer,yarnAccept,yarnCanCompare,
    yarnMatch,yarnObserve,yarnReady,yarnFinish}=await import('../src/story/expedition-yarn-quest');
  expect(yarnJournalLinked()).toBe(true);
  for(const id of ['a_camp','a_salt','a_wool','l_rock','a_step','a_satchel','a_shears'])
    expect(yarnJournalLinked(k=>k===id?undefined:getRoom(k))).toBe(false);
  expect(yarnJournalLinked(id=>{
    const room=getRoom(id);
    if(id!=='a_wool'||!room)return room;
    const rows=[...room.rows];rows[11]=rows[11]!.slice(0,43)+'.'+rows[11]!.slice(44);
    return {...room,rows};
  })).toBe(false);
  const journal=questsForJournal(),q=journal.find(v=>v.id==='yarn')!;
  expect(journal).toHaveLength(22);expect(journal.filter(q=>q.id==='letters')).toHaveLength(1);
 const archiveOnly=newSave();archiveOnly.flags['q:letters']=2;
 expect(journal.find(q=>q.id==='letters')!.done(archiveOnly)).toBe(true);
 expect(questsDone(archiveOnly)).toEqual([0,21]);
  expect(journal.filter(v=>v.id==='yarn')).toHaveLength(1);
  const s=newSave(),state=()=>questState(s,q),progress=()=>q.progress!(s);
  const old={a_wool_canopy:1,a_shears_settled:1,'q:satchel':1,a_satchel_freed:1,'q:asht_water':2,
    'lambs:reward':1,'q:letters':2,'design:west':1,'talk:u1':1};
  Object.assign(s.flags,old);
  const original=structuredClone(s);
  expect(yarnCanOffer(s)).toBe(false);
  s.abilities.push('wall');
  expect(state()).toBe('unknown');
  expect(yarnCanCompare(s)).toBe(false);
  expect(yarnReady(s)).toBe(false);
  expect(yarnMatch(s,1)).toBe(false);
  expect(yarnObserve(s)).toBe(false);
  expect(yarnFinish(s)).toBe(false);
  for(const bad of [false,true,null,-1,3,'2',Infinity,NaN]){
    const wrong=structuredClone(s);wrong.flags[Q]=bad as number;
    expect(yarnAccept(wrong)).toBe(false);expect(yarnFinish(wrong)).toBe(false);
  }
  s.flags[T]=1;s.flags[F]=1;
  expect(yarnAccept(s)).toBe(true);
  expect(s.flags[T]).toBeUndefined();expect(s.flags[F]).toBeUndefined();
  expect(yarnAccept(s)).toBe(false);
  expect(progress()).toEqual([0,2]);
  expect(state()).toBe('active');
  expect(yarnMatch(s,0)).toBe(false);
  expect(s.flags[T]).toBeUndefined();
  expect(yarnMatch(s,1)).toBe(true);
  expect(yarnMatch(s,1)).toBe(false);
  expect(yarnFinish(s)).toBe(false);
  expect(progress()).toEqual([1,2]);
  expect(yarnObserve(s)).toBe(true);
  expect(yarnObserve(s)).toBe(false);
  expect(progress()).toEqual([2,2]);
  expect(state()).toBe('active'); // Missing the separate Umed conversation.
  expect(yarnFinish(s)).toBe(true);
  expect(yarnFinish(s)).toBe(false);
  expect(state()).toBe('done');
  expect(questsDone(s)[1]).toBe(21);
  expect(s.flags).toEqual({...original.flags,[Q]:2,[T]:1,[F]:1});
  expect({...s,flags:original.flags,abilities:original.abilities}).toEqual(original);
  expect(questState(deserialize(serialize(s)),q)).toBe('done');

  for(const key of [T,F,'a_wool_canopy','a_shears_settled']){
    for(const bad of [undefined,false,true,'1',-1,0,2,Infinity,NaN]){
      const wrong=structuredClone(s);
      if(bad===undefined)expect(Reflect.deleteProperty(wrong.flags,key)).toBe(true);
      else wrong.flags[key]=bad as number;
      expect(q.done(wrong),String(bad)+' '+key).toBe(false);
      expect(yarnFinish(wrong)).toBe(false);
      const before=structuredClone(wrong);
      expect(yarnAccept(wrong)).toBe(false);
      expect(wrong).toEqual(before);
    }
  }
});

test('Yarn: three localized, fitted journal modes do not alter save state',async()=>{
  vi.stubEnv('PAMIR_WORLD','expedition');vi.resetModules();
  const {newSave}=await import('../src/game/save');
  const {YARN_QUEST:Q,YARN_TWIST:T,YARN_FLOCK:F,YARN_COPY,EXPEDITION_YARN_JOURNAL:q}=await import('../src/story/expedition-yarn-quest');
  const {setLang}=await import('../src/ui/i18n');
  const {glyphDef,textWidth,wrapText}=await import('../src/gfx/font');
  const s=newSave();
  Object.assign(s.flags,{[Q]:1,a_wool_canopy:1,a_shears_settled:1});
  for(const lang of ['ru','tg','en'] as const){
    const w=YARN_COPY[lang];
    setLang(lang);expect(q.name).toBe(w.title);
    expect(Reflect.deleteProperty(s.flags,T)).toBe(true);expect(Reflect.deleteProperty(s.flags,F)).toBe(true);delete s.flags.a_wool_canopy;
    for(const stage of [w.unwoven,w.loom,w.flock,w.end]){
      for(const mode of ['explore','hints','help'] as const){
        s.routeGuidance=mode;
        const before=structuredClone(s);const hint=q.hint(s);
        expect(hint).toBe(stage===w.unwoven?stage[1]:stage[0]+' '+stage[1]);
        expect(wrapText(hint,200).length).toBeLessThanOrEqual(6);
        expect(s).toEqual(before);
      }
      if(stage===w.unwoven)s.flags.a_wool_canopy=1;
      if(stage===w.loom)s.flags[T]=1;
      if(stage===w.flock)s.flags[F]=1;
    }
    for(const label of Object.values(w).flat())for(const c of label.replaceAll(' ',''))expect(glyphDef(c),lang+' '+c).toBeDefined();
    expect(wrapText(w.after,200).length).toBeLessThanOrEqual(6);
    expect(textWidth(w.rewardLabel+' '+w.reward)).toBeLessThanOrEqual(192);
  }
});

for(const mode of ['classic','atlas'] as const)test(mode+' keeps original quests without Yarn',async()=>{
  vi.stubEnv('PAMIR_WORLD',mode);vi.resetModules();
  const {questsForJournal,QUESTS,EXPEDITION_QUESTS}=await import('../src/game/quests');
  const {newSave}=await import('../src/game/save');
  const {YARN_QUEST:Q,yarnCanOffer,EXPEDITION_YARN_JOURNAL:q}=await import('../src/story/expedition-yarn-quest');
  const s=newSave();
  s.abilities=['wall'];s.flags['design:west']=1;
  expect(yarnCanOffer(s)).toBe(false);s.flags[Q]=1;expect(q.known(s)).toBe(false);
  expect(questsForJournal()).toBe(mode==='classic'?QUESTS:EXPEDITION_QUESTS);
});
