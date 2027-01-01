import { quietPassages } from './quiet-passages';
import {sumpCollarToOldBank} from './fixtures/fann-waves-native';
import {expect,test} from '@playwright/test';
import {T} from '../src/engine/tilemap';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {coldPage,coldDrive,coldCapture} from './fixtures/under-cut-native';
import {oldBellows,sumpRead,sump,bellows,drain,siphon,bucket,kit,original,oldBosses,oldFlags,dry,L,R,U,D,J,
 bellowsApproach,isolateOwnedSwim,raw,until,capture,throughBellows,deepAirRefuge,toDeepPool,behindStopper,returnStopper,riseToTop,toEntryWater,backBellows,airHudPixels,type Stroke} from './fixtures/fann-sump-native';
quietPassages();

test.use({serviceWorkers:'block',launchOptions:{args:['--mute-audio'],...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})}});
test.setTimeout(600_000);


async function assertAirHud(page:import('@playwright/test').Page,stage:'low'|'rising'|'dry'){
 const paint=await airHudPixels(page);
 if(stage==='low'){
  expect(paint.air).toBeGreaterThan(0);expect(paint.air).toBeLessThanOrEqual(60);
  expect(paint.red,JSON.stringify(paint)).toBeGreaterThan(8);expect(paint.empty).toBeGreaterThan(45);
  expect(paint.slots,JSON.stringify(paint)).toEqual(['red',...Array(9).fill('empty')]);
 }else if(stage==='rising'){
  expect(paint.air).toBeGreaterThanOrEqual(570);expect(paint.air).toBeLessThan(600);
  expect(paint.cyan,JSON.stringify(paint)).toBeGreaterThan(120);expect(paint.red).toBeLessThan(2);
  expect(paint.slots,JSON.stringify(paint)).toEqual(Array(10).fill('cyan'));
 }else{
  expect(paint).toMatchObject({wet:false,air:600});expect(paint.red+paint.cyan,JSON.stringify(paint)).toBeLessThan(3);
  expect(paint.empty).toBeLessThan(6);
 }
}

test('181: legal legacy Sump address preserves exact old rewards and a missing proof restores a safe earlier stop',async({browser,baseURL},info)=>{
 const options=[
  {label:'legal',abilities:[...kit],bosses:[...oldBosses],visited:['l_cave','r_sogd_names',drain,siphon,bellows,sump],saveId:sump,room:sump,wanted:sump},
  {label:'raw-swim',abilities:['double'] as const,bosses:[...oldBosses],visited:['l_cave','r_sogd_names',drain,siphon,bellows,sump],saveId:'l_cave',room:sump,wanted:'l_cave'},
  {label:'missing-bellows-visit',abilities:[...kit],bosses:[...oldBosses],visited:['l_cave','r_sogd_names',drain,siphon,sump],saveId:'l_cave',room:sump,wanted:'l_cave'},
  {label:'no-old-root',abilities:['swim'] as const,bosses:['nahang','bronze'],visited:['l_cave','r_sogd_names',drain,siphon,bellows,sump],saveId:'l_cave',room:sump,wanted:'l_cave'},
 ];
 for(const {label,abilities,bosses,visited,saveId,room,wanted} of options){
  const ctx=await browser.newContext({baseURL,viewport:{width:960,height:540},serviceWorkers:'block'});
  try{
   const page=await ctx.newPage();
   const j=await oldBellows(page,{room,saveId,abilities:[...abilities],bosses,visited,flags:{...oldFlags,...(label==='raw-swim'?{'ab:swim':1}:{})}});
   await j.drive([],35);
   const at=await sumpRead(page);
   expect(at).toMatchObject({room:wanted,...dry,...original,abilities:[...abilities],bosses});
   expect(await j.save()).toMatchObject({room:wanted,saveId:wanted,...original,abilities:[...abilities]});
   await capture(j,info,'181-import-'+label);
  }finally{await ctx.close();}
 }
});

