import { quietPassages } from './quiet-passages';
import {expect,test,type Page,type BrowserContext,type TestInfo} from '@playwright/test';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import type {SaveData} from '../src/game/save';
import {RIM_ECHO_END_LAYOUT} from '../src/world/echo-rim-end-route';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {safeTrack,captureTrack,watchNetWrites,netRaw,netWrites,type TrackNative,type Stroke} from './fixtures/pamir-track-native';
import {snowSlot} from './fixtures/pamir-track-ten-native';
import {CUT,ROAD,RECEIPT,oldEchoVisits,echoBoot,echoControl,continuousTrackKeys,L,R,D,J,U,C,V} from './fixtures/rim-echo-road-native';
quietPassages();
const END='rim_echo_end',PAY='design:rim_echo_payoff',PAT='find:rim_echo_end:pattern',A='KeyX';
type W=Window&{__game:Game};test.use({serviceWorkers:'block'});test.setTimeout(1200000);
const shot=(j:TrackNative,i:TestInfo,n:string)=>captureTrack(j,i,'238-'+n);
async function read(page:Page){
 const b=await import('./fixtures/rim-echo-road-native').then(m=>m.echoRead(page));
 const extra=await page.evaluate(({END,control})=>{const p=(window as unknown as W).__game.scene as Play;
  // The moving fighter is not fixed to the control's coordinate. Use the
  // actual in-bundle getter that Play uses for native Hook events, and verify
  // its unique authored control; the constructor name is minified in production.
  const candidate=p.echoEndTrial,actors=p.def.ents?.filter(e=>e.type==='rimEchoEndTrial')??[];
  const a=p.def.id===END&&actors.length===1&&actors[0]!.x===control[0]&&actors[0]!.y===control[1]&&candidate&&!candidate.dead?candidate:undefined;
  return {cd:p.attackCd,echoPattern:p.echoPattern,previewApproach:p.echoEndPreviewApproach,boss:!!p.bossActive,locked:p.lockedDoors,
   fight:a?{phase:a.phase,stage:a.stage,timer:a.timer,active:a.active,hp:a.hp,maxHp:a.maxHp,records:a.recordCount,index:a.replayIndex,hits:a.actualHits,contacts:a.replayContacts,apart:a.divergenceTicks,hook:a.hookWitness,cross:a.hookCrossed,earned:a.earned,claimed:a.claimed,cycles:a.completedCycles,x:a.cx/16,trace:a.samples.map(s=>[s.x,s.y,s.facing,s.slash!==null] as const)}:null};
 },{END,control:RIM_ECHO_END_LAYOUT.control});return {...b,...extra};
}
type S=Awaited<ReturnType<typeof read>>;
function control(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 const base=echoControl(j,h),r=()=>read(j.page),{fine,hop,drop,steer,g}=base;
 // All writes below are actual native input through h. Observation never changes actor/player fields.
 const until=async(want:(s:S)=>boolean,limit:number,k:string[]|((s:S)=>string[])=[])=>{let s=await r();for(let i=0;i<limit&&!want(s);i++){await h(typeof k==='function'?k(s):k,1);s=await r();}expect(want(s),JSON.stringify(s)).toBe(true);return s;};
 const phase=(p:string,n=300,k:string[]=[])=>until(s=>s.fight?.phase===p,n,k);
 const start=async()=>{await h([],4);await fine(18.5,31);await h([U],1);expect((await r()).fight).toMatchObject({active:true,stage:1,phase:'idle',hp:14});};
 const enter=async()=>{await fine(14.5,33);await h([],2);await until(s=>s.room===END,100,[D,J]);await until(s=>g(s,3),100,s=>steer(s,14.5));for(const f of [6,9,12])await drop(f);await until(s=>g(s,14),100,s=>steer(s,18.5));await fine(18.5,14);await fine(9.5,14);for(const f of [17,20,23,26,29,31])await drop(f);await fine(18.5,31);};
 const cross=async(right:boolean)=>{const dir=right?R:L,near=right?39.5:49.5,far=right?53.5:35.5;await fine(near,31);await h([],2);
  for(const ring of right?[41,47]:[47,41]){await h([dir,C],1);expect(await r()).toMatchObject({state:'hook',target:[ring+.5,25.5]});const s=await until(s=>s.state==='normal'&&s.vy===-5,65,[dir]);expect(s.state).toBe('normal');}
  await until(s=>right?s.x>=far:s.x<=far,120,[dir]);await until(s=>g(s,31),120,s=>steer(s,far,.4));await fine(far,31);};
 const strike=async()=>{for(let i=0;i<220;i++){const s=await r();if(s.fight?.phase!=='open')return;const d=s.fight.x-s.x;const m=Math.abs(d)>1.6?[d>0?R:L]:Math.abs(d)<.35?[d>0?L:R]:s.facing!==Math.sign(d)?[d>0?R:L]:s.cd<=0?[A]:[];await h(m,1);}expect((await r()).fight?.phase).not.toBe('open');};
 const first=async(i:TestInfo)=>{await phase('tell',150,[R]);const t=await r();expect(t.fight!.records).toBeGreaterThanOrEqual(60);expect(t.fight!.index).toBe(0);expect(t.fight!.trace.length).toBe(t.fight!.records);await shot(j,i,'recorded-path-tell');
  await fine(37.5,31);await phase('open',240);const o=await r();expect(o.fight!.apart).toBeGreaterThanOrEqual(20);expect(o.fight!.contacts).toBe(0);await shot(j,i,'real-divergence-open');await strike();
  for(let k=0;(await r()).fight?.stage===1&&k<3;k++){await fine(24.5,31);await phase('record',120);await phase('tell',150,[R]);await fine(37.5,31);await phase('open',240);await strike();}expect((await r()).fight?.stage).toBe(2);};
 const second=async(i:TestInfo)=>{for(let k=0;k<4;k++){const s=await r();if(s.fight!.earned)break;const right=s.x<40;await fine(right?38.5:50.5,31);await until(s=>['record','tell','replay'].includes(s.fight!.phase),150);await cross(right);expect((await r()).fight).toMatchObject({hook:true,cross:true});await shot(j,i,'real-opposite-bank');
   await fine(right?61.5:25.5,31);await phase('open',300);await strike();}
  const s=await r();expect(s.fight).toMatchObject({earned:true,claimed:false,hp:0,stage:2});expect(s.fight!.cycles).toBeGreaterThanOrEqual(2);expect(s.fight!.hits).toBeGreaterThan(0);expect(s.hp).toBe(5);if(s.x<40)await cross(true);await fine(80.5,31);};
 const retreat=async()=>{const s=await r();if(s.x>=49&&s.f===31){await fine(54.5,31);for(const f of [34,37,40,43,46,49])await drop(f);await fine(45.5,49);}if((await r()).f===49){await fine(35.5,49);for(const f of [46,43,40,37,34,31])await hop(35.5,f);}await fine(18.5,31);await fine(9.5,31);for(const f of [29,26,23,20,17,14])await hop(9.5,f);await fine(18.5,14);await fine(14.5,14);for(const f of [12,9,6,3])await hop(14.5,f);await h([],2);await until(s=>s.room===ROAD,100,[J]);await until(s=>g(s,33),150,s=>steer(s,17.5));await fine(17.5,33);};
 return {r,until,phase,fine,hop,drop,start,enter,cross,strike,first,second,retreat};
}
async function touch(j:TrackNative,ctx:BrowserContext):Promise<Stroke>{
 const t=new FannTouch(j.page,await ctx.newCDPSession(j.page));let held=0;
 return async(keys,n)=>{const x=keys.includes(L)?-42:keys.includes(R)?42:0,y=keys.includes(U)?-42:keys.includes(D)?42:0,bits=(x<0?BIT.left:x>0?BIT.right:0)|(y<0?BIT.up:y>0?BIT.down:0)|(keys.includes(J)?BIT.jump:0)|(keys.includes(C)?BIT.dash:0)|(keys.includes(V)?BIT.light:0)|(keys.includes(A)?BIT.attack:0);
 if(bits!==held){if(held)await t.releaseAtNextFrame();await j.page.waitForFunction(()=>(window as unknown as FannWindow).__game.input.touchMask===0);if(x||y)await t.stick(x,y);for(const [key,button] of [[J,'jump'],[C,'dash'],[V,'light'],[A,'attack']])if(keys.includes(key!))await t.button(button!);if(bits)await t.mask(bits);held=bits;}await j.drive([],n);};
}
async function oldEnd(page:Page,extra:Partial<SaveData>={}){return echoBoot(page,{room:END,saveId:CUT,visited:[...oldEchoVisits,ROAD,END],flags:{[RECEIPT]:1},...extra},END);}
async function descendFromRoad(j:TrackNative,h:Stroke,i:TestInfo){const old=echoControl(j,h);await old.oldUpper();await old.oldLip();await old.enter();expect((await old.read()).flags[RECEIPT]).toBeUndefined();await old.light();await old.hook();await old.land();await old.mark();await h([],3);await h([U],1);expect((await old.read()).flags[RECEIPT]).toBe(1);await old.rightDown();await shot(j,i,'actual-237-receipt-to-hatch');const c=control(j,h);await c.enter();expect(await c.r()).toMatchObject({room:END,...safeTrack,f:31,fight:{active:false,earned:false,hp:14}});return c;}
const combatInventory=(s:SaveData)=>({flags:s.flags,coins:s.coins,collected:s.collected,bosses:s.bosses,abilities:s.abilities,frescoes:s.frescoes});
async function claim(j:TrackNative,h:Stroke,i:TestInfo){const c=control(j,h),b=await snowSlot(j.page),n=await netWrites(j.page);expect(b.save.flags[PAY]).toBeUndefined();expect(b.save.collected).not.toContain(PAT);expect((await c.r()).echoPattern).toBe(false);await shot(j,i,'victory-before-claim');
 await h([],3);await h([U],1);const a=await snowSlot(j.page);expect(await c.r()).toMatchObject({echoPattern:true,toast:'Double’s pattern. +85 coins.',fight:{earned:true,claimed:true}});expect(a.save.flags).toEqual({...b.save.flags,[PAY]:1});expect(a.save.coins).toBe(b.save.coins+85);expect(a.save.collected).toEqual([...b.save.collected,PAT]);expect(a.save.bosses).toEqual(b.save.bosses);expect(a.save.abilities).toEqual(b.save.abilities);expect(a.save.frescoes).toEqual(b.save.frescoes);expect(a.other).toEqual(b.other);expect(await netWrites(j.page)).toBe(n+1);expect(a.json?.flags[PAY]).toBe(1);expect(a.json?.collected.filter(x=>x===PAT)).toHaveLength(1);
 await h([],3);await h([U],20);await h([],3);await h([U],1);await h([],3);expect(await netRaw(j.page)).toBe(a.raw);expect(await netWrites(j.page)).toBe(n+1);await shot(j,i,'actual-pattern-visible-after-claim');return a;}
