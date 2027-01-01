import { quietPassages } from './quiet-passages';
import {expect,test,type TestInfo} from '@playwright/test';
import type {Game} from '../src/game/game';
import {T} from '../src/engine/tilemap';
import {BIT} from '../src/engine/input';
import {coldPage,coldDrive,coldCapture} from './fixtures/under-cut-native';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {oldBellows,bellowsApproach,throughBellows,deepAirRefuge,toTopBank,isolateOwnedSwim,raw,capture} from './fixtures/fann-sump-native';
import {hopToward} from './fixtures/road-native';
import {oldSump,toolsRead,tools,sump,bellows,drain,siphon,pipe,rim,kit,oldFlags,oldBosses,dry,original,L,R,D,J,
 toDeepPool,fromSump,toSump,toStation,downShaft,upShaft,fresh,station,initialSort,type SumpNative} from './fixtures/fann-tools-native';
quietPassages();

test.use({serviceWorkers:'block',launchOptions:{args:['--mute-audio'],...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})}});
test.setTimeout(600_000);
const closedNote='Записка скрыта под подвижной полкой.';
const ownerNote='Второй молоток — для тихого сменщика. Свой он отдал новичку. Оставьте этот на полке.';
const completedNote='Под стеллажом открылась записка.';
const openSump={flag:'ab:swim',x:119,y:40,w:1,h:5,closed:false,physical:false};
const openTools={flag:'ab:swim',x:0,y:6,w:1,h:5,closed:false,physical:false};

async function stableCapture(j:SumpNative,info:TestInfo,label:string,n=16){
 // The live label tracker settles on render frames, not simulation ticks.
 // Witness a normal stationary camera and prompt instead of a stale frame.
 await j.page.evaluate(n=>{const g=(window as unknown as {__game:Game}).__game;for(let i=0;i<n;i++){g.update();g.render(1);}},n);
 await capture(j,info,label);
}


