import {expect,test} from '@playwright/test';
import {wellBoot} from './fixtures/well-native';
import {press,readOut,readQuest,step} from './fixtures/side-quests-native';

test.use({serviceWorkers:'block'});
test.setTimeout(120_000);
const STORE='v_mill_store',Q='q:mill_flour',SACK='qi:mill_flour';
for(const [lang,name,title,coins] of [['ru','Мельник Халим','Последний помол','+70 монет'],['tg','Ҳалими осиёбон','Охирин ордкунӣ','+70 танга'],
  ['en','Halim the Miller','The Last Milling','+70 coins']] as const)
  test('Last Milling • climb with the sack, interrupted and finished talk, one payment: '+lang,async({page},info)=>{
    const j=await wellBoot(page,{room:STORE,saveId:STORE,coins:41,abilities:['dash','pogo','wall','double'],bosses:['serpent','dev'],
      visited:['v_pass',STORE,'v_mill_drive','v_mill_drying'],flags:{mill_clutch:1,mill_brake:1,[Q]:1,[SACK]:1}},lang);
    await j.boot();await j.stand(STORE,32);
    await step(j,STORE,29,15.2);await step(j,STORE,26,15.2);await step(j,STORE,23,14.6);
    await j.walk(8.4,.3);
    await press(page,j,'ArrowUp',12);
    const scene=await readQuest(page);
    expect(scene.names).toContain(name);expect(scene.words).toHaveLength(7);
    if(lang==='en')expect(scene.words.join(' ')).not.toMatch(/[а-яё]/iu);
    await readOut(page,j,6);
    expect(await j.save()).toMatchObject({coins:41,flags:{[Q]:1,[SACK]:1}});
    await j.capture(info,'mill-return-'+lang);
    await readOut(page,j);
    const paid=await readQuest(page);
    expect(paid.note?.name).toBe(title);
    expect(await j.save()).toMatchObject({coins:111,flags:{[Q]:2}});
    expect((await j.save()).flags[SACK]).toBeUndefined();
    expect(paid.toast).toBe(coins);
    for(let i=0;i<2;i++){await press(page,j,'ArrowUp',12);await readOut(page,j);}
    expect((await j.save()).coins).toBe(111);
    await j.walk(6.2,.3);await j.capture(info,'mill-bread-'+lang);
    await j.boot();expect(await j.save()).toMatchObject({coins:111,flags:{[Q]:2}});
  });
