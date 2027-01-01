import { quietPassages } from './quiet-passages';
import {installLiveTaps} from './fixtures/preview-source-observers';
import {expect,test,type TestInfo,type Page} from '@playwright/test';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import type {SaveData} from '../src/game/save';
import {auditTouches,type FannWindow} from './fann-input';
import {captureTrack,safeTrack,netRaw,netWrites,watchNetWrites,type TrackNative,type Stroke} from './fixtures/pamir-track-native';
import {snowSlot} from './fixtures/pamir-track-ten-native';
import {CLOUD,ROAD,END,APPROACH,RECEIPT,oldCloudVisits,cloudEndBoot,cloudEndArchive,cloudEndRead,cloudEndTravelList,cloudEndControl,windTouch,continuousTrackKeys,U,J} from './fixtures/rim-cloud-end-native';
import {cw,fine,oldLookout,cloudRoof,enterRoof,launch,fly,readStand} from './fixtures/rim-cloud-road-native';
import {GLYPH_CHARS,GLYPH_H,glyphDef,textWidth,wrapText} from '../src/gfx/font';
import {ZONES} from '../src/world/zones';
quietPassages();
type W=Window&{__game:Game};test.use({serviceWorkers:'block'});test.setTimeout(900000);
const shot=(j:TrackNative,i:TestInfo,n:string)=>captureTrack(j,i,'235-'+n);
const gate=(cold:boolean)=>expect.objectContaining({flag:APPROACH,x:73,y:0,w:4,h:1,closed:cold,physical:cold,allowed:!cold});
const birdReceipt='design:rim_river_cache',birdKey='find:rim_river_cache:bark_bird';
const restLabels={en:['Samovar','Rest a while','Stand up'],ru:['Самовар','Отдохнуть ещё','Встать'],tg:['Самовор','Боз дам гирифтан','Бархостан']} as const;
const keeperStrings={
 en:['Tea keeper','Salt leaves white traces on our hands. Water is scarce, but a guest will always find some. Take your time: anyone who arrived on foot deserves hot tea.'],
 ru:['Чайханщик','Соль оставляет на руках белые следы. Мыть их здесь нечем, зато гостю всегда найдётся немного воды. Не спеши: тот, кто дошёл пешком, заслужил горячий чай.'],
 tg:['Чойхоначӣ','Намак дар дастҳо изи сафед мегузорад. Барои шустан об кам аст, аммо ба меҳмон ҳамеша каме об мерасад. Шитоб накун: касе ки пиёда омад, сазовори чойи гарм аст.']
} as const;
const views={
 en:['Views','Oqsukon','Tea house above the salt flats','White salt flats below. The road to hot tea.'],
 ru:['Виды','Оқсукон','Чайхана над солончаками','Белые солончаки внизу. Дорога к тёплому чаю.'],
 tg:['Манзара','Оқсукон','Чойхона болои шӯразор','Шӯразорҳои сафед дар поён. Роҳ ба сӯи чойи гарм.']
} as const;
const baseTabs={
 en:['Frescoes','Quests','People','Guardians','Summary'],
 ru:['Фрески','Задания','Люди','Стражи','Итоги'],
 tg:['Нақшҳо','Супориш','Одамон','Посбонон','Натиҷа'],
} as const;
const alphabet:Record<number,{char:string;w:number}>={};let atlasWidth=8;for(const char of new Set(GLYPH_CHARS())){const g=glyphDef(char)!;alphabet[atlasWidth-8]={char,w:g.w};atlasWidth+=g.w+1;}
async function actualWords(j:TrackNative){return j.page.evaluate(({glyphs,width,height})=>{const g=(window as unknown as W).__game,ctx=g.ctx,old=ctx.drawImage;const words:{text:string;x:number;y:number}[]=[];let run:{image:CanvasImageSource;y:number;next:number;index:number}|null=null;
 ctx.drawImage=new Proxy(old,{apply(draw,context,args){const [image,sx,sy,sw,sh,x,y,dw,dh]=args,c=glyphs[Number(sx)],font=image as {width?:number;height?:number};if(args.length===9&&font.width===width&&font.height===height&&sy===0&&sh===height&&c&&c.w===sw&&Math.abs(Number(dw)/Number(sw)-Number(dh)/height)<1e-6){const scale=Number(dh)/height,gap=run?Number(x)-run.next:-1;if(run&&run.image===image&&run.y===y&&(Math.abs(gap)<1e-5||Math.abs(gap-3*scale)<1e-5)){words[run.index]!.text+=(Math.abs(gap)>1e-5?' ':'')+c.char;run.next=Number(x)+(c.w+1)*scale;}else{words.push({text:c.char,x:Number(x),y:Number(y)});run={image,y,next:Number(x)+(c.w+1)*scale,index:words.length-1};}}else run=null;return Reflect.apply(draw,context,args);}});try{g.render(1);}finally{ctx.drawImage=old;}return words;},{glyphs:alphabet,width:atlasWidth,height:GLYPH_H});}
