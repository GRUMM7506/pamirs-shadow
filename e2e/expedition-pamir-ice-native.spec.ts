import {expect,test} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {stepDown} from './fixtures/measure-native';
import {doubleOnly,dropIceToRoad,dryIce,glacier,iceEdge,iceKit,iceToRoad,lowerIceSchool,measureIceBrake,overPracticeLedge,overUpperWolf,previousLedger,readIce,roadIceApproach,roadToIce,runIceUntil,stageEstablishedTract,toUpperIceShelf,wind} from './fixtures/ice-native';
import {crossFlag,dash,hopToward,ice,road,roadBoot,roadSecret,roadToVillage,towerPurse,village} from './fixtures/road-native';

import {J,L,R} from './fixtures/well-native';

test.use({serviceWorkers:'block'});
const ledger={coins:41,collected:[...previousLedger]};

test('Ice • real Murghab climb, both dry seams and the unclaimed Tract letter without added kit',async({page},info)=>{
  const j=await stageEstablishedTract(page,[...doubleOnly],'en');
  const original=await readIce(page,[iceEdge.road]);
  expect(original).toMatchObject({room:road,feet:11,stone:[false],...ledger});
  expect(original.visited).not.toContain(ice);
  await roadToIce(j);
  const first=await readIce(page,[iceEdge.ice,iceEdge.wind,iceEdge.glacier,[30,0,30,17],[60,0,30,17],[30,51,30,17],[60,51,30,17]]);
  expect(first).toMatchObject({...dryIce,feet:48,abilities:doubleOnly,shape:'00000/00111/11100/00000',stone:[false,true,false,true,true,true,true],...ledger});
  expect(first.visited).toContain(ice);
  expect(first.visited).not.toContain(wind);
  expect(first.visited).not.toContain(glacier);
  await j.capture(info,'ice-first-safe-landing-from-the-truly-linked-tract');
  await iceToRoad(j);
  const back=await readIce(page);
  expect(back).toMatchObject({room:road,feet:2,abilities:doubleOnly,hp:5,deaths:0,...ledger});
  for(const key of [roadSecret,towerPurse])expect(back.collected).not.toContain(key);
  for(const f of [5,8,11])await stepDown(j,road,f);
  await roadToVillage(j);
  expect(await readIce(page)).toMatchObject({room:village,feet:28,abilities:doubleOnly,hp:5,...ledger});
  await j.capture(info,'ice-real-return-over-original-murghab-threshold');
});

test('Ice • an old earned slot reloads safely without granting extra powers or removing archived records',async({page},info)=>{
  const flags={historic_pamir:17,'qi:let_alpinist':1,'talk:q_let_alpinist':1};
  const j=await roadBoot(page,ice,{...ledger,abilities:[...doubleOnly],flags},'tg');
  await j.boot();
  expect(await readIce(page)).toMatchObject({...dryIce,feet:48,checkpoint:ice,abilities:doubleOnly,flags,...ledger});
  await j.walk(8.5,.22);
  await j.drive([],12);
  expect((await readIce(page)).signs.join(' ')).toContain('Аз лабаҳо поён фуро, то ба роҳи Помир баргардӣ.');
  await j.capture(info,'ice-legacy-same-slot-safe-dry-continuation');
  await iceToRoad(j);
  expect(await readIce(page)).toMatchObject({room:road,feet:2,flags,abilities:doubleOnly,...ledger});
  await j.boot();
  expect(await readIce(page)).toMatchObject({...dryIce,feet:48,checkpoint:ice,abilities:doubleOnly,flags,...ledger});
});

for(const [title,record,crossing,fallback] of [['reaches an established village',1,1,village],['keeps the earlier safe camp',8,0,'v_camp']] as const){
  test('Ice • invalid archived address '+title+' without minting Double',async({page})=>{
    const flags={[crossFlag]:crossing,'ab:double':record,historic_pamir:17};
    const abilities=iceKit.filter(a=>a!=='double');
    const j=await roadBoot(page,ice,{...ledger,abilities,flags},'en');
    await j.boot();
    expect(await readIce(page)).toMatchObject({room:fallback,hp:5,deaths:0,abilities,flags,...ledger});
  });
}

