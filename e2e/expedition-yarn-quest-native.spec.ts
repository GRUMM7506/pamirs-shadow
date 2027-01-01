import { quietPassages } from './quiet-passages';
import {expect,test,type Browser,type Page,type TestInfo} from '@playwright/test';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import type {SaveData} from '../src/game/save';
import type {QuestDef} from '../src/game/quests';
import {settleJournalCapture} from './fixtures/journal-capture';
// Independent expected strings/receipt keys: do not load the game's world/atlas in Node.
const Q='q:yarn', F='yarn:flock_watched', T='yarn:twist_matched';
const YARN_COPY={
  ru:{title:'Тёплая кромка',reward:'Сухое укрытие у широкого загона'},
  tg:{title:'Ҳошияи гарм',reward:'Паноҳ назди оғили васеъ'},
  en:{
    title:'A Warm Hem',reward:'Dry shelter by the wide pen',
    folded:'The sample is caught in the crooked frame. Gather the yarn and straighten the canopy.',
    firstLook:'Look at the old sample on the frame first.',
    reference:'The two pale stitches show how Gran twisted the wool.',
    wrong:'These stitches lean the other way. Look at the sample again.',
    matched:"The twist matches. This yarn is from Gran's frame.",
    watched:'The sheep have room to stand. There is space for the shelter by the fence.',
    follow:'The sheep are by the far fence to the right. Approach slowly.',
  },
} as const;
const BAG='q:satchel';
import {camp,finishUmed,oldCampBoot,openUmed} from './fixtures/asht-camp-native';
import {dropLine,riseLine,type LineJourney} from './fixtures/line-native';
import {hopToward} from './fixtures/road-native';
import {quietUntil,SHEARS,SETTLED,shearsBoot,shearsRead,toStation} from './fixtures/shears-native';
import {CANOPY,HISTORY,WOOL,woolBoot,woolRead,waitYarnCycle,WEST} from './fixtures/wool-native';
import {D,L,R,U,type WellNative} from './fixtures/well-native';
quietPassages();

type W=Window&{__game:Game};
const key='expedition4:pamir_shadow_slot_0';
const old={'talk:u1':1,'q:asht_water':2,a_water_flowing:1,'lambs:reward':1,a_satchel_freed:1,
  'q:letters':2,[WEST]:1};
const visits=[...new Set([...HISTORY,'a_trail','a_pasture',camp,'a_step','a_satchel',SHEARS,WOOL])];
const initial:Partial<SaveData>={flags:old,abilities:['wall'],visited:visits,coins:73,collected:['coins:k_root:31,14']};
test.use({serviceWorkers:'block'});
test.setTimeout(420_000);