async function language(j:TrackNative,lang:'ru'|'tg'|'en'){await j.page.evaluate(async(lang)=>{const g=(window as unknown as W).__game;g.settings.lang=lang;g.saveSettings();},lang);}
async function diary(j:TrackNative,i:TestInfo,paid:boolean,bird:boolean){
 const raw=await netRaw(j.page),n=await netWrites(j.page),p=j.page;await language(j,'en');
 const menu=()=>p.evaluate(()=>{const m=((window as unknown as W).__game.scene as Play).modal as unknown as {page?:string;sel?:number;tab?:number;items?:()=>string[]}|null;return m?{page:m.page,sel:m.sel,tab:m.tab,items:m.items?.()??[]}:null;});
 await j.drive(['Escape'],2);await j.drive([],12);await expect.poll(menu,{timeout:12000}).toMatchObject({page:'main'});const m=await menu(),idx=m!.items.findIndex(s=>/Journal|Журнал|Дафтар/i.test(s));expect(idx).toBeGreaterThanOrEqual(0);for(let k=0;k<idx-(m?.sel??0);k++){await j.drive(['ArrowDown'],1);await j.drive([],5);}await j.drive(['Enter'],2);await j.drive([],10);expect(await menu()).toMatchObject({page:'journal',tab:0});
 await j.drive(['ArrowLeft'],1);await j.drive([],22);expect(await menu()).toMatchObject({page:'journal',tab:4+Number(bird)+Number(paid)});
 for(const lang of ['en','ru','tg'] as const){
  await language(j,lang);await j.drive([],22);const w=await actualWords(j),[tab,title,thanks,detail]=views[lang];
  for(const label of [tab,title,thanks,detail])for(const ch of label.replaceAll(' ',''))expect(glyphDef(ch),ch+' '+lang).toBeDefined();expect(w.some(r=>r.text===tab&&r.y===28)).toBe(paid);
  if(paid){expect(w.some(r=>r.text===title&&r.x===84&&r.y===70),JSON.stringify(w)).toBe(true);expect(w.some(r=>r.text===thanks&&r.x===84&&r.y===90),JSON.stringify(w)).toBe(true);for(const [k,line]of wrapText(detail,380).entries())expect(w.some(r=>r.text===line&&r.x===48&&r.y===116+k*12),JSON.stringify(w)).toBe(true);}
  const find={en:'Finds',ru:'Находки',tg:'Ёдгориҳо'}[lang];expect(w.some(r=>r.text===find&&r.y===28)).toBe(bird);
  if(paid){
   const labels=[...baseTabs[lang],...(bird?[find]:[]),tab],step=440/labels.length;
   const rows=labels.map((label,index)=>{const row=w.find(r=>r.text===label&&r.y===28);expect(row,JSON.stringify(w)).toBeDefined();const width=textWidth(label),left=row!.x,right=left+width,center=Math.round(20+step*(index+.5));expect(Math.abs((left+right)/2-center)).toBeLessThanOrEqual(2);expect(left).toBeGreaterThanOrEqual(20);expect(right).toBeLessThanOrEqual(460);return {left,right};});
   for(let index=1;index<rows.length;index++)expect(rows[index]!.left-rows[index-1]!.right).toBeGreaterThanOrEqual(4);
  }
  await shot(j,i,'panorama-'+lang+'-'+(bird?'with-bird':'without-bird'));
 }
 await language(j,'en');for(let k=0;k<5+Number(bird)+Number(paid);k++){const old=(await menu())!.tab!;await j.drive(['ArrowRight'],1);await j.drive([],22);expect((await menu())!.tab).toBe((old+1)%(5+Number(bird)+Number(paid)));}
 await j.drive(['Escape'],2);await j.drive([],10);await j.drive(['Escape'],2);await j.drive([],10);expect(await menu()).toBeNull();expect(await netRaw(j.page)).toBe(raw);expect(await netWrites(j.page)).toBe(n);
}

