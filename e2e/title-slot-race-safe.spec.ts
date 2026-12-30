/** Synthetic two-tab localStorage, actual Title key navigation, production scratch origin only. */
import {expect,test,type Page,type BrowserContext} from '@playwright/test';
import type {Game} from '../src/game/game';
import type {Loop} from '../src/engine/loop';
import type {Title} from '../src/ui/title';
import type {Play} from '../src/game/play';
test.use({serviceWorkers:'block'});
type W=Window&{__game:Game;__loop:Loop;__raceWrites:{key:string;value:string}[]};
const full=(coins:number,mark:number,visited=['c_roof'])=>JSON.stringify({version:3,room:'c_roof',saveId:'c_roof',abilities:['double'],coins,flags:{'qa:race':mark},visited,collected:['qa:race:'+mark],time:mark*100,deaths:mark});
const v1=full(41,11),v2=full(913,22,['c_roof','c_market']),other=full(271,33);
const trail1=JSON.stringify({qa:'trail V1'}),trail2=JSON.stringify({qa:'trail V2'});
const key=(ns:string,n=0)=>ns+'pamir_shadow_slot_'+n,trail=(ns:string,n=0)=>ns+'pamir_shadow_trail_'+n;
const mode=(world:string)=>world==='classic'?'':'expedition4:';
async function drive(p:Page,keys:string[],n:number){
 for(const k of keys)await p.keyboard.down(k);
 try{await p.evaluate(n=>{const g=(window as unknown as W).__game;for(let i=0;i<n;i++)g.update();},n);}
 finally{for(const k of keys)await p.keyboard.up(k);}
}
async function tap(p:Page,k:string){await drive(p,[k],1);await drive(p,[],4);}
const title=(p:Page)=>p.evaluate(()=>{
 const g=(window as unknown as W).__game,s=g.scene;
 if(!s)throw new Error('Title race probe has no scene');
 const t=s as Title,q=s as Play;
 return {id:s.id,page:t.page,sel:t.sel,slotSel:t.slotSel,slotMenuSel:t.slotMenuSel,
 main:s.id==='Title'?t.mainItems():[],items:s.id==='Title'?t.slotItems():[],
 cached:t.slots?.map(x=>x?{coins:x.coins,marker:x.flags['qa:race']}:null),
 fading:g.fading,play:q.def?{room:q.def.id,coins:q.save.coins,marker:q.save.flags['qa:race'],slot:q.slot}:null};
});
async function showMain(p:Page){
 await drive(p,[],20);
 for(let i=0;i<8;i++){
  if((await title(p)).page==='main'){await drive(p,[],4);if((await title(p)).page==='main')return;}
  const s=await title(p);if(s.page==='press'||s.page==='news')await tap(p,'Enter');else await drive(p,[],5);
 }
 expect((await title(p)).page).toBe('main');
}
async function openSlot(p:Page,n=0){
 const a=await title(p),i=a.main.indexOf('Играть');expect(i).toBeGreaterThanOrEqual(0);
 for(let j=a.sel;j<i;j++)await tap(p,'ArrowDown');await tap(p,'Enter');
 expect((await title(p)).page).toBe('slots');
 const current=(await title(p)).slotSel;
 for(let j=current;j<n;j++)await tap(p,'ArrowDown');await tap(p,'Enter');
 expect((await title(p)).page).toBe('slot');
}
async function enterPlay(p:Page){
 for(let i=0;i<8;i++){
  await drive(p,[],50);const s=await title(p);if(s.id==='Prologue')await tap(p,'Escape');if(s.play)return s.play;
 }
 throw Error('No actual Play after navigation '+JSON.stringify(await title(p)));
}
async function setup(context:BrowserContext,world:string,cleared=false){
 const ns=mode(world),old=await context.newPage();
 const seedV1=cleared?JSON.stringify({...JSON.parse(v1),flags:{'qa:race':11,cleared:1}}):v1;
 await old.addInitScript(({ns,v1,other,trail1})=>{
  if(!localStorage.getItem('qa:raceSeed')){
   for(const pref of ['','expedition4:']){
    localStorage.setItem(pref+'pamir_shadow_slot_0',pref===ns?v1:other);
    localStorage.setItem(pref+'pamir_shadow_trail_0',pref===ns?trail1:'other trail');
    localStorage.setItem(pref+'pamir_shadow_slot_2',other);
    localStorage.setItem(pref+'pamir_shadow_last','0');
    localStorage.setItem(pref+'pamir_shadow_settings',JSON.stringify({lang:'en',music:0,sfx:0,keysAsked:true,shake:false}));
   }
   localStorage.setItem('qa:raceSeed','1');
  }
  const w=window as unknown as W;w.__raceWrites=[];
  const set=Storage.prototype.setItem,remove=Storage.prototype.removeItem;
  Storage.prototype.setItem=function(k,v){if(this===localStorage&&/pamir_shadow_(slot|trail)_/.test(k))w.__raceWrites.push({key:k,value:v});return set.call(this,k,v);};
  Storage.prototype.removeItem=function(k){if(this===localStorage&&/pamir_shadow_(slot|trail)_/.test(k))w.__raceWrites.push({key:k,value:'<deleted>'});return remove.call(this,k);};
  let loop:Loop;Object.defineProperty(window,'__loop',{configurable:true,get:()=>loop,set(v){loop=v;v.stop();}});
 },{ns,v1:seedV1,other,trail1});
 await old.goto('/?world='+world+'&hd=1');await old.waitForFunction(()=>!!(window as unknown as W).__game);await showMain(old);
 expect((await title(old)).cached[0]).toMatchObject({coins:41,marker:11});
 const second=await context.newPage();await second.goto('/favicon.png');
 expect(await second.evaluate(k=>localStorage.getItem(k),key(ns))).toBe(seedV1);
 return {old,second,ns};
}
async function publishV2(second:Page,ns:string,n=0,remove=false){
 await second.evaluate(({k,t,v2,trail2,remove})=>{if(remove){localStorage.removeItem(k);localStorage.removeItem(t);}else{localStorage.setItem(k,v2);localStorage.setItem(t,trail2);}}, {k:key(ns,n),t:trail(ns,n),v2,trail2,remove});
}
async function raw(p:Page,ns:string,n=0){return p.evaluate(({k,t,other,sibling})=>({slot:localStorage.getItem(k),trail:localStorage.getItem(t),other:localStorage.getItem(other),sibling:localStorage.getItem(sibling),writes:(window as unknown as W).__raceWrites}),{k:key(ns,n),t:trail(ns,n),other:key(ns===''?'expedition4:':''),sibling:key(ns,2)});}

