import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {advanceTo} from './fixtures/salt-step-native';
import {crown,net,threads} from './fixtures/rigger-native';
import {BEACH,HORN,WHEEL,at,beachRoof,bootRigger,cycleAt,echoRead,hornRiseLower,hornTraverse,hornUpper,inventory} from './fixtures/lake-horn-native';
quietPassages();

test.use({serviceWorkers:'block',viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1});
test.setTimeout(240_000);
test('174 Lake Horn: trusted one-thumb seam and paused Tajik echo, real side return',async({page},info)=>{
  await auditTouches(page);
  const j=await bootRigger(page,{room:BEACH,saveId:BEACH,visited:[threads,crown,BEACH],abilities:['swim','double'],flags:{[net]:1}},'tg');
  await j.boot();await beachRoof(j);
  const t=new FannTouch(page,await page.context().newCDPSession(page));
  const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
  const release=()=>t.release(false,n=>j.drive([],n));const first=await audit();
  await t.button('jump');try{await t.mask(BIT.jump);await advanceTo(j,[],s=>s.room===HORN,'trusted native Beach roof entry',110,1);}finally{await release();}
  await j.drive([],20);await at(j,HORN,48);await hornRiseLower(j);await hornUpper(j);await hornTraverse(j);
  await j.walk(152.5,.23);await j.drive([],10);await at(j,HORN,11);const prior=await echoRead(page);
  await cycleAt(j,121);const upBefore=await audit();await t.stick(0,-43);
  try{await t.mask(BIT.up);await j.drive([],1);expect((await echoRead(page)).actor?.phase).toBe('outward');await j.drive([],54);expect((await echoRead(page)).actor?.phase).toBe('complete');}finally{await release();}
  expect((await echoRead(page)).words).toMatch(/Акси садо баргашт/);expect(inventory(await echoRead(page))).toEqual(inventory(prior));
  expect((await audit()).keyboard).toBe(upBefore.keyboard);await j.capture(info,'174-Tajik-trusted-native-complete-echo');
  await j.walk(175.5,.23);await at(j,HORN,11);const sideBefore=await audit();await t.stick(43,0);
  try{await t.mask(BIT.right);await advanceTo(j,[],s=>s.room===WHEEL,'trusted Horn Wheel side',120,1);}finally{await release();}
  await j.drive([],20);await at(j,WHEEL,28);await t.stick(-43,0);
  try{await t.mask(BIT.left);await advanceTo(j,[],s=>s.room===HORN,'trusted Wheel Horn return',120,1);}finally{await release();}
  await j.drive([],20);await at(j,HORN,11);const after=await audit();expect(after).toMatchObject({synthetic:0,maxActive:1,keyboard:sideBefore.keyboard});
  expect(after.trusted.pointerdown).toBe((first.trusted.pointerdown??0)+4);await j.capture(info,'174-trusted-Wheel-return');
});
