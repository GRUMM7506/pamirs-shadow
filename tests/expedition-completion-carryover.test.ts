// Disposable current-world completion denominator fixture; no actual user saves.
import { afterEach, expect, test, vi } from 'vitest';
import type {Play} from '../src/game/play';
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();vi.resetModules();});
test('Expedition completion accounting preserves historical receipt and badge snapshots',async()=>{
  vi.stubEnv('PAMIR_WORLD','expedition');vi.resetModules();
  // The achievement module imports menu frame artwork in Node; only its drawing
  // surface is a sink. Receipt, completion and achievement storage stay real.
  const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,set:()=>true,apply:()=>sink,construct:()=>sink as object});
  vi.stubGlobal('OffscreenCanvas',sink);
  vi.stubGlobal('ImageData',class{readonly data:Uint8ClampedArray;constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}});
  const {newSave,deserialize,serialize,STORE}=await import('../src/game/save');
  const {allRooms,getRoom}=await import('../src/world/world');
  const {parseRoom}=await import('../src/world/room');
  const {CAMP_LEDGE_PASSAGE_KEY,isAuthoredPamirCamp}=await import('../src/world/pamir-camp-route');
  const {ABILITIES,Player}=await import('../src/game/player');
  const {Input,BIT}=await import('../src/engine/input');
  const {Camera}=await import('../src/engine/camera');
  const {Rng}=await import('../src/engine/rng');
  const {WoolYard}=await import('../src/game/entities/wool-yard');
  const {ShearsYard}=await import('../src/game/entities/shears-yard');
  const {YARN_QUEST:YQ,YARN_TWIST:YT,YARN_FLOCK:YF,yarnAccept,yarnFinish,yarnReady}=await import('../src/story/expedition-yarn-quest');
  const {WOOL_CANOPY}=await import('../src/story/expedition-wool');
  const {SHEARS_SETTLED}=await import('../src/story/expedition-shears');
  const {SHEARS_TALLY}=await import('../src/world/expedition-shears');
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
  // Historical old repairs and old tally are genuine authored prerequisites.
  // A later Yarn errand may reuse them but cannot inherit new observation receipts.
  expect(parseRoom(getRoom('a_shears')!).ents.some(e=>e.key===SHEARS_TALLY.key)).toBe(true);
  s.collected.push(SHEARS_TALLY.key);
  Object.assign(s.flags,{[WOOL_CANOPY]:1,[SHEARS_SETTLED]:1,'design:west':1,'talk:u1':1,a_water_flowing:1});
  for(const b of BOSS_IDS)s.flags['boss:'+b]=1;
  for(const f of ['market_awning','c_dispatch_dash','c_dispatch_signal','c_dispatch_called','c_dispatch_done','c_caller_shutter','c_caller_met','c_depot_gate','qi:let_bobo','talk:q_let_bobo',
    'c_rating_start','c_rating_report','c_rating_gate','c_rating_wheel','c_service_bridge_hatch','c_address_return','c_house_lit',
    'talk:line4:walk','c_manizha_printed','talk:line4:firstBus','talk:expedition:fare','v_road_done','v_float_delivered','l_lantern_lit','l_boat_log','qi:flood_record','lambs:reward'])s.flags[f]=1;
  for(const id of ['market_measure','flooded_home','flood_record','mill_flour','observatory','tugai_survey','asht_water'])s.flags['q:'+id]=2;
  // Three real old deliveries can coexist with already complete Expedition journal.
  s.flags['q:letters']=1;
  for(const id of ['bobo','spelunker','alpinist']){s.flags[letterPossession(id)]=1;s.flags[letterReceipt(id)]=1;}
  const missing=['rafik_rating','stone','line','fann_trail','boot','yarn'];
  const mem=new Map<string,string>();vi.stubGlobal('localStorage',{getItem:(k:string)=>mem.get(k)??null,setItem:(k:string,v:string)=>mem.set(k,v),removeItem:(k:string)=>mem.delete(k)});
  const badgeKey='expedition4:'+STORE.ach;
  mem.set(badgeKey,JSON.stringify(['hundred','errands']));
  const old=deserialize(serialize(s));const original=structuredClone(old);
  expect(old).toEqual(s);expect(roomsSeen(old)[0]).toBe(roomsSeen(old)[1]);expect(secretsFound(old)[0]).toBe(secretsFound(old)[1]);
  expect(questsForJournal().filter(q=>!q.done(old)&&q.id!=='letters').map(q=>q.id)).toEqual(missing);
  const lettersNote=questsForJournal().find(q=>q.id==='letters')!;
  expect(lettersNote.known(old)).toBe(true);expect(lettersNote.progress!(old)).toEqual([3,8]);
  expect(questsDone(old)).toEqual([15,21]);expect(completion(old,true)).toBe(99);expect(lettersDelivered(old)).toBe(3);
  for(const id of missing)expect(old.flags['q:'+id]).toBeUndefined();
  for(const id of ['hundred','errands'])expect(ACHIEVEMENTS.find(a=>a.id===id)!.check!(old)).toBe(false);
  // Actual achievement code, toast sentinel suppresses only presentation; no save writes.
  checkAchievements({save:old,rush:null,disposablePreview:false,toast:{}} as Parameters<typeof checkAchievements>[0]);
  expect([...unlockedSet()]).toEqual(expect.arrayContaining(['hundred','errands']));expect(old).toEqual(original);
  for(const [i,id] of missing.slice(0,-1).entries()){
    // Model later completed historical receipt snapshots, not dialogue or gifts.
    if(id==='boot'){
      for(const f of ['fj_sharif_open','fj_sharif_heard','fj_sharif_fixed','fj_sharif_tested','fj_sharif_call'])old.flags[f]=1;
    } else old.flags['q:'+id]=2;
    expect(questsDone(old)).toEqual([16+i,21]);expect(completion(old,true)).toBe(99);
  }
  // Yarn is not a hypothetical q:yarn=2 snapshot. Use its production acceptance
  // and report writers, with actual current-world actor evidence earned in between.
  // The copied old room addresses are fixture spawn locations, not a continuous
  // campaign route. The browser scenario separately tests the Umed conversations.
  expect(questsDone(old)).toEqual([20,21]);expect(yarnFinish(old)).toBe(false);
  expect(old.flags[YT]).toBeUndefined();expect(old.flags[YF]).toBeUndefined();expect(yarnAccept(old)).toBe(true);
  expect(old.flags[YQ]).toBe(1);expect(yarnReady(old)).toBe(false);
  expect(questsDone(old)).toEqual([20,21]);expect(completion(old,true)).toBe(99);
  let writes=0;
  const local=(room:string,actor:InstanceType<typeof WoolYard>|InstanceType<typeof ShearsYard>,tx:number)=>{
    const def=getRoom(room)!,map=parseRoom(def).map,input=new Input(),player=new Player(),cam=new Camera(),rng=new Rng(3);
    player.place(tx*16-player.body.w/2,11*16-player.body.h);cam.setBounds(map.pw,map.ph);cam.snap(player.cx,player.cy);
    const host={def,map,input,player,cam,save:old,slot:0,disposablePreview:false,rush:false,hp:old.maxHp,deathT:0,respawnT:0,modal:null,
      game:{settings:{lang:'en'},input},has:(a:typeof old.abilities[number])=>old.abilities.includes(a),
      anchors:()=>[],wind:()=>0,current:()=>0,event:()=>{},toastMsg:()=>{},autosave:()=>{writes++;}} as unknown as Play;
    const tick=(n:number,...actions:(keyof typeof BIT)[])=>{for(let i=0;i<n;i++){
      input.feed(actions.reduce((a,b)=>a|BIT[b],0));player.update(host);actor.t++;actor.update(host);
      cam.update(player.cx,player.cy,player.facing,player.body.vx,rng);
    }};
    const walk=(to:number)=>{for(let i=0;i<250;i++){const d=to-player.cx/16;if(Math.abs(d)<.26&&Math.abs(player.body.vx)<=.45)return;
      tick(1,...(Math.abs(d)<.25?[]:d<0?['left']as const:['right']as const));}
      throw Error('Cannot reach actual Yarn fixture station '+to);};
    const up=()=>{tick(1);tick(1,'up');tick(1);};tick(5);
    return {tick,walk,up};
  };
  const wool=local('a_wool',new WoolYard(),46.5);
  wool.up();wool.walk(43.5);wool.up();expect(old.flags[YT]).toBeUndefined();
  wool.walk(49.5);wool.up();expect(old.flags[YT]).toBe(1);
  expect(yarnReady(old)).toBe(false);expect(writes).toBe(1);
  const flockActor=new ShearsYard(),flock=local('a_shears',flockActor,43.5);
  flock.up();flock.walk(72.5);expect(old.flags[YF]).toBeUndefined();
  for(let i=0;i<140&&!old.flags[YF];i++)flock.tick(1);
  expect(old.flags[YF]).toBe(1);expect(flockActor.heads).toEqual([4,4,4]);expect(writes).toBe(2);
  expect(yarnReady(old)).toBe(true);expect(old.flags[YQ]).toBe(1);
  expect(questsDone(old)).toEqual([20,21]);expect(completion(old,true)).toBe(99);
  expect(yarnFinish(old)).toBe(true);expect(old.flags[YQ]).toBe(2);expect(yarnFinish(old)).toBe(false);
  expect(yarnAccept(old)).toBe(false);expect(questsDone(old)).toEqual([21,21]);expect(completion(old,true)).toBe(100);
  expect(deserialize(serialize(old)).flags).toMatchObject({[YQ]:2,[YT]:1,[YF]:1,[WOOL_CANOPY]:1,[SHEARS_SETTLED]:1});
  expect(Object.entries(original.flags).every(([k,v])=>old.flags[k]===v)).toBe(true);
  checkAchievements({save:old,rush:null,disposablePreview:false,toast:{}} as Parameters<typeof checkAchievements>[0]);
  expect([...unlockedSet()]).toEqual(expect.arrayContaining(['hundred','errands']));
  expect(old.collected.filter(k=>k===SHEARS_TALLY.key)).toHaveLength(1);
  expect(old.coins).toBe(original.coins);expect(old.maxHp).toBe(original.maxHp);expect(old.collected).toEqual(original.collected);
  expect(old.amulets).toEqual(original.amulets);expect(old.heartShards).toBe(original.heartShards);expect(old.lightMax).toBe(original.lightMax);
  // Imported valid old completed eight-letter save: restored quest does not change denominator or repay its existing heart.
  const mail=deserialize(serialize(old));mail.flags['q:letters']=2;
  for(const id of RAFIK_ENVELOPE_IDS)mail.flags[letterReceipt(id)]=1;
  expect(lettersNote.done(mail)).toBe(true);expect(lettersNote.progress!(mail)).toEqual([8,8]);
  expect(lettersDelivered(mail)).toBe(8);expect(questsDone(mail)).toEqual([21,21]);expect(completion(mail,true)).toBe(100);
  expect(freshLettersReport(mail)).toBe(false);
  for(const id of RESTORED_LETTER_RECIPIENTS)expect(freshLetterDelivery(mail,id)).toBe(false);
  expect(ACHIEVEMENTS.find(a=>a.id==='postman')!.check!(mail)).toBe(true);
},120_000);