test('181: legal Bellows Continue, idle pump, native Swim passage, actual low-air head-clear and dark stopper, return both ways',async({page},info)=>{
 const j=await oldBellows(page),initial=await sumpRead(page),storage=await raw(page);
 expect(initial).toMatchObject({room:bellows,...dry,...original,abilities:[...kit],bosses:oldBosses,pump:{mode:'idle',fill:0}});
 await bellowsApproach(j);const approach=await sumpRead(page);expect(approach.gates).toEqual(expect.arrayContaining([
  expect.objectContaining({flag:'ab:swim',x:92,y:27,closed:false,physical:false}),expect.objectContaining({flag:'ab:swim',x:73,y:50,closed:false,physical:false})]));
 await capture(j,info,'181-real-Bellows-old-service-floor');
 await throughBellows(j);
 const entrance=await sumpRead(page,true);expect(entrance).toMatchObject({room:sump,...original,shape:'1111/0001/0011',hp:5,deaths:0,lighting:false,stops:0});
 expect(entrance.gates).toEqual(expect.arrayContaining([expect.objectContaining({flag:'ab:swim',x:13,y:0,closed:false,physical:false})]));
 expect(entrance.chain?.visible).toBe(false);
 await capture(j,info,'181-real-Bellows-to-Sump-entrance-minimum-light');
 const breathing=await deepAirRefuge(j,j.drive,async stage=>{
  await assertAirHud(page,stage);await capture(j,info,'181-real-'+stage+'-air-before-refuge');
 });expect(breathing.nadir.air).toBeLessThanOrEqual(60);expect(breathing.breath.air).toBe(600);
 await capture(j,info,'181-real-head-clear-refuge-restored-air');
 await j.drive([L,D],8);await j.drive([D],25);await j.drive([L],35);
 const west=await sumpRead(page,true);
 expect(west).toMatchObject({room:sump,hp:5,deaths:0});expect(west.future?.[0]).toEqual(Array(5).fill(T.EMPTY));
 expect(west.visits).not.toContain('k_waves');await capture(j,info,'181-wet-refuge-does-not-enter-Waves-dry-seam');
 // The old west probe now emerges onto the real raised dry shoulder.
 // Return via its ordinary f8 lip and the same actual wet basin, not a swim command against the new dry wall.
 await j.drive([],25);await j.walk(4.5,.22);await j.drive([],12);await j.stand(sump,11);
 await sumpCollarToOldBank(j);expect(await sumpRead(page)).toMatchObject({room:sump,f:11,...dry});
 await assertAirHud(page,'dry');await capture(j,info,'181-real-dry-bank-after-swimming');
 await toDeepPool(j);
 await j.walk(112.5,.23);await j.drive([],15);
 const east=await sumpRead(page,true);
 expect(east).toMatchObject({room:sump,...dry});expect(east.future?.[1]).toEqual(Array(5).fill(T.EMPTY));
 expect(east.gates).toEqual(expect.arrayContaining([expect.objectContaining({flag:'ab:swim',x:119,y:40,closed:false,physical:false})]));
 await capture(j,info,'181-Tools-connected-open-dry-seam-from-old-bank');
 await j.walk(102.5,.25);const crossing=await behindStopper(j,j.drive,stage=>capture(j,info,'181-real-'+stage+'-route-behind-stopper'));
 expect(crossing.some(s=>s.x>87&&s.x<91&&s.headWet)).toBe(true);
 expect(Math.min(...crossing.map(s=>s.air))).toBeGreaterThan(200);
 const chain=await sumpRead(page);expect(chain).toMatchObject({room:sump,f:41,...dry,lighting:false});
 await j.drive([],18);
 const sign=(await sumpRead(page)).chain;expect(sign).toMatchObject({visible:true});expect(sign?.show).toBeGreaterThan(.8);expect(sign?.text).toContain('Запасная цепь');
 await j.drive([U],1);await j.drive([],4);expect((await sumpRead(page)).flags).toEqual(initial.flags);
 await capture(j,info,'181-real-spare-chain-inspection-minimum-light');
 await returnStopper(j);await riseToTop(j);await toEntryWater(j);await backBellows(j,j.drive,true,async stage=>{if(stage!=='full')await assertAirHud(page,stage);await capture(j,info,'181-real-Bellows-refuge-'+stage);});
 const returned=await sumpRead(page);expect(returned).toMatchObject({room:bellows,...dry,...original,pump:{mode:'idle',fill:0},flags:initial.flags,bosses:initial.bosses,abilities:initial.abilities,amulets:initial.amulets,saveId:bellows,light:initial.light});
 expect(returned.visits).toContain(sump);expect(returned.visits).not.toContain('k_tools');expect(returned.visits).not.toContain('k_waves');
 expect(await raw(page)).toBe(storage);await assertAirHud(page,'dry');await capture(j,info,'181-real-Sump-to-old-Bellows-return');
 await j.boot();await j.drive([],25);expect(await sumpRead(page)).toMatchObject({room:bellows,f:28,...dry,...original,pump:{mode:'idle',fill:0}});
});

