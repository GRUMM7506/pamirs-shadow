import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {campEdge,enterCamp,healthy,leaveCampForGlacier,oldAfterDark,prepareGlacierTop,readCamp,riseCampApproach,toCampRestDeck,restAtCamp,leaveTea,speakAtCamp,finishCampConversation,toCampSeal,strikeCampSeal,seal,ledgeSecret,dropCampGlacierShaft, campToChasmGate,campToPeakGate,campExteriorDenial,turnBackThroughChasm,descendGlacierToActualWolf,waitForNormalWolfDeath,peak,chasm,fromGlacierToExteriorSeal,chooseCampTravel} from './fixtures/camp-native';
import {camp,glacier,ledge,oldParcel,glacierBoot,priorBosses} from './fixtures/glacier-native';
import {doubleOnly} from './fixtures/ice-native';
import {D,J,L,R,U} from './fixtures/well-native';
import {stepDown,straightUp} from './fixtures/measure-native';
quietPassages();

test.use({serviceWorkers:'block'});

test('Camp • real Glacier ascent and immediate ungated two-way safe resting shaft',async({page},info)=>{
  const j=await prepareGlacierTop(page,{bosses:priorBosses},'en',true);
  expect(await readCamp(page,[campEdge.glacier])).toMatchObject({room:glacier,feet:11,stone:[false],...oldParcel,...healthy});
  await enterCamp(j);
  const arrived=await readCamp(page,[campEdge.campGlacier]);
  expect(arrived).toMatchObject({room:camp,...oldParcel,...healthy,grounded:true,fighting:false,abilities:doubleOnly,
    seal:0,secret:[],stone:[false]});
  expect(arrived.visited).toContain(camp);
  expect(arrived.checkpoint).not.toBe(camp);
  expect(arrived.people.map(e=>e.id)).toEqual(['alpinist']);
  await j.capture(info,'camp-safe-native-arrival-from-glacier');
  await j.drive([],80);
  expect(await readCamp(page)).toMatchObject({room:camp,x:arrived.x,feet:arrived.feet,...healthy});
  await leaveCampForGlacier(j);
  expect(await readCamp(page)).toMatchObject({room:glacier,...healthy,abilities:doubleOnly,...oldParcel,seal:0,secret:[]});
  await j.capture(info,'camp-native-shaft-reciprocal-glacier');
});