async function noKit(page:Page){await page.evaluate(key=>{const p=(window as unknown as W).__game.scene as Play;p.save.abilities=[];Reflect.deleteProperty(p.save.flags,key);},APPROACH);}
async function noStop(j:TrackNative){expect(await cloudEndTravelList(j)).not.toContain(END);expect((await cloudEndRead(j.page)).flags[RECEIPT]).toBeUndefined();}
async function rest(j:TrackNative,h:Stroke,i:TestInfo,preview=false){
 const c=cloudEndControl(j,h);await c.tea();await h([],3);await j.page.evaluate(()=>{const p=(window as unknown as W).__game.scene as Play;p.hp=2;p.light=.2;p.player.air=42;});expect(await c.read()).toMatchObject({hp:2,light:.2,air:42});
 const b=await snowSlot(j.page),n=await netWrites(j.page);await h([U],1);const a=await snowSlot(j.page);await h([],3);await c.waitMenu('ChaykhanaMenu');const s=await c.read();expect(s).toMatchObject({state:'sit',hp:s.max,light:s.lightMax,air:600,savePoint:{id:END,sitting:true},tea:END});
 if(preview){expect(await netRaw(j.page)).toBe(b.raw);expect(await netWrites(j.page)).toBe(n);await noStop(j);}else{expect(a.json).toMatchObject({room:END,saveId:END,coins:b.save.coins,collected:b.save.collected,bosses:b.save.bosses,abilities:b.save.abilities,frescoes:b.save.frescoes,flags:{...b.save.flags,[APPROACH]:1,[RECEIPT]:1}});expect(a.other).toEqual(b.other);expect(await netWrites(j.page)).toBe(n+1);expect(await cloudEndTravelList(j)).toContain(END);}for(const lang of ['en','ru','tg'] as const){await language(j,lang);await h([],13);const words=await actualWords(j);for(const label of restLabels[lang]){expect(textWidth(label)).toBeLessThan(132);expect(words.some(w=>w.text===label),JSON.stringify(words)).toBe(true);}await shot(j,i,'actual-samovar-'+lang);}await language(j,'en');return a;
}
// Chaykhana menus hide the gameplay stick and jump after real rendering.
// On a phone, stand up by tapping the rendered row, not by pretending the stick exists.
async function touchStand(j:TrackNative,h:Stroke){
 const p=j.page;await h([],13);const before=await cloudEndRead(p);
 expect(before).toMatchObject({menu:'ChaykhanaMenu',savePoint:{sitting:true}});
 const idx=before.teaItems.indexOf('Встать');expect(idx).toBeGreaterThanOrEqual(0);
 expect((await actualWords(j)).some(w=>w.text==='Stand up')).toBe(true);
 await installLiveTaps(p);const hit=await p.evaluate(async({idx,count})=>{
  const w=window as unknown as FannWindow,g=w.__game,v=w.__view(),path='/__pamir_e2e_live_taps.js';
  g.render(1);g.render(1);const m=await import(/* @vite-ignore */path) as typeof import('../src/ui/taps');
  const rows=m.tapItems().filter(a=>a.ax===0).sort((a,b)=>a.ay-b.ay);
  const row=rows[idx];if(rows.length!==count||!row)throw Error('Unexpected rendered tea rows '+JSON.stringify(rows));
  const x=(row.x0+row.x1)/2+(row.dx??0),y=(row.y0+row.y1)/2+(row.dy??0);
  const b=document.getElementById('game')!.getBoundingClientRect(),u=x/v.w,t=y/v.h,hit=m.hitTap(x,y);
  return {rowY:row.ay,hitY:hit?.ay??null,plan:hit?m.tapPlan(hit,x):[],rot:v.rot,count:rows.length,touchMask:g.input.touchMask,menuMode:w.__touch.menuMode(),selected:rows.filter(a=>a.sel).length,
   point:v.rot?{x:b.right-t*b.width,y:b.top+u*b.height}:{x:b.left+u*b.width,y:b.top+t*b.height}};
 },{idx,count:before.teaItems.length});
 expect(hit).toMatchObject({rowY:idx,hitY:idx,count:before.teaItems.length,touchMask:0,menuMode:true,selected:1,rot:true});expect(hit.plan.at(-1)).toBe('confirm');
 const audit=()=>p.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit),a=await audit();
 await p.touchscreen.tap(hit.point.x,hit.point.y);await h([],30);
 expect(await cloudEndRead(p)).toMatchObject({state:'normal',menu:null,savePoint:{sitting:false}});
 const controls=await p.evaluate(()=>{const w=window as unknown as FannWindow;w.__game.render(1);w.__game.render(1);return {ids:w.__touch.buttons().map(b=>b.id),mask:w.__game.input.touchMask,queue:w.__game.input.queue.length,menuMode:w.__touch.menuMode()};});
 expect(controls).toMatchObject({ids:expect.arrayContaining(['jump','pause']),mask:0,queue:0,menuMode:false});
 const b=await audit();expect(b.keyboard).toBe(a.keyboard);expect(b.synthetic).toBe(0);expect(b.trusted.pointerdown??0).toBeGreaterThan(a.trusted.pointerdown??0);
}
async function talk(j:TrackNative,h:Stroke,i:TestInfo){
 const c=cloudEndControl(j,h);await c.keeper();const raw=await netRaw(j.page),n=await netWrites(j.page);
 for(const lang of ['en','ru','tg'] as const){await language(j,lang);await h([],3);await h([U],1);await c.waitMenu('DialogModal');const [name,text]=keeperStrings[lang];expect((await c.read()).dialog).toEqual([{who:'cloud_end_keeper',name,text}]);await h([],180);await shot(j,i,'keeper-'+lang);for(let k=0;k<4&&(await c.read()).menu==='DialogModal';k++){await h([J],1);await h([],8);}await c.waitMenu(null);}
 await language(j,'en');expect(await netRaw(j.page)).toBe(raw);expect(await netWrites(j.page)).toBe(n);
}
test('235 genuine earned 234 route, new roof, three keeper languages, real rest, two-way tea travel, dry cold return',async({page},i)=>{
 await watchNetWrites(page);const j=await cloudEndBoot(page),h=continuousTrackKeys(j),c=cloudEndControl(j,h);await c.earnRoad();await cw(j,h,[],s=>s.gates.some(a=>a.flag===APPROACH&&a.allowed&&!a.closed&&!a.physical),45);expect((await c.read()).gates).toContainEqual(gate(false));const raw=await netRaw(page),n=await netWrites(page);
 await c.roof();await shot(j,i,'earned-old-roof');await c.enter();expect(await c.read()).toMatchObject({room:END,...safeTrack,f:33,savePoint:{id:END,sitting:false},visits:expect.arrayContaining([ROAD,END])});await noStop(j);expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);
 await c.toTea();await noStop(j);await talk(j,h,i);const paid=await rest(j,h,i);await c.stand();await diary(j,i,true,false);await h([U],1);await c.waitMenu('ChaykhanaMenu');expect(await cloudEndTravelList(j)).toContain('l_cave');await c.travel('l_cave');
 await h([U],1);await h([],3);await c.waitMenu('ChaykhanaMenu');await c.travel(END);expect(await c.read()).toMatchObject({room:END,saveId:END,f:11,coins:paid.save.coins,collected:paid.save.collected,flags:{[RECEIPT]:1}});await j.boot();expect(await c.read()).toMatchObject({room:END,saveId:END,f:11,...safeTrack,flags:{[RECEIPT]:1}});
 const k=continuousTrackKeys(j),back=cloudEndControl(j,k);await noKit(page);await back.toEntry();await back.leave();expect(await back.read()).toMatchObject({room:ROAD,abilities:[],...safeTrack,coins:paid.save.coins,gates:expect.arrayContaining([gate(true)])});await shot(j,i,'cold-no-kit-return');
});
test('235 trusted rotated touch, entire genuine 234 plus roof and rest, free reverse',async({browser,baseURL},i)=>{
 const ctx=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 try{const page=await ctx.newPage();await auditTouches(page);await watchNetWrites(page);const j=await cloudEndBoot(page),h=await windTouch(j,ctx),c=cloudEndControl(j,h),audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit),base=await audit();await c.earnRoad();await c.roof();await c.enter();await c.toTea();await noStop(j);await rest(j,h,i);await touchStand(j,h);await noKit(page);await c.toEntry();await c.leave();await h([],3);expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});expect(await page.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);expect(await c.read()).toMatchObject({room:ROAD,abilities:[],...safeTrack});await shot(j,i,'portrait-free-return');}finally{await ctx.close();}
});
test('235 strict malformed old roof proof physically blocks native Jump and no stop',async({page},i)=>{
 await watchNetWrites(page);const j=await cloudEndBoot(page),h=continuousTrackKeys(j),c=cloudEndControl(j,h);await c.earnRoad();await c.roof();const raw=await netRaw(page),n=await netWrites(page);
 for(const v of [undefined,false,true,0,-1,2,'1',NaN,Infinity]){await page.evaluate(({v,key})=>{const p=(window as unknown as W).__game.scene as Play;if(v===undefined)Reflect.deleteProperty(p.save.flags,key);else p.save.flags[key]=v as number;},{v,key:APPROACH});await h([],45);expect((await c.read()).gates).toContainEqual(gate(true));await h([J],75);await h([],5);expect(await cloudEndRead(page,true)).toMatchObject({room:ROAD,preview:null,...safeTrack});await fine(j,h,75,3);await noStop(j);}
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);await shot(j,i,'closed-malformed-proof');
});
test('235 legal paid archive and malformed payoff, absent predecessor or old ownership cannot restore destination',async({browser,baseURL})=>{
 const flags={'design:west':1,[APPROACH]:1,[RECEIPT]:1};
 const cases:Array<[Partial<SaveData>,string,boolean]>=[[{},END,true],[{flags:{'design:west':1,[APPROACH]:1}},ROAD,false],[{flags:{...flags,[RECEIPT]:true as never}},ROAD,false],[{flags:{...flags,[RECEIPT]:'1' as never}},ROAD,false],[{flags:{...flags,[RECEIPT]:2}},ROAD,false],[{flags:{...flags,[APPROACH]:'1' as never}},ROAD,false],[{visited:[...oldCloudVisits,END]},CLOUD,false],[{abilities:['wall']},CLOUD,false],[{bosses:[]},CLOUD,false]];
 for(const[extra,want,paid]of cases){const ctx=await browser.newContext({baseURL,serviceWorkers:'block'});try{const page=await ctx.newPage();await watchNetWrites(page);const j=await cloudEndArchive(page,{...extra,coins:89,collected:['older-item']},END),s=await cloudEndRead(page);expect(s.room).toBe(want);expect((await cloudEndTravelList(j)).includes(END)).toBe(paid);expect(s.coins).toBe(89);const raw=await netRaw(page),n=await netWrites(page);expect(JSON.parse(raw!)).toMatchObject({room:END,saveId:END,coins:89,collected:['older-item']});await j.drive([],4);expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);}finally{await ctx.close();}}
});
test('235 paid panorama independent of bark bird; existing journal plus new view in all three languages',async({browser,baseURL},i)=>{
 for(const bird of [false,true]){const ctx=await browser.newContext({baseURL,serviceWorkers:'block'});try{const page=await ctx.newPage();await watchNetWrites(page);const j=await cloudEndArchive(page,{flags:{'design:west':1,[APPROACH]:1,[RECEIPT]:1,...(bird?{[birdReceipt]:1}:{})},collected:bird?['older-item',birdKey]:['older-item'],splits:Object.fromEntries(Object.keys(ZONES).map((z,i)=>[z,3600*(i+1)]))},END);await diary(j,i,true,bird);}finally{await ctx.close();}}
});
test('235 disposable preview genuinely earned old proof, new roof and rest never writes ordinary slot',async({page},i)=>{
 await watchNetWrites(page);const j=await cloudEndBoot(page),h0=continuousTrackKeys(j);await cloudEndControl(j,h0).earnRoad();const old=await snowSlot(page),raw=old.raw;expect(old.json?.flags[APPROACH]).toBe(1);await h0([],3);await page.goto('/?world=expedition&hd=1&room='+CLOUD+'&ab=wall,double');await page.waitForFunction(()=>!!(window as unknown as W).__game);await j.drive([],20);expect(await snowSlot(page)).toMatchObject({slot:-1,disposable:true});expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(0);
 await page.evaluate(()=>{const p=(window as unknown as W).__game.scene as Play;p.save.flags['design:west']=1;if(!p.save.bosses.includes('khurshed'))p.save.bosses.push('khurshed');});
 const h=continuousTrackKeys(j),c=cloudEndControl(j,h);await oldLookout(j,h);await cloudRoof(j,h);await enterRoof(j,h);await launch(j,h);await fly(j,h);await readStand(j,h);await h([U],1);expect(await c.read()).toMatchObject({trial:{phase:'earned',earned:true}});expect((await c.read()).flags[APPROACH]).toBeUndefined();expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(0);await page.evaluate(({key,value})=>{const p=(window as unknown as W).__game.scene as Play;p.save.flags[key]=value;},{key:APPROACH,value:old.json!.flags[APPROACH]});await cw(j,h,[],s=>s.gates.some(a=>a.flag===APPROACH&&a.allowed&&!a.closed&&!a.physical),65);await c.roof();await c.enter();await c.toTea();await noStop(j);await rest(j,h,i,true);await c.stand();await diary(j,i,false,false);await noKit(page);await c.toEntry();await c.leave();expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(0);await shot(j,i,'preview-cold-return');
});

