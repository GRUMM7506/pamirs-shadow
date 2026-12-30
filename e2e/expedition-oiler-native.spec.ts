import {expect,test,type Page} from '@playwright/test';
import type {SaveData} from '../src/game/save';
import {T} from '../src/engine/tilemap';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {boardLowerCage,brake,bucket,callTopFromWest,descendOilerShaft,dock,dryOiler,enterOilerNative,fromAxleToShaft,fromLiftMouthToCall,
  lift,leaveOilerNative,oil,oiler,oilerAudio,oilerBoot,oldItems,readOiler,releaseRealBrake,scale,toLowerLiftMouth,
  waitCage,watchOilerAudio,work} from './fixtures/oiler-native';
import {L,R,U} from './fixtures/well-native';

test.use({serviceWorkers:'block'});
const oldFunds={coins:72,items:oldItems,heartShards:1};
const gear=['swim','double'] satisfies SaveData['abilities'];
const records=['l_cave','r_sogd_names',bucket,lift];

async function upperByRealCage(page:Page,ability:SaveData['abilities']=gear,used=0){
  const j=await oilerBoot(page,{abilities:ability,flags:used?{[brake]:1}:{}});
  const boot=await j.boot();
  expect(boot).toMatchObject({room:lift,checkpoint:lift,bottom:dock.start,wet:false,hp:5,deaths:0});
  await boardLowerCage(j);await waitCage(j,dock.middle,true);
  if(!used)await releaseRealBrake(j);
  else await waitCage(j,dock.floor,true);
  return j;
}

test('145: западный люк открывает настоящий ход в Маслёнку без нового навыка, после возврата клеть вызывается снизу',async({page},info)=>{
  test.setTimeout(150000);
  const j=await upperByRealCage(page);
  await toLowerLiftMouth(j);
  const before=await readOiler(page,true);
  expect(before).toMatchObject({room:lift,feet:49,brake:1,oil:0,abilities:gear,...oldFunds,hatch:Array(4).fill(T.EMPTY)});
  expect(before.visits).not.toContain(oiler);
  expect(before.oldScale).toEqual(Array(4).fill(T.EMPTY));
  expect(before.oldBucket).toEqual(Array(4).fill(T.EMPTY));
  await j.capture(info,'145-native-lift-upper-approach-at-the-real-drop-hatch');
  const entered=await enterOilerNative(j);
  expect(entered).toMatchObject({room:oiler,feet:2,abilities:gear,oil:0,brake:1,light:false,sfx:0,flashes:false,...oldFunds});
  await j.capture(info,'145-actual-d430-top-catch-no-extra-skill');
  await descendOilerShaft(j,[5,8,11,14]);
  await j.walk(work.left,.25);await j.drive([],80);
  expect(await readOiler(page,true)).toMatchObject({room:oiler,feet:16,ground:true,...dryOiler,oil:0,brake:1,...oldFunds});
  await fromAxleToShaft(j);
  const returned=await leaveOilerNative(j);
  expect(returned).toMatchObject({room:lift,brake:1,oil:0,...oldFunds,cage:{floor:159,rider:false}});
  expect(returned.toast).not.toBe('A bucket rang.');
  await fromLiftMouthToCall(j);
  await j.capture(info,'145-return-to-empty-native-upper-cage-bank-before-calling');
  await callTopFromWest(j);
  await j.capture(info,'145-native-left-handle-called-reset-cage-to-f42');
  await j.axes('Step onto the upper cage before the normal departure timeout',lift,[[R,'x','more',100.2,59,true]]);
  await j.drive([],5);
  expect(await readOiler(page)).toMatchObject({room:lift,feet:42,cage:{floor:42,rider:true}});
  await waitCage(j,159,true);
  expect(await j.save()).toMatchObject({room:lift,saveId:lift,flags:{[brake]:1},coins:72,collected:oldItems});
  expect((await j.save()).flags[oil]??0).toBe(0);
});

test('145: запертый стопор по-прежнему разворачивает настоящую клеть на средней остановке',async({page},info)=>{
  const j=await oilerBoot(page);await j.boot();
  await boardLowerCage(j);
  const middle=await waitCage(j,107,true);
  expect(middle).toMatchObject({room:lift,feet:107,brake:0,oil:0,...dryOiler,...oldFunds});
  expect(middle.gates).toEqual(expect.arrayContaining([expect.objectContaining({flag:brake,closed:true})]));
  expect(middle.visits).not.toContain(oiler);expect(middle.visits).not.toContain(scale);
  await j.capture(info,'145-untouched-stock-mid-brake-really-closed');
  const lower=await waitCage(j,159,true);
  expect(lower).toMatchObject({feet:159,brake:0,oil:0,...dryOiler,...oldFunds});
  expect((await j.save()).flags[brake]).toBeUndefined();
  expect((await j.save()).flags[oil]).toBeUndefined();
});

