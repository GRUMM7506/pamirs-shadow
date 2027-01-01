import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import type {SaveData} from '../src/game/save';
import {acceptedTouch,auditTouches,dry} from './fixtures/well-native';
import {FANN_TRAIL as F} from '../src/world/fann-trail';
import {actualTalk,advanceTalk,approachActor,bats,batsBoot,crystal,dark,done,echo,entry,entryBottom,fromCrystalShoulder,joinBats,L,letter,maze,R,readBats,reply,returnEntry,scheme,somon,song,U,toCrystalShoulder,toEntryDeck,toMazeShelf,toRefuge,useAllFuel,v3} from './fixtures/bats-native';
quietPassages();

test.use({serviceWorkers:'block'});

test('Bats • genuine lower Cave Mouth hatch and upper return need no Light or mobility',async({page},info)=>{
  const j=await batsBoot(page,entry,{routeGuidance:'explore'});
  expect(await j.boot()).toMatchObject({room:entry,...dry});
  await joinBats(j);
  const first=await readBats(page);
  expect(first).toMatchObject({room:bats,feet:3,hp:5,abilities:[],
    flags:{[F.quest]:0,[echo]:0,[song]:0},npcRoomHasMarks:false,locked:false,coins:41});
  expect(first.activeGates).toEqual(expect.arrayContaining([expect.objectContaining({x:0,y:23,h:5})]));
  await j.capture(info,'bats-ordinary-real-cave-mouth-drop');
  await j.drive([],155);
  expect(await j.state()).toMatchObject({room:bats,bottom:3,hp:5,deaths:0});
  await toEntryDeck(j);
  await returnEntry(j);
  await j.capture(info,'bats-camera-settles-after-real-cave-mouth-return');
});

test('Bats • the old western one-tile chute is supported stone with Wall, Pogo and Light',async({page},info)=>{
  const j=await batsBoot(page,entry,{abilities:['wall','pogo','light'],routeGuidance:'explore'});
  await j.boot();
  await joinBats(j);
  await toEntryDeck(j);

  // Actual lower entrance and f11 gallery, never teleport to the former hole.
  await j.axes('Reach the ordinary westward roost takeoff',bats,[[L,'x','less',129.55,380,true]]);
  await j.drive([L,'Space'],11);
  await j.drive([L],31);
  await j.axes('Reach the former chute along its real upper ledge',bats,[[L,'x','less',62,520,true]]);
  await j.drive([L],17);
  const lip=await readBats(page,[[61,11,1,9]]);
  expect(lip,JSON.stringify(lip)).toMatchObject({room:bats,feet:11,onGround:true,hp:5,deaths:0,
    stone:[true],abilities:['wall','pogo','light']});
  expect(lip.x).toBeGreaterThan(61);
  expect(lip.x).toBeLessThan(62);
  await j.capture(info,'bats-r2-grounded-stone-at-former-west-chute');

  // A real down hold and timed downward strike from an ordinary jump can
  // neither slip the old opening nor break this load-bearing abutment.
  await j.drive([L,'ArrowDown'],45);
  await j.stand(bats,11);
  await j.drive(['Space'],24);
  await j.drive([L,'ArrowDown','KeyX','KeyV'],24);
  await j.drive([],48);
  await j.stand(bats,11);
  expect(await readBats(page,[[61,11,1,9]])).toMatchObject({stone:[true],hp:5,deaths:0,room:bats,feet:11});
  await j.axes('Back away freely to the real staircase',bats,[[R,'x','more',76.3,120,true]]);
  await j.drive([],3);
  await j.stand(bats,11);
  await j.capture(info,'bats-r2-backed-out-to-the-real-refuge-stair');

  // Finish the real conventional route, not a forced scene load.
  await j.axes('Return toward the ordinary plank crossing',bats,[[R,'x','more',124.65,390,true]]);
  await j.drive([R,'Space'],12);
  await j.drive([R],35);
  await j.axes('Return to the f11 Cave Mouth ladder',bats,[[R,'x','more',163.7,350,true]]);
  await j.drive([],16);
  await returnEntry(j);
  await j.capture(info,'bats-r2-real-cave-mouth-return-after-west-stone');
});

