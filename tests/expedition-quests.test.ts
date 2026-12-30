import { afterEach, expect, test, vi } from 'vitest';
import { newSave } from '../src/game/save';
import { EXPEDITION_QUESTS, questState } from '../src/game/quests';
import { cityRoute } from '../src/game/city-route';
import { setLang } from '../src/ui/i18n';
import { EXPEDITION } from '../src/world/expedition';

afterEach(() => {
  setLang('ru');
  vi.unstubAllEnvs();
  vi.resetModules();
});

test('expedition journal restores only the live letters note, not unavailable Classic errands', async () => {
  vi.stubEnv('PAMIR_WORLD', 'expedition');
  vi.resetModules();
  const { questsForJournal, questsDone } = await import('../src/game/quests');
  const s = newSave();
  s.flags['q:letters'] = 1;
  s.flags['q:hunt'] = 2;
  s.flags.p_observatory_shutter = 1; // old mechanism receipt alone is not Farhod's acceptance
  const journal = questsForJournal();
  expect(journal.map((q) => q.id)).toEqual([
    'expedition_price_of_light', 'expedition_house_four', 'expedition_first_bus',
    'expedition_day_flag', 'expedition_blue_float', 'expedition_last_boat', 'expedition_three_knocks',
    'market_measure', 'flooded_home', 'flood_record', 'mill_flour',
    'rafik_rating', 'stone', 'line', 'letters', 'fann_trail', 'boot', 'yarn', 'observatory',
    'tugai_survey', 'lambs', 'asht_water',
  ]);
  const letters=journal.find(q=>q.id==='letters')!;
  expect(questState(s,letters)).toBe('active');expect(letters.progress!(s)).toEqual([0,8]);
  s.flags['talk:q_let_bobo']=1;expect(letters.progress!(s)).toEqual([1,8]);
  s.flags['q:letters']=2;expect(questState(s,letters)).toBe('done');
  expect(journal.some(q=>q.id==='hunt')).toBe(false);
  const mill = journal.find((q) => q.id === 'mill_flour')!;
  const observatory = journal.find((q) => q.id === 'observatory')!;
  expect(mill.known(s)).toBe(false);
  expect(observatory.known(s)).toBe(false);
  expect(questsDone(s)).toEqual([0, 21]);
  s.flags['q:mill_flour'] = 2;
  expect(questsDone(s)).toEqual([1, 21]);
  s.flags['q:observatory'] = 1;
  expect(questState(s, observatory)).toBe('active');
  expect(observatory.progress!(s)).toEqual([1, 2]);
  expect(questsDone(s)).toEqual([1, 21]);
});

test('the installed survey and Camp journal entries require their actual observations, visits and acceptance receipts', async () => {
  vi.stubEnv('PAMIR_WORLD', 'expedition');
  vi.resetModules();
  const { questsForJournal, questsDone } = await import('../src/game/quests');
  const { getRoom } = await import('../src/world/world');
  const { surveyForkLookoutLinked } = await import('../src/world/survey-fork-connection');
  const { SURVEY_FORK_ROOM } = await import('../src/world/tugai-survey-fork-route');
  const { SURVEY_LOOKOUT_ROOM } = await import('../src/world/expedition-survey-lookout');
  const { ASHT_CAMP_ROOM, isAuthoredAshtCamp } = await import('../src/world/asht-camp-route');
  const { SURVEY: Q } = await import('../src/world/tugai-survey');
  const { ASHT_WATER: A } = await import('../src/world/asht-water');
  const { LAMB_IDS } = await import('../src/game/lore');
  const fork=getRoom(SURVEY_FORK_ROOM)!, lookout=getRoom(SURVEY_LOOKOUT_ROOM)!, camp=getRoom(ASHT_CAMP_ROOM)!;
  expect(surveyForkLookoutLinked(fork,lookout)).toBe(true);
  expect(surveyForkLookoutLinked({...fork,x:fork.x+1},lookout)).toBe(false);
  expect(surveyForkLookoutLinked(fork,undefined)).toBe(false);
  expect(isAuthoredAshtCamp(camp)).toBe(true);
  expect(isAuthoredAshtCamp({...camp,footprint:['11','11']})).toBe(false);
  const journal=questsForJournal();
  expect(journal.slice(-4).map(q=>q.id)).toEqual(['observatory','tugai_survey','lambs','asht_water']);
  const [survey,lambs,water]=journal.slice(-3);
  const s=newSave();
  const states=()=>[survey!,lambs!,water!].map(q=>questState(s,q));
  expect(states()).toEqual(['unknown','unknown','unknown']);
  expect(questsDone(s)).toEqual([0,21]);
  // Real observations and mechanism receipts do not accept a quest or conclude the report.
  s.flags[Q.bridge]=s.flags[Q.reeds]=s.flags[Q.route]=1;
  s.flags[A.pin]=s.flags[A.flowing]=1;
  for(const id of LAMB_IDS)s.flags['lamb:'+id]=1;
  s.flags['talk:u1']=1;
  expect(states()).toEqual(['unknown','unknown','unknown']);
  expect(questsDone(s)).toEqual([0,21]);
  s.flags[Q.quest]=1;
  expect(questState(s,survey!)).toBe('active');
  expect(survey!.progress!(s)).toEqual([3,3]);
  expect(questsDone(s)).toEqual([0,21]);
  s.flags[Q.quest]=2;
  expect(questState(s,survey!)).toBe('done');
  expect(questsDone(s)).toEqual([1,21]);
  // Imported completed Camp receipts alone cannot reveal an unvisited Camp.
  s.flags[A.quest]=2;s.flags['lambs:reward']=1;
  expect(states()).toEqual(['done','unknown','unknown']);
  expect(questsDone(s)).toEqual([1,21]);
  delete s.flags['lambs:reward'];s.flags[A.quest]=0;delete s.flags['talk:u1'];
  s.visited.push(ASHT_CAMP_ROOM);
  expect(states()).toEqual(['done','unknown','unknown']);
  s.flags['talk:u1']=1;s.flags[A.quest]=1;
  expect(states()).toEqual(['done','active','active']);
  expect(lambs!.progress!(s)).toEqual([5,5]);expect(water!.progress!(s)).toEqual([2,2]);
  const before=structuredClone(s);
  for(const q of [survey!,lambs!,water!]){q.hint(s);q.progress!(s);}
  expect(s).toEqual(before);expect(questsDone(s)).toEqual([1,21]);
  s.flags['lambs:reward']=1;s.flags[A.quest]=2;
  expect(states()).toEqual(['done','done','done']);expect(questsDone(s)).toEqual([3,21]);
});

