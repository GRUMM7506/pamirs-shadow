import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {dropLine,riseLine,type LineJourney} from './fixtures/line-native';
import {CANOPY,FOLD,SALT,WATER,WEST,WOOL,woolAt,woolBoot,woolRead,wovenState,waitYarnCycle} from './fixtures/wool-native';
quietPassages();

test.use({serviceWorkers:'block',viewport:{width:667,height:375},isMobile:true,deviceScaleFactor:1});
test.setTimeout(175_000);
const audit=(j:LineJourney)=>j.page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);

async function touchRunner(j:LineJourney){
  const t=new FannTouch(j.page,await j.page.context().newCDPSession(j.page));
  const until=async(end:(s:Awaited<ReturnType<typeof woolRead>>)=>boolean,max:number,step=2)=>{
    for(let n=0;n<=max;n+=step){
      const s=await woolRead(j.page);
      if(end(s)){expect(s.hp).toBe(5);expect(s.deaths).toBe(0);return s;}
      await j.drive([],step);
    }
    throw Error('The real touch movement did not reach its physical target: '+JSON.stringify(await woolRead(j.page)));
  };
  const release=()=>t.release(false,n=>j.drive([],n));
  const move=async(dir:1|-1,x:number)=>{
    await t.stick(dir*43,0);
    try{await until(s=>dir>0?s.x>=x:s.x<=x,110);}finally{await release();}
    await j.drive([],8);
  };
  const jump=async(room:string,floor:number,down=false)=>{
    if(down)await t.stick(0,43);
    await t.button('jump');
    try{
      await j.drive([],3);await t.mask(BIT.jump|(down?BIT.down:0));
      if(!down)await until(s=>s.room===room&&s.grounded&&s.feet===floor,105);
    }finally{await release();}
    if(down)await until(s=>s.room===room&&s.grounded&&s.feet===floor,100);
    return woolAt(j,room,floor);
  };
  const up=async()=>{
    await t.stick(0,-43);
    try{await j.drive([],2);await t.mask(BIT.up);}finally{await release();}
    await j.drive([],9);
  };
  return {move,jump,up};
}

test('166 Wool: trusted north to the boxed Fold, south to Salt, and both genuine reverse vertical landings',async({page},info)=>{
  await auditTouches(page);
  const j=await woolBoot(page,WOOL,{saveId:'a_camp',abilities:['swim'],flags:{[WEST]:1,[WATER]:1}});
  await j.boot();await j.walk(74.5,.22);await woolAt(j,WOOL,11);
  const native=await touchRunner(j),before=await audit(j);
  for(const f of [8,5,3])await native.jump(WOOL,f);
  await native.jump(FOLD,14);
  await j.capture(info,'166-trusted-ordinary-jump-up-to-Isolated-Fold');
  await native.jump(WOOL,3,true);
  for(const f of [5,8,11])await native.jump(WOOL,f,true);
  await native.move(1,79.30);await woolAt(j,WOOL,11);
  await native.jump(WOOL,14,true);
  await native.move(-1,74.72);await woolAt(j,WOOL,14);
  await native.jump(SALT,3,true);
  await j.capture(info,'166-trusted-two-finger-descent-Salt-from-actual-south-elbow');
  await native.jump(WOOL,14);
  await native.move(1,79.31);
  await native.jump(WOOL,11);
  const fin=await audit(j);
  expect(fin).toMatchObject({keyboard:before.keyboard,synthetic:0,maxActive:2});
  expect(fin.trusted.pointerdown).toBeGreaterThan((before.trusted.pointerdown??0)+10);
});

test('166 Wool: real one-thumb Up collects three actual grounded catches and then rethreads only once',async({page},info)=>{
  await auditTouches(page);
  const j=await woolBoot(page,WOOL,{saveId:'a_camp',flags:{[WEST]:1,[WATER]:0}});
  await j.boot();await woolAt(j,WOOL,11);
  const native=await touchRunner(j),before=await woolRead(page);
  const proveUp=async(x:number,floor:number,picked:number,done:number)=>{
    // Keyboard only takes the genuine approach to each physical catch; this
    // assertion requires the entire reactive upward gesture to be trusted touch.
    await j.walk(x,.22);await woolAt(j,WOOL,floor);
    const start=await audit(j);
    await native.up();
    expect(await wovenState(page)).toMatchObject({picked,done});
    const fin=await audit(j);
    expect(fin).toMatchObject({keyboard:start.keyboard,synthetic:0,maxActive:1});
    expect(fin.trusted.pointerdown).toBe((start.trusted.pointerdown??0)+1);
  };
  await proveUp(31.5,11,1,0);
  await j.walk(61.5,.22);await waitYarnCycle(j,false);await proveUp(61.5,11,3,0);
  await j.walk(21.4,.22);
  for(const f of [14,17,20,23])await dropLine(j,WOOL,f);
  await proveUp(14.5,23,7,0);
  await j.walk(21.4,.22);
  for(const f of [20,17,14,11])await riseLine(j,WOOL,f);
  await proveUp(46.5,11,7,1);
  const repaired=await woolRead(page);
  expect(repaired).toMatchObject({writes:before.writes+1,coins:before.coins,shards:before.shards,collected:before.collected});
  expect((await j.save()).flags[CANOPY]).toBe(1);
  await proveUp(46.5,11,7,1);
  expect((await woolRead(page)).writes).toBe(repaired.writes);
  await j.capture(info,'166-trusted-one-thumb-actual-canopy-rethread');
});
