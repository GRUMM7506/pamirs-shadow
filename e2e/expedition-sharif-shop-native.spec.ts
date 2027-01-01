import { quietPassages } from './quiet-passages';
import {settleJournalCapture} from './fixtures/journal-capture';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import {GLYPH_CHARS,GLYPH_H,glyphDef,textWidth,wrapText} from '../src/gfx/font';
import {expect,test,type Page,type TestInfo} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {hopToward} from './fixtures/road-native';
import {T} from '../src/engine/tilemap';
import {advanceOnce,arch,archWestLanding,dry,eastAcrossArch,eastLiftRise,enterShopEast,finishShopSpeech,keeper,keys,mirror,noBoot,passLanes,proof,readShop,receipts,
  resonance,shop,sill,shopBoot,shopToEast,shopToWest,speakAtUsto,toArchBench,toRightOfArchBoard,toUsto,westToShop,workshop} from './fixtures/sharif-shop-native';
import {J,L,R} from './fixtures/well-native';
quietPassages();

type W=Window&{__game:Game};type JNative=Awaited<ReturnType<typeof shopBoot>>;
async function bootJournalState(page:Page){
 return page.evaluate(()=>{
  const p=(window as unknown as W).__game.scene as Play;
  const m=p.modal as unknown as {sub:number;errands(p:Play):import('../src/game/quests').QuestDef[]};
  const q=m.errands(p)[m.sub];if(q?.id!=='boot')throw Error('Selected journal row is not Sharif');
  return {state:q.done(p.save)?'done':'active',progress:q.progress?.(p.save),name:q.name,hint:q.hint(p.save),after:q.after,reward:q.reward};
 });
}
const alphabet:Record<number,{char:string;w:number}>={};let atlasWidth=8;for(const char of new Set(GLYPH_CHARS())){const g=glyphDef(char)!;alphabet[atlasWidth-8]={char,w:g.w};atlasWidth+=g.w+1;}
async function actualJournalWords(j:JNative){return j.page.evaluate(({glyphs,width,height})=>{const g=(window as unknown as W).__game,ctx=g.ctx,old=ctx.drawImage;const words:{text:string;x:number;y:number}[]=[];let run:{image:CanvasImageSource;y:number;next:number;index:number}|null=null;
 ctx.drawImage=new Proxy(old,{apply(draw,context,args){const [image,sx,sy,sw,sh,x,y,dw,dh]=args,c=glyphs[Number(sx)],font=image as {width?:number;height?:number};if(args.length===9&&font.width===width&&font.height===height&&sy===0&&sh===height&&dh===height&&c&&c.w===sw&&dw===sw){const gap=run?Number(x)-run.next:-1;if(run&&run.image===image&&run.y===y&&(gap===0||gap===3)){words[run.index]!.text+=(gap?' ':'')+c.char;run.next=Number(x)+c.w+1;}else{words.push({text:c.char,x:Number(x),y:Number(y)});run={image,y,next:Number(x)+c.w+1,index:words.length-1};}}else run=null;return Reflect.apply(draw,context,args);}});try{g.render(1);}finally{ctx.drawImage=old;}return words;},{glyphs:alphabet,width:atlasWidth,height:GLYPH_H});}
