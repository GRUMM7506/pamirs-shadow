import {expect,test} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {dryDrop,dryRise,oxbow} from './fixtures/oxbow-native';
import {reeds} from './fixtures/poplars-native';
import {D,J,L,R,V,type WellNative} from './fixtures/well-native';
import {approachHeart,atHeart,checkpointDeath,crossHeart,dry,flag,heart,heartUntil,offRouteRewards,purse,readHeart,
  rewards,storedHeart,vessel,wakeHeart,winHeart} from './fixtures/tugai-heart-native';

test.use({serviceWorkers:'block'});
const historical=['serpent','dev','nahang','bronze','dark','leopard','albasty'];

async function postFightBack(j:WellNative){
  const s=await j.state();
  if(s.x>77.5){
    await j.walk(79.5,.24);await j.hop(L,5,24,24);await j.stand(heart,14);
  }
  await j.walk(59.5,.23);await j.hop(L,7,31,24);await j.stand(heart,13);
  await j.walk(51.5,.22);await j.hop(L,7,27,24);await j.stand(heart,11);
  return crossHeart(j,'out');
}

async function easternRewards(j:WellNative){
  await j.walk(67.5,.23);await j.hop(R,5,21,24);
  await j.walk(73.5,.22);await j.drive([],14);await j.stand(heart,14);
  await j.walk(126.5,.23);
  for(const f of [18,21,24,27])if((await j.state()).bottom<f)await dryDrop(j,heart,f);
  await j.walk(126.5,.23);
  await j.drive([D,J],2);await j.drive([],30);
  await j.stand(heart,29);
}

test('131 Heart • actual dry d380/d382, rooted preview and dormant retreat without a single skill',async({page},info)=>{
  const j=await atHeart(page),before=await storedHeart(page);
  await j.walk(117.85,.23);await j.drive([],12);
  await j.capture(info,'131-actual-Oxbow-collar-and-Heart-preview');
  expect(await readHeart(page)).toMatchObject({room:oxbow,feet:28,...dry,abilities:[],willStayStone:true,preview:heart});
  await crossHeart(j,'in');await j.walk(18.5,.2);await j.drive([],95);
  expect(await readHeart(page)).toMatchObject({room:heart,feet:11,...dry,armor:'normal',abilities:[],locked:false,victory:0,boss:{awake:false},
    rewards:[],coins:before.coins});
  await j.capture(info,'131-quiet-rooted-receiving-bank-before-aggro');
  await crossHeart(j,'out');expect(await readHeart(page)).toMatchObject({room:oxbow,feet:28,...dry,willStayStone:true});
  expect(await storedHeart(page)).toEqual(before);
});

test('131 Heart • readable lunge, real grilles and ordinary sword-only Normal victory in all three phases',async({page},info)=>{
  const j=await atHeart(page),before=await storedHeart(page);
  await crossHeart(j,'in');const live=await wakeHeart(page,j);
  expect(live).toMatchObject({armor:'normal',abilities:[],victory:0,boss:{awake:true}});
  expect(live.gates.some(g=>g.flag===`all:${flag}`&&g.active)).toBe(true);
  expect(live.x).toBeGreaterThan(56);
  await j.walk(62.5,.23);await j.hop(R,5,16,23);
  const warning=await heartUntil(page,j,[],'see the native lunge warning from dry root',
    s=>s.boss?.move===1&&s.boss.tell>8&&s.boss.visible,1200,2);
  expect(warning).toMatchObject({feet:12,ground:true,hp:5,victory:0});
  await j.capture(info,'131-lunge-tell-visible-below-real-root');
  const recovered=await heartUntil(page,j,[],'live Albasty finishes a run and stays vulnerable',
    s=>s.boss?.move===6,160,2);
  expect(recovered).toMatchObject({feet:12,ground:true,hp:5,victory:0});
  expect((await storedHeart(page)).flags[flag]??0).toBe(0);
  const won=await winHeart(page);
  expect(won,JSON.stringify(won)).toMatchObject({won:1,bossHp:0,deaths:0,phases:[1,2,3]});
  expect(won.hits).toBeGreaterThan(2);expect(won.states).toContain(6);
  await j.drive([],65);
  const record=await storedHeart(page),after=await readHeart(page);
  expect(record.flags[flag]).toBe(1);expect(record.bosses.filter((k:string)=>k==='albasty')).toEqual(['albasty']);
  expect(after).toMatchObject({room:heart,boss:null,locked:false,hp:5,rewards:[]});
  expect(after.gates.every(g=>!g.active)).toBe(true);
  expect(after.collected).toEqual(before.collected);
  await j.capture(info,'131-real-Normal-phase-success-and-open-retreat');
  await postFightBack(j);await crossHeart(j,'in');await j.drive([],52);
  expect(await readHeart(page)).toMatchObject({room:heart,boss:null,locked:false,victory:1,rewards:[]});
});

