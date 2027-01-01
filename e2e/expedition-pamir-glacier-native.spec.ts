import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {doubleOnly} from './fixtures/ice-native';
import {
  camp,exteriorBlockingSample,fromOldIceHighShelf,glacier,glacierBoot,glacierEdge,glacierLongAscent,glacierToIce,heart,
  heartLowerShelf,iceGlacierApproach,iceToGlacier,intoLedge,intoShrine,ledge,ledgeCache,ledgeDenials,
  nativeHeartGlow,oldParcel,priorBosses,priorWatch,readGlacier,returnFromHeartShelf,reverseToGlacier,safeGlacier,shrine,shrineDenials,watch,
} from './fixtures/glacier-native';
import {crossFlag,hopToward,ice,village} from './fixtures/road-native';
import {stepDown} from './fixtures/measure-native';
import {J,L,R} from './fixtures/well-native';
quietPassages();

test.use({serviceWorkers:'block'});

test('Glacier • originate on the old real Ice Shelf and return through the same ungated shaft',async({page},info)=>{
  const j=await fromOldIceHighShelf(page);
  expect(await readGlacier(page,[glacierEdge.ice])).toMatchObject({room:ice,stone:[false],...oldParcel});
  await iceToGlacier(page,j);
  const entered=await readGlacier(page,[glacierEdge.base,glacierEdge.camp]);
  expect(entered).toMatchObject({...safeGlacier,feet:99,stone:[false,false],shards:0,abilities:doubleOnly,...oldParcel});
  expect(entered.visited).toContain(glacier);
  expect(entered.visited).not.toContain(camp);
  expect(entered.enemies.map(e=>e.type).sort()).toEqual(['eagle','wolf']);
  expect(entered.enemies.every(e=>e.state===0&&e.tell===0)).toBe(true);
  await j.capture(info,'glacier-safe-native-arrival-from-real-ice-roof');
  await glacierToIce(j);
  expect(await readGlacier(page)).toMatchObject({room:ice,feet:19,grounded:true,hp:5,deaths:0,abilities:doubleOnly,...oldParcel});
  await j.capture(info,'glacier-drop-back-into-ice-supported-by-real-upper-tread');
});

