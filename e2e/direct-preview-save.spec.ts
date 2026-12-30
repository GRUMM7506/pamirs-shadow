/** Read/write only disposable synthetic localStorage on scratch localhost origins. */
import {expect,test,type Page} from '@playwright/test';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import type {Loop} from '../src/engine/loop';
import type {Title} from '../src/ui/title';
test.use({serviceWorkers:'block'});
test.setTimeout(90000);
type W=Window&{__game:Game;__loop:Loop;__writes:{key:string;value:string;phase:string}[];__phase:string};
const prefixes=['','expedition4:','atlas4:','preview:','expedition4:preview:','atlas4:preview:'];
const slot=(namespace:string,n=0)=>namespace+'pamir_shadow_slot_'+n;
const trail=(namespace:string,n=0)=>namespace+'pamir_shadow_trail_'+n;
const seeded=Object.fromEntries(prefixes.flatMap((p,i)=>[
 [slot(p),JSON.stringify({version:3,room:'c_roof',saveId:'c_roof',coins:817+i,abilities:['double'],flags:{'qa:sentinel':600+i},visited:['c_roof'],collected:['qa:unique:'+i],time:5000+i,deaths:7})],
 [slot(p,1),JSON.stringify({version:3,room:'c_roof',saveId:'c_roof',coins:1900+i,flags:{'qa:sibling':700+i},visited:['c_roof'],time:8000+i})],
 [trail(p),JSON.stringify({room:'qa-trail-'+i,frames:[],total:7777+i})],
 [p+'pamir_shadow_last','0'],[p+'pamir_shadow_settings',JSON.stringify({lang:'en',music:0,sfx:0,shake:false,keysAsked:true})],
 ]));
async function seed(page:Page){
 await page.addInitScript(({seeded})=>{
  if(!localStorage.getItem('qa:seeded')){for(const [key,value]of Object.entries(seeded))localStorage.setItem(key,value);localStorage.setItem('qa:seeded','1');}
  const w=window as unknown as W;w.__writes=[];w.__phase='boot';
  const set=Storage.prototype.setItem,remove=Storage.prototype.removeItem;
  Storage.prototype.setItem=function(key,value){if(this===localStorage)w.__writes.push({key,value,phase:w.__phase});return set.call(this,key,value);};
  Storage.prototype.removeItem=function(key){if(this===localStorage)w.__writes.push({key,value:'<removed>',phase:w.__phase});return remove.call(this,key);};
  let loop:Loop;Object.defineProperty(window,'__loop',{configurable:true,get:()=>loop,set(v:Loop){loop=v;v.stop();}});
 },{seeded});
}
async function drive(page:Page,keys:string[],ticks:number){
 for(const k of keys)await page.keyboard.down(k);
 try{await page.evaluate(ticks=>{const g=(window as unknown as W).__game;for(let i=0;i<ticks;i++)g.update();},ticks);}
 finally{for(const k of keys)await page.keyboard.up(k);}
}
function fields(page:Page){
 return page.evaluate(({prefixes})=>{
  const w=window as unknown as W,p=w.__game.scene as Play;
  const raw=Object.fromEntries(prefixes.flatMap(ns=>[0,1].flatMap(n=>['slot_','trail_'].map(kind=>{
    const key=ns+'pamir_shadow_'+kind+n;return [key,localStorage.getItem(key)];
  }))));
  const saves=p.def?p.ents.filter(e=>'saveId'in e&&'sitting'in e).map(e=>({x:e.cx/16,f:(e.y+e.h)/16,sitting:e.sitting,id:e.saveId})):[];
  return {state:p.def?{room:p.def.id,slot:p.slot,bodyX:p.player.cx/16,feet:p.player.bottom/16,ground:p.player.onGround,state:p.player.state,coins:p.save.coins,marker:p.save.flags['qa:sentinel'],abilities:[...p.save.abilities],time:p.save.time,saveId:p.save.saveId,saves}:null,raw,writes:w.__writes.filter(a=>/pamir_shadow_(slot|trail)_/.test(a.key))};
 },{prefixes});
}
async function genuineRest(page:Page){
 await page.evaluate(()=>{(window as unknown as W).__phase='real-control';});
 await drive(page,[],22);
 let s=(await fields(page)).state!;
 expect(s.saves.length).toBeGreaterThan(0);
 const target=s.saves[0]!.x;
 for(let i=0;i<50&&Math.abs(s.bodyX-target)>1;i++){
  await drive(page,[s.bodyX<target?'ArrowRight':'ArrowLeft'],5);await drive(page,[],5);s=(await fields(page)).state!;
 }
 expect(s.ground).toBe(true);expect(Math.abs(s.bodyX-target)).toBeLessThan(1.25);
 await drive(page,['ArrowUp'],1);await drive(page,[],15);
 s=(await fields(page)).state!;
 expect(s.state).toBe('sit');expect(s.saves[0]?.sitting).toBe(true);
 return s;
}
function preserveOthers(after:Awaited<ReturnType<typeof fields>>,active:string){
 for(const [key,value]of Object.entries(seeded))if(/pamir_shadow_(slot|trail)_/.test(key)&&key!==slot(active)&&key!==trail(active))expect(after.raw[key],key).toBe(value);
}
async function titlePage(page:Page){
 return page.evaluate(()=>{const g=(window as unknown as W).__game,s=g.scene as Title;return {id:s.id,page:s.page,items:s.id==='Title'?s.mainItems():[],sel:s.sel,slotSel:s.slotSel,fading:g.fading};});
}
async function tap(page:Page,key:string){await drive(page,[key],1);await drive(page,[],4);}
async function showMain(page:Page){
 await drive(page,[],20);
 for(let i=0;i<6;i++){
  const s=await titlePage(page);
  if(s.page==='main'){await drive(page,[],3);if((await titlePage(page)).page==='main')return;}
  const at=await titlePage(page);
  if(at.page==='press'||at.page==='news')await tap(page,'Enter');
  else await drive(page,[],5);
 }
 expect((await titlePage(page)).page).toBe('main');
}
async function enterPlay(page:Page){
 for(let i=0;i<8;i++){
  await drive(page,[],50);
  const s=await titlePage(page);
  if(s.id==='Prologue')await tap(page,'Escape');
  if((await fields(page)).state)return;
 }
 throw Error('Title did not start play: '+JSON.stringify(await titlePage(page)));
}

