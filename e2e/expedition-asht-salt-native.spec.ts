import { quietPassages } from './quiet-passages';
import {expect,test,type Page} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {T} from '../src/engine/tilemap';
import {BIT} from '../src/engine/input';
import {ASHT_WATER as water,ASHT_WATER_REWARD} from '../src/world/asht-water';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {camp,campRead,finishUmed,first,inspectPen,oldCampBoot,openUmed,salt,upFromPen} from './fixtures/asht-camp-native';
import {
  airBell,approachSaltFlock,campSaltMouth,closet,crossCampPenGap,enterSalt,leaveSaltQuarry,lowerIntoBrine,pressValve,rejoinEastBank,
  saltEast,saltLamb,saltPurse,saltRead,saltToCamp,saltUntil,saltVessel,saltWest,saltWolfApproach,takePin,valveStance,waitThroughWolf,wool,
} from './fixtures/asht-salt-native';
import {healthy,trailCloseMap,trailMap,trailStored} from './fixtures/asht-trail-native';
import {L,U,V} from './fixtures/well-native';
quietPassages();

test.use({serviceWorkers:'block'});

async function darkSeamBand(page:Page,png:string,left:boolean){
  const bytes=(await readFile(png)).toString('base64');
  return page.evaluate(async({bytes,left})=>{
    const data=await(await fetch('data:image/png;base64,'+bytes)).blob();
    const image=await createImageBitmap(data);
    const c=new OffscreenCanvas(image.width,image.height).getContext('2d')!;
    c.drawImage(image,0,0);
    const sample=c.getImageData(left?18:840,493,left?87:107,37).data;
    let bright=0;
    for(let i=0;i<sample.length;i+=4)if(.2126*sample[i]!+.7152*sample[i+1]!+.0722*sample[i+2]!>64)bright++;
    return bright/(sample.length/4);
  },{bytes,left});
}

test('135 Salt • dry ordinary Camp in/out; map, glow and neighboring view stay private until the true first visit',async({page},info)=>{
  const j=await oldCampBoot(page,{coins:41});
  await campSaltMouth(page,j);
  const outside=await saltRead(page,true);
  expect(outside).toMatchObject({room:camp,...healthy,feet:11,preview:null,campWall:false,
    coins:41,abilities:[],flags:{[water.quest]:0,[water.pin]:0,[water.flowing]:0}});
  expect(outside.visited).not.toContain(salt);
  const before=await trailMap(page,j);await trailCloseMap(j);
  await j.capture(info,'135-unknown-Salt-not-projected-from-Camp');
  await enterSalt(page,j);
  const arriving=await saltRead(page,true);
  expect(arriving).toMatchObject({room:salt,...healthy,preview:camp,coins:41,abilities:[],futureRock:[false,false],closetBottom:Array(4).fill(T.EMPTY),closetBottomClosed:true,woolRoofClosed:true,
    flags:{[water.quest]:0,[water.pin]:0,[water.flowing]:0,[saltLamb]:0}});
  expect(arriving.collected).not.toContain(saltPurse);expect(arriving.visited).toContain(salt);
  const into='135-real-Salt-bank-shows-only-the-known-Camp-seam';
  await j.capture(info,into);
  expect(await darkSeamBand(page,info.outputPath(into+'.png'),false)).toBeLessThan(.04);
  expect((await trailMap(page,j)).cells).toBe(before.cells+7);await trailCloseMap(j);
  await valveStance(page,j);
  const blocked=await pressValve(page,j);
  expect(blocked).toMatchObject({room:salt,...healthy,coins:41,abilities:[],flags:{[water.quest]:0,[water.pin]:0,[water.flowing]:0}});
  await j.capture(info,'135-safe-dry-cistern-with-no-unearned-errand');
  await saltWest(page,j);await saltEast(page,j);
  await saltToCamp(page,j);
  expect(await saltRead(page,true)).toMatchObject({room:camp,...healthy,preview:salt,abilities:[],coins:41});
  const back='135-known-Salt-seam-on-actual-Camp-return';
  await j.capture(info,back);
  expect(await darkSeamBand(page,info.outputPath(back+'.png'),true)).toBeLessThan(.04);
});