test('Ice • trusted jump and stick reach the actual upper threshold without keyboard assistance',async({browser,baseURL},info)=>{
  const ctx=await browser.newContext({baseURL,viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await ctx.newPage();
    await auditTouches(page);
    const j=await stageEstablishedTract(page,[...doubleOnly],'tg');
    await roadIceApproach(j);
    const touch=new FannTouch(page,await ctx.newCDPSession(page));
    const advance=(n:number)=>j.drive([],n);
    const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const initial=await audit();
    await touch.stick(0,-40,2);
    await touch.button('jump',1);
    await touch.mask(BIT.up|BIT.jump);
    await advance(30);
    await touch.release(false,advance);
    await advance(25);
    expect(await readIce(page)).toMatchObject({...dryIce,feet:48,abilities:doubleOnly});
    const end=await audit();
    expect(end).toMatchObject({synthetic:0,keyboard:initial.keyboard,maxActive:2});
    expect(end.trusted.pointerdown??0).toBeGreaterThanOrEqual((initial.trusted.pointerdown??0)+2);
    await j.capture(info,'ice-trusted-two-thumb-native-jump-through-linked-roof');
  }finally{await ctx.close();}
});


test('Ice • equal runups show active braking unlike mere release, and a late miss has a dry recovery',async({browser,baseURL},info)=>{
  const contexts=await Promise.all([browser.newContext({baseURL,serviceWorkers:'block'}),browser.newContext({baseURL,serviceWorkers:'block'})]);
  try{
    const [a,b]=await Promise.all(contexts.map(async c=>await c.newPage()));
    if(!a||!b)throw new Error('Two isolated throwaway slots are required');
    const ja=await stageEstablishedTract(a,[...doubleOnly],'en');
    await roadToIce(ja);
    const jb=await stageEstablishedTract(b,[...doubleOnly],'en');
    await roadToIce(jb);
    for(const [p,j] of [[a,ja],[b,jb]] as const){
      await lowerIceSchool(p,j);
      const sign=await readIce(p);
      expect(sign.signs.join(' ')).toContain('Ice carries you farther. Slow down before the edge.');
      if(p===a)await j.capture(info,'ice-school-sign-from-real-dry-approach');
      await j.drive([R],53);
    }
    const released=await measureIceBrake(a,ja,R,'release',20);
    const braked=await measureIceBrake(b,jb,R,'counter',20);
    expect(braked.before.x).toBeCloseTo(released.before.x,4);
    expect(braked.before.vx).toBeCloseTo(released.before.vx,4);
    expect(braked.travel).toBeLessThan(released.travel-.20);
    expect(braked.forwardSpeed).toBeLessThan(released.forwardSpeed-.40);
    console.log('native ice: equal start and 20 frames',JSON.stringify({x:released.before.x,vx:released.before.vx,released:[released.travel,released.forwardSpeed],counter:[braked.travel,braked.forwardSpeed]}));
    await jb.drive([L],21);
    const stopped=await readIce(b);
    expect(stopped).toMatchObject({...dryIce,feet:45,onIce:true});
    expect(stopped.vx).toBeLessThanOrEqual(0);
    expect(stopped.x).toBeLessThan(36);
    await jb.capture(info,'ice-early-countersteering-stays-on-the-real-ice');
    const late=await runIceUntil(a,R,35.45);
    expect(late).toMatchObject({feet:45,onIce:true});
    await ja.drive([L],45);
    const fall=await readIce(a);
    expect(fall).toMatchObject({...dryIce,onIce:false});
    expect([47,49]).toContain(fall.feet);
    if(fall.feet===47)await stepDown(ja,ice,49);
    await ja.capture(info,'ice-late-brake-lands-in-dry-snow-catch');
    await hopToward(a,ja,ice,38.55,47);
    await hopToward(a,ja,ice,41.3,45);
    await ja.capture(info,'ice-late-miss-returns-to-the-route-without-spending-double');
  }finally{for(const c of contexts)await c.close();}
});

test('Ice • a genuinely equipped Dash changes horizontal approach, not the old return conditions',async({page},info)=>{
  const j=await stageEstablishedTract(page,['double','dash'],'ru');
  await roadToIce(j);
  await j.walk(10.7,.20);
  await j.drive([R,dash],8);
  const dashFrame=await readIce(page);
  expect(dashFrame).toMatchObject({room:ice,mode:'dash',hp:5,deaths:0,abilities:['double','dash']});
  expect(dashFrame.x).toBeGreaterThan(12.5);
  await j.drive([R],3);
  const dashExit=await readIce(page);
  expect(dashExit.x).toBeGreaterThan(13.5);
  expect(dashExit.x).toBeLessThan(15.8);
  await dropIceToRoad(j);
  expect(await readIce(page)).toMatchObject({room:road,feet:2,abilities:['double','dash'],hp:5,deaths:0,...ledger});
  await j.capture(info,'ice-owned-dash-still-returns-through-real-tract-collar');
});


test('Ice • both wolves belong to later shelves, warning gives real time to retreat, and upper snow really is stone',async({page},info)=>{
  const flags={'boss:leopard':1,'boss:dark':1,p_watch_route_ready:1,pamir_rope_set:1,p_return_report_sent:1};
  const j=await stageEstablishedTract(page,[...iceKit],'ru',{flags});
  await roadToIce(j);
  const entry=await readIce(page,[iceEdge.wind,iceEdge.glacier]);
  expect(entry).toMatchObject({...dryIce,flags,stone:[true,false],abilities:iceKit});
  expect(entry.wolves).toHaveLength(2);
  expect(entry.wolves.every(w=>w.state===0&&w.tell===0)).toBe(true);
  await overPracticeLedge(page,j);
  const observe=async(i:number,x:number,retreat:number,foot:number)=>{
    await runIceUntil(page,R,x,70);
    let state=await readIce(page);
    for(let t=0;t<65&&state.wolves[i]?.state!==1;t++){
      await j.drive([],1);
      state=await readIce(page);
    }
    expect(state).toMatchObject({...dryIce,feet:foot});
    expect(state.wolves[i]).toMatchObject({state:1});
    expect(state.wolves[i]!.tell).toBeGreaterThan(8);
    if(i===0)expect(state.wolves[1]).toMatchObject({state:0,tell:0});
    await j.capture(info,`ice-wolf-${i+1}-visible-crouch-before-lunge`);
    await runIceUntil(page,L,retreat,36);
    for(let t=0;t<28&&(await readIce(page)).wolves[i]?.state!==2;t++)await j.drive([],1);
    const past=await readIce(page);
    expect(past).toMatchObject({...dryIce,feet:foot});
    expect(past.wolves[i]).toMatchObject({state:2});
    await j.capture(info,`ice-wolf-${i+1}-retreat-during-real-lunge`);
    await j.drive([],25);
  };
  await observe(0,46.05,44.35,45);
  await toUpperIceShelf(page,j);
  await observe(1,80.05,78.6,30);
  await overUpperWolf(page,j);
  await j.walk(119.5,.22);
  await hopToward(page,j,ice,123.5,29);
  await j.walk(137.1,.22);
  await j.drive([R,dash],26);
  await j.drive([R,J],25);
  await j.drive([R],2);
  await j.drive([R,J],25);
  await j.drive([],30);
  const wall=await readIce(page,[iceEdge.wind,iceEdge.glacier]);
  // Jumps now catch the added outer f27 collar, but the actual east rock stays sealed.
  expect(wall).toMatchObject({...dryIce,feet:27,stone:[true,false],preview:null,...ledger});
  expect(wall.x).toBeGreaterThan(137);
  expect(wall.x).toBeLessThan(139);
  expect(wall.visited).not.toContain(wind);
  expect(wall.visited).not.toContain(glacier);
  await j.capture(info,'ice-no-visible-future-door-when-pressing-into-real-east-stone');
});
