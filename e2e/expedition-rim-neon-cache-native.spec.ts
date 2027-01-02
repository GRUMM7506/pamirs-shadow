import {installPureObservers,installLiveTaps} from './fixtures/preview-source-observers';
import {expect,test,type Page,type TestInfo} from '@playwright/test';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import type {SaveData} from '../src/game/save';
import type {RimNeonCacheClaim} from '../src/game/entities/rim-neon-cache';
import {TILE} from '../src/config';
import {RIM_NEON_CACHE_LAYOUT} from '../src/world/neon-rim-cache-route';
import {auditTouches,type FannWindow} from './fann-input';
import {wellBoot} from './fixtures/well-native';
import {safeTrack,captureTrack,watchNetWrites,netRaw,netWrites,type TrackNative,type Stroke} from './fixtures/pamir-track-native';
import {trackTenRead,snowSlot} from './fixtures/pamir-track-ten-native';
import {echoControl,echoTouch,continuousTrackKeys,L,R,D,J,U} from './fixtures/rim-echo-road-native';
import {GLYPH_CHARS,GLYPH_H,glyphDef,textWidth,wrapText} from '../src/gfx/font';
import {RIM_NEON_ROAD_ROOM as ROAD,RIM_NEON_ROAD_RECEIPT as BRIDGE} from '../src/world/neon-rim-road-route';
import {RIM_NEON_END_RECEIPT as TEA} from '../src/world/neon-rim-end-route';
import {RIM_NEON_CACHE_ROOM as CACHE,RIM_NEON_CACHE_GATE as GATE,RIM_NEON_CACHE_RECEIPT as PAY,RIM_NEON_CACHE_PLATE as PLATE} from '../src/world/neon-rim-cache-route';
const CALL='c_last_call',DONE='c_dispatch_done',PASS='pass:rim_neon_cache|rim_neon_road@x15,42.5';
const visits=['c_roof','c_market','c_shrine','c_teahouse','c_dispatch_room','c_dispatch_practice','c_dispatch_yard','c_dispatch_shaft','c_dispatch_switch','c_dispatch_window',CALL,ROAD];
const oldFlags={market_awning:1,c_dispatch_dash:1,c_dispatch_signal:1,c_dispatch_called:1,[DONE]:1};
const oldFindFlags={'design:rim_wind_cache':1,'design:rim_shift_payoff':1,'design:rim_court_cache':1,'design:rim_river_cache':1};
const oldFinds=['find:rim_wind_cache:guide_patch','find:rim_shift_end:shift_lantern','find:rim_court_cache:repair_slip','find:rim_river_cache:bark_bird'];
type W=Window&{__game:Game};
test.use({serviceWorkers:'block'});test.setTimeout(900_000);
const gate=(closed:boolean)=>expect.objectContaining({flag:GATE,x:29,y:6,w:1,h:5,closed,physical:closed,allowed:!closed});
const shot=(j:TrackNative,i:TestInfo,n:string)=>captureTrack(j,i,'242-'+n);
async function boot(page:Page,extra:Partial<SaveData>={},room=ROAD){const j=await wellBoot(page,{room,saveId:CALL,visited:[...visits,...(room===CACHE?[CACHE]:[])],abilities:['double'],bosses:[],coins:89,collected:['older-item'],flags:oldFlags,...extra},'en',false,{flashes:false,music:0,sfx:0,quality:0});await j.boot();return {...j,page};}
async function read(page:Page,render=false){
 const b=await trackTenRead(page,[],render),e=await page.evaluate(({CACHE,ROAD,render,claim,tile})=>{const g=(window as unknown as W).__game,p=g.scene as Play,q=p.player,a=p.neonCacheSeam;
 // Constructor names are minified in production. Require exactly one live
 // actor at the authored claim mount, with the original two state witnesses.
 const claims=p.def.id===CACHE?p.ents.filter(e=>e.x===claim[0]*tile&&e.y===claim[1]*tile&&'entered' in e&&'earned' in e):[];
 const c=claims[0] as RimNeonCacheClaim|undefined;
 if(p.def.id===CACHE&&(claims.length!==1||typeof c?.entered!=='boolean'||typeof c?.earned!=='boolean'))
  throw new Error(CACHE+': expected exactly one mounted live claim actor with boolean entered/earned; found '+claims.length);
 if(render){g.render(1);g.render(1);}
 return {facing:q.facing,left:q.x/16,right:(q.x+q.body.w)/16,doubleAvail:q.doubleAvail,
  seam:a?{phase:a.phase,reflection:a.reflectionWitness,visible:a.reflectionVisible(p),first:a.takeoffWitness,reversal:a.reversalWitness,double:a.doubleWitness,land:a.landingWitness,ready:a.gateReady,canCross:a.canCross(p)}:null,
  claim:p.def.id===CACHE&&c?{entered:c.entered,earned:c.earned}:null,
  slat:p.def.id===ROAD?[25,26,27].map(x=>p.map.raw(x,7)):null,cacheMarkers:p.ents.filter(e=>'to'in e&&e.to===CACHE&&'exitShown'in e&&e.exitShown===true).length,
  oldTrial:p.neonRoadTrial?{phase:p.neonRoadTrial.phase,earned:p.neonRoadTrial.earned}:null};
 },{CACHE,ROAD,render,claim:RIM_NEON_CACHE_LAYOUT.claim,tile:TILE});return {...b,...e};
}
async function mapRead(page:Page,render=true){await installPureObservers(page);const b=await read(page,render),e=await page.evaluate(async({CACHE,ROAD})=>{
 const p=(window as unknown as W).__game.scene as Play,wp='/__pamir_e2e_pure_observers.js',mp='/__pamir_e2e_pure_observers.js';
 const [world,map]=await Promise.all([import(/* @vite-ignore */wp),import(/* @vite-ignore */mp)]) as [typeof import('../src/world/world'),typeof import('../src/ui/worldmap')];
 const d=world.getRoom(CACHE),ri=map.roomInfos().get(ROAD),ci=map.roomInfos().get(CACHE);
 return {known:d?map.known(p,d):null,hiddenPair:!!ri?.hidden.some(e=>e.to===CACHE)&&!!ci?.hidden.some(e=>e.to===ROAD),
  publicPair:!!ri?.doors.some(e=>e.to===CACHE)||!!ci?.doors.some(e=>e.to===ROAD),passKey:ri?.hidden.find(e=>e.to===CACHE)?.key??null};
 },{CACHE,ROAD});return {...b,...e};}
