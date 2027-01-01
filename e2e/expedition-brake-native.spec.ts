import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {at,BEACON,verifyBlocked} from './fixtures/flume-native';
import {D,J,L,R,U,acceptedTouch,auditTouches} from './fixtures/well-native';
import {RIBS,BRAKE,DRYING,LOW,OLD_BRAKE,CLUTCH,bootBrake,oldMillInventory,readBrake,readBrakeGeometry,descendRibsToBrake,brakeBay,brakeToRibs,readDryer,finishDryerLadder} from './fixtures/brake-native';
quietPassages();

test.use({serviceWorkers:'block'});
test.setTimeout(330000);

test('Тяга: старый адрес и локальная лестница не подменяют посещение и открытый обратный путь',async({page})=>{
  const j=await bootBrake(page,BRAKE,{visited:[RIBS,'l_cave','v_roof'],flags:{v_dryer_shortcut:1,[BEACON]:1}});
  await j.boot();
  const s=await readBrake(page,true),old=await j.save();
  expect(s).toMatchObject(at(RIBS,28));
  expect(s.visits).not.toContain(BRAKE);
  expect(s.flags.v_dryer_shortcut).toBe(1); // valid old local proof doesn't authorize a stale target
  await j.drive([],90);
  expect(await j.save()).toEqual(old);
});

test('Тяга: известная комната с живым выходом к Рёбрам восстанавливается на сухой полке',async({page},info)=>{
  const j=await bootBrake(page,BRAKE,{abilities:['swim'],visited:[BRAKE,RIBS],flags:{[BEACON]:1}});
  await j.boot();
  const s=await readBrake(page,true);
  expect(s).toMatchObject({...at(BRAKE,28),abilities:['swim']});
  expect(s.x).toBeCloseTo(32.5,1);
  expect(s.flags.v_dryer_shortcut??0).toBe(0);
  expect(s.lookahead?.room).not.toBe(LOW);
  expect(await readBrakeGeometry(page)).toMatchObject({owned:'11/01/01/01',lowMouth:true,lowKnown:false});
  await j.capture(info,'149-authored-dry-continue-without-low-visit-or-shortcut');
});

for(const missing of ['swim',BEACON] as const){
  test('Тяга: '+missing+' необходим на обеих сторонах d520/d521',async({page},info)=>{
    const abilities=missing===BEACON?['swim','double','wall'] as const:['double','wall'] as const;
    const j=await bootBrake(page,RIBS,{abilities:[...abilities],flags:{[BEACON]:missing===BEACON?-1:1}});
    await j.boot();
    await verifyBlocked(j,{room:RIBS,x:74.5,feet:48,input:[D,J],side:'down',gate:[73,50,4,1],other:BRAKE});
    await j.capture(info,'149-ribs-missing-'+missing+'-actual-closed-shutter');
    await verifyBlocked(j,{room:BRAKE,x:14.5,feet:3,input:[J],side:'up',gate:[13,0,4,1],other:RIBS});
    await j.capture(info,'149-brake-missing-'+missing+'-actual-closed-shutter');
  });
}

for(const missing of [OLD_BRAKE,CLUTCH,'double'] as const){
  test('Тяга: '+missing+' необходим на обеих сторонах d526/d527',async({page},info)=>{
    const j=await bootBrake(page,BRAKE,{abilities:missing==='double'?['swim']:['swim','double'],visited:[BRAKE,RIBS],
      flags:{[OLD_BRAKE]:missing===OLD_BRAKE?-1:1,[CLUTCH]:missing===CLUTCH?-1:1}});
    await j.boot();
    await verifyBlocked(j,{room:BRAKE,x:35.5,feet:28,input:[L],side:'left',gate:[30,23,1,5],other:DRYING});
    await verifyBlocked(j,{room:DRYING,x:85.5,feet:11,input:[R],side:'right',gate:[89,6,1,5],other:BRAKE});
    await j.capture(info,'149-drying-missing-'+missing+'-actual-closed-shutter');
  });
}

test('Тяга: старый тормоз, сцепление и Крылья дают реальный сухой ход в Сушильню и обратно без верхнего фонаря',async({page},info)=>{
  const j=await bootBrake(page,BRAKE,{abilities:['double'],visited:[BRAKE,DRYING],flags:{[BEACON]:0,[OLD_BRAKE]:1,[CLUTCH]:1}});
  await j.boot();await j.stand(BRAKE,28);
  const old=oldMillInventory(await j.save());
  expect((await readBrake(page)).gates.some(g=>g.x===30&&g.y===23&&!g.closed)).toBe(true);
  await j.through([L],DRYING,125);await j.drive([],15);await j.stand(DRYING,11);
  await j.capture(info,'149-brake-to-real-old-drying-rack');
  await j.walk(85.5,.22);
  expect(await readBrake(page,true)).toMatchObject(at(DRYING,11));
  await j.through([R],BRAKE,125);await j.drive([],16);
  const back=await readBrake(page,true);
  expect(back).toMatchObject({...at(BRAKE,28),abilities:['double']});
  expect(back.flags[BEACON]??0).toBe(0);
  expect(back.flags.v_dryer_shortcut??0).toBe(0);
  expect(oldMillInventory(await j.save())).toEqual(old);
  await j.capture(info,'149-old-drying-to-brake-reciprocal-face');
});

