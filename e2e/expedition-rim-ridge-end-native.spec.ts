import {expect,test,type TestInfo} from '@playwright/test';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import {auditTouches,type FannWindow} from './fann-input';
import {captureTrack,netRaw,netWrites,watchNetWrites,safeTrack,type TrackNative,type Stroke} from './fixtures/pamir-track-native';
import {snowSlot,trackTenRead,untilTen} from './fixtures/pamir-track-ten-native';
import {RIBS,ROAD,END,APPROACH,PAYOFF,J,U,ridgeBoot,roadBoot,ridgeRead,ridgeKeys,touchStroke,ribsMouth,roadControl,ridgeEarn,endRoof,endControl,endReturn,startCapricorn,swordCapricorn,pogoCapricorn,sixFine,stay,up,pressUp} from './fixtures/rim-ridge-native';
type W=Window&{__game:Game};
test.use({serviceWorkers:'block'});test.setTimeout(480_000);
const shot=(j:TrackNative,info:TestInfo,name:string)=>captureTrack(j,info,'214-'+name);
async function quality(j:TrackNative,q:number){
 await j.page.evaluate(q=>{const g=(window as unknown as FannWindow).__game;g.settings.quality=q;if(q===5)Object.assign(g.settings.customGraphics,{resolution:1,background:1,weather:0,particles:0,glow:0,bloom:0,fog:0,foreground:false,shafts:false});g.saveSettings();g.onQuality?.();},q);
 const s=await j.page.evaluate(()=>{const w=window as unknown as FannWindow;return {quality:w.__game.settings.quality,weather:w.__dev.renderStats().graphics.effective.weather};});expect(s.quality).toBe(q);if(q===5)expect(s.weather).toBe(0);
}
async function priorRoute(j:TrackNative,h:Stroke){await roadControl(j,h);await ridgeEarn(j,h);await endRoof(j,h);await up(j,h,END,30);await endControl(j,h);}
async function reward(j:TrackNative,h:Stroke,info:TestInfo){
 const n=await netWrites(j.page),raw=await netRaw(j.page);await sixFine(j,61.5,11,h);await h([],8);const before=await snowSlot(j.page);expect(before.save.flags[PAYOFF]).toBeUndefined();expect(await netRaw(j.page)).toBe(raw);await shot(j,info,'actual-belt-before-claim');
 await h([U],1);await h([],4);const saved=await snowSlot(j.page);expect(saved.json).toEqual({...before.save,time:before.save.time+1,coins:before.save.coins+80,flags:{...before.save.flags,[PAYOFF]:1}});expect(saved.other).toEqual(before.other);expect(await netWrites(j.page)).toBe(n+1);expect((await ridgeRead(j.page)).toast).toContain("Shepherd's belt");await shot(j,info,'actual-belt-paid');await pressUp(j,h);expect(await netRaw(j.page)).toBe(saved.raw);expect(await netWrites(j.page)).toBe(n+1);return saved;
}
test('214: genuine linked Ribs and Road trial, actual Normal ordinary sword fallback, crack bait and +80 exact durable belt once',async({page},info)=>{
 await watchNetWrites(page);const j=await ridgeBoot(page),h=ridgeKeys(j);await ribsMouth(j,h);await up(j,h,ROAD,30);await priorRoute(j,h);expect(await ridgeRead(page)).toMatchObject({room:END,...safeTrack,boss:{maxHp:20,awake:false}});await quality(j,5);await startCapricorn(j,h);await swordCapricorn(j,h,async name=>{await shot(j,info,'weather-off-'+name);await quality(j,1);await shot(j,info,'Low-'+name);await quality(j,5);});expect(await ridgeRead(page)).toMatchObject({hp:5,deaths:0,boss:{victorious:true,hp:0}});const saved=await reward(j,h,info);await endReturn(j,h);expect(await ridgeRead(page)).toMatchObject({room:ROAD,...safeTrack,flags:{[PAYOFF]:1},coins:saved.save.coins});await h([],3);await j.boot();expect(await ridgeRead(page)).toMatchObject({room:RIBS,flags:{[PAYOFF]:1},coins:saved.save.coins,hp:5});
});
test('214: trusted rotated touch true linked two-wall approach then ordinary sword, genuine +80 and safe reciprocal return',async({browser,baseURL},info)=>{
 const c=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});try{const page=await c.newPage();await auditTouches(page);await watchNetWrites(page);const j=await ridgeBoot(page),k=ridgeKeys(j);await ribsMouth(j,k);await up(j,k,ROAD,30);await k([],3);const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit),base=await audit(),h=await touchStroke(j,c);await priorRoute(j,h);await startCapricorn(j,h);await swordCapricorn(j,h,name=>shot(j,info,'portrait-'+name));const saved=await reward(j,h,info);await endReturn(j,h);await h([],3);expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});expect(await page.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);expect(await ridgeRead(page)).toMatchObject({room:ROAD,...safeTrack,coins:saved.save.coins});}finally{await c.close();}
});
test('214: actual native owned Pogo from side shelf opens longer stagger and optional retreat leaves no reward',async({page},info)=>{
 await watchNetWrites(page);const j=await roadBoot(page,{abilities:['wall','swim','double','pogo']}),h=ridgeKeys(j);await priorRoute(j,h);const raw=await netRaw(page),n=await netWrites(page);await startCapricorn(j,h);const hit=await pogoCapricorn(j,h);expect(hit.boss?.nativePogos).toBeGreaterThan(0);expect(hit.boss?.hp).toBeLessThan(20);await shot(j,info,'actual-native-pogo-open');expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);await sixFine(j,68.5,11,h);await pressUp(j,h);await endReturn(j,h);expect(await ridgeRead(page)).toMatchObject({room:ROAD,hp:5});expect((await ridgeRead(page)).flags[PAYOFF]).toBeUndefined();
});
test('214: strict receipt-only old roof and actual no-kit free descent before fight, malformed numeric flags physically cold',async({page},info)=>{
 const j=await roadBoot(page),h=ridgeKeys(j);await roadControl(j,h);await ridgeEarn(j,h);await endRoof(j,h);
 for(const v of [0,true,2,'1',-1]){await page.evaluate(({v,APPROACH})=>{((window as unknown as W).__game.scene as Play).save.flags[APPROACH]=v as number;},{v,APPROACH});await h([],45);expect((await trackTenRead(page)).gates).toContainEqual(expect.objectContaining({flag:APPROACH,closed:true,physical:true,allowed:false,overlaps:false}));await h([J],30);await stay(j,h,3);expect(await ridgeRead(page)).toMatchObject({room:ROAD,...safeTrack});}
 await page.evaluate(APPROACH=>{const p=(window as unknown as W).__game.scene as Play;p.save.flags[APPROACH]=1;p.save.abilities=[];},APPROACH);await untilTen(j,[],s=>s.gates.some(g=>g.flag===APPROACH&&g.allowed&&!g.closed&&!g.physical),45,h,1);await up(j,h,END,30);await endControl(j,h);await shot(j,info,'actual-no-kit-safe-control');expect(await ridgeRead(page)).toMatchObject({room:END,...safeTrack,abilities:[],boss:{awake:false}});await endReturn(j,h);expect(await ridgeRead(page)).toMatchObject({room:ROAD,...safeTrack,abilities:[]});
});
