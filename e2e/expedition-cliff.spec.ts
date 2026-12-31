import { expect, test, type Page } from '@playwright/test';
import type { Game } from '../src/game/game';
import type { Loop } from '../src/engine/loop';
import type { Play } from '../src/game/play';
import type { SaveData } from '../src/game/save';
import type { Title } from '../src/ui/title';
import { touchPoints } from './touch-points';
import type { CliffBrace } from '../src/game/entities/cliff-brace';
import type { RiverSignal } from '../src/game/entities/riverbank';
import type { Gate } from '../src/game/entities/mech';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';

type W = Window & { __game: Game; __loop: Loop };
const cliffSlot='expedition4:pamir_shadow_slot_0';
const rawCliffSlot=(page:Page)=>page.evaluate(key=>localStorage.getItem(key),cliffSlot);
async function continueCliffSlot(page:Page){
  await page.goto('/?world=expedition&hd=1');
  await page.waitForFunction(()=>!!(window as unknown as W).__loop);
  await page.evaluate(()=>{
    const w=window as unknown as W;w.__loop.stop();
    const title=w.__game.scene as Title;
    if(!title.mainItems().includes('Продолжить'))throw Error('Expected a genuine selected slot');
    title.mainPick('Продолжить');
  });
  await page.waitForFunction(()=>{
    const g=(window as unknown as W).__game;
    if(!(g.scene as Play).def)g.update();
    return !!(g.scene as Play).def;
  });
  const selected=await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return {room:p.def.id,roomAtSave:p.save.room,saveId:p.save.saveId,slot:p.slot,preview:p.disposablePreview,abilities:p.save.abilities};
  });
  expect(selected).toMatchObject({room:'v_camp',roomAtSave:'v_camp',saveId:'v_camp',slot:0,preview:false,abilities:['dash','pogo']});
}
async function cliffRun(page: Page, args = 'dash,pogo', selectedSlot=false) {
  if(selectedSlot){
    // Start in a real selected, isolated browser slot at the prior camp.
    // No Dev/braced/crossing receipt is forged; the only prior local proof
    // is the sluice, and the existing route fixture still parks at Falls.
    await page.addInitScript(key=>{
      localStorage.setItem('expedition4:pamir_shadow_last','0');
      localStorage.setItem('expedition4:pamir_shadow_settings',JSON.stringify({lang:'ru',music:0,sfx:0,keysAsked:true,shake:false}));
      if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({
        version:3,room:'v_camp',saveId:'v_camp',difficulty:'normal',abilities:['dash','pogo'],
        maxHp:5,coins:0,visited:['c_teahouse','v_gorge','v_camp','v_river','v_falls'],bosses:['serpent'],
        flags:{'boss:serpent':1,v_road_done:1,v_river_sluice:1},collected:[],deaths:0,ending:null,
      }));
    },cliffSlot);
    await continueCliffSlot(page);
  }else{
    await page.goto('/?world=expedition&room=v_falls&ab=' + args);
    await page.waitForFunction(() => !!(window as unknown as W).__loop);
  }
  const park = async (room: string, x: number, y: number, flags: Record<string, number> = {}) =>
    page.evaluate(({ room, x, y, flags }) => {
      const w = window as unknown as W;
      w.__loop.stop();
      const p = w.__game.scene as Play;
      Object.assign(p.save.flags, flags);
      p.loadRoom(room, { x: x * 16 - 5, y: y * 16 - 22 });
    }, { room, x, y, flags });
  const tick = (frames = 0) => page.evaluate(n => {
    const g = (window as unknown as W).__game;
    for (let i = 0; i < n; i++) g.update();
    const p = g.scene as Play;
    p.banner = null;
    if (n === -1) g.render(1);
    const meter=p.ents.find(e=>'cliffReadout' in e) as RiverSignal|undefined;
    return {
      gauge:meter?.cliffReadout(p)??null,toast:p.toast?.text??null,
      hatchOpen:p.def.id==='v_cliff'?p.ents.some(e=>'flag'in e&&e.flag==='v_river_crossing'&&'isOpen'in e&&(e as Gate).isOpen(p)):null,
      room: p.def.id, x: p.player.cx / 16, y: p.player.bottom / 16, vy: p.player.body.vy,
      time: p.time, hp: p.hp, flags: { ...p.save.flags }, coins: p.save.coins,
      modal: !!p.modal, collected: [...p.save.collected], abilities: [...p.save.abilities],
      rings: p.ents.filter((e): e is CliffBrace => e.constructor.name === 'CliffBrace' || 'part' in e && 'manual' in e && e.hittable)
        .map(e => ({ part: e.part, x: e.cx / 16, y: e.y / 16 })),
    };
  }, frames);
  const keys = async (names: string[], n: number) => {
    for (const name of names) await page.keyboard.down(name);
    const s = await tick(n);
    for (const name of names) await page.keyboard.up(name);
    return s;
  };
  const move = async (x: number) => {
    for (let i = 0; i < 90; i++) {
      const s = await tick();
      if (Math.abs(s.x - x) < .16) return s;
      const frames = Math.min(70, Math.max(2, Math.floor((Math.abs(s.x - x) - .3) * 6)));
      await keys([s.x < x ? 'ArrowRight' : 'ArrowLeft'], frames);
    }
    throw new Error('Failed to approach x=' + x + ' from ' + JSON.stringify(await tick()));
  };
  return { park, tick, keys, move };
}

