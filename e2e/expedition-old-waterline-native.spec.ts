import { quietPassages } from './quiet-passages';
import {expect,test,type Page} from '@playwright/test';
import type {SaveData} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import {D,J,L,R,U,wellBoot} from './fixtures/well-native';
import {album,beachApron,beachLower,beachUpper,readSpy,spyBoot,throughSpy} from './fixtures/spy-native';
import {routeProof} from './fixtures/rigger-native';
import {press,readOut,readQuest} from './fixtures/side-quests-native';
quietPassages();

test.use({serviceWorkers:'block'});
test.setTimeout(420_000);
const Q='q:line',WEST='l_line_west',EAST='l_line_east',ROCK='l_rock',PIER='l_pier';
const LEVEL=31;
const lake={...routeProof,'design:net':1,'q:flood_record':2,lake_names_restored:1,'talk:q_flood_after':1,'talk:expedition:safePier':1};
const boot=(page:Page,room:string,extra:Partial<SaveData>={},lang:Lang='ru')=>wellBoot(page,{room,saveId:room,coins:33,
  abilities:['dash','wall','pogo','light','swim','double'],bosses:['serpent','dev','nahang','bronze','dark'],
  visited:['l_cave',PIER,'l_ladder','l_crown','l_threads','l_spur',ROCK,'l_beach','l_spy'],...extra,flags:{...lake,...extra.flags}},lang);

/** Люк под Пирсом на ступень ниже досок: к свае и обратно нужен обычный прыжок. */
async function toPost(j:Awaited<ReturnType<typeof boot>>){
  await j.walk(105.4,.3);await j.drive([],12);await j.drive([R,J],14);await j.drive([R],8);await j.drive([],24);
  await j.walk(109.8,.3);await j.stand(PIER,11);
}
async function fromPost(j:Awaited<ReturnType<typeof boot>>){
  await j.walk(105.4,.4);await j.drive([],12);await j.drive([L,J],14);await j.drive([L],10);await j.drive([],24);
  await j.walk(91.4,.3);await j.stand(PIER,11);
}

/** Держать «вверх» по показаниям живой дощечки и отпустить на нужной высоте. */
async function raise(page:Page,j:Awaited<ReturnType<typeof boot>>,side:'west'|'east',to:number){
  await j.drive([],70);
  expect((await readQuest(page))[side]).toBe(0);
  await page.keyboard.down(U);
  try{for(let i=0;i<120&&(await readQuest(page))[side]!<to;i++)await j.drive([],1);}
  finally{await page.keyboard.up(U);}
  await j.drive([],3);
  return readQuest(page);
}

