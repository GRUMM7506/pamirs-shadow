import { quietPassages } from './quiet-passages';
import {expect,test,type Page} from '@playwright/test';
import type {SaveData} from '../src/game/save';
import {D,R,V,core} from './fixtures/well-native';
import {day,enterOldMarket,m,market,measureBoot,toZarrina,zarrinaToDaylight} from './fixtures/measure-native';
import {CLAY,GATE,IMPRINT,PUBLIC,clayBoot,clayEastToUpper,clayRead,clayUpperToEast,enterClayFromGate,leaveClayViaGate,standAtMatrix,turnClay} from './fixtures/clay-native';
import {MARK,ashExit,ashFallToWorkbench,ashToSamples,ashUp,clayFloorToAshRoof,enterAsh,samplesToLowerAsh} from './fixtures/ash-native';
import {VAULT,YARD,lineBoot} from './fixtures/line-native';
import {enterVault,lineEastToVaultMouth,yardApproachToLine} from './fixtures/vault-native';
import {enterRest,finishRestReading,leaveRest,restServiceWest,sitAtRest} from './fixtures/rest-native';
import {press,readOut,readQuest} from './fixtures/side-quests-native';
quietPassages();

test.use({serviceWorkers:'block'});
test.setTimeout(420_000);
const Q='q:stone',NAME='r_stone_name',BOWL='r_stone_bowl';

test('Maker’s Mark • real Tray, Ash Room and Shelter, three bowls, one signed bowl and one payment',async({browser,baseURL},info)=>{
  const pages:Page[]=[];
  // Отдельные участки начинаются с прежних чайхан, как после быстрого перехода.
  // Переносится весь слот игрока; меняется только адрес продолжения.
  const open=async()=>{
    const c=await browser.newContext({baseURL,serviceWorkers:'block',viewport:{width:960,height:540}});
    const p=await c.newPage();pages.push(p);return p;
  };
  const carry=(s:SaveData):Partial<SaveData>=>{
    const {room:_room,saveId:_saveId,...rest}=s;return rest;
  };
  let slot:SaveData;
  {
    const page=await open();
    const j=await measureBoot(page,{abilities:[...core,'light'],bosses:['serpent','dev','nahang','bronze'],lightMax:3,
      flags:{[m.quest]:2,[m.left]:1,[m.right]:1,[m.pin]:1,[m.verified]:1,[PUBLIC]:1,'boss:bronze':1,r_sogd_shutters:1}});
    await j.boot();await enterOldMarket(j);
    // Чаши видны раньше поручения и ничего не отдают.
    await j.walk(30.25,.3);await j.hop(R,10,23,24);await j.walk(66.25,.3);await j.hop(R,10,23,24);
    await j.walk(104.5,.25);
    expect((await press(page,j)).toast).toMatch(/звезда купца/u);
    await toZarrina(j);await j.walk(126.5,.3);
    await press(page,j);await readOut(page,j,3);
    await j.capture(info,'stone-offer');
    expect((await j.save()).flags[Q]).toBeUndefined();
    await readOut(page,j);
    expect((await j.save()).flags[Q]).toBe(1);
    expect((await press(page,j)).toast).toMatch(/Лотке гончаров/u);
    slot=await j.save();expect(slot.coins).toBe(41);
  }
  {
    const page=await open();
    const j=await clayBoot(page,GATE,{...carry(slot),visited:[...slot.visited,GATE,'r_sogd_cloth','l_cave']});
    await j.boot();await enterClayFromGate(j);await clayEastToUpper(j);await standAtMatrix(j);
    await turnClay(j);await turnClay(j);
    await j.drive([V],36);await j.drive([],8);
    expect(await clayRead(page)).toMatchObject({imprint:1});
    await j.capture(info,'stone-clay-imprint');
    await clayFloorToAshRoof(j);await enterAsh(j);await ashToSamples(j);
    await ashUp(j,30.5);expect((await j.save()).flags[MARK]).toBeUndefined();
    expect((await ashUp(j,40.5)).mark).toBe(1);
    await samplesToLowerAsh(j);await ashExit(j);await ashFallToWorkbench(j);
    await clayUpperToEast(j);await leaveClayViaGate(j);
    slot=await j.save();expect(slot.flags).toMatchObject({[Q]:1,[IMPRINT]:1,[MARK]:2});
    expect(slot.visited).toContain(CLAY);
  }
  {
    const page=await open();
    const j=await lineBoot(page,YARD,{...carry(slot),visited:[...slot.visited,YARD]});
    await j.boot();
    await yardApproachToLine(j);await lineEastToVaultMouth(j);await enterVault(j);await restServiceWest(j);await enterRest(j);
    // Со скамьи можно встать, не дочитав: имя тогда не записано.
    const seated=await sitAtRest(j);
    expect(seated.modal?.words).toHaveLength(4);
    await j.drive([D],2);await j.drive([],10);
    expect((await j.save()).flags[NAME]).toBeUndefined();
    await sitAtRest(j);
    for(let i=0;i<4;i++){await j.drive([],10);await j.drive(['Enter'],1);}
    await j.drive([],70);await j.capture(info,'stone-shelter-name');
    await finishRestReading(j);
    slot=await j.save();expect(slot.flags).toMatchObject({[Q]:1,[NAME]:1});
    await leaveRest(j);
    expect((await j.state()).room).toBe(VAULT);
  }
  {
    const page=await open();
    const j=await measureBoot(page,carry(slot));
    await j.boot();await enterOldMarket(j);
    for(const x of [30.25,66.25]){await j.walk(x,.3);await j.hop(R,10,23,24);await j.stand(market,26);}
    await j.walk(100.5,.25);await j.stand(market,28);
    expect((await press(page,j)).toast).toMatch(/ладоней нет/u);
    await j.capture(info,'stone-bowls');
    await j.walk(108.5,.25);
    expect((await press(page,j)).toast).toMatch(/бороздки между ними нет/u);
    expect((await j.save()).flags[BOWL]).toBeUndefined();
    await j.walk(104.5,.25);
    expect((await press(page,j)).toast).toMatch(/лепил Мехрдод/u);
    expect((await j.save()).flags[BOWL]).toBe(1);
    await toZarrina(j);await j.walk(126.5,.3);
    const purse=(await readQuest(page)).coins;
    await press(page,j);await readOut(page,j,2);
    expect((await j.save()).coins).toBe(purse);
    expect((await readOut(page,j)).join(' ')).toMatch(/Чаша общая/u);
    expect(await j.save()).toMatchObject({coins:purse+50,flags:{[Q]:2,[m.quest]:2}});
    await j.drive([],60);await j.capture(info,'stone-signed-bowl');
    for(let i=0;i<2;i++){await press(page,j);await readOut(page,j);}
    expect((await j.save()).coins).toBe(purse+50);
    await zarrinaToDaylight(j);
    expect((await j.boot()).room).toBe(day);
    expect(await j.save()).toMatchObject({coins:purse+50,flags:{[Q]:2,[NAME]:1,[BOWL]:1}});
  }
  for(const p of pages)await p.context().close();
});