type S=Awaited<ReturnType<typeof read>>;
function control(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 const base=echoControl(j,h),{fine,hop,drop}=base,r=()=>read(j.page);
 const g=(s:S,f:number)=>s.ground&&s.vy>=0&&s.f===f;
 const steer=(s:S,x:number,t=.2)=>Math.abs(s.x-x)<t?[]:[s.x<x?R:L];
 const until=async(want:(s:S)=>boolean,limit:number,keys:string[]|((s:S)=>string[])=[])=>{let s=await r();for(let i=0;i<limit&&!want(s);i++){await h(typeof keys==='function'?keys(s):keys,1);s=await r();}expect(want(s),JSON.stringify(s)).toBe(true);return s;};
 const align=async()=>{await fine(24.5,11);await h([L],1);await h([],12);expect(await r()).toMatchObject({room:ROAD,f:11,facing:-1,ground:true,wet:false});};
 const first=async()=>{await align();expect((await r()).seam).toMatchObject({visible:true,reflection:12,ready:false});await h([L,J],10);expect(await r()).toMatchObject({ground:false,seam:{phase:'flight',first:true,reversal:false,double:false,ready:false}});};
 const turn=async()=>{await h([R],9);await until(s=>s.seam?.reversal===true&&s.vx>0&&!s.ground,5,[R]);expect((await r()).doubleAvail).toBe(true);};
 const second=async()=>{await h([R,J],1);expect(await r()).toMatchObject({ground:false,doubleAvail:false,seam:{phase:'doubled',first:true,reversal:true,double:true,ready:false}});};
 const land=async()=>{await until(s=>s.seam?.land===true&&g(s,7),100,s=>[...steer(s,26.5),J]);await fine(26.5,7);expect(await r()).toMatchObject({room:ROAD,f:7,...safeTrack,seam:{phase:'ready',first:true,reversal:true,double:true,land:true,ready:true}});await until(s=>s.gates.some(a=>a.flag===GATE&&!a.closed&&!a.physical&&a.allowed),90);};
 const cross=async()=>{await until(s=>s.room===CACHE,140,[R]);await until(s=>g(s,28),120);await fine(4.5,28);expect(await mapRead(j.page)).toMatchObject({room:CACHE,known:'visited',hiddenPair:true,publicPair:false,passKey:PASS,claim:{entered:true,earned:false},flags:{[PASS]:1},...safeTrack,f:28});};
 const climb=async()=>{await fine(24.5,28);for(const f of [25,22,19,16,13,11])await hop(24.5,f);await fine(48.5,11);};
 const leave=async()=>{await fine(24.5,11);for(const f of [13,16,19,22,25,28])await drop(f);await fine(4.5,28);await until(s=>s.room===ROAD,120,[L]);await until(s=>s.gates.some(a=>a.flag===GATE&&a.closed&&a.physical),120,[L]);await fine(24.5,11);};
 const miss=async(kind:'single'|'early'|'late'|'no-reflection')=>{
  // Only real input; reset from caught f11 between attempts.
  await fine(24.5,11);
  if(kind==='no-reflection'){await h([R,J],12);await h([R],10);await h([R,J],1);await h([R],100);}
  else{await first();if(kind==='early'){await h([R],1);await h([R,J],1);}if(kind==='single')await h([R],20);if(kind==='late')await h([],80);}
  await h([],90);
  expect(await r()).toMatchObject({room:ROAD,ground:true,wet:false,hp:5,deaths:0,clip:false,seam:{ready:false,land:false},gates:expect.arrayContaining([gate(true)])});
  // A failed wrong-sequence jump may physically land on the f7 one-way;
  // it must still be locked. To reset, physically drop f7 to hard deck.
  if((await r()).f===7)await drop(11);
  await fine(24.5,11);
 };
 return {r,g,steer,until,fine,hop,drop,align,first,turn,second,land,cross,climb,leave,miss};
}
async function hidden(j:TrackNative,closed=true){const s=await mapRead(j.page);expect(s).toMatchObject({known:null,hiddenPair:true,publicPair:false,passKey:PASS,cacheMarkers:0});expect(s.preview).not.toBe(CACHE);expect(s.gates).toContainEqual(gate(closed));}
async function noKit(j:TrackNative){await j.page.evaluate(key=>{const p=(window as unknown as W).__game.scene as Play;p.save.abilities=[];Reflect.deleteProperty(p.save.flags,key);},DONE);}
async function enter(j:TrackNative,h:Stroke,i:TestInfo){
 const c=control(j,h);await c.fine(24.5,11);await hidden(j);const raw=await netRaw(j.page),n=await netWrites(j.page);
 // Snapshot cold sign with real right-facing pose, then reflected west-facing sign.
 await h([R],1);await h([],12);expect((await c.r()).seam?.visible).toBe(false);await shot(j,i,'unlit-glass-right');
 await c.align();expect((await c.r()).seam?.visible).toBe(true);await shot(j,i,'reflected-window-left');
 await c.first();await c.turn();await c.second();await shot(j,i,'genuine-double');await c.land();await hidden(j,false);expect(await netRaw(j.page)).toBe(raw);expect(await netWrites(j.page)).toBe(n);await shot(j,i,'real-f7-open-still-concealed');
 await c.cross();expect(await netWrites(j.page)).toBe(n+1);expect((await snowSlot(j.page)).json?.flags[PASS]).toBe(1);await shot(j,i,'actual-e795-entry');
 await c.climb();await shot(j,i,'workshop-plate-before');return c;
}
async function claim(j:TrackNative,h:Stroke,i:TestInfo){
 const before=await snowSlot(j.page),n=await netWrites(j.page);expect((await read(j.page)).claim).toMatchObject({entered:true,earned:false});expect(before.save.flags[PAY]).toBeUndefined();expect(before.save.collected).not.toContain(PLATE);
 await h([],3);await h([U],1);const paid=await snowSlot(j.page);expect((await read(j.page)).claim?.earned).toBe(true);
 expect(paid.json).toMatchObject({coins:before.save.coins+40,room:before.save.room,saveId:before.save.saveId,flags:{...before.save.flags,[PASS]:1,[PAY]:1},collected:[...before.save.collected,PLATE],abilities:before.save.abilities,bosses:before.save.bosses,frescoes:before.save.frescoes});
 expect(paid.save.flags).toEqual({...before.save.flags,[PAY]:1});expect(paid.save.flags[BRIDGE]).toBeUndefined();expect(paid.save.flags[TEA]).toBeUndefined();expect(paid.other).toEqual(before.other);expect(await netWrites(j.page)).toBe(n+1);
 await h([],3);await h([U],20);await h([],3);await h([U],1);await h([],3);expect(await netRaw(j.page)).toBe(paid.raw);expect(await netWrites(j.page)).toBe(n+1);await shot(j,i,'actual-plate-after');return paid;
}
// Observe actual atlas glyph draw calls, not merely raw translation strings.
const alphabet:Record<number,{char:string;w:number}>={};let atlasWidth=8;for(const char of new Set(GLYPH_CHARS())){const g=glyphDef(char)!;alphabet[atlasWidth-8]={char,w:g.w};atlasWidth+=g.w+1;}
async function actualWords(j:TrackNative){return j.page.evaluate(({glyphs,width,height})=>{const g=(window as unknown as W).__game,ctx=g.ctx,old=ctx.drawImage;const words:{text:string;x:number;y:number;scale:number}[]=[];let run:{image:CanvasImageSource;y:number;scale:number;next:number;index:number}|null=null;
 // Recover each glyph's actual destination scale and preserve the original
 // atlas identity/source rectangle and exact layout/space witnesses.
 const near=(a:number,b:number)=>Math.abs(a-b)<1e-6;
 ctx.drawImage=new Proxy(old,{apply(draw,context,args){
  const [image,sx,sy,sw,sh,x,y,dw,dh]=args,c=glyphs[Number(sx)],font=image as {width?:number;height?:number},scale=Number(dh)/height;
  if(args.length===9&&font.width===width&&font.height===height&&sy===0&&sh===height&&c&&c.w===sw&&scale>0&&Number.isFinite(scale)&&near(Number(dw),c.w*scale)){
   const gap=run?Number(x)-run.next:-1,space=near(gap,3*scale);
   if(run&&run.image===image&&run.y===y&&near(run.scale,scale)&&(near(gap,0)||space)){
    words[run.index]!.text+=(space?' ':'')+c.char;run.next=Number(x)+(c.w+1)*scale;
   }else{
    words.push({text:c.char,x:Number(x),y:Number(y),scale});run={image,y,scale,next:Number(x)+(c.w+1)*scale,index:words.length-1};
   }
  }else run=null;return Reflect.apply(draw,context,args);
 }});try{g.render(1);}finally{ctx.drawImage=old;}return words;},{glyphs:alphabet,width:atlasWidth,height:GLYPH_H});}