test('Old Waterline • Sitora’s order, two real banks through the arch, the lens and one signed pile',async({browser,baseURL},info)=>{
  const open=async()=>(await browser.newContext({baseURL,serviceWorkers:'block',viewport:{width:960,height:540}})).newPage();
  const carry=(s:SaveData):Partial<SaveData>=>{const {room:_r,saveId:_i,...rest}=s;return rest;};
  let slot:SaveData;
  {
    const page=await open(),j=await boot(page,PIER);
    expect(await j.boot()).toMatchObject({room:PIER,bottom:11});
    await toPost(j);
    expect((await press(page,j)).toast??'').not.toMatch(/Сегодня/u);
    await fromPost(j);
    await press(page,j);await readOut(page,j,3);
    await j.capture(info,'line-offer');
    expect((await j.save()).flags[Q]).toBeUndefined();
    await readOut(page,j);
    expect(await readQuest(page)).toMatchObject({note:{name:'Старая ватерлиния'}});
    slot=await j.save();expect(slot.flags[Q]).toBe(1);
    expect((await press(page,j)).words.join(' ')).toMatch(/Не спеши/u);
    await page.context().close();
  }
  {
    const page=await open(),j=await boot(page,ROCK,carry(slot));
    expect(await j.boot()).toMatchObject({room:ROCK,bottom:30});
    await j.walk(22.1,.3);await j.drive([R,J],35);await j.drive([],20);await j.stand(ROCK,29);
    await j.walk(30.1,.3);await j.drive([R,J],31);await j.drive([],23);await j.stand(ROCK,27);
    await j.walk(43.5,.25);
    expect((await raise(page,j,'west',LEVEL-9)).toast).toMatch(/ниже полосы/u);
    expect((await raise(page,j,'west',LEVEL+9)).toast).toMatch(/выше полосы/u);
    expect((await j.save()).flags[WEST]).toBeUndefined();
    await page.keyboard.down(U);await j.drive([],35);await j.capture(info,'line-raising');await page.keyboard.up(U);
    expect((await raise(page,j,'west',LEVEL)).toast).toMatch(/другой берег/u);
    expect((await j.save()).flags[WEST]).toBe(1);
    await j.capture(info,'line-west');
    await j.axes('under the arch',ROCK,[[R,'x','more',50.5,90],[D,'y','more',30.6,120],[[R,D],'x','more',61.5,260],[U,'y','less',27.7,140]]);
    await j.drive([R,J],21);await j.drive([],38);await j.stand(ROCK,27);
    await j.walk(68.5,.25);
    expect((await raise(page,j,'east',LEVEL)).toast).toMatch(/вровень/u);
    expect((await j.save()).flags).toMatchObject({[WEST]:1,[EAST]:1});
    await j.capture(info,'line-east');
    // Обратно тем же сводом: обе отметки остаются на месте.
    await j.axes('back under the arch',ROCK,[[L,'x','less',63.4,90],[D,'y','more',30.6,120],[[L,D],'x','less',49.6,420],[U,'y','less',27.7,140]]);
    await j.drive([L,J],21);await j.drive([],38);await j.stand(ROCK,27);
    slot=await j.save();
    await page.context().close();
  }
  {
    const page=await open(),j=await spyBoot(page,{...carry(slot),visited:[...slot.visited,'r_sogd_names']});
    await j.boot();await beachUpper(j);await beachLower(j);await beachApron(j);await throughSpy(j);
    await j.walk(43.5,.3);await j.drive([L,J],20);await j.drive([L],14);await j.drive([],20);await j.stand('l_spy',12);
    await j.walk(17.5,.25);await j.stand('l_spy',13);
    await j.drive([U],2);await j.drive([],20);
    // Навести живое изображение и снять, когда линии сошлись.
    for(let i=0;i<260&&!(await readSpy(page)).album;i++){
      const aim=await page.evaluate(()=>{
        const p=(window as unknown as {__game:{scene:{modal:Record<string,unknown>|null}}}).__game.scene,m=p.modal;
        return m?Number(m.offset??m.aim??m.x??NaN):NaN;
      });
      if(Number.isNaN(aim))throw Error('Lens has no readable aim');
      if(Math.abs(aim)>1.2)await j.drive([aim>0?R:L],1);
      else {await j.drive([],14);await j.drive([U],1);await j.drive([],4);}
    }
    expect((await readSpy(page)).album).toBeGreaterThan(0);
    for(let i=0;i<8&&(await readSpy(page)).modal;i++){await j.drive([D],1);await j.drive([],12);}
    slot=await j.save();expect(slot.flags[album]).toBe(1);
    await page.context().close();
  }
  {
    const page=await open(),j=await boot(page,PIER,carry(slot));
    await j.boot();await j.walk(91.4,.3);
    const purse=(await readQuest(page)).coins;
    await press(page,j);await readOut(page,j,2);
    expect((await j.save()).coins).toBe(purse);
    // Обрыв перед последней строкой ничего не выдаёт и не съедает разговор.
    await j.boot();expect((await j.save()).flags[Q]).toBe(1);
    await j.walk(91.4,.3);await press(page,j);
    expect((await readOut(page,j)).join(' ')).toMatch(/поднимали на руках/u);
    expect(await j.save()).toMatchObject({coins:purse+45,flags:{[Q]:2}});
    for(let i=0;i<2;i++){await press(page,j);await readOut(page,j);}
    expect((await j.save()).coins).toBe(purse+45);
    await toPost(j);
    expect((await press(page,j)).toast).toMatch(/Ситора, семь лет/u);
    await j.capture(info,'line-post');
    await page.context().close();
  }
});