test('182: genuine legacy Sump entry, two tools wrong and swapped, fresh held input, local note and reversible return',async({page},info)=>{
 const j=await oldSump(page),before=await toolsRead(page),storage=await raw(page);
 expect(before).toMatchObject({room:sump,f:11,...dry,...original,abilities:[...kit],bosses:oldBosses,saveId:sump});
 await toDeepPool(j);await j.walk(112.5,.25);await j.stand(sump,41);
 expect((await toolsRead(page)).gates).toEqual(expect.arrayContaining([expect.objectContaining(openSump)]));
 await capture(j,info,'182-old-Sump-supported-right-bank');
 await fromSump(j);const entered=await toolsRead(page,true);
 expect(entered).toMatchObject({room:tools,f:11,...dry,...original,shape:'111/001',actor:initialSort,saveId:sump,lighting:false,stops:0,seam:Array(5).fill(T.EMPTY)});
 expect(entered.gates).toEqual(expect.arrayContaining([expect.objectContaining(openTools)]));
 expect(entered.future).toEqual([Array(5).fill(T.EMPTY),Array(4).fill(T.EMPTY)]);
 expect(entered.gates).toEqual(expect.arrayContaining([expect.objectContaining({flag:'all:ab:light,ab:double,fann_echo_addressed',x:13,y:16,w:4,h:1,closed:true,physical:true})]));
 expect(entered.gates).toEqual(expect.arrayContaining([expect.objectContaining({flag:'ab:swim',x:89,y:6,w:1,h:5,closed:false,physical:false})]));
 await capture(j,info,'182-real-Sump-to-Tools-doorway-minimum-light');
 // The optional task cannot become a gate: return immediately before touching either item.
 await toSump(j);expect(await toolsRead(page)).toMatchObject({room:sump,f:41,...dry,...original,flags:before.flags});
 await fromSump(j);expect((await toolsRead(page)).actor).toMatchObject(initialSort);
 // Linked Rim hatch stays physically cold without owned Light even on deliberate drops.
 await j.walk(14.5,.22);await j.stand(tools,11);await j.drive([D,J],35);await j.drive([],25);await j.stand(tools,14);await j.drive([D,J],25);await j.drive([],25);
 const rimShut=await toolsRead(page,true);expect(rimShut).toMatchObject({room:tools,f:16,...dry,preview:null});
 expect(rimShut.future?.[1]).toEqual(Array(4).fill(T.EMPTY));expect(rimShut.gates).toEqual(expect.arrayContaining([expect.objectContaining({flag:'all:ab:light,ab:double,fann_echo_addressed',x:13,y:16,w:4,h:1,closed:true,physical:true})]));await capture(j,info,'182-linked-Rim-strict-cold-physical');
 await hopToward(j.page,j,tools,14.5,14);await hopToward(j.page,j,tools,14.5,11);await j.stand(tools,11);
 // Empty-handed rack and a fresh but too-distant Up cannot place anything.
 await toStation(j,station.rackUp);expect((await fresh(j)).actor).toMatchObject(initialSort);
 await toStation(j,station.first-4);expect((await fresh(j)).actor).toMatchObject(initialSort);
 await toStation(j,station.first-2);await stableCapture(j,info,'182-first-source-side-no-prompt');
 await toStation(j,station.first);await j.drive([],75);await stableCapture(j,info,'182-first-source-two-carved-notches-no-Charog');await j.drive([J],6);
 expect((await toolsRead(page)).ground).toBe(false);expect((await fresh(j)).actor).toMatchObject(initialSort);
 await j.drive([],45);await j.stand(tools,11);const picked=await fresh(j,35);
 expect(picked.actor).toMatchObject({spots:[-1,1],held:0,solved:false});
 await capture(j,info,'182-first-notched-hammer-carried-held-Up-once');
 await toStation(j,station.rackUp);const wrong=await fresh(j,35);
 expect(wrong.actor).toMatchObject({spots:[2,1],held:-1,solved:false});
 await capture(j,info,'182-wrong-upper-rack-remains-reversible');
 // Real missed pit, ordinary jump retry, then a second distinct tool.
 await j.walk(46.5,.22);await j.drive([],20);await j.stand(tools,13);
 await capture(j,info,'182-real-shallow-recess-catch');
 await hopToward(page,j,tools,49.5,11);await toStation(j,station.second-2);await stableCapture(j,info,'182-second-source-side-no-prompt');
 await toStation(j,station.second);await j.drive([],75);await stableCapture(j,info,'182-second-source-one-carved-notch-no-Charog');
 expect((await fresh(j)).actor).toMatchObject({spots:[2,-1],held:1,solved:false});
 await capture(j,info,'182-second-distinct-notched-hammer-carried');
 // Swap the right tool into the upper rack; wrong tool returns to hand, no duplicates.
 await toStation(j,station.rackUp);expect((await fresh(j)).actor).toMatchObject({spots:[-1,2],held:0,solved:false});
 await capture(j,info,'182-corrected-upper-rack-one-tool-still-missing');
 await toStation(j,86.5);await j.drive([],12);
 const pipeOpen=await toolsRead(page,true);expect(pipeOpen).toMatchObject({room:tools,f:11,...dry});
 expect(pipeOpen.future?.[0]).toEqual(Array(5).fill(T.EMPTY));expect(pipeOpen.gates).toEqual(expect.arrayContaining([expect.objectContaining({flag:'ab:swim',x:89,y:6,w:1,h:5,closed:false,physical:false})]));await capture(j,info,'182-Pipe-connected-open-dry-seam');
 await downShaft(j);await j.walk(station.note,.22);await j.stand(tools,29);
 const premature=await fresh(j);expect(premature.actor).toMatchObject({spots:[-1,2],held:0,solved:false});
 expect(premature.actor?.noteVisible).toBe(false);expect(premature.toast).toBe(closedNote);await capture(j,info,'182-premature-note-not-revealed-with-only-one-correct-tool');
 await j.walk(station.rackDown,.22);await j.stand(tools,29);const solved=await fresh(j,35);
 expect(solved.actor).toMatchObject({spots:[3,2],held:-1,solved:true});expect(solved.toast).toBe(completedNote);
 await capture(j,info,'182-both-real-distinct-tools-in-correct-racks');
 await j.walk(station.note,.22);await j.stand(tools,29);const note=await fresh(j);
 expect(note.actor).toMatchObject({spots:[3,2],held:-1,solved:true});
 expect(note.actor?.noteVisible).toBe(true);expect(note.toast).toBe(ownerNote);await stableCapture(j,info,'182-real-local-note-second-hammer-owner',20);
 const noteAgain=await fresh(j,20);expect(noteAgain).toMatchObject({toast:note.toast,flags:before.flags,...original,light:before.light,bosses:before.bosses,amulets:before.amulets,saveId:sump});
 // The completed rack is left for the absent worker, not taken again.
 await j.walk(station.rackDown,.22);await j.drive([],8);const doneAgain=await fresh(j);
 expect(doneAgain.actor).toMatchObject({spots:[3,2],held:-1,solved:true});expect(doneAgain.toast).toBe(completedNote);
 await upShaft(j);await toStation(j,2.5);await toSump(j);
 const returned=await toolsRead(page);expect(returned).toMatchObject({room:sump,f:41,...dry,...original,flags:before.flags,abilities:before.abilities,bosses:before.bosses,amulets:before.amulets,light:before.light,saveId:sump});
 expect(returned.visits).toContain(tools);expect(returned.visits).not.toContain(pipe);expect(returned.visits).not.toContain(rim);expect(await raw(page)).toBe(storage);
 await capture(j,info,'182-real-Tools-to-Sump-supported-return');
 // Both leaving and Continue reset only the local optional arrangement.
 await fromSump(j);expect((await toolsRead(page)).actor).toMatchObject(initialSort);
 await j.boot();await j.drive([],20);expect(await toolsRead(page)).toMatchObject({room:sump,f:11,...dry,...original,flags:before.flags,saveId:sump});
});