function read(page:Page){
  return page.evaluate(k=>{
    const p=(window as unknown as W).__game.scene as Play;
    const m=p.modal as unknown as {
      phase?:string;script?:{title:string;choices:{label:string}[]};
      inner?:{script?:{text:string}[]};
    }|null;
    return {room:p.def.id,save:structuredClone(p.save),slot:localStorage.getItem(k),disposable:p.disposablePreview,
      modalOpen:!!m,phase:m?.phase??null,title:m?.script?.title??null,choices:m?.script?.choices?.map(v=>v.label)??[],
      speech:m?.inner?.script?.map(v=>v.text)??[],toast:p.toast?.raw??p.toast?.text??null};
  },key);
}
async function until(page:Page,j:WellNative,phase:string|null){
  for(let i=0;i<48;i++){
    const current=await read(page);
    if(phase===null?!current.modalOpen:current.modalOpen&&current.phase===phase)return;
    await j.drive([],13);await j.drive(['Enter'],1);
  }
  throw Error('No expected Yarn dialogue phase '+phase);
}
async function at(j:WellNative,x:number){await j.walk(x,.22);await j.drive([],8);}
// Sample the first actual alert -> settling frame. The normal walk helper
// includes braking/idle frames and can consume part of the head-lowering animation.
async function catchAlert(j:WellNative,pose:()=>Promise<{phase:string;heads:number[]}>){
  await j.walk(70.5,.2);
  let n=0;
  while((await j.state()).x<72.0&&n++<45)await j.drive([R],1);
  expect((await j.state()).x).toBeGreaterThanOrEqual(72.0);
  for(let tick=0;tick<130;tick++){
    const f=await pose();
    if(f.phase==='settling'){
      expect(f.heads,JSON.stringify(f)).toEqual([-3,-3,-3]);
      return;
    }
    await j.drive([],1);
  }
  throw Error('No first settling frame at real rail: '+JSON.stringify(await pose()));
}
async function up(j:WellNative){await j.drive([],2);await j.drive([U],1);await j.drive([],3);}
async function select(j:WellNative,row=0){
  await j.drive([],10);
  for(let i=0;i<row;i++){await j.drive([D],1);await j.drive([],3);}
  await j.drive(['Enter'],1);
}
async function report(page:Page,j:WellNative){
  await at(j,28.5);await up(j);
  await expect.poll(async()=> (await read(page)).title).toBe(YARN_COPY.en.title);
  await until(page,j,'choice');
  await select(j);
  expect((await read(page)).phase).toBe('closing');
}
// Production preview receives compiled JS, not Vite source routes. Only query the
// actual open PauseMenu.errands() and use its real, settled journal tab rendering.
async function visibleYarnJournal(page:Page,j:WellNative,info:TestInfo,progress:number,done=false){
  const raw=()=>page.evaluate(k=>localStorage.getItem(k),key),before=await raw();
  const menu=()=>page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    const m=p.modal as unknown as {page?:string;sel?:number;sub?:number;tab?:number;items?():string[];errands?(p:Play):QuestDef[]}|null;
    if(!m)return null;
    if(m.page==='main')return {page:m.page,sel:m.sel,sub:m.sub,tab:m.tab,items:m.items?.()??[],ids:[] as string[],entry:null};
    if(m.page!=='journal'||m.tab!==1||typeof m.errands!=='function')return {page:m.page,sel:m.sel,sub:m.sub,tab:m.tab,items:[] as string[],ids:[] as string[],entry:null};
    const rows=m.errands(p),q=rows[m.sub??0];
    return {page:m.page,sel:m.sel,sub:m.sub,tab:m.tab,items:[] as string[],ids:rows.map(v=>v.id),entry:q?{
      id:q.id,name:q.name,complete:q.done(p.save),progress:q.progress?.(p.save),hint:q.hint(p.save),reward:q.reward}:null};
  });
  expect(await menu()).toBeNull();
  await j.drive(['Escape'],2);await j.drive([],12);
  await expect.poll(async()=>{await j.drive([],2);return menu();}).toMatchObject({page:'main'});
  const main=await menu(),idx=main!.items.indexOf('Журнал');expect(idx).toBeGreaterThanOrEqual(0);
  const delta=idx-(main?.sel??0);
  for(let i=0;i<Math.abs(delta);i++){await j.drive([delta<0?'ArrowUp':'ArrowDown'],1);await j.drive([],4);}
  await j.drive(['Enter'],2);await j.drive([],10);
  expect(await menu()).toMatchObject({page:'journal',tab:0});
  await j.drive(['ArrowRight'],1);await j.drive([],20);
  const index=(await menu())!.ids.indexOf('yarn');expect(index).toBeGreaterThanOrEqual(0);
  for(let i=0;i<index;i++){await j.drive(['ArrowDown'],1);await j.drive([],4);}
  expect(await menu()).toMatchObject({page:'journal',tab:1,sub:index});
  await settleJournalCapture(page,n=>j.drive([],n));
  const originalLang=await page.evaluate(()=>(window as unknown as W).__game.settings.lang);
  for(const lang of ['ru','tg','en'] as const){
    await page.evaluate(lang=>{const g=(window as unknown as W).__game;g.settings.lang=lang;g.saveSettings();g.render(1);},lang);
    const words=YARN_COPY[lang],entry=(await menu())!.entry;
    expect(entry).toMatchObject({id:'yarn',name:words.title,complete:done,progress:[progress,2],reward:words.reward});
    expect(entry?.hint).toBeTruthy();
    await settleJournalCapture(page,n=>j.drive([],n));
    await j.capture(info,'yarn-journal-'+lang+'-'+(done?'done':progress));
  }
  await page.evaluate(lang=>{const g=(window as unknown as W).__game;g.settings.lang=lang;g.saveSettings();},originalLang);
  await j.drive(['Escape'],2);await j.drive([],10);await j.drive(['Escape'],2);await j.drive([],10);
  expect(await menu()).toBeNull();expect(await raw()).toBe(before);
}
async function part<T0>(browser:Browser,baseURL:string|undefined,f:(page:Page)=>Promise<T0>):Promise<T0>{
  const ctx=await browser.newContext({baseURL,serviceWorkers:'block'});
  try{return await f(await ctx.newPage());}finally{await ctx.close();}
}

