import {expect,test,type TestInfo} from '@playwright/test';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import {auditTouches,type FannWindow} from './fann-input';
import {safeTrack,captureTrack,watchNetWrites,netRaw,netWrites,oldFlags,revokeTrackProof,restoreTrackProof,isolateTrackKit,type TrackNative,type Stroke} from './fixtures/pamir-track-native';
import {snowSlot} from './fixtures/pamir-track-ten-native';
import {BEACON} from './fixtures/pamir-track-seven-native';
import {ROAD,GATE,RECEIPT,TRACK7,END,CACHE,T,R,U,C,history,windRoadBoot,windRoadRead,windFine,windWait,windEnter,windControl,windPhase,windLower,windUpper,lowerMiss,upperMiss,windFarBack,windLeaveLaunch,windTouch,continuousTrackKeys} from './fixtures/rim-wind-road-native';
type W=Window&{__game:Game};
test.use({serviceWorkers:'block'});test.setTimeout(480_000);
const gate=(closed:boolean)=>expect.objectContaining({flag:GATE,x:89,y:6,w:1,h:5,closed,physical:closed,allowed:!closed});
const shot=(j:TrackNative,info:TestInfo,n:string)=>captureTrack(j,info,'225-'+n);
const sealedSideRoutes={future:{end:Array(5).fill(T.EMPTY),cache:Array(4).fill(T.EMPTY)},futureMarkers:0,gates:expect.arrayContaining([expect.objectContaining({flag:RECEIPT,x:59,y:23,w:1,h:5,closed:true,physical:true,allowed:false}),expect.objectContaining({flag:'all:ab:hook,boss:leopard',x:43,y:0,w:4,h:1,closed:true,physical:true,allowed:false})])};
async function low(j:TrackNative){await j.page.evaluate(()=>{const g=(window as unknown as FannWindow).__game;g.settings.quality=5;Object.assign(g.settings.customGraphics,{resolution:1,background:1,weather:0,particles:0,glow:0,bloom:0,fog:0,foreground:false,shafts:false});g.settings.music=0;g.settings.sfx=0;g.saveSettings();g.onQuality?.();});expect(await j.page.evaluate(()=>(window as unknown as FannWindow).__dev.renderStats().graphics.effective.weather)).toBe(0);}
async function historicalHook(j:TrackNative){expect(await windRoadRead(j.page)).toMatchObject({room:TRACK7,abilities:['hook'],...safeTrack});}
async function bootHook(page:Parameters<typeof windRoadBoot>[0],room=TRACK7,flags:Record<string,number>={}){
 return windRoadBoot(page,room,{abilities:['hook'],bosses:['leopard'],visited:[BEACON,...history,...(room===ROAD?[ROAD]:[])],flags:{p_observatory_shutter:1,...flags}});
}
async function dropKit(j:TrackNative){await j.page.evaluate(()=>{const p=(window as unknown as W).__game.scene as Play;p.save.abilities=[];p.save.bosses=p.save.bosses.filter(b=>b!=='leopard');delete p.save.flags['boss:leopard'];});}
async function normalClaim(j:TrackNative,h:Stroke,info:TestInfo,preview=false){
 const before=await snowSlot(j.page),n=await netWrites(j.page);expect((await windRoadRead(j.page)).trial).toMatchObject({phase:'landed',middle:true,pop1:true,pop2:true,earned:false});expect(before.save.flags[RECEIPT]).toBeUndefined();await shot(j,info,'actual-far-before-fresh-read');
 await h([U],1);const after=await snowSlot(j.page);expect((await windRoadRead(j.page)).trial).toMatchObject({phase:'earned',earned:true});expect(after.save.coins).toBe(before.save.coins);expect(after.save.collected).toEqual(before.save.collected);expect(after.save.bosses).toEqual(before.save.bosses);expect(after.save.frescoes).toEqual(before.save.frescoes);
 if(preview){expect(after.raw).toBe(before.raw);expect(after.save.flags[RECEIPT]).toBeUndefined();expect(await netWrites(j.page)).toBe(n);}
 else{expect(after).toMatchObject({slot:0,disposable:false});expect(after.json).toEqual({...before.save,time:before.save.time+1,flags:{...before.save.flags,[RECEIPT]:1}});expect(after.other).toEqual(before.other);expect(await netWrites(j.page)).toBe(n+1);}
 await shot(j,info,'actual-earned-mark');await h([],3);await h([U],20);await h([],3);await h([U],1);await h([],3);expect(await netRaw(j.page)).toBe(after.raw);expect(await netWrites(j.page)).toBe(n+(preview?0:1));return after;
}
/** On a paid Continue the local actor correctly doesn't restart its challenge.
 * Reach the same slab through two native timed pulls, without pretending there is new proof. */
