import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {FannTouch,auditTouches,type FannWindow} from './fann-input';
import {BIT} from '../src/engine/input';
import {actualCraneRails,backToCrown,basicKit,bootRigger,crown,downToRigger,floatReceipt,fromRiggerHandle,net,original,readRigger,
  reachCrane,rigger,riggerHatch,settled,threads,toRiggerHandle,west,worn} from './fixtures/rigger-native';
import {J,L,R,U} from './fixtures/well-native';
quietPassages();

test.use({serviceWorkers:'block'});
const prior=['l_cave','r_sogd_names',threads,crown];

test('146: обычный путь вдоль старого крана не проваливается, намеренное удержание вниз открывает обратимый ответвитель без сети',async({page},info)=>{
  test.setTimeout(210000);
  const j=await bootRigger(page);await j.boot();
  await reachCrane(j);
  await j.drive([U],1);await j.drive([],7);
  expect(await readRigger(page,true)).toMatchObject({room:crown,feet:33,net:0,float:0,...settled,...original});
  expect((await readRigger(page)).toast).toContain('right');
  await j.walk(80.5,.25);await j.drive([],25);
  const across=await readRigger(page,true);
  expect(across).toMatchObject({room:crown,feet:33,...settled,net:0,float:0,floatPaint:false,...original});
  expect(across.visits).not.toContain(rigger);
  expect(across.oldLakeVisits).toEqual([]);
  expect(across.gates).toEqual(expect.arrayContaining([expect.objectContaining({flag:net,closed:true})]));
  await j.capture(info,'146-ordinary-crane-floor-crossing-does-not-drop-through-the-boards');
  await riggerHatch(j);
  const entered=await downToRigger(j,true);
  expect(entered).toMatchObject({room:rigger,checkpoint:crown,feet:2,net:0,float:0,abilities:basicKit,lit:false,flashes:false,sfx:0,...original});
  await j.capture(info,'146-real-d484-roof-landing-at-minimum-light');
  await toRiggerHandle(j);
  await j.capture(info,'146-real-dry-footing-in-front-of-unfitted-knot');
  await j.drive([R],50);await j.drive([],10);
  const wall=await readRigger(page,true);
  expect(wall).toMatchObject({room:rigger,feet:19,...settled,net:0,float:0,preview:null,oldLakeVisits:[]});
  expect(wall.x).toBeGreaterThan(24.5);
  expect(wall.x).toBeLessThan(26);
  await fromRiggerHandle(j);
  expect(await backToCrown(j)).toMatchObject({room:crown,net:0,float:0,floatPaint:false,...original});
  await j.capture(info,'146-ordinary-jump-return-without-net-knot-or-item');
  await actualCraneRails(j);
  expect(await readRigger(page,true)).toMatchObject({room:crown,feet:23,net:0,float:0,...settled,...original});
  expect(await j.save()).toMatchObject({room:crown,saveId:crown,coins:73,collected:worn,flags:{[west]:1}});
  expect((await j.save()).flags[floatReceipt]??0).toBe(0);
});

test('146: спущенная сеть не меняет новый люк; узел держит только после наземного натяжения и запасной поплавок появляется снаружи после рывка на подходе',async({page},info)=>{
  test.setTimeout(240000);
  const kit=[...basicKit,'dash'] as const;
  const j=await bootRigger(page,{abilities:[...kit],flags:{[net]:1}});
  await j.boot();await reachCrane(j);
  await j.walk(69.5,.22);
  await j.drive([R,'KeyC'],1);
  expect((await readRigger(page)).dash).toBeGreaterThan(0);
  await j.drive([R],13);await j.drive([],12);
  const old=await readRigger(page,true);
  expect(old).toMatchObject({room:crown,feet:33,net:1,float:0,...settled,...original});
  expect(old.visits).not.toContain(rigger);
  await riggerHatch(j);await downToRigger(j);
  await toRiggerHandle(j);
  await j.drive(['KeyX'],2);await j.drive([],15);
  expect(await readRigger(page)).toMatchObject({knot:{seated:false,pull:0},float:0,net:1,...original});
  await j.drive([U],1);await j.drive([],19);
  expect(await readRigger(page,true)).toMatchObject({knot:{seated:true,pull:0},float:0,toast:'The loop fits the handle.'});
  await j.drive([R],4);await j.drive([],12);
  expect(await readRigger(page)).toMatchObject({float:0,knot:{seated:true,pull:0}});
  await j.drive([J],1);await j.drive([],48);
  expect(await readRigger(page)).toMatchObject({room:rigger,feet:19,...settled,float:0,knot:{seated:false,pull:0}});
  expect((await j.save()).flags[floatReceipt]??0).toBe(0);

  await j.walk(22.5,.22);await j.drive([],12);await j.drive([U],1);await j.drive([],8);
  const base=await readRigger(page);
  expect(base).toMatchObject({float:0,knot:{seated:true,pull:0}});
  await j.drive([L],10);await j.drive([],7);
  const ready=await readRigger(page,true);
  expect(ready).toMatchObject({room:rigger,net:1,float:1,toast:'The knot holds the float.',...settled,...original});
  expect(base.x-ready.x).toBeGreaterThanOrEqual(.75);
  expect(await j.save()).toMatchObject({room:crown,saveId:crown,coins:73,collected:worn,flags:{[net]:1,[floatReceipt]:1}});
  await j.capture(info,'146-real-left-tension-holds-spare-float-on-the-rope');
  await fromRiggerHandle(j,'dash');
  const installed=await backToCrown(j);
  expect(installed).toMatchObject({room:crown,net:1,float:2,floatPaint:true,toast:'The spare float is on the post.',...original});
  await j.capture(info,'146-real-d485-deposits-visible-spare-float-on-crown-post');
  const saved=await j.save();
  expect(saved).toMatchObject({room:crown,saveId:crown,coins:73,collected:worn,flags:{[net]:1,[floatReceipt]:2}});
  await j.boot();
  expect(await readRigger(page,true)).toMatchObject({room:crown,net:1,float:2,floatPaint:true,...original,abilities:kit});
  expect(await j.save()).toEqual(saved);
});

