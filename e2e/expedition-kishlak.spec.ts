import { expect, test, type Page, type TestInfo } from '@playwright/test';
import type { Loop } from '../src/engine/loop';
import type { SavePoint, Sign } from '../src/game/entities/items';
import type { Npc } from '../src/game/entities/npcs';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import { newSave, type SaveData } from '../src/game/save';
import type { DialogModal } from '../src/ui/dialog';
import type { ShopModal } from '../src/ui/shop';
import type { Title } from '../src/ui/title';
import { touchPoints } from './touch-points';

type BrowserGame = Window & { __game: Game; __loop: Loop };
const camp = 'v_camp';
const village = 'p_kishlak';
const purse = 'coins:p_kishlak:stone-sill';
const slot0='expedition4:pamir_shadow_slot_0',last='expedition4:pamir_shadow_last';
const postCaves = ['serpent', 'dev', 'nahang', 'bronze', 'dark'] as const;

async function journey(page: Page, options: {
  open?: boolean; reverse?: boolean; bosses?: readonly string[]; extraAbilities?: string[]; persistent?: boolean;
} = {}) {
  const { open = true, reverse = false, bosses = [], extraAbilities = [], persistent = false } = options;
  if (persistent) {
    // A historical, isolated test fixture at the real Camp samovar. Resume from
    // Title; never turn a disposable preview into a durable slot behind its back.
    const save: SaveData = {...newSave(),room:camp,saveId:camp,visited:['c_roof',camp],
      abilities:['dash','pogo',...extraAbilities as SaveData['abilities']],
      bosses:[...bosses],flags:{...Object.fromEntries(bosses.map(b=>['boss:'+b,1])),
        v_river_sluice:1,v_cliff_braced:1,v_river_crossing:open?1:0}};
    await page.addInitScript(({slot0,last,raw})=>{
      if(sessionStorage.getItem('kishlak-test-initial-fixture'))return;
      if(localStorage.getItem(slot0)!==null)throw Error('Unexpected preexisting ordinary save');
      localStorage.setItem(slot0,raw);localStorage.setItem(last,'0');
      sessionStorage.setItem('kishlak-test-initial-fixture','1');
    },{slot0,last,raw:JSON.stringify(save)});
    await titleContinue(page,camp);
    expect(await page.evaluate(()=>{const p=(window as unknown as BrowserGame).__game.scene as Play;
      return {slot:p.slot,preview:p.disposablePreview,room:p.def.id};})).toEqual({slot:0,preview:false,room:camp});
  } else {
    await page.goto('/?world=expedition&room=v_camp&ab=' + ['dash', 'pogo', ...extraAbilities].join(','));
  }
  await page.waitForFunction(() => !!(window as unknown as BrowserGame).__loop);
  await page.evaluate(({ open, reverse, bosses }) => {
    const w = window as unknown as BrowserGame;
    w.__loop.stop();
    const p = w.__game.scene as Play;
    // Only seed conditions/approach. The east/west seam must be crossed through
    // Game.update with keyboard input, not by changing p.def or rendering a target.
    Object.assign(p.save.flags, { v_river_sluice: 1, v_cliff_braced: 1, v_river_crossing: open ? 1 : 0 });
    p.save.bosses = [...bosses];
    for (const boss of bosses) p.save.flags['boss:' + boss] = 1;
    p.loadRoom(reverse ? 'p_kishlak' : 'v_camp', { x: (reverse ? 4 : 26) * 16 - 5, y: 11 * 16 - 22 });
  }, { open, reverse, bosses });
  const tick = (frames = 0) => page.evaluate((n) => {
    const game = (window as unknown as BrowserGame).__game;
    for (let i = 0; i < n; i++) game.update();
    const p = game.scene as Play;
    const modal = p.modal as (DialogModal & ShopModal) | null;
    if (n === -1) game.render(1);
    return {
      room: p.def.id, x: p.player.cx / 16, y: p.player.bottom / 16, grounded: p.player.onGround,
      hp: p.hp, flags: p.save.flags, coins: p.save.coins, collected: p.save.collected,
      saveRoom: p.save.room, saveId: p.save.saveId, deaths: p.save.deaths,
      abilities: p.save.abilities, visited: p.save.visited, modal: !!modal,
      lines: modal?.script ?? [], shop: modal?.shop,
      npcs: p.ents.filter((e): e is Npc => 'talk' in e && 'id' in e).map((e) => ({
        id: e.id, x: e.cx / 16, y: (e.y + e.h) / 16,
      })),
      samovars: p.ents.filter((e): e is SavePoint => 'sitting' in e && 'saveId' in e).map((e) => ({
        id: e.saveId, x: e.cx / 16, y: (e.y + e.h) / 16,
      })),
      signs: p.ents.filter((e): e is Sign => 'text' in e && 'isVisible' in e).filter((e) => e.isVisible(p))
        .map((e) => e.text),
    };
  }, frames);
  const keys = async (names: string[], frames: number, settle = 0) => {
    for (const key of names) await page.keyboard.down(key);
    try {
      await tick(frames);
    } finally {
      for (const key of names) await page.keyboard.up(key);
    }
    return tick(settle);
  };
  const walkTo = async (x: number) => {
    for (let i = 0; i < 35; i++) {
      const s = await tick();
      if (Math.abs(x - s.x) < .20) return;
      await keys([x > s.x ? 'ArrowRight' : 'ArrowLeft'], Math.max(2, Math.min(36, Math.floor((Math.abs(s.x - x) - .20) * 6))), 4);
    }
    throw new Error('Failed walking to x=' + x + ' from ' + JSON.stringify(await tick()));
  };
  const through = async (direction: 'ArrowLeft' | 'ArrowRight', target: string) => {
    await page.keyboard.down(direction);
    try {
      await page.evaluate((room) => {
        const g = (window as unknown as BrowserGame).__game;
        for (let i = 0; i < 180 && (g.scene as Play).def.id !== room; i++) g.update();
      }, target);
    } finally {
      await page.keyboard.up(direction);
    }
    return tick(8);
  };
  const enter = async () => {
    const arrived = await through('ArrowRight', village);
    expect(arrived.room).toBe(village);
    expect(arrived.hp).toBe(5);
    return arrived;
  };
  const ascend = async () => {
    // Walk all the way to the broad stair, then a normal jump from the foot.
    const foot = await keys(['ArrowRight'], 62, 8);
    expect(foot.y).toBe(11);
    expect(foot.grounded).toBe(true);
    let terrace = await keys(['ArrowRight', 'Space'], 34, 9);
    if (terrace.y === 10 && terrace.grounded) {
      terrace = await keys(['ArrowRight', 'Space'], 25, 15);
    }
    expect(terrace.y).toBe(8);
    expect(terrace.x).toBeGreaterThan(12);
    expect(terrace.grounded).toBe(true);
    return terrace;
  };
  const returnToCamp = async () => {
    const returned = await through('ArrowLeft', camp);
    expect(returned.room).toBe(camp);
    expect(returned.hp).toBe(5);
    return returned;
  };
  const interact = async () => {
    await keys(['ArrowUp'], 1, 3);
    await expect.poll(async () => (await tick()).modal).toBe(true);
    return tick(12);
  };
  const finishDialogue = async () => {
    for (let i = 0; i < 18; i++) {
      if (!(await tick()).modal) return tick(5);
      await keys(['Enter'], 1, 12);
    }
    throw new Error('Dialogue did not close');
  };
  const picture = async (info: TestInfo, name: string) => {
    await tick(-1);
    await page.screenshot({ path: info.outputPath(name + '.png') });
  };
  await tick(10);
  return { tick, keys, walkTo, ascend, enter, returnToCamp, interact, finishDialogue, picture };
}

