import {expect,test,type TestInfo} from '@playwright/test';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import type {SaveData} from '../src/game/save';
import {auditTouches,type FannWindow} from './fann-input';
import {safeTrack,captureTrack,watchNetWrites,netRaw,netWrites,type TrackNative,type Stroke} from './fixtures/pamir-track-native';
import {snowSlot} from './fixtures/pamir-track-ten-native';
import {CACHE,CLOUD,ROAD,GATE,APPROACH,PASS,RECEIPT,NOTE,oldCloudVisits,cloudCacheBoot,cloudCacheControl,cloudCacheRead,cloudCacheMap,windTouch,continuousTrackKeys,U,L,R} from './fixtures/rim-cloud-cache-native';
type W=Window&{__game:Game};
test.use({serviceWorkers:'block'});test.setTimeout(900000);
const shot=(j:TrackNative,i:TestInfo,n:string)=>captureTrack(j,i,'236-'+n);
const gate=(cold:boolean)=>expect.objectContaining({flag:GATE,x:30,y:6,w:1,h:5,closed:cold,physical:cold,allowed:!cold});
const notes={
 en:"Mavzuna bound a broken bucket handle with her belt to water lambs in a blizzard.",
 ru:'Мавзуна связала ручку ведра поясом, чтобы напоить ягнят в метель.',
 tg:'Мавзуна дастаи сатилро бо миёнбанд баст, то дар барф ба барраҳо об диҳад.'
} as const;
async function language(j:TrackNative,lang:'ru'|'tg'|'en'){await j.page.evaluate(async(lang)=>{const path='/src/ui/i18n.ts';const m=await import(/* @vite-ignore */path) as typeof import('../src/ui/i18n');m.setLang(lang);(window as unknown as W).__game.settings.lang=lang;},lang);}
async function hidden(j:TrackNative,cold=true){const m=await cloudCacheMap(j.page),s=await cloudCacheRead(j.page);expect(m).toMatchObject({known:null,hiddenPair:true,publicPair:false,cacheMarkers:0});expect(s.preview).not.toBe(CACHE);expect(s.gates).toContainEqual(gate(cold));expect(s.flags[PASS]).toBeUndefined();}
async function noKit(j:TrackNative){await j.page.evaluate(()=>{const p=(window as unknown as W).__game.scene as Play;p.save.abilities=[];p.save.bosses=p.save.bosses.filter(b=>b!=='khurshed');Reflect.deleteProperty(p.save.flags,'boss:khurshed');});}
async function enter(j:TrackNative,h:Stroke,i:TestInfo,preview=false){
 const c=cloudCacheControl(j,h);await c.control();await hidden(j);const raw=await netRaw(j.page),n=await netWrites(j.page);await c.arm();await hidden(j,false);expect(await netRaw(j.page)).toBe(raw);expect(await netWrites(j.page)).toBe(n);await shot(j,i,'armed-but-hidden');
 await c.enter();expect((await cloudCacheMap(j.page)).known).toBe('visited');expect(await netWrites(j.page)).toBe(n+(preview?0:1));expect((await c.read()).flags[RECEIPT]).toBeUndefined();await shot(j,i,'real-seam');return c;
}
async function claim(j:TrackNative,h:Stroke,i:TestInfo,preview=false){
 const b=await snowSlot(j.page),n=await netWrites(j.page);expect(b.save.flags[RECEIPT]).toBeUndefined();expect(b.save.collected).not.toContain(NOTE);
 await h([],3);await h([U],1);const a=await snowSlot(j.page),s=await cloudCacheRead(j.page);expect(s.claim?.earned).toBe(true);
 if(preview){expect(a.raw).toBe(b.raw);expect(a.save.coins).toBe(b.save.coins);expect(a.save.collected).toEqual(b.save.collected);expect(a.save.flags[RECEIPT]).toBeUndefined();expect(await netWrites(j.page)).toBe(n);}
 else{expect(s.toast).toContain("Mavzuna's belt. +45 coins.");expect(a.json).toMatchObject({coins:b.save.coins+45,room:b.save.room,saveId:b.save.saveId,collected:[...b.save.collected,NOTE],abilities:b.save.abilities,bosses:b.save.bosses,frescoes:b.save.frescoes,flags:{...b.save.flags,[PASS]:1,[RECEIPT]:1}});expect(a.other).toEqual(b.other);expect(await netWrites(j.page)).toBe(n+1);}
 await shot(j,i,'note-award');await h([],3);await h([U],20);await h([],3);await h([U],1);await h([],3);expect(await netRaw(j.page)).toBe(a.raw);expect(await netWrites(j.page)).toBe(n+(preview?0:1));return a;
}
async function readNote(j:TrackNative,h:Stroke,i:TestInfo){const raw=await netRaw(j.page),n=await netWrites(j.page);for(const lang of ['ru','tg','en'] as const){await language(j,lang);await h([],3);await h([U],1);expect((await cloudCacheRead(j.page)).toast).toBe(notes[lang]);await shot(j,i,'note-'+lang);}await h([],3);expect(await netRaw(j.page)).toBe(raw);expect(await netWrites(j.page)).toBe(n);}
test('236 actual old Road ascent independent of tea, early/late real Double misses, short retries, late landing and +45 note once, free dry reverse',async({page},i)=>{
 await watchNetWrites(page);const j=await cloudCacheBoot(page),h=continuousTrackKeys(j),c=await enter(j,h,i),raw=await netRaw(page),n=await netWrites(page);
 expect((await c.read()).flags[APPROACH]).toBeUndefined();expect((await c.read()).flags['design:rim_cloud_payoff']).toBeUndefined();
 for(const mode of ['early','late'] as const){await c.leap(mode);await shot(j,i,'actual-'+mode+'-miss');await c.retry();expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);expect((await c.read()).flags[RECEIPT]).toBeUndefined();}
 const proof=await c.leap('good');expect(proof.before.doubleAvail).toBe(true);expect(proof.after.doubleAvail).toBe(false);expect(proof.before.right).toBeLessThanOrEqual(45);expect(proof.before.vy).toBeGreaterThan(0);await shot(j,i,'actual-late-second-landing');expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);
 await c.gallery();const paid=await claim(j,h,i);await readNote(j,h,i);await noKit(j);await c.leave();expect(await c.read()).toMatchObject({room:ROAD,...safeTrack,abilities:[],coins:paid.save.coins,gates:expect.arrayContaining([gate(true)])});await shot(j,i,'dry-cold-return');
 // Restore only the known ordinary kit after the deliberately isolated no-kit return.
 // This is NOT a proof or receipt mutation: the real second crossing and read follow.
 await page.evaluate(({abilities,bosses})=>{const p=(window as unknown as W).__game.scene as Play;p.save.abilities=abilities;p.save.bosses=bosses;},{abilities:paid.save.abilities,bosses:paid.save.bosses});
 await c.arm();await c.enter();await c.leap('good');await c.gallery();const before=await snowSlot(page),writes=await netWrites(page);await h([],3);await h([U],1);await h([],3);expect((await c.read()).toast).toBe(notes.en);expect(await netRaw(page)).toBe(before.raw);expect(await netWrites(page)).toBe(writes);expect((await c.read()).coins).toBe(paid.save.coins);await j.boot();expect((await c.read()).collected).toContain(NOTE);expect((await c.read()).coins).toBe(paid.save.coins);
});
test('236 trusted rotated touch true ascent, real late second jump and short miss retry, native note plus cold exit',async({browser,baseURL},i)=>{
 const ctx=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 try{const page=await ctx.newPage();await auditTouches(page);await watchNetWrites(page);const j=await cloudCacheBoot(page),h=await windTouch(j,ctx),audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit),base=await audit(),c=await enter(j,h,i);
 await c.leap('early');await c.retry();await c.leap('good');await c.gallery();const paid=await claim(j,h,i);await noKit(j);await c.leave();await h([],3);expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});expect(await page.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);expect(await c.read()).toMatchObject({room:ROAD,abilities:[],...safeTrack,coins:paid.save.coins});await shot(j,i,'portrait-cold-return');}finally{await ctx.close();}
});
test('236 malformed and missing kit cannot arm physically closed west gate',async({page},i)=>{
 await watchNetWrites(page);const j=await cloudCacheBoot(page),h=continuousTrackKeys(j),c=cloudCacheControl(j,h);await c.control();const raw=await netRaw(page),n=await netWrites(page);
 for(const [abilities,bosses,flag]of [[['wall'],['khurshed'],1],[['wall','double'],[],'1'],[['wall','double'],[],false],[['wall','double'],[],0],[['wall','double'],[],-1]] as const){
  await page.evaluate(({abilities,bosses,flag})=>{const p=(window as unknown as W).__game.scene as Play;p.save.abilities=[...abilities] as SaveData['abilities'];p.save.bosses=[...bosses] as SaveData['bosses'];p.save.flags['boss:khurshed']=flag as number;p.save.flags['ab:double']=1;},{abilities,bosses,flag});await h([],25);await h([U],1);await h([],25);expect((await c.read()).seam?.ready).toBe(false);expect((await c.read()).gates).toContainEqual(gate(true));await h([L],45);await h([],4);expect(await c.read()).toMatchObject({room:ROAD,preview:null,...safeTrack});await hidden(j);await shot(j,i,'cold-'+String(flag));await c.until(s=>Math.abs(s.x-33.5)<.125?[]:[s.x<33.5?R:L],s=>Math.abs(s.x-33.5)<.125&&s.ground&&s.f===11&&Math.abs(s.vx)<.7,600);await h([],3);
 }
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);
 // Eligible old kit and fake pass/tea alone still cannot reveal or open west gate before native Up.
 await page.evaluate(({PASS,APPROACH})=>{const p=(window as unknown as W).__game.scene as Play;p.save.abilities=['wall','double'];p.save.bosses=['khurshed'];delete p.save.flags['boss:khurshed'];p.save.flags[PASS]=1;p.save.flags[APPROACH]=1;p.save.flags['design:rim_cloud_payoff']=1;},{PASS,APPROACH});
 await h([],25);expect((await c.read()).gates).toContainEqual(gate(true));expect((await cloudCacheMap(page)).known).toBeNull();await h([L],35);await h([],3);expect((await c.read()).room).toBe(ROAD);expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);
});
test('236 old and malformed paid cache archive cannot mint reward or rewrite ordinary slot',async({browser,baseURL})=>{
 const base={'design:west':1,[PASS]:1,[RECEIPT]:1};
 const cases:Array<[Partial<SaveData>,string]>=[[{},CACHE],[{flags:{...base,[PASS]:true as never}},ROAD],[{flags:{...base,[PASS]:'1' as never}},ROAD],[{flags:{...base,[RECEIPT]:2}},ROAD],[{flags:{...base,[RECEIPT]:'1' as never}},ROAD],[{collected:['older-item']},ROAD],[{visited:[...oldCloudVisits,CACHE]},CLOUD],[{abilities:['wall']},CLOUD],[{bosses:[]},CLOUD]];
 for(const[extra,want]of cases){const ctx=await browser.newContext({baseURL,serviceWorkers:'block'});try{const page=await ctx.newPage();await watchNetWrites(page);const j=await cloudCacheBoot(page,{...extra,coins:89},CACHE),s=await cloudCacheRead(page);expect(s.room).toBe(want);expect(s.coins).toBe(89);const raw=await netRaw(page),n=await netWrites(page);expect(JSON.parse(raw!)).toMatchObject({room:CACHE,saveId:CACHE,coins:89});await j.drive([],4);expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);}finally{await ctx.close();}}
});
test('236 disposable prior Road real route, late Double and claim local only, no ordinary write',async({page},i)=>{
 await watchNetWrites(page);const j=await cloudCacheBoot(page),raw=await netRaw(page);await page.goto('/?world=expedition&hd=1&room='+ROAD+'&ab=wall,double');await page.waitForFunction(()=>!!(window as unknown as W).__game);await j.drive([],20);expect(await snowSlot(page)).toMatchObject({slot:-1,disposable:true});expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(0);
 await page.evaluate(()=>{const p=(window as unknown as W).__game.scene as Play;p.save.bosses.push('khurshed');});const h=continuousTrackKeys(j),c=await enter(j,h,i,true);await c.leap('good');await c.gallery();await claim(j,h,i,true);await noKit(j);await c.leave();expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(0);
});
