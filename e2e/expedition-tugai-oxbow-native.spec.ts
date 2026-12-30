import {expect,test,type Page,type TestInfo} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {groveLowerBank,poplars,reeds,reedsIntoGrove} from './fixtures/poplars-native';
import {D,J,L,R,U,type WellNative} from './fixtures/well-native';
import {coins,dryDrop,dryRise,heart,oxbow,oxbowBoot,rawOxbow,readOxbow,secret,vessel,wetUntil,willow} from './fixtures/oxbow-native';

test.use({serviceWorkers:'block'});
const dry={hp:5,ground:true,wet:false,headWet:false,air:600,deaths:0,flow:0};
type BootOptions=Parameters<typeof oxbowBoot>[1];
async function toHatch(j:WellNative){
  await reedsIntoGrove(j);
  await groveLowerBank(j);
  await j.walk(37.5,.23);await j.drive([],20);await j.stand(poplars,28);
  for(const f of [31,34,37,40,43])await dryDrop(j,poplars,f);
  await j.walk(44.5,.24);
  for(const f of [46,49])await dryDrop(j,poplars,f);
}
async function atGrove(page:Page,options:BootOptions={},lang:'ru'|'tg'|'en'='ru'){
  const j=await oxbowBoot(page,options,lang,reeds);
  await j.boot();await toHatch(j);
  return j;
}
async function crossDown(j:WellNative,info?:TestInfo){
  await j.through([D,J],oxbow,85);await j.drive([],24);await j.stand(oxbow,2);
  if(info)await j.capture(info,'130-real-Grove-lower-bend-to-Oxbow-collar');
}
async function oxbowDown(j:WellNative){
  await j.walk(14.5,.24);
  for(const f of [5,8,11,14,17,20,23,26])await dryDrop(j,oxbow,f);
}
async function oxbowUp(j:WellNative){
  await j.walk(14.5,.24);
  for(const f of [23,20,17,14,11,8,5,2])if((await j.state()).bottom>f)await dryRise(j,oxbow,f);
}
async function crossBack(j:WellNative,info?:TestInfo){
  await j.through([J],poplars,90);await j.drive([],24);
  const s=await j.state();
  expect(s).toMatchObject({room:poplars,hp:5,grounded:true,wet:false,deaths:0});
  expect([46,49]).toContain(s.bottom);
  if(info)await j.capture(info,'130-real-return-into-the-Grove-lower-landing');
}

test('130 Oxbow • real reciprocal Grove shaft and the dry upper bank without abilities',async({page},info)=>{
  const j=await atGrove(page);
  const saved=await rawOxbow(page);
  await j.capture(info,'130-Grove-preview-of-the-live-lower-aperture');
  expect((await readOxbow(page)).preview).toBe(oxbow);
  await crossDown(j,info);await oxbowDown(j);
  await j.walk(40.5,.25);
  const bank=await readOxbow(page);
  expect(bank).toMatchObject({room:oxbow,feet:26,...dry,abilities:[],coins:41,seen:[],future:{heart:false,willow:false},willowClosed:true});
  expect(bank.visits).not.toContain(heart);expect(bank.visits).not.toContain(willow);
  expect(bank.loot.find(e=>e?.id===coins)).toMatchObject({hidden:true,drawn:false,glow:0});
  await j.capture(info,'130-quiet-dry-upper-bank-over-the-water');
  await oxbowUp(j);await crossBack(j,info);
  await j.walk(44.5,.24);
  for(const f of [46,43])if((await j.state()).bottom>f)await dryRise(j,poplars,f);
  await j.walk(37.5,.24);
  for(const f of [40,37,34,31,28])await dryRise(j,poplars,f);
  expect(await readOxbow(page)).toMatchObject({room:poplars,feet:28,...dry,abilities:[]});
  await j.capture(info,'130-rejoined-the-ordinary-Grove-floor-without-abilities');
  expect(await rawOxbow(page)).toEqual(saved);
});