test('181: independently isolate Swim-only input with no Dark or Double or membrane and physically closed old triple gates',async({page},info)=>{
 const j=await oldBellows(page),storage=await raw(page);
 await isolateOwnedSwim(page,true);await j.drive([],3);const scoped=await sumpRead(page);
 expect(scoped).toMatchObject({room:bellows,abilities:['swim'],bosses:['nahang','bronze'],pump:{mode:'idle',fill:0}});
 const oldComposite='all:boss:dark,ab:swim,ab:double';
 expect(scoped.gates.filter(g=>g.flag===oldComposite)).toEqual(expect.arrayContaining([
  expect.objectContaining({x:0,y:6,closed:true}),expect.objectContaining({x:239,y:23,closed:true})]));
 await j.drive([R],90);await j.drive([],15);expect(await sumpRead(page,true)).toMatchObject({room:bellows,...dry,preview:null});
 await capture(j,info,'181-Swim-only-old-east-composite-closed');
 await bellowsApproach(j);await throughBellows(j);await entryToReturn(j);
 await backBellows(j);
 const final=await sumpRead(page);expect(final).toMatchObject({room:bellows,...dry,...original,abilities:['swim'],bosses:['nahang','bronze'],pump:{mode:'idle',fill:0},flags:scoped.flags});
 expect(await raw(page)).toBe(storage);await capture(j,info,'181-Swim-only-actual-reciprocal-return');
 await j.walk(96,.4);if((await sumpRead(page)).f===26){await j.drive([J],39);await j.drive([],11);await j.stand(bellows,25);}
 for(const f of [22,19,16,13]){await j.drive([J],39);await j.drive([],11);await j.stand(bellows,f);}
 await j.walk(92.5,.7);await j.hop(L,6,26,23);await j.stand(bellows,10);
 await j.walk(30.2,.6);await j.stand(bellows,12);await j.hop(L,6,24,23);await j.stand(bellows,11);
 await j.drive([L],255);await j.drive([],15);const closed=await sumpRead(page,true);
 expect(closed).toMatchObject({room:bellows,...dry,preview:null});expect(closed.visits).not.toContain(bucket);
 expect(await raw(page)).toBe(storage);await capture(j,info,'181-Swim-only-old-west-composite-closed');
});

async function entryToReturn(j:Awaited<ReturnType<typeof oldBellows>>,stroke:Stroke=j.drive){
 await until(j,[D],s=>s.room===sump&&s.y>=5.5,100,stroke);
 await until(j,[L],s=>s.room===sump&&s.x<=10,100,stroke);
 await until(j,[U],s=>s.room===sump&&!s.headWet&&s.air>0,100,stroke);
 await until(j,[U],s=>s.room===sump&&s.air===600,240,stroke);
 expect(await sumpRead(j.page)).toMatchObject({room:sump,hp:5,deaths:0,air:600,headWet:false});
 await until(j,[D],s=>s.room===sump&&s.y>=5.5,100,stroke);
 await until(j,[R],s=>s.room===sump&&s.x>=14.5,100,stroke);
}

