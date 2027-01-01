import { quietPassages } from './quiet-passages';
import {expect,test,type Page} from '@playwright/test';
import {T} from '../src/engine/tilemap';
import {BIT} from '../src/engine/input';
import {coldPage,coldDrive,coldCapture} from './fixtures/under-cut-native';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {isolateOwnedSwim,raw,airHudPixels} from './fixtures/fann-sump-native';
import {oldTools,oldSiphon,pipeRead,toolsRead,tools,pipe,sump,siphon,bellows,drain,kit,dry,original,oldBosses,oldFlags,L,R,U,D,J,X,
 fromTools,toTools,toStation,upperPipe,lowerPipe,intoPipeBasin,pipeRoofOut,downSiphon,siphonIntoPipe,pipeRefuge,pipeFromRefugeToBank,
 siphonRefuge,siphonRefugeToThroat,climbSiphon,siphonWest,until,capture,continuousKeyboard,trialWaterReturn,stageStrike,primeStrike,earlyWater,tooLateStrike,lateWater,landHigh,type Stroke} from './fixtures/fann-pipe-native';
quietPassages();

test.use({serviceWorkers:'block',launchOptions:{args:['--mute-audio'],...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})}});
test.setTimeout(600_000);
const side={flag:'ab:swim',x:30,y:23,w:1,h:5,closed:false,physical:false};
const roof={flag:'ab:swim',x:13,y:0,w:4,h:1,closed:false,physical:false};
const oldComposite='all:boss:dark,ab:swim,ab:double';
const initialTrial={phase:'idle',remaining:0,progress:0};
const armedText='Труба отозвалась. Держи ход к высокой скобе.';
const missText='Отзвук стих. Вода внизу; вернись к низкой грани.';
const landedText='Скоба отозвалась вторым ударом. Эту трубу берегли для обратной дороги смены.';

async function assertAirHud(page:Page,stage:'low'|'rising'|'dry'){
 const paint=await airHudPixels(page);
 if(stage==='low'){
  expect(paint.air).toBeGreaterThan(0);expect(paint.air).toBeLessThanOrEqual(60);
  expect(paint.red,JSON.stringify(paint)).toBeGreaterThan(8);expect(paint.empty).toBeGreaterThan(45);
  expect(paint.slots,JSON.stringify(paint)).toEqual(['red',...Array(9).fill('empty')]);
 }else if(stage==='rising'){
  expect(paint.air).toBeGreaterThanOrEqual(570);expect(paint.air).toBeLessThan(600);
  expect(paint.cyan,JSON.stringify(paint)).toBeGreaterThan(120);expect(paint.red).toBeLessThan(2);
  expect(paint.slots,JSON.stringify(paint)).toEqual(Array(10).fill('cyan'));
 }else{
  expect(paint).toMatchObject({wet:false,air:600});expect(paint.red+paint.cyan,JSON.stringify(paint)).toBeLessThan(3);expect(paint.empty).toBeLessThan(6);
 }
}

