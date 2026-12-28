import {afterEach,expect,test,vi} from 'vitest';
afterEach(()=>{vi.unstubAllEnvs();vi.resetModules();});
test('native Sharif journal derives only prior repair, real step and family receipts and never writes',async()=>{
 vi.stubEnv('PAMIR_WORLD','expedition');vi.resetModules();
 const {newSave,serialize,deserialize}=await import('../src/game/save');
 const {questsForJournal,questsDone,questState}=await import('../src/game/quests');
 const {getRoom}=await import('../src/world/world');
 const {setLang}=await import('../src/ui/i18n');
 const {sharifJournalLinked,sharifJournalUi}=await import('../src/story/expedition-sharif-journal');
 const {SHARIF_BOOT:B}=await import('../src/story/expedition-sharif-boot');
 const {SHARIF_FAMILY_CALL:CALL}=await import('../src/story/expedition-sharif-shop');
 const {SHARIF_SHOP_OPEN:OPEN}=await import('../src/world/sharif-shop-route');
 const {glyphDef,textWidth,wrapText}=await import('../src/gfx/font');
 const ARCH='k_sharif_arch',SHOP='k_sharif_shop';
 expect(sharifJournalLinked()).toBe(true);
 for(const missing of [ARCH,SHOP])expect(sharifJournalLinked(id=>id===missing?undefined:getRoom(id))).toBe(false);
 expect(sharifJournalLinked(id=>{const r=getRoom(id);return r&&id===SHOP?{...r,ents:r.ents?.filter(e=>e.type!=='sharifWorkshop')}:r;})).toBe(false);
 expect(sharifJournalLinked(id=>{const r=getRoom(id);return r&&id===ARCH?{...r,x:r.x+1}:r;})).toBe(false);
 const journal=questsForJournal(),q=journal.find(q=>q.id==='boot')!;expect(journal.filter(q=>q.id==='boot')).toHaveLength(1);
 const s=newSave(),base=questsDone(s),state=()=>questState(s,q),p=()=>q.progress!(s);
 expect(state()).toBe('unknown');expect(p()).toEqual([0,3]);
 s.flags['q:boot']=2;s.flags[B.tested]=1;s.flags[CALL]=true as never;expect(state()).toBe('unknown');
 s.visited.push(ARCH,SHOP);s.flags[OPEN]=1;expect(state()).toBe('unknown');expect(p()).toEqual([0,3]);expect(questsDone(s)).toEqual(base);
 expect(Reflect.deleteProperty(s.flags,B.tested)).toBe(true);expect(Reflect.deleteProperty(s.flags,CALL)).toBe(true);delete s.flags['q:boot'];
 s.flags[B.heard]=1;expect(state()).toBe('active');expect(p()).toEqual([0,3]);
 for(const bad of [-1,0,'1',Infinity,NaN,false] as const){s.flags[B.fixed]=bad as number;expect(p()).toEqual([0,3]);expect(q.done(s)).toBe(false);}
 s.flags[B.fixed]=1;expect(p()).toEqual([1,3]);expect(state()).toBe('active');
 s.flags[CALL]=1;expect(p()).toEqual([1,3]);expect(q.done(s)).toBe(false);expect(Reflect.deleteProperty(s.flags,CALL)).toBe(true);
 s.flags[B.tested]=1;expect(p()).toEqual([2,3]);expect(q.done(s)).toBe(false);
 for(const bad of ['yes',-1,0,Infinity,NaN,false] as const){s.flags[CALL]=bad as number;expect(p()).toEqual([2,3]);expect(q.done(s)).toBe(false);}
 expect(Reflect.deleteProperty(s.flags,CALL)).toBe(true);
 const names=new Set<string>();
 for(const lang of ['ru','tg','en'] as const){setLang(lang);names.add(q.name);const ui=sharifJournalUi(),variants=new Set<string>();
  for(const mode of ['explore','hints','help'] as const){s.routeGuidance=mode;const before=structuredClone(s);variants.add(q.hint(s));expect(s).toEqual(before);}
  expect(variants.size).toBe(3);
  for(const label of [q.name,ui.giver,ui.done,ui.of,ui.rewardLabel,q.reward,q.after,q.hint(s)])for(const c of label.replaceAll(' ',''))expect(glyphDef(c),c).toBeDefined();
  expect(textWidth(ui.rewardLabel+' '+q.reward)).toBeLessThanOrEqual(192);expect(wrapText(q.after,200).length).toBeLessThanOrEqual(7);
 }
 expect(names.size).toBe(3);
 s.flags[CALL]=1;expect(state()).toBe('done');expect(p()).toEqual([3,3]);expect(questsDone(s)).toEqual([base[0]+1,base[1]]);
 const saved=deserialize(serialize(s));expect(questState(saved,q)).toBe('done');const before=structuredClone(saved);q.hint(saved);q.progress!(saved);expect(saved).toEqual(before);
 saved.flags[B.fixed]=true as never;saved.flags[B.tested]=2;saved.flags[CALL]=true as never;expect(questState(saved,q)).toBe('done');
 saved.flags[OPEN]=-1;expect(q.done(saved)).toBe(false);saved.flags[OPEN]=1;saved.visited=saved.visited.filter(v=>v!==SHOP);expect(q.done(saved)).toBe(false);
 setLang('ru');
});
for(const mode of ['classic','atlas'] as const)test(mode+' never offers native Sharif journal',async()=>{
 vi.stubEnv('PAMIR_WORLD',mode);vi.resetModules();const {questsForJournal,QUESTS,EXPEDITION_QUESTS}=await import('../src/game/quests');
 const list=questsForJournal();expect(list).toBe(mode==='classic'?QUESTS:EXPEDITION_QUESTS);expect(list.some(q=>q.id==='boot')).toBe(false);
});
