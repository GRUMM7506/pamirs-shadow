import { quietPassages } from './quiet-passages';
import {installPureObservers} from './fixtures/preview-source-observers';
import {expect,test} from '@playwright/test';
import type {AdjacentCells} from '../src/gfx/adjacent-cells';
import type {Play} from '../src/game/play';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {BOSS,HOOK,oldBosses,historic,oldHistory,oldFlags,oldTrack,trackRead,trackInitial,safeTrack,netRaw,netWrites,watchNetWrites,ropeGate,rawOpen,revokeTrackProof,restoreTrackProof,captureTrack,dryTrackWalk,hopToward,riseTrack,continuousTrackKeys,type Stroke,type TrackNative} from './fixtures/pamir-track-native';
import {lawfulTrackNine,oldTrackTen,trackTenRead,nineToTenRoof,nineToTen,tenControl,snowSlot,untilTen} from './fixtures/pamir-track-ten-native';
import {TRACK,TRACK9,TRACK10,ROPE,BACK,BEACON,D,J,R,L,U,SNOW,oldRope,trailVisits,snowEarnedFlags,ropeFaces as F,snowProof,snowPerchToControl,snowControlToRoof,throughRopeRoof,throughRopeBottom,ropeClimb,ropeDescend,oldSledToBottom,sledAtWinch,sledWinchToBottom,snowRoofToVista,snowVistaToRoof} from './fixtures/pamir-rope-native';
quietPassages();
test.use({serviceWorkers:'block'});test.setTimeout(480_000);

test('202: legitimate old independent checkpoints remain valid and Rope requires complete old rooted chain, actual prior visits and exact Snow numeric1',async({browser,baseURL})=>{
 const root=[...oldHistory,...trailVisits],all=[...root,ROPE],beacon=[BEACON,BACK,...trailVisits,ROPE];
 const cases=[
  {label:'independent old sled with no Snow',room:TRACK,saveId:TRACK,visited:[...oldHistory,TRACK],abilities:historic,bosses:oldBosses,flags:oldFlags,wanted:TRACK},
  {label:'independent old snow without receipt',room:TRACK10,saveId:TRACK10,visited:root,abilities:historic,bosses:oldBosses,flags:oldFlags,wanted:TRACK10},
  {label:'valid rooted Rope old Bowl',room:ROPE,saveId:ROPE,visited:all,abilities:historic,bosses:oldBosses,flags:snowEarnedFlags,wanted:ROPE},
  {label:'valid independent Beacon root',room:ROPE,saveId:ROPE,visited:beacon,abilities:['hook'] as typeof historic,bosses:['leopard'],flags:{p_observatory_shutter:1,[SNOW]:1},wanted:ROPE},
  {label:'historical Leopard numeric',room:ROPE,saveId:ROPE,visited:all,abilities:historic,bosses:oldBosses.filter(b=>b!=='leopard'),flags:{...snowEarnedFlags,[BOSS]:1},wanted:ROPE},
  {label:'missing actual Rope visit',room:ROPE,saveId:TRACK10,visited:root,abilities:historic,bosses:oldBosses,flags:snowEarnedFlags,wanted:TRACK10},
  {label:'missing actual Snow room visit',room:ROPE,saveId:TRACK9,visited:[...root.filter(r=>r!==TRACK10),ROPE],abilities:historic,bosses:oldBosses,flags:snowEarnedFlags,wanted:TRACK9},
  {label:'forged Hook only',room:ROPE,saveId:BACK,visited:all,abilities:historic.filter(a=>a!=='hook'),bosses:oldBosses,flags:{...snowEarnedFlags,[HOOK]:1},wanted:BACK},
  {label:'forged Leopard only',room:ROPE,saveId:BACK,visited:all,abilities:historic,bosses:oldBosses.filter(b=>b!=='leopard'),flags:{...snowEarnedFlags,[BOSS]:'1' as unknown as number},wanted:BACK},
  {label:'malformed imported Snow true',room:ROPE,saveId:TRACK10,visited:all,abilities:historic,bosses:oldBosses,flags:{...oldFlags,[SNOW]:true as unknown as number},wanted:TRACK10},
  {label:'malformed imported Snow string',room:ROPE,saveId:TRACK10,visited:all,abilities:historic,bosses:oldBosses,flags:{...oldFlags,[SNOW]:'1' as unknown as number},wanted:TRACK10},
  {label:'naked cyclic Rope proof',room:ROPE,saveId:ROPE,visited:[TRACK,TRACK10,ROPE],abilities:['hook'] as typeof historic,bosses:['leopard'],flags:{[SNOW]:1},wanted:null},
 ] as const;
 for(const c of cases){
  const ctx=await browser.newContext({baseURL,serviceWorkers:'block',viewport:{width:960,height:540}});
  try{
   const page=await ctx.newPage();await watchNetWrites(page);
   const extra={room:c.room,saveId:c.saveId,visited:[...c.visited],abilities:[...c.abilities],bosses:[...c.bosses],flags:c.flags};
   const j=c.room===TRACK?await oldTrack(page,extra):c.room===TRACK10?await oldTrackTen(page,extra):await oldRope(page,extra);
   const s=await trackTenRead(page);
   expect(s,c.label).toMatchObject(safeTrack);
   if(c.wanted)expect(s.room,c.label).toBe(c.wanted);else expect(s.room,c.label).not.toBe(ROPE);
   if(c.wanted){const raw=await netRaw(page);await j.boot();expect(await trackTenRead(page),c.label).toMatchObject({room:c.wanted,...safeTrack});expect(await netRaw(page),c.label).toBe(raw);expect(await netWrites(page),c.label).toBe(0);}
  }finally{await ctx.close();}
 }
});