test('atlas planning does not offer installed Expedition side entries', async () => {
  vi.stubEnv('PAMIR_WORLD', 'atlas');
  vi.resetModules();
  const { questsForJournal, EXPEDITION_QUESTS, questsDone } = await import('../src/game/quests');
  expect(questsForJournal()).toBe(EXPEDITION_QUESTS);
  for(const id of ['rafik_rating','stone','line','fann_trail','boot','tugai_survey','lambs','asht_water'])
    expect(questsForJournal().map(q=>q.id)).not.toContain(id);
  expect(questsDone(newSave())).toEqual([0,11]);
  const legacy=newSave();
  Object.assign(legacy.flags,{v_road_done:1,v_float_delivered:1,l_lantern_lit:1,l_boat_log:1});
  expect(questsDone(legacy)).toEqual([4,11]);
  Object.assign(legacy.flags,{'q:rafik_rating':2,'q:stone':2,'q:line':2});
  expect(questsDone(legacy)).toEqual([4,11]);
});

test('the public 95-room Classic keeps its eleven original errands without an unavailable Observatory', async () => {
  vi.stubEnv('PAMIR_WORLD', 'classic');
  vi.resetModules();
  const { questsForJournal, QUESTS, questsDone, questById } = await import('../src/game/quests');
  const { allRooms } = await import('../src/world/world');
  expect(allRooms()).toHaveLength(95);
  expect(questsForJournal()).toBe(QUESTS);
  expect(QUESTS.map(q => q.id)).toEqual(['letters','bread','float','hunt','flags','chain','edge','parcel','song','frescoes','lambs']);
  expect(questById('observatory')).toBeUndefined();
  expect(questsDone(newSave())).toEqual([0, 11]);
});

test('master conversation continues to the Square, Depot and actual letter delivery', () => {
  const s = newSave();
  const q = EXPEDITION_QUESTS[0];
  s.flags.c_caller_met = 1;
  expect(questState(s, q)).toBe('active');
  expect(cityRoute(s).room).toBe('c_boss');
  s.flags['boss:serpent'] = 1;
  expect(cityRoute(s)).toMatchObject({ room: 'c_boss', step: 11 });
  s.flags.c_depot_gate = 1;
  expect(cityRoute(s).room).toBe('c_metro');
  s.visited.push('c_metro', 'c_depot');
  expect(cityRoute(s).room).toBe('c_depot');
  s.flags['qi:let_bobo'] = 1;
  expect(cityRoute(s).room).toBe('c_teahouse');
  expect(q.done(s)).toBe(false);
  s.flags['talk:q_let_bobo'] = 1;
  expect(questState(s, q)).toBe('done');
  expect(q.progress!(s)).toEqual([15, 15]);
});

