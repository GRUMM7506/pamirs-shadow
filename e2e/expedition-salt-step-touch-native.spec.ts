import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import type {LineJourney} from './fixtures/line-native';
import {
  advanceTo,bodySnapshot,enterSlickStrip,SPUR,STEP,stepAt,stepBoot,stepRead,studyNote,
} from './fixtures/salt-step-native';
quietPassages();

test.use({serviceWorkers:'block',viewport:{width:667,height:375},isMobile:true,deviceScaleFactor:1});
test.setTimeout(150_000);
const audit=(j:LineJourney)=>j.page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);

async function touch(j:LineJourney){
  const t=new FannTouch(j.page,await j.page.context().newCDPSession(j.page));
  const release=()=>t.release(false,(n)=>j.drive([],n));
  const side=async(dir:1|-1,end:(s:Awaited<ReturnType<typeof stepRead>>)=>boolean,budget:number)=>{
    await t.stick(dir*43,0);
    try{
      await t.mask(dir>0?BIT.right:BIT.left);
      for(let n=0;n<=budget;n+=6){
        const s=await stepRead(j.page);
        if(end(s)){expect(s).toMatchObject({hp:5,deaths:0,clip:false});return;}
        await j.drive([],6);
      }
      throw Error('Trusted joystick did not meet actual seam: '+JSON.stringify(await stepRead(j.page)));
    }finally{await release();}
  };
  const jump=async(room:string,floor:number,down=false)=>{
    if(down)await t.stick(0,43);
    await t.button('jump');
    try{
      await j.drive([],3);await t.mask(BIT.jump|(down?BIT.down:0));
      if(!down)await advanceTo(j,[],s=>s.room===room&&s.ground&&s.feet===floor,'actual touch jump landing',100,2);
    }finally{await release();}
    if(down)await advanceTo(j,[],s=>s.room===room&&s.ground&&s.feet===floor,'actual touch drop landing',100,2);
    await stepAt(j,room,floor);
  };
  const up=async()=>{
    await t.stick(0,-43);
    try{await j.drive([],2);await t.mask(BIT.up);}finally{await release();}
    await j.drive([],10);
  };
  return {side,jump,up};
}

test('167 Step: trusted mobile controls take the real reciprocal lower Spur crossing without skills',async({page},info)=>{
  await auditTouches(page);
  const j=await stepBoot(page,STEP,{abilities:[]});
  await j.boot();const original=await stepAt(j,STEP,45);
  const t=await touch(j),before=await audit(j);
  await t.side(1,s=>s.room===SPUR,140);
  await j.drive([],18);await stepAt(j,SPUR,62);
  await t.side(1,s=>s.room===SPUR&&s.x>=45.25,480);
  await j.drive([],12);await stepAt(j,SPUR,62);
  await t.jump(SPUR,65,true);
  await j.capture(info,'167-trusted-touch-at-old-Spur-dry-refuge');
  await t.jump(SPUR,62);
  await t.side(-1,s=>s.room===STEP,480);
  await j.drive([],18);
  expect(bodySnapshot(await stepAt(j,STEP,45))).toEqual(bodySnapshot(original));
  const a=await audit(j);
  expect(a).toMatchObject({synthetic:0,keyboard:before.keyboard,maxActive:2});
  expect(a.trusted.pointerdown??0).toBeGreaterThanOrEqual((before.trusted.pointerdown??0)+6);
  await j.capture(info,'167-real-trusted-touch-return-from-lower-Spur');
});

test('167 Step: one-thumb upward focus reads the dry rough shelf in Tajik with no durable reward',async({page},info)=>{
  await auditTouches(page);
  const j=await stepBoot(page,STEP,{abilities:[]},'tg');
  await j.boot();
  await enterSlickStrip(j);await j.walk(14.5,.22);await j.drive([],14);
  const old=await stepAt(j,STEP,43),before=await audit(j);
  const t=await touch(j);await t.up();
  const after=await stepRead(page);
  expect(after).toMatchObject({toast:studyNote.tg,writes:old.writes,coins:old.coins,collected:old.collected,modal:false});
  expect(bodySnapshot(after)).toEqual(bodySnapshot(old));
  const a=await audit(j);
  expect(a).toMatchObject({synthetic:0,keyboard:before.keyboard,maxActive:1});
  expect(a.trusted.pointerdown).toBe((before.trusted.pointerdown??0)+1);
  await j.capture(info,'167-one-thumb-Tajik-notches-read-on-real-rough-footing');
});