for(const bossState of ['history','raw'] as const){
  test('Bats • Dark '+bossState+' moves Vadim to actual Somon and old unsung scene resumes first',async({page},info)=>{
    const flags:SaveData['flags']={[v3]:1,[song]:0,[F.quest]:0};
    if(bossState==='raw')flags[dark]=1;
    const j=await batsBoot(page,somon,{abilities:['light'],flags,bosses:bossState==='history'?['dark']:[]},'en');
    expect(await j.boot()).toMatchObject({room:somon,...dry});
    const first=await approachActor(page,j,somon);
    expect(first?.size).toBe(4);
    expect(await readBats(page)).toMatchObject({flags:{[song]:0,[F.quest]:0},coins:41});
    await advanceTalk(page,j,true);
    expect(await readBats(page)).toMatchObject({flags:{[song]:0,[F.quest]:0},coins:41});
    await j.capture(info,'bats-somon-last-song-line-still-unconfirmed-'+bossState);
    await advanceTalk(page,j);
    expect(await readBats(page)).toMatchObject({flags:{[song]:1,[v3]:1,[F.quest]:0},coins:41});
    const offer=await approachActor(page,j,somon);
    expect(offer?.size).toBe(3);
    expect(offer?.lines.join(' ')).toMatch(/Mavluda|Мавлуда/u);
    await advanceTalk(page,j);
    expect(await readBats(page)).toMatchObject({flags:{[song]:1,[v3]:1,[scheme]:1,[F.quest]:1,[F.rope]:0},coins:41});
    await j.boot();
    await j.walk(22.45,.20);
    await j.drive([U],1);
    await j.drive([],18);
    const next=await actualTalk(page);
    if(next){expect(next.lines).not.toEqual(first?.lines);await advanceTalk(page,j);}
    expect(await readBats(page)).toMatchObject({flags:{[song]:1,[F.quest]:1},coins:41});
  });
}

test('Bats • a genuine old Somon slot keeps the Old Mine letter independent of the scheme',async({page},info)=>{
  const flags:SaveData['flags']={[dark]:1,[song]:1,[v3]:1,[letter]:1};
  const j=await batsBoot(page,somon,{abilities:['light'],bosses:['dark'],flags});
  await j.boot();
  const delivered=await approachActor(page,j,somon);
  expect(delivered?.lines.join(' ')).toMatch(/письм|мам/u);
  await advanceTalk(page,j,true);
  expect(await readBats(page)).toMatchObject({flags:{[reply]:0,[F.quest]:0},coins:41});
  await advanceTalk(page,j);
  expect(await readBats(page)).toMatchObject({flags:{[reply]:1,[F.quest]:0,[song]:1},coins:66});
  const offer=await approachActor(page,j,somon);
  expect(offer?.lines.join(' ')).toMatch(/насечки Мавлуды.+Возьми схему/u);
  if(await actualTalk(page))await advanceTalk(page,j);
  expect(await readBats(page)).toMatchObject({flags:{[reply]:1,[F.quest]:1,[song]:1},coins:66});
  await j.capture(info,'bats-somon-old-letter-stays-distinct-from-scheme');
});