test('localized goals target playable rooms and never mutate progress', () => {
  const s = newSave();
  s.flags.c_caller_met = 1;
  const before = structuredClone(s);
  const hints = new Set<string>();
  for (const lang of ['ru', 'tg', 'en'] as const) {
    setLang(lang);
    const goal = cityRoute(s);
    expect(EXPEDITION.some((r) => r.id === goal.room)).toBe(true);
    hints.add(EXPEDITION_QUESTS[0].hint(s));
  }
  expect(hints.size).toBe(3);
  expect(s).toEqual(before);
});

test('Address circuit • the last switch completes the same story on either route', async () => {
  const { addressExchange, addressRoute } = await import('../src/story/lost-address');
  const { expeditionConversation, cityQuote } = await import('../src/story/expedition-dialogue');
  const q = EXPEDITION_QUESTS[1];
  const flags = ['c_rating_start', 'c_rating_report', 'c_rating_gate', 'c_rating_wheel', 'c_service_bridge_hatch', 'c_address_return'];
  for (const order of [flags, [flags[5], flags[0], flags[4], ...flags.slice(1, 4)]]) {
    const s = newSave();
    expect(questState(s, q)).toBe('unknown');
    s.flags['boss:serpent'] = 1;
    for (const [i, flag] of order.entries()) {
      expect(q.progress!(s)).toEqual([i, 6]);
      expect(questState(s, q)).toBe('active');
      expect(EXPEDITION.some(r => r.id === addressRoute(s).room)).toBe(true);
      s.flags[flag] = 1;
      const speech = addressExchange(flag, s)!;
      expect(speech.some(line => line.text.includes('Шестое'))).toBe(i === 5);
    }
    expect(questState(s, q)).toBe('done');
    expect(addressRoute(s).room).toBeNull();
    s.flags.c_house_lit = 1;
    for (const lang of ['ru', 'tg', 'en']) {
      const scene = expeditionConversation(s, 'rafik', lang)!;
      expect(scene.lines.length).toBe(3);
      expect(cityQuote(s, 'rafik', lang)).toBe('');
    }
    s.flags['talk:expedition:sixth'] = 1;
    expect(cityQuote(s, 'rafik', 'ru')).toContain('на лестнице');
  }
});

test.each([
  ['ru', /люк.*ленту у турникета/u, /постучи|стукни/u],
  ['tg', /дарича.*навори назди турникет/u, /тақ-тақ/u],
  ['en', /hatch.*tape at the turnstile/u, /knock/i],
] as const)('Night Yard radio leads to the real hatch: %s', async (lang, route, phantom) => {
  const { addressExchange, addressRoute } = await import('../src/story/lost-address');
  const { setLang: setFixtureLang } = await import('../src/ui/i18n');
  const s = newSave();
  s.flags.c_rating_start = 1;
  setFixtureLang(lang);
  const reply = addressExchange('c_rating_start', s)?.at(-1)?.text;
  expect(reply).toMatch(route);
  expect(reply).not.toMatch(phantom);
  expect(addressRoute(s).room).toBe('c_rating_scan');
});

test('First bus keeps an early print and waits for both stories', async () => {
  const { deskScene } = await import('../src/story/line-four');
  const { cityQuote, expeditionConversation } = await import('../src/story/expedition-dialogue');
  const s = newSave();
  const q = EXPEDITION_QUESTS[2];
  const f = s.flags;
  f['boss:serpent'] = f.c_manizha_printed = f.c_house_lit = 1;
  expect(questState(s, q)).toBe('unknown');
  expect(deskScene(f)).toBe('square');
  f['talk:q_let_bobo'] = 1;
  expect(questState(s, q)).toBe('active');
  expect(deskScene(f)).toBe('printed');
  f['talk:line4:walk'] = 1;
  expect(deskScene(f)).toBe('firstBus');
  expect(q.progress!(s)).toEqual([2, 4]);
  f['talk:line4:firstBus'] = 1;
  for (const lang of ['ru', 'en', 'tg']) {
    expect(cityQuote(s, 'seda', lang)).toBeTruthy();
    expect(expeditionConversation(s, 'bobo', lang)?.key).toBe('talk:expedition:fare');
  }
  f['talk:expedition:fare'] = 1;
  expect(questState(s, q)).toBe('done');
  expect(cityQuote(s, 'bobo', 'ru')).toContain('каёмке');
});