test('235 invalidated approach cannot rest or mint even after genuine crossing; restored proof pays once',async({page},i)=>{
 await watchNetWrites(page);const j=await cloudEndBoot(page),h=continuousTrackKeys(j),c=cloudEndControl(j,h);
 await c.earnRoad();const earned=await snowSlot(page);expect(earned.json?.flags[APPROACH]).toBe(1);
 await c.roof();await c.enter();await c.toTea();const raw=await netRaw(page),n=await netWrites(page);
 for(const v of [undefined,true,2,'1',0]){await page.evaluate(({v,key})=>{const p=(window as unknown as W).__game.scene as Play;p.hp=2;p.light=.2;p.player.air=42;if(v===undefined)Reflect.deleteProperty(p.save.flags,key);else p.save.flags[key]=v as number;},{v,key:APPROACH});
  await h([],3);await h([U],1);await h([],6);const s=await c.read();expect(s).toMatchObject({room:END,hp:2,light:.2,menu:null,savePoint:{sitting:false}});expect(s.flags[RECEIPT]).toBeUndefined();expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);expect(await cloudEndTravelList(j)).not.toContain(END);}
 await page.evaluate(({key,value})=>{const p=(window as unknown as W).__game.scene as Play;p.save.flags[key]=value;},{key:APPROACH,value:earned.json!.flags[APPROACH]});const paid=await rest(j,h,i);
 await c.stand();await h([U],1);await c.waitMenu('ChaykhanaMenu');expect((await snowSlot(page)).save.flags[RECEIPT]).toBe(1);expect((await snowSlot(page)).save.coins).toBe(paid.save.coins);await c.stand();await noKit(page);await c.toEntry();await c.leave();expect(await c.read()).toMatchObject({room:ROAD,...safeTrack,abilities:[]});
});
