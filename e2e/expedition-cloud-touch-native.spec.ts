import {expect,test} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {advanceTo} from './fixtures/salt-step-native';
import {CLOUD,HORN,SHEARS,cloudBoot,stepAt,stepRead,walkCloud} from './fixtures/cloud-native';

test.use({serviceWorkers:'block',viewport:{width:667,height:375},isMobile:true,deviceScaleFactor:1});
test.setTimeout(170_000);

test('170 Cloud: trusted one-thumb both real seam directions and a two-finger ordinary wind jump',async({page},info)=>{
  await auditTouches(page);
  const j=await cloudBoot(page,SHEARS,{visited:[SHEARS],amulets:['anchor'],equipped:['anchor']},'tg');
  await j.boot();
  const {toStation}=await import('./fixtures/shears-native');
  await toStation(j);await j.walk(114.5,.23);
  const t=new FannTouch(page,await page.context().newCDPSession(page));
  const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
  const start=await audit(),release=()=>t.release(false,n=>j.drive([],n));
  const direction=async(dir:1|-1,to:string,floor:number)=>{
    await t.stick(dir*43,0);
    try{await t.mask(dir===1?BIT.right:BIT.left);await advanceTo(j,[],s=>s.room===to,'real touch cross into '+to,180,2);}
    finally{await release();}
    await j.drive([],20);await stepAt(j,to,floor);
  };
  await direction(1,CLOUD,28);await direction(-1,SHEARS,11);
  const both=await audit();
  expect(both).toMatchObject({synthetic:0,keyboard:start.keyboard,maxActive:1});
  expect(both.trusted.pointerdown).toBe((start.trusted.pointerdown??0)+2);
  await j.capture(info,'170-trusted-one-thumb-exact-both-real-seams');
  await direction(1,CLOUD,28);await walkCloud(j,33.5,.24);
  const before=await audit();
  await t.stick(43,0);
  try{
    await t.mask(BIT.right);
    await advanceTo(j,[],s=>s.x>=34.8,'trusted edge run-up',45,1);
    await t.button('jump');await j.drive([],3);await t.mask(BIT.right|BIT.jump);
    await advanceTo(j,[],s=>s.ground&&s.feet===28&&s.x>37.5,'trusted wind jump with owned boots, no Double',110,1);
  }finally{await release();}
  await stepAt(j,CLOUD,28);
  const after=await audit();
  expect(after).toMatchObject({synthetic:0,keyboard:before.keyboard,maxActive:2});
  expect(after.trusted.pointerdown).toBe((before.trusted.pointerdown??0)+2);
  expect((await stepRead(page)).visits).not.toContain(HORN);
  await j.capture(info,'170-trusted-two-finger-real-over-gap');
});