test('181: raw forged Swim cannot open either side or dry intake shutter; cold hatch catch remains retryable',async({browser,baseURL},info)=>{
 for(const [room,x,y,gate,input] of [
  [bellows,95,25,{x:92,y:27,w:7,h:1},[D,J]],
  [bellows,74,48,{x:73,y:50,w:4,h:1},[D]],
  [sump,14,1,{x:13,y:0,w:4,h:1},[U,J]],
 ] as const){
  const ctx=await browser.newContext({baseURL,viewport:{width:960,height:540},serviceWorkers:'block'});
  try{
   const page=await ctx.newPage();await coldPage(page,room,x,y);await isolateOwnedSwim(page,false);await coldDrive(page,[],2);
   const before=await sumpRead(page);
   expect(before).toMatchObject({room,abilities:[],flags:{'ab:swim':1}});
   expect(before.gates).toEqual(expect.arrayContaining([expect.objectContaining({...gate,flag:'ab:swim',closed:true,physical:true})]));
   // In submerged negative probes the non-swimmer's ordinary hazard may freeze the body;
   // independently assert the actual collision surface as well as the no-transition input.
   await coldDrive(page,[...input],room===bellows&&x===95?25:12);
   const blocked=await sumpRead(page,true);
   expect(blocked).toMatchObject({room,abilities:[],preview:null});
   expect(blocked.gates).toEqual(expect.arrayContaining([expect.objectContaining({...gate,flag:'ab:swim',closed:true,physical:true})]));
   if(x===95){
    expect(blocked).toMatchObject({room:bellows,f:27,...dry});
    await coldDrive(page,[],4);await coldDrive(page,[J],38);await coldDrive(page,[],20);
    expect(await sumpRead(page)).toMatchObject({room:bellows,f:25,...dry});
   }
   expect(await raw(page)).toBeNull();
   await coldCapture(page,info.outputPath('181-cold-'+room+'-'+x+'.png'));
  }finally{await ctx.close();}
 }
});

test('181: trusted one-finger swimming path and two-finger descent/recovery through actual new seam',async({browser,baseURL},info)=>{
 const ctx=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 try{
  const page=await ctx.newPage();await auditTouches(page);const j=await oldBellows(page);
  await bellowsApproach(j);
  const touch=new FannTouch(page,await ctx.newCDPSession(page));
  const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit),baseline=await audit();
  let held=0;
  const stroke:Stroke=async(keys,n)=>{
   const x=keys.includes(L)?-42:keys.includes(R)?42:0,y=keys.includes(U)?-42:keys.includes(D)?42:0;
   const bits=(x<0?BIT.left:x>0?BIT.right:0)|(y<0?BIT.up:y>0?BIT.down:0)|(keys.includes(J)?BIT.jump:0);
   if(bits!==held){
    if(held)await touch.releaseAtNextFrame();
    await page.waitForFunction(()=> (window as unknown as FannWindow).__game.input.touchMask===0);
    if(x||y)await touch.stick(x,y);
    if(keys.includes(J))await touch.button('jump');
    if(bits)await touch.mask(bits);held=bits;
   }
   await j.drive([],n);
  };
  await throughBellows(j,stroke);
  await capture(j,info,'181-trusted-touch-real-seam-entry');
  await deepAirRefuge(j,stroke,async stage=>{expect((await airHudPixels(page)).view.rot).toBe(true);await assertAirHud(page,stage);await capture(j,info,'181-portrait-touch-'+stage+'-air-gauge');});
  await entryToReturn(j,stroke);
  expect(await audit()).toMatchObject({keyboard:baseline.keyboard,synthetic:0,maxActive:2});
  await backBellows(j,stroke);
  await stroke([],2);
  expect(await audit()).toMatchObject({keyboard:baseline.keyboard,synthetic:0,maxActive:2});
  expect(await sumpRead(page)).toMatchObject({room:bellows,...dry,...original});await assertAirHud(page,'dry');
  await capture(j,info,'181-trusted-touch-real-Sump-return');
 }finally{await ctx.close();}
});
