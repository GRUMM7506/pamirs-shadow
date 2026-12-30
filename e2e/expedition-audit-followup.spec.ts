import {expect,test,type Page} from '@playwright/test';
import {wellBoot,U,type WellNative,oldVictories} from './fixtures/well-native';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import type {SaveData} from '../src/game/save';

test.use({serviceWorkers:'block'});
const slot='expedition4:pamir_shadow_slot_0';
const kit=['dash','pogo','swim','double','wall','light','hook'] as SaveData['abilities'];
async function state(page:Page){
  return page.evaluate(key=>{
    const p=(window as unknown as {__game:Game}).__game.scene as Play;
    const modal=p.modal as {i?:number;script?:{who:string;text:string;speakerName?:string}[]}|null;
    const saved=JSON.parse(localStorage.getItem(key)!) as SaveData;
    return {at:modal?.i??null,lines:modal?.script??[],flags:p.save.flags,coins:p.save.coins,room:p.def.id,stored:saved,health:p.save.maxHp,toast:p.toast?.text??null};
  },slot);
}
async function open(page:Page,j:WellNative){await j.drive([U],1);await j.drive([],25);expect((await state(page)).at).toBe(0);}
async function advance(page:Page,j:WellNative,stopAt?:number){
  for(let i=0;i<30;i++){
    const at=(await state(page)).at;
    if(at===null||at===stopAt)return;
    await j.drive(['Enter'],1);await j.drive([],15);
  }
  throw Error('Conversation did not reach its conclusion');
}
test('Expedition Continue • a missed First Bus follows Safar to Hisor and does not pay for the conversation twice',async({page},info)=>{
  const j=await wellBoot(page,{room:'h_gate',saveId:'h_gate',bosses:oldVictories,abilities:kit,coins:41,
    flags:{'talk:line4:walk':1,'c_manizha_printed':1,'talk:line4:firstBus':1,'talk:q_let_bobo':1,'c_house_lit':1}},'ru');
  const arrive=async()=>{await j.boot();await j.walk(9.5,.22);await j.stand('h_gate',15);};
  await arrive();await open(page,j);await advance(page,j);
  const receipt=await state(page);expect(receipt.stored.flags['song:last']).toBe(1);
  expect(receipt.toast).toBe('Строка песни: 1 из 7');
  await open(page,j);const memory=await state(page);
  expect(memory.lines[1]!.text).toContain('Манижа рисовала окошко');
  await advance(page,j,memory.lines.length-1);await j.drive([],160);await j.capture(info,'safar-remembers-the-window');
  expect((await state(page)).stored.flags['talk:expedition:fare']).toBeUndefined();
  await arrive();await open(page,j);await advance(page,j);
  expect((await state(page)).stored.flags['talk:expedition:fare']).toBe(1);
  await arrive();await open(page,j);expect((await state(page)).lines).not.toEqual(memory.lines);
  await advance(page,j);expect((await state(page)).coins).toBe(41);
});
test('Expedition Continue • the old wind-song marker needs Davlat’s actual translated verse and final line',async({page},info)=>{
  const j=await wellBoot(page,{room:'p_kishlak',saveId:'p_kishlak',bosses:oldVictories,abilities:kit,coins:41,maxHp:5,
    flags:{v_river_crossing:1,'talk:h1':1,'talk:h3':1,'song:water':1,'song:bread':1,'song:fire':1,'song:dark':1,'song:stars':1,'song:last':1}},'tg');
  const arrive=async(hp=5)=>{
    await j.boot();await j.walk(21.5,.22);
    expect(await j.state()).toMatchObject({room:'p_kishlak',bottom:8,wet:false,grounded:true,deaths:0,hp});
  };
  await arrive();await open(page,j);const song=await state(page);
  expect(song.lines[1]!.text).toContain('ба пешвози бод рав');
  await advance(page,j,1);await j.drive([],160);await j.capture(info,'davlat-sings-again');
  expect((await state(page)).flags['song:wind']).toBeUndefined();expect((await state(page)).health).toBe(5);
  await arrive();await open(page,j);await advance(page,j);
  const sung=await state(page);expect(sung.stored.flags['song:wind']).toBe(1);expect(sung.stored.flags['song:all']).toBe(1);expect(sung.stored.maxHp).toBe(6);
  expect(sung.toast).toBe('Суруд пурра шуд! +1 дил');await j.capture(info,'davlat-complete-song-notice-tg');
  await arrive(6);await open(page,j);expect((await state(page)).lines).not.toEqual(song.lines);
  await advance(page,j);expect((await state(page)).health).toBe(6);expect((await state(page)).coins).toBe(41);
});
