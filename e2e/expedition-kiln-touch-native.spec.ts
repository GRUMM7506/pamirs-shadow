import {expect,test} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {lineAt} from './fixtures/line-native';
import {GAUGE,KILN,gaugeBellToKilnMouth,gaugeOldWetToUpperBell,kilnBoot,kilnPhysical} from './fixtures/kiln-native';

test.use({serviceWorkers:'block',viewport:{width:667,height:375},hasTouch:true,isMobile:true,deviceScaleFactor:1});
test.setTimeout(170_000);

test('165 Kiln: trusted dry crossing, simultaneous lower drop, ordinary jump and one-thumb actual return',async({page},info)=>{
  await auditTouches(page);
  const j=await kilnBoot(page);
  await j.boot();await gaugeOldWetToUpperBell(j);await gaugeBellToKilnMouth(j);
  const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
  const before=await audit(),t=new FannTouch(page,await page.context().newCDPSession(page));
  const end=()=>t.release(false,n=>j.drive([],n));
  const until=async(done:(s:Awaited<ReturnType<typeof kilnPhysical>>)=>boolean,budget:number,chunk=3)=>{
    let s=await kilnPhysical(page);
    for(let n=0;n<budget&&!done(s);n+=chunk){await j.drive([],chunk);s=await kilnPhysical(page);}
    expect(done(s),JSON.stringify(s)).toBe(true);
    return s;
  };
  await t.stick(-43,0);
  try{await until(s=>s.room===KILN,120);}finally{await end();}
  await j.drive([],24);await lineAt(j,KILN,11);
  await t.stick(-43,0);
  try{await until(s=>s.room===KILN&&s.x<=57.72,290);}finally{await end();}
  await j.drive([],10);
  expect(Math.abs((await lineAt(j,KILN,11)).x-57.5)).toBeLessThan(.70);
  await t.stick(0,43);await t.button('jump');
  try{await j.drive([],2);await t.mask(BIT.down|BIT.jump);}finally{await end();}
  await until(s=>s.room===KILN&&s.grounded&&s.feet===14,65);
  await j.capture(info,'165-trusted-two-finger-drop-to-true-supported-first-catch');
  await t.button('jump');
  try{await j.drive([],3);await t.mask(BIT.jump);await until(s=>s.room===KILN&&s.grounded&&s.feet===11,85);}finally{await end();}
  await t.stick(43,0);
  try{await until(s=>s.room===GAUGE,360);}finally{await end();}
  await j.drive([],24);await lineAt(j,GAUGE,28);
  await j.capture(info,'165-trusted-one-thumb-gauge-return');
  const after=await audit();
  expect(after).toMatchObject({keyboard:before.keyboard,synthetic:0,maxActive:2});
  expect(after.trusted.pointerdown).toBeGreaterThan((before.trusted.pointerdown??0)+4);
});
