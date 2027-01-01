import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import {BIT} from '../src/engine/input';
import {FANN_TRAIL as F} from '../src/world/fann-trail';
import {T} from '../src/engine/tilemap';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {D,J,L,R} from './fixtures/well-native';
import {straightUp} from './fixtures/measure-native';
import {fault,observeFault,westPoolBank} from './fixtures/fault-native';
import {exitMirror} from './fixtures/mirror-native';
import {proof,receipts} from './fixtures/resonance-native';
import {arch,archBoot,archEvents,archTravelStops,backToMirror,bench,deck,dry,fromMirrorToLower,intoArch,keeper,keys,
  leaveArch,mirror,properSteps,readArch,readResonance,resonance,restArch,riseFromRest,underLooseBoard,watchArchSteps} from './fixtures/sharif-arch-native';
quietPassages();

test.use({serviceWorkers:'block'});
const noSharif={heard:0,fixed:0,tested:0,open:0,call:0};
type W=Window&{__game:Game};

test('142: реальный обратимый путь от Каблука без навыков, старый настил и чай в Надсапожной',async({page},info)=>{
  test.setTimeout(105000);
  const j=await archBoot(page,{visited:['l_cave',mirror]},'en');
  await j.boot();await fromMirrorToLower(j);
  const before=await readResonance(page,true);
  expect(before.visits).not.toContain(arch);
  await watchArchSteps(page);
  const first=await intoArch(j);
  expect(first).toMatchObject({checkpoint:mirror,flags:proof,proof:noSharif,abilities:[],sfx:0,lit:false,flashes:false,canvasW:480,
    funds:37,items:receipts});
  expect(first.visits).toContain(arch);
  await j.capture(info,'142-real-d400-dry-arch-first-arrival-at-1x');
  await j.drive([],100);
  expect(await readArch(page)).toMatchObject({x:first.x,feet:11,ground:true,...dry,proof:noSharif});
  const seated=await restArch(j);
  expect(seated).toMatchObject({funds:37,items:receipts,proof:{...noSharif,heard:1}});
  expect(seated.tea).toContain('В путь');
  const old=properSteps(await archEvents(page));
  expect(old.some(a=>a.n==='step'&&a.pitch>1)).toBe(true);
  expect(old.some(a=>a.n==='clink')).toBe(true);
  await j.capture(info,'142-real-brass-samovar-seat-no-minted-repair');
  expect(await j.save()).toMatchObject({room:arch,saveId:arch,coins:37,collected:receipts,flags:{[keys.heard]:1}});
  expect(await archTravelStops(j)).toEqual(expect.arrayContaining([arch,'l_cave']));
  await riseFromRest(j);
  await j.walk(34.5,.23);await j.drive([],20);
  const sign=await readArch(page,true);
  expect(sign.lines).toEqual(expect.arrayContaining([expect.objectContaining({x:34.5,y:14,text:expect.stringMatching(/shavings.*tea/i)})]));
  await j.capture(info,'142-English-workshop-note-muted-and-unlit-does-not-promise-a-door');
  await leaveArch(j);
  expect(await backToMirror(j)).toMatchObject({room:mirror,feet:11,ground:true,...dry,reachedFuture:true,
    coins:37,collected:receipts,abilities:[],checkpoint:arch});
  await j.capture(info,'142-real-d401-then-cabin-back-to-Mirror');
  await j.boot();await j.drive([],90);
  expect(await readArch(page)).toMatchObject({room:arch,x:keeper,feet:bench,ground:true,...dry,hits:0,checkpoint:arch,
    funds:37,items:receipts,proof:{...noSharif,heard:1}});
});