test('Glacier • actual trusted two-thumb input crosses the optional Ice roof in landscape',async({browser,baseURL},info)=>{
  const c=await browser.newContext({baseURL,viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await c.newPage();
    await auditTouches(page);
    const j=await fromOldIceHighShelf(page,{},'tg');
    await iceGlacierApproach(page,j);
    const t=new FannTouch(page,await c.newCDPSession(page));
    const advance=(n:number)=>j.drive([],n);
    const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const before=await audit();
    await t.stick(0,-40,2);
    await t.button('jump',1);
    await t.mask(BIT.up|BIT.jump);
    await advance(30);
    await t.release(false,advance);
    await advance(25);
    expect(await readGlacier(page)).toMatchObject({...safeGlacier,feet:99,abilities:doubleOnly,...oldParcel});
    const after=await audit();
    expect(after).toMatchObject({synthetic:0,keyboard:before.keyboard,maxActive:2});
    expect(after.trusted.pointerdown??0).toBeGreaterThanOrEqual((before.trusted.pointerdown??0)+2);
    await j.capture(info,'glacier-trusted-real-two-thumb-landing-667');
  }finally{await c.close();}
});

for(const wrong of shrineDenials){
  test('Glacier • Shrine exit denies '+wrong.name+' despite owned Hook and historical visits',async({page},info)=>{
    const j=await glacierBoot(page,glacier,{flags:wrong.flags,bosses:wrong.bosses,abilities:['double','hook'],visited:[shrine]},'en');
    await j.boot();
    await glacierLongAscent(j);
    await j.drive([R],325);
    const s=await readGlacier(page,[glacierEdge.east,glacierEdge.camp]);
    expect(s).toMatchObject({...safeGlacier,feet:11,stone:[false,false],preview:null,flags:wrong.flags,...oldParcel});
    expect(s.x).toBeCloseTo(58.6875,2);
    expect(s.gates).toContainEqual([...glacierEdge.east]);
    expect(s.signs.join(' ')).not.toContain('Camp');
    await j.capture(info,'glacier-closed-shrine-'+wrong.name.replaceAll(' ','-'));
    await exteriorBlockingSample(page,shrine);
    await j.drive([],12);
    await hopToward(page,j,shrine,6.5,11);
    await j.drive([L],105);
    const other=await readGlacier(page,[glacierEdge.shrine]);
    expect(other).toMatchObject({room:shrine,feet:11,hp:5,deaths:0,stone:[false],preview:null,flags:wrong.flags,...oldParcel});
    expect(other.x).toBeCloseTo(1.3125,2);
    expect(other.gates).toContainEqual([...glacierEdge.shrine]);
    await j.capture(info,'old-shrine-gate-negative-physical-fixture-'+wrong.name.replaceAll(' ','-'));
  });
}

test('Glacier • recognized Dark history plus Watch readiness opens the exact Shrine seam in both directions',async({page},info)=>{
  const j=await glacierBoot(page,glacier,{flags:{...priorWatch,'boss:dark':0},bosses:[...priorBosses,'dark'],abilities:[]},'en');
  await j.boot();
  await glacierLongAscent(j);
  const top=await readGlacier(page);
  expect(top).toMatchObject({...safeGlacier,feet:11,shards:0,abilities:[],flags:{[watch]:1},...oldParcel});
  expect(top.gates).not.toContainEqual([...glacierEdge.east]);
  await intoShrine(j);
  expect(await readGlacier(page)).toMatchObject({room:shrine,feet:11,hp:5,deaths:0,abilities:[],...oldParcel});
  await j.capture(info,'glacier-real-shrine-entry-no-hook-granted');
  await j.drive([R],37);
  await reverseToGlacier(j,'shrine');
  expect(await readGlacier(page)).toMatchObject({...safeGlacier,feet:11,shards:0,abilities:[],...oldParcel});
});

for(const wrong of ledgeDenials){
  test('Glacier • the Ledge shortcut refuses '+wrong.name,async({page},info)=>{
    const j=await glacierBoot(page,glacier,{flags:wrong.flags,bosses:wrong.bosses,abilities:wrong.abilities},'en');
    await j.boot();
    await glacierLongAscent(j);
    await j.drive([L],280);
    const s=await readGlacier(page,[glacierEdge.west,glacierEdge.camp]);
    expect(s).toMatchObject({...safeGlacier,feet:11,stone:[false,false],abilities:wrong.abilities,flags:wrong.flags,preview:null,...oldParcel});
    expect(s.x).toBeCloseTo(1.3125,2);
    expect(s.gates).toContainEqual([...glacierEdge.west]);
    expect(s.visited).not.toContain(ledge);
    await j.capture(info,'glacier-closed-ledge-'+wrong.name.replaceAll(' ','-'));
    await exteriorBlockingSample(page,ledge);
    await j.drive([],12);
    await j.drive([R],170);
    const other=await readGlacier(page,[glacierEdge.ledge]);
    expect(other).toMatchObject({room:ledge,feet:28,hp:5,deaths:0,stone:[false],preview:null,abilities:wrong.abilities,flags:wrong.flags,...oldParcel});
    expect(other.x).toBeCloseTo(88.6875,2);
    expect(other.gates).toContainEqual([...glacierEdge.ledge]);
    await j.capture(info,'old-ledge-gate-negative-physical-fixture-'+wrong.name.replaceAll(' ','-'));
  });
}

test('Glacier • actual old Leopard win and owned Hook allow the finished Ledge shortcut and real reciprocal',async({page},info)=>{
  const abilities:['hook']=['hook'];
  const j=await glacierBoot(page,glacier,{flags:{'boss:leopard':0},bosses:[...priorBosses,'leopard'],abilities},'en');
  await j.boot();
  await glacierLongAscent(j);
  await intoLedge(j);
  const crossed=await readGlacier(page);
  expect(crossed).toMatchObject({room:ledge,feet:28,hp:5,deaths:0,abilities,...oldParcel});
  expect(crossed.collected).not.toContain(ledgeCache);
  await j.capture(info,'glacier-leopard-history-and-hook-enter-old-ledge');
  await j.drive([L],20);
  await reverseToGlacier(j,'ledge');
  expect(await readGlacier(page)).toMatchObject({...safeGlacier,feet:11,abilities,shards:0,...oldParcel});
});

test('Glacier • old heart neither glows on top nor pays twice; intentional lower shelf preserves the historical key',async({page},info)=>{
  const j=await glacierBoot(page,glacier,{amulets:['sense'],equipped:['sense']},'tg');
  await j.boot();
  await glacierLongAscent(j);
  await j.walk(36.4,.23);
  expect(await readGlacier(page)).toMatchObject({...safeGlacier,feet:11,heart:expect.any(Object),shards:0,...oldParcel});
  expect(await nativeHeartGlow(page)).toBe(0);
  await j.capture(info,'glacier-ordinary-walk-no-heart-light-through-rafters');
  await heartLowerShelf(j);
  expect(await nativeHeartGlow(page)).toBe(1);
  expect(await readGlacier(page)).toMatchObject({...safeGlacier,feet:15,shards:0,...oldParcel});
  await j.capture(info,'glacier-purposeful-lower-shelf-actual-heart-light');
  await j.walk(36.45,.21);
  await j.drive([],22);
  const paid=await readGlacier(page);
  expect(paid).toMatchObject({...safeGlacier,heart:null,coins:41,shards:1});
  expect(paid.collected.filter(k=>k===heart)).toHaveLength(1);
  await returnFromHeartShelf(j);
  await j.capture(info,'glacier-ordinary-return-after-single-archived-key');
  await j.boot();
  expect(await readGlacier(page)).toMatchObject({...safeGlacier,heart:null,coins:41,shards:1});
  expect((await readGlacier(page)).collected.filter(k=>k===heart)).toHaveLength(1);
});

test('Glacier • independently archived one-shard record stays one without resurrecting a paid upgrade',async({page})=>{
  const j=await glacierBoot(page,glacier,{heartShards:1,collected:[...oldParcel.collected,heart]},'en');
  await j.boot();
  expect(await readGlacier(page)).toMatchObject({...safeGlacier,heart:null,coins:41,shards:1});
  expect(await nativeHeartGlow(page)).toBe(0);
  expect((await readGlacier(page)).collected.filter(k=>k===heart)).toHaveLength(1);
});


// Targets here track the separately authored optional wolf bank and upper air
// approach, not artificial enemy-body placement or visibility from another room.
test('Glacier • real wolf leap and summit eagle warning allow properly timed ordinary retreats',async({page},info)=>{
  const j=await fromOldIceHighShelf(page);
  await iceToGlacier(page,j);
  await glacierLongAscent(j,39);
  await j.walk(33.5,.22);
  await stepDown(j,glacier,43);
  await stepDown(j,glacier,46);
  const untilEnemy=async(type:string,state:number,ticks:number)=>{
    for(let t=0;t<ticks;t++){
      const f=await readGlacier(page);
      const seen=f.enemies.find(e=>e.type===type&&e.state===state);
      if(seen)return {frame:f,seen};
      await j.drive([],1);
    }
    throw new Error('Did not observe '+type+' phase '+state+' in '+JSON.stringify(await readGlacier(page)));
  };
  const wolf=await untilEnemy('wolf',1,110);
  expect(wolf.frame).toMatchObject({...safeGlacier,feet:46});
  expect(wolf.seen.tell).toBeGreaterThan(0);
  await j.capture(info,'glacier-lower-wolf-real-windup-while-player-can-retreat');
  await page.keyboard.down(J);
  try{
    const leap=await untilEnemy('wolf',2,25);
    expect(leap.frame).toMatchObject({room:glacier,hp:5,deaths:0,wet:false});
    await j.capture(info,'glacier-real-wolf-leap-passes-under-ordinary-jump');
  }finally{await page.keyboard.up(J);}
  await j.drive([],30);
  expect(await readGlacier(page)).toMatchObject({...safeGlacier,feet:43});
  await j.capture(info,'glacier-wolf-refuge-from-separate-ordinary-jump');
  await hopToward(page,j,glacier,34.6,40);
  await hopToward(page,j,glacier,33.5,37);
  await glacierLongAscent(j,11,37);
  await j.walk(42.25,.19);
  await j.drive([],90);
  const beforeEagle=await readGlacier(page);
  expect(beforeEagle).toMatchObject({...safeGlacier,feet:11});
  expect(beforeEagle.enemies.find(e=>e.type==='eagle')).toMatchObject({state:0,tell:0});
  // Poll each real input frame at the edge of the hunting bay. The general
  // settling walk can burn through most of a short tell before reading it.
  const walkTo=async(dir:string,stop:(x:number)=>boolean,limit:number)=>{
    await page.keyboard.down(dir);
    try{
      for(let n=0;n<limit;n++){
        const s=await readGlacier(page);
        expect(s).toMatchObject({...safeGlacier,feet:11});
        if(stop(s.x))return;
        await j.drive([],1);
      }
      expect(stop((await readGlacier(page)).x)).toBe(true);
    }finally{await page.keyboard.up(dir);}
  };
  await walkTo(R,x=>x>=43.35,30);
  const eagle=await untilEnemy('eagle',1,145);
  expect(eagle.frame).toMatchObject({...safeGlacier,feet:11});
  expect(eagle.seen.tell).toBeGreaterThan(0);
  await j.capture(info,'glacier-eagle-real-warning-on-summit-ledge');
  await walkTo(L,x=>x<=42.0,24);
  await j.drive([],52);
  const escaped=await readGlacier(page);
  expect(escaped).toMatchObject({...safeGlacier,feet:11,shards:0});
  expect(escaped.enemies.find(e=>e.type==='eagle')).toMatchObject({state:0,tell:0});
  await j.capture(info,'glacier-eagle-tell-gives-time-to-retreat-to-dry-stone');
});

for(const crossing of [1,0]){
  test('Glacier • an unqualified historical address with crossing '+crossing+' restores a real safe checkpoint without granting a skill',async({page},info)=>{
    const flags={[crossFlag]:crossing,historical_glacier:4,[watch]:-6,'boss:dark':-2,'boss:leopard':-3,'ab:hook':91};
    const j=await glacierBoot(page,glacier,{abilities:[],flags,visited:[ice]},'ru');
    await j.boot();
    const neighbor=crossing?village:'v_camp';
    expect(await readGlacier(page)).toMatchObject({room:neighbor,checkpoint:neighbor,grounded:true,hp:5,deaths:0,abilities:[],flags,...oldParcel});
    await j.capture(info,'glacier-unqualified-historical-slot-recovers-continued-checkpoint-'+crossing);
  });
}