test('182: actual Bellows-rooted Swim-only passage to Sump and Tools independent of sorting and old composite',async({page},info)=>{
 const j=await oldBellows(page),storage=await raw(page);
 await isolateOwnedSwim(page,true);await j.drive([],3);
 expect(await toolsRead(page)).toMatchObject({room:bellows,abilities:['swim'],bosses:['nahang','bronze']});
 await bellowsApproach(j);await throughBellows(j);
 await deepAirRefuge(j);await toTopBank(j);await toDeepPool(j);await fromSump(j);
 expect(await toolsRead(page)).toMatchObject({room:tools,f:11,...dry,...original,abilities:['swim'],bosses:['nahang','bronze'],actor:initialSort});
 await capture(j,info,'182-actual-Bellows-rooted-Swim-only-entry');
 // Reach lower shelf and back with ordinary jumps, still no required sorting proof.
 await downShaft(j);await j.walk(station.note,.22);await j.stand(tools,29);
 const untaught=await fresh(j);expect(untaught.actor).toMatchObject(initialSort);expect(untaught.actor?.noteVisible).toBe(false);expect(untaught.toast).toBe(closedNote);
 await upShaft(j);await toStation(j,2.5);await toSump(j);
 expect(await toolsRead(page)).toMatchObject({room:sump,f:41,...dry,...original,abilities:['swim'],bosses:['nahang','bronze'],saveId:bellows});
 expect(await raw(page)).toBe(storage);await capture(j,info,'182-Swim-only-return-no-sorting');
});

test('182: no-owned-Swim physical gates deny even forged raw flag; old Sump dry steps retryable',async({browser,baseURL},info)=>{
 for(const [room,x,y,gate,dir] of [[sump,117,44,{x:119,y:40,w:1,h:5},R],[tools,2,10,{x:0,y:6,w:1,h:5},L]] as const){
  const ctx=await browser.newContext({baseURL,viewport:{width:960,height:540},serviceWorkers:'block'});
  try{
   const page=await ctx.newPage();await coldPage(page,room,x,y);await isolateOwnedSwim(page,false);await coldDrive(page,[],4);
   const before=await toolsRead(page);
   expect(before).toMatchObject({room,abilities:[],flags:{'ab:swim':1},...dry});
   expect(before.gates).toEqual(expect.arrayContaining([expect.objectContaining({...gate,flag:'ab:swim',closed:true,physical:true})]));
   await coldDrive(page,[dir],60);await coldDrive(page,[],10);const blocked=await toolsRead(page,true);
   expect(blocked).toMatchObject({room,...dry,preview:null,abilities:[]});
   expect(blocked.gates).toEqual(expect.arrayContaining([expect.objectContaining({...gate,flag:'ab:swim',closed:true,physical:true})]));
   await coldCapture(page,info.outputPath('182-cold-'+room+'-gate.png'));expect(await raw(page)).toBeNull();
   if(room===sump){
    await coldDrive(page,[J,L],24);await coldDrive(page,[],35);
    const up=await toolsRead(page);expect(up).toMatchObject({room:sump,...dry});expect([43,41]).toContain(up.f);
    if(up.f===43){await coldDrive(page,[J,L],17);await coldDrive(page,[],35);}
    expect(await toolsRead(page)).toMatchObject({room:sump,f:41,...dry});
   }else{
    await coldDrive(page,[R],65);await coldDrive(page,[],15);
    expect(await toolsRead(page)).toMatchObject({room:tools,f:11,...dry});
   }
   await coldCapture(page,info.outputPath('182-cold-'+room+'-retreat.png'));
  }finally{await ctx.close();}
 }
});

