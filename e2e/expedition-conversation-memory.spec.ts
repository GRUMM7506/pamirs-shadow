import {expect,test,type Page} from '@playwright/test';
import {wellBoot,U,type WellNative,oldVictories} from './fixtures/well-native';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import type {SaveData} from '../src/game/save';
import type {Lang} from '../src/game/settings';

test.use({serviceWorkers:'block'});
const slot='expedition4:pamir_shadow_slot_0';
async function state(page:Page){
  return page.evaluate(key=>{
    const p=(window as unknown as {__game:Game}).__game.scene as Play;
    const modal=p.modal as {i?:number;script?:{who:string;text:string;speakerName?:string}[]}|null;
    const saved=JSON.parse(localStorage.getItem(key)!) as SaveData;
    return {at:modal?.i??null,lines:modal?.script??[],flags:p.save.flags,coins:p.save.coins,room:p.def.id,stored:saved};
  },slot);
}
async function open(page:Page,j:WellNative){await j.drive([U],1);await j.drive([],24);expect((await state(page)).at).toBe(0);}
async function advance(page:Page,j:WellNative,stopAt?:number){
  for(let i=0;i<30;i++){
    const at=(await state(page)).at;
    if(at===null||at===stopAt)return;
    await j.drive(['Enter'],1);await j.drive([],15);
  }
  throw Error('Conversation did not reach the requested line');
}
test('Expedition Continue • interrupted Rafik parcel, exactly 80 on completion, legitimate old receipt cannot pay twice',async({page},info)=>{
  const j=await wellBoot(page,{room:'h_gate',saveId:'h_gate',bosses:oldVictories,coins:41,abilities:['dash','pogo','swim','double','wall','light','hook'],flags:{'q:letters':1}},'en');
  const arrive=async()=>{await j.boot();await j.walk(27.5,.22);await j.stand('h_gate',15);};
  await arrive();await open(page,j);
  const first=await state(page);
  expect(first.lines[0]).toMatchObject({who:'rafik',speakerName:'Rafik'});
  expect(first.lines[0]!.text).toContain('keeper of the peak');
  await advance(page,j,first.lines.length-1);await j.drive([],80);
  expect((await state(page)).flags['talk:r5']).toBeUndefined();
  expect((await state(page)).coins).toBe(41);
  await j.capture(info,'before-the-actual-handover');
  await arrive();await open(page,j);await advance(page,j);
  const paid=await state(page);
  expect(paid.coins).toBe(121);expect(paid.flags['talk:r5']).toBe(1);
  expect(paid.stored.flags['talk:r5']).toBe(1);expect(paid.stored.coins).toBe(121);
  expect(paid.flags['talk:r6']).toBeUndefined();expect(paid.flags['q:letters']).toBe(1);
  await arrive();await open(page,j);const next=await state(page);
  expect(next.lines.map(l=>l.text).join(' ')).toContain('who sent the parcel');
  await advance(page,j);expect((await state(page)).coins).toBe(121);
});
for(const [lang,flags,receipt,absent] of [
  ['ru',{v_float_delivered:1,l_lantern_lit:1},'Сын Ҳамида нарисовал','почерк Манижи'],
  ['tg',{v_road_done:1,l_lantern_lit:1},'Насиба','шиноварак'],
  ['en',{},'Who went out to the boat?','Manizha’s writing'],
] as const){
  test('Expedition Continue • Sitora gives only witnessed evidence • '+lang,async({page},info)=>{
    const j=await wellBoot(page,{room:'l_pier',saveId:'l_pier',abilities:['dash','pogo'],bosses:['serpent','dev'],visited:['l_pier'],flags:{l_lantern_lit:0,l_boat_log:0,l_guide_done:0,l_hold_drained:0,...flags as Record<string,number>}},lang);
    await j.boot();await j.walk(90.5,.25);await open(page,j);
    const talk=await state(page);
    expect(talk.lines[0]!.who).toBe('sitora');expect(talk.lines[1]!.text).toContain(receipt);
    expect(talk.lines.map(x=>x.text).join(' ')).not.toContain(absent);
    await advance(page,j,1);await j.drive([],170);await j.capture(info,'sitora-'+lang);await advance(page,j);
    expect((await state(page)).flags.v_float_delivered??0).toBe('v_float_delivered' in flags?1:0);
  });
}
for(const [lang,ending,line] of [
  ['ru','defer','Он всё ещё держит печать.'],
  ['tg','dawn','Ҳоло навбати ман аст'],
] as const satisfies readonly (readonly [Lang,string,string])[]){
  test('Expedition Continue • post-ending gate does not rewind on first or repeated talk • '+ending,async({page},info)=>{
    const j=await wellBoot(page,{room:'h_gate',saveId:'h_gate',bosses:[...oldVictories,'shadow'],abilities:['dash','pogo','swim','double','wall','light','hook'],ending,
      flags:{hisor_finale_ready:1,hisor_finale_chosen:1,['ending:'+ending]:1}},lang);
    await j.boot();await j.walk(9.5,.22);await j.stand('h_gate',15);await open(page,j);
    const first=await state(page);expect(first.lines[0]!.text).toContain(line);
    await j.drive([],180);await j.capture(info,'safar-'+ending);await advance(page,j);
    await open(page,j);expect((await state(page)).lines).toEqual(first.lines);
    expect((await state(page)).flags['song:last']).toBeUndefined();
  });
}

