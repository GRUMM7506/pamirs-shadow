import {expect,test,type Page,type TestInfo} from '@playwright/test';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import type {QuestDef} from '../src/game/quests';
import {FANN_TRAIL as F} from '../src/world/fann-trail';
import {chalkBoot,reachVadim,crossToMarks} from './fixtures/chalk-native';
import {arch,keys,shopBoot} from './fixtures/sharif-shop-native';
import {WOOL,WEST,woolBoot} from './fixtures/wool-native';
import {settleJournalCapture} from './fixtures/journal-capture';
import type {WellNative} from './fixtures/well-native';

test.use({serviceWorkers:'block',viewport:{width:960,height:540}});
test.setTimeout(180_000);
type W=Window&{__game:Game};
// Independent persisted receipt key: avoid importing the game's world graph into Node.
const YQ='q:yarn';

async function inspect(page:Page,j:WellNative,info:TestInfo,id:string,room:string,expectedHint:string,expectedHelp:string){
  const read=()=>page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play,m=p.modal as unknown as
      {page:string;sel:number;sub:number;tab:number;guidanceText?:string|null;items?():string[];errands?(p:Play):QuestDef[]}|null;
    const rows=m?.page==='journal'&&m.tab===1&&typeof m.errands==='function'?m.errands(p):[];
    const q=rows[m?.sub??0];
    return {room:p.def.id,mode:p.save.routeGuidance,flags:p.save.flags,coins:p.save.coins,collected:p.save.collected,abilities:p.save.abilities,maxHp:p.save.maxHp,
      menu:m?{page:m.page,sel:m.sel,sub:m.sub,tab:m.tab,text:m.guidanceText??null,items:m.page==='main'?m.items?.()??[]:[],ids:rows.map(v=>v.id),
        entry:q?{id:q.id,hint:q.hint(p.save),done:q.done(p.save)}:null}:null};
  });
  const press=async(key:string)=>{await j.drive([key],1);await j.drive([],5);};
  const main=async(name:string)=>{
    const m=(await read()).menu!;expect(m.page).toBe('main');
    const i=m.items.indexOf(name);expect(i).toBeGreaterThanOrEqual(0);
    for(let k=0;k<Math.abs(i-m.sel);k++)await press(i<m.sel?'ArrowUp':'ArrowDown');
    await press('Enter');
  };
  const row=async(i:number)=>{
    const m=(await read()).menu!;expect(m.page).toBe('guidance');
    for(let k=0;k<Math.abs(i-m.sub);k++)await press(i<m.sub?'ArrowUp':'ArrowDown');
    expect((await read()).menu?.text).toBeNull(); // selection alone never requests
    await press('Enter');
  };
  expect((await read()).room).toBe(room);
  await j.drive(['Escape'],2);await j.drive([],12);
  // Pause is lazy-loaded; await its real observed menu rather than assuming a synchronous import.
  await expect.poll(async()=>{await j.drive([],2);return (await read()).menu?.page;},{timeout:15_000}).toBe('main');
  const baseline=await read();let neutral:string|undefined;
  for(const [i,mode] of (['explore','hints','help'] as const).entries()){
    await main('Подсказки пути');expect((await read()).menu?.text).toBeNull();
    await row(i);expect(await read()).toMatchObject({mode,menu:{page:'guidance',text:null}});
    await press('Escape');await main('Журнал');
    // Reopening the journal keeps its selected tab; use observed real navigation.
    const tab=(await read()).menu!.tab;
    for(let k=0;k<Math.abs(tab-1);k++)await press(tab<1?'ArrowRight':'ArrowLeft');
    const m=(await read()).menu!,index=m.ids.indexOf(id);expect(m.tab).toBe(1);expect(index).toBeGreaterThanOrEqual(0);
    for(let k=0;k<Math.abs(index-m.sub);k++)await press(index<m.sub?'ArrowUp':'ArrowDown');
    const q=(await read()).menu?.entry;expect(q).toMatchObject({id,done:false});
    expect(q?.hint).toContain(expectedHint);expect(q?.hint).not.toContain(expectedHelp);
    if(neutral===undefined)neutral=q!.hint;else expect(q?.hint).toBe(neutral);
    await settleJournalCapture(page,n=>j.drive([],n));
    await j.capture(info,id+'-neutral-journal-'+mode);
    await press('Escape');await main('Подсказки пути');expect((await read()).menu?.text).toBeNull();
    if(mode!=='explore'){
      await row(3);expect((await read()).menu?.text).toBe(mode==='help'?expectedHelp:expectedHint);
      await j.capture(info,id+'-explicit-'+mode);
    }
    await press('Escape');expect((await read()).menu?.page).toBe('main');
  }
  const end=await read();expect(end).toMatchObject({flags:baseline.flags,coins:baseline.coins,collected:baseline.collected,abilities:baseline.abilities,maxHp:baseline.maxHp});
}

test('Fann accepted route: neutral card, explicit scoped lamp guidance',async({page},info)=>{
  const j=await chalkBoot(page,{flags:{[F.quest]:1},coins:41},'en');await j.boot();
  await reachVadim(j);await crossToMarks(j);
  await inspect(page,j,info,'fann_trail','k_trail_marks','The chalk stones west of the Bat Hall.',
    'At the old arrow on the chalk stones, keep the lamp shining on the notches.');
});
test('Sharif heard heel: neutral card, explicit legal eastern route',async({page},info)=>{
  const j=await shopBoot(page,{abilities:['double'],flags:{[keys.heard]:1}},'en');await j.boot();
  await inspect(page,j,info,'boot',arch,'A bootmaker works nearby.',
    'Return from the boards to the bench above the shop. Follow the upper ledges to the east entrance and talk to Usto Sharif.');
});
test('Yarn accepted old repaired canopy: neutral card, explicit scoped comparison',async({page},info)=>{
  const j=await woolBoot(page,WOOL,{abilities:['wall'],flags:{[WEST]:1,[YQ]:1,a_wool_canopy:1}},'en');await j.boot();
  await inspect(page,j,info,'yarn',WOOL,'The sample on the frame in the Wool Yard is visible now.',
    'Inspect the sample, then compare the spools beside it.');
});