test('Bats • genuine repeatable roost damage retains the old Cave Mouth checkpoint and one coin drop',async({page},info)=>{
  test.setTimeout(135_000);
  const oldHeart='heart:r_deep:5,3';
  const j=await batsBoot(page,entry,{coins:41,heartShards:1,collected:[oldHeart]});
  await j.boot();
  await j.walk(24.5,.16);
  await j.drive(['ArrowUp'],1);
  await expect.poll(async()=>{
    await j.drive([],4);
    return page.evaluate(()=>{
      const m=(window as unknown as {__game:import('../src/game/game').Game}).__game.scene as import('../src/game/play').Play;
      const tea=m.modal as null|{sp?:{sitting:boolean};t?:number};
      return !!tea?.sp?.sitting&&(tea.t??0)>=12;
    });
  }).toBe(true);
  expect(await j.save()).toMatchObject({room:entry,saveId:entry,coins:41,heartShards:1,collected:[oldHeart],deaths:0});
  await j.drive(['Escape'],3);
  await j.drive([],15);
  expect((await readBats(page)).modal).toBe(false);
  await joinBats(j);
  await toEntryDeck(j);
  await j.axes('Bat warning on the actual upper deck',bats,[['ArrowLeft','x','less',130.58,250,true]]);
  const tone=await readBats(page);
  expect(tone).toMatchObject({room:bats,onGround:true,feet:11,hp:5,deaths:0});
  expect(tone.threats).toHaveLength(3);
  expect(tone.threats.some(t=>t.mode===1||t.tell>0)).toBe(true);
  await j.capture(info,'bats-actual-roost-warning');
  const hit=await page.evaluate(()=>{
    const g=(window as unknown as {__game:import('../src/game/game').Game}).__game;
    const hearts:number[]=[];
    for(let f=0;f<900;f++){
      const p=g.scene as import('../src/game/play').Play;
      if(p.def.id!=='k_bats'||p.deathT>0)break;
      const before=p.hp;
      g.update();
      if(p.hp<before)hearts.push(p.hp);
    }
    const p=g.scene as import('../src/game/play').Play;
    return {hearts,room:p.def.id,deaths:p.save.deaths,state:p.player.state};
  });
  expect(hit).toMatchObject({hearts:[4,3,2,1,0],room:bats,deaths:1,state:'dead'});
  await j.capture(info,'bats-genuine-death-to-live-roost');
  await j.drive([],245);
  expect(await j.state()).toMatchObject({room:entry,checkpoint:entry,hp:5,bottom:11,coins:21,deaths:1,collected:[oldHeart]});
  expect(await j.save()).toMatchObject({room:entry,saveId:entry,coins:21,heartShards:1,deaths:1,
    collected:[oldHeart],dropped:{room:bats,amount:20}});
  await j.capture(info,'bats-old-samovar-recovery-safe-after-actual-bat-attack');
  await j.boot();
  await j.drive([],132);
  expect(await j.state()).toMatchObject({room:entry,checkpoint:entry,hp:5,bottom:11,coins:21,deaths:1,collected:[oldHeart]});
});

test('Bats • the real lower Maze doorway is two-way and ungated even without Light',async({page},info)=>{
  const j=await batsBoot(page);
  await j.boot();
  await joinBats(j);
  await toEntryDeck(j);
  await toMazeShelf(j);
  await j.through([R],maze,100);
  await j.drive([],48);
  await j.stand(maze,11);
  await j.capture(info,'bats-real-maze-shoulder-after-an-ungated-crossing');
  await j.through([L],bats,100);
  await j.drive([],48);
  await j.stand(bats,28);
  expect(await readBats(page)).toMatchObject({room:bats,coins:41,flags:{[F.quest]:0,[echo]:0},abilities:[]});
});

for(const missing of ['skill','echo','neither'] as const){
  test('Bats • actual higher Crystal grille '+missing,async({page},info)=>{
    const j=await batsBoot(page,entry,{abilities:missing==='skill'?[]:['double'],flags:{[echo]:missing==='echo'?0:1}});
    await j.boot();
    await joinBats(j);
    await toEntryDeck(j);
    await toCrystalShoulder(j);
    if(missing!=='neither'){
      await j.drive([R],95);
      const s=await readBats(page);
      expect(s).toMatchObject({room:bats,feet:11,hp:5,flags:{[F.quest]:0},npcRoomHasMarks:false});
      expect(s.activeGates).toEqual(expect.arrayContaining([expect.objectContaining({x:179,y:6,h:5})]));
      expect((await j.save()).visited).not.toContain(crystal);
      await j.capture(info,'bats-upper-crystal-grille-missing-'+missing);
    } else{
      await j.through([R],crystal,95);
      await j.drive([],52);
      await j.stand(crystal,45);
      await j.capture(info,'bats-actual-gated-crystal-collar-arrival');
      await j.through([L],bats,105);
      await j.drive([],49);
      await j.stand(bats,11);
      expect(await readBats(page)).toMatchObject({room:bats,hp:5,coins:41,flags:{[echo]:1,[F.quest]:0}});
      await j.capture(info,'bats-actual-crystal-grille-return');
    }
  });
}