async function noKit(j:TrackNative){await j.page.evaluate(()=>{((window as unknown as W).__game.scene as Play).save.abilities=[];});}
async function fromFoyer(c:ReturnType<typeof control>){await c.fine(9.5,14);for(const f of [17,20,23,26,29,31])await c.drop(f);await c.fine(18.5,31);}
test('238 ordinary real 237 approach then recorded delayed replay, two genuine Hook and sword phases, unique cosmetic +85 and safe dry reverse',async({page},i)=>{
 await watchNetWrites(page);const j=await echoBoot(page),h=continuousTrackKeys(j),c=await descendFromRoad(j,h,i);const raw=await netRaw(page),n=await netWrites(page),pre=await snowSlot(page);await c.start();await c.first(i);await c.second(i);expect(combatInventory((await snowSlot(page)).save)).toEqual(combatInventory(pre.save));expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);const paid=await claim(j,h,i);
 await noKit(j);await c.retreat();expect(await c.r()).toMatchObject({room:ROAD,...safeTrack,abilities:[],echoPattern:true});await shot(j,i,'actual-free-no-kit-reverse');await j.boot();expect((await c.r()).echoPattern).toBe(true);expect(await netRaw(page)).toBe(paid.raw);
});
test('238 stationary run times out, same route replay causes actual HP loss, abort resets and walking out pays nothing',async({page},i)=>{
 await watchNetWrites(page);const j=await oldEnd(page),h=continuousTrackKeys(j),c=control(j,h);await fromFoyer(c);const raw=await netRaw(page),n=await netWrites(page);await c.start();await c.fine(23.5,31);await c.phase('recover',200);expect((await c.r()).fight).toMatchObject({hits:0,cycles:0,earned:false,hp:14});
 // Leaving the arena during recover resets automatically before the control.
 await c.fine(18.5,31);await h([],3);expect((await c.r()).fight).toMatchObject({active:false,phase:'idle',records:0,hp:14,stage:1});
 // Independently verify the explicit fresh-Up cancel while still at the control.
 await c.start();await h([],3);await h([U],1);expect((await c.r()).fight).toMatchObject({active:false,phase:'idle',records:0,hp:14,stage:1});
 await c.start();await c.phase('tell',150,[R]);const end=(await c.r()).fight!.trace.at(-1)![0]!/16+5/16;
 // Stand on the recorded final body position; no attack / teleport / damage injection.
 await c.fine(end,31);const before=(await c.r()).hp;const hurt=await c.until(s=>s.hp<before,200);expect(hurt.hp).toBe(before-1);expect(hurt.fight?.contacts).toBe(1);await c.phase('recover',200);expect((await c.r()).fight).toMatchObject({earned:false,hits:0,cycles:0});await shot(j,i,'recorded-body-actual-hit');
 await c.fine(18.5,31);await h([],3);expect((await c.r()).fight).toMatchObject({active:false,hp:14,stage:1,records:0,contacts:0});expect((await c.r()).hp).toBe(before-1);
 await c.start();await c.fine(23.5,31);await c.fine(18.5,31);await c.retreat();expect((await c.r()).room).toBe(ROAD);expect((await c.r()).flags[PAY]).toBeUndefined();expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);
});
test('238 trusted rotated touch two phases and one award from legal old archive, no keyboard input during encounter',async({browser,baseURL},i)=>{
 const ctx=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});try{const page=await ctx.newPage();await auditTouches(page);await watchNetWrites(page);const j=await oldEnd(page),h=await touch(j,ctx),c=control(j,h),audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit),initial=await audit();await fromFoyer(c);const pre=await snowSlot(page);expect(pre.save.flags[RECEIPT]).toBe(1);expect(pre.save.flags[PAY]).toBeUndefined();expect(pre.save.collected).not.toContain(PAT);await c.start();await c.first(i);await c.second(i);expect(combatInventory((await snowSlot(page)).save)).toEqual(combatInventory(pre.save));await claim(j,h,i);await noKit(j);await c.retreat();await h([],3);expect(await audit()).toMatchObject({keyboard:initial.keyboard,synthetic:0,maxActive:2});expect(await page.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);}finally{await ctx.close();}
});
test('238 malformed prior archives deny scene, malformed pattern cannot display; raw ordinary slot persists',async({browser,baseURL})=>{
 const cases:Array<[Partial<SaveData>,boolean,boolean]>=[
  [{flags:{[RECEIPT]:1}},true,false],[{flags:{[RECEIPT]:'1' as never}},false,false],[{flags:{[RECEIPT]:true as never}},false,false],[{flags:{}},false,false],[{visited:[...oldEchoVisits,END]},false,false],[{visited:[...oldEchoVisits,ROAD]},false,false],
  [{flags:{[RECEIPT]:1,[PAY]:'1' as never},collected:[PAT]},true,false],[{flags:{[RECEIPT]:1,[PAY]:1},collected:[]},true,false],[{flags:{[RECEIPT]:1,[PAY]:1},collected:[PAT]},true,true]];
 for(const [extra,valid,pattern]of cases){const ctx=await browser.newContext({baseURL,serviceWorkers:'block'});try{const page=await ctx.newPage();await watchNetWrites(page);const j=await oldEnd(page,{coins:89,...extra}),s=await read(page),raw=await netRaw(page),n=await netWrites(page);expect(s.room===END).toBe(valid);expect(s.echoPattern).toBe(pattern);expect(s.coins).toBe(89);expect(JSON.parse(raw!)).toMatchObject({room:END,saveId:CUT,coins:89});await j.drive([],4);expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);}finally{await ctx.close();}}
});
test('238 direct disposable preview cannot manufacture old receipt or pay; ordinary save bytes protected',async({page},i)=>{
 await watchNetWrites(page);const j=await oldEnd(page),raw=await netRaw(page);await page.goto('/?world=expedition&hd=1&room='+END+'&ab=hook');await page.waitForFunction(()=>!!(window as unknown as W).__game);await j.drive([],20);expect(await snowSlot(page)).toMatchObject({slot:-1,disposable:true});const s=await read(page);expect(s.flags[RECEIPT]).toBeUndefined();expect(s.flags[PAY]).toBeUndefined();expect(s.echoPattern).toBe(false);if(s.room===END){const h=continuousTrackKeys(j),c=control(j,h);await fromFoyer(c);await h([],3);await h([U],1);await h([],20);expect((await c.r()).fight).toMatchObject({active:false,earned:false,claimed:false});await shot(j,i,'unqualified-preview');}expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(0);
});