test('the last boat follows the line, west switch and beacon across saves', () => {
  const s = newSave();
  const quest = EXPEDITION_QUESTS.find(q=>q.id === 'expedition_last_boat')!;
  expect(questState(s,quest)).toBe('unknown');
  s.flags.v_float_line = 1;
  expect(questState(s,quest)).toBe('active');
  expect(quest.progress!(s)).toEqual([0,3]);
  s.visited.push('l_aqueduct');
  expect(quest.progress!(s)).toEqual([1,3]);
  s.flags.l_supply_live = 1;
  expect(quest.progress!(s)).toEqual([2,3]);
  s.flags.l_lantern_lit = 1;
  expect(questState(s,quest)).toBe('done');
  expect(quest.progress!(s)).toEqual([3,3]);
});

test('live authored Fann journal follows canonical earned steps and historical report only',async()=>{
 vi.stubEnv('PAMIR_WORLD','expedition');vi.resetModules();
 const {questsForJournal,questsDone,questState}=await import('../src/game/quests');
 const {getRoom}=await import('../src/world/world');
 const {fannJournalLinked}=await import('../src/story/expedition-fann-journal');
 const {FANN_TRAIL:F}=await import('../src/world/fann-trail');
 const {setLang}=await import('../src/ui/i18n'); // dynamic module, static setLang above may be stale
 const {glyphDef,textWidth,wrapText}=await import('../src/gfx/font');
 expect(fannJournalLinked()).toBe(true);
 for(const missing of ['k_bats','k_trail_marks','k_trail_fault','k_trail_mirror','k_trail_rope','c_teahouse'])
  expect(fannJournalLinked(id=>id===missing?undefined:getRoom(id))).toBe(false);
 expect(fannJournalLinked(id=>{const r=getRoom(id);return r&&id==='k_trail_rope'?{...r,x:r.x+1}:r;})).toBe(false);
 const journal=questsForJournal(),q=journal.find(q=>q.id==='fann_trail')!,s=newSave();
 expect(journal).toHaveLength(22);expect(journal.filter(q=>q.id==='letters')).toHaveLength(1);
 const archiveOnly=newSave();archiveOnly.flags['q:letters']=2;
 expect(journal.find(q=>q.id==='letters')!.done(archiveOnly)).toBe(true);
 expect(questsDone(archiveOnly)).toEqual([0,21]);
 expect(journal.filter(q=>q.id==='fann_trail')).toHaveLength(1);
 expect(questState(s,q)).toBe('unknown');expect(q.progress!(s)).toEqual([0,4]);
 s.flags[F.rope]=1;s.flags[F.aligned]=1;
 expect(questState(s,q)).toBe('unknown');
 s.flags[F.quest]=3;expect(questState(s,q)).toBe('unknown');
 s.flags[F.quest]=1;expect(questState(s,q)).toBe('active');expect(q.progress!(s)).toEqual([0,4]);
 s.flags[F.chalk]=1;s.flags[F.rim]=-1;expect(q.progress!(s)).toEqual([1,4]);
 expect(Reflect.deleteProperty(s.flags,F.aligned)).toBe(true);expect(Reflect.deleteProperty(s.flags,F.rope)).toBe(true);s.flags[F.rim]=1;
 expect(q.progress!(s)).toEqual([2,4]);
 s.flags[F.aligned]=true as never;expect(q.progress!(s)).toEqual([3,4]);
 s.flags[F.rope]=1;expect(q.progress!(s)).toEqual([4,4]);expect(q.done(s)).toBe(false);
 const texts=new Set<string>();
 for(const lang of ['ru','tg','en'] as const){
  setLang(lang);s.routeGuidance='explore';const vague=q.hint(s);
  s.routeGuidance='hints';const hinted=q.hint(s);s.routeGuidance='help';const help=q.hint(s);
  expect(new Set([vague,hinted,help]).size).toBe(1);
  const before=structuredClone(s);texts.add(q.name);q.hint(s);q.progress!(s);expect(s).toEqual(before);
  for(const copy of [q.name,q.reward,q.after,vague,hinted,help]){
   expect([...copy].filter(c=>c!==' '&&!glyphDef(c))).toEqual([]);expect(wrapText(copy,200).length).toBeLessThanOrEqual(7);
  }
  expect(textWidth(q.name)).toBeLessThanOrEqual(154);
 }
 expect(texts.size).toBe(3);
 setLang('en');expect(q.hint(s)).toMatch(/Bat Hall/u);
 s.bosses.push('dark');expect(q.hint(s)).toMatch(/Somon/u);s.flags['boss:dark']=1;
 s.flags[F.quest]=2;expect(questState(s,q)).toBe('done');expect(questsDone(s)).toEqual([1,21]);
 const legacy=newSave();legacy.flags[F.quest]=2;expect(questState(legacy,q)).toBe('done');expect(q.progress!(legacy)).toEqual([4,4]);
 setLang('ru');
});
