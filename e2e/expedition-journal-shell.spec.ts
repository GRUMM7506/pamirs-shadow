import {expect,test,type Page,type TestInfo} from '@playwright/test';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import type {Loop} from '../src/engine/loop';
import type {Lang} from '../src/game/settings';
import type {SaveData} from '../src/game/save';
import {GLYPH_CHARS,GLYPH_H,glyphDef,textWidth,wrapText} from '../src/gfx/font';
import {FANN_TRAIL as F} from '../src/world/fann-trail';
import {RIM_ECHO_CACHE_FRAME as FRAME,RIM_ECHO_CACHE_RECEIPT as PAY,RIM_ECHO_CACHE_ROOM as CACHE} from '../src/world/echo-rim-cache-route';
import {RIM_ECHO_ROAD_ROOM as ROAD} from '../src/world/echo-rim-road-route';
import {echoCachePassKey} from '../src/story/expedition-echo-cache-route';
import {settleJournalCapture} from './fixtures/journal-capture';

// Production bundle on Vite preview; all navigation uses the real keyboard
// and all copy assertions decode the actual bitmap glyph atlas draw calls.
// Old receipt fixture combines the already supported stage-143 completed boot
// and stage-239 paid album forms. This is a read-only UI test, not a claim of
// earning the two historical rewards in this run.
const PASS=echoCachePassKey(),slot='expedition4:pamir_shadow_slot_0',settings='expedition4:pamir_shadow_settings';
const arch='k_sharif_arch',shop='k_sharif_shop';
// Historical v3 save, independent of runtime world loading in Node.
const archive:SaveData={version:3,room:arch,saveId:arch,coins:87,
  maxHp:5,heartShards:0,lightMax:3,dropped:null,amulets:[],equipped:[],slotsMax:3,
  frescoes:[],time:0,deaths:0,splits:{},ngPlus:0,ending:null,difficulty:'normal',
  abilities:['double','light','hook'],bosses:['nahang','bronze'],
  visited:['c_roof','l_cave','k_bats','k_trail_mirror','k_resonance_01',arch,shop,'x_cut',ROAD,CACHE],
  flags:{'boss:nahang':1,'boss:bronze':1,[F.quest]:1,[F.chalk]:1,[F.rim]:1,[F.aligned]:0,[F.rope]:0,
    fj_sharif_open:1,fj_sharif_fixed:1,fj_sharif_tested:1,fj_sharif_call:1,[PASS]:1,[PAY]:1},
  collected:['coins:k_bats:15,8',FRAME],routeGuidance:'explore'};
const raw=JSON.stringify(archive);
type W=Window&{__game:Game;__loop:Loop;__journalWrites:number};
type ModalRead={page:string;tab:number;sel:number;sub:number;shownTab:number;t:number;flipAt:number;
  items():string[];errands(p:Play):import('../src/game/quests').QuestDef[]};
const words={
 ru:{tabs:['Фрески','Поручения','Люди','Стражи','Итоги'],visualQuest:'Задания',album:'Альбом',title:'Вырезанный кадр',detail:'Кадр из Изнанки',caption:'Свет ушёл, а силуэт остался на плёнке.',completed:'Выполнено',of:'из',hint:'вкладки',back:'назад',empty:'Ты ещё ни с кем не говорил. Нажми вверх рядом с человеком.',sharif:'Чей шаг',giver:'Усто Шариф',done:'выполнено',outcome:'Итог: Починенный каблук'},
 tg:{tabs:['Нақшҳо','Супориш','Одамон','Посбонон','Натиҷа'],visualQuest:'Супориш',album:'Албом',title:'Кадри бурида',detail:'Кадр аз Паси парда',caption:'Нур рафт, вале соя дар навор монд.',completed:'Иҷро шуд',of:'аз',hint:'бахшҳо',back:'бозгашт',empty:'Ҳанӯз бо касе суҳбат накардаӣ. Назди одам тугмаи болоро пахш кун.',sharif:'Қадами кист?',giver:'Усто Шариф',done:'иҷро шуд',outcome:'Натиҷа: Пошнаи таъмиршуда'},
 en:{tabs:['Frescoes','Quests','People','Guardians','Summary'],visualQuest:'Quests',album:'Album',title:'Cut frame',detail:'Frame from the Other Side',caption:'The light faded, but its silhouette stayed on film.',completed:'Completed',of:'of',hint:'tabs',back:'back',empty:'You have not spoken to anyone yet. Press Up near someone.',sharif:'Whose step?',giver:'Usto Sharif',done:'complete',outcome:'Outcome: Repaired heel'},
} as const;
const langs=['ru','tg','en'] as const;
const alphabet:Record<number,{char:string;w:number}>={};let atlasWidth=8;
for(const char of new Set(GLYPH_CHARS())){const g=glyphDef(char)!;alphabet[atlasWidth-8]={char,w:g.w};atlasWidth+=g.w+1;}