test('Camp • trusted two-thumb ascent in a landscape mobile viewport does not grant gear',async({browser,baseURL},info)=>{
  const c=await browser.newContext({baseURL,viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await c.newPage();
    await auditTouches(page);
    const j=await prepareGlacierTop(page,{bosses:[...oldAfterDark,'leopard'],abilities:['hook']},'tg');
    await riseCampApproach(j);
    const t=new FannTouch(page,await c.newCDPSession(page));
    const advance=(n:number)=>j.drive([],n);
    const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const before=await audit();
    await t.stick(0,-40,2);
    await t.button('jump',1);
    await t.mask(BIT.up|BIT.jump);
    await advance(40);
    await t.release(false,advance);
    await advance(28);
    expect(await readCamp(page)).toMatchObject({room:camp,...healthy,grounded:true,abilities:['hook'],...oldParcel,seal:0,secret:[]});
    const after=await audit();
    expect(after).toMatchObject({synthetic:0,keyboard:before.keyboard,maxActive:2});
    expect(after.trusted.pointerdown??0).toBeGreaterThanOrEqual((before.trusted.pointerdown??0)+2);
    await j.capture(info,'camp-trusted-two-thumb-arrival-667');
  }finally{await c.close();}
});

test('Camp • actual samovar checkpoint and separate Madina and Zuhra stories survive a fresh Continue',async({page},info)=>{
  const j=await prepareGlacierTop(page,{bosses:oldAfterDark},'en');
  await enterCamp(j);
  await toCampRestDeck(j);
  const before=await readCamp(page);
  expect(before).toMatchObject({room:camp,abilities:doubleOnly,coins:41,secret:[],...healthy});
  expect(before.people.map(e=>e.id).sort()).toEqual(['alpinist','bolo']);
  await j.capture(info,'camp-quiet-samovar-rest-deck-before-use');
  await restAtCamp(page,j);
  await j.capture(info,'camp-real-samovar-menu-saved');
  await leaveTea(j);
  const first=await speakAtCamp(page,j,'alpinist');
  expect(first.speech?.[0]?.text).toContain('my partner fell ill');
  const afterMadina=await finishCampConversation(page,j);
  expect(afterMadina).toMatchObject({coins:41,secret:[],seal:0});
  const firstCartographer=await speakAtCamp(page,j,'bolo');
  expect(firstCartographer.speech?.length).toBeGreaterThan(0);
  await finishCampConversation(page,j);
  await j.boot();
  expect(await readCamp(page)).toMatchObject({room:camp,checkpoint:camp,feet:38,...oldParcel,...healthy,secret:[],seal:0});
  const again=await speakAtCamp(page,j,'alpinist');
  expect(again.speech?.[0]?.text).not.toBe(first.speech?.[0]?.text);
  expect(await finishCampConversation(page,j)).toMatchObject({coins:41,secret:[],seal:0});
  await j.capture(info,'camp-genuine-dialogue-repeat-after-continue');
});

test('Camp • one real same-side strike with Double persists before crossing; old Ledge discovery pays no coins',async({page},info)=>{
  const j=await prepareGlacierTop(page,{bosses:oldAfterDark,amulets:['sense'],equipped:['sense']});
  await enterCamp(j);
  await toCampRestDeck(j);
  await restAtCamp(page,j);
  await leaveTea(j);
  await dropCampGlacierShaft(j,[40,42,45]);
  await j.walk(1.5,.18);
  const closed=await readCamp(page,[campEdge.campLedge]);
  expect(closed).toMatchObject({room:camp,feet:45,seal:0,secret:[],preview:null,...oldParcel,...healthy});
  await j.drive([U],1);
  await j.drive([],17);
  expect(await readCamp(page)).toMatchObject({seal:0,secret:[],coins:41});
  await j.capture(info,'camp-concealed-west-masonry-before-strike');
  await strikeCampSeal(j);
  expect(await readCamp(page)).toMatchObject({room:camp,seal:1,secret:[],coins:41});
  expect(await j.save()).toMatchObject({saveId:camp,flags:{[seal]:1},coins:41,collected:expect.arrayContaining(oldParcel.collected)});
  expect((await j.save()).collected).not.toContain(ledgeSecret);
  await j.capture(info,'camp-real-double-qualified-internal-seal-open');
  await j.boot();
  await dropCampGlacierShaft(j,[40,42,45]);
  await j.through([L],ledge,160);
  await j.drive([],25);
  expect(await readCamp(page)).toMatchObject({room:ledge,feet:11,seal:1,secret:[ledgeSecret],coins:41,...healthy});
  await j.capture(info,'camp-west-secret-mouth-real-ledge-arrival');
  await j.drive([L],12);
  await j.through([R],camp,120);
  await j.drive([],28);
  expect(await readCamp(page)).toMatchObject({room:camp,feet:45,seal:1,secret:[ledgeSecret],coins:41,...healthy});
  // Actual crossing autosaves the discovery, not merely an open picture or hint.
  expect((await j.save()).collected.filter(k=>k===ledgeSecret)).toEqual([ledgeSecret]);
  await j.boot();
  expect(await readCamp(page)).toMatchObject({room:camp,checkpoint:camp,seal:1,secret:[ledgeSecret],coins:41,...healthy});
});

test('Camp • real Hook and a fake Double flag do not replace Double, nor does a mere old discovery',async({page},info)=>{
  const j=await prepareGlacierTop(page,{bosses:[...oldAfterDark,'leopard'],abilities:['hook'],
    flags:{'ab:double':8,'sim:ledge':1},collected:[...oldParcel.collected,ledgeSecret]});
  await enterCamp(j);
  await toCampSeal(j);
  await strikeCampSeal(j);
  await j.drive([L],85);
  const denied=await readCamp(page);
  expect(denied).toMatchObject({room:camp,feet:45,seal:0,secret:[ledgeSecret],coins:41,abilities:['hook'],preview:null,...healthy});
  expect(denied.visited).not.toContain(ledge);
  expect((await j.save()).flags[seal]??0).toBe(0);
  await j.capture(info,'camp-actual-seal-denies-fake-double-and-old-discovery');
});

test('Camp • recognized old broken-wall archive opens Ledge without granting Double or coins',async({page},info)=>{
  const j=await prepareGlacierTop(page,{bosses:[...oldAfterDark,'leopard'],abilities:['hook'],
    collected:[...oldParcel.collected,'wall:v_ledge:28,14']});
  await enterCamp(j);
  await toCampSeal(j);
  await j.through([L],ledge,140);
  await j.drive([],30);
  expect(await readCamp(page)).toMatchObject({room:ledge,feet:11,coins:41,abilities:['hook'],secret:[ledgeSecret],...healthy});
  await j.capture(info,'camp-old-wall-receipt-recognized-on-real-threshold');
});

test('Camp • real wolf death on the next Glacier visit respawns at the saved samovar without a surprise hit',async({page},info)=>{
  const j=await prepareGlacierTop(page,{bosses:oldAfterDark});
  await enterCamp(j);
  await toCampRestDeck(j);
  await restAtCamp(page,j);
  await leaveTea(j);
  await dropCampGlacierShaft(j,[40,42,45,48]);
  await leaveCampForGlacier(j);
  expect(await readCamp(page)).toMatchObject({room:glacier,feet:2,...healthy,checkpoint:camp});
  await descendGlacierToActualWolf(j);
  await j.capture(info,'camp-respawn-actual-glacier-wolf-before-fight');
  await waitForNormalWolfDeath(page,j);
  await j.drive([],100);
  const live=await readCamp(page);
  expect(live).toMatchObject({room:camp,checkpoint:camp,feet:38,grounded:true,hp:5,deaths:1,...oldParcel,coins:21,seal:0});
  const exported=await j.save();
  expect(exported).toMatchObject({room:camp,saveId:camp,deaths:1,coins:21,dropped:{room:glacier,amount:20},collected:oldParcel.collected});
  // Let the native coin HUD animation settle before recording the actual frame.
  await j.drive([],125);
  expect(await readCamp(page)).toMatchObject({room:camp,feet:38,hp:5,deaths:1,coins:21});
  await j.capture(info,'camp-samovar-real-wolf-death-restored-safe-without-input');
  await j.boot();
  expect(await readCamp(page)).toMatchObject({room:camp,checkpoint:camp,feet:38,grounded:true,hp:5,deaths:1,coins:21});
});

test('Camp • recognized archived Leopard opens the finished Peak hatch both ways without starting a fight',async({page},info)=>{
  const j=await prepareGlacierTop(page,{bosses:[...oldAfterDark,'leopard'],flags:{'boss:leopard':0},abilities:['hook']});
  await enterCamp(j);
  await campToPeakGate(j);
  await straightUp(j,camp,2);
  await j.through([J],peak,55);
  await j.drive([],34);
  expect(await readCamp(page)).toMatchObject({room:peak,feet:29,grounded:true,...healthy,fighting:false,coins:41,abilities:['hook']});
  await j.capture(info,'camp-archived-leopard-native-peak-entry');
  await j.walk(44.5,.18);
  await stepDown(j,peak,31);
  await j.drive([D,J],1);
  await j.through([],camp,65);
  await j.drive([],30);
  expect(await readCamp(page)).toMatchObject({room:camp,grounded:true,...healthy,coins:41,abilities:['hook']});
  await j.capture(info,'camp-post-leopard-reverse-from-peak');
});

test('Camp • malformed Leopard flag bars the Peak from both physical sides, even with late movement kit',async({page},info)=>{
  const late={pamir_relief_done:1,p_return_report_sent:1,'boss:leopard':-2};
  const j=await prepareGlacierTop(page,{bosses:oldAfterDark,flags:late,abilities:['dash','double','hook','wall','pogo']});
  await enterCamp(j);
  await campToPeakGate(j);
  await j.drive([J],55);
  expect(await readCamp(page)).toMatchObject({room:camp,gates:expect.arrayContaining([[...campEdge.campPeak]]),...healthy,fighting:false,flags:late});
  await j.capture(info,'camp-negative-peak-late-movement-does-not-open-grate');
  expect((await readCamp(page)).visited).not.toContain(peak);
  await campExteriorDenial(page,peak);
  await j.drive([],14);
  await j.drive([D,J],1);
  await j.drive([],50);
  expect(await readCamp(page)).toMatchObject({room:peak,gates:expect.arrayContaining([[...campEdge.peakCamp]]),...healthy,fighting:false,flags:late});
  await j.capture(info,'camp-negative-peak-bounded-exterior-physical-grate');
});

const chasmProof={pamir_relief_done:1,p_return_report_sent:1,'ab:hook':10};
for(const missing of ['pamir_relief_done','p_return_report_sent','hook',null] as const){
  test('Camp • Chasm alternate pair '+(missing?'blocks missing '+missing:'uses all three actual proofs, independent of Leopard'),async({page},info)=>{
    const flags={...chasmProof,...(missing&&missing!=='hook'?{[missing]:0}:{})};
    const abilities:('double'|'hook')[]=missing==='hook'?['double']:['double','hook'];
    const j=await prepareGlacierTop(page,{bosses:oldAfterDark,flags,abilities});
    await enterCamp(j);
    await campToChasmGate(page,j);
    if(missing){
      await j.drive([R],110);
      const s=await readCamp(page);
      expect(s).toMatchObject({room:camp,feet:28,abilities,flags,preview:null,...healthy,gates:expect.arrayContaining([[...campEdge.campChasm]])});
      expect(s.visited).not.toContain(chasm);
      await campExteriorDenial(page,chasm);
      await j.drive([],12);
      await j.drive([L],110);
      expect(await readCamp(page)).toMatchObject({room:chasm,feet:28,abilities,flags,preview:null,...healthy,
        gates:expect.arrayContaining([[...campEdge.chasmCamp]])});
      await j.capture(info,'camp-closed-chasm-boundary-missing-'+missing);
      return;
    }
    await j.through([R],chasm,100);
    await j.drive([],26);
    expect(await readCamp(page)).toMatchObject({room:chasm,feet:28,...healthy,abilities,flags,fighting:false});
    await j.capture(info,'camp-authorized-dry-chasm-arrival');
    await turnBackThroughChasm(page,j);
    expect(await readCamp(page)).toMatchObject({room:camp,feet:28,...healthy,abilities,flags,coins:41,seal:0,secret:[]});
    await j.capture(info,'camp-real-return-from-chasm-on-the-late-work-deck');
  });
}

test('Camp • impossible old address does not grant Double, Hook, Leopard, or a discovered passage',async({page})=>{
  const flags={'ab:double':77,'ab:hook':77,'boss:leopard':-6,[seal]:-1,p_watch_route_ready:-1};
  const j=await glacierBoot(page,camp,{abilities:[],bosses:oldAfterDark,flags,collected:[...oldParcel.collected,ledgeSecret]});
  await j.boot();
  expect(await readCamp(page)).toMatchObject({room:'p_kishlak',checkpoint:'p_kishlak',feet:8,abilities:[],flags,coins:41,
    bosses:oldAfterDark,secret:[ledgeSecret],...healthy});
});

test('Camp • healthy old Ledge climb and a real outside strike cannot open unrevealed masonry',async({page},info)=>{
  const j=await prepareGlacierTop(page,{bosses:[...oldAfterDark,'leopard'],abilities:['double','hook'],amulets:['sense'],equipped:['sense']});
  await fromGlacierToExteriorSeal(page,j);
  await j.walk(88.4,.22);
  await strikeCampSeal(j);
  await j.drive([R],90);
  const denied=await readCamp(page);
  expect(denied).toMatchObject({room:ledge,feet:11,gates:expect.arrayContaining([[...campEdge.ledgeCamp]]),
    seal:0,secret:[],preview:null,coins:41,...healthy});
  expect(denied.visited).not.toContain(camp);
  await j.capture(info,'camp-true-old-ledge-climb-and-outside-strike-stay-closed');
});

test('Camp • after Leopard Madina is not duplicated and the old Hisor map arrives only after the last Zuhra line',async({page},info)=>{
  const flags={'talk:z1':1,'talk:z2':1,'talk:z3':1};
  const j=await prepareGlacierTop(page,{bosses:[...oldAfterDark,'leopard'],abilities:['hook'],flags},'tg');
  await enterCamp(j);
  await toCampRestDeck(j);
  expect((await readCamp(page)).people.map(e=>e.id)).toEqual(['bolo']);
  await restAtCamp(page,j);
  await leaveTea(j);
  const talk=await speakAtCamp(page,j,'bolo');
  expect(talk.speech).toHaveLength(2);
  expect(talk.speech?.[0]?.text).toContain('Мадина');
  for(let i=0;i<6&&(await readCamp(page)).line===0;i++){
    await j.drive(['Enter'],1);
    await j.drive([],17);
    expect((await readCamp(page)).flags['map:hisor']??0).toBe(0);
  }
  const unfinished=await readCamp(page);
  expect(unfinished.line).toBe(1);
  expect(unfinished.flags['map:hisor']??0).toBe(0);
  await j.drive([],140);
  expect(await readCamp(page)).toMatchObject({line:1,coins:41});
  expect((await readCamp(page)).flags['map:hisor']??0).toBe(0);
  await j.capture(info,'camp-after-leopard-tajik-zuhra-map-dialogue');
  await j.boot();
  await speakAtCamp(page,j,'bolo');
  const done=await finishCampConversation(page,j);
  expect(done).toMatchObject({flags:{...flags,'talk:z4':1,'map:hisor':1},coins:41,secret:[],seal:0});
  await j.boot();
  const reloaded=await readCamp(page);
  expect(reloaded.people.map(e=>e.id)).toEqual(['bolo']);
  expect(reloaded.flags).toMatchObject({'talk:z4':1,'map:hisor':1});
  const storedBeforeIdle=await j.save();
  const afterwards=await speakAtCamp(page,j,'bolo');
  expect(afterwards.speech).toHaveLength(1);
  expect(afterwards.speech?.[0]?.text).toContain('Ҷойи холӣ дар харита');
  expect(await finishCampConversation(page,j)).toMatchObject({flags:{'talk:z4':1,'map:hisor':1},coins:41,seal:0,secret:[],writes:reloaded.writes});
  expect(await j.save()).toEqual(storedBeforeIdle);
});

test('Camp • native samovar return trip goes only to a previously visited teahouse',async({page},info)=>{
  const destination='v_camp';
  const j=await prepareGlacierTop(page,{bosses:oldAfterDark,visited:[destination]},'tg');
  await enterCamp(j);
  await toCampRestDeck(j);
  await restAtCamp(page,j);
  await chooseCampTravel(page,j,destination);
  const stops=(await readCamp(page)).travelStops;
  expect(stops).toEqual(expect.arrayContaining([camp,destination]));
  expect(stops).not.toContain('c_teahouse');
  await j.capture(info,'camp-tajik-travel-menu-valid-visited-varzob-tea');
  await j.drive(['Enter'],1);
  await j.drive([],35);
  expect(await readCamp(page)).toMatchObject({room:destination,checkpoint:destination,grounded:true,...oldParcel,...healthy,seal:0,secret:[],abilities:doubleOnly});
  expect(await j.save()).toMatchObject({room:destination,saveId:destination,abilities:doubleOnly,coins:41});
});
