import type {Play} from '../src/game/play';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {sixFine,sixHop} from './fixtures/pamir-track-six-native';
import {expect,test,type TestInfo} from '@playwright/test';
import {BOSS,HOOK,oldBosses,historic,oldHistory,oldFlags,safeTrack,netRaw,netWrites,watchNetWrites,trackGate,ropeGate,rawOpen,revokeTrackProof,restoreTrackProof,captureTrack,riseTrack,continuousTrackKeys,type TrackNative,type Stroke} from './fixtures/pamir-track-native';
import {oldTrackNine,trackNineRead,nineInitial} from './fixtures/pamir-track-nine-native';
import {BACK,TRACK,TRACK2,TRACK3,TRACK4,TRACK5,TRACK6,TRACK7,TRACK8,TRACK9,TRACK10,BEACON,oldTrackTen,trackTenRead,lawfulTrackNine,untilTen,nineToTenRoof,nineRoofReturn,nineToTen,tenToNine,D,J,ROPE,SNOW,R,L,U,C,tenControl,tenBottom,snowSlot,snowArm,snowPogo,snowFirst,snowSecond,snowDouble,snowInitial} from './fixtures/pamir-track-ten-native';
test.use({serviceWorkers:'block'});test.setTimeout(240_000);

test('201: genuine old Track Nine independent Continue and rooted Track Ten actual visits from both historical Bowl and Beacon, strict Hook/Leopard proof',async({browser,baseURL})=>{
 const root=[...oldHistory,TRACK,TRACK2,TRACK3,TRACK4,TRACK5,TRACK6,TRACK7,TRACK8,TRACK9],all=[...root,TRACK10];
 const cases=[
  {label:'old Track Nine without tenth visit',room:TRACK9,saveId:TRACK9,visited:root,abilities:historic,bosses:oldBosses,flags:oldFlags,wanted:TRACK9},
  {label:'rooted Track Ten old Bowl',room:TRACK10,saveId:TRACK10,visited:all,abilities:historic,bosses:oldBosses,flags:oldFlags,wanted:TRACK10},
  {label:'historical numeric Leopard',room:TRACK10,saveId:TRACK10,visited:all,abilities:historic,bosses:oldBosses.filter(b=>b!=='leopard'),flags:{...oldFlags,[BOSS]:1},wanted:TRACK10},
  {label:'historical true Leopard',room:TRACK10,saveId:TRACK10,visited:all,abilities:historic,bosses:oldBosses.filter(b=>b!=='leopard'),flags:{...oldFlags,[BOSS]:true as unknown as number},wanted:TRACK10},
  {label:'independent old Beacon root',room:TRACK10,saveId:TRACK10,visited:[BEACON,BACK,TRACK,TRACK2,TRACK3,TRACK4,TRACK5,TRACK6,TRACK7,TRACK8,TRACK9,TRACK10],abilities:['hook'] as typeof historic,bosses:['leopard'],flags:{'p_observatory_shutter':1},wanted:TRACK10},
  {label:'missing Hook with raw forged flag',room:TRACK10,saveId:BACK,visited:all,abilities:historic.filter(a=>a!=='hook'),bosses:oldBosses,flags:{...oldFlags,[HOOK]:1},wanted:BACK},
  {label:'missing Leopard with raw string',room:TRACK10,saveId:BACK,visited:all,abilities:historic,bosses:oldBosses.filter(b=>b!=='leopard'),flags:{...oldFlags,[BOSS]:'1' as unknown as number},wanted:BACK},
  {label:'missing actual tenth visit',room:TRACK10,saveId:TRACK9,visited:root,abilities:historic,bosses:oldBosses,flags:oldFlags,wanted:TRACK9},
  {label:'skipped ninth actual visit',room:TRACK10,saveId:TRACK8,visited:[...oldHistory,TRACK,TRACK2,TRACK3,TRACK4,TRACK5,TRACK6,TRACK7,TRACK8,TRACK10],abilities:historic,bosses:oldBosses,flags:oldFlags,wanted:TRACK8},
  {label:'naked cyclic addresses',room:TRACK10,saveId:TRACK10,visited:[TRACK8,TRACK9,TRACK10],abilities:['hook'] as typeof historic,bosses:['leopard'],flags:{},wanted:null},
 ] as const;
 for(const c of cases){
  const ctx=await browser.newContext({baseURL,serviceWorkers:'block',viewport:{width:960,height:540}});
  try{
   const page=await ctx.newPage();await watchNetWrites(page);
   const extra={room:c.room,saveId:c.saveId,visited:[...c.visited],abilities:[...c.abilities],bosses:[...c.bosses],flags:c.flags};
   const j=c.room===TRACK9?await oldTrackNine(page,extra):await oldTrackTen(page,extra),s=await trackTenRead(page);
   expect(s,c.label).toMatchObject(safeTrack);
   if(c.wanted)expect(s.room,c.label).toBe(c.wanted);else expect(s.room,c.label).not.toBe(TRACK10);
   if(c.wanted){
    const stable=await netRaw(page);await j.boot();expect(await trackTenRead(page),c.label).toMatchObject({room:c.wanted,...safeTrack});
    expect(await netWrites(page),c.label).toBe(0);expect(await netRaw(page),c.label).toBe(stable);
   }
  }finally{await ctx.close();}
 }
});