test('183: legal independent Siphon Continue, old two current throats, genuine wet entrance both ways and both low-air refuges',async({page},info)=>{
 const j=await oldSiphon(page),before=await pipeRead(page),storage=await raw(page);
 expect(before).toMatchObject({room:siphon,f:5,...dry,...original,abilities:['swim','double'],bosses:oldBosses,saveId:siphon,lighting:false});
 expect(before.gates.filter(g=>g.flag===oldComposite)).toEqual(expect.arrayContaining([
  expect.objectContaining({x:0,y:6,closed:false}),expect.objectContaining({x:133,y:0,closed:false})]));
 await siphonWest(j);await capture(j,info,'183-actual-old-Siphon-throats-and-intact-gauge');
 const collar=await pipeRead(page,true);expect(collar).toMatchObject({room:siphon,f:12,...dry,siphonFloor:Array(4).fill(T.WATER)});
 expect(collar.gates).toEqual(expect.arrayContaining([
  expect.objectContaining({flag:'ab:swim',x:22,y:14,w:4,h:1,closed:false,physical:false}),
  expect.objectContaining({flag:'ab:swim',x:13,y:50,w:4,h:1,closed:false,physical:false})
 ]));
 await downSiphon(j);await siphonIntoPipe(j);
 const entry=await pipeRead(page,true);
 expect(entry).toMatchObject({room:pipe,shape:'11/01',hp:5,deaths:0,lighting:false,stops:0,actor:initialTrial,pipeRoof:Array(4).fill(T.WATER),pipeSide:Array(5).fill(T.EMPTY)});
 expect(entry.gates).toEqual(expect.arrayContaining([expect.objectContaining(side),expect.objectContaining(roof)]));
 await capture(j,info,'183-real-Siphon-to-Pipe-wet-roof-minimum-light');
 await pipeRefuge(j,j.drive,true,async stage=>{if(stage!=='full')await assertAirHud(page,stage);await capture(j,info,'183-actual-Pipe-air-bell-'+stage);});
 await pipeFromRefugeToBank(j);await assertAirHud(page,'dry');await capture(j,info,'183-real-Pipe-upper-bank-no-gauge-dry');
 // The optional Pogo trial cannot block ordinary travel or require either extra ability.
 await lowerPipe(j);await toTools(j);expect(await pipeRead(page)).toMatchObject({room:tools,f:11,...dry,...original,saveId:siphon});
 await fromTools(j);await upperPipe(j);await intoPipeBasin(j);await pipeRoofOut(j);
 await siphonRefuge(j,j.drive,true,async stage=>{if(stage!=='full')await assertAirHud(page,stage);await capture(j,info,'183-actual-Siphon-new-return-bell-'+stage);});
 await climbSiphon(j);
 const returned=await pipeRead(page);expect(returned).toMatchObject({room:siphon,f:12,...dry,...original,flags:before.flags,abilities:before.abilities,bosses:before.bosses,amulets:before.amulets,light:before.light,saveId:siphon});
 expect(returned.visits).toEqual(expect.arrayContaining([pipe,tools]));
 expect(returned.gates.filter(g=>g.flag===oldComposite)).toEqual(expect.arrayContaining([
  expect.objectContaining({x:0,y:6,closed:false}),expect.objectContaining({x:133,y:0,closed:false})]));
 expect(await raw(page)).toBe(storage);await assertAirHud(page,'dry');await capture(j,info,'183-real-Pipe-to-old-Siphon-dry-return');
});

test('183: isolated actual Swim-only from old Tools, both new edges reciprocal, old Siphon triple gate still closed',async({page},info)=>{
 const j=await oldTools(page),storage=await raw(page);await isolateOwnedSwim(page,true);await j.drive([],3);
 const scoped=await pipeRead(page);expect(scoped).toMatchObject({room:tools,abilities:['swim'],bosses:['nahang','bronze']});
 await fromTools(j);expect(await pipeRead(page)).toMatchObject({room:pipe,f:28,...dry,abilities:['swim'],actor:initialTrial});
 await upperPipe(j);await intoPipeBasin(j);await pipeRoofOut(j);
 await siphonRefuge(j);await climbSiphon(j);
 const upper=await pipeRead(page);expect(upper).toMatchObject({room:siphon,f:12,...dry,abilities:['swim'],bosses:['nahang','bronze']});
 expect(upper.gates.filter(g=>g.flag===oldComposite)).toEqual(expect.arrayContaining([
  expect.objectContaining({x:0,y:6,closed:true,physical:true}),expect.objectContaining({x:133,y:0,closed:true,physical:true})]));
 await capture(j,info,'183-Swim-only-old-Siphon-composite-gates-closed');
 // Real approach to former shared Bellows border, no unauthorized old shortcut.
 await j.walk(19.6,.24);await j.stand(siphon,12);await j.hop(L,6,20,23);await j.stand(siphon,11);
 await j.drive([L],135);await j.drive([],12);
 expect(await pipeRead(page,true)).toMatchObject({room:siphon,...dry,preview:null});
 await j.walk(16.5,.22);await j.drive([],12);await j.stand(siphon,11);
 await j.walk(23.5,.22);await j.drive([],15);await j.stand(siphon,12);
 await downSiphon(j);await siphonIntoPipe(j);await pipeRefuge(j);await pipeFromRefugeToBank(j);
 await lowerPipe(j);await toTools(j);
 expect(await pipeRead(page)).toMatchObject({room:tools,f:11,...dry,...original,abilities:['swim'],bosses:['nahang','bronze'],flags:scoped.flags,saveId:tools});
 expect(await raw(page)).toBe(storage);await capture(j,info,'183-Swim-only-real-both-reciprocal-route-return');
});