test('Обрыв: Водопад → два отскока → стопор → Водопад', async ({ page }, info) => {
  const { park, tick, keys, move } = await cliffRun(page,'dash,pogo',true);
  const prior=JSON.parse((await rawCliffSlot(page))!) as SaveData;
  expect(prior).toMatchObject({room:'v_camp',saveId:'v_camp',abilities:['dash','pogo'],flags:{v_river_sluice:1}});
  expect(prior.flags.v_cliff_braced).toBeUndefined();expect(prior.flags.v_river_crossing).toBeUndefined();
  // Preserve the old Falls approach and real seam crossing; only fixture
  // placement is artificial, not the input-driven cable or latch actions.
  await park('v_falls', 56, 45);
  expect(await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return [p.slot,p.disposablePreview,p.save.room,p.save.saveId];
  })).toEqual([0,false,'v_camp','v_camp']);
  await tick(10);
  await keys(['ArrowRight'], 42);
  const inside = await tick(9);
  expect(inside.room).toBe('v_cliff');
  expect(inside.flags.v_cliff_braced).toBeFalsy();
  expect(inside.gauge).toEqual({waterLow:true,cable:'slack',secured:false,hatchOpen:false,reliable:true});
  await tick(-1);
  await page.screenshot({ path: info.outputPath('entry.png') });
  await move(39.7);
  await tick(5);
  await keys(['KeyZ'], 4);
  await keys(['ArrowDown', 'KeyX'], 14);
  expect((await tick()).rings[1].x).toBeGreaterThan(inside.rings[1].x);
  expect((await tick()).flags.v_cliff_braced).toBeFalsy();
  expect((await tick()).gauge).toEqual({waterLow:true,cable:'moving',secured:false,hatchOpen:false,reliable:true});
  await tick(-1);
  await page.screenshot({ path: info.outputPath('tension.png') });
  // Wait through a genuine first attempt, not a substituted timer or pose.
  for(const [target,name] of [[45.9,'mid'],[47.5,'late']] as const){
    for(let i=0;i<170&&(await tick()).rings[1].x<target;i++)await tick(1);
    const timing=await tick(-1);
    expect(timing.rings[1].x).toBeGreaterThanOrEqual(target);
    expect(timing.gauge).toMatchObject({cable:'moving',secured:false,hatchOpen:false});
    await page.screenshot({path:info.outputPath('meter-and-live-catch-'+name+'.png')});
  }
  for(let i=0;i<180&&(await tick()).gauge?.cable==='moving';i++)await tick(1);
  expect((await tick()).gauge).toMatchObject({cable:'slack',secured:false,hatchOpen:false});
  await tick(-1);await page.screenshot({path:info.outputPath('meter-expired.png')});
  await move(39.7);await tick(5);
  await keys(['KeyZ'],4);await keys(['ArrowDown','KeyX'],14);
  expect((await tick()).gauge).toMatchObject({cable:'moving',secured:false});
  await keys(['ArrowRight'], 31);
  await keys(['KeyZ'], 4);
  await keys(['ArrowDown','KeyX'], 14);
  const caught = await tick(24);
  expect(caught.flags.v_cliff_braced).toBe(1);
  expect(caught.flags.v_river_crossing).toBeFalsy();
  expect(caught.gauge).toEqual({waterLow:true,cable:'held',secured:false,hatchOpen:false,reliable:true});
  await move(46.5);
  const observed=await tick();
  const heldRaw=await rawCliffSlot(page),heldSaved=JSON.parse(heldRaw!) as SaveData;
  expect(heldSaved.flags.v_cliff_braced).toBe(1);expect(heldSaved.flags.v_river_crossing).toBeUndefined();
  await page.evaluate(()=>{const p=(window as unknown as W).__game.scene as Play;p.save.routeGuidance='explore';});
  await keys(['ArrowUp'], 1);
  const inspected=await tick();
  expect(inspected.flags.v_river_crossing).toBeFalsy(); // gauge
  expect(inspected.gauge).toEqual({waterLow:true,cable:'held',secured:false,hatchOpen:false,reliable:true});
  expect(inspected).toMatchObject({flags:observed.flags,coins:observed.coins,collected:observed.collected});
  expect(inspected.toast).toContain('Скоба держит трос');
  expect(inspected.toast).not.toMatch(/нажми|ударь/i);
  expect(await rawCliffSlot(page)).toBe(heldRaw); // the old meter must never save
  await tick(-1);await page.screenshot({path:info.outputPath('held-gauge-read-only.png')});
  await move(50.7);
  await tick(6);
  await keys(['ArrowUp'], 1);
  expect((await tick()).flags.v_river_crossing).toBe(1);
  expect((await tick()).gauge).toEqual({waterLow:true,cable:'held',secured:true,hatchOpen:true,reliable:true});
  const securedSaved=JSON.parse((await rawCliffSlot(page))!) as SaveData;
  expect(securedSaved).toMatchObject({room:'v_camp',saveId:'v_camp',abilities:['dash','pogo'],flags:{v_river_sluice:1,v_cliff_braced:1,v_river_crossing:1}});
  await tick(-1);
  await page.screenshot({ path: info.outputPath('secured.png') });

  await keys(['ArrowLeft'], 160);
  const returned = await tick(10);
  expect(returned.room).toBe('v_falls');
  expect(returned.hp).toBe(5);
  expect(returned.flags.v_river_crossing).toBe(1);
  expect(returned.collected).not.toContain('secret:v_cliff:dry-seam');
  await tick(-1);
  await page.screenshot({ path: info.outputPath('returned.png') });
  await page.evaluate(() => ((window as unknown as W).__game.scene as Play).die());
  const resumed = await tick(150);
  expect(resumed.room).toBe('v_camp');
  expect(resumed.flags.v_cliff_braced).toBe(1);
  expect(resumed.flags.v_river_crossing).toBe(1);
  const afterDeath=JSON.parse((await rawCliffSlot(page))!) as SaveData;
  expect(afterDeath.flags.v_river_crossing).toBe(1);
  await continueCliffSlot(page);
  expect((await tick(20)).flags.v_river_crossing).toBe(1);
  expect((JSON.parse((await rawCliffSlot(page))!) as SaveData).flags.v_river_crossing).toBe(1);
});

