import { quietPassages } from './quiet-passages';
import {expect,test,type Page} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {BIT} from '../src/engine/input';
import {ASHT_WATER as water,ASHT_WATER_REWARD} from '../src/world/asht-water';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {healthy,pasture,pier,trailCloseMap,trailMap,trailStored} from './fixtures/asht-trail-native';
import {byInput,pastureBoot} from './fixtures/asht-pasture-native';
import {camp,campRead,carriedLambs,downPasture,enterCamp,escapePier,finishUmed,first,fromPierToCamp,inspectPen,lambPrize,
  oldCampBoot,openUmed,returnPasture,salt,saveCamp,stagePastureCamp,upFromPen} from './fixtures/asht-camp-native';
import {L,R,U,V} from './fixtures/well-native';
import {hopToward} from './fixtures/road-native';
quietPassages();

test.use({serviceWorkers:'block'});

/** The known R2 cutoff was an ochre sky square, visible in 66% / 100% of
 * these exact game viewport bands. Sample the actual just-saved screenshot,
 * retaining the adjacent dark terrain as an in-frame reference. */
async function buriedCorner(page:Page,png:string,right:boolean){
  const bytes=(await readFile(png)).toString('base64');
  return page.evaluate(async({bytes,right})=>{
    const path='data:image/png;base64,'+bytes;
    const img=await createImageBitmap(await (await fetch(path)).blob());
    if(img.width!==960||img.height!==540)throw Error('Expected the exact Camp desktop view');
    const c=new OffscreenCanvas(960,540).getContext('2d')!;
    c.drawImage(img,0,0);
    const bright=(x:number,w:number)=>{
      const d=c.getImageData(x,493,w,37).data;
      let count=0;
      for(let i=0;i<d.length;i+=4){
        if(.2126*d[i]!+.7152*d[i+1]!+.0722*d[i+2]!>64)count++;
      }
      return count/(w*37);
    };
    return {belowSeam:bright(right?840:18,right?107:87),rockReference:bright(350,120)};
  },{bytes,right});
}

test('134 Camp • true concealed Pier approach via Pasture and ordinary dry reciprocal trip',async({page},info)=>{
  const j=await pastureBoot(page,{abilities:['light'],amulets:['sense'],equipped:['sense'],lightMax:8,
    flags:{[water.quest]:0}});
  // Trail has eight real owned cells after the three sealed contour cells were retired.
  expect(await trailMap(page,j)).toMatchObject({cells:8});
  await trailCloseMap(j);
  await stagePastureCamp(j);
  await j.drive([V],26);
  expect(await campRead(page,true)).toMatchObject({room:pasture,...healthy,preview:null,lighting:true,sense:true,senseGlints:0});
  expect((await campRead(page)).visited).not.toContain(camp);
  expect(await trailMap(page,j)).toMatchObject({cells:14});
  await trailCloseMap(j);
  await j.capture(info,'134-Pasture-before-hidden-Camp-no-aperture-preview');
  await enterCamp(j);
  const s=await campRead(page,true);
  expect(s).toMatchObject({room:camp,...healthy,hidden:true,futureSolid:false,saltVisited:false,
    enemies:0,coins:41,shards:0,ghostLoot:[],flags:{[first]:0,[lambPrize]:0,[water.quest]:0}});
  expect(s.visited).toContain(camp);
  expect(await trailMap(page,j)).toMatchObject({cells:17});
  await trailCloseMap(j);
  const firstMouth='134-true-connection-from-the-Camp-bank';
  await j.capture(info,firstMouth);
  const campCorner=await buriedCorner(page,info.outputPath(firstMouth+'.png'),true);
  await inspectPen(j);
  expect(await campRead(page)).toMatchObject({pens:[expect.objectContaining({rescued:0,water:0})],
    troughs:[expect.objectContaining({flowing:0})]});
  await j.drive([U],1);
  const dry=await campRead(page,true);
  expect(dry).toMatchObject({dialogue:null,toast:expect.stringMatching(/Поилка сухая/u),
    coins:41,flags:{[water.quest]:0,[water.pin]:0,[water.flowing]:0}});
  await j.capture(info,'134-grounded-pen-and-dry-trough');
  await upFromPen(j);
  let reverse:string|null=null,reverseCorner:Awaited<ReturnType<typeof buriedCorner>>|null=null;
  await escapePier(j,async()=>{
    reverse=(await campRead(page,true)).preview;
    const secondMouth='134-visited-Camp-through-the-actual-Pasture-return';
    await j.capture(info,secondMouth);
    reverseCorner=await buriedCorner(page,info.outputPath(secondMouth+'.png'),false);
  });
  expect(await campRead(page)).toMatchObject({room:pier,...healthy,coins:41,shards:0,flags:{[first]:0,[water.quest]:0}});
  expect(s.preview,'visible corner into the already visited Pasture').toBe(pasture);
  expect(reverse,'visible return across the exact already visited Camp seam').toBe(camp);
  expect(reverseCorner).not.toBeNull();
  for(const sample of [campCorner,reverseCorner!]){
    expect(sample.belowSeam,'no light background square underneath the physical soil').toBeLessThan(.04);
    expect(sample.rockReference).toBeLessThan(.04);
  }
});