type Old=readonly [string,readonly string[],Record<string,number>,string];
const oldSlots:readonly Old[]=[
  ['настоящий старый визит, сеть не нужна',[...prior,rigger],{},rigger],
  ['исторический подтверждённый запас, не повторная выдача',prior,{[floatReceipt]:2},rigger],
  ['голый адрес и отрицательная запись',prior,{[floatReceipt]:-1},crown],
  ['импорт без прежней скобы',[...prior,rigger],{[west]:0,[floatReceipt]:1},'l_weight'],
];
for(const [label,visited,flags,expected] of oldSlots){
  test('146: архив — '+label,async({page})=>{
    const j=await bootRigger(page,{room:rigger,saveId:rigger,visited:[...visited],flags,coins:81},'tg');
    await j.boot();await j.drive([],28);
    const live=await readRigger(page,true);
    expect(live).toMatchObject({room:expected,lang:'tg',coins:81,items:worn,flags,heartShards:1,abilities:basicKit,...settled});
    if(expected===rigger)expect(live).toMatchObject({x:19.5,feet:19,net:0,float:flags[floatReceipt]??0});
    if(expected===crown)expect(live).toMatchObject({x:5.5,feet:28,floatPaint:false});
    expect(await j.save()).toMatchObject({room:expected,coins:81,collected:worn,flags});
  });
}

test('146: архив готового узла не ставит поплавок, пока герой действительно не вернулся из будки',async({page},info)=>{
  test.setTimeout(155000);
  const j=await bootRigger(page,{visited:[...prior,rigger],flags:{[floatReceipt]:1}});
  await j.boot();await reachCrane(j);
  expect(await readRigger(page,true)).toMatchObject({room:crown,float:1,floatPaint:false,net:0,...original});
  expect((await j.save()).flags[floatReceipt]).toBe(1);
  await riggerHatch(j);await downToRigger(j);
  expect(await backToCrown(j)).toMatchObject({room:crown,float:2,floatPaint:true,net:0,...original});
  await j.capture(info,'146-saved-ready-float-only-mounts-after-real-upward-crossing');
});

test('146: один доверенный палец намеренно проходит обе стороны люка, не трогая сеть',async({browser,baseURL},info)=>{
  test.setTimeout(185000);
  const ctx=await browser.newContext({baseURL,viewport:{width:667,height:375},deviceScaleFactor:1,isMobile:true,hasTouch:true,serviceWorkers:'block'});
  try{
    const page=await ctx.newPage();await auditTouches(page);
    const j=await bootRigger(page,{},'tg');await j.boot();await reachCrane(j);await riggerHatch(j);
    const t=new FannTouch(page,await ctx.newCDPSession(page));
    const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const before=await audit();
    await t.stick(0,43);await t.mask(BIT.down);await j.through([],rigger,95);
    await t.release(false,n=>j.drive([],n));await j.drive([],14);
    expect(await readRigger(page,true)).toMatchObject({room:rigger,feet:2,lang:'tg',float:0,net:0,...settled});
    await j.capture(info,'146-trusted-down-hold-enters-the-actual-roof');
    await t.button('jump');await t.mask(BIT.jump);await j.through([],crown,75);
    await t.release(false,n=>j.drive([],n));await j.drive([],60);
    expect(await readRigger(page,true)).toMatchObject({room:crown,feet:33,lang:'tg',float:0,net:0,...settled});
    const after=await audit();
    expect(after).toMatchObject({keyboard:before.keyboard,maxActive:1,synthetic:0});
    expect(after.trusted.pointerdown-(before.trusted.pointerdown??0)).toBeGreaterThanOrEqual(2);
    await j.capture(info,'146-trusted-return-to-old-crane-without-any-global-change');
  }finally{await ctx.close();}
});