test('131 Heart • real hurts and death return to a previous checkpoint, not a forged win or blocked retreat',async({page},info)=>{
  const j=await atHeart(page),old=await storedHeart(page);
  await crossHeart(j,'in');await wakeHeart(page,j);
  await j.drive([L],36);await j.hop(L,5,16,21);
  const locked=await readHeart(page);
  expect(locked).toMatchObject({room:heart,locked:true,victory:0,rewards:[]});
  expect(locked.x).toBeGreaterThan(54.2);
  await j.walk(67.5,.23);await j.hop(R,5,26,24);
  await j.walk(73.5,.22); // stand on the actual pool deck inside the lunge, not at a harmless wall
  const losses=await checkpointDeath(page);
  expect(losses.at(-1),JSON.stringify(losses)).toBeLessThanOrEqual(0);
  expect(losses.length).toBeGreaterThanOrEqual(2);
  expect(await readHeart(page)).toMatchObject({room:reeds,locked:false,victory:0,deaths:1,hp:5,coins:Math.ceil(old.coins/2),collected:old.collected});
  await j.capture(info,'131-genuine-death-recovered-at-original-Expedition-checkpoint');
  await j.boot();await approachHeart(j,1);await crossHeart(j,'in');
  expect(await readHeart(page)).toMatchObject({room:heart,boss:{awake:false},hp:5,deaths:1,victory:0,locked:false,rewards:[]});
});

test('131 Heart • even Light and Sense cannot show the historic +5 or vessel before deliberate entry',async({page},info)=>{
  const j=await atHeart(page,{abilities:['light'],equipped:['sense'],amulets:['sense'],lightMax:6,flags:{[flag]:1}});
  const old=await storedHeart(page);
  await crossHeart(j,'in');await easternRewards(j);
  await j.drive([V],26);
  const outside=await readHeart(page);
  expect(outside).toMatchObject({room:heart,boss:null,lighting:true,sense:true,coins:old.coins,lightMax:old.lightMax,
    rewards:[],collected:old.collected});
  expect(outside.cover).toBeGreaterThan(.99);
  expect(outside.loot).toEqual(rewards.map(key=>expect.objectContaining({key,visible:false,drawn:false,glow:0})));
  await j.capture(info,'131-no-cache-glint-from-outside-under-Light-and-Sense');
  await j.walk(131.5,.24);await j.drive([],27);
  const coins=await readHeart(page);
  expect(coins).toMatchObject({coins:old.coins+5,lightMax:old.lightMax,rewards:[purse]});
  await j.walk(134.5,.24);await j.drive([],27);
  const paid=await readHeart(page);
  expect(paid).toMatchObject({coins:old.coins+5,lightMax:old.lightMax+1,rewards:[purse,vessel]});
  expect(paid.collected.filter(k=>offRouteRewards.some(v=>v===k))).toEqual([]);
  expect((await storedHeart(page)).collected.filter((k:string)=>rewards.some(v=>v===k))).toEqual([purse,vessel]);
  await j.capture(info,'131-real-cache-after-two-independent-historical-pickups');
  await j.walk(127.5,.22);
  for(const f of [27,24,21,18,15])await dryRise(j,heart,f);
  await postFightBack(j);
  await j.boot();await approachHeart(j);await crossHeart(j,'in');
  expect(await readHeart(page)).toMatchObject({boss:null,coins:old.coins+5,lightMax:old.lightMax+1,rewards:[purse,vessel],loot:[null,null]});
});

test('131 Heart • archived bosses array (without the raw flag) reopens the genuine seam and no duplicate reward',async({page})=>{
  const all=['old-unrelated-key',purse,vessel],j=await atHeart(page,{abilities:['dash'],bosses:historical,collected:all,lightMax:8,coins:109});
  expect((await storedHeart(page)).flags[flag]??0).toBe(0);
  await crossHeart(j,'in',true);
  const loaded=await readHeart(page);
  expect(loaded).toMatchObject({room:heart,feet:11,coins:109,lightMax:8,rewards:[purse,vessel],collected:all,
    loot:[null,null],boss:null,locked:false});
  expect(loaded.gates.every(g=>!g.active)).toBe(true);
  await crossHeart(j,'out',true);await crossHeart(j,'in',true);
  expect(await readHeart(page)).toMatchObject({room:heart,coins:109,lightMax:8,loot:[null,null],boss:null,locked:false});
});

test('131 Heart • trusted one-thumb through both actual seams, does not aggro',async({browser,baseURL},info)=>{
  const ctx=await browser.newContext({baseURL,viewport:{width:667,height:375},isMobile:true,hasTouch:true,
    deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await ctx.newPage();await auditTouches(page);
    const j=await atHeart(page,{},'tg');
    const read=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const before=await read(),touch=new FannTouch(page,await ctx.newCDPSession(page));
    for(const [sign,room] of [[1,heart],[-1,oxbow]] as const){
      await touch.stick(sign*45,0);await touch.mask(sign===1?BIT.right:BIT.left);
      for(let k=0;k<42&&(await readHeart(page)).room!==room;k++)await j.drive([],7);
      await touch.release(false,n=>j.drive([],n));await j.drive([],17);
      expect(await readHeart(page)).toMatchObject({room,hp:5,wet:false,abilities:[],locked:false,victory:0,deaths:0});
    }
    const after=await read();
    expect(after).toMatchObject({synthetic:0,keyboard:before.keyboard,maxActive:1});
    expect(after.trusted.pointerdown??0).toBeGreaterThanOrEqual((before.trusted.pointerdown??0)+2);
    await j.capture(info,'131-trusted-one-thumb-real-reciprocal-route');
  }finally{await ctx.close();}
});