test.use({serviceWorkers:'block',viewport:{width:960,height:540}});
test.setTimeout(120_000);
async function install(page:Page){
 await page.addInitScript(({raw,slot,settings})=>{
  const w=window as unknown as W;let loop:Loop;
  Object.defineProperty(window,'__loop',{configurable:true,get:()=>loop,set(v:Loop){loop=v;v.stop();}});
  // Seed once, never overwrite or repair the fixture on subsequent reloads.
  if(localStorage.getItem(slot)===null)localStorage.setItem(slot,raw);
  if(!localStorage.getItem(settings))localStorage.setItem(settings,JSON.stringify({lang:'en',music:0,sfx:0,shake:false,flashes:false,keysAsked:true}));
  if(!localStorage.getItem('expedition4:pamir_shadow_last'))localStorage.setItem('expedition4:pamir_shadow_last','0');
  w.__journalWrites=0;
  const protectedKey=(k:string)=>/^expedition4:pamir_shadow_(?:slot|trail)_[0-2]$/.test(k);
  const set=Storage.prototype.setItem,remove=Storage.prototype.removeItem,clear=Storage.prototype.clear;
  Storage.prototype.setItem=function(k,v){if(protectedKey(k))w.__journalWrites++;return set.call(this,k,v);};
  Storage.prototype.removeItem=function(k){if(protectedKey(k))w.__journalWrites++;return remove.call(this,k);};
  Storage.prototype.clear=function(){w.__journalWrites++;return clear.call(this);};
 },{raw,slot,settings});
}
const tick=(p:Page,n:number)=>p.evaluate(n=>{const g=(window as unknown as W).__game;for(let i=0;i<n;i++)g.update();},n);
async function press(p:Page,key:string,n=1){await p.keyboard.down(key);try{await tick(p,n);}finally{await p.keyboard.up(key);}await tick(p,5);}
const mode=(p:Page)=>p.evaluate(()=>{const g=(window as unknown as W).__game,p=g.scene as Play,m=p.modal as unknown as ModalRead|null;
 return m?{page:m.page,tab:m.tab,sub:m.sub,sel:m.sel,shownTab:m.shownTab,elapsed:m.t-m.flipAt,fading:g.fading,
  items:m.items?.()??[],quests:m.errands?.(p).map(q=>({id:q.id,done:q.done(p.save),progress:q.progress?.(p.save),after:q.after}))??[]}:null;});
const state=(p:Page)=>p.evaluate(({slot,settings})=>{const w=window as unknown as W,g=w.__game,p=g.scene as Play;
 return {room:p.def?.id,slot:p.slot,preview:p.disposablePreview,lang:g.settings.lang,persisted:JSON.parse(localStorage.getItem(settings)!).lang,
  raw:localStorage.getItem(slot),writes:w.__journalWrites,flags:p.save?.flags,collected:p.save?.collected,visits:p.save?.visited,
  coin:p.save?.coins,abilities:p.save?.abilities,bosses:p.save?.bosses};},{slot,settings});
