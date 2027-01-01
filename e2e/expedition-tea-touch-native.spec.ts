import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {advanceTo} from './fixtures/salt-step-native';
import {HORN,TEA,hornBoot,stepAt,stepRead} from './fixtures/horn-native';
import {hornRoof,hornFromRoof,teaUpper,teaDown,teaStation,teaRead,waitTea} from './fixtures/tea-native';
quietPassages();

test.use({serviceWorkers:'block',viewport:{width:667,height:375},isMobile:true,deviceScaleFactor:1});
test.setTimeout(240_000);
test('172 Tea: trusted one-thumb entry, separate fresh Up stations and native return on Tajik touch UI',async({page},info)=>{
  await auditTouches(page);
  const j=await hornBoot(page,HORN,{visited:[HORN]},'tg');await j.boot();await hornRoof(j);
  const t=new FannTouch(page,await page.context().newCDPSession(page));
  const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
  const release=()=>t.release(false,n=>j.drive([],n));
  const before=await audit();
  await t.button('jump');
  try{
    await t.mask(BIT.jump);await advanceTo(j,[],s=>s.room===TEA,'genuine trusted upward crossing',110,1);
  }finally{await release();}
  await j.drive([],20);await stepAt(j,TEA,31);
  await j.capture(info,'172-trusted-Tajik-upward-Tea-entry');
  await teaUpper(j);
  const press=async(phase:string)=>{
    const b=await audit();await t.stick(0,-43);
    try{await t.mask(BIT.up);await j.drive([],1);expect((await teaRead(page)).phase).toBe(phase);}
    finally{await release();}
    const a=await audit();expect(a).toMatchObject({synthetic:0,keyboard:b.keyboard,maxActive:1});
    expect(a.trusted.pointerdown).toBe((b.trusted.pointerdown??0)+1);
  };
  const prior=await stepRead(page);
  await teaStation(j,18.5);await press('hot');
  await teaStation(j,34.5);await press('cooling');await waitTea(j,'ready');await teaStation(j,34.5);await press('cooled');
  await teaStation(j,46.5);await press('served');await j.capture(info,'172-trusted-Tajik-elder');
  expect((await teaRead(page)).served).toBe(1);expect((await teaRead(page)).words).toContain('Раҳмат');expect((await stepRead(page)).writes).toBe(prior.writes+1);
  await teaDown(j);await t.stick(0,43);
  try{
    await t.mask(BIT.down);await advanceTo(j,[],s=>s.room===HORN,'genuine trusted downward crossing',130,1);
  }finally{await release();}
  await j.drive([],22);await stepAt(j,HORN,3);await hornFromRoof(j);
  const after=await audit();expect(after).toMatchObject({synthetic:0,maxActive:1});
  expect(after.trusted.pointerdown).toBe((before.trusted.pointerdown??0)+6);
});