async function paidTraverse(j:TrackNative,h:Stroke){
 await windControl(j,h);await windPhase(j,h,1);await h([R,C],1);expect(await windRoadRead(j.page)).toMatchObject({state:'hook',target:[21.5,19.5]});await windWait(j,h,[R],s=>s.state==='normal'&&s.vy===-5,65);await windWait(j,h,[R],s=>s.ground&&s.f===21&&s.vy>=0,100);
 await windFine(j,h,28.5,21);await windPhase(j,h,2);await h([R,C],1);expect(await windRoadRead(j.page)).toMatchObject({state:'hook',target:[32.5,16.5]});await windWait(j,h,[R],s=>s.state==='normal'&&s.vy===-5,65);await windWait(j,h,[R],s=>s.ground&&s.f===18&&s.vy>=0,100);await windFine(j,h,39.5,18);
}
test('225: actual independent old Beacon-rooted Track07 Hook-only Continue, timed native lower and upper pulls with genuine supported rest, strict mark once and paid old reentry',async({page},info)=>{
 await watchNetWrites(page);const j=await bootHook(page),h=continuousTrackKeys(j);await historicalHook(j);await low(j);
 expect((await windRoadRead(page,true)).gates).toContainEqual(gate(false));await shot(j,info,'actual-old-Track07-east-open');await windEnter(j,h);expect(await windRoadRead(page)).toMatchObject({room:ROAD,...safeTrack,...sealedSideRoutes,abilities:['hook']});expect((await windRoadRead(page)).visits).not.toContain(END);expect((await windRoadRead(page)).visits).not.toContain(CACHE);await windControl(j,h);const raw=await netRaw(page),n=await netWrites(page);
 await windLower(j,h,v=>shot(j,info,v));expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);await windUpper(j,h,v=>shot(j,info,v));expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);
 const paid=await normalClaim(j,h,info);await dropKit(j);await windFarBack(j,h,true,v=>shot(j,info,v));expect(await windRoadRead(page)).toMatchObject({room:TRACK7,...safeTrack,abilities:[],coins:paid.save.coins});expect((await windRoadRead(page)).gates).toContainEqual(gate(true));expect(await netRaw(page)).toBe(paid.raw);await shot(j,info,'actual-returned-old-shelf-cold');
 await j.boot();expect(await windRoadRead(page)).toMatchObject({room:TRACK7,...safeTrack,flags:{[RECEIPT]:1},coins:paid.save.coins,abilities:['hook']});const k=continuousTrackKeys(j);await windEnter(j,k);await paidTraverse(j,k);const before=await netRaw(page),writes=await netWrites(page);await k([U],1);await k([],4);expect(await netRaw(page)).toBe(before);expect(await netWrites(page)).toBe(writes);expect((await windRoadRead(page)).flags[RECEIPT]).toBe(1);await shot(j,info,'actual-paid-reread-no-write');
});
test('225: trusted rotated touch from actual old Track07 shelf, both phase-specific native hooks, real supported land and fresh mark, free no-kit return',async({browser,baseURL},info)=>{
 const c=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 try{const page=await c.newPage();await auditTouches(page);await watchNetWrites(page);const j=await bootHook(page);await historicalHook(j);const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit),base=await audit(),h=await windTouch(j,c);await low(j);
 await windEnter(j,h);await windControl(j,h);await windLower(j,h,n=>shot(j,info,'touch-'+n));await windUpper(j,h,n=>shot(j,info,'touch-'+n));const paid=await normalClaim(j,h,info);await dropKit(j);await windFarBack(j,h,false);await h([],3);
 expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});expect(await page.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);expect(await windRoadRead(page)).toMatchObject({room:TRACK7,...safeTrack,abilities:[],coins:paid.save.coins});expect((await windRoadRead(page)).gates).toContainEqual(gate(true));await shot(j,info,'actual-touch-no-kit-return');
 }finally{await c.close();}
});
test('225: actual lower and upper wrong phases deny native Hook, two short safe floor retries and only genuine middle proof retained; unclaimed no-kit escape',async({page},info)=>{
 await watchNetWrites(page);const j=await bootHook(page),h=continuousTrackKeys(j);await low(j);await windEnter(j,h);await windControl(j,h);const raw=await netRaw(page),n=await netWrites(page);
 await lowerMiss(j,h,v=>shot(j,info,v));expect((await windRoadRead(page)).trial?.middle).toBe(false);await windLower(j,h);await upperMiss(j,h,v=>shot(j,info,v));expect((await windRoadRead(page)).trial?.middle).toBe(true);await windUpper(j,h);
 expect((await windRoadRead(page)).flags[RECEIPT]).toBeUndefined();expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);await dropKit(j);await windFarBack(j,h,false);expect(await windRoadRead(page)).toMatchObject({room:TRACK7,...safeTrack,abilities:[]});expect((await windRoadRead(page)).flags[RECEIPT]).toBeUndefined();expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);
});
test('225: independently missing actual owned Hook and canonical Leopard reject physical old east gate and adjacent view; warm entry and dry unclaimed return',async({page},info)=>{
 await watchNetWrites(page);const j=await windRoadBoot(page),h=continuousTrackKeys(j);await isolateTrackKit(page,true);const raw=await netRaw(page),n=await netWrites(page);
 for(const k of ['hook','leopard'] as const){await revokeTrackProof(page,k);await h([],45);await h([R],75);await h([],5);expect(await windRoadRead(page,true)).toMatchObject({room:TRACK7,...safeTrack,preview:null});expect((await windRoadRead(page)).gates).toContainEqual(gate(true));await shot(j,info,'actual-cold-'+k);await windFine(j,h,82.5,11);await restoreTrackProof(page,k);await windWait(j,h,[],s=>s.gates.some(g=>g.flag===GATE&&g.allowed&&!g.physical),50);}
 await windEnter(j,h);expect(await windRoadRead(page)).toMatchObject({room:ROAD,...safeTrack,...sealedSideRoutes});await windControl(j,h);await dropKit(j);await windLeaveLaunch(j,h);expect((await windRoadRead(page)).gates).toContainEqual(gate(true));expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);
});
test('225: genuine old Road archive, malformed receipt never manufactured, naked visit safely returns to old root; old actual Track07 remains legal',async({browser,baseURL})=>{
 for(const [receipt,missing,want] of [[1,false,ROAD],[2,false,ROAD],['1',false,ROAD],[true,false,ROAD],[1,true,TRACK7]] as const){
  const c=await browser.newContext({baseURL,serviceWorkers:'block'});try{const page=await c.newPage();await watchNetWrites(page);const j=await windRoadBoot(page,ROAD,{visited:missing?history:[...history,ROAD],flags:{...oldFlags,[RECEIPT]:receipt as number}});const s=await windRoadRead(page);expect(s).toMatchObject({room:want,...safeTrack});expect(s.flags[RECEIPT]).toBe(receipt);const raw=await netRaw(page),n=await netWrites(page);await j.drive([],4);expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);await j.boot();expect(await windRoadRead(page)).toMatchObject({room:want,...safeTrack,flags:{[RECEIPT]:receipt}});expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(0);}finally{await c.close();}
 }
});
test('225: actual disposable Road preview through both phased hooks and fresh local read, no durable write',async({page},info)=>{
 await watchNetWrites(page);const j=await bootHook(page),raw=await netRaw(page);await page.goto('/?world=expedition&hd=1&room='+ROAD+'&ab=hook');await page.waitForFunction(()=>!!(window as unknown as W).__game);await j.drive([],20);expect(await snowSlot(page)).toMatchObject({slot:-1,disposable:true});
 // Only the canonical prerequisite is supplied to the explicit disposable room preview.
 await page.evaluate(()=>{const p=(window as unknown as W).__game.scene as Play;if(!p.save.bosses.includes('leopard'))p.save.bosses.push('leopard');});
 const h=continuousTrackKeys(j);await windControl(j,h);await windLower(j,h);await windUpper(j,h);await normalClaim(j,h,info,true);expect(await netRaw(page)).toBe(raw);
});
