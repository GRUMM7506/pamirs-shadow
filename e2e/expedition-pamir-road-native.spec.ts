import {expect,test} from '@playwright/test';
import type {SaveData} from '../src/game/save';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {
  basic,camp,campToVillage,crossFlag,dash,delivery,dome,domeToMadina,doubleToward,dryRoad,
  established,ice,letter,laterMadina,readRoad,road,roadBoot,roadEdge,roadFromTower,roadFromVillage,
  roadSecret,returnFromCache,roadToCache,roadToTower,roadToVillage,strong,tower,towerCatwalk,towerFromOldStart,
  towerPurse,towerSecret,upperRoadShore,village,villageRoadApproach,villageTerrace,advanceLetter,
} from './fixtures/road-native';
import {J,R,U} from './fixtures/well-native';

test.use({serviceWorkers:'block'});
const withDouble=[...basic,'double'] satisfies SaveData['abilities'];
const remembered=['unchanged-archive-key','heart:c_tower:24,6'];
const withoutRoad={letter:0,reward:0,hp:5,deaths:0,wet:false,air:600};
const oldParcel={coins:41,collected:[...remembered]};

test('Tract • actual Tower-to-road lower crossing uses Double and never advertises or collects the old Tower recess',async({page},info)=>{
  const runner=await roadBoot(page,tower,{abilities:withDouble,collected:[...remembered]},'en');
  await runner.boot();
  await towerFromOldStart(page,runner);
  expect(await readRoad(page,[roadEdge.tower])).toMatchObject({room:tower,feet:11,filled:[false],
    abilities:withDouble,secrets:[],...oldParcel});
  // One ordinary leap short of the raised f5 opening. No teleport or key.
  await runner.drive([J],35);
  await runner.drive([],16);
  await runner.stand(tower,11);
  const hop=await towerCatwalk(page,runner);
  expect(hop.used).toMatchObject({room:tower,double:false,grounded:false,hp:5});
  expect(await readRoad(page)).toMatchObject({room:tower,feet:5,secrets:[],...oldParcel});
  await runner.capture(info,'tract-tower-native-double-above-untouched-old-cache');
  await roadFromTower(runner);
  const entered=await readRoad(page,[roadEdge.roadTower,roadEdge.roadVillage,roadEdge.ice]);
  expect(entered).toMatchObject({...dryRoad,feet:24,filled:[false,false,false],secrets:[],...withoutRoad,...oldParcel});
  expect(entered.visits).not.toContain(village);
  expect(entered.visits).not.toContain(ice);
  await runner.capture(info,'tract-lower-west-face-enters-from-tower-not-kishlak');
  await runner.walk(39.75,.22);
  for(const f of [19,15,11])expect((await doubleToward(page,runner,road,39.75,f,17)).spent).toBe(true);
  await roadToVillage(runner);
  expect(await readRoad(page)).toMatchObject({room:village,feet:28,secrets:[],...oldParcel});
  await runner.capture(info,'tract-continuous-tower-to-murghab-without-taking-the-letter');
  await roadFromVillage(runner);
  await upperRoadShore(runner);
  expect(await readRoad(page)).toMatchObject({...dryRoad,feet:24,letter:0,secrets:[]});
  await roadToTower(runner);
  const back=await readRoad(page);
  expect(back).toMatchObject({room:tower,feet:7,hp:5,secrets:[],...oldParcel});
  expect(back.collected).not.toContain(towerPurse);
  expect(back.collected).not.toContain(towerSecret);
  await runner.capture(info,'tract-tower-real-reciprocal-leaves-both-old-cache-keys-unclaimed');
});