async function titleContinue(page: Page, expectedRoom: string) {
  await page.goto('/?world=expedition');
  await page.waitForFunction(() => !!(window as unknown as BrowserGame).__loop);
  await page.evaluate(() => {const w=window as unknown as BrowserGame;w.__loop.stop();for(let i=0;i<20;i++)w.__game.update();});
  // Real confirmation at the title, not a new Play loaded at the checkpoint.
  expect(await page.evaluate(() => ((window as unknown as BrowserGame).__game.scene as Title).mainItems()[0])).toBe('Продолжить');
  const press = async (key: string) => {
    await page.keyboard.down(key);
    await page.evaluate(() => {
      const g = (window as unknown as BrowserGame).__game;
      for (let i = 0; i < 16; i++) g.update();
    });
    await page.keyboard.up(key);
    await page.evaluate(() => (window as unknown as BrowserGame).__game.update());
  };
  await press('Enter'); // leave press-any-key
  const mode = await page.evaluate(() => ((window as unknown as BrowserGame).__game.scene as Title).page);
  if (mode === 'news') await press('Escape');
  await press('Enter'); // Continue is the selected item
  await page.waitForFunction(room => {
    const g = (window as unknown as BrowserGame).__game;
    g.update();
    return !g.fading && (g.scene as Play).def?.id === room;
  }, expectedRoom);
}