test('142: импорт ремонта проверяют настоящими шагами по доске, не прыжком, стоянием или нижней полкой',async({page},info)=>{
  test.setTimeout(105000);
  const carried={...proof,[keys.fixed]:1,[keys.open]:1,'old:unrelated':7};
  const j=await archBoot(page,{flags:carried},'tg');
  await j.boot();await fromMirrorToLower(j);await intoArch(j);
  await j.drive([],120);
  expect(await readArch(page)).toMatchObject({lang:'tg',proof:{...noSharif,fixed:1,open:1},flags:carried});
  const before=await j.save();
  await watchArchSteps(page);
  await underLooseBoard(j);
  await j.walk(15.8,.22);await j.drive([],36);
  const wrong=await readArch(page,true);
  expect(wrong).toMatchObject({room:arch,feet:14,ground:true,...dry,proof:{...noSharif,fixed:1,open:1}});
  expect((await archEvents(page)).some(e=>e.n==='step'&&e.feet===14)).toBe(true);
  expect(await j.save()).toEqual(before);
  await j.capture(info,'142-wrong-lower-shelf-has-native-footsteps-but-does-not-test-the-board');
  await j.drive([J],30);await j.drive([],30);
  expect(await readArch(page)).toMatchObject({room:arch,feet:11,ground:true,...dry,proof:{...noSharif,fixed:1,open:1}});
  expect(await j.save()).toEqual(before);
  const audioBefore=await archEvents(page);
  await j.axes('Walk with genuine weight and speed across the repaired board',arch,[[L,'x','less',12.95,60,true]]);
  await j.drive([],9);
  const passed=await readArch(page,true);
  expect(passed).toMatchObject({room:arch,feet:11,ground:true,...dry,proof:{...noSharif,fixed:1,open:1,tested:1},
    flags:carried,funds:37,items:receipts,checkpoint:mirror,future:[false,false,false],futureVisits:[]});
  const tested=properSteps((await archEvents(page)).slice(audioBefore.length));
  expect(tested.some(e=>e.n==='step'&&e.pitch<.95)).toBe(true);
  expect(tested.every(e=>e.n!=='clink')).toBe(true);
  expect(passed.toast).toContain('Пас аз таъмир садои пошна ҳамвортар шуд.');
  expect(await j.save()).toMatchObject({coins:37,collected:receipts,flags:{...carried,[keys.tested]:1}});
  await j.capture(info,'142-repaired-footstep-registered-on-the-real-tread');
  const stable=await j.save();
  for(let i=0;i<2;i++){await j.walk(16.2,.22);await j.walk(13.0,.22);}
  expect(await j.save()).toEqual(stable);
});

test('142: после настоящего отдыха гибель в существующем пруду возвращает к безопасному самовару и в Continue',async({page},info)=>{
  test.setTimeout(140000);
  const j=await archBoot(page,{coins:0,abilities:['swim']});
  await j.boot();await fromMirrorToLower(j);await intoArch(j);
  await restArch(j);await riseFromRest(j);
  await leaveArch(j);await backToMirror(j);await exitMirror(j);
  await j.walk(32.6,.22);
  for(const f of [46,43,40,37,34,31,28])await straightUp(j,fault,f);
  await westPoolBank(j);
  await j.axes('Enter the original nearby water bed honestly',fault,[[R,'x','more',42.8,120]]);
  await j.axes('Submerge using the acquired swimming ability',fault,[[D,'y','more',42,170]]);
  expect(await observeFault(page)).toMatchObject({room:fault,wet:true,headWet:true,hp:5,deaths:0});
  await j.capture(info,'142-real-optional-pool-dive-before-a-genuine-drowning');
  await j.axes('Hold down and walk to the center of the actual pool bed',fault,[[[R,D],'x','more',46.0,100]]);
  let drowned;
  await page.keyboard.down(D);
  try{
    drowned=await page.evaluate(({fault,water})=>{
      const g=(window as unknown as W).__game;
      let min=600,wetFrames=0,airDamage=0,ticks=0;
      for(;ticks<3900;ticks++){
        const p=g.scene as Play,z=p.player;
        if(p.def.id!==fault||p.hp<=0||p.save.deaths>0)break;
        const wet=p.map.at(z.cx,z.body.y+2)===water;
        const hp=p.hp,air=z.air;
        min=Math.min(min,air);
        if(wet)wetFrames++;
        g.update();
        if(wet&&air<=1&&p.hp<hp)airDamage++;
      }
      const p=g.scene as Play;
      return {id:p.def.id,min,wetFrames,airDamage,ticks,deaths:p.save.deaths,health:p.hp};
    },{fault,water:T.WATER});
  }finally{await page.keyboard.up(D);}
  console.log('142 native water exhaustion from real rest '+JSON.stringify(drowned));
  expect(drowned).toMatchObject({id:fault,min:1,deaths:1});
  expect(drowned.health).toBeLessThanOrEqual(0);
  expect(drowned.airDamage).toBe(5);
  expect(drowned.wetFrames).toBeGreaterThan(600);
  // No movement keys are held through the actual respawn or after Continue.
  await j.drive([],210);
  expect(await readArch(page,true)).toMatchObject({room:arch,x:keeper,feet:bench,ground:true,wet:false,air:600,clip:false,
    deaths:1,hp:5,checkpoint:arch,items:receipts,proof:{...noSharif,heard:1}});
  expect(await j.save()).toMatchObject({room:arch,saveId:arch,deaths:1,coins:0,collected:receipts});
  await j.boot();await j.drive([],150);
  expect(await readArch(page,true)).toMatchObject({room:arch,x:keeper,feet:bench,ground:true,wet:false,air:600,clip:false,
    deaths:1,hp:5,hits:0,checkpoint:arch,items:receipts,proof:{...noSharif,heard:1}});
  await j.capture(info,'142-actual-Continue-after-drowning-sits-on-dry-stone-before-any-input');
});

