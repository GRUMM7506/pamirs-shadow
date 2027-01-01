import { quietPassages } from './quiet-passages';
import {settleJournalCapture} from './fixtures/journal-capture';
import {expect,test,type Page,type TestInfo} from '@playwright/test';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import {FANN_TRAIL as F} from '../src/world/fann-trail';
import {approachActor,bats,readBats} from './fixtures/bats-native';
import {chalkBoot,reachVadim,crossToMarks,riseFromMark,backToBats} from './fixtures/chalk-native';
import {earnChalk,crossFault} from './fixtures/fault-native';
import {earnRim,reachDryFaultHatch,enterMirror,mirrorUpperDeck} from './fixtures/mirror-native';
import {trulyAlign,crossFromMirror,ropeAnchor,tieRope,toRopeRoof,roofToMarks,inspectRope} from './fixtures/rope-native';
import {kitchenAdvance as advanceTalk} from './fixtures/kitchen-native';
quietPassages();

type J=Awaited<ReturnType<typeof chalkBoot>>;
async function journalState(page:Page){return page.evaluate(()=>{
 const p=(window as unknown as {__game:Game}).__game.scene as Play;
 const m=p.modal as unknown as {sub:number;errands(p:Play):import('../src/game/quests').QuestDef[]};
 const entry=m.errands(p)[m.sub];if(entry?.id!=='fann_trail')throw Error('Selected journal row is not Fann trail');
 return {state:entry.done(p.save)?'done':'active',progress:entry.progress?.(p.save),name:entry.name,hint:entry.hint(p.save)};
});}
async function visibleJournal(page:Page,j:J,info:TestInfo,progress:number,done=false){
 const raw=()=>page.evaluate(()=>localStorage.getItem('expedition4:pamir_shadow_slot_0')),before=await raw();
 const menu=()=>page.evaluate(()=>{const p=(window as unknown as {__game:Game}).__game.scene as Play;
  const m=p.modal as unknown as {page?:string;sel?:number;sub?:number;tab?:number;items?():string[];errands?(p:Play):{id:string}[]}|null;
  return m?{page:m.page,sel:m.sel,sub:m.sub,tab:m.tab,items:m.items?.()??[],ids:m.errands?.(p).map(q=>q.id)??[]}:null;});
 await j.drive(['Escape'],2);await j.drive([],12);
 await expect.poll(async()=>{await j.drive([],2);return menu();}).toMatchObject({page:'main'});
 const m=await menu(),idx=m!.items.indexOf('Журнал');expect(idx).toBeGreaterThanOrEqual(0);
 const delta=idx-(m?.sel??0);for(let n=0;n<Math.abs(delta);n++){await j.drive([delta<0?'ArrowUp':'ArrowDown'],1);await j.drive([],4);}
 await j.drive(['Enter'],2);await j.drive([],10);expect(await menu()).toMatchObject({page:'journal',tab:0});
 await j.drive(['ArrowRight'],1);await j.drive([],20);const list=(await menu())!.ids,index=list.indexOf('fann_trail');expect(index).toBeGreaterThanOrEqual(0);
 for(let n=0;n<index;n++){await j.drive(['ArrowDown'],1);await j.drive([],4);}
 expect(await menu()).toMatchObject({page:'journal',tab:1,sub:index});
 expect(await journalState(page)).toMatchObject({state:done?'done':'active',progress:[progress,4]});
 await settleJournalCapture(page,n=>j.drive([],n));
 await j.capture(info,`fann-journal-${done?'done':progress}`);
 await j.drive(['Escape'],2);await j.drive([],10);await j.drive(['Escape'],2);await j.drive([],10);
 expect(await menu()).toBeNull();expect(await raw()).toBe(before);
}
test.use({serviceWorkers:'block'});
test('Fann journal — one actual Continue round trip and once-only report',async({page},info)=>{
 test.setTimeout(300_000);
 const j=await chalkBoot(page,{flags:{},coins:41,routeGuidance:'help'},'en');
 await j.boot();
 await reachVadim(j);
 const acceptedBefore=await readBats(page);
 expect(acceptedBefore.flags).toMatchObject({[F.quest]:0,[F.chalk]:0,[F.rim]:0,[F.aligned]:0,[F.rope]:0});
 const offered=await approachActor(page,j,bats);
 expect(offered?.lines.join(' ')).toMatch(/Mavluda/u);
 await advanceTalk(page,j,true);
 expect((await readBats(page)).flags[F.quest]).toBe(0);
 await advanceTalk(page,j);
 expect((await j.save()).flags[F.quest]).toBe(1);await visibleJournal(page,j,info,0);
 await crossToMarks(j);
 await earnChalk(page,j);
 expect((await j.save()).flags[F.chalk]).toBe(1);await visibleJournal(page,j,info,1);
 await crossFault(j);
 await earnRim(page,j);
 expect((await j.save()).flags[F.rim]).toBe(1);await visibleJournal(page,j,info,2);
 await reachDryFaultHatch(j);
 await enterMirror(j);
 await mirrorUpperDeck(j);
 await trulyAlign(page,j);await visibleJournal(page,j,info,3);
 await crossFromMirror(j);
 await ropeAnchor(j);await tieRope(j);
 expect((await j.save()).flags).toMatchObject({[F.quest]:1,[F.chalk]:1,[F.rim]:1,[F.aligned]:1,[F.rope]:1});
 await visibleJournal(page,j,info,4);
 await toRopeRoof(j);await roofToMarks(j);await riseFromMark(j);await backToBats(j);
 const before=await inspectRope(page);
 const report=await approachActor(page,j,bats);
 expect(report?.lines.join(' ')).toMatch(/Mavluda/u);
 await advanceTalk(page,j,true);
 expect((await readBats(page)).coins).toBe(before.coins);
 await advanceTalk(page,j);
 expect(await j.save()).toMatchObject({flags:{[F.quest]:2},coins:before.coins+65});
 await visibleJournal(page,j,info,4,true);
 await approachActor(page,j,bats);await advanceTalk(page,j);
 expect((await j.save()).coins).toBe(before.coins+65);
 await j.capture(info,'fann-journal-full-actual-expedition-route');
});