for(const world of ['classic','expedition'] as const){
 const ns=world==='classic'?'':'expedition4:';
 for(const [label,query] of [['room','room=c_roof'],['ab','ab=all'],['play','play=1'],['cross-zone','room=v_camp'],['prod-pack-draft','room=c_roof&pack=draft']] as const){
  test('Preview is disposable in production '+world+' '+label,async({page},info)=>{
   await seed(page);await page.goto('/?world='+world+'&hd=1&'+query);
   await page.waitForFunction(()=>!!(window as unknown as W).__game);
   const boot=await fields(page);expect(boot.state?.slot).toBe(-1);expect(boot.state?.marker).toBeUndefined();
   expect(boot.raw[slot(ns)]).toBe(seeded[slot(ns)]);
   expect(boot.writes).toEqual([]);
   const sit=await genuineRest(page),after=await fields(page);
   expect(after.raw[slot(ns)]).toBe(seeded[slot(ns)]);
   expect(after.raw[trail(ns)]).toBe(seeded[trail(ns)]);
   const written=JSON.parse(after.raw[slot(ns)]!);expect(written.flags['qa:sentinel']).toBe(JSON.parse(seeded[slot(ns)]!).flags['qa:sentinel']);
   expect(written.coins).toBe(JSON.parse(seeded[slot(ns)]!).coins);expect(sit.coins).toBe(0);expect(sit.saveId).not.toBe('');
   expect(after.writes).toEqual([]);preserveOthers(after,ns);
   const evidence={mode:'production',world,label,query,slotKey:slot(ns),before:JSON.parse(seeded[slot(ns)]!),boot:boot.state,bootSlot:JSON.parse(boot.raw[slot(ns)]!),rest:sit,after:written,writes:after.writes.map(w=>({key:w.key,phase:w.phase,valueLength:w.value.length})),otherSlotsUnchanged:true};
   await info.attach('actual-write-evidence',{body:JSON.stringify(evidence,null,2),contentType:'application/json'});
   console.log('PREVIEW_REPRO '+JSON.stringify(evidence));
   await page.screenshot({path:info.outputPath('actual-samovar.png')});
  });
 }
 test('CONTROL normal title Continue '+world,async({page},info)=>{
  await seed(page);await page.goto('/?world='+world+'&hd=1');
  await page.waitForFunction(()=>!!(window as unknown as W).__game);
  expect((await fields(page)).state).toBeNull();
  await showMain(page);
  expect((await titlePage(page)).items[0]).toBe('Продолжить');
  expect((await titlePage(page)).sel).toBe(0);
  await tap(page,'Enter');await enterPlay(page);await drive(page,[],45);
  const boot=await fields(page);expect(boot.state?.marker).toBe(JSON.parse(seeded[slot(ns)]!).flags['qa:sentinel']);
  await genuineRest(page);const after=await fields(page),written=JSON.parse(after.raw[slot(ns)]!);
  expect(written.coins).toBe(JSON.parse(seeded[slot(ns)]!).coins);expect(written.flags['qa:sentinel']).toBe(boot.state?.marker);preserveOthers(after,ns);
  const evidence={control:'title Continue',world,before:JSON.parse(seeded[slot(ns)]!),after:written,writes:after.writes.map(w=>({key:w.key,phase:w.phase,valueLength:w.value.length}))};
  console.log('PREVIEW_REPRO '+JSON.stringify(evidence));await info.attach('control-evidence',{body:JSON.stringify(evidence,null,2),contentType:'application/json'});
 });
 if(process.env.PREVIEW_DEV_URL)test('CONTROL dev pack=draft isolated '+world,async({page},info)=>{
  await seed(page);await page.goto(process.env.PREVIEW_DEV_URL+'/?world='+world+'&hd=1&room=c_roof&pack=draft');
  await page.waitForFunction(()=>!!(window as unknown as W).__game);
  await genuineRest(page);const after=await fields(page),draft=ns+'preview:';
  expect(after.raw[slot(ns)]).toBe(seeded[slot(ns)]);expect(after.raw[trail(ns)]).toBe(seeded[trail(ns)]);
  expect(after.raw[slot(draft)]).not.toBe(seeded[slot(draft)]);expect(after.raw[trail(draft)]).not.toBe(seeded[trail(draft)]);preserveOthers(after,draft);
  const evidence={control:'DEV pack=draft',world,normalUnchanged:true,draftBefore:JSON.parse(seeded[slot(draft)]!),draftAfter:JSON.parse(after.raw[slot(draft)]!),writes:after.writes.map(w=>({key:w.key,phase:w.phase,valueLength:w.value.length}))};
  console.log('PREVIEW_REPRO '+JSON.stringify(evidence));await info.attach('control-evidence',{body:JSON.stringify(evidence,null,2),contentType:'application/json'});
 });
}

