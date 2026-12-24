/** Genuine direct-preview vs selected-title achievement checks in synthetic scratch profiles. */
import {expect,test,type Page} from '@playwright/test';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import type {Loop} from '../src/engine/loop';
import type {Title} from '../src/ui/title';

test.use({serviceWorkers:'block',launchOptions:{args:['--mute-audio'],...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})}});
test.setTimeout(90000);
type Probe=Window&{__game:Game;__loop:Loop;__achWrites:{key:string;value:string}[]};
const save=JSON.stringify({version:3,room:'c_roof',saveId:'c_roof',abilities:['dash'],coins:19,flags:{'qa:ach':42},visited:['c_roof'],collected:[],time:0,deaths:0});
const seedAch='["tea"]';
const prefixes=['','expedition4:'];
async function setup(page:Page){
 await page.addInitScript(({save,seedAch,prefixes})=>{
  if(!localStorage.getItem('qa:achSeeded')){
   for(const ns of prefixes){
    localStorage.setItem(ns+'pamir_shadow_ach',seedAch);
    localStorage.setItem(ns+'pamir_shadow_slot_0',save);
    localStorage.setItem(ns+'pamir_shadow_last','0');
    localStorage.setItem(ns+'pamir_shadow_settings',JSON.stringify({lang:'en',music:0,sfx:0,keysAsked:true,shake:false}));
   }
   localStorage.setItem('qa:achSeeded','1');
  }
  const w=window as unknown as Probe;w.__achWrites=[];
  const set=Storage.prototype.setItem,remove=Storage.prototype.removeItem;
  Storage.prototype.setItem=function(k,v){if(this===localStorage&&/pamir_shadow_ach$/.test(k))w.__achWrites.push({key:k,value:v});return set.call(this,k,v);};
  Storage.prototype.removeItem=function(k){if(this===localStorage&&/pamir_shadow_ach$/.test(k))w.__achWrites.push({key:k,value:'<deleted>'});return remove.call(this,k);};
  let loop:Loop;Object.defineProperty(window,'__loop',{configurable:true,get:()=>loop,set(v){loop=v;v.stop();}});
 },{save,seedAch,prefixes});
}
async function drive(page:Page,keys:string[],ticks:number){
 for(const k of keys)await page.keyboard.down(k);
 try{await page.evaluate(n=>{const g=(window as unknown as Probe).__game;for(let i=0;i<n;i++)g.update();},ticks);}
 finally{for(const k of keys)await page.keyboard.up(k);}
}
async function tap(page:Page,key:string){await drive(page,[key],1);await drive(page,[],4);}
async function title(page:Page){return page.evaluate(()=>{const g=(window as unknown as Probe).__game,t=g.scene as Title;return {scene:g.scene?.id,page:t.page,items:g.scene?.id==='Title'?t.mainItems():[],sel:t.sel};});}
async function playState(page:Page){
 return page.evaluate(()=>{
  const w=window as unknown as Probe,p=w.__game.scene as Play;
  return {state:p?.def?{room:p.def.id,slot:p.slot,time:p.save.time,abilities:[...p.save.abilities],rush:!!p.rush,marker:p.save.flags['qa:ach']}:null,
   classic:localStorage.getItem('pamir_shadow_ach'),
   expedition:localStorage.getItem('expedition4:pamir_shadow_ach'),
   classicSlot:localStorage.getItem('pamir_shadow_slot_0'),
   expeditionSlot:localStorage.getItem('expedition4:pamir_shadow_slot_0'),
   writes:[...w.__achWrites]};
 });
}
async function titleContinue(page:Page){
 await drive(page,[],20);
 for(let i=0;i<10;i++){
  const s=await title(page);
  if(s.page==='main'){await drive(page,[],3);if((await title(page)).page==='main')break;}
  if(s.page==='press'||s.page==='news')await tap(page,'Enter');else await drive(page,[],5);
 }
 const s=await title(page);expect(s.page).toBe('main');expect(s.items[0]).toBe('Продолжить');expect(s.sel).toBe(0);
 await tap(page,'Enter');
 for(let i=0;i<10;i++){
  await drive(page,[],30);
  const scene=await title(page);
  if(scene.scene==='Prologue')await tap(page,'Escape');
  if((await playState(page)).state!==null)return;
 }
 throw Error('Title did not enter Play');
}
for(const world of ['classic','expedition'] as const){
 const key=world==='classic'?'pamir_shadow_ach':'expedition4:pamir_shadow_ach';
 const other=world==='classic'?'expedition':'classic';
 test('Direct preview never grants global achievements '+world,async({page},info)=>{
  await setup(page);await page.goto('/?world='+world+'&hd=1&room=c_roof&ab=dash');await page.waitForFunction(()=>!!(window as unknown as Probe).__game);
  const before=await playState(page);expect(before.state).toMatchObject({room:'c_roof',slot:-1,abilities:['dash'],rush:false});
  expect(before[world]).toBe(seedAch);expect(before[other]).toBe(seedAch);expect(before.writes).toEqual([]);
  for(let i=0;i<6&&(await playState(page)).state!.time<70;i++)await drive(page,[],60);
  const after=await playState(page);expect(after.state!.time).toBeGreaterThanOrEqual(60);expect(after[other]).toBe(seedAch);expect(after.classicSlot).toBe(save);expect(after.expeditionSlot).toBe(save);
  const evidence={world,key,before,after};console.log('PREVIEW_ACH_EVIDENCE '+JSON.stringify(evidence));await info.attach('preview-ach-evidence',{body:JSON.stringify(evidence,null,2),contentType:'application/json'});
  expect(after[world]).toBe(seedAch);expect(after.writes).toEqual([]);
 });
 test('Selected title slot can earn Dash achievement '+world,async({page},info)=>{
  await setup(page);await page.goto('/?world='+world+'&hd=1');await page.waitForFunction(()=>!!(window as unknown as Probe).__game);
  const before=await playState(page);expect(before.state).toBeNull();expect(before[world]).toBe(seedAch);
  await titleContinue(page);
  for(let i=0;i<6&&(await playState(page)).state!.time<70;i++)await drive(page,[],60);
  const after=await playState(page);
  const evidence={world,key,before,after};console.log('TITLE_ACH_EVIDENCE '+JSON.stringify(evidence));await info.attach('title-ach-evidence',{body:JSON.stringify(evidence,null,2),contentType:'application/json'});
  expect(after.state).toMatchObject({slot:0,abilities:['dash'],rush:false,marker:42});
  expect(after.state!.time).toBeGreaterThanOrEqual(60);expect(after[world]).toBe('["tea","dash"]');expect(after[other]).toBe(seedAch);expect(after.writes).toEqual([{key,value:'["tea","dash"]'}]);
 });
}