test('Мургаб: настил открывает оба шва, ночлег и разговоры доступны без крыльев', async ({ page }, info) => {
  for (const reverse of [false, true]) {
    const shut = await journey(page, { open: false, reverse });
    const stopped = await shut.keys([reverse ? 'ArrowLeft' : 'ArrowRight'], 70, 10);
    expect(stopped.room).toBe(reverse ? village : camp);
    expect(stopped.hp).toBe(5);
    expect(stopped.flags.v_cliff_braced).toBe(1);
    expect(stopped.flags.v_river_crossing).toBe(0);
    if (!reverse) {
      expect(stopped.signs.join(' ')).toContain('закрепишь настил');
      expect(stopped.signs.join(' ')).not.toContain('Тропа сухая');
    }
  }

  // The two closed-seam previews may not create or overwrite an ordinary save.
  expect(await page.evaluate(k=>localStorage.getItem(k),slot0)).toBeNull();
  const j = await journey(page,{persistent:true});
  const before = await j.tick();
  expect(before.signs.join(' ')).toContain('Тропа сухая');
  expect(before.signs.join(' ')).not.toContain('закрепишь настил');
  const arrival = await j.enter();
  expect(arrival.npcs.map((npc) => npc.id)).not.toContain('rafik');
  expect(arrival.npcs.filter((npc) => npc.id === 'chopon')).toHaveLength(1);
  expect(arrival.npcs.filter((npc) => npc.id === 'm_pamir')).toHaveLength(1);
  expect(arrival.samovars.map((sp) => sp.id)).toEqual([village]);
  expect(arrival.abilities).toEqual(['dash', 'pogo']);
  await j.picture(info, 'arrival-from-camp');

  await j.ascend();
  await j.walkTo(arrival.npcs.find((npc) => npc.id === 'chopon')!.x);
  const davlat = await j.interact();
  expect(davlat.lines[0]?.who).toBe('chopon');
  expect(davlat.lines.map(line => line.text).join(' ')).toContain('вторая пиала');
  const first = await j.finishDialogue();
  expect(first.abilities).toEqual(arrival.abilities);

  await j.walkTo(arrival.npcs.find((npc) => npc.id === 'm_pamir')!.x);
  expect((await j.interact()).shop).toBe('pamir');
  await j.keys(['Escape'], 1, 5);
  expect((await j.tick()).modal).toBe(false);
  await j.picture(info, 'terrace');

  await j.walkTo(arrival.samovars[0]!.x);
  const rest = await j.interact();
  expect(rest.saveRoom).toBe(village);
  expect(rest.saveId).toBe(village);
  const durableRest=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)!),slot0);
  expect(durableRest).toMatchObject({room:village,saveId:village,abilities:['dash','pogo'],
    flags:{v_river_crossing:1,'talk:expedition:kishlakEarly':1}});
  await j.keys(['Escape'], 1, 6);
  const returned = await j.returnToCamp();
  expect(returned.collected).not.toContain(purse);

  // No threat is authored in the safe village or camp. Inject only the lethal
  // event in the next room, keeping the actual rest/respawn/title save path.
  await page.evaluate(() => ((window as unknown as BrowserGame).__game.scene as Play).die());
  const respawn = await j.tick(150);
  expect(respawn.room).toBe(village);
  expect(respawn.deaths).toBe(rest.deaths + 1);
  expect(respawn.hp).toBe(5);
  expect(respawn.grounded).toBe(true);
  expect(respawn.y).toBe(rest.y);

  expect(await page.evaluate(k=>localStorage.getItem(k),last)).toBe('0');
  const savedBeforeReload=await page.evaluate(k=>localStorage.getItem(k),slot0);
  expect(savedBeforeReload).not.toBeNull();
  expect(JSON.parse(savedBeforeReload!)).toMatchObject({room:village,saveId:village,
    flags:{v_river_crossing:1,'talk:expedition:kishlakEarly':1}});
  await titleContinue(page, village);
  const loaded = await j.tick(30);
  expect(loaded.hp).toBe(5);
  expect(loaded.grounded).toBe(true);
  expect(loaded.y).toBe(rest.y);
  expect(loaded.flags.v_river_crossing).toBe(1);
  expect(loaded.npcs.map((npc) => npc.id)).not.toContain('rafik');
  expect(loaded.flags['talk:expedition:kishlakEarly']).toBe(1);
  expect(await page.evaluate(k=>localStorage.getItem(k),slot0)).toBe(savedBeforeReload);
  await j.picture(info, 'loaded-by-samovar');
  await j.returnToCamp();
});