test('Yarn: consent, old actions with new physical observations, and separate Umed report (linked checkpoint sessions)',async({page,browser,baseURL},info)=>{
  // The checkpoints/old visits are legal imported addresses. Across sections only the
  // checkpoint address changes; no Yarn receipt (or old Wool/Shears receipt) is injected.
  const j=await oldCampBoot(page,initial,'en');await j.boot();
  await openUmed(page,j);await finishUmed(page,j);
  await up(j);await expect.poll(async()=> (await read(page)).phase).toBe('intro');
  await until(page,j,'choice');
  expect((await read(page)).choices).toEqual(["I'll help",'Not now']);
  expect((await read(page)).title).toBe(YARN_COPY.en.title);await select(j,1);
  expect((await read(page)).save.flags[Q]).toBeUndefined();
  await up(j);await expect.poll(async()=> (await read(page)).phase).toBe('intro');
  await until(page,j,'choice');await select(j);
  expect((await read(page)).save.flags[Q]).toBeUndefined();
  await until(page,j,null);
  const accepted=await j.save();expect(accepted.flags).toMatchObject({...old,[Q]:1});
  for(const flag of [T,F,BAG,CANOPY,SETTLED])expect(accepted.flags[flag]).toBeUndefined();
  await visibleYarnJournal(page,j,info,0);

  const woven=await part(browser,baseURL,async p=>{
    const w=await woolBoot(p,WOOL,{...accepted,room:WOOL,saveId:camp},'en');await w.boot();
    await at(w,43.5);await up(w);expect((await read(p)).toast).toBe(YARN_COPY.en.folded);
    await at(w,46.5);await up(w);expect((await read(p)).toast).toBe(YARN_COPY.en.folded);
    expect((await read(p)).save.flags[T]).toBeUndefined();await w.capture(info,'yarn-pinched-reference');
    await at(w,31.5);await up(w);
    await at(w,61.5);await waitYarnCycle(w,false);await up(w);
    await at(w,21.4);
    for(const f of [14,17,20,23])await dropLine(w,WOOL,f);
    await at(w,14.5);await up(w);
    await at(w,21.4);for(const f of [20,17,14,11])await riseLine(w,WOOL,f);
    await at(w,46.5);await up(w);
    expect((await read(p)).save.flags[CANOPY]).toBe(1);expect((await read(p)).save.flags[T]).toBeUndefined();
    await at(w,49.5);await up(w);
    expect((await read(p)).toast).toBe(YARN_COPY.en.firstLook);
    await at(w,46.5);await up(w);
    expect((await read(p)).toast).toBe(YARN_COPY.en.reference);
    await w.capture(info,'yarn-visible-hand-stitch-reference');
    await at(w,43.5);await up(w);
    expect((await read(p)).toast).toBe(YARN_COPY.en.wrong);
    expect((await read(p)).save.flags[T]).toBeUndefined();
    await at(w,49.5);await up(w);
    expect((await read(p)).toast).toBe(YARN_COPY.en.matched);
    const n=(await woolRead(p)).writes;
    await up(w);expect((await woolRead(p)).writes).toBe(n);
    const saved=await w.save();expect(saved.flags).toMatchObject({...old,[CANOPY]:1,[Q]:1,[T]:1});
    expect(saved.flags[F]).toBeUndefined();return saved;
  });

  const watched=await part(browser,baseURL,async p=>{
    const s=await shearsBoot(p,SHEARS,{...woven,room:SHEARS,saveId:camp},'en');await s.boot();
    await toStation(s);await s.drive([],10);await s.drive([U],1);
    await quietUntil(s,async()=>((await shearsRead(p)).age??0)>=17,30);await s.drive([U],1);
    await quietUntil(s,async()=> (await shearsRead(p)).flag===1,260);
    expect((await shearsRead(p)).flock).toEqual([75.5,78.5,81.5]);
    expect((await read(p)).save.flags[F]).toBeUndefined();
    const pose=()=>p.evaluate(()=>{
      const actor=((window as unknown as W).__game.scene as Play).ents.find(e=>'heads'in e&&'watchPhase'in e) as
        unknown as {positions:number[];heads:number[];watchPhase:string};
      return {positions:actor.positions,heads:actor.heads,phase:actor.watchPhase};
    });
    await catchAlert(s,pose);expect((await read(p)).save.flags[F]).toBeUndefined();
    await s.capture(info,'yarn-alert-flock');
    await s.drive([],8);await s.drive([L],12);await at(s,62.5);await s.drive([],90);
    expect((await pose()).phase).toBe('away');expect((await read(p)).save.flags[F]).toBeUndefined();
    await at(s,72.5);await quietUntil(s,async()=> (await read(p)).save.flags[F]===1,140);
    expect((await pose()).heads).toEqual([4,4,4]);expect((await pose()).positions).toEqual([75.5,78.5,81.5].map(x=>x*16));
    expect((await read(p)).toast).toBe(YARN_COPY.en.watched); // No additional Up.
    await s.capture(info,'yarn-observed-actual-calm-flock');
    await visibleYarnJournal(p,s,info,2);
    const saved=await s.save();expect(saved.flags).toMatchObject({...old,[CANOPY]:1,[SETTLED]:1,[Q]:1,[T]:1,[F]:1});return saved;
  });

  await part(browser,baseURL,async p=>{
    const c=await oldCampBoot(p,{...watched,room:camp,saveId:camp},'en');await c.boot();
    await report(p,c);
    expect((await c.save()).flags[Q]).toBe(1);
    await c.drive(['Escape'],1);expect((await c.save()).flags[Q]).toBe(1);
    await report(p,c);await until(p,c,null);
    const finished=await c.save();
    expect(finished.flags).toMatchObject({...old,[CANOPY]:1,[SETTLED]:1,[Q]:2,[T]:1,[F]:1});
    expect(finished.flags[BAG]).toBeUndefined();
    expect(finished).toMatchObject({coins:accepted.coins,maxHp:accepted.maxHp,collected:accepted.collected});
    await visibleYarnJournal(p,c,info,2,true);
    await c.capture(info,'yarn-separate-actual-completed-report');
    await c.boot();await c.drive([],15);
    expect((await c.save()).flags[Q]).toBe(2);
    await openUmed(p,c);await finishUmed(p,c);
    expect((await c.save()).flags).toEqual(finished.flags);
  });
});