test('135 Salt • fresh real Umed offer, acquire pin under brine, take air and return for one paid report',async({page},info)=>{
  const j=await oldCampBoot(page,{abilities:['swim'],coins:41});
  const intro=await openUmed(page,j);
  expect(intro.lines.some(l=>l.includes('Ягнят'))).toBe(true);
  expect(intro.lines.join(' ')).not.toMatch(/Оқсукон|цистерн/u);
  await finishUmed(page,j);
  expect((await trailStored(page)).flags).toMatchObject({[first]:1});
  const offer=await openUmed(page,j);
  expect(offer.lines.join(' ')).toMatch(/Оқсукон/u);
  await finishUmed(page,j,true);
  expect((await saltRead(page)).flags[water.quest]).toBe(0);
  await finishUmed(page,j);
  expect((await trailStored(page)).flags).toMatchObject({[water.quest]:1});
  await campSaltMouth(page,j);await enterSalt(page,j);
  const pinless=await pressValve(page,j);
  expect(pinless).toMatchObject({room:salt,...healthy,flags:{[water.quest]:1,[water.pin]:0,[water.flowing]:0},coins:41});
  expect(pinless.toast).toMatch(/чек[аиу]/iu);
  await lowerIntoBrine(page,j);
  const breath=await airBell(page,j);
  expect(breath.to.air).toBeGreaterThan(breath.from.air);
  await j.capture(info,'135-real-close-air-refuge-not-a-decoration');
  const {at,after}=await takePin(page,j);
  expect(at).toMatchObject({wet:true,headWet:true,swimming:true,flags:{[water.pin]:0}});
  expect(after).toMatchObject({hp:5,deaths:0,flags:{[water.pin]:1,[water.flowing]:0},coins:41});
  expect((await trailStored(page)).flags).toMatchObject({[water.pin]:1});
  await j.capture(info,'135-pin-is-earned-by-real-swimming-up-in-the-brine');
  await rejoinEastBank(page,j);
  const opened=await pressValve(page,j);
  expect(opened).toMatchObject({room:salt,...healthy,coins:41,flags:{[water.quest]:1,[water.pin]:1,[water.flowing]:1}});
  expect(opened.parts.some(o=>o.part==='valve'&&o.opened>0)).toBe(true);
  await j.drive([],40);
  expect((await saltRead(page)).parts).toEqual(expect.arrayContaining([expect.objectContaining({part:'valve',opened:1})]));
  await j.capture(info,'135-fresh-water-visibly-runs-from-the-open-cistern');
  expect((await trailStored(page)).flags).toMatchObject({[water.quest]:1,[water.pin]:1,[water.flowing]:1});
  await saltToCamp(page,j);await crossCampPenGap(page,j);
  await inspectPen({...j,page});
  await j.drive([U],1);
  expect(await campRead(page,true)).toMatchObject({troughs:[expect.objectContaining({flowing:1})],toast:expect.stringMatching(/пресная вода/u)});
  await j.capture(info,'135-fresh-water-really-reaches-the-Camp-trough');
  await upFromPen({...j,page});
  const report=await openUmed(page,j);
  expect(report.lines.join(' ')).toMatch(/пресная вода|Пресная вода/u);
  await finishUmed(page,j,true);
  expect(await saltRead(page)).toMatchObject({coins:41,flags:{[water.quest]:1,[water.flowing]:1}});
  expect((await trailStored(page)).coins).toBe(41);
  await j.boot();
  expect((await openUmed(page,j)).lines).toEqual(report.lines);
  await finishUmed(page,j);
  expect(await saltRead(page)).toMatchObject({coins:41+ASHT_WATER_REWARD,flags:{[water.quest]:2,[water.flowing]:1}});
  await j.boot();await openUmed(page,j);await finishUmed(page,j);
  expect(await saltRead(page)).toMatchObject({coins:41+ASHT_WATER_REWARD,flags:{[water.quest]:2,[water.flowing]:1}});
});

test('135 Salt • a real swimmer cannot take the pin before meeting Umed; holding Down or Air alone is not an interaction',async({page},info)=>{
  const j=await oldCampBoot(page,{abilities:['swim'],coins:41},'en');
  await campSaltMouth(page,j);await enterSalt(page,j);
  await pressValve(page,j);
  await lowerIntoBrine(page,j);await airBell(page,j);
  const next=await takePin(page,j);
  expect(next.at).toMatchObject({wet:true,headWet:true,swimming:true,flags:{[first]:0}});
  expect(next.after).toMatchObject({hp:5,deaths:0,coins:41,flags:{[first]:0,[water.quest]:0,[water.pin]:0,[water.flowing]:0}});
  expect(next.after.toast).toMatch(/Umed|Umed knows/u);
  await j.capture(info,'135-swimming-and-Up-before-the-real-quest-cannot-take-the-pin');
  await rejoinEastBank(page,j);await saltToCamp(page,j);
  expect((await saltRead(page)).flags).toMatchObject({[first]:0,[water.quest]:0,[water.pin]:0,[water.flowing]:0});
});

