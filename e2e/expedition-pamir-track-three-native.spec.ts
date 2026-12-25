import {expect,test,type TestInfo} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {BOSS,HOOK,oldBosses,historic,oldHistory,oldFlags,safeTrack,netRaw,netWrites,watchNetWrites,trackGate,rawOpen,revokeTrackProof,restoreTrackProof,captureTrack,riseTrack,dropTrack,freshTrack,continuousTrackKeys,type TrackNative,type Stroke} from './fixtures/pamir-track-native';
import {oldTrackTwo,trackTwoRead} from './fixtures/pamir-track-two-native';
import {BACK,TRACK,TRACK2,TRACK3,TRACK4,BEACON,D,J,R,L,U,oldTrackThree,trackThreeRead,lawfulTrackTwo,twoApproachRoof,twoToThree,threeToControl,threeToHatch,threeToTwo,twoRoofToOldStart,threeInitial,threeInventory,untilThree,threeFine,startGlove,wallSwap,iceDash,gloveCatchReturn} from './fixtures/pamir-track-three-native';
test.use({serviceWorkers:'block'});test.setTimeout(240_000);

test('194: old Track Two independent Continue, Track Three requires actual visited chain and Hook plus canonical Leopard from either historical root',async({browser,baseURL})=>{
 const root=[...oldHistory,TRACK,TRACK2],all=[...root,TRACK3];
 const cases=[
  {label:'old Track Two no third visit',room:TRACK2,saveId:TRACK2,visited:root,abilities:historic,bosses:oldBosses,flags:oldFlags,wanted:TRACK2},
  {label:'rooted Track Three old Bowl',room:TRACK3,saveId:TRACK3,visited:all,abilities:historic,bosses:oldBosses,flags:oldFlags,wanted:TRACK3},
  {label:'historical numeric Leopard',room:TRACK3,saveId:TRACK3,visited:all,abilities:historic,bosses:oldBosses.filter(b=>b!=='leopard'),flags:{...oldFlags,[BOSS]:1},wanted:TRACK3},
  {label:'historical true Leopard',room:TRACK3,saveId:TRACK3,visited:all,abilities:historic,bosses:oldBosses.filter(b=>b!=='leopard'),flags:{...oldFlags,[BOSS]:true as unknown as number},wanted:TRACK3},
  {label:'old independent Beacon route',room:TRACK3,saveId:TRACK3,visited:[BEACON,BACK,TRACK,TRACK2,TRACK3],abilities:['hook'] as typeof historic,bosses:['leopard'],flags:{'p_observatory_shutter':1},wanted:TRACK3},
  {label:'missing Hook but raw fake',room:TRACK3,saveId:BACK,visited:all,abilities:historic.filter(a=>a!=='hook'),bosses:oldBosses,flags:{...oldFlags,[HOOK]:1},wanted:BACK},
  {label:'missing Leopard but raw string',room:TRACK3,saveId:BACK,visited:all,abilities:historic,bosses:oldBosses.filter(b=>b!=='leopard'),flags:{...oldFlags,[BOSS]:'1' as unknown as number},wanted:BACK},
  {label:'no actual third visit',room:TRACK3,saveId:TRACK2,visited:root,abilities:historic,bosses:oldBosses,flags:oldFlags,wanted:TRACK2},
  {label:'skipped second visit',room:TRACK3,saveId:TRACK,visited:[...oldHistory,TRACK,TRACK3],abilities:historic,bosses:oldBosses,flags:oldFlags,wanted:TRACK},
  {label:'naked cyclic addresses',room:TRACK3,saveId:TRACK3,visited:[TRACK,TRACK2,TRACK3],abilities:['hook'] as typeof historic,bosses:['leopard'],flags:{},wanted:null},
 ] as const;
 for(const c of cases){
  const ctx=await browser.newContext({baseURL,serviceWorkers:'block',viewport:{width:960,height:540}});
  try{
   const page=await ctx.newPage();await watchNetWrites(page);
   const extra={room:c.room,saveId:c.saveId,visited:[...c.visited],abilities:[...c.abilities],bosses:[...c.bosses],flags:c.flags};
   const j=c.room===TRACK2?await oldTrackTwo(page,extra):await oldTrackThree(page,extra),s=await trackThreeRead(page);
   expect(s,c.label).toMatchObject(safeTrack);
   if(c.wanted)expect(s.room,c.label).toBe(c.wanted);else expect(s.room,c.label).not.toBe(TRACK3);
   if(c.wanted){
    const stable=await netRaw(page);await j.boot();expect(await trackThreeRead(page),c.label).toMatchObject({room:c.wanted,...safeTrack});
    expect(await netWrites(page),c.label).toBe(0);expect(await netRaw(page),c.label).toBe(stable);
   }
  }finally{await ctx.close();}
 }
});