test('Обрыв: прошлые отметки без настоящей заслонки и отрицательный импорт, живой вход через Водопад',async({page},info)=>{
  for(const [flags,gauge,hatch] of [
    [{'boss:dev':1},{waterLow:false,cable:'slack',secured:false,hatchOpen:false,reliable:true},false],
    [{v_river_crossing:7},{waterLow:false,cable:'held',secured:true,hatchOpen:true,reliable:true},true],
    [{v_river_crossing:-1},{waterLow:false,cable:'held',secured:true,hatchOpen:false,reliable:false},false],
  ] as const){
    const {park,tick,keys,move}=await cliffRun(page);
    await park('v_falls',56,45,{...flags});
    await tick(10);await keys(['ArrowRight'],42);expect((await tick(9)).room).toBe('v_cliff');
    await move(46.5);await tick(8);
    await page.evaluate(()=>{const p=(window as unknown as W).__game.scene as Play;p.save.routeGuidance='help';});
    const before=await tick();await keys(['ArrowUp'],1);const after=await tick(-1);
    expect(after).toMatchObject({gauge,hatchOpen:hatch,flags:before.flags,coins:before.coins,collected:before.collected});
    if(!gauge.reliable){
      expect(after.toast).toContain('Показания не подтверждают состояние прохода');
      expect(after.toast).not.toContain('открытой верхней решётке');
    }
    await page.screenshot({path:info.outputPath('meter-historical-'+String('v_river_crossing'in flags?flags.v_river_crossing:'dev')+'.png')});
  }
});