test('135 Salt • old active water proof without a surviving pin remains valid and does not pay twice',async({page},info)=>{
  const j=await oldCampBoot(page,{abilities:['swim'],coins:79,
    flags:{[first]:1,[water.quest]:1,[water.flowing]:1}},'en');
  await campSaltMouth(page,j);await enterSalt(page,j);
  const old=await pressValve(page,j);
  expect(old).toMatchObject({room:salt,...healthy,coins:79,flags:{[water.quest]:1,[water.pin]:0,[water.flowing]:1}});
  expect(old.parts.some(o=>o.part==='valve'&&o.opened===1)).toBe(true);
  await saltToCamp(page,j);await crossCampPenGap(page,j);
  const report=await openUmed(page,j);
  expect(report.lines.join(' ')).toMatch(/Fresh water reached the trough/u);
  await finishUmed(page,j);
  expect(await saltRead(page)).toMatchObject({coins:79+ASHT_WATER_REWARD,flags:{[water.quest]:2,[water.pin]:0,[water.flowing]:1}});
  await j.boot();await openUmed(page,j);await finishUmed(page,j);
  expect(await saltRead(page)).toMatchObject({coins:79+ASHT_WATER_REWARD,flags:{[water.quest]:2,[water.pin]:0,[water.flowing]:1}});
  await j.capture(info,'135-legacy-english-payment-is-not-minted-again');
});

test('135 Salt • old objects stay hidden outside, earned Wool roof gives no leak, and the linked Closet remains unvisited and unpreviewed',async({page},info)=>{
  const j=await oldCampBoot(page,{coins:41,abilities:['dash','pogo','swim','light','double'],amulets:['sense'],equipped:['sense'],
    lightMax:8,flags:{'design:west':1,'design:discover_a_closet':1,[water.quest]:2,[water.flowing]:1}});
  await campSaltMouth(page,j);await enterSalt(page,j);await valveStance(page,j);
  await j.drive([V],48);
  const outside=await saltRead(page,true);
  expect(outside).toMatchObject({room:salt,...healthy,lighting:true,sense:true,senseGlints:0,coins:41,flow:0,
    loot:{purse:{allowed:false,glow:0,paint:false}},futureRock:[false,false],closetBottom:Array(4).fill(T.EMPTY),closetBottomClosed:false,woolRoofClosed:false,futureVisit:false});
  expect(outside.visited).not.toContain(wool);expect(outside.visited).not.toContain(closet);expect(outside.collected).not.toContain(saltPurse);
  await j.capture(info,'135-no-outside-glow-new-map-marker-or-fake-future-route');
  await saltToCamp(page,j);
});

test('135 Salt • actual Wolf warning, old optional vessel and purse, one real lamb, and climbing back out',async({page},info)=>{
  const j=await oldCampBoot(page,{abilities:['light'],coins:41,lightMax:8,amulets:['sense'],equipped:['sense']});
  await campSaltMouth(page,j);await enterSalt(page,j);await saltWest(page,j);
  await approachSaltFlock(page,j);
  expect(await saltRead(page)).toMatchObject({coins:41,flags:{[saltLamb]:0,[water.quest]:0},lightMax:8});
  await saltUntil(page,j,[L],s=>s.flags[saltLamb]===1,'touch the true salt lamb without an invented water reward',60,1);
  await j.drive([],48);
  expect(await saltRead(page,true)).toMatchObject({room:salt,...healthy,feet:31,coins:41,lightMax:8,flags:{[saltLamb]:1,[water.quest]:0}});
  await j.capture(info,'135-real-grounded-sheep-and-its-independent-lamb-receipt');
  const warn=await saltWolfApproach(page,j);
  expect(warn.s).toMatchObject({room:salt,...healthy,feet:43,coins:41,lightMax:8});
  await j.capture(info,'135-visible-native-Wolf-warning-below-those-boards');
  await waitThroughWolf(page,j);
  await saltUntil(page,j,[L,V],s=>s.collected.includes(saltVessel),'the intentional old vessel lies before the cache',110,1);
  await saltUntil(page,j,[L,V],s=>s.x>15.3&&s.x<16,'actual external foothold before the cache cover',42,1);
  await j.drive([V],2);
  const threshold=await saltRead(page,true);
  expect(threshold).toMatchObject({room:salt,...healthy,coins:41,lighting:true,sense:true,senseGlints:0,
    loot:{purse:{allowed:false,glow:0,paint:false},vessel:null},lightMax:9});
  expect(threshold.x).toBeGreaterThan(14.5);expect(threshold.collected).not.toContain(saltPurse);
  await j.capture(info,'135-old-purse-cannot-leak-through-the-visible-low-embankment');
  await saltUntil(page,j,[L],s=>s.collected.includes(saltPurse),'deliberately enter the real false wall for the historic +5',145,1);
  const found=await saltRead(page,true);
  expect(found).toMatchObject({room:salt,...healthy,coins:46,lightMax:9,loot:{purse:null,vessel:null},
    flags:{[water.quest]:0,[water.flowing]:0,[saltLamb]:1}});
  expect(found.collected.filter(x=>x===saltPurse)).toEqual([saltPurse]);
  expect((await trailStored(page)).collected).toEqual(expect.arrayContaining([saltVessel,saltPurse]));
  expect(found).toMatchObject({futureRock:[false,false],closetBottom:Array(4).fill(T.EMPTY),closetBottomClosed:true,woolRoofClosed:true,futureVisit:false,preview:null});
  await j.capture(info,'135-true-hidden-pocket-and-no-false-Closet-exit-under-it');
  const survived=await leaveSaltQuarry(page,j);await saltToCamp(page,j,survived);
  expect(await saltRead(page)).toMatchObject({room:camp,coins:46,lightMax:9,hp:survived,deaths:0});
  await j.boot();await campSaltMouth(page,j);await enterSalt(page,j);
  expect(await saltRead(page,true)).toMatchObject({room:salt,...healthy,coins:46,lightMax:9,lambs:[],loot:{purse:null,vessel:null},
    flags:{[saltLamb]:1,[water.quest]:0}});
});

