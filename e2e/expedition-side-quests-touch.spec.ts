import { quietPassages } from './quiet-passages';
import {expect,test,type Page} from '@playwright/test';
import type {Lang} from '../src/game/settings';
import {auditTouches} from './fann-input';
import {L,R,U,core,wellBoot} from './fixtures/well-native';
import {m,market} from './fixtures/measure-native';
import {routeProof} from './fixtures/rigger-native';
import {LAMPS,SCAN,YARD,clearAhead,lampsToYard,leap,press,ratingBoot,readOut,readQuest,scanToYard,touchAudit,touchRunner,yardToScan} from './fixtures/side-quests-native';
quietPassages();

test.use({serviceWorkers:'block',viewport:{width:667,height:375},hasTouch:true,isMobile:true,deviceScaleFactor:1});
test.setTimeout(420_000);
async function onlyFingers(page:Page,before:Awaited<ReturnType<typeof touchAudit>>){
  const after=await touchAudit(page);
  expect(after).toMatchObject({keyboard:before.keyboard,synthetic:0});
  expect(after.trusted.pointerdown).toBeGreaterThan((before.trusted.pointerdown??0)+10);
}

test('Touch • The Fifth Rating from the lamplighters to the signed board, wheel before tape, in English',async({page},info)=>{
  await auditTouches(page);
  const keys=await ratingBoot(page,{},'en');
  await keys.boot();await keys.stand(LAMPS,11);
  const before=await touchAudit(page),j=await touchRunner(page,keys);
  await lampsToYard(j);await j.walk(2.6,.3);
  await press(page,j);
  const offer=await readQuest(page);
  expect(offer.names[0]).toBe('Rafik');expect(offer.words.join(' ')).not.toMatch(/[а-яё]/iu);
  await readOut(page,j);
  expect((await keys.save()).flags['q:rafik_rating']).toBe(1);
  await yardToScan(page,j);await clearAhead(page,j,12);
  // Обратный порядок: сначала замер, потом лента.
  await j.walk(25.6,.2);await j.drive([R],260);await j.drive([],6);
  expect(await readQuest(page)).toMatchObject({room:SCAN,wheel:55.5});
  await j.capture(info,'touch-rating-lift');
  await leap(j,SCAN,L,25.2);await j.walk(12.5,.25);
  expect((await press(page,j)).toast).toMatch(/No obstacles/u);
  await j.capture(info,'touch-rating-tape');
  await leap(j,SCAN,R,15.35);
  await scanToYard(page,j);await leap(j,YARD,L,19.1);await j.walk(2.6,.3);
  const purse=(await readQuest(page)).coins;
  await press(page,j);await readOut(page,j);
  expect(await keys.save()).toMatchObject({coins:purse+60,flags:{'q:rafik_rating':2}});
  await press(page,j);await readOut(page,j);
  expect((await keys.save()).coins).toBe(purse+60);
  await onlyFingers(page,before);
});

for(const lang of ['tg','en'] as const satisfies readonly Lang[])test('Touch • Sitora’s board is held, missed, caught again and set on the near bank: '+lang,async({page},info)=>{
  await auditTouches(page);
  const keys=await wellBoot(page,{room:'l_rock',saveId:'l_rock',abilities:['dash','wall','pogo','light','swim','double'],bosses:['serpent','dev','nahang','bronze','dark'],
    visited:['l_cave','l_pier','l_ladder','l_crown','l_threads','l_spur','l_rock'],flags:{...routeProof,'design:net':1,'q:flood_record':2,'q:line':1}},lang);
  await keys.boot();
  const before=await touchAudit(page),j=await touchRunner(page,keys);
  await j.walk(22.1,.3);await j.drive([R,'Space'],35);await j.drive([],20);await j.stand('l_rock',29);
  await j.walk(30.1,.3);await j.drive([R,'Space'],31);await j.drive([],23);await j.stand('l_rock',27);
  await j.walk(43.5,.25);
  await j.drive([],10);
  await j.drive([U],30);await j.capture(info,'touch-line-'+lang);await j.drive([],3);
  expect((await readQuest(page)).toast).toMatch(lang==='tg'?/пасттар/u:/below the line/u);
  for(let i=0;i<120&&(await readQuest(page)).west!<31;i++)await j.drive([U],1);
  await j.drive([],3);
  expect((await keys.save()).flags.l_line_west).toBe(1);
  await onlyFingers(page,before);
});

test('Touch • three bowls and one signed name at the market, in Tajik',async({page},info)=>{
  await auditTouches(page);
  const keys=await wellBoot(page,{room:market,saveId:market,coins:41,abilities:[...core,'light'],bosses:['nahang','bronze'],
    visited:['r_sogd_daylight',market,'r_clay','r_ash','r_rest'],
    flags:{[m.quest]:2,r_threshold_witnessed:1,'sogd_public:open':1,'q:stone':1,r_clay_imprint:1,r_ash_potter_mark:2,r_stone_name:1}},'tg');
  await keys.boot();
  const before=await touchAudit(page),j=await touchRunner(page,keys);
  await j.walk(108.5,.25);
  expect((await press(page,j)).toast).toMatch(/Аз ӯ нест/u);
  await j.walk(104.5,.25);
  expect((await press(page,j)).toast).toMatch(/Меҳрдод/u);
  await j.capture(info,'touch-stone-bowls');
  await j.walk(125.5,.22);
  for(const f of [31,34,37]){await j.drive(['ArrowDown','Space'],2);await j.drive([],26);await j.stand(market,f);}
  await j.walk(126.5,.3);
  await press(page,j);await readOut(page,j);
  expect(await keys.save()).toMatchObject({coins:91,flags:{'q:stone':2}});
  await press(page,j);await readOut(page,j);
  expect((await keys.save()).coins).toBe(91);
  await j.drive([],30);await j.capture(info,'touch-stone-signed');
  await j.walk(122.5,.3);await j.capture(info,'touch-stone-signed-away');
  await onlyFingers(page,before);
});
