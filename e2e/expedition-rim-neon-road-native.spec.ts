import {expect,test,type Page,type TestInfo} from '@playwright/test';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import type {SaveData} from '../src/game/save';
import {T} from '../src/engine/tilemap';
import {auditTouches,type FannWindow} from './fann-input';
import {wellBoot} from './fixtures/well-native';
import {safeTrack,captureTrack,watchNetWrites,netRaw,netWrites,type TrackNative,type Stroke} from './fixtures/pamir-track-native';
import {trackTenRead,snowSlot} from './fixtures/pamir-track-ten-native';
import {echoControl,echoTouch,continuousTrackKeys,L,R,D,J,U,C} from './fixtures/rim-echo-road-native';
import {RIM_NEON_ROAD_ROOM as ROAD,RIM_NEON_ROAD_GATE as GATE,RIM_NEON_ROAD_RECEIPT as PAY,RIM_NEON_ROAD_LAYOUT} from '../src/world/neon-rim-road-route';
const CALL='c_last_call',DONE='c_dispatch_done';
const visits=['c_roof','c_market','c_shrine','c_teahouse','c_dispatch_room','c_dispatch_practice','c_dispatch_yard','c_dispatch_shaft','c_dispatch_switch','c_dispatch_window',CALL];
const oldFlags={market_awning:1,c_dispatch_dash:1,c_dispatch_signal:1,c_dispatch_called:1,[DONE]:1};
type W=Window&{__game:Game};test.use({serviceWorkers:'block'});test.setTimeout(1200000);
const gate=(closed:boolean)=>expect.objectContaining({flag:GATE,x:59,y:6,w:1,h:5,closed,physical:closed,allowed:!closed});
const shot=(j:TrackNative,i:TestInfo,n:string)=>captureTrack(j,i,'240-'+n);
async function boot(page:Page,extra:Partial<SaveData>={},room=CALL){const j=await wellBoot(page,{room,saveId:CALL,visited:[...visits,...(room===ROAD?[ROAD]:[])],abilities:['dash','double'],bosses:[],coins:89,collected:['older-item'],flags:oldFlags,...extra},'en',false,{flashes:false,music:0,sfx:0});await j.boot();return {...j,page};}
async function read(page:Page,render=false){
 const b=await trackTenRead(page,[],render),e=await page.evaluate(({CALL,ROAD,control})=>{const p=(window as unknown as W).__game.scene as Play,q=p.player;
 // Same in-bundle actor Play dispatches Dash and Double events to; never
 // depend on a minified class name or infer the witness from saved flags.
 const candidate=p.neonRoadTrial,actors=p.def.ents?.filter(e=>e.type==='rimNeonRoadTrial')??[];
 const a=p.def.id===ROAD&&actors.length===1&&actors[0]!.x===control[0]&&actors[0]!.y===control[1]&&candidate&&!candidate.dead&&candidate.x===control[0]*16&&candidate.y===control[1]*16?candidate:undefined;
 return {facing:q.facing,left:q.x/16,right:(q.x+q.body.w)/16,dashAvail:q.dashAvail,doubleAvail:q.doubleAvail,dashT:q.dashT,
  trial:a?{phase:a.phase,dash:a.dashWitness,distance:a.dashDistance,double:a.doubleWitness,beam:a.beamCleared,land:a.landingWitness,earned:a.earned}:null,
  old:p.def.id===CALL?{collar:Array.from({length:30},(_,i)=>p.map.raw(54+i%6,6+Math.floor(i/6))),brackets:[p.map.raw(49,19),p.map.raw(44,16),...Array.from({length:3},(_,i)=>p.map.raw(40+i,13))],glass:Array.from({length:8},(_,i)=>p.map.raw(54+i%4,18+Math.floor(i/4))),actors:p.def.ents?.filter(e=>e.type==='lastCall').map(e=>[e.x,e.y,!!e.crank])}:null,
  future:p.def.id===ROAD?{end:[40,41,42,43,44].map(y=>p.map.raw(59,y)),cache:[6,7,8,9,10].map(y=>p.map.raw(29,y)),gap:Array.from({length:10},(_,i)=>p.map.raw(25+i,27)),beam:[28,29,30,31].map(x=>p.map.raw(x,20)),markers:p.ents.filter(e=>'to'in e&&(e.to==='rim_neon_end'||e.to==='rim_neon_cache')).length}:null};
 },{CALL,ROAD,control:RIM_NEON_ROAD_LAYOUT.control});return {...b,...e};
}
type S=Awaited<ReturnType<typeof read>>;
function control(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 const base=echoControl(j,h),{fine,hop,g,steer}=base,r=()=>read(j.page);
 const until=async(want:(s:S)=>boolean,limit:number,k:string[]|((s:S)=>string[])=[])=>{let s=await r();for(let i=0;i<limit&&!want(s);i++){await h(typeof k==='function'?k(s):k,1);s=await r();}expect(want(s),JSON.stringify(s)).toBe(true);return s;};
 const ladder=async(x:number,fs:readonly number[],up:boolean)=>{const last=fs.at(-1)!;for(let i=0;i<fs.length&&!g(await r(),last);i++){const s=await r(),from=s.f;expect(s.ground).toBe(true);await h([],2);await h(up?[J]:[D,J],1);let ticks=0;const land=await until(s=>s.ground&&s.vy>=0&&(up?s.f<from:s.f>from)&&fs.includes(s.f),120,s=>[...steer(s,x,.15),...(up&&ticks++<22?[J]:[])]);await fine(x,land.f);}expect(g(await r(),last)).toBe(true);};
 const fromStart=async()=>{await fine(7.5,11);await ladder(7.5,[14,17,20,23,25,27],false);await fine(20.5,27);};
 const takeoff=async(t=22)=>{await fine(22.5,27);await until(s=>s.x>=24.5,100,[R]);await h([R,J],t);};
 const dash=async()=>{await h([R,C],1);expect(await r()).toMatchObject({state:'dash',dashAvail:false});await until(s=>s.state==='normal',40,[R]);};
 const second=async()=>{await h([R,J],1);expect((await r()).doubleAvail).toBe(false);};
 const success=async(i:TestInfo)=>{await takeoff();expect((await r()).trial).toMatchObject({phase:'flight',dash:false,double:false});await shot(j,i,'real-first-flight');await dash();const d=await r();expect(d.trial).toMatchObject({phase:'afterDash',dash:true,double:false});expect(d.trial!.distance).toBeGreaterThanOrEqual(32);await until(s=>s.left>=32&&s.vy>=0,20,[R]);expect((await r()).doubleAvail).toBe(true);await second();expect((await r()).trial).toMatchObject({phase:'doubled',dash:true,double:true});await shot(j,i,'real-consumed-double');await until(s=>g(s,22),120,[R,J]);const s=await r();expect(s.trial).toMatchObject({phase:'landed',dash:true,double:true,beam:true,land:true,earned:false});expect(s.x).toBeGreaterThanOrEqual(35);expect(s.x).toBeLessThan(50);await shot(j,i,'real-target-cornice');};
 const toRead=async()=>{await fine(51.5,22);await ladder(51.5,[25,28,31,33,36,39,42,44,45],false);await fine(56.5,45);};
 const lowerReturn=async()=>{await fine(51.5,45);await ladder(51.5,[44,42,39,36,33],true);await fine(7.5,33);await ladder(7.5,[32,30,27,25,23,20,17,14,11],true);await fine(4.5,11);};
 const retry=async()=>{await fine(7.5,33);await ladder(7.5,[32,30,27],true);await fine(20.5,27);};
 const miss=async(kind:'noDash'|'noDouble'|'earlyDouble')=>{await takeoff();if(kind==='noDash'){await h([R],1);await second();}if(kind==='noDouble')await dash();if(kind==='earlyDouble'){await h([R],1);await second();await h([R,J],8);await dash();}const s=await until(s=>s.ground&&s.vy>=0,160,s=>steer(s,31.5,.2));expect(s).toMatchObject({...safeTrack,f:33,trial:{land:false,earned:false,dash:false,double:false}});};
 const oldDouble=async(x:number,f:number)=>{await h([],3);for(let t=0;t<20;t++){const s=await r();await h([...steer(s,x),J],1);}await h(steer(await r(),x),1);await h([...steer(await r(),x),J],1);expect((await r()).doubleAvail).toBe(false);let ticks=0;await until(s=>g(s,f)&&Math.abs(s.x-x)<=.25,120,s=>[...steer(s,x),...(ticks++<22?[J]:[])]);await h([],3);};
 const oldApproach=async()=>{await fine(46.5,22);await hop(49.5,19);await oldDouble(44.5,16);await oldDouble(41.5,13);await fine(42.5,13);await h([R,J],12);await dash();await h([R],2);await second();await until(s=>g(s,11)&&s.x>=54,120,s=>[...steer(s,56.5),J]);await fine(56.5,11);};
 const enter=async()=>{await until(s=>s.room===ROAD,140,[R]);await until(s=>g(s,11),100);await fine(4.5,11);expect(await r()).toMatchObject({room:ROAD,...safeTrack,f:11,trial:{phase:'idle',earned:false},future:{end:Array(5).fill(T.EMPTY),cache:Array(5).fill(T.EMPTY),gap:Array(10).fill(T.EMPTY),beam:Array(4).fill(T.SOLID),markers:0},gates:expect.arrayContaining([expect.objectContaining({flag:'design:rim_neon_approach',x:59,y:40,closed:true,physical:true,allowed:false}),expect.objectContaining({flag:'rim_neon_cache:shutter',x:29,y:6,closed:true,physical:true,allowed:false})])});};
 const leave=async()=>{await fine(4.5,11);await until(s=>s.room===CALL,140,[L]);await until(s=>s.gates.some(a=>a.flag===GATE&&a.closed&&a.physical)&&s.x<59,120,[L]);await until(s=>s.x<53.5,100,[L]);await until(s=>g(s,22),150,s=>steer(s,52.5,.3));await fine(46.5,22);};
 return {r,until,fine,ladder,fromStart,takeoff,dash,second,success,toRead,lowerReturn,retry,miss,oldApproach,enter,leave};
}
async function oldCall(j:TrackNative,h:Stroke,i:TestInfo){const c=control(j,h);expect(await c.r()).toMatchObject({room:CALL,...safeTrack,f:22,old:{collar:Array(30).fill(T.EMPTY),brackets:Array(5).fill(T.ONEWAY),glass:Array(8).fill(T.FAKE),actors:[[46,21,true],[43,27,false]]},gates:expect.arrayContaining([gate(false)])});await c.oldApproach();await shot(j,i,'original-brackets-new-collar');await c.enter();await shot(j,i,'actual-entry');return c;}
async function kit(j:TrackNative,a:SaveData['abilities']){await j.page.evaluate(a=>{((window as unknown as W).__game.scene as Play).save.abilities=a;},a);}
async function claim(j:TrackNative,h:Stroke,i:TestInfo,preview=false){const c=control(j,h),b=await snowSlot(j.page),n=await netWrites(j.page);expect((await c.r()).trial).toMatchObject({phase:'landed',land:true,earned:false});expect(b.save.flags[PAY]).toBeUndefined();await h([],3);await h([U],1);const a=await snowSlot(j.page);expect(await c.r()).toMatchObject({toast:'The bridge is crossed.',trial:{phase:'earned',earned:true}});expect(a.save.flags).toEqual(preview?b.save.flags:{...b.save.flags,[PAY]:1});expect(a.save.coins).toBe(b.save.coins);expect(a.save.collected).toEqual(b.save.collected);expect(a.save.bosses).toEqual(b.save.bosses);expect(a.save.frescoes).toEqual(b.save.frescoes);expect(a.save.abilities).toEqual(b.save.abilities);expect(a.other).toEqual(b.other);expect(await netWrites(j.page)).toBe(n+(preview?0:1));if(preview)expect(a.raw).toBe(b.raw);else expect(a.json?.flags[PAY]).toBe(1);
 await h([],3);await h([U],20);await h([],3);await h([U],1);await h([],3);expect(await netRaw(j.page)).toBe(a.raw);expect(await netWrites(j.page)).toBe(n+(preview?0:1));await shot(j,i,'real-fastening-receipt');return a;}