test('134 Camp • first talk at the kettle, interrupted before completion, real exit and second quiet conversation',async({page},info)=>{
  const j=await fromPierToCamp(page,{flags:{[water.quest]:0}});
  await saveCamp(page,j);
  await j.capture(info,'134-authentic-samovar-checkpoint');
  const intro=await openUmed(page,j);
  expect(intro.lines[0]).toMatch(/чайник/u);
  expect(intro.lines.some(line=>/ягнят|барят/iu.test(line))).toBe(true);
  await finishUmed(page,j,true);
  expect(await campRead(page)).toMatchObject({flags:{[first]:0,[water.quest]:0},coins:41,shards:0});
  expect((await trailStored(page)).flags[first]??0).toBe(0);
  await j.capture(info,'134-first-conversation-before-last-confirmation');
  await j.boot();
  expect(await campRead(page,true)).toMatchObject({room:camp,...healthy,feet:11,checkpoint:camp,abilities:[],flags:{[first]:0}});
  expect((await openUmed(page,j)).lines).toEqual(intro.lines);
  await finishUmed(page,j);
  expect((await trailStored(page)).flags).toMatchObject({[first]:1,[water.quest]:0});
  await returnPasture(j);await enterCamp(j);
  const again=await openUmed(page,j);
  expect(again.lines).not.toEqual(intro.lines);
  expect(again.lines.join(' ')).not.toMatch(/Оқсукон|Хуршед/u);
  await finishUmed(page,j);
  expect(await campRead(page)).toMatchObject({flags:{[first]:1,[water.quest]:0,[lambPrize]:0},coins:41,shards:0});
});

test('134 Camp • an actual Pasture Ram death returns to the newly used shelter before movement and survives Continue',async({page},info)=>{
  const j=await fromPierToCamp(page,{flags:{[water.quest]:0}});
  const balance=(await campRead(page)).coins;
  await saveCamp(page,j);await returnPasture(j);await downPasture(j);
  await j.walk(75.5,.24);await j.drive([],16);
  const chamber=await byInput(page,j,[R],s=>s.room===pasture&&s.ram.some(r=>r.move===1&&r.tell>7),
    'native Ram recognises hero approaching from the Camp side',180,1);
  expect(chamber).toMatchObject({hp:5,deaths:0});
  await j.capture(info,'134-real-Ram-danger-after-leaving-checkpoint');
  for(let i=0;i<70;i++){
    const s=await campRead(page);
    if(s.deaths===1)break;
    const ram=(await byInput(page,j,[],a=>a.ram.length>0,'read actual Ram',3,1)).ram[0]!;
    await j.drive([s.x<ram.x?R:L],12);
  }
  expect(await campRead(page)).toMatchObject({deaths:1,checkpoint:camp,saveRoom:camp});
  for(let i=0;i<24;i++){
    if((await campRead(page)).room===camp)break;
    await j.drive([],12);
  }
  const restored=await campRead(page,true);
  expect(restored).toMatchObject({room:camp,feet:11,ground:true,wet:false,hp:5,checkpoint:camp,deaths:1,enemies:0,abilities:[]});
  expect(restored.coins).toBeLessThanOrEqual(balance);
  await j.capture(info,'134-recovered-Camp-save-before-first-input');
  await j.boot();
  expect(await campRead(page)).toMatchObject({room:camp,feet:11,ground:true,hp:5,checkpoint:camp,deaths:1,enemies:0});
});

test('134 Camp • imported real flock/flow rewards wait for the last line and never repeat',async({page},info)=>{
  const j=await oldCampBoot(page,{abilities:['swim'],coins:72,heartShards:0,
    flags:{...carriedLambs,[first]:1,'talk:u3':1,[water.quest]:1,[water.pin]:1,[water.flowing]:1}},'en');
  const start=await campRead(page);
  expect(start).toMatchObject({room:camp,lang:'en',coins:72,flags:{[water.quest]:1,[lambPrize]:0}});
  const paidGold=start.coins+ASHT_WATER_REWARD;
  const isWater=(lines:string[])=>/Water|water|brine/.test(lines.join(' '));
  const firstRepeat=await openUmed(page,j);
  await finishUmed(page,j,true);
  expect(await campRead(page)).toMatchObject({coins:72,shards:0,flags:{[water.quest]:1,[lambPrize]:0}});
  await j.boot();expect((await openUmed(page,j)).lines).toEqual(firstRepeat.lines);
  await finishUmed(page,j);
  const second=await openUmed(page,j);
  expect(isWater(second.lines)).not.toBe(isWater(firstRepeat.lines));
  await finishUmed(page,j);
  const done=await campRead(page);
  expect(done).toMatchObject({coins:paidGold,flags:{[water.quest]:2,[lambPrize]:1}});
  expect(done.maxHp).toBe(start.maxHp+1);expect(done.shards).toBe(start.shards);
  await inspectPen({...j,page});
  await j.drive([U],1);
  const wet=await campRead(page,true);
  expect(wet.toast).toMatch(/Fresh water runs/u);
  expect(wet.pens).toEqual([expect.objectContaining({rescued:5,water:1})]);
  expect(wet.troughs).toEqual([expect.objectContaining({flowing:1})]);
  await j.capture(info,'134-imported-water-and-five-live-sheep-in-the-pen');
  await j.boot();await openUmed(page,j);await finishUmed(page,j);
  expect(await campRead(page)).toMatchObject({coins:paidGold,maxHp:done.maxHp,shards:done.shards,flags:{[water.quest]:2,[lambPrize]:1}});
});