async function locale(p:Page,lang:Lang){await p.evaluate(lang=>{const g=(window as unknown as W).__game;g.settings.lang=lang;g.saveSettings();},lang);expect(await state(p)).toMatchObject({lang,persisted:lang});}
async function launchPreview(p:Page){await p.goto('/?world=expedition&hd=1&room=c_roof');await p.waitForFunction(()=>!!(window as unknown as W).__loop);await tick(p,40);expect(await state(p)).toMatchObject({room:'c_roof',slot:-1,preview:true,raw,writes:0});}
async function continueOld(p:Page){await p.waitForFunction(()=>!!(window as unknown as W).__loop);await tick(p,16);
 expect(await p.evaluate(()=>((window as unknown as W).__game.scene as unknown as {mainItems():string[]}).mainItems()[0])).toBe('Продолжить');
 await press(p,'Enter',3);if(await p.evaluate(()=>((window as unknown as W).__game.scene as unknown as {page:string}).page==='news'))await press(p,'Escape',2);
 await press(p,'Enter',2);await p.waitForFunction(()=>{const g=(window as unknown as W).__game;if(!(g.scene as Play).def)g.update();return !!(g.scene as Play).def;});await tick(p,40);
 expect(await state(p)).toMatchObject({room:arch,slot:0,preview:false,raw,writes:0,flags:archive.flags,collected:archive.collected,coin:archive.coins});}
async function openJournal(p:Page){
 expect(await mode(p)).toBeNull();
 await press(p,'Escape',2);
 // Pause is a lazy production chunk; advancing fixed simulation ticks alone doesn't
 // await network/module resolution. Observe the actual menu opened by Escape.
 await expect.poll(()=>mode(p)).toMatchObject({page:'main'});
 await tick(p,12);const m=await mode(p);expect(m).toMatchObject({page:'main'});
 const index=m!.items.indexOf('Журнал');expect(index).toBeGreaterThanOrEqual(0);const d=index-m!.sel;
 for(let i=0;i<Math.abs(d);i++)await press(p,d<0?'ArrowUp':'ArrowDown');await press(p,'Enter',2);await tick(p,10);
 expect(await mode(p)).toMatchObject({page:'journal',tab:0});}
async function settle(p:Page,tab:number){if(tab===1)await settleJournalCapture(p,n=>tick(p,n));else{await p.evaluate(()=>(window as unknown as W).__game.render(1));await tick(p,16);}
 const m=await mode(p);expect(m).toMatchObject({page:'journal',tab,shownTab:tab,fading:false});expect(m!.elapsed).toBeGreaterThanOrEqual(14);}
async function toTab(p:Page,tab:number,key='ArrowRight'){await press(p,key);await settle(p,tab);}
async function closeJournal(p:Page){await press(p,'Escape',2);await press(p,'Escape',2);expect(await mode(p)).toBeNull();expect(await state(p)).toMatchObject({raw,writes:0});}