async function alter(page:import('@playwright/test').Page,missing:'hook'|'leopard'|'snow',warm:boolean){
 if(missing!=='snow')return warm?restoreTrackProof(page,missing):revokeTrackProof(page,missing);
 await page.evaluate(warm=>{const p=(window as unknown as FannWindow).__game.scene as Play;
  p.save.flags['design:snow']=warm?1:'1' as unknown as number;
 },warm);
}
async function checkCold(j:TrackNative,room:string,face:readonly[number,number,number,number],f:number){
 await j.drive([],8);await j.drive(face[1]===0?[J]:[D,J],65);await j.drive([],12);
 const s=await trackTenRead(j.page,[face],true);
 expect(s).toMatchObject({room,f,...safeTrack,preview:null});expect(s.tiles).toEqual([rawOpen(face)]);expect(s.gates).toContainEqual(ropeGate(face,true));return s;
}
for(const missing of ['hook','leopard','snow'] as const)test('202: four real physical reciprocal rope gates deny independent '+missing+' counterfeits and cold preview, real reopen and no write',async({page},info)=>{
 await watchNetWrites(page);const j=await oldTrackTen(page,{flags:snowEarnedFlags}),raw=await netRaw(page),writes=await netWrites(page);
 await tenControl(j);await snowControlToRoof(j);await alter(page,missing,false);
 await checkCold(j,TRACK10,F.snow,3);await captureTrack(j,info,'202-cold-snow-roof-'+missing);
 await alter(page,missing,true);await j.drive([],45);await throughRopeRoof(j,ROPE,48);
 await alter(page,missing,false);await checkCold(j,ROPE,F.lower,50);await captureTrack(j,info,'202-cold-rope-bottom-'+missing);
 await riseTrack(j,ROPE,48);await alter(page,missing,true);await j.drive([],45);await ropeClimb(j);
 await alter(page,missing,false);await checkCold(j,ROPE,F.upper,3);await captureTrack(j,info,'202-cold-rope-roof-'+missing);
 await alter(page,missing,true);await j.drive([],45);await throughRopeRoof(j,TRACK,49);
 await alter(page,missing,false);await checkCold(j,TRACK,F.sled,50);await captureTrack(j,info,'202-cold-sled-bottom-'+missing);
 await riseTrack(j,TRACK,49);await alter(page,missing,true);await j.drive([],45);await throughRopeBottom(j,ROPE,3);await ropeDescend(j);
 await throughRopeBottom(j,TRACK10,3);await snowRoofToVista(j);
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

test('202: actual earned ordinary snow receipt immediately enables honest shortcut to old sled and return, reload previous checkpoint and re-enter exact shortcut without another reward',async({page},info)=>{
 await watchNetWrites(page);const j=await lawfulTrackNine(page,true);
 await nineToTenRoof(j);await nineToTen(j);await tenControl(j);const h=continuousTrackKeys(j);await snowProof(j,h);
 const before=await snowSlot(page),writes=await netWrites(page);expect(before.save.flags[SNOW]).toBeUndefined();
 await h([U],1);await h([],2);const after=await snowSlot(page);
 expect(await netWrites(page)).toBe(writes+1);expect(after.json!.time).toBe(before.save.time+1);
 expect(after.json).toEqual({...before.save,time:after.json!.time,flags:{...before.save.flags,[SNOW]:1}});
 expect(after.json?.saveId).toBe(TRACK9);expect(after.other).toEqual(before.other);
 await snowPerchToControl(j,h);await snowControlToRoof(j,h);
 expect((await trackTenRead(page,[F.snow],true)).gates).toContainEqual(ropeGate(F.snow,false));
 await captureTrack(j,info,'202-actual-warm-snow-roof');
 await throughRopeRoof(j,ROPE,48,h);await captureTrack(j,info,'202-actual-rope-bottom-arrival');
 await h([],2);await dryTrackWalk(j,ROPE,21.5,48);await j.drive([],90);await captureTrack(j,info,'202-actual-lower-guide-sign');
 await dryTrackWalk(j,ROPE,14.5,48);for(const f of [45,42,39,36,33,30])await riseTrack(j,ROPE,f);
 await dryTrackWalk(j,ROPE,8.5,30);await captureTrack(j,info,'202-actual-middle-rest-bench');await dryTrackWalk(j,ROPE,14.5,30);
 for(const f of [27,24,21,18,15,12,9])await riseTrack(j,ROPE,f);
 await dryTrackWalk(j,ROPE,44.5,11);await j.drive([],90);await captureTrack(j,info,'202-actual-upper-lookout-sign');
 await dryTrackWalk(j,ROPE,20.5,11);await hopToward(j.page,j,ROPE,14.5,9);await riseTrack(j,ROPE,6);await riseTrack(j,ROPE,3);
 await captureTrack(j,info,'202-actual-rope-roof');
 await throughRopeRoof(j,TRACK,49,h);await sledAtWinch(j,h);
 expect(await trackRead(page)).toMatchObject({room:TRACK,f:43,...safeTrack,actor:trackInitial});
 await captureTrack(j,info,'202-actual-old-sled-idle-from-rope');
 await sledWinchToBottom(j,h);await throughRopeBottom(j,ROPE,3,h);await ropeDescend(j,h);await throughRopeBottom(j,TRACK10,3,h);
 expect(await trackTenRead(page)).toMatchObject({room:TRACK10,snowPattern:true,flags:{[SNOW]:1}});
 await h([],2);await snowRoofToVista(j);expect(await netRaw(page)).toBe(after.raw);expect(await netWrites(page)).toBe(writes+1);
 await j.boot();expect(await trackTenRead(page)).toMatchObject({room:TRACK9,snowPattern:true,...safeTrack});expect(await netWrites(page)).toBe(0);
 await nineToTenRoof(j);await nineToTen(j);await tenControl(j);await snowControlToRoof(j,h);await throughRopeRoof(j,ROPE,48,h);
 await ropeClimb(j,h);await throughRopeRoof(j,TRACK,49,h);await sledAtWinch(j,h);expect(await trackRead(page)).toMatchObject({actor:trackInitial});
 expect(await netRaw(page)).toBe(after.raw);expect(await netWrites(page)).toBe(0);
});

async function ropeVisual(page:import('@playwright/test').Page,to:string){
 await installPureObservers(page);return page.evaluate(async to=>{
  const g=(window as unknown as FannWindow).__game,p=g.scene as Play;
  const modulePath='/__pamir_e2e_pure_observers.js',m=await import(/* @vite-ignore */ modulePath) as typeof import('../src/game/entities/mech');
  const a=(p as unknown as {adjacent:AdjacentCells}).adjacent;
  const margin=a.margin(false,p.save.visited,f=>m.gateOpen(p,f),p.player.cx,p.player.cy);
  g.render(1);
  const mark=p.ents.find(e=>'to'in e&&e.to===to) as unknown as {exitShown:boolean;available(p:Play):boolean}|undefined;
  return {y:margin.y,marker:!!mark,shown:mark?.exitShown??false,available:mark?.available(p)??false};
 },to);
}
test('202: actual independently lawful old sled before Snow receipt reaches dry cold bottom, cannot preview or force exit',async({page},info)=>{
 await watchNetWrites(page);const j=await oldTrack(page),raw=await netRaw(page),writes=await netWrites(page);
 await oldSledToBottom(j);await checkCold(j,TRACK,F.sled,50);
 expect(await ropeVisual(page,ROPE)).toEqual({y:0,marker:true,shown:false,available:false});
 await captureTrack(j,info,'202-actual-original-sled-no-snow-receipt');
 await riseTrack(j,TRACK,49);await riseTrack(j,TRACK,46);await riseTrack(j,TRACK,43);
 expect(await trackRead(page)).toMatchObject({room:TRACK,actor:trackInitial,...safeTrack});
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

test('202: actual dynamic Snow clue preview and strict true body overlap for both pairs, warm reopens no pinching or fake proof',async({page},info)=>{
 await watchNetWrites(page);const j=await oldTrackTen(page,{flags:snowEarnedFlags}),raw=await netRaw(page),writes=await netWrites(page);
 await tenControl(j);await snowControlToRoof(j);
 const upward=async(room:string,to:string,f:number)=>{
  await j.drive([],90);const warm=await ropeVisual(page,to),known=(await trackTenRead(page)).visits.includes(to);
  expect(known).toBe(room===ROPE);expect(warm).toMatchObject({marker:true,shown:!known,available:true});expect(warm.y).toBeLessThan(0);
  console.log('Actual warm clue',JSON.stringify({room,to,known,...warm}));
  await page.keyboard.down(J);
  try{
   let s=await trackTenRead(page);
   for(let t=0;t<45&&!s.gates.some(g=>g.x===13&&g.y===0&&g.overlaps);t++){await j.drive([],1);s=await trackTenRead(page);}
   expect(s).toMatchObject({room,hp:5,clip:false,deaths:0});expect(s.gates).toContainEqual(expect.objectContaining({x:13,y:0,overlaps:true,closed:false,allowed:true}));
   await alter(page,'snow',false);await j.drive([],1);
   const held=await trackTenRead(page);expect(held).toMatchObject({room,hp:5,clip:false,deaths:0});expect(held.gates).toContainEqual(expect.objectContaining({x:13,y:0,overlaps:true,closed:false,allowed:false}));
   expect(await ropeVisual(page,to)).toMatchObject({y:0,available:false});
  }finally{await page.keyboard.up(J);}
  await untilTen(j,[],s=>s.room===room&&s.ground&&s.f===3,120);await j.drive([],8);
  expect((await trackTenRead(page)).gates).toContainEqual(ropeGate(F.snow,true));
  await alter(page,'snow',true);await j.drive([],45);await throughRopeRoof(j,to,f);
 };
 const downward=async(room:string,to:string)=>{
  await j.drive([],90);await page.keyboard.down(D);await page.keyboard.down(J);
  try{
   let s=await trackTenRead(page);
   for(let t=0;t<45&&!(s.f>50&&s.y<51&&s.gates.some(g=>g.x===13&&g.y===50&&g.overlaps));t++){await j.drive([],1);s=await trackTenRead(page);}
   expect(s).toMatchObject({room,hp:5,clip:false,deaths:0});expect(s.gates).toContainEqual(expect.objectContaining({x:13,y:50,overlaps:true,closed:false,allowed:true}));
   await alter(page,'snow',false);await j.drive([],1);
   expect(await trackTenRead(page)).toMatchObject({room,hp:5,clip:false,deaths:0});
   expect((await trackTenRead(page)).gates).toContainEqual(expect.objectContaining({x:13,y:50,overlaps:true,closed:false,allowed:false}));
   await captureTrack(j,info,'202-actual-downward-overlap-'+room);
   await alter(page,'snow',true);await untilTen(j,[],s=>s.room===to,100);
  }finally{await page.keyboard.up(D);await page.keyboard.up(J);}
  await j.drive([],40);await j.stand(to,3);
 };
 await upward(TRACK10,ROPE,48);await ropeClimb(j);await upward(ROPE,TRACK,49);
 await downward(TRACK,ROPE);await ropeDescend(j);await downward(ROPE,TRACK10);
 await snowRoofToVista(j);await snowVistaToRoof(j);expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});
test('202: trusted rotated touch genuine earned receipt and actual full climb return through all four strict hatches, no keyboard during trial or shortcut',async({browser,baseURL},info)=>{
 const ctx=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 try{
  const page=await ctx.newPage();await auditTouches(page);await watchNetWrites(page);const j=await lawfulTrackNine(page,true),touch=new FannTouch(page,await ctx.newCDPSession(page));
  await nineToTenRoof(j);await nineToTen(j);await tenControl(j);
  const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit),baseline=await audit();let held=0;
  const h:Stroke=async(keys,n)=>{
   const x=keys.includes(L)?-42:keys.includes(R)?42:0,y=keys.includes(U)?-42:keys.includes(D)?42:0;
   const bits=(x<0?BIT.left:x>0?BIT.right:0)|(y<0?BIT.up:y>0?BIT.down:0)|(keys.includes(J)?BIT.jump:0)|(keys.includes('KeyX')?BIT.attack:0)|(keys.includes('KeyC')?BIT.dash:0);
   if(bits!==held){if(held)await touch.releaseAtNextFrame();await page.waitForFunction(()=>(window as unknown as FannWindow).__game.input.touchMask===0);
    if(x||y)await touch.stick(x,y);if(keys.includes(J))await touch.button('jump');if(keys.includes('KeyX'))await touch.button('attack',3);
    if(keys.includes('KeyC'))await touch.button('dash',4);if(bits)await touch.mask(bits);held=bits;}
   await j.drive([],n);
  };
  await snowProof(j,h);const before=await snowSlot(page),writes=await netWrites(page);await h([U],1);await h([],2);const after=await snowSlot(page);
  expect(after.json).toEqual({...before.save,time:before.save.time+1,flags:{...before.save.flags,[SNOW]:1}});
  expect(await netWrites(page)).toBe(writes+1);expect(after.other).toEqual(before.other);
  await snowPerchToControl(j,h);await snowControlToRoof(j,h);
  await captureTrack(j,info,'202-portrait-snow-roof-warm');
  await throughRopeRoof(j,ROPE,48,h);await captureTrack(j,info,'202-portrait-rope-bottom');
  await ropeClimb(j,h);await throughRopeRoof(j,TRACK,49,h);await sledAtWinch(j,h);
  expect(await trackRead(page)).toMatchObject({room:TRACK,f:43,...safeTrack,actor:trackInitial});
  await captureTrack(j,info,'202-portrait-old-sled-idle');
  await sledWinchToBottom(j,h);await throughRopeBottom(j,ROPE,3,h);await ropeDescend(j,h);await throughRopeBottom(j,TRACK10,3,h);
  await h([],3);expect(await audit()).toMatchObject({keyboard:baseline.keyboard,synthetic:0,maxActive:2});
  expect(await page.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);
  expect(await netRaw(page)).toBe(after.raw);expect(await netWrites(page)).toBe(writes+1);
 }finally{await ctx.close();}
});