async function sharifJournal(j:JNative,info:TestInfo,state:'unknown'|'active'|'done',progress:number,stage:string){
 const p=j.page,raw=()=>p.evaluate(()=>localStorage.getItem('expedition4:pamir_shadow_slot_0')),before=await raw();
 const language=async(lang:'ru'|'tg'|'en')=>p.evaluate(lang=>{const g=(window as unknown as W).__game;g.settings.lang=lang;g.saveSettings();},lang);
 const menu=()=>p.evaluate(()=>{const host=(window as unknown as W).__game.scene as Play,m=host.modal as unknown as {page?:string;sel?:number;sub?:number;tab?:number;items?():string[];errands?(p:Play):{id:string}[]}|null;return m?{page:m.page,sel:m.sel,sub:m.sub,tab:m.tab,items:m.items?.()??[],ids:m.errands?.(host).map(q=>q.id)??[]}:null;});
 await language('en');await j.drive(['Escape'],2);await j.drive([],12);await expect.poll(menu).toMatchObject({page:'main'});
 const m=await menu(),idx=m!.items.findIndex(s=>/Journal|Журнал|Дафтар/i.test(s));expect(idx).toBeGreaterThanOrEqual(0);const delta=idx-(m?.sel??0);for(let k=0;k<Math.abs(delta);k++){await j.drive([delta<0?'ArrowUp':'ArrowDown'],1);await j.drive([],5);}await j.drive(['Enter'],2);await j.drive([],10);expect(await menu()).toMatchObject({page:'journal',tab:0});await j.drive(['ArrowRight'],1);await j.drive([],20);expect(await menu()).toMatchObject({page:'journal',tab:1});
 const index=(await menu())!.ids.indexOf('boot');if(state==='unknown'){expect(index).toBe(-1);}else{
  expect(index).toBeGreaterThanOrEqual(0);for(let k=0;k<index;k++){await j.drive(['ArrowDown'],1);await j.drive([],4);}expect(await menu()).toMatchObject({tab:1,sub:index});
  const locales={ru:['Чей шаг','Усто Шариф','выполнено','из','Итог:'],tg:['Қадами кист?','Усто Шариф','иҷро шуд','аз','Натиҷа:'],en:['Whose step?','Usto Sharif','complete','of','Outcome:']} as const;
  for(const lang of ['ru','tg','en'] as const){await language(lang);await j.drive([],22);await settleJournalCapture(p,n=>j.drive([],n));const w=await actualJournalWords(j),q=await bootJournalState(p),[title,giver,done,of,rewardLabel]=locales[lang];expect(q).toMatchObject({state,progress:[progress,3]});
   expect(w.some(r=>r.text===title&&r.x===288&&r.y===60),JSON.stringify(w)).toBe(true);expect(w.some(r=>r.text===giver&&r.x===288&&r.y===72),JSON.stringify(w)).toBe(true);
   expect(w.some(r=>r.text===(state==='done'?done:progress+' '+of+' 3')&&r.y===85),JSON.stringify(w)).toBe(true);
   const lines=wrapText(state==='done'?q.after:q.hint,200).slice(0,7);for(const [k,line]of lines.entries())expect(w.some(r=>r.text===line&&r.x===232&&r.y===124+k*11),JSON.stringify(w)).toBe(true);
   const reward=rewardLabel+' '+q.reward;expect(textWidth(reward)).toBeLessThanOrEqual(192);expect(w.some(r=>r.text===reward&&r.x===246&&r.y===130+lines.length*11),JSON.stringify(w)).toBe(true);
   await j.capture(info,'143-sharif-journal-'+stage+'-'+lang);
  }
 }
 await language('en');await j.drive(['Escape'],2);await j.drive([],10);await j.drive(['Escape'],2);await j.drive([],10);expect(await menu()).toBeNull();expect(await raw()).toBe(before);
}

test.use({serviceWorkers:'block'});
const empty=Array(5).fill(T.EMPTY);
const closed=(flags:Record<string,unknown>[])=>flags.filter(g=>g.closed===true);

test('143: без двойного прыжка обычный прыжок к востоку не проходит; запад остаётся физически заперт',async({page},info)=>{
  test.setTimeout(85000);
  const j=await shopBoot(page,{flags:{...proof,'ab:double':1}});
  await j.boot();
  const before=await readShop(page,true);
  expect(before).toMatchObject({room:arch,x:keeper,feet:15,ground:true,...dry,abilities:[],proof:noBoot,
    future:false,futureVisit:false,east:empty,west:empty});
  expect(before.visits).not.toContain(shop);
  await j.walk(35.5,.22);await j.drive([R,J],35);await j.drive([],30);
  const missed=await readShop(page,true);
  expect(missed).toMatchObject({room:arch,feet:15,ground:true,...dry,proof:noBoot,future:false,next:null});
  expect(missed.x).toBeLessThan(38.05);
  await j.capture(info,'143-native-normal-jump-cannot-fake-the-eastern-upper-landing');
  await archWestLanding(j);
  await j.walk(26.5,.22);await j.drive([R],90);
  const bank=await readShop(page,true);
  expect(bank).toMatchObject({room:arch,feet:passLanes.archFloor,ground:true,...dry,proof:noBoot,next:null});
  expect(bank.visits).not.toContain(shop);
  expect(closed(bank.gates)).toEqual(expect.arrayContaining([expect.objectContaining({flag:keys.open})]));
  expect(bank.x).toBeLessThan(29.1);
  expect(await j.save()).toMatchObject({room:arch,saveId:arch,coins:37,collected:receipts});
  expect((await j.save()).flags[keys.open]??0).toBe(0);
  await j.capture(info,'143-unearned-west-route-real-shutter-with-no-Workshop-preview');
  await toArchBench(j);
  expect(await readShop(page)).toMatchObject({room:arch,feet:15,ground:true,...dry});
});