test('183: cold raw fake Swim cannot open any physical seam or intake; dry catch and ordinary retreat',async({browser,baseURL},info)=>{
 const probes=[
  {room:tools,x:87,y:10,gate:{x:89,y:6,w:1,h:5},keys:[R],dry:true},
  {room:pipe,x:32,y:27,gate:{x:30,y:23,w:1,h:5},keys:[L],dry:true},
  {room:siphon,x:23,y:11,gate:{x:22,y:14,w:4,h:1},keys:[D,J],dry:true},
  {room:siphon,x:14,y:48,gate:{x:13,y:50,w:4,h:1},keys:[D],dry:false},
  {room:pipe,x:14,y:1,gate:{x:13,y:0,w:4,h:1},keys:[U,J],dry:false},
 ];
 for(const spec of probes){
  const ctx=await browser.newContext({baseURL,viewport:{width:960,height:540},serviceWorkers:'block'});
  try{
   const page=await ctx.newPage();await coldPage(page,spec.room,spec.x,spec.y);await isolateOwnedSwim(page,false);await coldDrive(page,[],3);
   const before=await pipeRead(page);expect(before).toMatchObject({room:spec.room,abilities:[],flags:{'ab:swim':1}});
   expect(before.gates).toEqual(expect.arrayContaining([expect.objectContaining({...spec.gate,flag:'ab:swim',closed:true,physical:true})]));
   // Wet negative direct probes may freeze from native deep-water damage.
   // Independently verify real collision surface, not just a rejected save.
   await coldDrive(page,spec.keys,spec.dry?55:12);await coldDrive(page,[],5);
   const blocked=await pipeRead(page,true);expect(blocked).toMatchObject({room:spec.room,abilities:[],preview:null});
   expect(blocked.gates).toEqual(expect.arrayContaining([expect.objectContaining({...spec.gate,flag:'ab:swim',closed:true,physical:true})]));
   if(spec.dry){
    expect(blocked).toMatchObject(dry);
    if(spec.room===siphon){
     expect(blocked.f).toBe(14);await coldDrive(page,[],5);await coldDrive(page,[J],39);await coldDrive(page,[],13);
     expect(await pipeRead(page)).toMatchObject({room:siphon,f:12,...dry});
    }else{
     await coldDrive(page,[spec.room===tools?L:R],spec.room===tools?65:30);await coldDrive(page,[],10);
     expect(await pipeRead(page)).toMatchObject({room:spec.room,...dry});
    }
   }
   await coldCapture(page,info.outputPath('183-cold-'+spec.room+'-'+spec.x+'-'+spec.y+'.png'));expect(await raw(page)).toBeNull();
  }finally{await ctx.close();}
 }
});

test('183: legal independent Tools and Siphon archives extend genuine visited path, false root or raw Swim denied',async({browser,baseURL},info)=>{
 const siphonRoot=['l_cave','r_sogd_names',drain,siphon],toolsRoot=[...siphonRoot,bellows,sump,tools];
 for(const spec of [
  {label:'Tools-root',room:pipe,saveId:pipe,abilities:[...kit],visited:[...toolsRoot,pipe],wanted:pipe},
  {label:'Siphon-root',room:pipe,saveId:pipe,abilities:['swim','double'] as const,visited:[...siphonRoot,pipe],wanted:pipe},
  {label:'alternate-Tools-root',room:tools,saveId:tools,abilities:['swim','double'] as const,visited:[...siphonRoot,pipe,tools],wanted:tools},
  {label:'missing-genuine-root',room:pipe,saveId:'l_cave',abilities:['swim','double'] as const,visited:['l_cave',pipe,tools],wanted:'l_cave'},
  {label:'forged-Swim',room:pipe,saveId:'l_cave',abilities:['double'] as const,visited:[...toolsRoot,pipe],wanted:'l_cave'},
 ]){
  const ctx=await browser.newContext({baseURL,viewport:{width:960,height:540},serviceWorkers:'block'});
  try{
   const page=await ctx.newPage(),j=await oldTools(page,{room:spec.room,saveId:spec.saveId,abilities:[...spec.abilities],bosses:oldBosses,visited:[...spec.visited],flags:{...oldFlags,...(spec.label==='forged-Swim'?{'ab:swim':1}:{})}});
   await j.drive([],25);const at=await pipeRead(page);
   expect(at).toMatchObject({room:spec.wanted,...dry,...original,abilities:[...spec.abilities],bosses:oldBosses});
   expect(await j.save()).toMatchObject({room:spec.wanted,saveId:spec.wanted,...original,abilities:[...spec.abilities]});
   if(spec.wanted===pipe)expect(at).toMatchObject({room:pipe,f:11,actor:initialTrial,stops:0});
   if(spec.wanted===tools)expect(await toolsRead(page)).toMatchObject({room:tools,f:11,actor:{spots:[0,1],held:-1,solved:false}});
   await capture(j,info,'183-archive-'+spec.label);
  }finally{await ctx.close();}
 }
});