test('134 Camp • the new Salt mouth does not grant Swim or start the water errand for a non-swimmer',async({page},info)=>{
  const j=await oldCampBoot(page,{abilities:['dash','double','pogo','light'],amulets:['sense'],equipped:['sense'],
    flags:{[first]:1,[water.quest]:0,[water.pin]:1}});
  const reply=await openUmed(page,j);
  expect(reply.lines.join(' ')).not.toMatch(/Оқсукон|Хуршед|чек[ау]/iu);
  await finishUmed(page,j);
  expect(await campRead(page)).toMatchObject({flags:{[water.quest]:0,[water.pin]:1,[water.flowing]:0},coins:41});
  await j.walk(26.5,.24);await hopToward(page,j,camp,20.5,11);
  await j.walk(2.3,.23);await j.drive([],12);
  expect(await campRead(page,true)).toMatchObject({room:camp,...healthy,futureSolid:false,saltVisited:false,preview:null});
  await j.through([L],salt,100);await j.drive([],22);
  const saltState=await campRead(page,true);
  expect(saltState).toMatchObject({room:salt,...healthy,feet:28,saltVisited:true,coins:41,flags:{[water.quest]:0,[water.pin]:1,[water.flowing]:0}});
  expect(saltState.abilities).not.toContain('swim');
  await j.through([R],camp,130);await j.drive([],20);
  expect(await campRead(page)).toMatchObject({room:camp,...healthy,feet:11,coins:41});
  await j.capture(info,'134-real-Salt-return-with-no-swimming-gift');
});

test('134 Camp • trusted Tajik one-thumb at both mouths, native kettle interaction and locale',async({browser,baseURL},info)=>{
  const ctx=await browser.newContext({baseURL,viewport:{width:667,height:375},isMobile:true,hasTouch:true,
    deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await ctx.newPage();await auditTouches(page);
    const j=await pastureBoot(page,{flags:{[water.quest]:0}},'tg');
    await stagePastureCamp(j);
    const read=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const a=await read(),touch=new FannTouch(page,await ctx.newCDPSession(page));
    const cross=async(sign:number,to:string)=>{
      await touch.stick(sign*45,0);await touch.mask(sign<0?BIT.left:BIT.right);
      for(let i=0;i<68&&(await campRead(page)).room!==to;i++)await j.drive([],5);
      await touch.release(false,n=>j.drive([],n));await j.drive([],20);
      expect(await campRead(page)).toMatchObject({room:to,feet:11,...healthy,abilities:[]});
    };
    await cross(-1,camp);
    await touch.stick(-45,0);await touch.mask(BIT.left);
    for(let i=0;i<112&&(await campRead(page)).x>29;i++)await j.drive([],3);
    await touch.release(false,n=>j.drive([],n));await j.drive([],8);
    expect(Math.abs((await campRead(page)).x-28.5)).toBeLessThan(1.3);
    await touch.stick(0,-42);await touch.mask(BIT.up);
    await j.drive([],3);await touch.release(false,n=>j.drive([],n));
    await expect.poll(async ()=>(await campRead(page)).dialogue).not.toBeNull();
    expect((await campRead(page)).dialogue!.lines.join(' ')).toMatch(/Наздики чойник|Панҷто/u);
    await j.drive([],48); // let the native Tajik line appear rather than photograph the fade-in
    await j.capture(info,'134-tg-real-touch-at-the-kettle');
    const b=await read();
    expect(b).toMatchObject({synthetic:0,keyboard:a.keyboard,maxActive:1});
    expect(b.trusted.pointerdown??0).toBeGreaterThanOrEqual((a.trusted.pointerdown??0)+3);
    await finishUmed(page,j);
    const beforeBack=await read();
    await cross(1,pasture);
    expect(await read()).toMatchObject({synthetic:0,keyboard:beforeBack.keyboard,maxActive:1});
    expect((await read()).trusted.pointerdown??0).toBeGreaterThan(beforeBack.trusted.pointerdown??0);
  }finally{await ctx.close();}
});