test('143: настоящий старый открытый слот сохраняет западный выход, но не выдаёт восточный дар',async({page},info)=>{
  test.setTimeout(85000);
  const old={[keys.open]:1,[keys.fixed]:1,[keys.tested]:1,[keys.call]:1,'old:unrelated':9};
  const j=await shopBoot(page,{room:shop,saveId:shop,visited:[mirror,resonance,arch,shop],flags:{...proof,...old},coins:73},'tg');
  await j.boot();await j.drive([],60);
  const stable=await readShop(page,true);
  expect(stable).toMatchObject({room:shop,x:workshop.archiveX,feet:workshop.actorFloor,ground:true,...dry,shape:'111/000',foundation:true,flags:old,
    proof:{...noBoot,open:1,fixed:1,tested:1,call:1},abilities:[],coin:73,items:receipts});
  await j.walk(65.3,.22);
  await hopToward(page,j,shop,68.5,11);
  await j.drive([R],170);
  const east=await readShop(page,true);
  expect(east).toMatchObject({room:shop,feet:11,ground:true,...dry,abilities:[],proof:{...noBoot,open:1,fixed:1,tested:1,call:1}});
  expect(east.x).toBeCloseTo(88.6875,2);
  expect(closed(east.gates)).toEqual(expect.arrayContaining([expect.objectContaining({flag:'ab:double'})]));
  await j.capture(info,'143-valid-legacy-room-keeps-real-eastern-Double-shutter');
  const west=await shopToWest(j);
  expect(west).toMatchObject({coin:73,items:receipts,abilities:[],flags:old,future:false});
  await westToShop(j);
  expect(await j.save()).toMatchObject({coins:73,collected:receipts,flags:old});
});

for(const [label,visited,previous,override] of [
  ['непосещённый адрес с чужим открытием',[arch],arch,{[keys.open]:1,[keys.fixed]:1}],
  ['посещённый адрес, но отрицательное открытие',[arch,shop],arch,{[keys.open]:-1,[keys.fixed]:1}],
  ['голый адрес без настоящего предыдущего хода',[],mirror,{[keys.open]:0,[keys.fixed]:1}],
] as const){
  test('143: загрузка не создаёт прохождение — '+label,async({page})=>{
    const j=await shopBoot(page,{room:shop,saveId:shop,visited:[...visited],flags:{...proof,...override,'old:unrelated':7},coins:62});
    await j.boot();await j.drive([],60);
    const s=await readShop(page,true);
    expect(s).toMatchObject({room:previous,ground:true,...dry,coin:62,items:receipts,
      flags:{...override,'old:unrelated':7},proof:{...noBoot,open:override[keys.open],fixed:1}});
    expect(await j.save()).toMatchObject({room:previous,saveId:previous,coins:62,collected:receipts,flags:override});
    if(!(visited as readonly string[]).includes(shop))expect(s.visits).not.toContain(shop);
  });
}


