/** Authored Fold tea, not a game-state shortcut or an old prefilled dialogue receipt. */
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import type {Khurshed} from '../src/game/entities/bosses3';
import {expect,test} from '@playwright/test';
import {ASHT_FOLD_CHALLENGE,ashtFoldLines} from '../src/story/expedition-asht-fold';
import {ASHT_WATER as water} from '../src/world/asht-water';
import {fold,foldRead,finishFoldTalk,foldLamb,foldShard,foldUntil,invite,khurshed,talkAt} from './fixtures/asht-fold-native';
import {pasture,trailBoot,trailStored} from './fixtures/asht-trail-native';
import {orchard} from './fixtures/asht-pasture-native';
import {L,wellBoot} from './fixtures/well-native';

test.use({serviceWorkers:'block'});

const freshLine={ru:/две пиалы/iu,tg:/ду пиёла/iu,en:/two cups/iu};
for(const lang of ['ru','tg','en'] as const) {
  test('Secret Khurshed • real localized '+lang+' tea, abort/retry and unchanged receipts',async({page},info)=>{
    // Old legitimate canonical victory; this test concerns dialogue only.
    const j={...await trailBoot(page,{room:fold,saveId:fold,bosses:[khurshed],visited:[pasture,orchard,fold],
      coins:81,heartShards:1,collected:[foldShard],flags:{[foldLamb]:1,[water.quest]:1,[water.flowing]:1}},lang),page};
    expect(await foldRead(page)).toMatchObject({room:fold,boss:null,coins:81,shards:1,lambs:[],locked:false});
    const tea=await talkAt(j,khurshed);
    const script=ashtFoldLines('tea',lang).map(([,line])=>line);
    expect(tea.lines).toEqual(script);
    expect(tea.lines.join(' ')).toMatch(freshLine[lang]);
    await finishFoldTalk(j,true);
    expect((await trailStored(page)).flags['talk:kh1']??0).toBe(0);
    await j.boot();
    expect((await talkAt(j,khurshed)).lines).toEqual(tea.lines);
    await j.capture(info,'khurshed-tea-'+lang);
    await finishFoldTalk(j);
    expect((await trailStored(page)).flags).toMatchObject({'talk:kh1':1});
    const fair=await talkAt(j,khurshed);
    expect(fair.lines).toEqual(ashtFoldLines('acknowledge',lang).map(([,line])=>line));
    expect(fair.lines).not.toEqual(tea.lines);
    await finishFoldTalk(j);
    expect((await trailStored(page)).flags).toMatchObject({'talk:kh1':1,'talk:kh2':1,[water.quest]:1,[water.flowing]:1,[foldLamb]:1});
    const live=await foldRead(page);
    expect(live).toMatchObject({room:fold,coins:81,shards:1,boss:null});
    expect(live.flags[invite]??0).toBe(0);
    expect(live.collected.filter(k=>k===foldShard)).toEqual([foldShard]);
  });
}

test('Secret Khurshed • the trusted water report allows the new invitation only on final confirmation',async({page},info)=>{
  const j={...await trailBoot(page,{room:fold,saveId:fold,bosses:[khurshed],visited:[pasture,orchard,fold],
    coins:86,flags:{[water.quest]:2,[water.flowing]:1,'talk:kh1':1,'talk:kh2':1}},'en'),page};
  expect((await trailStored(page)).flags[invite]??0).toBe(0);
  const candidate=await talkAt(j,khurshed);
  expect(candidate.lines).toEqual(ashtFoldLines('invite','en').map(([,line])=>line));
  expect(candidate.lines.join(' ')).toMatch(/until the first snow/iu);
  await finishFoldTalk(j,true);expect((await trailStored(page)).flags[invite]??0).toBe(0);
  await j.boot();
  expect((await talkAt(j,khurshed)).lines).toEqual(candidate.lines);
  await j.capture(info,'khurshed-invitation-first-snow-en');
  await finishFoldTalk(j);
  expect(await trailStored(page)).toMatchObject({coins:86,flags:{[invite]:1,'talk:kh_open_door':1,[water.quest]:2}});
  expect((await talkAt(j,khurshed)).lines).not.toEqual(candidate.lines);
  await finishFoldTalk(j);
  expect(await trailStored(page)).toMatchObject({coins:86,flags:{[invite]:1,'talk:kh_open_door':1,[water.quest]:2}});
});


test('Secret Khurshed • Tajik challenge appears only at the real threshold and quiet warning stays visible',async({page},info)=>{
  // A known Fold visit restores its old dry porch; the battle and intro are
  // unearned and must start from actual grounded walking.
  const runner=await wellBoot(page,{room:fold,saveId:fold,bosses:[],abilities:[],visited:[pasture,orchard,fold],
    coins:41},'tg',false,{flashes:false,shake:false,quality:1});
  await runner.boot();
  const j={...runner,page};
  await j.walk(94.5,.23);await j.drive([],12);
  expect(await foldRead(page)).toMatchObject({room:fold,hp:5,ground:true,feet:15,locked:false,introLine:null,
    boss:{awake:false},flashes:false,shake:false,actualShake:false});
  await foldUntil(j,[L],s=>s.boss?.awake===true,'real grounded entry for localized intro',80,1);
  const intro=await foldRead(page);
  expect(intro).toMatchObject({introLine:ASHT_FOLD_CHALLENGE.tg,locked:true,hp:5,boss:{awake:true}});
  expect(intro.introLine).toMatch(/Аввал аз ман гузар/u);
  await j.drive([],30);await j.capture(info,'fold-quiet-tajik-intro');
  await j.walk(77.5,.25);
  const warning=await page.evaluate(()=>{
    const g=(window as unknown as {__game:Game}).__game,p=g.scene as Play,b=p.bossActive as Khurshed;
    const visible=()=>b.cx>=p.cam.x+12&&b.cx<=p.cam.x+p.cam.viewW-12&&b.cy>=p.cam.y+12&&b.cy<=p.cam.y+p.cam.viewH-12;
    for(let i=0;i<350&&(b.introT>0||b.windup<10||!visible());i++)g.update();
    return {windup:b.windup,inView:visible(),flashes:g.settings.flashes,shake:p.cam.shakeEnabled,hp:p.hp};
  });
  expect(warning).toMatchObject({flashes:false,shake:false,hp:5,inView:true});
  expect(warning.windup).toBeGreaterThanOrEqual(10);
  await j.capture(info,'fold-live-tell-with-both-effects-off');
});
