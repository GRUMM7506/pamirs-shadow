import {expect,test} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {healthy} from './fixtures/camp-native';
import {
  LIGHT,DASH,actualHopperTell,camp,campIntoReeds,den,groveBackAcrossRoof,groveCacheBack,groveCacheOuter,groveLowerBank,groveQuietBankToRoof,retreatHopper,
  mudSlipAndDryRight,oldPouches,oxbow,poplars,poplarsBoot,postal,readPoplars,reeds,reedsBackToCamp,reedsDownToGroveMouth,
  reedsIntoGrove,survey,
} from './fixtures/poplars-native';
import {L} from './fixtures/well-native';

const future=[den,oxbow];
test.use({serviceWorkers:'block'});

test('Turanga Grove • actual no-ability old Camp and Reeds entrance, dry over mud and real return',async({page},info)=>{
  test.setTimeout(260_000);
  const j=await poplarsBoot(page,camp);
  await j.boot();
  const old=await readPoplars(page);
  await campIntoReeds(j);
  const reedsBefore=await readPoplars(page);
  expect(reedsBefore).toMatchObject({room:reeds,stones:{reeds:false,reedFoliage:false,reedCity:true},whisperGate:[{flag:'all:ab:double,ab:swim',closed:true}],oldReedPurseExists:true});
  await reedsIntoGrove(j,()=>j.capture(info,'126-actual-reeds-lower-shaft-and-supported-reciprocal-treads'));
  const arrived=await readPoplars(page);
  expect(arrived).toMatchObject({room:poplars,stones:{grove:false,den:false,swamp:false,oxbow:false},abilities:[],coins:old.coins,
    collected:old.collected,...healthy});
  expect(arrived.pouches.map(e=>e.key).sort()).toEqual([...oldPouches].sort());
  expect(arrived.pouches.every(e=>e.concealed)).toBe(true);
  await j.capture(info,'126-actual-reeds-to-grove-receiving-ledge');
  await groveLowerBank(j,()=>j.capture(info,'126-at-the-actual-f17-root-and-stone-mount'));
  await actualHopperTell(page,j);
  await j.capture(info,'126-visible-native-hopper-warning-before-the-leap');
  await retreatHopper(page,j);
  expect(await readPoplars(page)).toMatchObject({coins:old.coins,collected:old.collected,...healthy});
  await j.capture(info,'126-real-dry-bank-over-native-muddy-water');
  await groveQuietBankToRoof(page,j);
  await groveBackAcrossRoof(j);
  await reedsBackToCamp(page,j);
  const back=await readPoplars(page);
  expect(back).toMatchObject({room:camp,coins:old.coins,collected:old.collected,flags:old.flags,abilities:[],...healthy});
  for(const neighbor of future)expect(back.visits).not.toContain(neighbor);
});

test('Turanga Grove • the old purse corridor cannot bypass the real Den entrance, even with Dash',async({page},info)=>{
  test.setTimeout(240_000);
  const j=await poplarsBoot(page,reeds,{abilities:['dash','double','hook','light','swim','wall','pogo'],
    flags:{[survey]:0,[postal]:1,'boss:boar':1,t_survey_route:1},collected:['old-pamir-unrelated',...oldPouches]});
  await j.boot();
  await reedsIntoGrove(j);
  await groveLowerBank(j);
  await groveCacheOuter(j);
  // The true stopper starts at x13 inside the purse recess. The open Den
  // belongs to a separate lower-bank descent from the crown.
  await j.walk(15.5,.24);
  await j.drive([L],62);
  const walked=await readPoplars(page);
  expect(walked).toMatchObject({room:poplars,stones:{den:false,swamp:false,oxbow:false},...healthy});
  await j.drive([],7);
  await j.drive([L,DASH],1);
  const pulse=await readPoplars(page);
  expect(pulse.dashCooldown).toBeGreaterThan(walked.dashCooldown);
  await j.drive([L],45);
  const dashed=await readPoplars(page);
  expect(dashed).toMatchObject({room:poplars,stones:{den:false,swamp:false,oxbow:false},...healthy});
  expect(dashed.x).toBeCloseTo(14.3125,1);
  expect(dashed.flags[survey]).toBe(0);
  expect(dashed.visits).not.toContain(den);
  expect(dashed.preview).not.toBe(den);
  expect(dashed.collected).toEqual(walked.collected);
  await j.capture(info,'129-grove-purse-stone-does-not-bypass-authored-den');
});