test('143: честный двойной прыжок, реальное восточное открытие, прерванная починка и один семейный разговор',async({page},info)=>{
  test.setTimeout(300000);
  const j=await shopBoot(page,{abilities:['double','dash']});
  await j.boot();
  await archWestLanding(j);
  await j.drive([R],70);
  expect(await readShop(page,true)).toMatchObject({room:arch,feet:28,...dry,proof:noBoot,next:null});
  await toArchBench(j);
  await eastLiftRise(j);
  await j.capture(info,'143-actual-Double-clears-the-old-five-tile-Arch-rise');
  const approach=await eastAcrossArch(j);
  expect(approach).toMatchObject({room:arch,feet:28,ground:true,...dry,proof:noBoot,future:false,abilities:['double','dash']});
  expect((await j.save()).flags[keys.open]??0).toBe(0);
  expect(approach.visits).not.toContain(shop);
  const first=await enterShopEast(j);
  expect(first).toMatchObject({proof:{...noBoot,open:1},checkpoint:arch,coin:37,items:receipts,lang:'en',sfx:0,lit:false,flashes:false});
  expect(first.visits).toContain(shop);
  expect(await j.save()).toMatchObject({room:arch,saveId:arch,coins:37,collected:receipts,flags:{[keys.open]:1}});
  await j.capture(info,'143-real-d403-eastern-arrival-before-touching-the-workbench-at-1x');

  expect(await shopToEast(j)).toMatchObject({room:arch,feet:28,ground:true,...dry,future:false,futureVisit:false});
  // The new Sill seam is now authored further right. This regression
  // intentionally returns to the Workshop rather than taking the new route.
  expect((await readShop(page)).visits).not.toContain(sill);
  await enterShopEast(j);
  await toUsto(j);
  await j.drive([],70);
  expect(await readShop(page)).toMatchObject({room:shop,feet:14,ground:true,...dry,modal:false,proof:{...noBoot,open:1}});
  await j.capture(info,'143-grounded-Usto-at-the-real-oak-workbench-before-interaction');

  await sharifJournal(j,info,'unknown',0,'before-repair');
  const interrupted=await speakAtUsto(j);
  expect(interrupted.dialog?.lines).toHaveLength(9);
  expect(interrupted.dialog?.lines[0]).toMatchObject({who:'sharif',name:'Usto Sharif',text:'Give me the right boot.'});
  await advanceOnce(j);await advanceOnce(j);
  expect(await readShop(page)).toMatchObject({proof:{fixed:0,call:0,tested:0},modal:true});
  expect((await j.save()).flags[keys.fixed]??0).toBe(0);
  await j.boot();
  expect(await readShop(page)).toMatchObject({room:arch,feet:15,...dry,proof:{...noBoot,open:1},checkpoint:arch});
  await archWestLanding(j);
  await westToShop(j);
  await toUsto(j);
  expect((await speakAtUsto(j)).dialog?.lines[0].text).toBe('Give me the right boot.');
  for(let i=0;i<40;i++){
    const r=await readShop(page);
    expect(r.modal).toBe(true);
    if(r.dialog?.i===8)break;
    await advanceOnce(j);
  }
  expect(await readShop(page,true)).toMatchObject({dialog:{i:8,text:'There. The right heel does not wobble now.'},
    proof:{...noBoot,open:1}});
  expect((await j.save()).flags[keys.fixed]??0).toBe(0);
  expect((await readShop(page)).proof).toMatchObject({fixed:0,tested:0,call:0});
  await j.capture(info,'143-last-repair-line-is-visible-before-it-can-be-committed');
  await finishShopSpeech(j);
  expect(await j.save()).toMatchObject({room:arch,saveId:arch,coins:37,collected:receipts,flags:{[keys.open]:1,[keys.fixed]:1}});
  await sharifJournal(j,info,'active',1,'repaired');
  expect(await speakAtUsto(j)).toMatchObject({modal:false,proof:{...noBoot,open:1,fixed:1},
    toast:'Try the boards upstairs. You will hear how the heel holds.'});

  await shopToWest(j);
  const lip=await toRightOfArchBoard(j);
  expect(lip).toMatchObject({room:arch,feet:11,ground:true,...dry,proof:{...noBoot,open:1,fixed:1}});
  await j.drive([],48);
  expect((await readShop(page)).proof.tested).toBe(0);
  await j.axes('Actual moving feet over the repaired Arch boards',arch,[[L,'x','less',12.75,130,true]]);
  await j.drive([],8);
  expect(await readShop(page,true)).toMatchObject({room:arch,feet:11,ground:true,...dry,proof:{...noBoot,open:1,fixed:1,tested:1}});
  await j.capture(info,'143-real-Arch-board-step-now-durably-tests-the-repair');
  await sharifJournal(j,info,'active',2,'tested');
  await archWestLanding(j);
  await westToShop(j);await toUsto(j);
  const call=await speakAtUsto(j);
  expect(call.dialog?.lines).toHaveLength(5);
  expect(call.dialog?.lines.at(-1)).toMatchObject({who:'grandchild',name:'Granddaughter',text:'Bobo, you are showing me the ceiling.'});
  expect((await j.save()).flags[keys.call]??0).toBe(0);
  expect((await readShop(page)).proof).toMatchObject({fixed:1,tested:1,call:0});
  await j.capture(info,'143-native-family-conversation-follows-a-real-board-test');
  await finishShopSpeech(j);
  expect(await speakAtUsto(j)).toMatchObject({room:shop,modal:false,proof:{...noBoot,open:1,fixed:1,tested:1,call:1},
    toast:'The phone rests on the old heel.',coin:37,items:receipts});
  await sharifJournal(j,info,'done',3,'family');
  const paid=await j.save();
  expect(paid).toMatchObject({room:arch,saveId:arch,coins:37,collected:receipts,
    flags:{[keys.open]:1,[keys.fixed]:1,[keys.tested]:1,[keys.call]:1}});
  expect(paid.flags.fj_sharif_map??0).toBe(0);
  expect(paid.flags.fj_watermark??0).toBe(0);
  await shopToWest(j);
  await j.boot();
  expect(await j.save()).toEqual(paid);
  await sharifJournal(j,info,'done',3,'continue-after-report');
});