for(const world of ['classic','expedition'] as const){
 test('CONTROL selected New Game writes only empty slot 2 '+world,async({page},info)=>{
  const ns=world==='classic'?'':'expedition4:';
  await seed(page);await page.goto('/?world='+world+'&hd=1');
  await page.waitForFunction(()=>!!(window as unknown as W).__game);
  await showMain(page);
  expect((await titlePage(page)).items.slice(0,2)).toEqual(['Продолжить','Играть']);
  await tap(page,'ArrowDown');await tap(page,'Enter');
  expect((await titlePage(page)).page).toBe('slots');
  expect((await titlePage(page)).slotSel).toBe(0);
  await tap(page,'ArrowDown');await tap(page,'ArrowDown');
  expect((await titlePage(page)).slotSel).toBe(2);
  await tap(page,'Enter');expect((await titlePage(page)).page).toBe('slot');
  await tap(page,'Enter');expect((await titlePage(page)).page).toBe('diff');
  await tap(page,'Enter');await enterPlay(page);await drive(page,[],45);
  expect((await fields(page)).state).toMatchObject({room:'c_roof',slot:2,coins:0});
  await genuineRest(page);
  const after=await fields(page);preserveOthers(after,ns);
  expect(after.raw[slot(ns)]).toBe(seeded[slot(ns)]);expect(after.raw[trail(ns)]).toBe(seeded[trail(ns)]);
  const saved=await page.evaluate(ns=>JSON.parse(localStorage.getItem(ns+'pamir_shadow_slot_2')!),ns);
  expect(saved).toMatchObject({room:'c_roof',saveId:'c_roof',coins:0});expect(saved.flags['qa:sentinel']).toBeUndefined();
  expect(after.writes.filter(w=>w.key.endsWith('slot_2')).length).toBeGreaterThan(0);
  expect(after.writes.some(w=>w.key===ns+'pamir_shadow_trail_2')).toBe(true);
  await info.attach('new-game-evidence',{body:JSON.stringify({world,saved,writes:after.writes.map(w=>({key:w.key,phase:w.phase,valueLength:w.value.length}))},null,2),contentType:'application/json'});
 });
}