test('Tract • near the old Tower from a no-Double slot even Dash, Wall, and Hook do not admit the player',async({page},info)=>{
  const r=await roadBoot(page,tower,{abilities:strong,collected:[...remembered],flags:{'ab:double':99}},'en');
  await r.boot();
  // A deliberately isolated barred-face test. This ordinary historic Tower
  // slot has no Double, so begin on the dry catwalk well short of the seam.
  // The positive proof independently starts at the genuine west apron.
  await page.evaluate(({room,x,floor})=>{
    const p=(window as unknown as {__game:Game}).__game.scene as Play;
    p.loadRoom(room,{x:x*16-p.player.body.w/2,y:floor*16-p.player.body.h});
  },{room:tower,x:54.6,floor:5});
  await r.drive([],12);
  const setup=await readRoad(page,[roadEdge.tower]);
  expect(setup).toMatchObject({room:tower,feet:5,filled:[false],abilities:strong,secrets:[],...oldParcel});
  await r.drive([R,dash],95);
  const stopped=await readRoad(page,[roadEdge.tower]);
  expect(stopped).toMatchObject({room:tower,feet:7,preview:null,filled:[false],...oldParcel});
  expect(stopped.visits).not.toContain(road);
  expect(stopped.gates.some(g=>g[0]===59&&g[1]===1&&g[3]===6)).toBe(true);
  expect(stopped.flags['ab:double']).toBe(99);
  await r.capture(info,'tract-tower-closed-for-loaded-other-kit-not-a-secret-preview');
});

test('Tract • the original crossing and Murghab samovar work before Double, but lower bars still block the road',async({page},info)=>{
  const r=await roadBoot(page,camp,{abilities:strong,flags:{'ab:double':99}},'tg');
  await r.boot();
  expect(await readRoad(page)).toMatchObject({room:camp,feet:30,hp:5,flags:{[crossFlag]:1}});
  await campToVillage(page,r);
  await villageTerrace(r);
  await r.walk(17.5,.22);
  await r.drive([U],1);
  await r.drive([],22);
  const rested=await readRoad(page);
  expect(rested).toMatchObject({room:village,choice:village,flags:{[crossFlag]:1},abilities:strong,mode:'sit'});
  // The real tea menu is a lazy chunk. Do not spend Escape before it mounts
  // and its ordinary input guard opens, especially in a cold Chromium run.
  await page.waitForFunction(()=>{
    const p=(window as unknown as {__game:Game}).__game.scene as Play;
    return !!p.modal&&'sp' in p.modal;
  });
  await r.drive([],12);
  await r.drive(['Escape'],2);
  await r.drive([],16);
  expect(await readRoad(page)).toMatchObject({room:village,mode:'normal',grounded:true});
  await r.capture(info,'tract-old-no-double-murghab-samovar-remains-live');
  await villageRoadApproach(r);
  await r.drive([R,dash],130);
  const closed=await readRoad(page,[roadEdge.village]);
  expect(closed).toMatchObject({room:village,feet:28,filled:[false],preview:null,...withoutRoad});
  expect(closed.x).toBeCloseTo(28.6875,2);
  expect(closed.gates).toContainEqual([29,23,1,5]);
  expect(closed.visits).not.toContain(road);
  await r.capture(info,'tract-no-double-kishlak-lower-bars-with-real-solid-stop');
});

test('Tract • Murghab reaches the separate inset upper mouth, both then return through the proven heights',async({page},info)=>{
  const r=await roadBoot(page,village,{abilities:withDouble,collected:[...remembered]},'ru');
  await r.boot();
  await r.stand(village,8);
  await villageRoadApproach(r);
  await roadFromVillage(r);
  const approach=await readRoad(page,[roadEdge.roadTower,roadEdge.roadVillage,roadEdge.ice]);
  expect(approach).toMatchObject({...dryRoad,feet:11,filled:[false,false,false],secrets:[],...oldParcel});
  expect(approach.x).toBeGreaterThan(30);
  await r.capture(info,'tract-inset-upper-seam-at-different-world-height-from-tower');
  await roadToVillage(r);
  expect(await readRoad(page)).toMatchObject({room:village,feet:28,...withoutRoad,...oldParcel});
  await roadFromVillage(r);
  await upperRoadShore(r);
  expect(await readRoad(page)).toMatchObject({...dryRoad,feet:24,letter:0,secrets:[]});
  await r.walk(44.5,.22);
  let watched=await readRoad(page);
  for(let i=0;i<100&&!watched.wolves.some(w=>w.state===1);i++){await r.drive([],2);watched=await readRoad(page);}
  expect(watched).toMatchObject({...dryRoad,feet:24,wolves:[expect.objectContaining({state:1})]});
  expect(watched.wolves[0]!.tell).toBeGreaterThan(0);
  await r.capture(info,'tract-real-wolf-warning-visible-from-the-sheltered-ledge');
  for(let i=0;i<40&&!watched.wolves.some(w=>w.state===2);i++){await r.drive([],2);watched=await readRoad(page);}
  expect(watched).toMatchObject({...dryRoad,feet:24,wolves:[expect.objectContaining({state:2})]});
  await r.walk(39.75,.22);
  await r.drive([J],36);
  await r.drive([],22);
  expect(await readRoad(page)).toMatchObject({...dryRoad,feet:24});
  for(const earlyOrLate of [4,36]){
    await r.drive([J],earlyOrLate);
    await r.drive([],1);
    await r.drive([J],17);
    await r.drive([],38);
    expect(await readRoad(page)).toMatchObject({...dryRoad,feet:24});
  }
  await r.capture(info,'tract-ordinary-and-early-late-misses-recover-on-the-dry-shelf');
  const up=await doubleToward(page,r,road,39.75,19,17);
  expect(up.spent).toBe(true);
  await r.capture(info,'tract-actual-second-jump-reaches-the-next-dry-ledge');
  for(const f of [15,11]){
    await r.walk(39.75,.22);
    expect((await doubleToward(page,r,road,39.75,f,17)).spent).toBe(true);
  }
  await roadToVillage(r);
});