test('Мургаб: Рафик приезжает после Пещер один и выдаёт чаевые однократно', async ({ page }, info) => {
  const j = await journey(page, { bosses: postCaves, extraAbilities: ['wall', 'swim', 'light', 'double'] });
  const arrived = await j.enter();
  const rafik = arrived.npcs.filter((npc) => npc.id === 'rafik');
  expect(rafik).toHaveLength(1);
  await j.ascend();
  await j.walkTo(arrived.npcs.find(npc => npc.id === 'chopon')!.x);
  const later = await j.interact();
  expect(later.lines.map(line => line.text).join(' ')).toContain('Рафик');
  await j.finishDialogue();
  await j.walkTo(rafik[0]!.x);
  const first = await j.interact();
  expect(first.lines[0]?.who).toBe('rafik');
  expect(first.lines.map(line => line.text).join(' ')).toContain('Хранителю вершины');
  await j.picture(info, 'rafik-after-caves');
  const given = await j.finishDialogue();
  expect(given.flags['talk:r5']).toBe(1);
  expect(given.coins).toBe(arrived.coins + 80);

  await j.returnToCamp();
  const reentry = await j.enter();
  expect(reentry.room).toBe(village);
  expect(reentry.npcs.filter((npc) => npc.id === 'rafik')).toHaveLength(1);
  await j.ascend();
  await j.walkTo(rafik[0]!.x);
  await j.interact();
  expect((await j.finishDialogue()).coins).toBe(given.coins);

  const afterSix = await journey(page, { bosses: [...postCaves, 'leopard'], extraAbilities: ['wall', 'swim', 'light', 'double'] });
  const finalVisit = await afterSix.enter();
  expect(finalVisit.npcs.filter((npc) => npc.id === 'rafik')).toHaveLength(0);
  await afterSix.ascend();
  await afterSix.walkTo(finalVisit.npcs.find(npc => npc.id === 'chopon')!.x);
  expect((await afterSix.interact()).lines.map(line => line.text).join(' ')).not.toContain('Спроси его сам');
});

