import {expect,test,type Page} from '@playwright/test';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import type {SaveData} from '../src/game/save';
import {dripBoot} from './fixtures/drip-native';
import {J,R,U,type WellNative} from './fixtures/well-native';
import {RAFIK_ENVELOPE_IDS,letterReceipt,letterPossession,LETTERS_QUEST} from '../src/story/expedition-rafik-letters';

test.use({serviceWorkers:'block'});
const slot='expedition4:pamir_shadow_slot_0';
const state=(page:Page,id:string)=>page.evaluate(({id,slot})=>{
  const p=(window as unknown as {__game:Game}).__game.scene as Play;
  const m=p.modal as {i?:number;script?:{who:string;text:string}[]}|null;
  const stored=JSON.parse(localStorage.getItem(slot)??'{}');
  return {room:p.def.id,hp:p.hp,maxHp:p.save.maxHp,coins:p.save.coins,deaths:p.save.deaths,
    letter:p.save.flags['talk:q_let_'+id]??0,quest:p.save.flags['q:letters']??0,
    line:m?.i??null,lines:m?.script??null,stored};
},{id,slot});
async function begin(page:Page,j:WellNative,id:string){
  await j.drive([U],1);await j.drive([],20);
  expect((await state(page,id)).line).toBe(0);
}
async function finish(page:Page,j:WellNative,id:string,lineCount:number,stopBeforeFinal=false){
  const seen=new Set<number>();
  for(let i=0;i<26;i++){
    const s=await state(page,id);
    if(s.line===null)break;
    seen.add(s.line);expect(s.lines).toHaveLength(lineCount);
    if(stopBeforeFinal&&s.line===lineCount-1){
      expect([...seen]).toHaveLength(lineCount);return;
    }
    await j.drive(['Enter'],1);await j.drive([],14);
  }
  expect([...seen]).toHaveLength(lineCount);
  expect((await state(page,id)).line).toBeNull();
}
async function toBibi(page:Page,j:WellNative){
  // Preserve both old gap jumps. Time the optional delivery around the real
  // middle-shelf crawler, rather than running through it or deleting the mob.
  // The crawler can also be killed, but this proves the letter's exact +25
  // independently of enemy coin drops. Observation only, all motion is input.
  const crawler=()=>page.evaluate(()=>{
    const p=(window as unknown as {__game:Game}).__game.scene as Play;
    const e=p.ents.find(e=>e.enemy&&!e.dead);
    if(!e)throw new Error('The old Village patrol must remain alive');
    return {x:e.cx/16,facing:(e as unknown as {facing:number}).facing};
  });
  const leap=async()=>{
    await j.drive([R],16);await j.drive([R,J],28);
    await j.drive([R,'KeyC'],2);await j.drive([R],2);await j.drive([R],22);
    await j.drive([],25);return j.stand('l_village',11);
  };
  await j.walk(18.4);await j.stand('l_village',11);
  // Wait at a safe, visible lip for the crawler to patrol the far half.
  for(let i=0;i<65&&(await crawler()).x<44;i++)await j.drive([],12);
  expect((await crawler()).x).toBeGreaterThanOrEqual(44);
  const landed=await leap();
  expect(landed.x).toBeGreaterThan(30);expect(landed.x).toBeLessThan(40);
  // Approach only while there is room to jump; then clear the live crawler
  // with an ordinary held jump before walking to the second run-up.
  for(let i=0;i<100;i++){
    const p=await j.state(),e=await crawler(),gap=e.x-p.x;
    expect(p).toMatchObject({room:'l_village',hp:5,deaths:0,grounded:true,bottom:11});
    if(gap<=3.1&&gap>=1.5){
      await j.drive([R,J],34);await j.drive([],24);
      const arrived=await j.stand('l_village',11);
      expect(arrived.x).toBeGreaterThan((await crawler()).x+0.9);
      break;
    }
    if(gap< -1.4)break;
    expect(gap).toBeGreaterThan(1.5);
    expect(p.x).toBeLessThan(43.5);
    await j.drive([R],5);await j.drive([],6);
  }
  const crossed=await j.stand('l_village',11);
  expect(crossed.x).toBeGreaterThan((await crawler()).x+0.9);
  await j.walk(46.4);await j.stand('l_village',11);
  await leap();
  await j.walk(62.5,.22);await j.stand('l_village',11);
}
const earlyLake={
  room:'l_village',saveId:'l_village',coins:41,abilities:['dash','pogo'],bosses:['serpent','dev'],
  visited:['c_sewer','v_pass','l_shore','l_cliffs','l_village'],
  flags:{'boss:serpent':1,'boss:dev':1,v_road_done:1,v_river_sluice:1,v_river_crossing:1,l_lantern_lit:1,
    'sogd_public:open':0,r_threshold_witnessed:0,r_threshold_lifted:0,'crypt:open':0,r_sogd_shutters:0,
    l_supply_live:0,l_guide_done:0,l_hold_drained:0,l_boat_log:0,
    'talk:k1':1,'qi:let_kampir':1,[LETTERS_QUEST]:1},
} satisfies Partial<SaveData>;