test('130 Oxbow • a trusted one-thumb drops through and jumps back the real shaft',async({browser,baseURL},info)=>{
  const ctx=await browser.newContext({baseURL,viewport:{width:667,height:375},isMobile:true,hasTouch:true,
    deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await ctx.newPage();await auditTouches(page);
    const j=await atGrove(page,{},'tg');
    const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const before=await audit(),touch=new FannTouch(page,await ctx.newCDPSession(page));
    const advance=(n:number)=>j.drive([],n);
    await touch.stick(0,45);await touch.mask(BIT.down);
    for(let k=0;k<18&&(await readOxbow(page)).room!==oxbow;k++)await advance(6);
    await touch.release(false,advance);await advance(18);
    expect(await readOxbow(page)).toMatchObject({room:oxbow,...dry});
    await j.walk(14.5,.24);
    const afterWalk=await audit();
    await touch.button('jump');await touch.mask(BIT.jump);
    for(let k=0;k<20&&(await readOxbow(page)).room!==poplars;k++)await advance(6);
    await touch.release(false,advance);await advance(19);
    expect(await readOxbow(page)).toMatchObject({room:poplars,...dry});
    const after=await audit();
    expect(after).toMatchObject({synthetic:0,keyboard:afterWalk.keyboard,maxActive:1});
    expect(after.trusted.pointerdown??0).toBeGreaterThanOrEqual((before.trusted.pointerdown??0)+2);
    await j.capture(info,'130-trusted-one-thumb-Grove-return');
  }finally{await ctx.close();}
});

async function surface(page:Page,j:WellNative){
  for(let n=0;n<16;n++){
    const s=await readOxbow(page);
    if(s.ground&&s.feet===26&&!s.wet)return s;
    if(s.wet&&!s.headWet)await j.drive([J],16);
    else await j.drive([U],4);
    await j.drive([],1);
  }
  throw Error('Expected a fresh native surface jump: '+JSON.stringify(await readOxbow(page)));
}

for(const direction of [R,L] as const)test('130 Oxbow • swim to an actual air refuge and leave '+(direction===R?'east':'west'),async({page},info)=>{
  const j=await atGrove(page,{abilities:['swim']});
  await crossDown(j);await oxbowDown(j);
  if(direction===R){
    await j.walk(41.5,.20);await j.drive([],10);
    const idle=await wetUntil(page,j,[],'read the Fish patrol safely from the left deck',
      s=>s.enemy.some(e=>e.kind==='fish'&&e.move===0&&e.x<33),200,2);
    expect(idle.s).toMatchObject({feet:26,...dry});
    await j.capture(info,'130-Fish-patrol-from-the-dry-bank');
    await j.drive([D,J],1);
    const dropped=await wetUntil(page,j,[],'drop below the refuge lip while the Fish turns away',
      s=>s.wet&&s.feet>=29.7,52,1);
    const exposed=await wetUntil(page,j,[R,U],'swim past the exposed basin to the refuge',
      s=>s.x>45.5&&s.x<49.5,125,2);
    expect(exposed.min).toBeGreaterThan(0);
    expect(Math.min(exposed.min,dropped.min)).toBeLessThan(600);
  }else{
    await j.walk(54.5,.22);await j.drive([D,J],2);
    const spent=await wetUntil(page,j,[D],'spend air naturally below the eastern deck',s=>s.headWet&&s.air<500,150,3);
    expect(spent.min).toBeGreaterThan(400);expect(spent.s.flow).toBe(0);
    await wetUntil(page,j,[U],'rise to the right wall threshold',s=>s.feet<30,80,2);
    await wetUntil(page,j,[L],'reach the chamber wall from the east',s=>s.x<51.4,90,2);
    await wetUntil(page,j,[D],'dip below the eastern lip',s=>s.feet>=29.4,60,2);
    await wetUntil(page,j,[L],'enter the dry chamber from the right',s=>s.x<49.9,90,2);
  }
  await j.drive([],45);
  const inAir=await readOxbow(page);
  expect(inAir).toMatchObject({feet:30,...dry,abilities:['swim'],coins:41});
  expect(inAir.seen).not.toContain(coins);
  await j.capture(info,'130-actual-air-rest-under-the-stone-roof');
  if(direction===R){
    const old=inAir.lightMax;
    await j.walk(48.5,.21);await j.drive([],24);
    const paid=await readOxbow(page);
    expect(paid).toMatchObject({lightMax:old+1,coins:41});
    expect(paid.seen).toEqual([vessel]);
    expect((await rawOxbow(page)).collected.filter((k:string)=>k===vessel)).toEqual([vessel]);
  }
  let back;
  if(direction===R){
    await wetUntil(page,j,[R,U],'real swim back under the right bank',s=>s.x>=54.9,130,2);
    await j.drive([],4);await j.drive([U,J],10);await j.drive([],2);await j.drive([U,J],25);await j.drive([],20);
    back=await readOxbow(page);
  }else{
    const wet=await wetUntil(page,j,[L],'leave the air pocket into the western water',
      s=>s.headWet&&s.x<41.5,135,3);
    expect(wet.min).toBeGreaterThan(80);
    await j.drive([L],31);
    back=await surface(page,j);
  }
  expect(back).toMatchObject({feet:26,...dry});
  await j.capture(info,'130-native-surface-jump-back-to-the-dry-deck');
  await oxbowUp(j);await crossBack(j);
});

async function toEast(j:WellNative){
  for(const [x,f] of [[60.5,26],[68.5,28],[80.5,30],[91.5,31]]){
    await j.walk(x!, .24);await j.drive([],22);await j.stand(oxbow,f!);
  }
}
async function lowerEast(j:WellNative){
  await j.walk(100.5,.22);
  for(const f of [34,37,40,43,46])await dryDrop(j,oxbow,f);
}
async function eastBack(j:WellNative){
  await j.walk(104.5,.23);
  if((await j.state()).bottom>46)await dryRise(j,oxbow,46);
  for(const f of [43,40,37,34])await dryRise(j,oxbow,f);
  await j.hop(L,6,40,25);
  await j.stand(oxbow,31);
  await j.walk(94.5,.23);await j.hop(L,8,24,25);
  await j.stand(oxbow,30);
  await j.walk(74.5,.25);await j.hop(L,6,22,25);
  await j.stand(oxbow,28);
  await j.walk(63.5,.23);await j.hop(L,6,22,25);
  await j.stand(oxbow,26);
}

test('130 Oxbow • concealed purse stays dark under Sense and Light, then pays legacy +40 once',async({page},info)=>{
  const j=await atGrove(page,{abilities:['swim','light','dash','double'],amulets:['sense'],equipped:['sense'],lightMax:6});
  await crossDown(j);await oxbowDown(j);await toEast(j);
  await lowerEast(j);
  await j.walk(107.75,.20);
  await j.drive(['KeyV'],26);
  const outside=await readOxbow(page);
  expect(outside).toMatchObject({coins:41,seen:[],lighting:true,flow:0,future:{heart:false,willow:false},willowClosed:false});
  expect(outside.fakeAlpha).toBeGreaterThan(.99);
  expect(outside.loot.find(e=>e?.id===coins)).toMatchObject({hidden:true,drawn:false,glow:0});
  expect(outside.visits).not.toContain(heart);expect(outside.visits).not.toContain(willow);
  await j.capture(info,'130-before-real-cache-entry-no-glint-or-hint');
  await j.walk(112.5,.20);await j.drive([],40);
  const inside=await readOxbow(page);
  expect(inside).toMatchObject({coins:81,seen:[coins,secret],hp:5,deaths:0});
  expect(inside.loot.find(e=>e?.id===coins)).toBeUndefined();
  const raw=await rawOxbow(page);
  expect(raw.collected.filter((k:string)=>k===coins)).toEqual([coins]);
  expect(raw.collected.filter((k:string)=>k===secret)).toEqual([secret]);
  expect(raw.collected).not.toContain(vessel);
  await j.capture(info,'130-one-intentional-classic-purse-exactly-40');
  // A normal crossing of the former cache approach does not take the new optional Willow drop.
  await j.walk(104.5,.22);await j.drive([],56);await j.stand(oxbow,48);
  const stopped=await readOxbow(page);
  expect(stopped).toMatchObject({future:{heart:false,willow:false},willowClosed:false});
  expect(stopped.visits).not.toContain(willow);
  await eastBack(j);await oxbowUp(j);await crossBack(j);
  await j.boot();await toHatch(j);await crossDown(j);
  expect(await readOxbow(page)).toMatchObject({coins:81,seen:[coins,secret]});
});

test('130 Oxbow • an old slot with both archived collectible keys is not repaid by the new entry',async({page})=>{
  const j=await atGrove(page,{coins:116,lightMax:7,collected:['old-unrelated',coins,secret,vessel]});
  await crossDown(j);
  expect(await readOxbow(page)).toMatchObject({coins:116,lightMax:7,seen:[vessel,coins,secret],loot:[null,null]});
  await crossBack(j);
  const raw=await rawOxbow(page);
  expect(raw).toMatchObject({coins:116,lightMax:7,collected:['old-unrelated',coins,secret,vessel]});
});