test('Yarn: malformed old post-observation save cannot report; preview never writes the normal slot',async({page})=>{
  const oldProofs={...old,[CANOPY]:1,[SETTLED]:1,[Q]:1,[T]:1,[F]:'1' as unknown as number};
  const j=await oldCampBoot(page,{...initial,flags:oldProofs},'en');await j.boot();
  await openUmed(page,j);await finishUmed(page,j);
  expect((await j.save()).flags[Q]).toBe(1);
  const ordinary=(await read(page)).slot;
  await page.goto('/?world=expedition&room='+camp+'&tx=28&ty=10&ab=wall');
  await page.waitForFunction(()=>{const g=(window as unknown as W).__game;return !!g&&(g.scene as Play).def?.id==='a_camp'&&(g.scene as Play).disposablePreview;});
  await j.drive([],30);
  expect((await read(page)).disposable).toBe(true);
  // The preview starts empty: stage only the pre-report evidence in its temporary save
  // to exercise the final dialogue and its no-write boundary, not a claim of earned proof.
  await page.evaluate(flags=>{
    Object.assign(((window as unknown as W).__game.scene as Play).save.flags,flags);
  },{...oldProofs,[F]:1});
  await report(page,j);await until(page,j,null);
  expect(await read(page)).toMatchObject({save:{flags:{[Q]:2,[T]:1,[F]:1}},slot:ordinary,disposable:true});
});