test('Мургаб: без двойного прыжка тракт закрыт, а за монетами надо свернуть отдельно', async ({ page }, info) => {
  for (const extraAbilities of [[], ['wall','hook']]) {
    const j = await journey(page, { extraAbilities });
    await j.enter();
    await j.ascend();
    await j.walkTo(28.5);
    await j.tick(16);
    expect(await j.tick()).toMatchObject({room:village,y:11,grounded:true,hp:5});
    // Descend from the real one-way terrace before testing the lower gate.
    // A prolonged Down+Right mingles the falling and gate approach steps.
    await j.keys(['ArrowDown','Space'], 55, 18);
    const east = await j.keys(['ArrowRight'], 75, 12);
    expect(east).toMatchObject({room:village,grounded:true,hp:5});
    expect(east.y).toBe(28);
    expect(east.x).toBeGreaterThan(28);
    expect(east.collected).not.toContain(purse);
    expect(east.visited).not.toContain('p_road');
    await j.picture(info, extraAbilities.length ? 'sealed-with-wall-and-hook' : 'sealed-before-double');

    const found = await j.keys(['ArrowLeft'], 135, 12);
    expect(found.room).toBe(village);
    expect(found.collected.filter(key => key === purse)).toHaveLength(1);
    expect(found.coins).toBe(east.coins + 22);
    await j.picture(info, 'purse-' + extraAbilities.length);
    const outside = await j.keys(['ArrowRight'], 145, 12);
    expect(outside.x).toBeGreaterThan(25);
    const revisited = await j.keys(['ArrowLeft'], 135, 12);
    expect(revisited.collected.filter(key => key === purse)).toHaveLength(1);
    expect(revisited.coins).toBe(found.coins);
    expect(revisited.hp).toBe(5);
    await j.walkTo(24.5);
    for (const step of [26, 23, 20, 17, 14, 11, 8]) {
      const landed = await j.keys(['Space'], 36, 12);
      expect(landed.y, 'Return stair at row ' + step).toBe(step);
      expect(landed.grounded).toBe(true);
    }
    await j.picture(info, 'return-from-purse-' + extraAbilities.length);
    await j.returnToCamp();
  }
});


test('Мургаб: старый слот без настила восстанавливается у безопасного самовара Стоянки', async ({ page }) => {
  const j = await journey(page, { open: false });
  await page.evaluate(() => {
    const p = (window as unknown as BrowserGame).__game.scene as Play;
    const older: SaveData = { ...p.save, room: 'p_kishlak', saveId: 'p_kishlak', coins: 41 };
    older.flags = { archived_kishlak_note: 1, 'talk:h1': 1 };
    const raw = JSON.stringify(older);
    localStorage.setItem('expedition4:pamir_shadow_slot_0', raw);
    localStorage.setItem('expedition4:pamir_shadow_last', '0');
  });
  await titleContinue(page, camp);
  const resumed = await j.tick(30);
  expect(resumed.grounded).toBe(true);
  expect(resumed.hp).toBe(5);
  expect(resumed.coins).toBe(41);
  expect(resumed.flags.archived_kishlak_note).toBe(1);
  expect(resumed.flags['talk:h1']).toBe(1);
  expect(resumed.flags.v_river_crossing).toBeFalsy();
});


test.describe('Мургаб на сенсорном экране', () => {
  test.use({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
  test('Тропа и подъём к Давлату не требуют третьего пальца', async ({ page }, info) => {
    const j = await journey(page);
    const [jumpX, jumpY] = (await touchPoints(page, ['jump'] as const)).jump;
    const rect = (await page.locator('canvas#game').boundingBox())!;
    const neutral = { x: rect.x + rect.width * .13, y: rect.y + rect.height * .69, id: 1 };
    const right = { ...neutral, x: neutral.x + 36 };
    const jump = { x: jumpX, y: jumpY, id: 2 };
    const client = await page.context().newCDPSession(page);
    const start = () => client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [neutral] });
    const go = () => client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [right] });
    const finish = () => client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });

    await start();
    await go();
    const stair = await j.tick(120);
    await finish();
    expect(stair.room).toBe(village);
    expect(stair.y).toBe(11);
    expect(stair.x).toBeGreaterThan(8);

    const hop = async () => {
      await start();
      await go();
      await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [right, jump] });
      await j.tick(34);
      await finish();
      return j.tick(12);
    };
    let landed = await hop();
    if (landed.y === 10 && landed.grounded) landed = await hop();
    expect(landed.y).toBe(8);
    expect(landed.grounded).toBe(true);
    expect(landed.hp).toBe(5);
    await j.picture(info, 'two-thumb-terrace');
  });
});