const FACES={two:[73,0,4,1],three:[43,33,4,1],four:[133,33,4,1]} as const;

for(const missing of ['hook','leopard'] as const)test('194: actual vertical gust roof and mitten bottom independently reject counterfeit '+missing+' with dry recovery',async({page},info)=>{
 await watchNetWrites(page);const j=await lawfulTrackTwo(page),raw=await netRaw(page),writes=await netWrites(page);
 await twoApproachRoof(j);await revokeTrackProof(page,missing);await j.drive([],8);
 await j.drive([J],65);await j.drive([],12);
 const cold=await trackThreeRead(page,[FACES.two],true);
 expect(cold).toMatchObject({room:TRACK2,f:3,...safeTrack,preview:null});
 expect(cold.tiles).toEqual([rawOpen(FACES.two)]);expect(cold.gates).toContainEqual(trackGate(FACES.two,true));
 await captureTrack(j,info,'194-actual-cold-old-gust-roof-'+missing);
 await restoreTrackProof(page,missing);await j.drive([],45);await twoToThree(j);
 await threeToControl(j);await threeToHatch(j);
 await revokeTrackProof(page,missing);await j.drive([],8);
 await j.drive([D,J],40);await j.drive([],12);
 const other=await trackThreeRead(page,[FACES.three],true);
 expect(other).toMatchObject({room:TRACK3,f:33,...safeTrack,preview:null,actor:threeInitial});
 expect(other.tiles).toEqual([rawOpen(FACES.three)]);expect(other.gates).toContainEqual(trackGate(FACES.three,true));
 if(missing==='hook'){expect(other.abilities).not.toContain('hook');expect(other.flags[HOOK]).toBe(1);}
 else{expect(other.bosses).not.toContain('leopard');expect(other.flags[BOSS]).toBe('1');}
 await captureTrack(j,info,'194-actual-cold-mitten-hatch-'+missing);
 await riseTrack(j,TRACK3,30);
 await restoreTrackProof(page,missing);await j.drive([],45);await dropTrack(j,TRACK3,32);await threeToTwo(j);await twoRoofToOldStart(j);
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

test('194: Hook-only actual old rooted gust room, no sail receipt required and no Wall/Dash travel requirement; physical reciprocal dry route reset, new strict Track Four bottom and future exits sealed',async({page},info)=>{
 await watchNetWrites(page);const j=await lawfulTrackTwo(page,true),raw=await netRaw(page),writes=await netWrites(page);
 const old=await trackThreeRead(page);await twoApproachRoof(j);
 expect(await trackTwoRead(page)).toMatchObject({room:TRACK2,f:3,...safeTrack,actor:{phase:'idle',folded:false}});
 await captureTrack(j,info,'194-actual-old-gust-roof-collar');
 await twoToThree(j);const entered=await trackThreeRead(page,[FACES.three,FACES.four],true);
 expect(entered).toMatchObject({room:TRACK3,f:30,...safeTrack,shape:'11111/11001',abilities:['hook'],actor:threeInitial,stops:0,futureMarkers:0});
 expect(entered.tiles).toEqual([rawOpen(FACES.three),rawOpen(FACES.four)]);expect(entered.gates).toContainEqual(trackGate(FACES.three,false));expect(entered.gates).toContainEqual(trackGate(FACES.four,false));
 expect(entered.visits).not.toContain(TRACK4);
 await captureTrack(j,info,'194-actual-first-mitten-arrival');
 await threeToControl(j);await freshTrack(j,[U],1,6);
 const denied=await trackThreeRead(page);expect(denied.actor).toMatchObject(threeInitial);expect(denied.toast).toContain('Wall Grip and Dash');
 await captureTrack(j,info,'194-hook-only-control-optional-denial');
 await threeToHatch(j);await threeToTwo(j);
 expect(await trackTwoRead(page)).toMatchObject({room:TRACK2,f:3,...safeTrack,actor:{phase:'idle',folded:false}});
 await twoRoofToOldStart(j);
 expect(await trackThreeRead(page)).toMatchObject({room:TRACK2,f:28,...safeTrack});
 expect(threeInventory(await trackThreeRead(page))).toEqual(threeInventory(old));
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

test('194: actual roof-body overlap holds strict shutter until clear without clipping; no forged crossing and genuine reopen',async({page},info)=>{
 await watchNetWrites(page);const j=await lawfulTrackTwo(page),raw=await netRaw(page),writes=await netWrites(page);
 await twoApproachRoof(j);
 await page.keyboard.down(J);
 try{
  let s=await trackThreeRead(page);
  for(let t=0;t<40&&!s.gates.some(g=>g.x===73&&g.y===0&&g.overlaps);t++){await j.drive([],1);s=await trackThreeRead(page);}
  expect(s).toMatchObject({room:TRACK2,hp:5,clip:false,deaths:0});
  expect(s.gates).toContainEqual(expect.objectContaining({x:73,y:0,overlaps:true,closed:false,allowed:true}));
  await revokeTrackProof(page,'hook');await j.drive([],1);
  const held=await trackThreeRead(page);expect(held).toMatchObject({room:TRACK2,hp:5,clip:false,deaths:0});
  expect(held.gates).toContainEqual(expect.objectContaining({x:73,y:0,overlaps:true,closed:false,allowed:false}));
 }finally{await page.keyboard.up(J);}
 await untilThree(j,[],s=>s.room===TRACK2&&s.ground&&s.f===3,120);await j.drive([],8);
 const cleared=await trackThreeRead(page,[],true);expect(cleared.gates).toContainEqual(trackGate(FACES.two,true));expect(cleared.preview).toBeNull();
 await captureTrack(j,info,'194-roof-true-body-clear-shutter-closed');
 await restoreTrackProof(page,'hook');await j.drive([],45);await twoToThree(j);await threeToControl(j);await threeToHatch(j);
 // Real bottom overlap: opposite direction, revoke canonical Leopard during a true drop.
 await page.keyboard.down(D);await page.keyboard.down(J);
 try{
  let s=await trackThreeRead(page);
  for(let t=0;t<45&&!(s.room===TRACK3&&s.f>33&&s.y<34&&s.gates.some(g=>g.x===43&&g.y===33&&g.overlaps));t++){await j.drive([],1);s=await trackThreeRead(page);}
  expect(s).toMatchObject({room:TRACK3,hp:5,clip:false,deaths:0});
  expect(s.gates).toContainEqual(expect.objectContaining({x:43,y:33,overlaps:true,closed:false,allowed:true}));
  await revokeTrackProof(page,'leopard');await j.drive([],1);
  const held=await trackThreeRead(page);expect(held).toMatchObject({room:TRACK3,hp:5,clip:false,deaths:0});
  expect(held.gates).toContainEqual(expect.objectContaining({x:43,y:33,overlaps:true,closed:false,allowed:false}));
  await captureTrack(j,info,'194-actual-bottom-body-overlap-no-pinch');
  await restoreTrackProof(page,'leopard');
  await untilThree(j,[],q=>q.room===TRACK2,100);
 }finally{await page.keyboard.up(D);await page.keyboard.up(J);}
 await j.drive([],25);await j.stand(TRACK2,3);await twoRoofToOldStart(j);
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

async function gloveTrial(j:TrackNative,info:TestInfo,stroke:Stroke,tag:string){
 const page=j.page,old=await trackThreeRead(page);
 for(const delay of [0,45,25]){
  const ready=await startGlove(j,stroke);expect(ready.actor).toMatchObject({phase:'armed',wallJumps:0,earned:false});
  await wallSwap(j,stroke,n=>captureTrack(j,info,'194-'+tag+'-'+delay+'-'+n));
  const result=await iceDash(j,delay,stroke,n=>captureTrack(j,info,'194-'+tag+'-'+delay+'-'+n));
  if(delay!==25){
   expect(result.land).toMatchObject({room:TRACK3,f:15,...safeTrack,actor:{phase:'miss',earned:false,wallJumps:2}});
   await captureTrack(j,info,'194-'+tag+'-physical-net-miss-'+delay);
   await gloveCatchReturn(j,stroke);await captureTrack(j,info,'194-'+tag+'-actual-short-retry-'+delay);
  }else{
   expect(result.land).toMatchObject({room:TRACK3,f:8,...safeTrack,actor:{phase:'earned',contactSides:[1,-1],wallJumps:2,iceWitness:true,iceLaunch:true,dashWitness:true,earned:true}});
   expect(result.land.actor!.dashDistance).toBeGreaterThanOrEqual(32);
   await captureTrack(j,info,'194-'+tag+'-actual-earned-glove-on-dry-landing');
  }
 }
 await threeFine(j,90.3,8,stroke);await stroke([],4);
 await captureTrack(j,info,'194-'+tag+'-embroidered-earned-glove-side-view');
 await threeFine(j,91.5,8,stroke);await stroke([],3);await stroke([U],1);await stroke([],5);
 const read=await trackThreeRead(page);expect(read.toast).toContain('promise not to leave someone alone');
 expect(read.actor).toMatchObject({earned:true,wallJumps:2,phase:'earned'});
 await captureTrack(j,info,'194-'+tag+'-glove-note-read');
 expect(threeInventory(read)).toEqual(threeInventory(old));
}

test('194: real keyboard opposing wall contacts, early and late Dash misses into actual safe catch, precise native Dash earns glove and no durable reward',async({page},info)=>{
 await watchNetWrites(page);const j=await lawfulTrackTwo(page,false,true),raw=await netRaw(page),writes=await netWrites(page);
 await twoApproachRoof(j);await twoToThree(j);await threeToControl(j);
 const h=continuousTrackKeys(j);await gloveTrial(j,info,h,'actual');
 await h([],2);await untilThree(j,[L],s=>s.x<=85.5,150,h,1);await h([],2);await untilThree(j,[],s=>s.room===TRACK3&&s.f===15&&s.ground,140,h);
 await h([],3);await untilThree(j,[L],s=>s.x<=67.5,200,h,1);await h([],8);
 await threeToHatch(j);await threeToTwo(j);await twoRoofToOldStart(j);await twoApproachRoof(j);await twoToThree(j);
 expect(await trackThreeRead(page)).toMatchObject({room:TRACK3,f:30,...safeTrack,actor:threeInitial});
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

test('194: trusted rotated touch real two wall jumps and early/late safe retries, actual directional dash with jump held and embroidered glove read',async({browser,baseURL},info)=>{
 const ctx=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 try{
  const page=await ctx.newPage();await auditTouches(page);await watchNetWrites(page);
  const j=await lawfulTrackTwo(page,false,true),raw=await netRaw(page),writes=await netWrites(page),touch=new FannTouch(page,await ctx.newCDPSession(page));
  const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
  await twoApproachRoof(j);const before=await audit();let held=0;
  const stroke:Stroke=async(keys,n)=>{
   const x=keys.includes(L)?-42:keys.includes(R)?42:0,y=keys.includes(U)?-42:keys.includes(D)?42:0;
   const bits=(x<0?BIT.left:x>0?BIT.right:0)|(y<0?BIT.up:y>0?BIT.down:0)|(keys.includes(J)?BIT.jump:0)|(keys.includes('KeyC')?BIT.dash:0);
   if(bits!==held){
    if(held)await touch.releaseAtNextFrame();await page.waitForFunction(()=> (window as unknown as FannWindow).__game.input.touchMask===0);
    if(x||y)await touch.stick(x,y);if(keys.includes(J))await touch.button('jump');if(keys.includes('KeyC'))await touch.button('dash',3);
    if(bits)await touch.mask(bits);held=bits;
   }
   await j.drive([],n);
  };
  await twoToThree(j,stroke);expect(await audit()).toMatchObject({keyboard:before.keyboard,synthetic:0});
  await threeToControl(j);const base=await audit();
  await gloveTrial(j,info,stroke,'portrait');await stroke([],4);
  expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:3});
  expect(await page.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);
  expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
 }finally{await ctx.close();}
});