for(const [label,visits,flags,expected] of [
  ['настоящая выбранная точка',[arch],{[F.quest]:0,[F.chalk]:0,[F.rim]:0},arch],
  ['голый адрес с прежними флагами',[resonance],proof,resonance],
  ['голый адрес без пройденной кабины',[mirror],proof,mirror],
] as const){
  test('142: совместимость старого слота — '+label,async({page})=>{
    const importFlags={...flags,[keys.fixed]:1,[keys.open]:1,[keys.tested]:1,[keys.call]:1,'old:unrelated':9};
    const j=await archBoot(page,{room:arch,saveId:arch,visited:[...visits],coins:91,flags:importFlags});
    await j.boot();await j.drive([],100);
    const safe=await readArch(page,true);
    expect(safe).toMatchObject({room:expected,checkpoint:expected,ground:true,...dry,funds:91,items:receipts,
      flags:importFlags,proof:{heard:0,fixed:1,tested:1,open:1,call:1}});
    expect(safe.visits.includes(arch)).toBe(expected===arch);
    if(expected===arch)expect(safe).toMatchObject({x:keeper,feet:bench,hits:0});
    expect(await j.save()).toMatchObject({room:expected,saveId:expected,flags:importFlags,coins:91,collected:receipts});
  });
}

test('142: обычный рывок под уступом не заменяет намеренный вход в Сапожную или Порог',async({page},info)=>{
  test.setTimeout(95000);
  const flags={...proof,[keys.open]:1,[keys.fixed]:1,[keys.tested]:1,[keys.call]:1,'sogd_public:open':1,'fann_old_bolt_open':1};
  const j=await archBoot(page,{flags,abilities:['double','dash','light','wall','pogo','swim','hook']});
  await j.boot();await fromMirrorToLower(j);await intoArch(j);
  await j.walk(35.5,.22);
  await j.drive([R,'KeyC','KeyV'],100);
  const end=await readArch(page,true);
  expect(end).toMatchObject({room:arch,feet:bench,...dry,ground:true,future:[false,false,false],futureVisits:[],next:null,flags,
    funds:37,items:receipts,proof:{heard:0,fixed:1,tested:1,open:1,call:1}});
  expect(end.x).toBeCloseTo(37.6875,2);
  await j.capture(info,'144-all-three-faces-authored-but-ground-level-dash-does-not-reach-them');
  await leaveArch(j);
});

test('142: доверенный палец проходит новый нижний стык в обе стороны после настоящей поездки',async({browser,baseURL},info)=>{
  test.setTimeout(105000);
  const ctx=await browser.newContext({baseURL,isMobile:true,hasTouch:true,viewport:{width:667,height:375},deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await ctx.newPage();
    await auditTouches(page);
    const j=await archBoot(page,{},'tg');
    await j.boot();await fromMirrorToLower(j);
    await j.walk(86.5,.21);
    const t=new FannTouch(page,await ctx.newCDPSession(page));
    const read=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const prior=await read();
    await j.runLive();await t.stick(43,0);await t.mask(BIT.right);
    await page.waitForFunction(id=>((window as unknown as FannWindow).__game.scene as Play).def.id===id,arch);
    await t.release();
    expect(await readArch(page,true)).toMatchObject({room:arch,feet:11,lang:'tg',...dry,abilities:[],proof:noSharif});
    await j.capture(info,'142-real-one-thumb-live-d400-at-667x375');
    await t.stick(-43,0);await t.mask(BIT.left);
    await page.waitForFunction(id=>((window as unknown as FannWindow).__game.scene as Play).def.id===id,resonance);
    await t.release();
    expect(await readResonance(page,true)).toMatchObject({room:resonance,feet:deck.bottom,lang:'tg',...dry,reachedFuture:true,abilities:[]});
    const after=await read();
    expect(after).toMatchObject({keyboard:prior.keyboard,synthetic:0,maxActive:1});
    expect(after.trusted.pointerdown).toBeGreaterThanOrEqual((prior.trusted.pointerdown??0)+2);
    await j.capture(info,'142-one-thumb-actual-reciprocal-return-to-the-lower-cabin-bank');
  }finally{await ctx.close();}
});
