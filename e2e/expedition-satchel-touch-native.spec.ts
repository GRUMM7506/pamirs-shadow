import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import type {LineJourney} from './fixtures/line-native';
import {
  backToLowerSatchelMouth,bodySnapshot,FREED,readBag,reachStrap,SATCHEL,satchelBoot,STEP,stepAt,stepRead,toStrap,toToe,upperStep,
} from './fixtures/satchel-native';
quietPassages();

test.use({serviceWorkers:'block',viewport:{width:667,height:375},isMobile:true,deviceScaleFactor:1});
test.setTimeout(170_000);
const audit=(j:LineJourney)=>j.page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);

async function nativeTouch(j:LineJourney){
  const t=new FannTouch(j.page,await j.page.context().newCDPSession(j.page));
  const release=()=>t.release(false,n=>j.drive([],n));
  const cross=async(dir:1|-1,room:string,feet:number)=>{
    await t.stick(dir*43,0);
    try{
      await t.mask(dir>0?BIT.right:BIT.left);
      for(let f=0;f<165&&(await stepRead(j.page)).room!==room;f+=3)await j.drive([],3);
      expect((await stepRead(j.page)).room).toBe(room);
    }finally{await release();}
    await j.drive([],24);
    return stepAt(j,room,feet);
  };
  const up=async()=>{
    await t.stick(0,-43);
    try{await j.drive([],2);await t.mask(BIT.up);}finally{await release();}
  };
  return {cross,up};
}

test('168 Satchel: two real one-thumb directions, then grounded Tajik Up on the outer strap',async({page},info)=>{
  await auditTouches(page);
  const j=await satchelBoot(page,STEP,{},'tg');
  await j.boot();await upperStep(j);await j.walk(34.5,.23);await stepAt(j,STEP,11);
  const t=await nativeTouch(j),baseline=await audit(j);
  await t.cross(-1,SATCHEL,79);await t.cross(1,STEP,11);
  const returned=await audit(j);
  expect(returned).toMatchObject({synthetic:0,keyboard:baseline.keyboard,maxActive:1});
  expect(returned.trusted.pointerdown).toBe((baseline.trusted.pointerdown??0)+2);
  await j.capture(info,'168-trusted-one-thumb-reciprocal-door-with-Wall-only');

  await j.walk(34.5,.23);await t.cross(-1,SATCHEL,79);
  // Keyboard takes the optional approach. The bag action itself is only
  // trusted touch, independently audited across this segment.
  await toToe(j);await toStrap(j);const stood=await reachStrap(j);
  const before=await audit(j),old=bodySnapshot(stood);
  expect(await readBag(page)).toMatchObject({flag:0});
  await t.up();await j.drive([],25);
  const after=await audit(j),done=await stepRead(page);
  expect(after).toMatchObject({synthetic:0,keyboard:before.keyboard,maxActive:1});
  expect(after.trusted.pointerdown).toBe((before.trusted.pointerdown??0)+1);
  expect(done.writes).toBe(stood.writes+1);
  expect(bodySnapshot(done)).toEqual({...old,flags:{...old.flags,[FREED]:1}});
  expect(await readBag(page)).toMatchObject({flag:1,slide:0,toast:expect.stringMatching(/риштаи кабуд/iu)});
  await j.capture(info,'168-real-Tajik-one-thumb-to-free-the-satchel');
  await backToLowerSatchelMouth(j);await t.cross(1,STEP,11);
});