// Same station route as the five-heart fixture, but a legitimate historical
// archive has seven hearts. Keep that exact health at every physical landing.
async function toHistoricalStation(j:LineJourney,hp:number){
  const check=async(room:string,floor:number)=>{
    const s=await woolRead(j.page);
    expect(s,JSON.stringify(s)).toMatchObject({room,feet:floor,grounded:true,wet:false,air:600,hp,deaths:0,clip:false});
    return j.state();
  };
  const runner={...j,stand:check};
  await j.walk(20.5,.24);await check(SHEARS,14);
  await hopToward(j.page,runner,SHEARS,25.5,12);
  await hopToward(j.page,runner,SHEARS,29.5,11);
  await j.walk(43.5,.23);await check(SHEARS,11);
}
test('Yarn on copied completed repairs: visible station→far pen reaction on strict 16:9 Low, no old payout',async({page,browser,baseURL},info)=>{
  const historical={...old,[CANOPY]:1,[SETTLED]:1};
  const collected=[...(initial.collected??[]),'coins:a_shears:old-tally','wall:a_shears:81,38'];
  const c=await oldCampBoot(page,{...initial,flags:historical,collected,coins:103,maxHp:7},'en');await c.boot();
  expect((await c.save()).flags[Q]).toBeUndefined();
  await openUmed(page,c);await finishUmed(page,c);
  await up(c);await expect.poll(async()=> (await read(page)).title).toBe(YARN_COPY.en.title);
  await until(page,c,'choice');await select(c);await until(page,c,null);
  const accepted=await c.save();expect(accepted.flags).toMatchObject({...historical,[Q]:1});
  expect(accepted.flags[T]).toBeUndefined();expect(accepted.flags[F]).toBeUndefined();
  const low=async(p:Page)=>{
    await p.setViewportSize({width:960,height:540});
    await p.evaluate(()=>{
      const g=(window as unknown as W).__game;
      g.settings.quality=1;g.settings.fitView=false;g.saveSettings();g.onQuality?.();g.render(1);
    });
  };
  const matched=await part(browser,baseURL,async p=>{
    const w=await woolBoot(p,WOOL,{...accepted,room:WOOL,saveId:camp},'en');await w.boot();await low(p);
    await at(w,46.5);await up(w);expect((await read(p)).toast).toBe(YARN_COPY.en.reference);
    await w.capture(info,'yarn-old-repair-reference-low');
    await at(w,43.5);await up(w);expect((await read(p)).toast).toBe(YARN_COPY.en.wrong);
    await at(w,49.5);await up(w);const saved=await w.save();
    expect(saved.flags).toMatchObject({...historical,[Q]:1,[T]:1});
    expect(saved.flags[F]).toBeUndefined();return saved;
  });
  const observed=await part(browser,baseURL,async p=>{
    const s=await shearsBoot(p,SHEARS,{...matched,room:SHEARS,saveId:camp},'en');await s.boot();await low(p);
    const pose=()=>p.evaluate(()=>{
      const g=(window as unknown as W).__game,p=g.scene as Play;
      const actor=p.ents.find(e=>'heads'in e&&'watchPhase'in e) as unknown as {positions:number[];heads:number[];watchPhase:string};
      const {x,y,viewW,viewH}=p.cam;
      return {positions:actor.positions,heads:actor.heads,phase:actor.watchPhase,quality:g.settings.quality,viewW,viewH,
        visible:actor.positions.every(a=>a-14>=x&&a+14<=x+viewW)&&11*16-18>=y&&11*16<=y+viewH,
        anyVisible:actor.positions.some(a=>a+14>=x&&a-14<=x+viewW),
        firstVisible:actor.positions[0]!-14>=x&&actor.positions[0]!+14<=x+viewW,
        lastVisible:actor.positions[2]!-14>=x&&actor.positions[2]!+14<=x+viewW};
    });
    await toHistoricalStation(s,accepted.maxHp);await s.drive([],12);await up(s);
    expect((await read(p)).toast).toBe(YARN_COPY.en.follow);
    expect(await pose()).toMatchObject({quality:1,viewW:480,viewH:270,anyVisible:false,phase:'away'});
    await s.capture(info,'yarn-old-shears-station-follow-cue-low');
    expect((await read(p)).save.flags[F]).toBeUndefined();
    let glimpsed=false;
    for(let i=0;i<100;i++){
      await s.drive([R],4);const f=await pose();
      if(f.firstVisible&&!f.lastVisible&&f.positions[0]!>75.5*16&&f.heads[0]!<4){
        glimpsed=true;await s.capture(info,'yarn-first-visible-reacting-sheep-low');break;
      }
    }
    expect(glimpsed).toBe(true);expect((await read(p)).save.flags[F]).toBeUndefined();
    await catchAlert(s,pose);
    expect(await pose()).toMatchObject({visible:true,heads:[-3,-3,-3]});
    expect((await read(p)).save.flags[F]).toBeUndefined();
    await s.capture(info,'yarn-old-flock-alert-visible-low');
    await quietUntil(s,async()=> (await read(p)).save.flags[F]===1,150);
    expect(await pose()).toMatchObject({visible:true,heads:[4,4,4],phase:'seen'});
    await s.capture(info,'yarn-old-flock-calm-visible-low');
    const saved=await s.save();
    expect(saved.flags).toMatchObject({...historical,[Q]:1,[T]:1,[F]:1});
    expect(saved).toMatchObject({coins:accepted.coins,maxHp:accepted.maxHp,collected:accepted.collected});
    // The completed old rhythm and already-collected tally are not repeated.
    await s.boot();await toHistoricalStation(s,accepted.maxHp);await s.drive([],25);
    expect((await read(p)).save.flags[F]).toBe(1);
    expect((await s.save())).toMatchObject({coins:accepted.coins,maxHp:accepted.maxHp,collected:accepted.collected});
    return saved;
  });
  await part(browser,baseURL,async p=>{
    const j=await oldCampBoot(p,{...observed,room:camp,saveId:camp},'en');await j.boot();
    await report(p,j);await until(p,j,null);
    const result=await j.save();
    expect(result.flags).toMatchObject({...historical,[Q]:2,[T]:1,[F]:1});
    expect(result).toMatchObject({coins:accepted.coins,maxHp:accepted.maxHp,collected:accepted.collected});
  });
});
