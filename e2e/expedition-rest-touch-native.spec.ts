import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {LINE,VAULT,WITNESS,YARD,lineAt,lineBoot,lineRead} from './fixtures/line-native';
import {REST} from './fixtures/vault-native';
import {restNativeRead,restServiceWest} from './fixtures/rest-native';
quietPassages();

test.use({serviceWorkers:'block',viewport:{width:667,height:375},hasTouch:true,isMobile:true,deviceScaleFactor:1});
test.setTimeout(145_000);

test('164 Rest: trusted two-finger native entrance and one-thumb seated reading with actual tap completion',async({page},info)=>{
  await auditTouches(page);
  const j=await lineBoot(page,VAULT,{visited:['l_cave',YARD,LINE,VAULT],flags:{[WITNESS]:1}});
  await j.boot();await restServiceWest(j);
  const before=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
  const t=new FannTouch(page,await page.context().newCDPSession(page));
  const end=()=>t.release(false,n=>j.drive([],n));
  await t.stick(0,43);await t.button('jump');
  try{await j.drive([],2);await t.mask(BIT.down|BIT.jump);}finally{await end();}
  await j.drive([],75);await lineAt(j,REST,3);
  for(const f of [5,8,11]){
    await t.stick(0,43);await t.button('jump');
    try{await j.drive([],2);await t.mask(BIT.down|BIT.jump);}finally{await end();}
    await j.drive([],35);await lineAt(j,REST,f);
  }
  await t.stick(43,0);
  try{
    // Observable position only: hold the native stick until the bench is within range.
    let s=await lineRead(page);
    for(let i=0;i<31&&s.x<21.95;i++){
      await j.drive([],3);s=await lineRead(page);
    }
    expect(s.x).toBeGreaterThanOrEqual(21.95);
  }finally{await end();}
  await j.drive([],10);
  const settled=await lineAt(j,REST,11);
  expect(Math.abs(settled.x-22.5)).toBeLessThan(.8);
  const activate=async()=>{
    await t.stick(0,-43);
    try{await j.drive([],2);}finally{await end();}
    await j.drive([],12);
    expect(await restNativeRead(page)).toMatchObject({state:'sit',modal:{page:0,tap:true}});
    expect(await page.evaluate(()=>(window as unknown as FannWindow).__touch.advanceMode())).toBe(true);
  };
  const tap=async()=>{
    const box=await page.locator('#game').boundingBox();
    expect(box).not.toBeNull();
    await page.touchscreen.tap(box!.x+box!.width*.66,box!.y+box!.height*.28);
    await j.drive([],13);
  };
  await activate();
  await tap();await tap();
  expect(await restNativeRead(page)).toMatchObject({state:'sit',modal:{page:1,tap:true}});
  await j.capture(info,'164-trusted-touch-second-page-before-any-old-imprint');
  await tap();await tap();
  expect(await restNativeRead(page)).toMatchObject({state:'normal',modal:null});
  // Actual native Up after closed dialogue must be able to seat again.
  await activate();
  for(let i=0;i<5&&(await restNativeRead(page)).modal;i++)await tap();
  expect(await restNativeRead(page)).toMatchObject({state:'normal',modal:null});
  expect((await lineRead(page)).writes).toBe(settled.writes);
  const after=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
  expect(after).toMatchObject({keyboard:before.keyboard,synthetic:0,maxActive:2});
  expect(after.trusted.pointerdown).toBeGreaterThan((before.trusted.pointerdown??0)+10);
});