for(const [label,cross,room]of [['secured yard',1,village],['absent crossing',0,camp]] as const){
  test('Tract • historical address with '+label+' recovers a no-Double slot without changing property',async({page})=>{
    const flags={...established,[crossFlag]:cross,[letter]:1,archived_pamir_letter:9};
    const old={flags,coins:86,abilities:strong,collected:['previous-pamir-letter-record'],heartShards:1} satisfies Partial<SaveData>;
    const r=await roadBoot(page,road,old);
    await r.boot();
    expect(await readRoad(page)).toMatchObject({room,hp:5,deaths:0,letter:1,coins:86,abilities:strong,flags,collected:old.collected});
    expect(await r.save()).toMatchObject({...old,room,saveId:room});
  });
}

test('Tract • a concealed federation letter is acquired once, then native Madina at the established Observatory pays only on its final line',async({browser,baseURL},info)=>{
  test.setTimeout(150_000);
  const actor=await browser.newContext({baseURL,serviceWorkers:'block'});
  const traveler=await browser.newContext({baseURL,serviceWorkers:'block'});
  try{
    const page=await actor.newPage();
    const r=await roadBoot(page,village,{abilities:[...withDouble,'light'],amulets:['sense'],equipped:['sense'],flags:{'map:secrets':1}},'en');
    await r.boot();
    await villageRoadApproach(r);
    await roadFromVillage(r);
    await upperRoadShore(r);
    const obvious=await readRoad(page);
    expect(obvious).toMatchObject({letter:0,secrets:[],reward:0,coins:41});
    expect(obvious.letterEntities).toHaveLength(1);
    await r.capture(info,'tract-deliberate-letter-still-not-earned-from-the-ordinary-road');
    await roadToCache(r);
    const exterior=await readRoad(page,[[43,29,2,3]]);
    expect(exterior).toMatchObject({room:road,feet:32,letter:0,secrets:[],faux:[true]});
    await r.capture(info,'tract-false-rock-without-secret-light-or-mark');
    await r.walk(49.5,.22);
    const picked=await readRoad(page);
    expect(picked).toMatchObject({room:road,letter:1,letterEntities:[],secrets:[roadSecret],reward:0,coins:41,hp:5,deaths:0});
    await r.capture(info,'tract-real-deliberate-center-into-archived-letter-pocket');
    await returnFromCache(page,r);
    await r.capture(info,'tract-old-letter-route-returns-to-the-dry-road');
    await r.boot();
    expect(await readRoad(page)).toMatchObject({letter:1,letterEntities:[],secrets:[roadSecret],coins:41,reward:0});
    const acquired=await r.save();
    expect(acquired.flags[letter]).toBe(1);
    expect(acquired.flags[delivery]??0).toBe(0);
    // This card deliberately leaves Ice sealed. Reuse the genuinely earned
    // artifact in a legal older Observatory slot, not a false continuous path.
    const post=await traveler.newPage();
    const delivered=await roadBoot(post,dome,{...acquired,room:dome,saveId:dome,bosses:['serpent','dev','nahang','bronze','dark','leopard'],
      abilities:[...strong,'double'],flags:{...acquired.flags,...laterMadina}},'en');
    await delivered.boot();
    await domeToMadina(delivered);
    expect((await readRoad(post)).madina).toHaveLength(1);
    const interrupted=await advanceLetter(post,delivered,false);
    expect(interrupted).toMatchObject({room:dome,line:2,letter:1,reward:0,coins:41});
    expect((await delivered.save()).flags[delivery]??0).toBe(0);
    await delivered.boot();
    await domeToMadina(delivered);
    const paid=await advanceLetter(post,delivered,true);
    expect(paid).toMatchObject({reward:1,coins:66,letter:1});
    expect(await delivered.save()).toMatchObject({coins:66,flags:{[delivery]:1,[letter]:1}});
    await delivered.boot();
    await domeToMadina(delivered);
    await delivered.drive([U],1);
    await delivered.drive([],18);
    expect(await readRoad(post)).toMatchObject({reward:1,coins:66,letter:1});
    await delivered.capture(info,'tract-existing-observatory-recipient-no-second-payment');
  }finally{await actor.close();await traveler.close();}
});