const FACES={nine:[13,0,4,1],ten:[43,50,4,1],future:[13,0,4,1]} as const;
for(const missing of ['hook','leopard'] as const)test('201: actual wind roof and snow bottom reject missing '+missing+' independently even raw forged proof, dry physical gates and safe reopen',async({page},info)=>{
 await watchNetWrites(page);const j=await lawfulTrackNine(page),raw=await netRaw(page),writes=await netWrites(page);
 await nineToTenRoof(j);await revokeTrackProof(page,missing);await j.drive([],8);
 await j.drive([J],65);await j.drive([],12);const cold=await trackTenRead(page,[FACES.nine],true);
 expect(cold).toMatchObject({room:TRACK9,f:3,...safeTrack,preview:null});expect(cold.tiles).toEqual([rawOpen(FACES.nine)]);expect(cold.gates).toContainEqual(trackGate(FACES.nine,true));
 await captureTrack(j,info,'201-actual-cold-old-wind-roof-'+missing);
 await restoreTrackProof(page,missing);await j.drive([],45);await nineToTen(j);
 await revokeTrackProof(page,missing);await j.drive([],8);await j.drive([D,J],40);await j.drive([],12);
 const reverse=await trackTenRead(page,[FACES.ten],true);
 expect(reverse).toMatchObject({room:TRACK10,f:50,...safeTrack,preview:null});expect(reverse.tiles).toEqual([rawOpen(FACES.ten)]);expect(reverse.gates).toContainEqual(trackGate(FACES.ten,true));
 if(missing==='hook'){expect(reverse.abilities).not.toContain('hook');expect(reverse.flags[HOOK]).toBe(1);}
 else{expect(reverse.bosses).not.toContain('leopard');expect(reverse.flags[BOSS]).toBe('1');}
 await captureTrack(j,info,'201-actual-cold-snow-bottom-'+missing);
 await riseTrack(j,TRACK10,49);await restoreTrackProof(page,missing);await j.drive([],45);await tenToNine(j);await nineRoofReturn(j);
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

test('201: actual lawful old wind shaft without lee proof and reciprocal Hook-only snow room, rope roof remains physically closed before receipt',async({page},info)=>{
 await watchNetWrites(page);const j=await lawfulTrackNine(page),raw=await netRaw(page),writes=await netWrites(page);
 await nineToTenRoof(j);expect(await trackNineRead(page)).toMatchObject({room:TRACK9,f:3,...safeTrack,actor:nineInitial});
 await captureTrack(j,info,'201-actual-old-wind-roof-collar');
 await nineToTen(j);const entered=await trackTenRead(page,[FACES.ten,FACES.future],true);
 expect(entered).toMatchObject({room:TRACK10,f:49,...safeTrack,abilities:['hook'],shape:'110/010/011',stops:0,futureMarkers:0,futureMarkerEntities:1});
 expect(entered.tiles).toEqual([rawOpen(FACES.ten),rawOpen(FACES.future)]);expect(entered.gates).toContainEqual(ropeGate(FACES.future,true));expect(entered.gates).toContainEqual(trackGate(FACES.ten,false));expect(entered.visits).not.toContain(ROPE);expect(entered.flags[SNOW]).toBeUndefined();
 await captureTrack(j,info,'201-actual-first-snow-arrival');
 await tenControl(j);expect(await trackTenRead(page)).toMatchObject({actor:snowInitial,f:45});await j.drive([U],1);expect((await trackTenRead(page)).actor).toMatchObject(snowInitial);await tenBottom(j);
 await tenToNine(j);expect(await trackNineRead(page)).toMatchObject({room:TRACK9,f:3,...safeTrack,actor:nineInitial});
 await nineRoofReturn(j);expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

test('201: genuine rising and descending body overlap holds both strict vertical gates without pinching, retreat closes and true reopen',async({page},info)=>{
 await watchNetWrites(page);const j=await lawfulTrackNine(page),raw=await netRaw(page),writes=await netWrites(page);
 await nineToTenRoof(j);await page.keyboard.down(J);
 try{
  let s=await trackTenRead(page);
  for(let t=0;t<45&&!s.gates.some(g=>g.x===13&&g.y===0&&g.overlaps);t++){await j.drive([],1);s=await trackTenRead(page);}
  expect(s).toMatchObject({room:TRACK9,hp:5,clip:false,deaths:0});expect(s.gates).toContainEqual(expect.objectContaining({x:13,y:0,overlaps:true,closed:false,allowed:true}));
  await revokeTrackProof(page,'hook');await j.drive([],1);
  const held=await trackTenRead(page);expect(held).toMatchObject({room:TRACK9,hp:5,clip:false,deaths:0});
  expect(held.gates).toContainEqual(expect.objectContaining({x:13,y:0,overlaps:true,closed:false,allowed:false}));
 }finally{await page.keyboard.up(J);}
 await untilTen(j,[],s=>s.room===TRACK9&&s.ground&&s.f===3,120);await j.drive([],8);
 const cold=await trackTenRead(page,[],true);expect(cold.gates).toContainEqual(trackGate(FACES.nine,true));expect(cold.preview).toBeNull();
 await restoreTrackProof(page,'hook');await j.drive([],45);await nineToTen(j);
 await page.keyboard.down(D);await page.keyboard.down(J);
 try{
  let s=await trackTenRead(page);
  for(let t=0;t<45&&!(s.room===TRACK10&&s.f>50&&s.y<51&&s.gates.some(g=>g.x===43&&g.y===50&&g.overlaps));t++){await j.drive([],1);s=await trackTenRead(page);}
  expect(s).toMatchObject({room:TRACK10,hp:5,clip:false,deaths:0});expect(s.gates).toContainEqual(expect.objectContaining({x:43,y:50,overlaps:true,closed:false,allowed:true}));
  await revokeTrackProof(page,'leopard');await j.drive([],1);
  const held=await trackTenRead(page);expect(held).toMatchObject({room:TRACK10,hp:5,clip:false,deaths:0});
  expect(held.gates).toContainEqual(expect.objectContaining({x:43,y:50,overlaps:true,closed:false,allowed:false}));
  await captureTrack(j,info,'201-actual-descending-overlap');
  await restoreTrackProof(page,'leopard');await untilTen(j,[],s=>s.room===TRACK9,100);
 }finally{await page.keyboard.up(D);await page.keyboard.up(J);}
 await j.drive([],40);await j.stand(TRACK9,3);await nineRoofReturn(j);
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

async function snowSeries(j:TrackNative,h:Stroke,info:TestInfo,prefix:string,misses:boolean){
 const page=j.page,witness=(name:string)=>captureTrack(j,info,'201-'+prefix+'-'+name);
 await sixFine(j,35.5,45,h);await snowArm(j,h);
 if(misses){
  await snowPogo(j,h,5);await untilTen(j,[R],s=>s.ground&&s.f===49,110,h,1);
  expect((await trackTenRead(page)).actor).toMatchObject({phase:'miss',completedBands:0});
  await witness('actual-first-catch');
  await sixFine(j,40.5,49,h);await sixHop(j,40.5,47,h);await h([],2);
  await untilTen(j,[J],s=>s.f<=44.95,45,h,1);await untilTen(j,[L,J],s=>s.x<=37.5,60,h,1);await h([],2);await untilTen(j,[],s=>s.ground&&s.f===45,90,h,1);
  await sixFine(j,35.5,45,h);await snowArm(j,h);
 }
 await snowPogo(j,h);await witness('actual-pogo');
 await untilTen(j,[R],s=>s.ground&&s.f===42&&s.vy>=0,110,h,1);await sixFine(j,48.5,42,h);
 expect((await trackTenRead(page)).actor).toMatchObject({phase:'band1',completedBands:1});await witness('actual-band-one');
 await snowFirst(j,h);await witness('actual-first-native-pop');
 if(misses){
  await h([R],8);expect((await trackTenRead(page)).aim).toBeNull();await h([R,C],1);
  await untilTen(j,[R],s=>s.ground&&s.f===49,140,h,1);
  expect((await trackTenRead(page)).actor).toMatchObject({phase:'miss',completedBands:1});await witness('actual-ring-catch');
  await sixFine(j,50.5,49,h);await sixHop(j,50.5,46,h);await sixHop(j,50.5,44,h);await h([],2);
  await untilTen(j,[J],s=>s.f<=41.95,45,h,1);await untilTen(j,[L,J],s=>s.x<=48.5,60,h,1);await h([],2);await untilTen(j,[],s=>s.ground&&s.f===42,90,h,1);
  await sixFine(j,48.5,42,h);await h([U],1);await h([],2);expect((await trackTenRead(page)).actor).toMatchObject({phase:'band1',completedBands:1});await snowFirst(j,h);
 }
 await snowSecond(j,h);await witness('actual-second-native-pop');
 await untilTen(j,[R],s=>s.ground&&s.f===43&&s.vy>=0,110,h,1);await sixFine(j,67.5,43,h);
 expect((await trackTenRead(page)).actor).toMatchObject({phase:'band2',completedBands:2});await witness('actual-band-two');
 {
  await snowDouble(j,h,misses?8:35);let s=await untilTen(j,[R,J],s=>s.ground&&s.f>=44&&s.vy>=0,130,h,1);
  expect(s.actor).toMatchObject({phase:'miss',completedBands:2});await witness(misses?'actual-premature-double-catch':'actual-late-double-catch');
  if(s.f===44&&s.x>75.7)s=await untilTen(j,[L],s=>s.ground&&s.f>=46,100,h,1);
  if(s.f===49){await sixFine(j,74.5,49,h);await sixHop(j,74.5,46,h);s=await trackTenRead(page);}
  if(s.f===46)await sixHop(j,74.5,44,h);
  await sixFine(j,73.5,44,h);await h([],2);await untilTen(j,[J],s=>s.f<=42.95,45,h,1);
  await untilTen(j,[L,J],s=>s.x<=71.5,60,h,1);await h([],2);await untilTen(j,[],s=>s.ground&&s.f===43,90,h,1);
  await sixFine(j,70.5,43,h);await h([U],1);await h([],2);expect((await trackTenRead(page)).actor).toMatchObject({phase:'band2',completedBands:2});
  await sixFine(j,67.5,43,h);
 }
 await snowDouble(j,h);await witness('actual-clear-delayed-double');
 await untilTen(j,[R,J],s=>s.ground&&s.f===37&&s.vy>=0,120,h,1);await sixFine(j,82.5,37,h);
 expect(await trackTenRead(page)).toMatchObject({actor:{phase:'ready',completedBands:3,firstReleased:true,secondReleased:true,secondWitness:true,released:false},snowPattern:false});
 await witness('actual-ready-rope');await h([],3);
}

async function snowPersist(j:TrackNative,h:Stroke,info:TestInfo,prefix:string){
 const page=j.page,before=await snowSlot(page),writes=await netWrites(page);
 expect(before).toMatchObject({slot:0,disposable:false});expect(before.save.flags[SNOW]).toBeUndefined();
 await h([U],1);await h([],1);
 const after=await snowSlot(page),state=await trackTenRead(page);
 expect(await netWrites(page)).toBe(writes+1);
 expect(after.json!.time).toBe(before.save.time+1);
 expect(after.json).toEqual({...before.save,time:after.json!.time,flags:{...before.save.flags,[SNOW]:1}});
 expect(after.other).toEqual(before.other);expect(state).toMatchObject({snowPattern:true,actor:{phase:'released',completedBands:3,released:true}});
 expect(state.flags[SNOW]).toBe(1);expect(state.tiles).toEqual([]);
 console.log('Actual immediate durable slot',JSON.stringify({oldTime:before.save.time,newTime:after.json!.time,oldCheckpoint:before.save.saveId,afterCheckpoint:after.json!.saveId,slot:after.slot,receipt:after.json!.flags[SNOW],writes:await netWrites(page)-writes,coins:after.json!.coins}));
 expect((await observedScarf(page)).some(c=>c.pattern===true)).toBe(true);
 await captureTrack(j,info,'201-'+prefix+'-actual-released-rope');
 await h([U],30);await h([],2);await h([U],1);await h([],2);
 expect(await netWrites(page)).toBe(writes+1);expect(await netRaw(page)).toBe(after.raw);
 const open=await trackTenRead(page,[FACES.future],true);expect(open.tiles).toEqual([rawOpen(FACES.future)]);expect(open.gates).toContainEqual(ropeGate(FACES.future,false));expect(open.futureMarkerEntities).toBe(1);expect(open.futureMarkers).toBe(1);
 return after;
}

test('201: full actual keyboard snow trial with authentic three local catch retries, immediate ordinary single durable write and reload old checkpoint',async({page},info)=>{
 test.setTimeout(600_000);
 await watchNetWrites(page);const j=await lawfulTrackNine(page,true);
 await nineToTenRoof(j);await nineToTen(j);await tenControl(j);const h=continuousTrackKeys(j);
 await snowSeries(j,h,info,'keyboard',true);const after=await snowPersist(j,h,info,'keyboard');
 // No transition, death, or new checkpoint is needed before this actual reload.
 expect(after.json?.room).toBe(TRACK9);expect(after.json?.saveId).toBe(TRACK9);
 await j.boot();expect(await trackTenRead(page)).toMatchObject({room:TRACK9,snowPattern:true,...safeTrack});
 expect(await netRaw(page)).toBe(after.raw);expect(await netWrites(page)).toBe(0);
 await nineToTenRoof(j);await nineToTen(j);await tenControl(j);
 expect(await trackTenRead(page)).toMatchObject({room:TRACK10,snowPattern:true,flags:{[SNOW]:1}});
 await captureTrack(j,info,'201-actual-reloaded-scarf-and-room');
 await directHigh(j,h);await h([U],1);await h([],3);
 expect(await trackTenRead(page)).toMatchObject({snowPattern:true,actor:snowInitial,flags:{[SNOW]:1}});
 await captureTrack(j,info,'201-actual-reloaded-released-rope');expect(await netRaw(page)).toBe(after.raw);expect(await netWrites(page)).toBe(0);
});

test('201: trusted rotated touch native Pogo two ring pops delayed Double and real local rope writes ordinary slot once',async({browser,baseURL},info)=>{
 test.setTimeout(480_000);
 const ctx=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 try{
  const page=await ctx.newPage();await auditTouches(page);await watchNetWrites(page);const j=await lawfulTrackNine(page,true),touch=new FannTouch(page,await ctx.newCDPSession(page));
  await nineToTenRoof(j);await nineToTen(j);await tenControl(j);
  const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit),baseline=await audit();let held=0;
  const stroke:Stroke=async(keys,n)=>{
   const x=keys.includes(L)?-42:keys.includes(R)?42:0,y=keys.includes(U)?-42:keys.includes(D)?42:0;
   const bits=(x<0?BIT.left:x>0?BIT.right:0)|(y<0?BIT.up:y>0?BIT.down:0)|(keys.includes(J)?BIT.jump:0)|(keys.includes('KeyX')?BIT.attack:0)|(keys.includes(C)?BIT.dash:0);
   if(bits!==held){if(held)await touch.releaseAtNextFrame();await page.waitForFunction(()=>(window as unknown as FannWindow).__game.input.touchMask===0);
    if(x||y)await touch.stick(x,y);if(keys.includes(J))await touch.button('jump');if(keys.includes('KeyX'))await touch.button('attack',3);
    if(keys.includes(C))await touch.button('dash',4);if(bits)await touch.mask(bits);held=bits;}
   await j.drive([],n);
  };
  await snowSeries(j,stroke,info,'portrait',false);await snowPersist(j,stroke,info,'portrait');await stroke([],3);
  expect(await audit()).toMatchObject({keyboard:baseline.keyboard,synthetic:0,maxActive:2});
  expect(await page.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);
 }finally{await ctx.close();}
});

async function observedScarf(page:import('@playwright/test').Page){
 return page.evaluate(()=>{
  const g=(window as unknown as FannWindow).__game,p=g.scene as Play,original=p.scarf.render;
  const calls:Array<{color:string,pattern:boolean|undefined}>=[];p.scarf.render=function(...args:Parameters<typeof original>){
   calls.push({color:args[6],pattern:args[10]});return original.apply(this,args);
  };
  try{g.render(1);}finally{p.scarf.render=original;}
  return calls;
 });
}

test('201: strict scarf and rope imported numeric1 only, malformed and fresh NG+ without receipt stays cold',async({browser,baseURL})=>{
 for(const value of [undefined,0,2,-1,true,'1',1]){
  const ctx=await browser.newContext({baseURL,serviceWorkers:'block',viewport:{width:960,height:540}});
  try{
   const page=await ctx.newPage();await watchNetWrites(page);
   const flags={...oldFlags,...(value===undefined?{}:{[SNOW]:value as number})};
   await oldTrackTen(page,{flags,ngPlus:value===undefined?1:0});
   const s=await trackTenRead(page,[FACES.future]);
   expect(s).toMatchObject({room:TRACK10,snowPattern:value===1,...safeTrack});
   expect(s.tiles).toEqual([rawOpen(FACES.future)]);expect(s.gates).toContainEqual(ropeGate(FACES.future,value!==1));expect(s.futureMarkerEntities).toBe(1);expect(s.futureMarkers).toBe(value===1?1:0);expect(s.actor).toMatchObject(snowInitial);
   const calls=await observedScarf(page);expect(calls.length).toBeGreaterThan(0);expect(calls.every(c=>c.pattern===(value===1&&c.color!=='#ffffff'))).toBe(true);
  }finally{await ctx.close();}
 }
});

async function directHigh(j:TrackNative,h:Stroke){
 await untilTen(j,[R],s=>s.ground&&s.f===47,120,h,1);await sixFine(j,40.5,47,h);
 await h([D,J],1);await h([],2);await untilTen(j,[],s=>s.ground&&s.f===49,100,h,1);
 await untilTen(j,[R],s=>s.x>=74.5,350,h,1);await sixFine(j,74.5,49,h);await sixHop(j,74.5,46,h);await sixHop(j,74.5,44,h);
 await sixFine(j,73.5,44,h);await h([],2);await untilTen(j,[J],s=>s.f<=42.95,45,h,1);await untilTen(j,[L,J],s=>s.x<=71.5,60,h,1);
 await h([],2);await untilTen(j,[],s=>s.ground&&s.f===43,90,h,1);await sixFine(j,67.5,43,h);
 await snowDouble(j,h);await untilTen(j,[R,J],s=>s.ground&&s.f===37&&s.vy>=0,120,h,1);await sixFine(j,82.5,37,h);

}
test('201: direct actual third-band delayed Double from the maintenance catch without previous bands cannot release or write',async({page},info)=>{
 await watchNetWrites(page);const j=await lawfulTrackNine(page,true),raw=await netRaw(page),writes=await netWrites(page);
 await nineToTenRoof(j);await nineToTen(j);await tenControl(j);const h=continuousTrackKeys(j);
 await directHigh(j,h);
 await h([U],1);await h([],3);
 expect(await trackTenRead(page)).toMatchObject({actor:snowInitial,snowPattern:false,...safeTrack});
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
 await captureTrack(j,info,'201-actual-unearned-direct-high-rope');
});