test('240 actual old crank-brackets, new full Dash then owned Double, read once and dry no-kit reverse',async({page},i)=>{
 await watchNetWrites(page);const j=await boot(page),h=continuousTrackKeys(j),c=await oldCall(j,h,i),b=await snowSlot(page),n=await netWrites(page);await c.fromStart();await c.success(i);await c.toRead();const pre=await snowSlot(page);expect(pre.save.flags).toEqual(b.save.flags);expect(pre.save.collected).toEqual(b.save.collected);expect(pre.save.coins).toBe(b.save.coins);expect(pre.save.bosses).toEqual(b.save.bosses);expect(pre.save.frescoes).toEqual(b.save.frescoes);expect(pre.raw).toBe(b.raw);expect(await netWrites(page)).toBe(n);const paid=await claim(j,h,i);await kit(j,[]);await c.lowerReturn();await c.leave();expect(await c.r()).toMatchObject({room:CALL,...safeTrack,f:22,abilities:[],gates:expect.arrayContaining([gate(true)])});await shot(j,i,'actual-no-kit-original-crank');await j.boot();expect((await read(page)).flags[PAY]).toBe(1);expect(await netRaw(page)).toBe(paid.raw);
});
test('240 trusted rotated touch original authored bracket jumps, Dash+Double then actual claim and no-kit lower service',async({browser,baseURL},i)=>{
 const ctx=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});try{const page=await ctx.newPage();await auditTouches(page);await watchNetWrites(page);const j=await boot(page),h=await echoTouch(j,ctx),audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit),before=await audit();const c=await oldCall(j,h,i);await c.fromStart();await c.success(i);await c.toRead();await claim(j,h,i);await kit(j,[]);await c.lowerReturn();await c.leave();await h([],3);expect(await audit()).toMatchObject({keyboard:before.keyboard,synthetic:0,maxActive:2});expect(await page.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);await shot(j,i,'portrait-real-return');}finally{await ctx.close();}
});
test('240 real missing Dash, no second, early Double before Dash each catch safely then retry; no receipt on failed route',async({page},i)=>{
 await watchNetWrites(page);const j=await boot(page,{},ROAD),h=continuousTrackKeys(j),c=control(j,h);expect((await c.r()).room).toBe(ROAD);await c.fromStart();const raw=await netRaw(page),n=await netWrites(page);for(const k of ['noDash','noDouble','earlyDouble'] as const){await c.miss(k);expect((await c.r()).flags[PAY]).toBeUndefined();expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);await shot(j,i,k+'-actual-dry-catch');await c.retry();}await c.success(i);await c.toRead();await claim(j,h,i);
});
test('240 strict old gate owned Double and numeric Done, reverse from start without abilities; Dash-less Double ownership is allowed at entrance only',async({page},i)=>{
 await watchNetWrites(page);const j=await boot(page),h=continuousTrackKeys(j),c=control(j,h);await c.oldApproach();const raw=await netRaw(page),n=await netWrites(page);for(const [value,abilities]of [[1,['dash']],['1',['dash','double']],[true,['dash','double']],[2,['dash','double']],[0,['dash','double']]] as const){await page.evaluate(({value,abilities,DONE})=>{const p=(window as unknown as W).__game.scene as Play;p.save.abilities=[...abilities];p.save.flags[DONE]=value as number;p.save.flags['ab:double']=1;},{value,abilities,DONE});await h([],60);expect((await c.r()).gates).toContainEqual(gate(true));await h([R],100);expect((await c.r()).room).toBe(CALL);expect((await c.r()).visits).not.toContain(ROAD);await c.fine(56.5,11);}
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);await page.evaluate(({DONE,v})=>{const p=(window as unknown as W).__game.scene as Play;p.save.abilities=['double'];p.save.flags[DONE]=v;delete p.save.flags['ab:double'];},{DONE,v:JSON.parse(raw!).flags[DONE]});await c.until(s=>s.gates.some(g=>g.flag===GATE&&!g.closed&&!g.physical&&g.allowed),65);await c.enter();await c.fromStart();await c.miss('noDash');expect((await c.r()).flags[PAY]).toBeUndefined();await c.retry();await c.fine(7.5,27);await c.ladder(7.5,[25,23,20,17,14,11],true);await kit(j,[]);await c.leave();expect(await c.r()).toMatchObject({room:CALL,...safeTrack,abilities:[]});expect((await c.r()).flags[PAY]).toBeUndefined();await shot(j,i,'cold-return-after-no-dash');
});
test('240 strict old Road imports, exact numeric flag and owned Double, malformed archives do not rewrite raw ordinary bytes',async({browser,baseURL})=>{
 const cases:Array<[Partial<SaveData>,string,number|null]>=[
  [{},ROAD,11],[{flags:{...oldFlags,[PAY]:1}},ROAD,11],
  [{flags:{...oldFlags,[DONE]:'1' as never}},CALL,28],[{flags:{...oldFlags,[DONE]:true as never}},CALL,28],[{flags:{...oldFlags,[DONE]:2}},CALL,28],
  [{abilities:['dash']},CALL,22],[{visited:visits},CALL,22],[{visited:visits.filter(v=>v!==CALL)},'c_roof',null]];
 for(const[extra,want,floor]of cases){const ctx=await browser.newContext({baseURL,serviceWorkers:'block'});try{
  const page=await ctx.newPage();await watchNetWrites(page);const j=await boot(page,extra,ROAD),s=await read(page),raw=await netRaw(page),n=await netWrites(page);
  expect(s.room).toBe(want);if(floor!==null)expect(s).toMatchObject({ground:true,clip:false,f:floor});
  expect(s.coins).toBe(89);expect(JSON.parse(raw!)).toMatchObject({room:ROAD,saveId:CALL,coins:89});
  if(extra.flags&&Object.hasOwn(extra.flags,DONE))expect(JSON.parse(raw!).flags[DONE]).toBe(extra.flags[DONE]);
  await j.drive([],4);expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);
 }finally{await ctx.close();}}
});
test('240 direct unqualified disposable preview does not create canonical Done or pay new proof',async({page},i)=>{
 await watchNetWrites(page);const j=await boot(page),raw=await netRaw(page);await page.goto('/?world=expedition&hd=1&room='+ROAD+'&ab=dash,double');await page.waitForFunction(()=>!!(window as unknown as W).__game);await j.drive([],20);expect(await snowSlot(page)).toMatchObject({slot:-1,disposable:true});expect((await read(page)).flags[DONE]).toBeUndefined();const c=control(j,continuousTrackKeys(j));if((await c.r()).room===ROAD){await c.fromStart();await c.takeoff();await c.dash();await c.until(s=>s.left>=32&&s.vy>=0,20,[R]);await c.second();await c.until(s=>s.ground&&s.vy>=0,160,[R,J]);expect((await c.r()).trial).toMatchObject({earned:false,land:false});await shot(j,i,'unqualified-preview-exact-motion');}expect((await c.r()).flags[PAY]).toBeUndefined();expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(0);
});
test('240 original Call archived without valid completed dispatch uses west supported floor; established Done uses real crank',async({browser,baseURL})=>{
 for(const [value,floor,x]of [[1,22,46.5],[0,28,3.5],[2,28,3.5],['1',28,3.5],[true,28,3.5],[undefined,28,3.5]] as const){
  const ctx=await browser.newContext({baseURL,serviceWorkers:'block'});try{const page=await ctx.newPage();await watchNetWrites(page);
   const flags:Record<string,number>={...oldFlags};if(value===undefined)Reflect.deleteProperty(flags,DONE);else flags[DONE]=value as number;
   const j=await boot(page,{flags}),s=await read(page),raw=await netRaw(page),n=await netWrites(page);expect(s).toMatchObject({room:CALL,...safeTrack,f:floor,x,gates:expect.arrayContaining([gate(value!==1)])});
   expect(s.flags[DONE]).toBe(value);expect(s.flags.c_caller_met).toBeUndefined();expect(s.flags.c_caller_shutter).toBeUndefined();expect(JSON.parse(raw!)).toMatchObject({room:CALL,saveId:CALL,coins:89});expect(JSON.parse(raw!).flags[DONE]).toBe(value);
   await j.drive([],4);expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);
  }finally{await ctx.close();}
 }
});
test('240 direct legal archive at start then no-kit reverse, without proof or ordinary write',async({page},i)=>{
 await watchNetWrites(page);const j=await boot(page,{},ROAD),c=control(j,continuousTrackKeys(j)),raw=await netRaw(page),n=await netWrites(page);
 expect(await c.r()).toMatchObject({room:ROAD,...safeTrack,f:11});await kit(j,[]);await c.leave();expect(await c.r()).toMatchObject({room:CALL,...safeTrack,f:22,abilities:[],gates:expect.arrayContaining([gate(true)])});
 expect((await c.r()).flags[PAY]).toBeUndefined();expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);await shot(j,i,'cold-return-from-start');
});