test('Обрыв: настоящий переход из Водопада и чтение мерки касанием в портретном TG Low',async({browser,baseURL},info)=>{
  const ctx=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await ctx.newPage();await auditTouches(page);
    const {park,tick,keys,move}=await cliffRun(page);
    await page.evaluate(()=>{const w=window as unknown as FannWindow;w.__game.settings.lang='tg';w.__game.settings.quality=1;w.__game.onQuality?.();});
    expect(await page.evaluate(()=>{const w=window as unknown as FannWindow;return [w.__view().rot,w.__game.settings.lang,w.__game.settings.quality];})).toEqual([true,'tg',1]);
    await park('v_falls',56,45,{v_river_sluice:1});
    await tick(10);await keys(['ArrowRight'],42);expect((await tick(9)).room).toBe('v_cliff');
    await move(46.5);await tick(8);
    const read=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const old=await read(),touch=new FannTouch(page,await ctx.newCDPSession(page));
    for(const mode of ['explore','hints','help'] as const){
      await page.evaluate(mode=>{const p=(window as unknown as W).__game.scene as Play;p.save.routeGuidance=mode;},mode);
      const before=await tick();
      await touch.stick(0,-42);await touch.mask(BIT.up);await tick(1);await touch.release(false,n=>tick(n));
      const result=await tick(-1);
      expect(result).toMatchObject({gauge:{waterLow:true,cable:'slack',secured:false,hatchOpen:false,reliable:true},flags:before.flags,coins:before.coins,collected:before.collected});
      expect(result.toast).toContain('Таноб суст аст');
      if(mode!=='help')expect(result.toast).not.toContain('аз боло бизан');
      else expect(result.toast).toContain('аз боло бизан');
      await page.screenshot({path:info.outputPath('meter-portrait-tg-low-'+mode+'.png')});
    }
    const after=await read();expect(after).toMatchObject({keyboard:old.keyboard,synthetic:0});
    expect(after.trusted.pointerdown).toBeGreaterThanOrEqual((old.trusted.pointerdown??0)+3);
  }finally{await ctx.close();}
});