test('145: тугая сторона не раскрывает винт, а прерванная смазка не записывает итог',async({page},info)=>{
  test.setTimeout(150000);
  const j=await upperByRealCage(page,['swim','double','dash'],1);
  await toLowerLiftMouth(j,'dash');await enterOilerNative(j);
  await descendOilerShaft(j,[5,8,11,14]);
  await j.walk(work.right,.21);await j.stand(oiler,16);
  await j.drive([U],1);await j.drive([],10);
  expect(await readOiler(page,true)).toMatchObject({room:oiler,toast:'The cloth went taut. The screw did not move.',bearing:{unwound:false,ticks:0},oil:0,...oldFunds});
  await j.capture(info,'145-cloth-stays-wrapped-from-the-wrong-side');
  await j.walk(work.left,.2);await j.drive([],15);await j.drive([U],1);await j.drive([],13);
  expect(await readOiler(page,true)).toMatchObject({toast:'The cloth came free of the screw.',bearing:{unwound:true,ticks:0},oil:0,...oldFunds});
  expect((await j.save()).flags[oil]??0).toBe(0);
  await j.capture(info,'145-correct-side-native-cloth-lifted-but-not-yet-oiled');
  await j.drive([U],1);await j.drive([],6);
  expect(await readOiler(page,true)).toMatchObject({oil:0,brake:1,bearing:{unwound:true,ticks:12},...oldFunds});
  await j.drive([L],24);await j.drive([],12);
  expect(await readOiler(page,true)).toMatchObject({oil:0,brake:1,bearing:{unwound:true,ticks:0},...oldFunds});
  expect((await j.save()).flags[oil]??0).toBe(0);
  await j.walk(work.left,.22);await j.drive([],7);await j.drive([U],1);await j.drive([],30);
  expect(await readOiler(page,true)).toMatchObject({room:oiler,oil:1,brake:1,...oldFunds,
    toast:'The screw turns more smoothly.'});
  expect(await j.save()).toMatchObject({room:lift,saveId:lift,flags:{[brake]:1,[oil]:1},coins:72,collected:oldItems});
  await j.capture(info,'145-durable-oiled-bearing-and-no-extra-reward');
  await watchOilerAudio(page);
  await fromAxleToShaft(j,'dash');
  expect(await oilerAudio(page).then(a=>a.filter(e=>e.name==='clink'&&e.room===lift))).toEqual([]);
  const back=await leaveOilerNative(j);
  expect(back).toMatchObject({room:lift,brake:1,oil:1,toast:'A bucket rang.',cage:{floor:159,rider:false},...oldFunds});
  const localClinks=await oilerAudio(page).then(a=>a.filter(e=>e.name==='clink'&&e.room===lift));
  expect(localClinks.map(e=>[e.pitch,e.volume])).toEqual([[.68,.48],[.83,.18]]);
  expect(localClinks[1]!.t-localClinks[0]!.t).toBe(9);
  await j.capture(info,'145-only-the-real-repaired-return-rings-the-local-bucket');
  await j.boot();
  expect(await readOiler(page)).toMatchObject({room:lift,brake:1,oil:1,abilities:['swim','double','dash'],...oldFunds});
});

const archives:readonly (readonly [string,readonly string[],Record<string,number>,string])[]=[

  ['достоверный визит и верхний стопор',[...records,oiler],{[brake]:1},oiler],
  ['старый настоящий ремонт, без повторной выдачи',[...records],{[brake]:1,[oil]:1},oiler],
  ['голый адрес с чужим стопором',[...records],{[brake]:1,[oil]:-1},lift],
  ['верхний стопор не открыт',[...records,oiler],{[brake]:-1,[oil]:1},lift],
];
for(const [label,visited,flags,home] of archives){
  test('145: архив — '+label,async({page})=>{
    const j=await oilerBoot(page,{room:oiler,saveId:oiler,visited:[...visited],flags,coins:81},'tg');
    await j.boot();await j.drive([],32);
    const live=await readOiler(page,true);
    expect(live).toMatchObject({room:home,x:home===oiler?19.5:75.5,feet:home===oiler?16:166,ground:true,...dryOiler,
      lang:'tg',abilities:gear,coins:81,items:oldItems,heartShards:1,flags});
    expect(await j.save()).toMatchObject({room:home,coins:81,collected:oldItems,flags});
    if(home===oiler&&flags[oil]===1){
      await j.walk(work.left,.22);await j.drive([U],1);await j.drive([],25);
      expect(await readOiler(page)).toMatchObject({oil:1,coins:81,items:oldItems});
    }
  });
}


test('145: доверенный палец удерживает вниз в реальный сервисный люк и нажимает прыжок для обратного хода',async({browser,baseURL},info)=>{
  test.setTimeout(125000);
  const ctx=await browser.newContext({baseURL,viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,
    serviceWorkers:'block'});
  try{
    const page=await ctx.newPage();
    await auditTouches(page);
    const j=await oilerBoot(page,{flags:{[brake]:1}},'tg');
    await j.boot();await boardLowerCage(j);await waitCage(j,42,true);
    await toLowerLiftMouth(j);
    const touch=new FannTouch(page,await ctx.newCDPSession(page));
    const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const before=await audit();
    await touch.stick(0,43);await touch.mask(BIT.down);
    await j.through([],oiler,95);
    await touch.release(false,n=>j.drive([],n));await j.drive([],14);
    expect(await readOiler(page,true)).toMatchObject({room:oiler,feet:2,ground:true,...dryOiler,lang:'tg',brake:1,oil:0,...oldFunds});
    await j.capture(info,'145-trusted-one-thumb-down-hold-into-Oiler-roof');
    await touch.button('jump');await touch.mask(BIT.jump);
    await j.through([],lift,75);
    await touch.release(false,n=>j.drive([],n));await j.drive([],18);
    expect(await readOiler(page,true)).toMatchObject({room:lift,ground:true,...dryOiler,lang:'tg',brake:1,oil:0,...oldFunds});
    const after=await audit();
    expect(after).toMatchObject({keyboard:before.keyboard,synthetic:0,maxActive:1});
    expect(after.trusted.pointerdown-(before.trusted.pointerdown??0)).toBeGreaterThanOrEqual(2);
    await j.capture(info,'145-trusted-one-thumb-return-to-d431-without-oil-or-kit-actions');
  }finally{await ctx.close();}
});