test('135 Salt • genuine historical Salt slot stays safe; an unrelated lookalike without admission falls back without granting history',async({browser,baseURL})=>{
  for(const found of [false,true]){
    const ctx=await browser.newContext({baseURL,serviceWorkers:'block'});
    try{
      const page=await ctx.newPage();
      const receipts=found?[saltVessel,saltPurse]:['historic:other-slot-item'];
      const j=await oldCampBoot(page,{room:salt,saveId:salt,visited:[camp],coins:81,collected:receipts,flags:{'fixture:unrelated':9}});
      expect(await saltRead(page,true)).toMatchObject({room:found?salt:camp,...healthy,feet:found?28:11,coins:81,
        flags:{'fixture:unrelated':9,[water.quest]:0,[water.flowing]:0}});
      if(found){
        expect(await saltRead(page,true)).toMatchObject({loot:{purse:null,vessel:null},collected:receipts});
        await saltToCamp(page,j);
      }else{
        const s=await saltRead(page,true);expect(s.visited).not.toContain(salt);expect(s.collected).toEqual(receipts);
      }
    }finally{await ctx.close();}
  }
});

test('135 Salt • trusted one-thumb goes both ways and operates the real dry valve with a legitimate carried pin',async({browser,baseURL},info)=>{
  const ctx=await browser.newContext({baseURL,viewport:{width:667,height:375},isMobile:true,hasTouch:true,
    deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await ctx.newPage();await auditTouches(page);
    const j=await oldCampBoot(page,{abilities:['swim'],flags:{[first]:1,[water.quest]:1,[water.pin]:1}},'tg');
    await campSaltMouth(page,j);
    const read=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const before=await read(),t=new FannTouch(page,await ctx.newCDPSession(page));
    const stick=async(x:number,y:number,bits:number,until:()=>Promise<boolean>)=>{
      await t.stick(x,y);await t.mask(bits);
      for(let i=0;i<78&&!(await until());i++)await j.drive([],4);
      await t.release(false,n=>j.drive([],n));await j.drive([],10);
      expect(await until()).toBe(true);
    };
    await stick(-44,0,BIT.left,async()=>(await saltRead(page)).room===salt);
    await stick(-44,0,BIT.left,async()=>(await saltRead(page)).x<73);
    await stick(0,-42,BIT.up,async()=>(await saltRead(page)).flags[water.flowing]===1);
    expect(await saltRead(page,true)).toMatchObject({room:salt,lang:'tg',...healthy,feet:28,coins:41,
      flags:{[water.quest]:1,[water.pin]:1,[water.flowing]:1},toast:expect.stringMatching(/об|Об/u)});
    await j.capture(info,'135-trusted-Tajik-freshwater-valve-on-real-dry-rock');
    await stick(44,0,BIT.right,async()=>(await saltRead(page)).room===camp);
    expect(await read()).toMatchObject({keyboard:before.keyboard,synthetic:0,maxActive:1});
    expect((await read()).trusted.pointerdown??0).toBeGreaterThanOrEqual((before.trusted.pointerdown??0)+4);
    expect(await saltRead(page,true)).toMatchObject({room:camp,...healthy,feet:11,coins:41});
  }finally{await ctx.close();}
});