// Like the existing album/Sharif browser witnesses, read the real 9-argument
// font-atlas draws. Also require actual opaque glyph source pixels and an
// on-canvas destination; inspect the actual five-argument portrait image at
// the specific detail-card location (not a placeholder frame or getPortrait).
async function paint(p:Page){return p.evaluate(({glyphs,width,height})=>{
 const g=(window as unknown as W).__game,c=g.ctx,original=c.drawImage;
 type Word={text:string;x:number;y:number;painted:boolean};const out:Word[]=[];let run:{image:CanvasImageSource;y:number;next:number;index:number}|null=null;
 const checked=new WeakMap<object,Set<number>>();let portrait=false;
 const pixels=(image:CanvasImageSource)=>{
  const cv=image as HTMLCanvasElement|OffscreenCanvas,ctx=cv.getContext('2d') as CanvasRenderingContext2D|null;
  return ctx?.getImageData(0,0,cv.width,cv.height).data;
 };
 c.drawImage=new Proxy(original,{apply(draw,that,args){
  const [image,sx,sy,sw,sh,x,y,dw,dh]=args as [CanvasImageSource,number,number,number,number,number,number,number,number];
  const cv=image as HTMLCanvasElement|OffscreenCanvas,gl=glyphs[sx];
  if(args.length===9&&cv.width===width&&cv.height===height&&sy===0&&sh===height&&dh===height&&gl&&sw===gl.w&&dw===sw){
   let valid=checked.get(image as object);if(!valid){const a=pixels(image);valid=new Set<number>();if(a)for(const k of Object.keys(glyphs).map(Number)){const entry=glyphs[k]!;for(let row=0;row<height;row++)if(Array.from({length:entry.w},(_,i)=>a[(row*width+k+i)*4+3]).some(v=>v!>0)){valid.add(k);break;}}checked.set(image as object,valid);}
   const m=c.getTransform(),point=m.transformPoint(new DOMPoint(x,y)),end=m.transformPoint(new DOMPoint(x+dw,y+dh));
   const painted=valid.has(sx)&&c.globalAlpha>=.99&&point.x>=0&&point.y>=0&&end.x<=c.canvas.width+.1&&end.y<=c.canvas.height+.1;
   const gap=run?x-run.next:-1;
   if(run&&run.image===image&&run.y===y&&(gap===0||gap===3)){const q=out[run.index]!;q.text+=(gap?' ':'')+gl.char;q.painted&&=painted;run.next=x+gl.w+1;}
   else{out.push({text:gl.char,x,y,painted});run={image,y,next:x+gl.w+1,index:out.length-1};}
  }else{
   run=null;
   if(args.length===5&&sx===232&&sy===60&&sw===48&&sh===48&&c.globalAlpha>=.99){
    const a=pixels(image);if(a){const colors=new Set<string>();for(let i=0;i<a.length;i+=4)if(a[i+3]!>0)colors.add(a[i]+','+a[i+1]+','+a[i+2]);portrait=colors.size>=8;}
   }
  }
  return Reflect.apply(draw,that,args);
 }});try{g.render(1);}finally{c.drawImage=original;}return {words:out,portrait};
},{glyphs:alphabet,width:atlasWidth,height:GLYPH_H});}
type Painted=Awaited<ReturnType<typeof paint>>['words'];
function has(w:Painted,label:string,y:number,x?:number){expect(w.some(r=>r.text===label&&r.y===y&&(x===undefined||r.x===x)&&r.painted),JSON.stringify(w.filter(r=>Math.abs(r.y-y)<3))).toBe(true);}
function labels(w:Painted,lang:Lang,visual:boolean){const t=words[lang],expected:string[]=[...t.tabs];if(visual){expected[1]=t.visualQuest;expected.push(t.album);}const step=440/expected.length;
 // The game world is rendered before the modal. The last foreground runs
 // at y28 are the top-level tab strip, not any background world sign.
 expect(w.filter(r=>r.y===28&&r.painted).slice(-expected.length).map(r=>r.text)).toEqual(expected);
 const bounds=expected.map((label,i)=>{const r=w.find(q=>q.text===label&&q.y===28)!;const l=r.x,rr=l+textWidth(label),center=Math.round(20+step*(i+.5));expect(Math.abs((l+rr)/2-center-(visual?0:6.5))).toBeLessThanOrEqual(2);expect(l).toBeGreaterThanOrEqual(20);expect(rr).toBeLessThanOrEqual(460);return [l,rr];});
 for(let i=1;i<bounds.length;i++)expect(bounds[i]![0]!-bounds[i-1]![1]!).toBeGreaterThanOrEqual(4);
 has(w,t.hint,239);has(w,t.back,239);}
async function questFooter(p:Page,lang:Lang,visual:boolean){const m=await mode(p),w=(await paint(p)).words,t=words[lang];labels(w,lang,visual);
 const done=m!.quests.filter(q=>q.done).length;
 const count=w.find(q=>q.x===28&&q.y===226&&q.painted&&q.text.startsWith(`${t.completed} ${done} ${t.of} `));
 expect(count,JSON.stringify(w.filter(q=>q.y===226))).toBeDefined();const total=Number(count!.text.split(' ').at(-1));expect(total).toBeGreaterThanOrEqual(m!.quests.length);expect(total).toBeGreaterThan(0);return {done,total};}
async function shot(p:Page,i:TestInfo,name:string){await p.screenshot({path:i.outputPath(name+'.png')});}