async function settle(j:TrackNative){await j.page.evaluate(()=>{(window as unknown as W).__game.render(1);});await j.drive([],22);await j.page.evaluate(()=>{(window as unknown as W).__game.render(1);});}
async function language(j:TrackNative,lang:'ru'|'tg'|'en'){await j.page.evaluate(async lang=>{const g=(window as unknown as W).__game;g.settings.lang=lang;g.saveSettings();},lang);}
const LABELS={en:['Finds','Spare sign plate','A familiar sign leads home.'],ru:['Находки','Сменная пластина','Знакомая вывеска ведёт домой.'],tg:['Ёдгориҳо','Лавҳаи ивазӣ','Лавҳаи шинос роҳ ба хонаро нишон медиҳад.']} as const;
const OLD={en:["Guides' patch",'Shift lantern','Repair slip','Bark bird'],ru:['Нашивка проводников','Фонарь смены','Расписка о ремонте','Птица из коры'],tg:['Нишони роҳбаладон','Чароғи навбат','Санади таъмир','Парандаи пӯсти дарахт']} as const;
function menu(j:TrackNative){return j.page.evaluate(()=>{const m=((window as unknown as W).__game.scene as Play).modal as unknown as {page?:string;sel?:number;tab?:number;items?:()=>string[]}|null;return m?{page:m.page,sel:m.sel,tab:m.tab,items:m.items?.()??[]}:null;});}
async function labels(j:TrackNative,lang:'en'|'ru'|'tg',paid:boolean,combined=false){
 const w=await actualWords(j),[tab,title,detail]=LABELS[lang];
 const mobile=await j.page.evaluate(()=>matchMedia('(pointer: coarse) and (max-width: 600px), (pointer: coarse) and (max-height: 600px)').matches);
 const tabY=mobile?27:28;
 if(!paid){expect(w.some(r=>r.text===title)).toBe(false);expect(w.some(r=>r.text===tab&&r.y===tabY)).toBe(combined);return;}
 // Six tab cells, the phone layout keeps the 1x glyph (author asked for a
 // smaller phone font, 2 Jan 2027) and raises the label 1px. Assert the live atlas destination against
 // that exact layout and the old panel-boundary/expected-text contract.
 const step=440/6,cx=Math.round(20+step*5.5),scale=mobile?Math.min(1,(step-13-4)/textWidth(tab)):1;
 const tabX=Math.round(cx-(textWidth(tab,scale)+13)/2+13);
 const ink=w.filter(r=>r.text===tab&&r.y===tabY&&r.x>=386&&r.x+textWidth(tab,r.scale)<=460&&Math.abs(r.scale-scale)<1e-6&&r.x===tabX);
 expect(ink,JSON.stringify(w)).toHaveLength(1);
 if(mobile)await test.info().attach('live-phone-finds-glyph-run',{body:JSON.stringify({lang,mobile,ink,expected:{x:tabX,y:tabY,scale}}),contentType:'application/json'});
 const y=combined?178:66;expect(w.some(r=>r.text===title&&r.x===84&&r.y===y+7&&r.scale===1&&r.x+textWidth(title,r.scale)<=450),JSON.stringify(w)).toBe(true);
 for(const [k,t] of wrapText(detail,340).entries())expect(w.some(r=>r.text===t&&r.x===84&&r.y===y+20+k*12&&r.scale===1&&r.x+textWidth(t,r.scale)<=450&&r.y+GLYPH_H<=232),JSON.stringify(w)).toBe(true);
 for(const ch of (tab+title+detail).replaceAll(' ',''))expect(glyphDef(ch),ch).toBeDefined();
 if(combined)for(const [card,old]of OLD[lang].entries())for(const [k,line]of wrapText(old,162).entries()){const x=30+(card%2)*216+36,y=58+Math.floor(card/2)*58+5+k*11;expect(w.some(r=>r.text===line&&r.x===x&&r.y===y&&r.x+textWidth(line)<=x+162),JSON.stringify(w)).toBe(true);}
}
async function journal(j:TrackNative,i:TestInfo,paid:boolean,combined=false){
 await language(j,'en');await j.drive(['Escape'],2);await j.drive([],12);await expect.poll(()=>menu(j),{timeout:12000}).toMatchObject({page:'main'});
 const m=await menu(j),idx=m!.items.findIndex(s=>/Journal|Журнал|Дафтар/i.test(s));expect(idx).toBeGreaterThanOrEqual(0);
 const delta=idx-(m?.sel??0);for(let n=0;n<Math.abs(delta);n++){await j.drive([delta<0?U:D],1);await j.drive([],5);}
 await j.drive(['Enter'],2);await j.drive([],10);expect(await menu(j)).toMatchObject({page:'journal',tab:0});await j.drive([L],1);await settle(j);expect(await menu(j)).toMatchObject({page:'journal',tab:paid||combined?5:4});
 for(const lang of ['en','ru','tg'] as const){await language(j,lang);await settle(j);await labels(j,lang,paid,combined);await shot(j,i,'journal-'+lang+'-'+(paid?'paid':'unpaid')+(combined?'-combined':''));}
 if(paid){for(const tab of [0,1,2,3,4,5]){await j.drive([R],1);await j.drive([],10);expect(await menu(j)).toMatchObject({tab});}}
 await language(j,'en');await j.drive(['Escape'],2);await j.drive([],10);await j.drive(['Escape'],2);await j.drive([],10);expect(await menu(j)).toBeNull();
}
test('242 real legal Road, reflected glass, reverse Double, physical hidden entrance, plate once and three localized journal tabs, no-kit return',async({page},i)=>{
 await watchNetWrites(page);const j=await boot(page),h=continuousTrackKeys(j);
 expect(await read(page)).toMatchObject({room:ROAD,abilities:['double'],flags:{[DONE]:1},f:11,...safeTrack});expect((await read(page)).flags[BRIDGE]).toBeUndefined();expect((await read(page)).flags[TEA]).toBeUndefined();
 await journal(j,i,false);const c=await enter(j,h,i),paid=await claim(j,h,i),n=await netWrites(page),raw=await netRaw(page);
 await journal(j,i,true);expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);
 await noKit(j);await c.leave();expect(await mapRead(page)).toMatchObject({room:ROAD,abilities:[],...safeTrack,coins:paid.save.coins,known:'visited',gates:expect.arrayContaining([gate(true)])});await shot(j,i,'actual-e796-no-kit');
 expect(await netRaw(page)).toBe(raw);await h([],3);await j.boot();expect((await read(page)).collected).toContain(PLATE);expect((await read(page)).flags[PAY]).toBe(1);expect(await netRaw(page)).toBe(raw);
});
test('242 real single, wrong direction/no reflection, early and late Double catch without discovery or reward then native retry succeeds',async({page},i)=>{
 await watchNetWrites(page);const j=await boot(page),h=continuousTrackKeys(j),c=control(j,h);await c.fine(24.5,11);const raw=await netRaw(page),n=await netWrites(page);
 for(const kind of ['single','early','late','no-reflection'] as const){await c.miss(kind);await hidden(j);expect((await c.r()).flags[PASS]).toBeUndefined();expect((await c.r()).flags[PAY]).toBeUndefined();expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);await shot(j,i,'actual-miss-'+kind);}
 await enter(j,h,i);await claim(j,h,i);
});
test('242 missing or malformed old dispatch/owned Double and forged visit-only cannot mint shortcut',async({page},i)=>{
 await watchNetWrites(page);const j=await boot(page,{visited:[...visits,CACHE]}),h=continuousTrackKeys(j),c=control(j,h);await c.fine(24.5,11);const raw=await netRaw(page),n=await netWrites(page);
 for(const [kit,done] of [[[],1],[['double'],true],[['double'],'1'],[['double'],2],[['double'],0]] as const){
  await page.evaluate(({kit,done,key})=>{const p=(window as unknown as W).__game.scene as Play;p.save.abilities=[...kit] as SaveData['abilities'];p.save.flags[key]=done as number;p.save.flags['ab:double']=1;},{kit,done,key:DONE});
  await c.align();await h([L,J],10);await h([R],9);await h([R,J],1);await h([R],90);await h([],10);
  expect(await read(page)).toMatchObject({room:ROAD,ground:true,wet:false,hp:5,deaths:0,clip:false,seam:{ready:false,land:false},gates:expect.arrayContaining([gate(true)])});await hidden(j);expect((await c.r()).flags[PAY]).toBeUndefined();expect((await c.r()).flags[PASS]).toBeUndefined();await shot(j,i,'cold-'+String(done)+'-'+kit.length);
  if((await c.r()).f===7)await c.drop(11);await c.fine(24.5,11);
 }
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);
});
test('242 lawful paid archive and five strict malformed combinations; no direct start can mint or overwrite',async({browser,baseURL})=>{
 const cases:Array<[unknown,unknown,string[],string[]|undefined,string]>=[[1,1,[PLATE],undefined,CACHE],[2,1,[PLATE],undefined,ROAD],['1',1,[PLATE],undefined,ROAD],[1,true,[PLATE],undefined,ROAD],[1,1,[],undefined,ROAD],[1,1,[PLATE],visits,ROAD]];
 for(const[pass,pay,collected,seen,want]of cases){const ctx=await browser.newContext({baseURL,serviceWorkers:'block'});try{const page=await ctx.newPage();await watchNetWrites(page);const j=await boot(page,{visited:seen??[...visits,CACHE],flags:{...oldFlags,[PASS]:pass as number,[PAY]:pay as number},collected,coins:129},CACHE),raw=await netRaw(page),n=await netWrites(page),s=await read(page);expect(s).toMatchObject({room:want,coins:129,collected});const before=JSON.parse(raw!);expect(before).toMatchObject({room:CACHE,saveId:CALL,coins:129,collected});expect(before.flags[PASS]).toBe(pass);expect(before.flags[PAY]).toBe(pay);await j.drive([],4);expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);}finally{await ctx.close();}}
});
test('242 five keepsakes still fit in real Finds tab with prior four historical cards in three languages',async({page},i)=>{
 await watchNetWrites(page);const j=await boot(page,{flags:{...oldFlags,...oldFindFlags,[PASS]:1,[PAY]:1},collected:[...oldFinds,PLATE],coins:129},CACHE),raw=await netRaw(page),n=await netWrites(page);
 expect((await read(page)).room).toBe(CACHE);await journal(j,i,true,true);expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);
});
test('242 unqualified disposable preview cannot earn gate or plate even with Double and exact motion; ordinary slot unchanged',async({page},i)=>{
 await watchNetWrites(page);const j=await boot(page),raw=await netRaw(page);await page.goto('/?world=expedition&hd=1&room='+ROAD+'&ab=double');await page.waitForFunction(()=>!!(window as unknown as W).__game);await j.drive([],20);expect(await snowSlot(page)).toMatchObject({slot:-1,disposable:true});expect((await read(page)).flags[DONE]).toBeUndefined();
 const h=continuousTrackKeys(j),c=control(j,h);if((await c.r()).room===ROAD){await c.align();await h([L,J],10);await h([R],9);await h([R,J],1);await h([R],90);await h([],10);expect(await c.r()).toMatchObject({room:ROAD,seam:{ready:false},gates:expect.arrayContaining([gate(true)])});await hidden(j);await shot(j,i,'unqualified-preview');}
 expect((await read(page)).flags[PAY]).toBeUndefined();expect((await read(page)).flags[PASS]).toBeUndefined();expect((await read(page)).collected).not.toContain(PLATE);expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(0);
 // Direct debug room is not actual e795. If accessible, actual native climb and Up cannot pay; if blocked, assert no mint.
 await page.goto('/?world=expedition&hd=1&room='+CACHE+'&ab=double');await page.waitForFunction(()=>!!(window as unknown as W).__game);await j.drive([],20);const k=continuousTrackKeys(j),d=control(j,k);if((await d.r()).room===CACHE){await d.fine(4.5,28);await d.climb();await k([],3);await k([U],1);expect((await d.r()).claim?.earned).not.toBe(true);}
 const s=await read(page);expect(s.flags[PAY]).toBeUndefined();expect(s.collected).not.toContain(PLATE);expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(0);
});
async function touchJournal(j:TrackNative,info:TestInfo,paid:boolean){
 const p=j.page,audit=()=>p.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit),before=await audit(),raw=await netRaw(p),writes=await netWrites(p);
 expect(await p.evaluate(()=>(window as unknown as FannWindow).__game.input.touchMask)).toBe(0);
 const tapControl=async(id:string)=>{
  const pt=await p.evaluate(id=>{const w=window as unknown as FannWindow,v=w.__view(),b=w.__touch.buttons().find(a=>a.id===id),box=document.getElementById('game')!.getBoundingClientRect();if(!b)throw Error('Missing actual touch control '+id);const u=(b.x+v.il)/v.w,t=(b.y+v.it)/v.h;return v.rot?{x:box.right-t*box.width,y:box.top+u*box.height}:{x:box.left+u*box.width,y:box.top+t*box.height};},id);
  await p.touchscreen.tap(pt.x,pt.y);await j.drive([],10);
 };
 const tapUi=async(x:number,y:number,kind:'row'|'tab')=>{
  await installLiveTaps(p);const r=await p.evaluate(async({x,y})=>{const w=window as unknown as W&{__view():{w:number;h:number;ox:number;oy:number;rot:boolean}},v=w.__view(),g=w.__game;g.render(1);g.render(1);const path='/__pamir_e2e_live_taps.js',m=await import(/* @vite-ignore */path) as typeof import('../src/ui/taps');const hit=m.hitTap(x+v.ox,y+v.oy);return {v,hit:hit?{ax:hit.ax,ay:hit.ay,noConfirm:hit.noConfirm??false}:null};},{x,y});
  expect(r.hit).not.toBeNull();if(kind==='tab')expect(r.hit).toMatchObject({ax:x,ay:y,noConfirm:true});else expect(r.hit?.noConfirm).toBe(false);
  const v=r.v,vp=p.viewportSize()!,k=Math.min((v.rot?vp.height:vp.width)/480,(v.rot?vp.width:vp.height)/270),u=(x+v.ox-v.w/2)*k,t=(y+v.oy-v.h/2)*k;
  await p.touchscreen.tap(vp.width/2+(v.rot?-t:u),vp.height/2+(v.rot?u:t));await j.drive([],3);await settle(j);
 };
 await tapControl('pause');await expect.poll(()=>menu(j)).toMatchObject({page:'main'});const main=await menu(j),items=main!.items,idx=items.findIndex(s=>/Journal|Журнал|Дафтар/i.test(s));expect(idx).toBeGreaterThanOrEqual(0);
 const y=await p.evaluate(i=>(((window as unknown as W).__game.scene as Play).modal as import('../src/ui/pause').PauseMenu).mainRowY(i)+5,idx);await tapUi(100,y,'row');await expect.poll(()=>menu(j)).toMatchObject({page:'journal',tab:0});
 if(paid){await tapUi(423,28,'tab');expect(await menu(j)).toMatchObject({tab:5});await labels(j,'en',true);await shot(j,info,'touch-actual-finds');await tapUi(350,28,'tab');expect(await menu(j)).toMatchObject({tab:4});}
 else{await tapUi(416,28,'tab');expect(await menu(j)).toMatchObject({tab:4});await labels(j,'en',false);await shot(j,info,'touch-summary-before');}
 await tapControl('back');await expect.poll(()=>menu(j)).toMatchObject({page:'main'});await tapControl('back');await expect.poll(()=>menu(j)).toBeNull();
 // The tap hit list is rebuilt in render, not update.
 const controls=await p.evaluate(()=>{const w=window as unknown as FannWindow;w.__game.render(1);w.__game.render(1);return {ids:w.__touch.buttons().map(b=>b.id),mask:w.__game.input.touchMask};});
 expect(controls).toMatchObject({ids:expect.arrayContaining(['jump','pause']),mask:0});
 expect(await netRaw(p)).toBe(raw);expect(await netWrites(p)).toBe(writes);expect(await audit()).toMatchObject({keyboard:before.keyboard,synthetic:0});
}
test('242 trusted rotated touch real reflection, reversed Double, actual open e795, claim, native touch journal and cold e796',async({browser,baseURL},i)=>{
 const ctx=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});try{
  const page=await ctx.newPage();await auditTouches(page);await watchNetWrites(page);const j=await boot(page),audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit),base=await audit(),h=await echoTouch(j,ctx);
  await touchJournal(j,i,false);const c=await enter(j,h,i),paid=await claim(j,h,i);await h([],3);await touchJournal(j,i,true);await noKit(j);await c.leave();await h([],3);
  expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});expect(await page.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);
  expect(await c.r()).toMatchObject({room:ROAD,abilities:[],...safeTrack,coins:paid.save.coins,gates:expect.arrayContaining([gate(true)])});await shot(j,i,'portrait-actual-cold-return');
 }finally{await ctx.close();}
});
test('242 paid repeat genuine hidden opening, actual e796 and e795 with same kit never duplicates plate',async({page},i)=>{
 await watchNetWrites(page);const j=await boot(page),h=continuousTrackKeys(j),c=await enter(j,h,i),paid=await claim(j,h,i);
 await c.leave();expect(await mapRead(page)).toMatchObject({room:ROAD,known:'visited',abilities:['double'],flags:{[DONE]:1,[PASS]:1,[PAY]:1},gates:expect.arrayContaining([gate(true)])});
 await c.first();await c.turn();await c.second();await c.land();const open=await mapRead(page);expect(open.known).toBe('visited');
 await c.until(s=>s.room===CACHE,140,[R]);await c.until(s=>c.g(s,28),120);await c.fine(4.5,28);await c.climb();
 const raw=await netRaw(page),n=await netWrites(page);await h([],3);await h([U],1);await h([],3);const again=await snowSlot(page);
 expect(again.save.coins).toBe(paid.save.coins);expect(again.save.collected.filter(x=>x===PLATE)).toHaveLength(1);expect(again.save.flags[PAY]).toBe(1);expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);await shot(j,i,'actual-repeat-paid-cradle');
});