test('182: strict legal Tools archive, missing Sump visit or forged Swim returns genuine prior samovar',async({browser,baseURL},info)=>{
 const history=['l_cave','r_sogd_names',drain,siphon,bellows,sump,tools];
 for(const spec of [
  {label:'legal',abilities:[...kit],bosses:oldBosses,visited:history,saveId:tools,wanted:tools},
  {label:'forged-swim',abilities:['double'] as const,bosses:oldBosses,visited:history,saveId:'l_cave',wanted:'l_cave'},
  {label:'missing-Sump',abilities:[...kit],bosses:oldBosses,visited:history.filter(id=>id!==sump),saveId:'l_cave',wanted:'l_cave'},
  {label:'missing-old-root',abilities:['swim'] as const,bosses:['nahang','bronze'],visited:history,saveId:'l_cave',wanted:'l_cave'},
 ]){
  const ctx=await browser.newContext({baseURL,viewport:{width:960,height:540},serviceWorkers:'block'});
  try{
   const page=await ctx.newPage(),j=await oldSump(page,{room:tools,saveId:spec.saveId,abilities:[...spec.abilities],bosses:[...spec.bosses],visited:[...spec.visited],flags:{...oldFlags,...(spec.label==='forged-swim'?{'ab:swim':1}:{})}});
   await j.drive([],25);const at=await toolsRead(page);
   expect(at).toMatchObject({room:spec.wanted,...dry,...original,abilities:[...spec.abilities],bosses:spec.bosses});
   expect(await j.save()).toMatchObject({room:spec.wanted,saveId:spec.wanted,...original,abilities:[...spec.abilities]});
   if(spec.wanted===tools)expect(at).toMatchObject({f:11,actor:initialSort,stops:0});
   await capture(j,info,'182-archive-'+spec.label);
  }finally{await ctx.close();}
 }
});

test('182: trusted rotated touch real doorway, two-thumb recess, distinct placements and local note',async({browser,baseURL},info)=>{
 const ctx=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 try{
  const page=await ctx.newPage();await auditTouches(page);const j=await oldSump(page);
  await toDeepPool(j);await j.walk(112.5,.22);await j.stand(sump,41);
  await j.walk(114.75,.16);await j.drive([],10);await j.stand(sump,43);
  await j.walk(117.5,.22);await j.drive([],10);await j.stand(sump,45);
  const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
  const touch=new FannTouch(page,await ctx.newCDPSession(page));
  let start=await audit();await touch.stick(42,0);await touch.mask(BIT.right);
  for(let n=0;n<75&&(await toolsRead(page)).room!==tools;n+=3)await j.drive([],3);
  await touch.release(false,n=>j.drive([],n));await j.drive([],25);
  expect(await toolsRead(page)).toMatchObject({room:tools,f:11,...dry,actor:initialSort});
  expect(await audit()).toMatchObject({keyboard:start.keyboard,synthetic:0,maxActive:1});
  await capture(j,info,'182-rotated-touch-real-doorway');
  async function tapUp(hold=1){
   const baseline=await audit();await touch.stick(0,-42);await touch.mask(BIT.up);
   await j.drive([],hold);await touch.release(false,n=>j.drive([],n));await j.drive([],4);
   expect(await audit()).toMatchObject({keyboard:baseline.keyboard,synthetic:0});return toolsRead(page);
  }
  // Keyboard only stages safe walking positions; each interaction and the
  // dedicated two-thumb recess leap are genuine trusted touch events.
  await toStation(j,station.first);expect((await tapUp(35)).actor).toMatchObject({spots:[-1,1],held:0,solved:false});
  await j.walk(46.5,.22);await j.drive([],18);await j.stand(tools,13);
  start=await audit();await touch.stick(42,0);await touch.button('jump');await touch.mask(BIT.right|BIT.jump);
  for(let n=0;n<55&&(await toolsRead(page)).x<49.75;n++)await j.drive([],1);
  await touch.release(false,n=>j.drive([],n));await j.drive([],45);
  expect(await toolsRead(page)).toMatchObject({room:tools,f:11,...dry,actor:{spots:[-1,1],held:0,solved:false}});
  expect(await audit()).toMatchObject({keyboard:start.keyboard,synthetic:0,maxActive:2});
  await capture(j,info,'182-trusted-two-thumb-ordinary-recess-retry-carrying-hammer');
  await downShaft(j);await j.walk(station.rackDown,.22);await j.stand(tools,29);
  expect((await tapUp(25)).actor).toMatchObject({spots:[3,1],held:-1,solved:false});
  await upShaft(j);await toStation(j,station.second);expect((await tapUp()).actor).toMatchObject({spots:[3,-1],held:1,solved:false});
  await toStation(j,station.rackUp);expect((await tapUp(25)).actor).toMatchObject({spots:[3,2],held:-1,solved:true});
  await downShaft(j);await j.walk(station.note,.22);await j.stand(tools,29);const note=await tapUp();
  expect(note.actor).toMatchObject({spots:[3,2],held:-1,solved:true});expect(note.actor?.noteVisible).toBe(true);expect(note.toast).toBe(ownerNote);
  await stableCapture(j,info,'182-rotated-portrait-note-readable-on-trusted-Up',20);
  await upShaft(j);await toStation(j,2.5);await toSump(j);expect(await toolsRead(page)).toMatchObject({room:sump,f:41,...dry,...original});
 }finally{await ctx.close();}
});
