// Disposable current-world completion denominator fixture; no actual user saves.
import { afterEach, expect, test, vi } from 'vitest';
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();vi.resetModules();});
test('Expedition completion accounting preserves historical receipt and badge snapshots',async()=>{
  vi.stubEnv('PAMIR_WORLD','expedition');vi.resetModules();
  // The achievement module imports menu frame artwork in Node; only its drawing
  // surface is a sink. Receipt, completion and achievement storage stay real.
  const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,set:()=>true,apply:()=>sink,construct:()=>sink as object});
  vi.stubGlobal('OffscreenCanvas',sink);
  vi.stubGlobal('ImageData',class{readonly data:Uint8ClampedArray;constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}});
  const {newSave,deserialize,serialize,STORE}=await import('../src/game/save');
  const {allRooms}=await import('../src/world/world');
  const {parseRoom}=await import('../src/world/room');
  const {CAMP_LEDGE_PASSAGE_KEY,isAuthoredPamirCamp}=await import('../src/world/pamir-camp-route');
  const {ABILITIES}=await import('../src/game/player');
  const {FRESCO_IDS}=await import('../src/game/lore');
  const {amuletCatalog}=await import('../src/game/amulets');
  const {BOSS_IDS,completion,secretsFound,roomsSeen}=await import('../src/game/completion');
  const {questsForJournal,questsDone,lettersDelivered}=await import('../src/game/quests');
  const {RAFIK_ENVELOPE_IDS,RESTORED_LETTER_RECIPIENTS,letterReceipt,letterPossession,freshLetterDelivery,freshLettersReport}=await import('../src/story/expedition-rafik-letters');
  const {ACHIEVEMENTS,unlockedSet,checkAchievements}=await import('../src/ui/achievements');
  const s=newSave();s.abilities=[...ABILITIES];s.bosses=[...BOSS_IDS];s.frescoes=[...FRESCO_IDS];
  s.amulets=amuletCatalog(true).map(a=>a.id);s.equipped=['lens'];s.coins=4321;s.maxHp=11;s.heartShards=2;s.lightMax=8;
  const rooms=allRooms();s.visited=rooms.map(r=>r.id);
  // Do not generate fake collectible IDs; the runtime uses authored keys when present.
  s.collected=[...new Set(rooms.flatMap(r=>[
    ...parseRoom(r).ents.filter(e=>['heart','vessel','secret'].includes(e.type)).map(e=>typeof e.key==='string'&&e.key?e.key:`${e.type}:${r.id}:${e.x},${e.y}`),
    ...(isAuthoredPamirCamp(r)?[CAMP_LEDGE_PASSAGE_KEY]:[]),
  ]))];
  for(const b of BOSS_IDS)s.flags['boss:'+b]=1;
  for(const f of ['market_awning','c_dispatch_dash','c_dispatch_signal','c_dispatch_called','c_dispatch_done','c_caller_shutter','c_caller_met','c_depot_gate','qi:let_bobo','talk:q_let_bobo',
    'c_rating_start','c_rating_report','c_rating_gate','c_rating_wheel','c_service_bridge_hatch','c_address_return','c_house_lit',
    'talk:line4:walk','c_manizha_printed','talk:line4:firstBus','talk:expedition:fare','v_road_done','v_float_delivered','l_lantern_lit','l_boat_log','qi:flood_record','lambs:reward'])s.flags[f]=1;
  for(const id of ['market_measure','flooded_home','flood_record','mill_flour','observatory','tugai_survey','asht_water'])s.flags['q:'+id]=2;
  // Three real old deliveries can coexist with already complete Expedition journal.
  s.flags['q:letters']=1;
  for(const id of ['bobo','spelunker','alpinist']){s.flags[letterPossession(id)]=1;s.flags[letterReceipt(id)]=1;}
  const missing=['rafik_rating','stone','line','fann_trail','boot'];
  const mem=new Map<string,string>();vi.stubGlobal('localStorage',{getItem:(k:string)=>mem.get(k)??null,setItem:(k:string,v:string)=>mem.set(k,v),removeItem:(k:string)=>mem.delete(k)});
  const badgeKey='expedition4:'+STORE.ach;
  mem.set(badgeKey,JSON.stringify(['hundred','errands']));
  const old=deserialize(serialize(s));const original=structuredClone(old);
  expect(old).toEqual(s);expect(roomsSeen(old)[0]).toBe(roomsSeen(old)[1]);expect(secretsFound(old)[0]).toBe(secretsFound(old)[1]);
  expect(questsForJournal().filter(q=>!q.done(old)).map(q=>q.id)).toEqual(missing);
  expect(questsDone(old)).toEqual([15,20]);expect(completion(old,true)).toBe(99);expect(lettersDelivered(old)).toBe(3);
  for(const id of missing)expect(old.flags['q:'+id]).toBeUndefined();
  for(const id of ['hundred','errands'])expect(ACHIEVEMENTS.find(a=>a.id===id)!.check!(old)).toBe(false);
  // Actual achievement code, toast sentinel suppresses only presentation; no save writes.
  checkAchievements({save:old,rush:null,disposablePreview:false,toast:{}} as Parameters<typeof checkAchievements>[0]);
  expect([...unlockedSet()]).toEqual(expect.arrayContaining(['hundred','errands']));expect(old).toEqual(original);
  for(const [i,id] of missing.entries()){
    // Model later completed historical receipt snapshots, not dialogue or gifts.
    if(id==='boot'){
      for(const f of ['fj_sharif_open','fj_sharif_heard','fj_sharif_fixed','fj_sharif_tested','fj_sharif_call'])old.flags[f]=1;
    } else old.flags['q:'+id]=2;
    expect(questsDone(old)).toEqual([16+i,20]);expect(completion(old,true)).toBe(i===missing.length-1?100:99);
  }
  expect(old.coins).toBe(original.coins);expect(old.maxHp).toBe(original.maxHp);expect(old.collected).toEqual(original.collected);
  expect(old.amulets).toEqual(original.amulets);expect(old.heartShards).toBe(original.heartShards);expect(old.lightMax).toBe(original.lightMax);
  // Imported valid old completed eight-letter save: restored quest does not change denominator or repay its existing heart.
  const mail=deserialize(serialize(old));mail.flags['q:letters']=2;
  for(const id of RAFIK_ENVELOPE_IDS)mail.flags[letterReceipt(id)]=1;
  expect(lettersDelivered(mail)).toBe(8);expect(questsDone(mail)).toEqual([20,20]);expect(completion(mail,true)).toBe(100);
  expect(freshLettersReport(mail)).toBe(false);
  for(const id of RESTORED_LETTER_RECIPIENTS)expect(freshLetterDelivery(mail,id)).toBe(false);
  expect(ACHIEVEMENTS.find(a=>a.id==='postman')!.check!(mail)).toBe(true);
},120_000);
