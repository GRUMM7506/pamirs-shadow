import {expect,test,type TestInfo} from '@playwright/test';
import type {Play} from '../src/game/play';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {netRaw,netWrites,watchNetWrites,safeTrack,rawOpen,captureTrack,riseTrack,continuousTrackKeys,type TrackNative,type Stroke} from './fixtures/pamir-track-native';
import {trackTenRead,snowSlot,untilTen} from './fixtures/pamir-track-ten-native';
import {DRY,LINEN,ROOF,DISCOVER,linenFaces as F,oldDrying,oldLinen,oldRoofLinen,millVisits,millFlags,linenState,dryingToRoof,enterLinen,linenPickup,linenPickupToBottom,exitDrying,dryingReturn,linenBottomToUpper,linenUpperToBottom,linenHighToRoof,exitUpperRoof,roofLinenRest,roofRestToLinen,enterLinenFromRoof,linenTrialRead,linenLoad,linenBoardFar,linenCrest,linenMissFromFar,linenFine,linenHop,D,J,R,L,U,T} from './fixtures/varzob-linen-native';
test.use({serviceWorkers:'block'});test.setTimeout(360_000);
const ENTRY='all:mill_clutch,mill_brake,ab:double';
const gate=(face:readonly[number,number,number,number],flag:string,closed:boolean)=>expect.objectContaining({flag,x:face[0],y:face[1],w:face[2],h:face[3],closed,physical:closed,allowed:!closed});
async function changeMill(j:TrackNative,missing:'clutch'|'brake'|'double',warm:boolean){
 await j.page.evaluate(({missing,warm})=>{
  const p=(window as unknown as FannWindow).__game.scene as Play;
  if(missing==='double'){
   p.save.abilities=p.save.abilities.filter(a=>a!=='double');if(warm)p.save.abilities.push('double');
   p.save.flags['ab:double']=1; // raw counterfeit cannot substitute actual owned movement.
  }else if(missing==='clutch'){if(warm)p.save.flags.mill_clutch=1;else delete p.save.flags.mill_clutch;}else{if(warm)p.save.flags.mill_brake=1;else delete p.save.flags.mill_brake;}
 },{missing,warm});
}
for(const missing of ['clutch','brake','double'] as const)test('203: actual old drying secret roof and Linen lower return both physically reject missing '+missing+' independently, cold preview and true reopen',async({page},info)=>{
 await watchNetWrites(page);const j=await oldDrying(page),raw=await netRaw(page),writes=await netWrites(page);
 await dryingToRoof(j);const before=await linenState(page);
 expect(before).toMatchObject({room:DRY,f:20,...safeTrack,margin:{x:0,y:0}});expect(before.visits).not.toContain(LINEN);
 expect(before.markers.some(e=>e.to===LINEN)).toBe(false);
 await changeMill(j,missing,false);await j.drive([],8);await j.drive([J],70);await j.drive([],12);
 let s=await trackTenRead(page,[F.dry],true);
 expect(s).toMatchObject({room:DRY,f:20,...safeTrack,preview:null});expect(s.gates).toContainEqual(gate(F.dry,ENTRY,true));expect(s.tiles).toEqual([rawOpen(F.dry)]);
 await captureTrack(j,info,'203-actual-cold-old-drying-'+missing);
 await changeMill(j,missing,true);await j.drive([],45);await enterLinen(j);
 await changeMill(j,missing,false);await j.drive([],8);await j.drive([D,J],55);await j.drive([],12);
 s=await trackTenRead(page,[F.lower],true);expect(s).toMatchObject({room:LINEN,f:33,...safeTrack,preview:null});expect(s.gates).toContainEqual(gate(F.lower,ENTRY,true));
 expect(s.tiles).toEqual([rawOpen(F.lower)]);await captureTrack(j,info,'203-actual-cold-linen-bottom-'+missing);
 await riseTrack(j,LINEN,31);await changeMill(j,missing,true);await j.drive([],45);await exitDrying(j);await dryingReturn(j);
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

test('203: actual unmarked old drying entrance is invisible before discovery, genuine physical entry and dry pickup shelf return, upper roof remains cold without proof',async({page},info)=>{
 await watchNetWrites(page);const j=await oldDrying(page,{flags:{...millFlags,'map:varzob':1}}),raw=await netRaw(page),writes=await netWrites(page),h=continuousTrackKeys(j);
 await dryingToRoof(j,h);const hidden=await linenState(page);
 expect(hidden).toMatchObject({room:DRY,mapKnown:null,margin:{x:0,y:0}});expect(hidden.visits).not.toContain(LINEN);expect(hidden.flags[DISCOVER]).toBeUndefined();
 await captureTrack(j,info,'203-actual-old-cloth-secret-with-no-preview');
 await h([],25);await captureTrack(j,info,'203-actual-old-cloth-changing-billowing-cue');
 await enterLinen(j,h);const entered=await linenState(page);
 expect(entered).toMatchObject({room:LINEN,mapKnown:'visited',secret:true,roomHasSave:false,shape:'10/11',f:31,...safeTrack});expect(entered.visits).toContain(LINEN);expect(entered.flags[DISCOVER]).toBeUndefined();
 await linenPickup(j,h);await captureTrack(j,info,'203-actual-visible-pickup-dry-shelf');
 await linenPickupToBottom(j,h);await linenBottomToUpper(j,h);await h([],2);await h([J],65);await h([],10);
 const cold=await trackTenRead(page,[F.linenRoof],true);
 expect(cold).toMatchObject({room:LINEN,f:3,...safeTrack,preview:null});expect(cold.gates).toContainEqual(gate(F.linenRoof,DISCOVER,true));expect(cold.tiles).toEqual([rawOpen(F.linenRoof)]);
 await captureTrack(j,info,'203-actual-unearned-linen-roof-shut');
 await linenUpperToBottom(j);await exitDrying(j,h);await dryingReturn(j);
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

test('203: raw truthy discovery never opens true secret roof without exact durable flag',async({page})=>{
 const j=await oldDrying(page),h=continuousTrackKeys(j);
 await dryingToRoof(j,h);await enterLinen(j,h);await linenBottomToUpper(j,h);
 for(const value of [0,2,-1,true,'1']){
  await page.evaluate(({value})=>{((window as unknown as FannWindow).__game.scene as Play).save.flags['design:discover_v_linen']=value as number;},{value});
  await h([],10);const s=await trackTenRead(page,[F.linenRoof],true);
  expect(s.gates).toContainEqual(gate(F.linenRoof,DISCOVER,true));expect(s.preview).toBeNull();expect(s.tiles).toEqual([rawOpen(F.linenRoof)]);
 }
 expect((await trackTenRead(page,[F.linenRoof])).tiles).not.toEqual([Array(4).fill(T.SOLID)]);
});

async function earnLinen(j:TrackNative,h:Stroke,info:TestInfo,prefix:string){
 const witness=(s:string)=>captureTrack(j,info,'203-'+prefix+'-'+s);
 const misses=prefix==='keyboard';
 await linenLoad(j,h,witness,misses);await linenBoardFar(j,h,witness);
 if(misses){await linenMissFromFar(j,h,'trough',witness);await linenBoardFar(j,h,witness);await linenMissFromFar(j,h,'early-double',witness);await linenBoardFar(j,h,witness);}
 await linenCrest(j,h,witness);
 const before=await snowSlot(j.page),writes=await netWrites(j.page);expect(before).toMatchObject({slot:0,disposable:false});
 expect(before.save.flags[DISCOVER]).toBeUndefined();expect(before.json?.flags[DISCOVER]).toBeUndefined();
 await h([U],1);await h([],2);
 const after=await snowSlot(j.page);
 expect(after.json).toEqual({...before.save,time:before.save.time+1,flags:{...before.save.flags,[DISCOVER]:1}});
 expect(after.other).toEqual(before.other);expect(await netWrites(j.page)).toBe(writes+1);
 expect((await linenTrialRead(j.page)).actor).toMatchObject({phase:'earned',earned:true});
 console.log('Actual immediate Linen receipt',JSON.stringify({slot:after.slot,old:before.save.saveId,checkpoint:after.json?.saveId,receipt:after.json?.flags[DISCOVER],time:[before.save.time,after.json?.time],writes:await netWrites(j.page)-writes}));
 await witness('actual-earned-Nasiba-map');
 await h([U],24);await h([],2);await h([U],1);await h([],3);
 expect(await netRaw(j.page)).toBe(after.raw);expect(await netWrites(j.page)).toBe(writes+1);
 return after;
}

test('203: genuine keyboard loaded sag clap exact moving far crest native delayed Double then one immediate ordinary secret discovery, actual Roof reciprocal and reload old checkpoint',async({page},info)=>{
 await watchNetWrites(page);const j=await oldDrying(page),h=continuousTrackKeys(j);
 await dryingToRoof(j,h);await enterLinen(j,h);await linenPickup(j,h);const saved=await earnLinen(j,h,info,'keyboard');
 await linenHighToRoof(j,h);
 expect((await trackTenRead(page,[F.linenRoof],true)).gates).toContainEqual(gate(F.linenRoof,DISCOVER,false));
 await captureTrack(j,info,'203-actual-earned-linen-roof');
 await exitUpperRoof(j,h);await captureTrack(j,info,'203-actual-old-roof-seam');
 await roofLinenRest(j);await captureTrack(j,info,'203-actual-old-roof-dry-rest');await roofRestToLinen(j);
 await enterLinenFromRoof(j,h);await linenUpperToBottom(j);await exitDrying(j,h);await dryingReturn(j);
 expect(await netRaw(page)).toBe(saved.raw);
 await j.boot();expect(await trackTenRead(page)).toMatchObject({room:DRY,flags:{[DISCOVER]:1},...safeTrack});
 expect(await netWrites(page)).toBe(0);expect(await netRaw(page)).toBe(saved.raw);
 await dryingToRoof(j,h);await enterLinen(j,h);await linenBottomToUpper(j,h);
 await exitUpperRoof(j,h);expect(await trackTenRead(page)).toMatchObject({room:ROOF,f:32,...safeTrack});
 await enterLinenFromRoof(j,h);await linenUpperToBottom(j);
 expect(await netRaw(page)).toBe(saved.raw);expect(await netWrites(page)).toBe(0);
});
test('203: trusted rotated touch actual loaded sag and clap, moving crest and delayed Double, durable secret map and actual Roof both directions',async({browser,baseURL},info)=>{
 const ctx=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 try{
  const page=await ctx.newPage();await auditTouches(page);await watchNetWrites(page);
  const j=await oldDrying(page),touch=new FannTouch(page,await ctx.newCDPSession(page));
  await dryingToRoof(j);await enterLinen(j);await linenPickup(j);
  const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit),baseline=await audit();let held=0;
  const h:Stroke=async(keys,n)=>{
   const x=keys.includes(L)?-42:keys.includes(R)?42:0,y=keys.includes(U)?-42:keys.includes(D)?42:0;
   const bits=(x<0?BIT.left:x>0?BIT.right:0)|(y<0?BIT.up:y>0?BIT.down:0)|(keys.includes(J)?BIT.jump:0);
   if(bits!==held){if(held)await touch.releaseAtNextFrame();await page.waitForFunction(()=>(window as unknown as FannWindow).__game.input.touchMask===0);
    if(x||y)await touch.stick(x,y);if(keys.includes(J))await touch.button('jump');if(bits)await touch.mask(bits);held=bits;}
   await j.drive([],n);
  };
  const saved=await earnLinen(j,h,info,'portrait');
  await linenHighToRoof(j,h);await exitUpperRoof(j,h);
  await captureTrack(j,info,'203-portrait-actual-roof-arrival');
  await enterLinenFromRoof(j,h);await h([],3);
  expect(await audit()).toMatchObject({keyboard:baseline.keyboard,synthetic:0,maxActive:2});
  expect(await page.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);
  expect(await netRaw(page)).toBe(saved.raw);
 }finally{await ctx.close();}
});

test('203: actual maintenance route reaches high ledger platform without load or actual cloth proof, fresh Up cannot unlock or save',async({page},info)=>{
 await watchNetWrites(page);const j=await oldDrying(page),raw=await netRaw(page),writes=await netWrites(page),h=continuousTrackKeys(j);
 await dryingToRoof(j,h);await enterLinen(j,h);await linenFine(j,14.5,31,h);for(const f of [30,27,24,21,18,15])await linenHop(j,14.5,f,h);
 await linenFine(j,16.5,15,h);await linenHop(j,20.5,16,h);
 await linenFine(j,20.5,16,h);await h([U],1);await h([],3);
 expect((await linenTrialRead(page)).actor).toMatchObject({phase:'idle',loaded:false,clapWitness:false,farWitness:false,doubleWitness:false,earned:false});
 expect((await trackTenRead(page)).flags[DISCOVER]).toBeUndefined();expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
 await captureTrack(j,info,'203-actual-direct-unearned-map');
});

test('203: after actual earned discovery the old Roof return remains strict, independently revoking discovery closes true bottom and denies preview; restoration crosses',async({page},info)=>{
 await watchNetWrites(page);const j=await oldDrying(page),h=continuousTrackKeys(j);
 await page.evaluate(()=>{
  const g=(window as unknown as FannWindow).__game;g.settings.quality=5;
  Object.assign(g.settings.customGraphics,{resolution:1,background:1,weather:0,particles:0,glow:0,bloom:0,fog:0,foreground:false,shafts:false});g.saveSettings();g.onQuality?.();
 });
 expect(await page.evaluate(()=>(window as unknown as FannWindow).__dev.renderStats().graphics.effective.weather)).toBe(0);
 await dryingToRoof(j,h);await enterLinen(j,h);await linenPickup(j,h);const saved=await earnLinen(j,h,info,'strict-roof-weather-off');
 await linenHighToRoof(j,h);await exitUpperRoof(j,h);
 const roof=await trackTenRead(page);expect(roof.abilities).toEqual(['double']);
 const oldGates=roof.gates.filter(g=>g.flag==='all:ab:wall,ab:swim');expect(oldGates.length).toBeGreaterThan(0);expect(oldGates.every(g=>g.closed&&g.physical&&g.allowed===false)).toBe(true);
 await page.evaluate(()=>{((window as unknown as FannWindow).__game.scene as Play).save.flags['design:discover_v_linen']='1' as unknown as number;});
 await h([],8);await h([D,J],55);await h([],15);
 const cold=await trackTenRead(page,[F.oldRoof],true);expect(cold).toMatchObject({room:ROOF,f:33,...safeTrack,preview:null});expect(cold.gates).toContainEqual(gate(F.oldRoof,DISCOVER,true));
 await captureTrack(j,info,'203-actual-old-roof-with-malformed-discovery');
 await riseTrack(j,ROOF,32);
 await page.evaluate(()=>{((window as unknown as FannWindow).__game.scene as Play).save.flags['design:discover_v_linen']=1;});
 await h([],45);await enterLinenFromRoof(j,h);expect(await netRaw(page)).toBe(saved.raw);
});

test('203: ordinary historical archives preserve old Drying, lawful visited Linen and independently discovered alternate Roof dry stand; forged or missing roots fall back',async({browser,baseURL})=>{
 const visits=[...millVisits,LINEN],roofVisits=[...visits,ROOF],rootedFlags={...millFlags,[DISCOVER]:1};
 const cases=[
  {room:DRY,saveId:DRY,visited:millVisits,abilities:['double'],flags:millFlags,wanted:DRY},
  {room:LINEN,saveId:LINEN,visited:visits,abilities:['double'],flags:millFlags,wanted:LINEN},
  {room:LINEN,saveId:LINEN,visited:visits,abilities:['double'],flags:rootedFlags,wanted:LINEN},
  {room:LINEN,saveId:DRY,visited:millVisits,abilities:['double'],flags:rootedFlags,wanted:DRY},
  {room:LINEN,saveId:'v_camp',visited:['v_camp',LINEN],abilities:['double'],flags:rootedFlags,wanted:'v_camp'},
  {room:LINEN,saveId:'v_camp',visited:['v_camp',...visits],abilities:[],flags:{...rootedFlags,'ab:double':1},wanted:'v_camp'},
  {room:LINEN,saveId:'v_camp',visited:['v_camp',...visits],abilities:['double'],flags:{mill_clutch:1,mill_brake:0},wanted:'v_camp'},
  {room:ROOF,saveId:ROOF,visited:roofVisits,abilities:['double'],flags:rootedFlags,wanted:ROOF},
  {room:ROOF,saveId:ROOF,visited:roofVisits,abilities:['double'],flags:{...millFlags,[DISCOVER]:'1' as unknown as number},wanted:null},
  {room:ROOF,saveId:ROOF,visited:[...millVisits,ROOF],abilities:['double'],flags:rootedFlags,wanted:null},
 ] as const;
 for(const c of cases){
  const ctx=await browser.newContext({baseURL,serviceWorkers:'block',viewport:{width:960,height:540}});
  try{
   const page=await ctx.newPage();await watchNetWrites(page);
   const extra={room:c.room,saveId:c.saveId,visited:[...c.visited],abilities:[...c.abilities] as import('../src/game/save').SaveData['abilities'],flags:c.flags};
   const j=c.room===DRY?await oldDrying(page,extra):c.room===LINEN?await oldLinen(page,extra):await oldRoofLinen(page,extra),s=await trackTenRead(page);
   if(c.wanted){expect(s,c.wanted).toMatchObject({room:c.wanted,...safeTrack});
    if(c.wanted===ROOF){expect(s.f).toBe(32);expect(Math.abs(s.x-138.5)).toBeLessThanOrEqual(.25);console.log('Actual alternate Roof dry checkpoint after native wind',s.x,s.f);}
    const stable=await netRaw(page);await j.boot();
    const resumed=await trackTenRead(page);expect(resumed).toMatchObject({room:c.wanted,...safeTrack});
    if(c.wanted===ROOF){expect(resumed.f).toBe(32);expect(Math.abs(resumed.x-138.5)).toBeLessThanOrEqual(.25);}expect(await netRaw(page)).toBe(stable);expect(await netWrites(page)).toBe(0);
   }else expect(s.room).not.toBe(ROOF);
  }finally{await ctx.close();}
 }
});

test('203: diagnostic real AABB overlap at all four gates holds physical shutter only until clear, crossing strict even raw forged proof; no writes',async({page},info)=>{
 await watchNetWrites(page);const j=await oldDrying(page),raw=await netRaw(page),writes=await netWrites(page);
 const setDiscovery=async(warm:boolean)=>page.evaluate(warm=>{((window as unknown as FannWindow).__game.scene as Play).save.flags['design:discover_v_linen']=warm?1:'1' as unknown as number;},warm);
 const upward=async(room:string,y:number,x:number,f:number,flag:string,alter:(warm:boolean)=>Promise<unknown>)=>{
  await page.keyboard.down(J);
  try{
   let s=await trackTenRead(page);
   for(let t=0;t<45&&!s.gates.some(g=>g.x===x&&g.y===y&&g.overlaps);t++){await j.drive([],1);s=await trackTenRead(page);}
   expect(s).toMatchObject({room,hp:5,clip:false,deaths:0});expect(s.gates).toContainEqual(expect.objectContaining({x,y,flag,overlaps:true,closed:false,allowed:true}));
   await alter(false);await j.drive([],1);const held=await trackTenRead(page);
   expect(held).toMatchObject({room,hp:5,clip:false,deaths:0});expect(held.gates).toContainEqual(expect.objectContaining({x,y,flag,overlaps:true,closed:false,allowed:false}));
   await captureTrack(j,info,'203-overlap-up-'+room);
  }finally{await page.keyboard.up(J);}
  await untilTen(j,[],s=>s.room===room&&s.ground&&s.f===f,120);await j.drive([],8);
  expect((await trackTenRead(page)).gates).toContainEqual(gate([x,y,4,1],flag,true));
  await alter(true);await j.drive([],45);
 };
 const downward=async(room:string,to:string,y:number,x:number,f:number,flag:string,alter:(warm:boolean)=>Promise<unknown>)=>{
  await page.keyboard.down(D);await page.keyboard.down(J);
  try{
   let s=await trackTenRead(page);
   for(let t=0;t<45&&!(s.f>y&&s.y<y+1&&s.gates.some(g=>g.x===x&&g.y===y&&g.overlaps));t++){await j.drive([],1);s=await trackTenRead(page);}
   expect(s).toMatchObject({room,hp:5,clip:false,deaths:0});expect(s.gates).toContainEqual(expect.objectContaining({x,y,flag,overlaps:true,closed:false,allowed:true}));
   await alter(false);await j.drive([],1);const held=await trackTenRead(page);
   expect(held).toMatchObject({room,hp:5,clip:false,deaths:0});expect(held.gates).toContainEqual(expect.objectContaining({x,y,flag,overlaps:true,closed:false,allowed:false}));
   await captureTrack(j,info,'203-overlap-down-'+room);await alter(true);await untilTen(j,[],s=>s.room===to,100);
  }finally{await page.keyboard.up(D);await page.keyboard.up(J);}
  await j.drive([],45);await j.stand(to,f);
 };
 await dryingToRoof(j);await upward(DRY,17,13,20,ENTRY,warm=>changeMill(j,'double',warm));await enterLinen(j);
 await downward(LINEN,DRY,33,43,20,ENTRY,warm=>changeMill(j,'clutch',warm));await enterLinen(j);
 // Diagnostic only: substitute a previously archived earned flag to exercise
 // both physical discovery-gates. No progression or durable proof claimed.
 await setDiscovery(true);await linenBottomToUpper(j);await upward(LINEN,0,13,3,DISCOVER,setDiscovery);
 await exitUpperRoof(j);await downward(ROOF,LINEN,33,133,3,DISCOVER,setDiscovery);
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});
