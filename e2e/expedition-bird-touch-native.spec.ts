import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {advanceTo} from './fixtures/salt-step-native';
import {BIRD,at,birdLower,birdRead,birdUpper,bootRigger,crown,crownFromHatch,crownHatch,inventory,ladder,ladderToCrown,net,waitBird} from './fixtures/bird-native';
quietPassages();

test.use({serviceWorkers:'block',viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1});
test.setTimeout(240_000);
test('173 Bird: trusted one-thumb up/down seam and locally grounded Tajik observation',async({page},info)=>{
  await auditTouches(page);
  const j=await bootRigger(page,{room:ladder,saveId:ladder,visited:[ladder,crown],abilities:['swim','double'],flags:{[net]:1}},'tg');
  await j.boot();await ladderToCrown(j);await crownHatch(j);
  const t=new FannTouch(page,await page.context().newCDPSession(page));
  const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
  const release=()=>t.release(false,n=>j.drive([],n));
  const before=await audit();await t.button('jump');
  try{await t.mask(BIT.jump);await advanceTo(j,[],s=>s.room===BIRD,'actual trusted upward entry',100,1);}
  finally{await release();}
  await j.drive([],24);await at(j,BIRD,65);await j.capture(info,'173-trusted-upward-seam');
  await birdUpper(j);await j.walk(49.5,.23);await j.drive([],8);
  const walkBefore=await audit();await t.stick(43,0);
  try{await t.mask(BIT.right);await advanceTo(j,[],s=>s.room===BIRD&&s.x>=52.1,'actual trusted quiet walk',60,1);}
  finally{await release();}
  await waitBird(j,'calm',90);await j.capture(info,'173-trusted-quiet-Tajik-perch');
  const walkAfter=await audit();expect(walkAfter).toMatchObject({keyboard:walkBefore.keyboard,synthetic:0,maxActive:1});
  await j.walk(72.5,.23);await j.drive([],12);const inv=await birdRead(page),upBefore=await audit();
  await t.stick(0,-43);
  try{await t.mask(BIT.up);await j.drive([],1);}finally{await release();}
  await j.drive([],12);const read=await birdRead(page);expect(read.words).toMatch(/Касе дар бандар нӯги озоди танобро/);expect(inventory(read)).toEqual(inventory(inv));
  expect((await audit()).keyboard).toBe(upBefore.keyboard);await j.capture(info,'173-trusted-Tajik-readable-vista');
  await birdLower(j);await t.stick(0,43);
  try{await t.mask(BIT.down);await advanceTo(j,[],s=>s.room===crown,'actual trusted downward return',130,1);}
  finally{await release();}
  await j.drive([],22);await at(j,crown,20);await crownFromHatch(j);
  const after=await audit();expect(after).toMatchObject({synthetic:0,maxActive:1});
  expect(after.trusted.pointerdown).toBe((before.trusted.pointerdown??0)+4);
});