test('143: отмена не меняет старый тест подошвы, законченная первая починка требует честного нового шага',async({page})=>{
  const j=await shopBoot(page,{room:shop,saveId:shop,visited:[mirror,resonance,arch,shop],
    flags:{...proof,[keys.open]:1,[keys.tested]:1},coins:67});
  await j.boot();await toUsto(j);
  expect(await speakAtUsto(j)).toMatchObject({modal:true,proof:{...noBoot,open:1,tested:1}});
  await advanceOnce(j);await j.drive([],12);await j.drive(['Escape'],1);await j.drive([],14);
  expect(await readShop(page)).toMatchObject({room:shop,modal:false,proof:{...noBoot,open:1,tested:1}});
  expect(await j.save()).toMatchObject({flags:{[keys.open]:1,[keys.tested]:1},coins:67,collected:receipts});
  expect((await j.save()).flags[keys.fixed]).toBeUndefined();
  expect(await speakAtUsto(j)).toMatchObject({modal:true});
  await finishShopSpeech(j);
  expect(await readShop(page)).toMatchObject({room:shop,...dry,modal:false,proof:{...noBoot,open:1,fixed:1}});
  const committed=await j.save();
  expect(committed).toMatchObject({flags:{[keys.open]:1,[keys.fixed]:1},coins:67,collected:receipts});
  expect(committed.flags[keys.tested]).toBeUndefined();
  expect(await speakAtUsto(j)).toMatchObject({modal:false,toast:'Try the boards upstairs. You will hear how the heel holds.'});
});

test('143: доверенный двухпальцевый двойной прыжок приводит к настоящему восточному входу',async({browser,baseURL},info)=>{
  test.setTimeout(120000);
  const ctx=await browser.newContext({baseURL,isMobile:true,hasTouch:true,viewport:{width:667,height:375},deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await ctx.newPage();
    await auditTouches(page);
    const j=await shopBoot(page,{abilities:['double']},'tg');
    await j.boot();await j.walk(35.5,.22);await j.stand(arch,15);
    const touch=new FannTouch(page,await ctx.newCDPSession(page));
    const read=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const before=await read();
    // The two physical contacts feed the actual input buffer; step the normal
    // game clock so runner stalls cannot turn 12 game ticks into a late jump.
    await touch.stick(43,0);await touch.button('jump');await touch.mask(BIT.right|BIT.jump);
    await j.drive([],12);
    await touch.release(false,n=>j.drive([],n));
    await touch.stick(43,0);await touch.button('jump');await touch.mask(BIT.right|BIT.jump);
    await j.drive([],1);
    expect(await readShop(page)).toMatchObject({room:arch,doubled:false,proof:noBoot});
    let airborne=await readShop(page);
    for(let i=0;i<47&&airborne.x<40.8;i++){
      await j.drive([],1);airborne=await readShop(page);
    }
    expect(airborne).toMatchObject({room:arch,proof:noBoot});
    expect(airborne.x,JSON.stringify({x:airborne.x,feet:airborne.feet,ground:airborne.ground})).toBeGreaterThanOrEqual(40.8);
    await touch.release(false,n=>j.drive([],n));
    await j.drive([],26);
    expect(await readShop(page,true)).toMatchObject({room:arch,feet:10,ground:true,...dry,proof:noBoot});
    await j.capture(info,'143-two-trusted-thumbs-on-the-real-upper-Arch-landing');
    const after=await read();
    expect(after).toMatchObject({keyboard:before.keyboard,synthetic:0,maxActive:2});
    expect(after.trusted.pointerdown).toBeGreaterThanOrEqual((before.trusted.pointerdown??0)+4);
    await eastAcrossArch(j);
    const beforeCross=await read();
    await touch.stick(-43,0);await touch.mask(BIT.left);
    await j.through([],shop,115);
    await touch.release(false,n=>j.drive([],n));await j.drive([],16);
    expect(await readShop(page,true)).toMatchObject({room:shop,feet:11,lang:'tg',...dry,proof:{...noBoot,open:1}});
    expect((await read()).keyboard).toBe(beforeCross.keyboard);
    await j.capture(info,'143-trusted-touch-real-d403-Tajik-Workshop-arrival');
  }finally{await ctx.close();}
});