test('Expedition Continue • an overdue float can be handed to Hamid after he moves to the Pier, with one shard',async({page},info)=>{
  const j=await wellBoot(page,{room:'l_pier',saveId:'l_pier',abilities:['dash','pogo','swim'],bosses:['serpent','dev','nahang'],heartShards:0,
    flags:{v_float_line:1,v_float_delivered:0,'talk:f2':1,'talk:f3':1,'talk:expedition:float':1}},'ru');
  const arrive=async()=>{await j.boot();await j.walk(80.5,.22);await j.stand('l_pier',11);};
  await arrive();await open(page,j);const heard=await state(page);
  expect(heard.lines[0]!.who).toBe('hero');expect(heard.lines.at(-1)!.text).toContain('пока доски меняю');
  await advance(page,j,heard.lines.length-1);await j.drive([],170);await j.capture(info,'hamid-on-the-pier');
  expect((await state(page)).flags.v_float_delivered).toBe(0);await advance(page,j);
  const delivered=await state(page);expect(delivered.flags.v_float_delivered).toBe(1);expect(delivered.stored.heartShards).toBe(1);
  await arrive();await open(page,j);await advance(page,j);expect((await state(page)).stored.heartShards).toBe(1);
});
test('Expedition Continue • Safar’s envelope is not delivered merely by opening the dialogue; old receipts are respected',async({page},info)=>{
  const legacyFlags={'q:letters':1};
  Reflect.set(legacyFlags,'qi:let_bobo',true);Reflect.set(legacyFlags,'talk:q_let_bobo',false);
  const j=await wellBoot(page,{room:'h_gate',saveId:'h_gate',bosses:oldVictories,coins:41,abilities:['dash','pogo','swim','double','wall','light','hook'],flags:legacyFlags},'tg');
  const arrive=async()=>{await j.boot();await j.walk(9.5,.22);await j.stand('h_gate',15);};
  await arrive();await open(page,j);const initial=await state(page);
  expect(initial.lines.map(x=>x.text).join(' ')).toMatch(/мактуб|Мактуб/);
  await advance(page,j,initial.lines.length-1);expect((await state(page)).flags['talk:q_let_bobo']).toBe(false);
  expect((await state(page)).coins).toBe(41);
  await arrive();await open(page,j);await advance(page,j);const paid=await state(page);
  expect(paid.stored.flags['talk:q_let_bobo']).toBe(1);expect(paid.stored.coins).toBe(66);
  await arrive();await open(page,j);const gate=await state(page);expect(gate.lines.map(x=>x.text).join(' ')).toMatch(/Хуршед/);
  await advance(page,j,gate.lines.length-1);await j.drive([],160);await j.capture(info,'safar-back-at-the-gate');
  expect((await state(page)).flags['song:last']).toBeUndefined();await advance(page,j);expect((await state(page)).flags['song:last']).toBe(1);
  expect((await state(page)).coins).toBe(66);
});
