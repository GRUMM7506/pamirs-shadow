import {expect,test,type TestInfo} from '@playwright/test';
import type {Game} from '../src/game/game';
import type {SaveData} from '../src/game/save';
import type {Play} from '../src/game/play';
import {auditTouches,type FannWindow} from './fann-input';
import {captureTrack,netRaw,netWrites,watchNetWrites,safeTrack,type TrackNative,type Stroke} from './fixtures/pamir-track-native';
import {snowSlot,trackTenRead,untilTen} from './fixtures/pamir-track-ten-native';
import {RIBS,ROAD,APPROACH,ENTRY,J,R,U,ridgeBoot,roadBoot,ridgeRead,ridgeKeys,touchStroke,ribsMouth,roadControl,ridgeWall,ridgeGap,roadBottom,ribsReturn,farReturn,sixFine,sixHop,stay,up,pressUp,waitRidge} from './fixtures/rim-ridge-native';
type W=Window&{__game:Game};
test.use({serviceWorkers:'block'});test.setTimeout(480_000);
const setKit=(page:TrackNative['page'],wall:boolean,dev=true)=>page.evaluate(({wall,dev})=>{const p=(window as unknown as W).__game.scene as Play;p.save.abilities=wall?['wall']:[];p.save.bosses=p.save.bosses.filter(b=>b!=='dev');if(dev)p.save.bosses.push('dev');delete p.save.flags['boss:dev'];},{wall,dev});
const shot=(j:TrackNative,info:TestInfo,name:string)=>captureTrack(j,info,'213-'+name);
async function earn(j:TrackNative,h:Stroke,info:TestInfo){
 const init=await snowSlot(j.page),writes=await netWrites(j.page);expect(init.save.flags[APPROACH]).toBeUndefined();
 await ridgeWall(j,h);expect((await ridgeRead(j.page)).trial).toMatchObject({wallJumps:2,earned:false});await shot(j,info,'actual-two-wall-jumps');
 await ridgeGap(j,h);expect((await ridgeRead(j.page)).trial).toMatchObject({gapWitness:true,earned:false});await shot(j,info,'actual-gap-landing-before-read');
 const before=await snowSlot(j.page);expect(await netRaw(j.page)).toBe(init.raw);expect(await netWrites(j.page)).toBe(writes);
 await h([],4);const prior=await snowSlot(j.page);await h([U],1);await h([],5);const earned=await snowSlot(j.page);expect(earned.json).toEqual({...prior.save,time:prior.save.time+1,flags:{...prior.save.flags,[APPROACH]:1}});expect(earned.other).toEqual(before.other);expect(await netWrites(j.page)).toBe(writes+1);expect((await ridgeRead(j.page)).trial).toMatchObject({earned:true});await shot(j,info,'actual-earned-plaque');
 await pressUp(j,h);expect(await netRaw(j.page)).toBe(earned.raw);expect(await netWrites(j.page)).toBe(writes+1);return earned;
}
test('213: lawful Ribs ascent, actual opposing wall holds and gap, one durable receipt, real free return and Continue',async({page},info)=>{
 await watchNetWrites(page);const j=await ridgeBoot(page),h=ridgeKeys(j);expect(await ridgeRead(page)).toMatchObject({room:RIBS,f:28,...safeTrack});await ribsMouth(j,h);await shot(j,info,'actual-old-roof');await up(j,h,ROAD,30);await roadControl(j,h);expect((await ridgeRead(page)).trial).not.toBeNull();const saved=await earn(j,h,info);await farReturn(j,h);await roadBottom(j,h);await ribsReturn(j,h);expect(await ridgeRead(page)).toMatchObject({room:RIBS,f:19,...safeTrack,flags:{[APPROACH]:1},coins:saved.save.coins});await h([],4);await j.boot();expect(await ridgeRead(page)).toMatchObject({room:RIBS,flags:{[APPROACH]:1},hp:5});
});
test('213: trusted rotated touch performs actual two wall grips, leaps, reads and returns with no keyboard after audit',async({browser,baseURL},info)=>{
 const c=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});try{const page=await c.newPage();await auditTouches(page);await watchNetWrites(page);const j=await ridgeBoot(page),k=ridgeKeys(j);await ribsMouth(j,k);await up(j,k,ROAD,30);await k([],3);const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit),base=await audit();const h=await touchStroke(j,c);await roadControl(j,h);await earn(j,h,info);await farReturn(j,h);await roadBottom(j,h);await ribsReturn(j,h);await h([],3);expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});expect(await page.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);expect(await ridgeRead(page)).toMatchObject({room:RIBS,f:19,...safeTrack,flags:{[APPROACH]:1}});}finally{await c.close();}
});
test('213: actual denied outbound independent Wall and Dev, free no-kit downward, real transient arrival anti-pinch',async({page},info)=>{
 const j=await ridgeBoot(page),h=ridgeKeys(j);await ribsMouth(j,h);for(const [wall,dev] of [[false,true],[true,false],[false,false]]){await setKit(page,wall!,dev!);await h([],45);expect((await trackTenRead(page)).gates).toContainEqual(expect.objectContaining({flag:ENTRY,x:73,y:0,closed:true,physical:true,allowed:false,overlaps:false}));await h([J],30);await stay(j,h,3);expect(await ridgeRead(page)).toMatchObject({room:RIBS,...safeTrack});}
 await setKit(page,true,true);await untilTen(j,[],s=>s.gates.some(g=>g.flag===ENTRY&&g.allowed&&!g.closed&&!g.physical),45,h,1);await up(j,h,ROAD,30);await roadControl(j,h);await setKit(page,false,false);await roadBottom(j,h);await ribsReturn(j,h);expect(await ridgeRead(page)).toMatchObject({room:RIBS,...safeTrack,abilities:[]});await sixFine(j,75.5,19,h);for(const f of [17,15,12,9,6,3])await sixHop(j,75.5,f,h);await h([],45);expect((await trackTenRead(page)).gates).toContainEqual(expect.objectContaining({flag:ENTRY,closed:true,physical:true,allowed:false}));await h([J],30);await stay(j,h,3);await shot(j,info,'actual-no-kit-inbound-only');
});
test('213: actual weighted crumble catches safely and restores, early gap cannot award, full native retry',async({page},info)=>{
 await watchNetWrites(page);const j=await roadBoot(page),h=ridgeKeys(j);await roadControl(j,h);const raw=await netRaw(page),writes=await netWrites(page);
 await sixFine(j,55.5,15,h);await h([J],18);await waitRidge(j,h,[],s=>s.ground&&s.f===13,80);await waitRidge(j,h,[],s=>s.trial?.crumbleActive===false,30);await shot(j,info,'actual-crumble-open');await stay(j,h,15);await waitRidge(j,h,[],s=>s.trial?.crumbleActive===true,100);await shot(j,info,'actual-crumble-restored');
 await ridgeWall(j,h);await sixFine(j,60.5,8,h);await h([],3);await h([R,J],30);await waitRidge(j,h,[R],s=>s.ground&&s.f===15,100);await sixFine(j,55.5,15,h);expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);await earn(j,h,info);
});
test('213: lawful old rooted Road archive and malformed missing visit fallback, no counterfeit receipt or writes',async({browser,baseURL})=>{
 for(const [label,extra,want] of [['lawful',{},ROAD],['no Dev',{bosses:['serpent','nahang','bronze','dark']},RIBS],['no Road visit',{visited:['l_cave','r_sogd_names','l_crown','l_beach','l_wheel','v_wall','v_roof',RIBS]},RIBS]] as const){
  const c=await browser.newContext({baseURL,serviceWorkers:'block'});try{const page=await c.newPage();await watchNetWrites(page);const j=await roadBoot(page,extra as unknown as Partial<SaveData>);const s=await ridgeRead(page);expect(s,label).toMatchObject({room:want,...safeTrack});expect(s.flags[APPROACH]).toBeUndefined();const raw=await netRaw(page);await j.boot();expect(await ridgeRead(page)).toMatchObject({room:want,...safeTrack});expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(0);}finally{await c.close();}
 }
});