test('Обрыв: спуск с Водопада до Стоянки и обратный шов', async ({ page }) => {
  const { park, tick, keys, move } = await cliffRun(page);
  await park('v_falls', 56, 45);
  await tick(10);
  await keys(['ArrowRight'], 42);
  expect((await tick(9)).room).toBe('v_cliff');
  await move(37.5);
  await tick(6);
  for (const floor of [48, 51, 57, 63]) {
    await keys(['ArrowDown', 'Space'], 16);
    expect((await tick(14)).y).toBe(floor);
  }
  await move(43);
  expect((await tick(23)).y).toBe(66);
  for (const floor of [72, 79]) {
    await keys(['ArrowDown', 'Space'], 16);
    expect((await tick(16)).y).toBe(floor);
  }
  await move(14.5);
  expect((await tick(16)).y).toBe(81);
  await keys(['ArrowDown', 'Space'], 14);
  const camp = await tick(40);
  expect(camp.room).toBe('v_camp');
  expect(camp.hp).toBe(5);
  expect(camp.collected).not.toContain('secret:v_cliff:dry-seam');
  await move(14.5);
  await keys(['KeyZ'], 37);
  expect((await tick(15)).room).toBe('v_cliff');
});

test('Обрыв: короткий путь закрыт без любого условия, открыт в обе стороны', async ({ page }) => {
  for (const [ab, secured, open] of [
    ['dash,pogo', 0, false], ['dash', 1, false], ['dash,pogo', 1, true],
  ] as const) {
    const { park, tick, keys } = await cliffRun(page, ab);
    const flags = { v_river_sluice: 1, v_river_crossing: secured };
    await park('v_gorge', 27, 28, flags);
    await tick(15);
    await keys(['ArrowRight'], 36);
    expect((await tick(16)).room).toBe(open ? 'v_cliff' : 'v_gorge');
    await park('v_cliff', 3, 79, flags);
    await tick(15);
    await keys(['ArrowLeft'], 36);
    expect((await tick(16)).room).toBe(open ? 'v_gorge' : 'v_cliff');
  }
});



test('Обрыв: тайник требует отдельного прыжка, выход из ниши и награда однократны', async ({ page }) => {
  const { park, tick, keys } = await cliffRun(page);
  await park('v_cliff', 10.5, 79);
  expect((await tick(18)).collected).not.toContain('secret:v_cliff:dry-seam');
  const enter = async () => {
    await page.keyboard.down('Space');
    await tick(11);
    await keys(['ArrowLeft'], 20);
    await page.keyboard.up('Space');
    return tick(12);
  };
  const found = await enter();
  expect(found.collected, JSON.stringify(found)).toContain('secret:v_cliff:dry-seam');
  expect(found.coins).toBe(18);
  await keys(['ArrowRight'], 38);
  expect((await tick(15)).x).toBeGreaterThan(10.5);
  await park('v_cliff', 10.5, 79);
  await tick(18);
  expect((await enter()).coins).toBe(18);
});

test.describe('Мобильное управление', () => {
  test.use({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
  test('Обрыв: отскок от устоя и скобы двумя пальцами', async ({ page }, info) => {
    const { park, tick, move } = await cliffRun(page);
    await park('v_cliff', 39.7, 45, { v_river_sluice: 1 });
    await tick(10);
    const { jump, attack } = await touchPoints(page, ['jump', 'attack'] as const);
    const bounds = (await page.locator('canvas#game').boundingBox())!;
    const neutral: [number, number] = [bounds.x + bounds.width * .13, bounds.y + bounds.height * .69];
    const down: [number, number] = [neutral[0], neutral[1] + 36];
    const right: [number, number] = [neutral[0] + 36, neutral[1]];
    const client = await page.context().newCDPSession(page);
    const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', ...points: [number, number][]) =>
      client.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x,y], i) => ({ x,y,id:i+1 })) });
    const pogo = async () => {
      await send('touchStart', neutral, jump);
      await tick(4);
      await send('touchMove', down, attack);
      const s = await tick(14);
      await send('touchEnd');
      return s;
    };
    const early = await pogo();
    expect(early.rings[1].x).toBeGreaterThan(44.82);
    await send('touchStart', neutral);
    await send('touchMove', right);
    await tick(34);
    await send('touchEnd');
    const brace = await pogo();
    expect(brace.flags.v_cliff_braced).toBe(1);
    expect(brace.flags.v_river_crossing).toBeFalsy();
    await move(50.7);
    await tick(6);
    await tick(-1);
    await page.screenshot({ path: info.outputPath('mobile-stop.png') });
  });
});