test('183: actual Tools Continue, early and late genuine misses, low Pogo strike to timed high bracket once and return',async({page},info)=>{
 const j=await oldTools(page),before=await pipeRead(page),storage=await raw(page);
 expect(before).toMatchObject({room:tools,f:11,...dry,...original,abilities:[...kit],bosses:oldBosses,saveId:tools,lighting:false});
 await fromTools(j);const entry=await pipeRead(page,true);
 expect(entry).toMatchObject({room:pipe,f:28,...dry,...original,shape:'11/01',actor:initialTrial,pipeSide:Array(5).fill(T.EMPTY),pipeRoof:Array(4).fill(T.WATER),stops:0});
 expect(entry.gates).toEqual(expect.arrayContaining([expect.objectContaining(side),expect.objectContaining(roof)]));
 await capture(j,info,'183-real-Tools-to-Pipe-inset-dry-entry-minimum-light',16);
 // True optional route, not a puzzle gate: immediate unarmed return.
 await toTools(j);expect(await pipeRead(page)).toMatchObject({room:tools,f:11,...dry,flags:before.flags,...original});
 await fromTools(j);expect((await pipeRead(page)).actor).toMatchObject(initialTrial);
 const stroke=continuousKeyboard(j);
 const early=await earlyWater(j,stroke);expect(early).toMatchObject({room:pipe,wet:true,hp:5,deaths:0,actor:{phase:'idle'}});
 await capture(j,info,'183-real-early-airborne-strike-missed-into-water');
 await trialWaterReturn(j,stroke);
 const tooLate=await tooLateStrike(j,stroke);expect(tooLate).toMatchObject({room:pipe,wet:true,hp:5,deaths:0,actor:{phase:'idle'}});
 await capture(j,info,'183-real-too-late-strike-missed-into-water');
 await trialWaterReturn(j,stroke);
 const delayed=await lateWater(j,stroke);expect(delayed).toMatchObject({room:pipe,hp:5,deaths:0,wet:true,actor:{phase:'miss'},toast:missText});
 await capture(j,info,'183-actual-low-strike-armed-but-delayed-high-bracket-miss');
 await trialWaterReturn(j,stroke);await stroke([],55);expect((await pipeRead(page)).actor).toMatchObject(initialTrial);
 const armed=await primeStrike(j,stroke);
 expect(armed).toMatchObject({room:pipe,hp:5,deaths:0,wet:false,ground:false,actor:{phase:'armed'},toast:armedText,double:true,star:true,dash:true});
 expect(armed.pogo).toBeGreaterThan(0);expect(armed.vy).toBeLessThan(0);expect(armed.actor?.remaining).toBeGreaterThan(40);
 await capture(j,info,'183-genuine-falling-low-face-Pogo-native-meter');
 const landed=await landHigh(j,stroke);
 expect(landed).toMatchObject({room:pipe,f:23,...dry,...original,actor:{phase:'landed'},toast:landedText,
  flags:before.flags,abilities:before.abilities,bosses:before.bosses,amulets:before.amulets,light:before.light,saveId:tools});
 await capture(j,info,'183-real-timed-high-bracket-landing-second-echo',18);
 // High one-way is real: deliberate drop into safe water and return, no reward or key.
 await stroke([D,J],2);await until(j,[D],s=>s.wet,120,stroke);await trialWaterReturn(j,stroke);
 expect(await pipeRead(page)).toMatchObject({room:pipe,f:28,...dry,actor:{phase:'landed'},flags:before.flags,...original});
 await toTools(j);
 const returned=await pipeRead(page);expect(returned).toMatchObject({room:tools,f:11,...dry,...original,flags:before.flags,abilities:before.abilities,bosses:before.bosses,amulets:before.amulets,light:before.light,saveId:tools});
 expect(await raw(page)).toBe(storage);await capture(j,info,'183-real-Pipe-to-Tools-return-after-trial',16);
 await fromTools(j);expect((await pipeRead(page)).actor).toMatchObject(initialTrial);
 await j.boot();await j.drive([],25);expect(await pipeRead(page)).toMatchObject({room:tools,f:11,...dry,...original,flags:before.flags,saveId:tools});
});