test('Bats • trusted Down and Jump use the real Cave Mouth faces at touch size',async({browser,baseURL},info)=>{
  const c=await browser.newContext({baseURL,viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await c.newPage();
    await auditTouches(page);
    const j=await batsBoot(page,entry,{routeGuidance:'explore'},'tg');
    await j.boot();
    await entryBottom(j);
    await acceptedTouch(page,j,info,'bats-actual-thumb-descent-from-cave-mouth','down',async()=>(await j.state()).room===bats);
    await j.drive([],48);
    await j.stand(bats,3);
    await j.capture(info,'bats-settled-thumb-arrival-at-upper-landing');
    await acceptedTouch(page,j,info,'bats-actual-thumb-jump-back-through-hatch','jump',async()=>(await j.state()).room===entry);
    await j.drive([],48);
    await j.stand(entry,28);
    await j.capture(info,'bats-settled-thumb-cave-mouth-return');
  }finally{await c.close();}
});

test('Bats • a true local Vadim visit with no Light cannot take the scheme or open the bars',async({page},info)=>{
  test.setTimeout(150_000);
  const j=await batsBoot(page,entry,{routeGuidance:'explore'});
  await j.boot();
  await joinBats(j);
  await toEntryDeck(j);
  await toRefuge(j);
  await j.drive([],190);
  expect(await readBats(page)).toMatchObject({room:bats,feet:28,hp:5,onGround:true,deaths:0});
  const talk=await approachActor(page,j);
  expect(talk?.lines.join(' ')).not.toMatch(/запиши.*насеч|Возьми схему|Take my sketch/iu);
  await advanceTalk(page,j);
  const there=await readBats(page);
  expect(there).toMatchObject({room:bats,feet:28,flags:{[F.quest]:0,[scheme]:0,[F.rope]:0,[song]:0},coins:41,
    npcRoomHasMarks:false,abilities:[]});
  expect(there.activeGates).toEqual(expect.arrayContaining([expect.objectContaining({x:0,y:23,h:5})]));
  await j.walk(34.3,.23);
  await j.stand(bats,28);
  await j.capture(info,'bats-no-light-safe-vadim-and-unoffered-sketch');
});

test('Bats • an interrupted imported offer with acquired but empty Light retries and commits only on the final line',async({page},info)=>{
  test.setTimeout(215_000);
  const j=await batsBoot(page,entry,{abilities:['light'],flags:{[scheme]:1},routeGuidance:'explore'},'tg');
  await j.boot();
  await joinBats(j);
  await toEntryDeck(j);
  await toRefuge(j);
  await useAllFuel(page,j);
  const before=await readBats(page);
  expect(before).toMatchObject({flags:{[F.quest]:0,[scheme]:1,[F.rope]:0},charge:0,lit:false});
  const first=await approachActor(page,j);
  expect(first?.size).toBe(3);
  expect(first?.lines.join(' ')).toMatch(/Мавлуда/u);
  await advanceTalk(page,j,true);
  expect(await readBats(page)).toMatchObject({flags:{[F.quest]:0,[scheme]:1,[F.rope]:0},coins:41});
  await j.capture(info,'bats-localized-unconfirmed-last-line-with-no-charge');
  await j.boot();
  await joinBats(j);
  await toEntryDeck(j);
  await toRefuge(j);
  const retry=await approachActor(page,j);
  expect(retry?.lines).toEqual(first?.lines);
  await advanceTalk(page,j);
  expect(await readBats(page)).toMatchObject({flags:{[F.quest]:1,[scheme]:1,[F.rope]:0,[song]:0},
    room:bats,coins:41,npcRoomHasMarks:false});
  await j.drive([],37); // Let the real metal shutter finish retracting after the saved offer.
  const marked=await readBats(page);
  expect(marked.activeGates).not.toEqual(expect.arrayContaining([expect.objectContaining({x:0,y:23,h:5})]));
  expect(marked.activeGates).toEqual(expect.arrayContaining([expect.objectContaining({x:179,y:6,h:5})]));
  expect(await j.save()).toMatchObject({flags:{[F.quest]:1,[scheme]:1},coins:41});
  await j.capture(info,'bats-actual-finished-vadim-scheme-opens-only-the-west-route');
  const repeated=await approachActor(page,j);
  expect(repeated?.lines).not.toEqual(first?.lines);
  await advanceTalk(page,j);
  expect(await readBats(page)).toMatchObject({flags:{[F.quest]:1,[F.rope]:0},coins:41});
});

test('Bats • before Dark the carried Old Mine letter pays just +25, before the scheme in the real refuge',async({page},info)=>{
  test.setTimeout(145_000);
  const j=await batsBoot(page,entry,{abilities:['light'],flags:{[letter]:1, [dark]:0}});
  await j.boot();
  await joinBats(j);
  await toEntryDeck(j);
  await toRefuge(j);
  const earlier=await approachActor(page,j);
  expect(earlier?.lines.join(' ')).toMatch(/письм|мам/u);
  await advanceTalk(page,j,true);
  expect(await readBats(page)).toMatchObject({flags:{[reply]:0,[F.quest]:0,[letter]:1},coins:41});
  await advanceTalk(page,j);
  expect(await readBats(page)).toMatchObject({flags:{[reply]:1,[F.quest]:0,[letter]:1},coins:66});
  const offer=await approachActor(page,j);
  expect(offer?.lines.join(' ')).toMatch(/насечки Мавлуды.+Возьми схему/u);
  await advanceTalk(page,j);
  expect(await readBats(page)).toMatchObject({flags:{[reply]:1,[F.quest]:1,[F.rope]:0},coins:66});
  await j.capture(info,'bats-native-letter-separated-from-sketch-in-local-refuge');
});

test('Bats • no duplicate Vadim in his actual refuge after the historic Dark Guardian victory',async({page},info)=>{
  test.setTimeout(150_000);
  const j=await batsBoot(page,entry,{abilities:['light'],bosses:['dark'],flags:{[song]:0,[F.quest]:0}},'en');
  await j.boot();
  await joinBats(j);
  await toEntryDeck(j);
  await toRefuge(j);
  const s=await readBats(page);
  expect(s).toMatchObject({room:bats,feet:28,npc:[],flags:{[song]:0,[F.quest]:0,[scheme]:0},coins:41});
  await j.capture(info,'bats-real-refuge-without-second-vadim-after-dark');
});

test('Bats • old earned rope and interrupted report at Somon pay the canonical +65 only once',async({page},info)=>{
  const flags:SaveData['flags']={[dark]:1,[song]:1,[v3]:1,[F.quest]:1,[F.chalk]:1,[F.rim]:1,[F.aligned]:1,[F.rope]:1,[done]:1};
  const j=await batsBoot(page,somon,{abilities:[],flags,bosses:['dark']});
  await j.boot();
  const report=await approachActor(page,j,somon);
  expect(report?.lines.join(' ')).toMatch(/Мавлуд/u);
  await advanceTalk(page,j,true);
  expect(await readBats(page)).toMatchObject({flags:{[F.quest]:1,[F.rope]:1,[song]:1},coins:41});
  await advanceTalk(page,j);
  expect(await readBats(page)).toMatchObject({flags:{[F.quest]:2,[F.rope]:1,[song]:1},coins:106});
  expect(await j.save()).toMatchObject({flags:{[F.quest]:2,[F.rope]:1,[done]:1},coins:106});
  await j.capture(info,'bats-old-survey-completion-pays-at-somon-only-when-finished');
  await j.boot();
  await j.walk(22.45,.2);
  await j.drive([U],1);
  await j.drive([],20);
  if(await actualTalk(page))await advanceTalk(page,j);
  expect(await readBats(page)).toMatchObject({flags:{[F.quest]:2,[F.rope]:1,[song]:1},coins:106});
});

for(const missing of ['skill','echo','neither'] as const){
  test('Crystal • the western collar requires both proofs going toward the Bat Hall: '+missing,async({page},info)=>{
    test.setTimeout(130_000);
    const j=await batsBoot(page,crystal,{abilities:missing==='skill'?[]:['double'],flags:{[echo]:missing==='echo'?0:1}});
    await j.boot();
    await fromCrystalShoulder(j);
    if(missing!=='neither'){
      await j.axes('See the lower crystal collar and its native line of fire',crystal,[[L,'x','less',3.85,100,true]]);
      const shot=await readBats(page);
      expect(shot,JSON.stringify(shot)).toMatchObject({room:crystal,feet:45,hp:5});
      expect(shot.bolts.some(b=>b.vx<0&&b.x>shot.x)).toBe(true);
      console.log('Crystal visible incoming volley:',JSON.stringify({hero:shot.x,bolts:shot.bolts}));
      await j.capture(info,'crystal-lower-gate-live-incoming-volley-'+missing);
      // Stay on the lower ledge long enough to inspect the closed bars. A
      // jump from x3.8 lands too early; wait until the grate/shot are closer.
      await j.axes('Physically reach the actual locked grate',crystal,[[L,'x','less',1.35,33,true]]);
      const face=await readBats(page);
      expect(face,JSON.stringify(face)).toMatchObject({room:crystal,feet:45,hp:5});
      await j.drive(['Space'],31);
      await j.drive([],23);
      await j.drive([L],9);
      const s=await readBats(page);
      expect(s).toMatchObject({room:crystal,feet:45,hp:5,flags:{[F.quest]:0},npcRoomHasMarks:false});
      expect(s.activeGates).toEqual(expect.arrayContaining([expect.objectContaining({x:0,y:40,h:5})]));
      expect((await j.state()).room).toBe(crystal);
      expect(s.x).toBeLessThan(1.4);
      await j.capture(info,'bats-crystal-side-rejects-missing-'+missing);
      await j.axes('Walk safely back from the locked Crystal gate',crystal,[[R,'x','more',10.3,105,true]]);
      await j.stand(crystal,45);
    }else{
      await j.through([L],bats,100);
      await j.drive([],52);
      await j.stand(bats,11);
      await j.capture(info,'bats-true-entry-from-existing-crystal-checkpoint');
    }
  });
}

test('Bats • old +5 stays dark until a deliberate lower recess and never pays twice',async({page},info)=>{
  test.setTimeout(190_000);
  const coin='coins:k_bats:12,11';
  const j=await batsBoot(page,entry,{routeGuidance:'explore',flags:{'map:secrets':1}});
  await j.boot();
  await joinBats(j);
  await toEntryDeck(j);
  await toRefuge(j);
  await j.walk(14.6,.22);
  await j.stand(bats,28);
  expect(await readBats(page)).toMatchObject({room:bats,coins:41,collected:[],flags:{[F.quest]:0},npcRoomHasMarks:false});
  await j.capture(info,'bats-ordinary-low-rail-does-not-give-the-old-cache');
  await j.drive(['ArrowDown'],22);
  await j.drive([],24);
  await j.stand(bats,31);
  await j.walk(9.5,.22);
  await j.stand(bats,31);
  expect(await readBats(page)).toMatchObject({coins:41,collected:[]});
  await j.drive(['KeyX'],1);
  await j.drive([],30);
  const got=await readBats(page);
  expect(got,JSON.stringify(got)).toMatchObject({room:bats,coins:46,collected:[coin],flags:{[F.quest]:0}});
  await j.capture(info,'bats-deliberate-recess-physical-old-five');
  await j.walk(16.4,.22);
  await j.drive(['ArrowRight','Space'],23);
  await j.drive([],26);
  await j.stand(bats,28);
  await j.walk(31.4,.21);
  await j.stand(bats,28);
  expect(await j.boot()).toMatchObject({room:entry,coins:46,...dry});
  await joinBats(j);
  await toEntryDeck(j);
  expect(await readBats(page)).toMatchObject({room:bats,coins:46,collected:[coin],ship:[]});
});