test('Turanga Grove • unsupported historic address does not unlock the Grove or spring either old reward',async({page})=>{
  const j=await poplarsBoot(page,poplars,{abilities:[],bosses:[],flags:{[survey]:0,[postal]:0,'boss:leopard':0,'boss:dark':0}});
  await j.boot();
  const past=await readPoplars(page);
  expect(past.room).not.toBe(poplars);
  expect(past.abilities).toEqual([]);
  expect(past.coins).toBe(41);
  expect(past.collected.filter(k=>oldPouches.includes(k as typeof oldPouches[number]))).toEqual([]);
});

test('Turanga Grove • trusted Tajik one-thumb Down passes the real Reeds aperture',async({browser,baseURL},info)=>{
  const ctx=await browser.newContext({baseURL,viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await ctx.newPage();
    await auditTouches(page);
    const j=await poplarsBoot(page,reeds,{},'tg');
    await j.boot();
    await reedsDownToGroveMouth(j);
    const read=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const before=await read();
    const touch=new FannTouch(page,await ctx.newCDPSession(page));
    const advance=(n:number)=>j.drive([],n);
    await touch.stick(0,48);
    await touch.mask(BIT.down);
    for(let i=0;i<16&&(await readPoplars(page)).room!==poplars;i++)await advance(6);
    await touch.release(false,advance);
    await j.drive([],20);
    expect(await readPoplars(page)).toMatchObject({room:poplars,stones:{grove:false,den:false,swamp:false,oxbow:false},...healthy});
    const after=await read();
    expect(after).toMatchObject({synthetic:0,keyboard:before.keyboard,maxActive:1});
    expect(after.trusted.pointerdown??0).toBeGreaterThan(before.trusted.pointerdown??0);
    await j.capture(info,'126-trusted-tajik-real-down-and-dry-grove-catch');
  }finally{await ctx.close();}
});

/** Two actual historical pouches remain separate even if old save already collected one. */
test('Turanga Grove • hidden purse does not appear or mint money on the main lane even with Sense and Light',async({page},info)=>{
  const j=await poplarsBoot(page,reeds,{abilities:['light','dash'],amulets:['sense'],equipped:['sense'],
    collected:['old-pamir-unrelated',oldPouches[0]]});
  await j.boot();
  await reedsIntoGrove(j);
  await groveLowerBank(j);
  await groveCacheOuter(j);
  await j.walk(22.45,.15);
  const before=await readPoplars(page);
  expect(before).toMatchObject({room:poplars,coins:41,sense:true});
  expect(before.pouches.map(e=>e.key)).toEqual([oldPouches[1]]);
  await j.drive([LIGHT],38);
  const after=await readPoplars(page);
  expect(after).toMatchObject({room:poplars,coins:before.coins,collected:before.collected,writes:before.writes});
  expect(after.pouches[0]).toMatchObject({key:oldPouches[1],concealed:true});
  await j.capture(info,'126-sense-and-real-light-do-not-expose-the-old-purse');
});

test('Turanga Grove • intentional blind-root entry pays exactly the two separate old +5 keys once, with real egress',async({page},info)=>{
  test.setTimeout(260_000);
  const j=await poplarsBoot(page,reeds,{abilities:['light'],amulets:['sense'],equipped:['sense']});
  await j.boot();
  await reedsIntoGrove(j);
  await groveLowerBank(j);
  await groveCacheOuter(j);
  await j.walk(25.65,.15);
  await j.drive([LIGHT],56); // Outside the fake tile, with actual lamp and Sense.
  const exterior=await readPoplars(page);
  expect(exterior).toMatchObject({coins:41,lighting:true,sense:true});
  expect(exterior.fakeAlpha).toBeGreaterThan(.999);
  expect(exterior.pouches.every(e=>e.concealed)).toBe(true);
  await j.capture(info,'126-true-outer-root-wall-remains-closed-in-light');
  await j.walk(22.45,.15);
  const hidden=await readPoplars(page);
  expect(hidden.pouches.map(e=>[e.key,e.concealed])).toEqual(oldPouches.map(k=>[k,true]));
  await j.drive([LIGHT],45);
  const lit=await readPoplars(page);
  expect(lit).toMatchObject({coins:41,lighting:true,writes:hidden.writes});
  expect(lit.pouches.every(e=>e.concealed)).toBe(true);
  expect(lit.fakeAlpha).toBeLessThan(.25); // the first fade isn't the actual pickup chamber
  await j.capture(info,'126-early-entry-under-the-blind-root-does-not-yet-reveal-purses');
  await j.walk(20.9,.22);
  expect((await readPoplars(page)).pouches.every(e=>!e.concealed)).toBe(true);
  await j.capture(info,'126-intentional-body-entry-before-touching-either-purse');
  await j.walk(18.5,.22);
  const one=await readPoplars(page);
  expect(one).toMatchObject({coins:46,writes:hidden.writes+1});
  expect(one.collected).toContain(oldPouches[0]);
  expect(one.collected).not.toContain(oldPouches[1]);
  await j.walk(16.5,.22);
  const both=await readPoplars(page);
  expect(both).toMatchObject({coins:51,writes:hidden.writes+2,...healthy});
  expect(both.collected).toEqual([...hidden.collected,...oldPouches]);
  await j.capture(info,'126-two-historical-purses-collected-once');
  await groveCacheBack(j);
  await groveQuietBankToRoof(page,j);
  await groveBackAcrossRoof(j);
  await j.boot();
  await reedsIntoGrove(j);
  await groveLowerBank(j);
  await groveCacheOuter(j);
  await j.walk(16.5,.22);
  expect(await readPoplars(page)).toMatchObject({room:poplars,pouches:[],coins:51,collected:both.collected,...healthy});
});

test('Turanga Grove • legal old Grove checkpoint keeps the old first pouch and paper map without awarding the other',async({page},info)=>{
  const oldCollected=['old-pamir-unrelated',oldPouches[0]];
  const j=await poplarsBoot(page,poplars,{coins:117,collected:oldCollected,flags:{[survey]:1,[postal]:0,t_survey_bridge:1}});
  await j.boot();
  const archived=await readPoplars(page);
  expect(archived).toMatchObject({room:poplars,checkpoint:poplars,feet:5,coins:117,collected:oldCollected,
    flags:{[survey]:1,[postal]:0,t_survey_bridge:1},abilities:[],...healthy});
  expect(archived.pouches.map(e=>e.key)).toEqual([oldPouches[1]]);
  await j.capture(info,'126-valid-older-checkpoint-on-dry-safe-supported-receiving-board');
  await groveBackAcrossRoof(j);
  const back=await readPoplars(page);
  expect(back).toMatchObject({room:reeds,coins:117,collected:oldCollected,flags:archived.flags,...healthy});
  expect([61,64]).toContain(back.feet);
});

test('Turanga Grove • actual shallow muddy miss can be recovered with ordinary jumps and no Swim',async({page},info)=>{
  const j=await poplarsBoot(page,reeds);
  await j.boot();
  await reedsIntoGrove(j);
  await groveLowerBank(j);
  const wet=await mudSlipAndDryRight(page,j,()=>j.capture(info,'126-deliberate-shallow-mud-catch-no-drowning'));
  expect(wet.abilities).toEqual([]);
  const dry=await readPoplars(page);
  expect(dry).toMatchObject({room:poplars,feet:28,abilities:[],headWater:false,coins:41,...healthy});
  await j.capture(info,'126-real-recovery-onto-the-dry-east-bank');
});