test('183: trusted portrait two-thumb Pogo and current-free recovery, actual wet roof and oxygen HUD',async({browser,baseURL},info)=>{
 const ctx=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 try{
  const page=await ctx.newPage();await auditTouches(page);const j=await oldTools(page);
  const touch=new FannTouch(page,await ctx.newCDPSession(page));
  const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
  let held=0;
  const stroke:Stroke=async(keys,n)=>{
   const x=keys.includes(L)?-42:keys.includes(R)?42:0,y=keys.includes(U)?-42:keys.includes(D)?42:0;
   const bits=(x<0?BIT.left:x>0?BIT.right:0)|(y<0?BIT.up:y>0?BIT.down:0)|(keys.includes(J)?BIT.jump:0)|(keys.includes(X)?BIT.attack:0);
   if(bits!==held){
    if(held)await touch.releaseAtNextFrame();
    await page.waitForFunction(()=> (window as unknown as FannWindow).__game.input.touchMask===0);
    if(x||y)await touch.stick(x,y);
    if(keys.includes(J))await touch.button('jump');
    if(keys.includes(X))await touch.button('attack');
    if(bits)await touch.mask(bits);held=bits;
   }
   await j.drive([],n);
  };
  // Actual dry approach to new side by keyboard, then genuine one-finger crossing.
  await toStation(j,87.5);await j.stand(tools,11);let baseline=await audit();
  await until(j,[R],s=>s.room===pipe,90,stroke);await stroke([],30);
  expect(await pipeRead(page)).toMatchObject({room:pipe,f:28,...dry,actor:initialTrial});
  expect(await audit()).toMatchObject({keyboard:baseline.keyboard,synthetic:0,maxActive:1});
  await stageStrike(j);baseline=await audit();
  expect((await earlyWater(j,stroke,true)).actor?.phase).toBe('idle');await trialWaterReturn(j,stroke);
  expect(await audit()).toMatchObject({keyboard:baseline.keyboard,synthetic:0,maxActive:2});
  await stageStrike(j);baseline=await audit();
  expect((await lateWater(j,stroke,true)).actor?.phase).toBe('miss');await trialWaterReturn(j,stroke);await stroke([],55);
  expect(await audit()).toMatchObject({keyboard:baseline.keyboard,synthetic:0,maxActive:2});
  await stageStrike(j);baseline=await audit();
  const armed=await primeStrike(j,stroke,true);expect(armed.actor?.phase).toBe('armed');
  await capture(j,info,'183-portrait-trusted-two-thumb-low-face-strike');
  await landHigh(j,stroke);expect(await audit()).toMatchObject({keyboard:baseline.keyboard,synthetic:0,maxActive:2});
  await capture(j,info,'183-portrait-real-high-bracket-landing',18);
  await stroke([D,J],2);await until(j,[D],s=>s.wet,100,stroke);await trialWaterReturn(j,stroke);await stroke([],3);
  expect(await audit()).toMatchObject({keyboard:baseline.keyboard,synthetic:0,maxActive:2});
  // Keyboard stages the legal upper bank; the complete wet crossing and
  // air-bell approach/refill are real one-finger touch input.
  await upperPipe(j);await intoPipeBasin(j);baseline=await audit();
  await pipeRoofOut(j,stroke);
  await siphonRefuge(j,stroke,true,async stage=>{if(stage!=='full'){await assertAirHud(page,stage);expect((await airHudPixels(page)).view.rot).toBe(true);}await capture(j,info,'183-portrait-actual-return-bell-'+stage);});
  await siphonRefugeToThroat(j,stroke);await siphonIntoPipe(j,stroke);await pipeRefuge(j,stroke);
  await pipeFromRefugeToBank(j,stroke,false);await stroke([],3);
  expect(await audit()).toMatchObject({keyboard:baseline.keyboard,synthetic:0,maxActive:2});
  expect(await pipeRead(page)).toMatchObject({room:pipe,f:5,...dry});await assertAirHud(page,'dry');
  await capture(j,info,'183-portrait-dry-bank-gauge-hidden');
  await j.walk(40.5,.22);await j.drive([],12);await j.stand(pipe,11);
  await lowerPipe(j);await toTools(j);expect(await pipeRead(page)).toMatchObject({room:tools,f:11,...dry,...original});
 }finally{await ctx.close();}
});