test('238 actual disposable 237 mark grants transient admission, subsequent true fight local-only, no coin/pattern or ordinary write',async({page},i)=>{
 await watchNetWrites(page);const j=await echoBoot(page),raw=await netRaw(page);await page.goto('/?world=expedition&hd=1&room='+CUT+'&ab=light,hook');await page.waitForFunction(()=>!!(window as unknown as W).__game);await j.drive([],20);
 expect(await snowSlot(page)).toMatchObject({slot:-1,disposable:true});
 const h=continuousTrackKeys(j),old=echoControl(j,h),c=control(j,h);await old.oldUpper();await old.oldLip();await old.enter();expect((await c.r()).previewApproach).toBe(false);await old.light();await old.hook();await old.land();await old.mark();await h([],3);await h([U],1);
 expect((await c.r()).previewApproach).toBe(true);expect((await c.r()).flags[RECEIPT]).toBeUndefined();await old.rightDown();await c.enter();expect((await c.r()).fight).toMatchObject({phase:'idle',active:false,earned:false});
 const b=await snowSlot(page);await c.start();await c.first(i);await c.second(i);await h([],3);await h([U],1);const a=await snowSlot(page);expect((await c.r()).fight).toMatchObject({earned:true,claimed:true});expect((await c.r()).echoPattern).toBe(false);expect(a.save.coins).toBe(b.save.coins);expect(a.save.collected).toEqual(b.save.collected);expect(a.save.flags[PAY]).toBeUndefined();expect(a.save.flags[RECEIPT]).toBeUndefined();expect(a.raw).toBe(raw);expect(a.other).toEqual(b.other);expect(await netWrites(page)).toBe(0);
 await h([],3);await h([U],1);await noKit(j);await c.retreat();expect((await c.r()).room).toBe(ROAD);expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(0);
});