test('Rafik • Bibi, real two-gap route from the old Village samovar, interruption and exactly +25',async({page},info)=>{
  const j=await dripBoot(page,earlyLake,'en');await j.boot();await toBibi(page,j);
  await begin(page,j,'kampir');
  await finish(page,j,'kampir',3,true);
  expect(await state(page,'kampir')).toMatchObject({letter:0,coins:41,quest:1,hp:5});
  await j.boot();await toBibi(page,j);
  await begin(page,j,'kampir');await finish(page,j,'kampir',3);
  const paid=await state(page,'kampir');
  expect(paid).toMatchObject({letter:1,coins:66,quest:1,hp:5,deaths:0});
  expect(paid.stored.flags[letterReceipt('kampir')]).toBe(1);
  await j.capture(info,'rafik-bibi-delivered');
  await j.boot();await toBibi(page,j);
  expect(await state(page,'kampir')).toMatchObject({letter:1,coins:66,quest:1});
});

test('Rafik • old pier checkpoint after Nahang, moved fisherman and localized three-line handover',async({page},info)=>{
  const flags={...earlyLake.flags,'boss:nahang':1,v_float_delivered:1,'talk:f2':1,'talk:f3':1,
    [letterPossession('baliqchi')]:1};
  const j=await dripBoot(page,{...earlyLake,room:'l_pier',saveId:'l_pier',visited:[...earlyLake.visited,'l_pier'],
    abilities:['dash','pogo','swim'],bosses:['serpent','dev','nahang'],flags},'tg');
  await j.boot();await j.walk(80.5,.22);await j.stand('l_pier',11);
  await begin(page,j,'baliqchi');await finish(page,j,'baliqchi',3);
  const paid=await state(page,'baliqchi');
  expect(paid).toMatchObject({letter:1,coins:66,quest:1,hp:5,deaths:0});
  expect(paid.stored.flags[letterReceipt('baliqchi')]).toBe(1);
  await j.capture(info,'rafik-hamid-moved-dry-pier');
  await j.walk(85.5,.22);await j.stand('l_pier',11);
});

// An isolated *final report* check using an imported eight-delivery checkpoint.
// This is not evidence of the entire eight-envelope itinerary.
test('Rafik • original Hisor final heart reward, not eight additional coins or Fourth Line completion',async({page},info)=>{
  const s:Partial<SaveData>={
    room:'h_gate',saveId:'h_gate',coins:41,abilities:['dash','pogo','swim','double','wall','light','hook'],
    bosses:['serpent','dev','nahang','bronze','dark','leopard'],visited:['h_wall','h_gate'],
    flags:{'talk:r5':1,'talk:r6':1,[LETTERS_QUEST]:1,
      ...Object.fromEntries(RAFIK_ENVELOPE_IDS.map(id=>[letterReceipt(id),1]))},
  };
  const j=await dripBoot(page,s,'en');await j.boot();await j.walk(27.5,.22);await j.stand('h_gate',15);
  const before=await state(page,'rafik');
  for(let i=0;i<6;i++){
    await begin(page,j,'rafik');
    const current=await state(page,'rafik');
    if(current.lines?.[0]?.text.includes('All eight?'))break;
    await finish(page,j,'rafik',current.lines!.length);
  }
  expect((await state(page,'rafik')).lines?.[0]?.text).toContain('All eight?');
  await finish(page,j,'rafik',4,true);
  expect(await state(page,'rafik')).toMatchObject({quest:1,maxHp:before.maxHp,coins:41});
  await j.boot();await j.walk(27.5,.22);await j.stand('h_gate',15);
  await begin(page,j,'rafik');await finish(page,j,'rafik',4);
  const paid=await state(page,'rafik');
  expect(paid).toMatchObject({quest:2,hp:before.maxHp+1,maxHp:before.maxHp+1,coins:41});
  expect(paid.stored.flags[LETTERS_QUEST]).toBe(2);
  await j.capture(info,'rafik-eight-letters-heart');
  await j.boot();
  expect(await state(page,'rafik')).toMatchObject({quest:2,maxHp:before.maxHp+1,coins:41});
});