async function chooseSlotAction(p:Page,label:string){
 const a=await title(p),idx=a.items.indexOf(label);expect(idx).toBeGreaterThanOrEqual(0);
 for(let j=a.slotMenuSel;j<idx;j++)await tap(p,'ArrowDown');
 for(let j=a.slotMenuSel;j>idx;j--)await tap(p,'ArrowUp');
 await tap(p,'Enter');
}
async function verifyFresh(p:Page,ns:string,n:number,deleted=false){
 await expect.poll(()=>raw(p,ns,n),{timeout:5000}).toMatchObject({slot:deleted?null:v2,trail:deleted?null:trail2});
 return raw(p,ns,n);
}
async function safeRefusal(p:Page,ns:string,n:number,deleted=false,expected=v2){
 await drive(p,[],90);
 const r=await raw(p,ns,n),s=await title(p);
 expect(r).toMatchObject({slot:deleted?null:expected,trail:deleted?null:trail2,writes:[],other,sibling:other});
 expect(s.id).toBe('Title');expect(s.play).toBeNull();expect(s.fading).toBe(false);
 expect(['main','slots','slot']).toContain(s.page);
 return r;
}
for(const world of ['classic','expedition']){
 for(const action of ['continue','existing play','delete confirmed','resurrect deleted','empty new game','stale delete initiation','stale empty initiation'] as const){
  test('Title two-tab safety '+world+' '+action,async({context},info)=>{
   const {old,second,ns}=await setup(context,world);
   if(action==='existing play'||action==='delete confirmed'||action==='stale delete initiation')await openSlot(old);
   if(action==='delete confirmed'){
    await chooseSlotAction(old,'Стереть');expect((await title(old)).page).toBe('confirm');expect((await title(old)).slotMenuSel).toBe(1);
   }
   if(action==='empty new game'||action==='stale empty initiation'){
    await openSlot(old,1);expect((await title(old)).items[0]).toBe('Новая игра');
    if(action==='empty new game'){await tap(old,'Enter');expect((await title(old)).page).toBe('diff');}
   }
   const n=action==='empty new game'||action==='stale empty initiation'?1:0;
   const deleted=action==='resurrect deleted';
   await publishV2(second,ns,n,deleted);const prior=await verifyFresh(old,ns,n,deleted);
   const stale=await title(old);
   if(action==='continue'||action==='existing play'){
    await tap(old,'Enter');const immediate=await raw(old,ns,n);
    expect(immediate).toMatchObject({slot:v2,trail:trail2,writes:[],other,sibling:other});
    const entered=await enterPlay(old);expect(entered).toMatchObject({coins:913,marker:22,slot:0});
    await drive(old,[],45);expect(await raw(old,ns,n)).toMatchObject({slot:v2,trail:trail2,writes:[]});
    // Opening an existing save is read-only; genuine resting still persists.
    await tap(old,'ArrowUp');await drive(old,[],15);
    const sitting=await old.evaluate(()=>((window as unknown as W).__game.scene as Play).player.state);
    expect(sitting).toBe('sit');const rested=await raw(old,ns,n);
    expect(JSON.parse(rested.slot!)).toMatchObject({coins:913,flags:{'qa:race':22},visited:['c_roof','c_market'],collected:['qa:race:22'],deaths:22});
    expect(rested.writes.some(w=>w.key===key(ns,n))).toBe(true);expect(rested.writes.some(w=>w.key===trail(ns,n))).toBe(true);
    await info.attach('latest-resume',{body:JSON.stringify({world,action,prior,stale,immediate,entered,rested},null,2),contentType:'application/json'});
    return;
   }
   // Only act on the still-displayed stale action. If a storage watcher
   // already canceled it, don't accidentally navigate into a different action.
   if(action==='delete confirmed'&&stale.page==='confirm'){await tap(old,'ArrowUp');await tap(old,'Enter');}
   if(action==='resurrect deleted'&&stale.main.includes('Продолжить'))await tap(old,'Enter');
   if(action==='empty new game'&&stale.page==='diff')await tap(old,'Enter');
   if(action==='stale delete initiation'&&stale.page==='slot'&&stale.cached?.[0]?.marker===11)await chooseSlotAction(old,'Стереть');
   if(action==='stale empty initiation'&&stale.page==='slot'&&stale.items[0]==='Новая игра')await tap(old,'Enter');
   const after=await safeRefusal(old,ns,n,deleted);
   await info.attach('stale-refusal',{body:JSON.stringify({world,action,prior,stale,after},null,2),contentType:'application/json'});
  });
 }
 test('Title unchanged confirmed delete still works '+world,async({context})=>{
  const {old,ns}=await setup(context,world);await openSlot(old);await chooseSlotAction(old,'Стереть');
  expect((await title(old)).page).toBe('confirm');await tap(old,'ArrowUp');await tap(old,'Enter');
  const a=await raw(old,ns);expect(a).toMatchObject({slot:null,trail:null,other,sibling:other});
  expect(a.writes).toEqual(expect.arrayContaining([{key:key(ns),value:'<deleted>'},{key:trail(ns),value:'<deleted>'}]));
 });
 test('Title unchanged empty New Game still works '+world,async({context})=>{
  const {old,ns}=await setup(context,world);await openSlot(old,1);await chooseSlotAction(old,'Новая игра');
  expect((await title(old)).page).toBe('diff');await tap(old,'Enter');
  const entered=await enterPlay(old);expect(entered).toMatchObject({room:'c_roof',coins:0,slot:1});
  const a=await raw(old,ns,1);expect(JSON.parse(a.slot!)).toMatchObject({coins:0,abilities:[],flags:{}});expect(a.other).toBe(other);expect(a.sibling).toBe(other);
  expect((await raw(old,ns,0)).slot).toBe(v1);
 });
}
test('Title stale Classic New Game+ refuses newer save after difficulty was open',async({context})=>{
 const {old,second,ns}=await setup(context,'classic',true);await openSlot(old);await chooseSlotAction(old,'Новая игра+');
 expect((await title(old)).page).toBe('diff');await publishV2(second,ns);await verifyFresh(old,ns,0);
 if((await title(old)).page==='diff')await tap(old,'Enter');await safeRefusal(old,ns,0);
});
test('Title stale Classic import confirmation refuses newer save',async({context})=>{
 const {old,second,ns}=await setup(context,'classic');await openSlot(old);
 const pick=old.waitForEvent('filechooser');await chooseSlotAction(old,'Импорт');
 const chooser=await pick;await chooser.setFiles({name:'only-synthetic-qa.json',mimeType:'application/json',buffer:Buffer.from(full(444,44))});
 await expect.poll(()=>title(old),{timeout:6000}).toMatchObject({page:'confirm'});
 await publishV2(second,ns);await verifyFresh(old,ns,0);
 if((await title(old)).page==='confirm'){await tap(old,'ArrowUp');await tap(old,'Enter');}
 await safeRefusal(old,ns,0);
});

for(const world of ['classic','expedition']){
 test('Title stale trail-only change refuses previous delete confirmation '+world,async({context})=>{
  const {old,second,ns}=await setup(context,world);await openSlot(old);await chooseSlotAction(old,'Стереть');
  expect((await title(old)).page).toBe('confirm');
  await second.evaluate(({k,trail2})=>localStorage.setItem(k,trail2),{k:trail(ns),trail2});
  await expect.poll(()=>raw(old,ns),{timeout:5000}).toMatchObject({slot:v1,trail:trail2});
  if((await title(old)).page==='confirm'){await tap(old,'ArrowUp');await tap(old,'Enter');}
  await safeRefusal(old,ns,0,false,v1);
 });
}
