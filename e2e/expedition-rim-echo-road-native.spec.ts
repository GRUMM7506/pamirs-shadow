import { quietPassages } from './quiet-passages';
import {expect,test,type TestInfo} from '@playwright/test';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import type {SaveData} from '../src/game/save';
import {auditTouches,type FannWindow} from './fann-input';
import {safeTrack,captureTrack,watchNetWrites,netRaw,netWrites,type TrackNative,type Stroke} from './fixtures/pamir-track-native';
import {snowSlot} from './fixtures/pamir-track-ten-native';
import {oldHall} from './fixtures/under-frame-native';
import {CUT,ROAD,GATE,RECEIPT,T,oldEchoVisits,echoBoot,echoRead,echoControl,echoTouch,continuousTrackKeys,R,D,J,U,C,V} from './fixtures/rim-echo-road-native';
quietPassages();
type W=Window&{__game:Game};test.use({serviceWorkers:'block'});test.setTimeout(900000);
const shot=(j:TrackNative,i:TestInfo,n:string)=>captureTrack(j,i,'237-'+n);
const oldHallFlags={...oldHall.flags};
const gate=(cold:boolean)=>expect.objectContaining({flag:GATE,x:73,y:16,w:4,h:1,closed:cold,physical:cold,allowed:!cold});
async function kit(j:TrackNative,a:SaveData['abilities']){await j.page.evaluate(a=>{((window as unknown as W).__game.scene as Play).save.abilities=a;},a);}
async function low(j:TrackNative){await j.page.evaluate(()=>{const g=(window as unknown as FannWindow).__game;g.settings.quality=5;Object.assign(g.settings.customGraphics,{resolution:1,background:1,weather:0,particles:0,glow:0,bloom:0,fog:0,foreground:false,shafts:false});g.settings.music=0;g.settings.sfx=0;g.saveSettings();g.onQuality?.();});}
async function enter(j:TrackNative,h:Stroke,i:TestInfo,onlyNewKit=false){
 const c=echoControl(j,h);await c.oldUpper();expect(await c.read()).toMatchObject({room:CUT,oldFloor:Array(4).fill(T.EMPTY),oldRecords:{playing:null,seen:[false,false,false],solved:false},gates:expect.arrayContaining([gate(false)])});
 if(onlyNewKit)await kit(j,['light','hook']);await c.oldLip();await shot(j,i,'old-real-lower-tread');await c.enter();expect(await c.read()).toMatchObject({room:ROAD,...safeTrack,f:11,trial:{phase:'idle',samples:0,ready:false,earned:false},future:{bottom:Array(4).fill(T.ONEWAY),east:Array(5).fill(T.EMPTY),markers:0},gates:expect.arrayContaining([expect.objectContaining({flag:RECEIPT,x:13,y:33,w:4,h:1,closed:true,physical:true,allowed:false}),expect.objectContaining({flag:'rim_echo_cache:entry',x:59,y:23,w:1,h:5,closed:true,physical:true,allowed:false})])});expect((await c.read()).aim).toBeNull();expect((await c.read()).ringEntities).toEqual([[28.5,6.5]]);await shot(j,i,'new-entry-two-frames');return c;
}
async function award(j:TrackNative,h:Stroke,i:TestInfo,preview=false,restoreDouble=false){
 const c=echoControl(j,h);await c.mark();await h([],3);if(restoreDouble)await kit(j,['double','light','hook']);
 const b=await snowSlot(j.page),n=await netWrites(j.page);expect(b.save.flags[RECEIPT]).toBeUndefined();expect((await c.read()).trial).toMatchObject({phase:'landed',hook:true,pop:true,landing:true,earned:false});await shot(j,i,'actual-supported-read-before');
 await h([U],1);const a=await snowSlot(j.page);expect((await c.read()).trial).toMatchObject({phase:'earned',earned:true});expect((await c.read()).toast).toBe('The frame has been crossed.');
 expect(a.save.coins).toBe(b.save.coins);expect(a.save.collected).toEqual(b.save.collected);expect(a.save.bosses).toEqual(b.save.bosses);expect(a.save.frescoes).toEqual(b.save.frescoes);expect(a.save.flags).toEqual(preview?b.save.flags:{...b.save.flags,[RECEIPT]:1});expect(a.other).toEqual(b.other);expect(await netWrites(j.page)).toBe(n+(preview?0:1));if(preview)expect(a.raw).toBe(b.raw);else expect(a.json?.flags[RECEIPT]).toBe(1);
 await h([],3);await h([U],20);await h([],3);await h([U],1);await h([],3);expect(await netRaw(j.page)).toBe(a.raw);expect(await netWrites(j.page)).toBe(n+(preview?0:1));await shot(j,i,'actual-receipt-once');return a;
}
test('237 real old Cut no recording, native held Light+Hook and release/pop/landing, fresh receipt once, free dry no-kit reverse',async({page},i)=>{
 await watchNetWrites(page);const j=await echoBoot(page),h=continuousTrackKeys(j);await low(j);const c=await enter(j,h,i,true),raw=await netRaw(page),n=await netWrites(page);
 expect((await c.read()).abilities).toEqual(['light','hook']);await c.light();await shot(j,i,'real-beam-opens-solid-frame');expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);
 await c.hook();await shot(j,i,'native-released-hook-pop');await c.land();expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);const paid=await award(j,h,i,false,true);await kit(j,[]);await c.retreat();await c.leave();expect(await c.read()).toMatchObject({room:CUT,...safeTrack,abilities:[],coins:paid.save.coins,oldRecords:{playing:null,seen:[false,false,false],solved:false},gates:expect.arrayContaining([gate(true)])});await shot(j,i,'old-Cut-free-return');await j.boot();expect(await c.read()).toMatchObject({room:CUT,abilities:['double','light','hook'],flags:{[RECEIPT]:1}});expect(await netRaw(page)).toBe(paid.raw);
});
test('237 trusted rotated touch old Cut roof down, held Light then released Hook, actual landing and reverse',async({browser,baseURL},i)=>{
 const ctx=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});try{const page=await ctx.newPage();await auditTouches(page);await watchNetWrites(page);const j=await echoBoot(page),h=await echoTouch(j,ctx),audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit),base=await audit();await low(j);const c=await enter(j,h,i,true);await c.light();await c.hook();await c.land();await award(j,h,i,false,true);await kit(j,[]);await c.retreat();await c.leave();await h([],3);expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});expect(await page.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);expect(await c.read()).toMatchObject({room:CUT,...safeTrack,abilities:[],flags:{[RECEIPT]:1}});await shot(j,i,'portrait-real-cold-return');}finally{await ctx.close();}
});
test('237 fake frame has no native Anchor, interrupted beam and expired ready window cannot award; dry bypass denied and safe genuine retry',async({page},i)=>{
 await watchNetWrites(page);const j=await echoBoot(page),h=continuousTrackKeys(j),c=await enter(j,h,i),raw=await netRaw(page),n=await netWrites(page);
 await c.align();await h([V],12);expect((await c.read()).trial).toMatchObject({phase:'idle',ready:false});await h([],3);expect((await c.read()).trial?.samples).toBe(0);
 await c.light();await c.fine(21.5,11);expect((await c.read()).aim).toBeNull();expect((await c.read()).ringEntities).toEqual([[28.5,6.5]]);await h([R,C],1);expect((await c.read()).state).not.toBe('hook');expect((await c.read()).trial?.hook).toBe(false);await h([],140);expect((await c.read()).trial).toMatchObject({ready:false,earned:false});await shot(j,i,'fake-empty-frame');
 await c.miss();await shot(j,i,'actual-safe-catch');await c.rightUp();await h([U],1);expect((await c.read()).flags[RECEIPT]).toBeUndefined();expect((await c.read()).trial?.earned).toBe(false);expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);await c.retreat();
 await c.light();await c.fine(23.5,11);await h([R,C],1);expect((await c.read()).state).toBe('hook');await c.until(s=>s.state!=='hook',65,[R,C]);expect((await c.read()).trial?.pop).toBe(false);
 // Held dash may physically land target or lower catch; it is invalid regardless.
 const bad=await c.until(s=>c.g(s,13)||c.g(s,33),160,[R]);await h([],3);
 if(bad.f===33)await c.rightUp();else await c.mark();
 await h([U],1);expect((await c.read()).trial?.earned).toBe(false);expect((await c.read()).flags[RECEIPT]).toBeUndefined();expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);await shot(j,i,'held-hook-denied-after-real-flight');await c.retreat();
 await c.light();await c.hook();await c.land();await award(j,h,i);
});
test('237 independently missing owned Light/Hook deny real lower gate even raw ability flags forged',async({page},i)=>{
 await watchNetWrites(page);const j=await echoBoot(page),h=continuousTrackKeys(j),c=echoControl(j,h);await c.oldUpper();await c.oldLip();const raw=await netRaw(page),n=await netWrites(page);
 for(const a of [['double','light'],['double','hook'],['double']] as SaveData['abilities'][]){
  await page.evaluate(a=>{const p=(window as unknown as W).__game.scene as Play;p.save.abilities=a;p.save.flags['ab:light']=1;p.save.flags['ab:hook']=1;},a);await h([],45);expect((await c.read()).gates).toContainEqual(gate(true));await h([D,J],60);await h([],5);expect(await c.read()).toMatchObject({room:CUT,preview:null,...safeTrack});expect((await c.read()).visits).not.toContain(ROAD);await shot(j,i,'cold-'+a.join('-'));const s=await c.read();if(s.f!==14)await c.hop(74.5,14);await c.fine(74.5,14);
 }
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);
 await page.evaluate(()=>{const p=(window as unknown as W).__game.scene as Play;p.save.abilities=['light','hook'];delete p.save.flags['ab:light'];delete p.save.flags['ab:hook'];});await c.until(s=>s.gates.some(g=>g.flag===GATE&&!g.physical&&g.allowed),65);await c.enter();await kit(j,[]);await c.leave();expect(await c.read()).toMatchObject({room:CUT,...safeTrack,abilities:[],gates:expect.arrayContaining([gate(true)])});
});
test('237 imported lawful Road, stale proof and missing historical ancestry correctly preserve old ordinary bytes',async({browser,baseURL})=>{
 const cases:Array<[Partial<SaveData>,string]>=[[{},ROAD],[{flags:{...oldHallFlags,[RECEIPT]:1}},ROAD],[{flags:{...oldHallFlags,[RECEIPT]:'1' as never}},ROAD],[{flags:{...oldHallFlags,[RECEIPT]:true as never}},ROAD],[{abilities:['double','light']},CUT],[{abilities:['double','hook']},CUT],[{visited:oldEchoVisits},CUT],[{abilities:['light','hook']},'fallback']];
 for(const [extra,want]of cases){const ctx=await browser.newContext({baseURL,serviceWorkers:'block'});try{const page=await ctx.newPage();await watchNetWrites(page);const j=await echoBoot(page,{...extra,coins:89},ROAD),s=await echoRead(page);if(want==='fallback')expect(s.room).not.toBe(ROAD);else expect(s.room).toBe(want);expect(s.coins).toBe(89);if(want===ROAD){expect(s.trial?.earned).toBe(false);expect(s.trial?.ready).toBe(false);}
 const raw=await netRaw(page),n=await netWrites(page);expect(JSON.parse(raw!)).toMatchObject({room:ROAD,saveId:CUT,coins:89});if(extra.flags&&Object.hasOwn(extra.flags,RECEIPT))expect(JSON.parse(raw!).flags[RECEIPT]).toBe(extra.flags[RECEIPT]);await j.drive([],4);expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);if(want===ROAD&&extra.flags&&Object.hasOwn(extra.flags,RECEIPT)){const h=continuousTrackKeys(j),c=echoControl(j,h);await c.miss();await c.rightUp();await h([U],1);expect((await c.read()).flags[RECEIPT]).toBe(extra.flags[RECEIPT]);expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);}await j.boot();expect((await echoRead(page)).room).toBe(s.room);}finally{await ctx.close();}}
});
test('237 disposable preview actual old Cut down and genuine local light/Hook/mark never durable write',async({page},i)=>{
 await watchNetWrites(page);const j=await echoBoot(page),raw=await netRaw(page);await page.goto('/?world=expedition&hd=1&room='+CUT+'&ab=light,hook');await page.waitForFunction(()=>!!(window as unknown as W).__game);await j.drive([],20);expect(await snowSlot(page)).toMatchObject({slot:-1,disposable:true});expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(0);
 const h=continuousTrackKeys(j),c=await enter(j,h,i);await c.light();await c.hook();await c.land();await award(j,h,i,true);expect((await c.read()).flags[RECEIPT]).toBeUndefined();await kit(j,[]);await c.retreat();await c.leave();expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(0);
});