test('Tract • trusted two-thumb Tower ascent consumes a real second jump, then enters the actual lower mouth',async({browser,baseURL},info)=>{
  const c=await browser.newContext({baseURL,viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await c.newPage();
    await auditTouches(page);
    const r=await roadBoot(page,tower,{abilities:withDouble,collected:[...remembered]},'tg');
    await r.boot();
    await towerFromOldStart(page,r);
    const t=new FannTouch(page,await c.newCDPSession(page));
    const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const before=await audit();
    // Keep actual browser touch events and native Input; only advance deterministic
    // simulation ticks between them so CDP transport delays do not count as input time.
    const advance=(count:number)=>r.drive([],count);
    await t.button('jump');
    await t.mask(BIT.jump);
    await advance(17);
    await t.release(false,advance);
    await t.stick(42,0,2);
    await t.button('jump',1);
    await t.mask(BIT.right|BIT.jump);
    await advance(1);
    expect(await readRoad(page)).toMatchObject({double:false,grounded:false,hp:5});
    await advance(16);
    await t.release(false,advance);
    await advance(25);
    await r.stand(tower,5);
    await r.capture(info,'tract-trusted-two-thumb-no-keyboard-onto-the-tower-catwalk');
    await t.stick(42,0,2);
    await t.mask(BIT.right);
    await advance(95);
    await t.release(false,advance);
    await r.drive([],20);
    expect(await readRoad(page)).toMatchObject({...dryRoad,feet:24,secrets:[],...oldParcel});
    const after=await audit();
    expect(after).toMatchObject({synthetic:0,keyboard:before.keyboard,maxActive:2});
    expect(after.trusted.pointerdown??0).toBeGreaterThanOrEqual((before.trusted.pointerdown??0)+4);
    await r.capture(info,'tract-trusted-two-thumb-second-jump-and-tower-seam');
  }finally{await c.close();}
});

test('Tract • an old reported letter without the carried inventory record never respawns or pays again',async({browser,baseURL})=>{
  const roadCtx=await browser.newContext({baseURL,serviceWorkers:'block'});
  const domeCtx=await browser.newContext({baseURL,serviceWorkers:'block'});
  try{
    const hill=await roadCtx.newPage();
    const old={flags:{[delivery]:1,[letter]:0},abilities:withDouble,coins:102};
    const r=await roadBoot(hill,village,old);
    await r.boot();
    await villageRoadApproach(r);
    await roadFromVillage(r);
    expect(await readRoad(hill)).toMatchObject({room:road,letter:0,reward:1,letterEntities:[],coins:102});
    const indoors=await domeCtx.newPage();
    const p=await roadBoot(indoors,dome,{...old,abilities:[...strong,'double'],bosses:['dev','nahang','bronze','dark','leopard'],
      flags:{...laterMadina,...old.flags}},'en');
    await p.boot();
    await domeToMadina(p);
    await p.drive([U],1);await p.drive([],25);
    expect(await readRoad(indoors)).toMatchObject({room:dome,reward:1,letter:0,coins:102,
      madina:[{x:70.5,f:42}]});
  }finally{await roadCtx.close();await domeCtx.close();}
});
