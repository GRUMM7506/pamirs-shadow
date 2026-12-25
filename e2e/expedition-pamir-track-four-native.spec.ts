import {expect,test,type TestInfo} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {BOSS,HOOK,oldBosses,historic,oldHistory,oldFlags,safeTrack,netRaw,netWrites,watchNetWrites,trackGate,rawOpen,revokeTrackProof,restoreTrackProof,captureTrack,riseTrack,dropTrack,dryTrackWalk,continuousTrackKeys,type TrackNative,type Stroke} from './fixtures/pamir-track-native';
import {oldTrackThree,trackThreeRead,threeInitial} from './fixtures/pamir-track-three-native';
import {BACK,TRACK,TRACK2,TRACK3,TRACK4,TRACK5,BEACON,D,L,R,J,U,oldTrackFour,trackFourRead,lawfulTrackThree,threeToFarVista,threeVistaHatch,threeToFour,fourToStart,fourToControl,fourControlToRoof,fourToThree,threeFarToOld,fourInitial,startOverhang,fourInventory,untilFour,doubleAttempt,overhangRetry,fourFine} from './fixtures/pamir-track-four-native';
test.use({serviceWorkers:'block'});test.setTimeout(240_000);

test('195: genuine prior Track Three independent Continue and Track Four actual rooted chain from old Bowl or independent Beacon, canonical Hook plus Leopard required',async({browser,baseURL})=>{
 const root=[...oldHistory,TRACK,TRACK2,TRACK3],all=[...root,TRACK4];
 const cases=[
  {label:'old Track Three without fourth visit',room:TRACK3,saveId:TRACK3,visited:root,abilities:historic,bosses:oldBosses,flags:oldFlags,wanted:TRACK3},
  {label:'rooted Track Four old Bowl',room:TRACK4,saveId:TRACK4,visited:all,abilities:historic,bosses:oldBosses,flags:oldFlags,wanted:TRACK4},
  {label:'historical numeric Leopard',room:TRACK4,saveId:TRACK4,visited:all,abilities:historic,bosses:oldBosses.filter(b=>b!=='leopard'),flags:{...oldFlags,[BOSS]:1},wanted:TRACK4},
  {label:'historical true Leopard',room:TRACK4,saveId:TRACK4,visited:all,abilities:historic,bosses:oldBosses.filter(b=>b!=='leopard'),flags:{...oldFlags,[BOSS]:true as unknown as number},wanted:TRACK4},
  {label:'independent old Beacon root',room:TRACK4,saveId:TRACK4,visited:[BEACON,BACK,TRACK,TRACK2,TRACK3,TRACK4],abilities:['hook'] as typeof historic,bosses:['leopard'],flags:{'p_observatory_shutter':1},wanted:TRACK4},
  {label:'missing Hook with raw forged flag',room:TRACK4,saveId:BACK,visited:all,abilities:historic.filter(a=>a!=='hook'),bosses:oldBosses,flags:{...oldFlags,[HOOK]:1},wanted:BACK},
  {label:'missing Leopard with raw string flag',room:TRACK4,saveId:BACK,visited:all,abilities:historic,bosses:oldBosses.filter(b=>b!=='leopard'),flags:{...oldFlags,[BOSS]:'1' as unknown as number},wanted:BACK},
  {label:'not actual fourth visit',room:TRACK4,saveId:TRACK3,visited:root,abilities:historic,bosses:oldBosses,flags:oldFlags,wanted:TRACK3},
  {label:'skipped actual third visit',room:TRACK4,saveId:TRACK2,visited:[...oldHistory,TRACK,TRACK2,TRACK4],abilities:historic,bosses:oldBosses,flags:oldFlags,wanted:TRACK2},
  {label:'naked prior and fourth loop',room:TRACK4,saveId:TRACK4,visited:[TRACK2,TRACK3,TRACK4],abilities:['hook'] as typeof historic,bosses:['leopard'],flags:{},wanted:null},
 ] as const;
 for(const c of cases){
  const ctx=await browser.newContext({baseURL,serviceWorkers:'block',viewport:{width:960,height:540}});
  try{
   const page=await ctx.newPage();await watchNetWrites(page);
   const extra={room:c.room,saveId:c.saveId,visited:[...c.visited],abilities:[...c.abilities],bosses:[...c.bosses],flags:c.flags};
   const j=c.room===TRACK3?await oldTrackThree(page,extra):await oldTrackFour(page,extra),s=await trackFourRead(page);
   expect(s,c.label).toMatchObject(safeTrack);
   if(c.wanted)expect(s.room,c.label).toBe(c.wanted);else expect(s.room,c.label).not.toBe(TRACK4);
   if(c.wanted){
    const stable=await netRaw(page);await j.boot();expect(await trackFourRead(page),c.label).toMatchObject({room:c.wanted,...safeTrack});
    expect(await netWrites(page),c.label).toBe(0);expect(await netRaw(page),c.label).toBe(stable);
   }
  }finally{await ctx.close();}
 }
});