test('Journal shell: ordinary and legally copied old album in disposable production preview, RU/TG/EN bitmap and footer, zero ordinary writes',async({page},info)=>{
 await install(page);await launchPreview(page);await openJournal(page);await toTab(page,1);
 let count:{done:number;total:number}|undefined;
 for(const lang of langs){await locale(page,lang);await settle(page,1);const n=await questFooter(page,lang,false);if(count)expect(n).toEqual(count);else count=n;await shot(page,info,'journal-ordinary-'+lang);}
 await toTab(page,2);expect((await mode(page))!.quests.some(q=>q.id==='boot')).toBe(false);
 for(const lang of langs){await locale(page,lang);await settle(page,2);const w=(await paint(page)).words;labels(w,lang,false);has(w,words[lang].empty,88);}
 await toTab(page,3);await toTab(page,4);await toTab(page,0);await closeJournal(page);
 // Historical paid album already exists in the copied ordinary save. Copy
 // only its actual supporting receipts, collection and visited addresses into
 // the disposable test's in-memory save. No fabricated flags or reward grant.
 await page.evaluate(({slot,PASS,PAY,FRAME,ROAD,CACHE})=>{
  const p=(window as unknown as W).__game.scene as Play;if(p.slot!==-1||!p.disposablePreview)throw Error('Expected disposable preview');
  const s=JSON.parse(localStorage.getItem(slot)!) as SaveData;
  if(s.flags[PASS]!==1||s.flags[PAY]!==1||!s.collected.includes(FRAME)||![ROAD,CACHE].every(id=>s.visited.includes(id)))throw Error('Missing historical album receipt');
  for(const k of [PASS,PAY])p.save.flags[k]=s.flags[k]!;
  p.save.collected.push(...s.collected.filter(k=>k===FRAME));p.save.visited.push(...s.visited.filter(id=>id===ROAD||id===CACHE));
 },{slot,PASS,PAY,FRAME,ROAD,CACHE});
 const old=await state(page);expect(old).toMatchObject({raw,writes:0,flags:{[PASS]:1,[PAY]:1},collected:[FRAME]});
 await openJournal(page);await toTab(page,1);
 for(const lang of langs){await locale(page,lang);await settle(page,1);expect(await questFooter(page,lang,true)).toEqual(count);await shot(page,info,'journal-album-shell-'+lang);}
 await toTab(page,2);await toTab(page,3);await toTab(page,4);await toTab(page,5);
 for(const lang of langs){await locale(page,lang);await settle(page,5);const w=(await paint(page)).words,t=words[lang];labels(w,lang,true);has(w,t.title,77,135);has(w,t.detail,90,135);for(const [n,line] of wrapText(t.caption,294).entries())has(w,line,107+n*12,135);await shot(page,info,'journal-album-'+lang);}
 await toTab(page,0);await closeJournal(page);const after=await state(page);for(const key of ['flags','collected','visits','coin','abilities','bosses'] as const)expect(after[key]).toEqual(old[key]);
});

test('Sharif old completed receipt: actual Continue and reload, settled real painted portrait and card survive without ordinary save writes',async({page},info)=>{
 await install(page);await page.goto('/?world=expedition&hd=1');await continueOld(page);
 for(const stage of ['before-reload','after-reload']){
  if(stage==='after-reload'){await page.reload();await continueOld(page);}
  await openJournal(page);await toTab(page,1);const m=await mode(page),index=m!.quests.findIndex(q=>q.id==='boot');expect(index).toBeGreaterThanOrEqual(0);expect(m!.quests[index]).toMatchObject({done:true,progress:[3,3]});
  for(let n=0;n<index;n++)await press(page,'ArrowDown');expect(await mode(page)).toMatchObject({tab:1,sub:index});
  for(const lang of langs){await locale(page,lang);await settle(page,1);
   // registerCast() latches before its async import. Wait for the actual
   // nonempty portrait draw; awaiting registerCast a second time is not proof.
   await expect.poll(async()=>(await paint(page)).portrait,{timeout:12_000}).toBe(true);
   const {words:w,portrait}=await paint(page),t=words[lang];expect(portrait).toBe(true);labels(w,lang,true);has(w,t.sharif,60,288);has(w,t.giver,72,288);has(w,t.done,85,300);
   const selected=(await mode(page))!.quests[index]!,body=wrapText(selected.after,200).slice(0,7);
   for(const [n,line] of body.entries())has(w,line,124+n*11,232);has(w,t.outcome,130+body.length*11,246);
   await questFooter(page,lang,true);await shot(page,info,'journal-sharif-'+stage+'-'+lang);
  }
  await closeJournal(page);
 }
});