test('Тяга: настоящий спуск с Рёбер и обычный обратный ход без включения лестницы',async({page},info)=>{
  const j=await bootBrake(page);await j.boot();
  const old=oldMillInventory(await j.save());
  await descendRibsToBrake(j);await j.capture(info,'149-actual-ribs-to-brake-receiving-tread');
  await brakeBay(j);await j.capture(info,'149-ordinary-reversible-brake-mid-bay');
  const prior=await readBrakeGeometry(page);
  expect(prior).toMatchObject({room:BRAKE,feet:28,hp:5,lowMouth:true,lowKnown:false,owned:'11/01/01/01'});
  await j.drive([D,J],45);await j.drive([],22);
  const still=await readBrake(page,true);
  expect(still).toMatchObject(at(BRAKE,28));expect(still.preview).not.toBe(LOW);
  expect(still.lookahead?.room).not.toBe(LOW);
  expect(still.flags.v_dryer_shortcut??0).toBe(0);
  await brakeToRibs(j);await j.capture(info,'149-real-brake-to-ribs-return-without-working-shortcut');
  expect(oldMillInventory(await j.save())).toEqual(old);
});

const flagsOnly=(s:Awaited<ReturnType<typeof readDryer>>)=>s.flags;
const shortcut='v_dryer_shortcut';
const floors=[14,17,20,23,26];
const steps=(active:boolean)=>floors.map(feet=>({feet,active,width:5}));
async function lowerStrike(j:Awaited<ReturnType<typeof bootBrake>>){
  await j.drive([J],1);
  await j.drive([U,'KeyX'],6);const hit=await readDryer(j.page);
  expect(hit).toMatchObject({attack:'up',ground:false,hp:5});
  await j.drive([],49);
  expect(await readDryer(j.page)).toMatchObject({ground:true,feet:28,hp:5});
}

test('Тяга: неправильный ход и удар с земли не закрепляют шестерню, правильный удар раскрывает настоящие ступени один раз',async({page},info)=>{
  const j=await bootBrake(page,BRAKE,{abilities:['swim'],visited:[BRAKE,RIBS]});
  await j.boot();await j.stand(BRAKE,28);
  const inv=oldMillInventory(await j.save()),old=flagsOnly(await readDryer(page));
  const before=await readDryer(page);
  expect(before).toMatchObject({belt:{direction:-1,sync:false},rungs:steps(false),shortcut:0});
  await j.walk(39.5,.2);await lowerStrike(j);
  expect(await readDryer(page)).toMatchObject({shortcut:0,belt:{direction:-1,sync:false},rungs:steps(false)});
  await j.capture(info,'149-native-up-strike-wrong-direction-no-shortcut');
  await j.walk(41.5,.2);
  await j.drive([U],1);const turning=await readDryer(page);
  expect(turning).toMatchObject({belt:{direction:1,sync:false},shortcut:0});
  await j.drive([],21);
  expect(await readDryer(page)).toMatchObject({belt:{direction:1,sync:true},rungs:steps(false),shortcut:0});
  await j.walk(39.5,.2);await j.drive([U,'KeyX'],1);await j.drive([],45);
  expect(await readDryer(page)).toMatchObject({shortcut:0,rungs:steps(false)}); // ground slash
  await j.drive([J],3);await j.drive(['KeyX'],1);await j.drive([],48);
  expect(await readDryer(page)).toMatchObject({shortcut:0,rungs:steps(false)}); // aerial side slash
  await lowerStrike(j);
  const solved=await readDryer(page),saved=await j.save();
  expect(solved).toMatchObject({shortcut:1,rungs:steps(true)});
  expect(saved.flags).toEqual({...old,[shortcut]:1});
  expect(oldMillInventory(saved)).toEqual(inv);
  await j.capture(info,'149-belt-latched-with-released-ladder');
  await finishDryerLadder(j);await j.capture(info,'149-actually-climb-the-optional-ladder-ordinary-jump');
  await j.boot();
  expect(await readDryer(page)).toMatchObject({shortcut:1,rungs:steps(true),feet:28});
  await j.walk(39.5,.2);await lowerStrike(j);
  expect(await j.save()).toEqual(saved);
});

test.describe('Тяга на сенсорном экране',()=>{
  test.use({viewport:{width:667,height:375},hasTouch:true,isMobile:true,deviceScaleFactor:1});
  test('реальная сенсорная кнопка прыгает из закрытого яруса в известные Рёбра после обычного подъёма',async({page},info)=>{
    await auditTouches(page);
    const j=await bootBrake(page,BRAKE,{abilities:['swim'],visited:[BRAKE,RIBS]});
    await j.boot();
    const inv=oldMillInventory(await j.save());
    // The actual preparation must climb the permanent stairs without a solved ladder.
    await j.walk(41.5,.23);await j.stand(BRAKE,28);
    const {hopToward}=await import('./fixtures/road-native');
    const {straightUp}=await import('./fixtures/measure-native');
    await hopToward(page,j,BRAKE,44.5,26);
    for(const feet of [23,20,17,14])await straightUp(j,BRAKE,feet);
    await hopToward(page,j,BRAKE,38.5,11);await j.walk(29.6,.21);
    await hopToward(page,j,BRAKE,26.4,9);await j.walk(14.5,.24);
    for(const feet of [6,3])await straightUp(j,BRAKE,feet);
    await acceptedTouch(page,j,info,'149-trusted-touch-real-d521-to-ribs','jump',async()=>{
      const s=await readBrake(page);return s.room===RIBS&&s.feet===48&&s.ground;
    });
    expect(await readBrake(page,true)).toMatchObject({...at(RIBS,48),abilities:['swim']});
    expect(oldMillInventory(await j.save())).toEqual(inv);
  });
});