const FACES={three:[133,33,4,1],four:[13,0,4,1],five:[30,57,1,5]} as const;

for(const missing of ['hook','leopard'] as const)test('195: actual mittens bottom and overhang roof deny missing '+missing+' independently even raw forged proof, both dry recovery and true reopen',async({page},info)=>{
 await watchNetWrites(page);const j=await lawfulTrackThree(page),raw=await netRaw(page),writes=await netWrites(page);
 await threeToFarVista(j);await threeVistaHatch(j);await revokeTrackProof(page,missing);await j.drive([],8);
 await j.drive([D,J],40);await j.drive([],12);const cold=await trackFourRead(page,[FACES.three],true);
 expect(cold).toMatchObject({room:TRACK3,f:33,...safeTrack,preview:null});
 expect(cold.tiles).toEqual([rawOpen(FACES.three)]);expect(cold.gates).toContainEqual(trackGate(FACES.three,true));
 await captureTrack(j,info,'195-actual-cold-mitten-bottom-'+missing);
 await riseTrack(j,TRACK3,32);await restoreTrackProof(page,missing);await j.drive([],45);await threeToFour(j);
 await fourToStart(j);await fourToControl(j);await fourControlToRoof(j);
 await revokeTrackProof(page,missing);await j.drive([],8);await j.drive([J],65);await j.drive([],12);
 const reverse=await trackFourRead(page,[FACES.four],true);
 expect(reverse).toMatchObject({room:TRACK4,f:3,...safeTrack,preview:null,actor:fourInitial});
 expect(reverse.tiles).toEqual([rawOpen(FACES.four)]);expect(reverse.gates).toContainEqual(trackGate(FACES.four,true));
 if(missing==='hook'){expect(reverse.abilities).not.toContain('hook');expect(reverse.flags[HOOK]).toBe(1);}
 else{expect(reverse.bosses).not.toContain('leopard');expect(reverse.flags[BOSS]).toBe('1');}
 await captureTrack(j,info,'195-actual-cold-overhang-roof-'+missing);
 await restoreTrackProof(page,missing);await j.drive([],45);await fourToThree(j);await threeFarToOld(j);
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

test('195: actual old lawful mitten floor and new ordinary far route without glove proof or Double, reciprocal overhang visit and new strict Track Five internal mouth and future route sealed',async({page},info)=>{
 await watchNetWrites(page);const j=await lawfulTrackThree(page,true),raw=await netRaw(page),writes=await netWrites(page);
 const before=await trackFourRead(page);await threeToFarVista(j);
 expect(await trackThreeRead(page)).toMatchObject({room:TRACK3,f:11,...safeTrack,actor:threeInitial});
 await captureTrack(j,info,'195-actual-old-mitten-far-vista');
 await threeVistaHatch(j);await threeToFour(j);
 const entered=await trackFourRead(page,[FACES.four,FACES.five],true);
 expect(entered).toMatchObject({room:TRACK4,f:3,...safeTrack,abilities:['hook'],shape:'11/01/01/01',actor:fourInitial,stops:0,futureMarkers:0});
 expect(entered.tiles).toEqual([rawOpen(FACES.four),rawOpen(FACES.five)]);expect(entered.gates).toContainEqual(trackGate(FACES.four,false));expect(entered.gates).toContainEqual(trackGate(FACES.five,false));
 expect(entered.visits).toContain(TRACK4);expect(entered.visits).not.toContain(TRACK5);
 await captureTrack(j,info,'195-actual-new-roof-entry');
 await fourToStart(j);await fourToControl(j);const denial=await startOverhang(j);
 expect(denial.actor).toMatchObject(fourInitial);expect(denial.toast).toContain('second impulse');
 await captureTrack(j,info,'195-actual-Hook-only-optional-trial-denial');
 await fourControlToRoof(j);await fourToThree(j);expect(await trackThreeRead(page)).toMatchObject({room:TRACK3,f:32,...safeTrack,actor:threeInitial});
 await threeFarToOld(j);
 expect(fourInventory(await trackFourRead(page))).toEqual(fourInventory(before));expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

test('195: real descending bottom and rising roof overlaps hold both strict gates without pinching, then actual reciprocal reopen',async({page},info)=>{
 await watchNetWrites(page);const j=await lawfulTrackThree(page),raw=await netRaw(page),writes=await netWrites(page);
 await threeToFarVista(j);await threeVistaHatch(j);
 await page.keyboard.down(D);await page.keyboard.down(J);
 try{
  let s=await trackFourRead(page);
  for(let t=0;t<45&&!(s.room===TRACK3&&s.f>33&&s.y<34&&s.gates.some(g=>g.x===133&&g.y===33&&g.overlaps));t++){await j.drive([],1);s=await trackFourRead(page);}
  expect(s).toMatchObject({room:TRACK3,hp:5,clip:false,deaths:0});expect(s.gates).toContainEqual(expect.objectContaining({x:133,y:33,overlaps:true,closed:false,allowed:true}));
  await revokeTrackProof(page,'hook');await j.drive([],1);
  const held=await trackFourRead(page);expect(held).toMatchObject({room:TRACK3,hp:5,clip:false,deaths:0});
  expect(held.gates).toContainEqual(expect.objectContaining({x:133,y:33,overlaps:true,closed:false,allowed:false}));
  await captureTrack(j,info,'195-real-bottom-overlap-no-pinch');
  await restoreTrackProof(page,'hook');await untilFour(j,[],s=>s.room===TRACK4,100);
 }finally{await page.keyboard.up(D);await page.keyboard.up(J);}
 await j.drive([],40);await j.stand(TRACK4,3);
 await page.keyboard.down(J);
 try{
  let s=await trackFourRead(page);
  for(let t=0;t<45&&!s.gates.some(g=>g.x===13&&g.y===0&&g.overlaps);t++){await j.drive([],1);s=await trackFourRead(page);}
  expect(s).toMatchObject({room:TRACK4,hp:5,clip:false,deaths:0});expect(s.gates).toContainEqual(expect.objectContaining({x:13,y:0,overlaps:true,closed:false,allowed:true}));
  await revokeTrackProof(page,'leopard');await j.drive([],1);
  const held=await trackFourRead(page);expect(held).toMatchObject({room:TRACK4,hp:5,clip:false,deaths:0});
  expect(held.gates).toContainEqual(expect.objectContaining({x:13,y:0,overlaps:true,closed:false,allowed:false}));
 }finally{await page.keyboard.up(J);}
 await untilFour(j,[],s=>s.room===TRACK4&&s.ground&&s.f===3,120);await j.drive([],8);
 const clear=await trackFourRead(page,[],true);expect(clear.gates).toContainEqual(trackGate(FACES.four,true));expect(clear.preview).toBeNull();
 await captureTrack(j,info,'195-real-roof-body-cleared-closed');
 await restoreTrackProof(page,'leopard');await j.drive([],45);await fourToThree(j);await threeFarToOld(j);
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

async function overhangTrial(j:TrackNative,info:TestInfo,stroke:Stroke,tag:string){
 const page=j.page,old=await trackFourRead(page);
 for(const delay of [8,35,20]){
  const armed=await startOverhang(j,stroke);
  expect(armed.actor).toMatchObject({phase:'armed',takeoffWitness:false,emergenceWitness:false,secondWitness:false,stretched:false});
  const result=await doubleAttempt(j,delay,stroke,n=>captureTrack(j,info,'195-'+tag+'-'+n));
  if(delay!==20){
   expect(result.land).toMatchObject({room:TRACK4,ground:true,hp:5,deaths:0,wet:false,actor:{phase:'miss',stretched:false}});
   expect(result.land.f).toBe(delay===8?57:62);
   if(delay===8){expect(result.impulse.actor).toMatchObject({phase:'miss',secondWitness:false});expect(result.impulse.toast).toContain('struck the rock');}
   if(delay===35)expect(result.before.actor!.emergenceWitness).toBe(true);
   await captureTrack(j,info,'195-'+tag+'-actual-catch-'+delay);
   await overhangRetry(j,stroke);await captureTrack(j,info,'195-'+tag+'-actual-retry-'+delay);
  }else{
   expect(result.land).toMatchObject({room:TRACK4,f:49,...safeTrack,actor:{phase:'landed',takeoffWitness:true,emergenceWitness:true,secondWitness:true,stretched:false,net:{active:false}}});
   expect(result.land.x).toBeGreaterThan(50.5);
   await captureTrack(j,info,'195-'+tag+'-actual-leading-foot-ledge-landing');
  }
 }
 await fourFine(j,54.5,49,stroke);await captureTrack(j,info,'195-'+tag+'-physical-net-coiled-before-action');
 // Native mechanism is a timed wind-up after a fresh supported Up, not a held key.
 await stroke([],3);await stroke([U],1);await stroke([],10);
 expect((await trackFourRead(page)).actor).toMatchObject({phase:'stretching',stretched:false,net:{active:false}});
 await captureTrack(j,info,'195-'+tag+'-partial-net-without-collision');
 await stroke([L],19);await stroke([],3);
 expect((await trackFourRead(page)).actor).toMatchObject({phase:'landed',stretched:false,progress:0,net:{active:false}});
 await fourFine(j,54.5,49,stroke);await stroke([],3);await stroke([U],1);await stroke([],32);
 const complete=await trackFourRead(page);expect(complete.actor).toMatchObject({phase:'stretched',stretched:true,progress:1,net:{active:true,oneWay:true}});
 expect(complete.toast).toContain('same chance to return');
 await captureTrack(j,info,'195-'+tag+'-actual-net-stretched-physical');
 await stroke([U],1);await stroke([],3);expect((await trackFourRead(page)).toast).toContain('same chance to return');
 // Real deployment supplies the new physical surface, not a visual-only reward.
 await untilFour(j,[L],s=>s.x<=48.5,100,stroke,1);await stroke([],2);
 const net=await untilFour(j,[],s=>s.room===TRACK4&&s.f===52&&s.ground,110,stroke,1);
 expect(net.actor).toMatchObject({stretched:true,net:{riding:true,active:true,oneWay:true}});
 await captureTrack(j,info,'195-'+tag+'-actual-standing-on-new-net');
 expect(fourInventory(net)).toEqual(fourInventory(old));
}

test('195: actual keyboard second impulse conserved until whole body clears overhang, early and late catches, true ledge landing and physical net; local reset and safe return',async({page},info)=>{
 await watchNetWrites(page);const j=await lawfulTrackThree(page,false,true),raw=await netRaw(page),writes=await netWrites(page);
 await threeToFarVista(j);await threeVistaHatch(j);await threeToFour(j);await fourToStart(j);await fourToControl(j);
 const h=continuousTrackKeys(j);await overhangTrial(j,info,h,'actual');
 await untilFour(j,[L],s=>s.x<=44.5,100,h,1);await h([],4);await untilFour(j,[],s=>s.room===TRACK4&&s.f===55&&s.ground,100,h);
 await fourControlToRoof(j);await fourToThree(j);await threeFarToOld(j);
 // Re-entry traverses the same real prior corridor, and no local net persists.
 await dryTrackWalk(j,TRACK3,44.5,15);for(const f of [18,21,24,27,30])await dropTrack(j,TRACK3,f);
 await threeToFarVista(j);await threeVistaHatch(j);await threeToFour(j);
 expect(await trackFourRead(page)).toMatchObject({room:TRACK4,f:3,...safeTrack,actor:fourInitial});
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

test('195: trusted rotated touch actual native first and second jump, both safe catches and retry, genuine ledge and physical net with no reward',async({browser,baseURL},info)=>{
 const ctx=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 try{
  const page=await ctx.newPage();await auditTouches(page);await watchNetWrites(page);
  const j=await lawfulTrackThree(page,false,true),raw=await netRaw(page),writes=await netWrites(page),touch=new FannTouch(page,await ctx.newCDPSession(page));
  const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
  await threeToFarVista(j);await threeVistaHatch(j);let held=0;
  const stroke:Stroke=async(keys,n)=>{
   const x=keys.includes(L)?-42:keys.includes(R)?42:0,y=keys.includes(U)?-42:keys.includes(D)?42:0;
   const bits=(x<0?BIT.left:x>0?BIT.right:0)|(y<0?BIT.up:y>0?BIT.down:0)|(keys.includes(J)?BIT.jump:0);
   if(bits!==held){if(held)await touch.releaseAtNextFrame();await page.waitForFunction(()=> (window as unknown as FannWindow).__game.input.touchMask===0);
    if(x||y)await touch.stick(x,y);if(keys.includes(J))await touch.button('jump');if(bits)await touch.mask(bits);held=bits;}
   await j.drive([],n);
  };
  const prior=await audit();await threeToFour(j,stroke);expect(await audit()).toMatchObject({keyboard:prior.keyboard,synthetic:0});
  await fourToStart(j);await fourToControl(j);const baseline=await audit();
  await overhangTrial(j,info,stroke,'portrait');await stroke([],3);
  expect(await audit()).toMatchObject({keyboard:baseline.keyboard,synthetic:0,maxActive:2});
  expect(await page.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);
  expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
 }finally{await ctx.close();}
});
