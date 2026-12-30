import { expect, test } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';

interface GameWindow { __dev: DevApi; __loop: Loop }

test('Затопленный дом: вдох, всплывающая створка, оттиск и возвращение со старым слотом', async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem('archive169:pamir_shadow_slot_0')) return;
    localStorage.setItem('archive169:pamir_shadow_slot_0', JSON.stringify({
      version: 3, room: 'l_guide_bell', abilities: ['dash', 'pogo', 'wall', 'swim'], coins: 82,
      visited: ['l_guide_bell', 'l_deep'], flags: { 'boss:nahang': 1, 'q:flood_record': 2 },
    }));
    localStorage.setItem('archive169:pamir_shadow_last', '0');
  });
  await page.goto('/?world=archive169&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const state = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    d.drive([['', 70], ['confirm', 1], ['', 30], ['confirm', 1], ['', 60]]);
    const p = d.play()!;
    const step = (keys: string, n = 1) => d.drive([[keys, n]]);
    const go = (keys: string, done: () => boolean, why: string, n = 360) => {
      for (let i = 0; i < n && !done(); i++) step(keys);
      if (!done()) throw new Error(why + ': ' + JSON.stringify({ ...d.state(), air: p.player.air, feet: p.player.bottom }));
    };
    const at = (x: number) => {
      const left = p.player.cx > x;
      go(left ? 'left' : 'right', () => left ? p.player.cx <= x : p.player.cx >= x, 'x=' + x);
    };
    const tide = (y: number) => {
      const up = p.player.cy > y;
      go(up ? 'up' : 'down', () => up ? p.player.cy <= y : p.player.cy >= y, 'глубина ' + y);
      step('', 5);
    };
    const through = (dir: 'left' | 'right', to: string) => {
      for (let i = 0; i < 220 && p.def.id !== to; i++) {
        const adjust = p.player.cy < 159 ? '+down' : p.player.cy > 184 ? '+up' : '';
        step(dir + adjust);
      }
      if (p.def.id !== to) throw new Error('Стык ' + to + ': ' + JSON.stringify(d.state()));
    };
    const talk = () => {
      step('up');
      for (let i = 0; i < 40 && p.modal; i++) d.drive([['', 12], ['confirm', 1]]);
      step('', 9);
      if (p.modal) throw new Error('Разговор не завершился');
    };
    const flag = (key: string) => p.save.flags[key] ?? 0;

    d.tp('l_guide_bell', 10, 6);
    step('', 6);
    const closed = p.map.solidRect(1, 10 * 16, 8, 8);
    talk();
    const accepted = flag('q:flooded_home');
    at(89);
    tide(171);
    through('left', 'l_home_kitchen');
    at(280);
    const beforeAir = p.player.air;
    tide(138);
    at(233);
    tide(125);
    const waterDenied = p.player.inWater && flag('l_home_kitchen_seen') === 0;
    tide(84);
    const afterAir = p.player.air;
    const kitchen = p.toast?.text;
    const openedBySurfacing = flag('l_home_kitchen_seen') === 1;
    step('', 23);
    tide(120);
    at(144);
    tide(171);
    through('left', 'l_home_stairs');
    at(185);
    tide(214);
    const raft = p.ents.find((e) => 'top' in e && e.top === 96)!;
    if (!raft) throw new Error('Нет створки');
    const sank = raft.y === 224;
    step('up');
    const rose = flag('l_home_raft_raised');
    step('', 83);
    const raftTop = raft.y;
    at(155);
    tide(132);
    step('jump', 26);
    go('', () => p.player.onGround && p.player.bottom === 96, 'встать на створку');
    go('left+jump', () => p.player.cx < 111, 'подняться к косяку');
    go('', () => p.player.onGround && p.player.bottom === 64, 'встать на сухую полку');
    step('up');
    const rubbing = p.toast?.text;
    step('', 9);

    at(440);
    tide(175);
    through('right', 'l_home_kitchen');
    at(171);
    tide(140);
    at(286);
    tide(178);
    at(438);
    tide(175);
    through('right', 'l_guide_bell');
    at(95);
    tide(107);
    go('right+jump', () => p.player.cx > 155, 'выйти к Гулчехре');
    step('', 22);
    at(168);
    const before = p.save.coins;
    talk();
    talk();
    return { closed, accepted, beforeAir, afterAir, waterDenied, kitchen, openedBySurfacing, sank, rose, raftTop, rubbing, reward: p.save.coins - before, done: flag('q:flooded_home'), sitora: flag('q:flood_record') };
  });
  expect(state).toMatchObject({ closed: true, accepted: 1, waterDenied: true, openedBySurfacing: true, sank: true, rose: 1, raftTop: 96, reward: 65, done: 2, sitora: 2 });
  expect(state.afterAir).toBeGreaterThan(state.beforeAir);
  expect(state.kitchen).toContain('В нише сухо');
  expect(state.rubbing).toContain('Косяк остался');

  await page.reload();
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  expect(await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    d.drive([['', 70], ['confirm', 1], ['', 30], ['confirm', 1], ['', 60]]);
    const p = d.play()!;
    d.tp('l_guide_bell', 10, 6);
    d.drive([['', 8], ['up', 1]]);
    const line = (p.modal as { script?: { text: string }[] } | null)?.script?.[0]?.text;
    d.tp('l_home_stairs', 6, 3);
    const raft = p.ents.find((e) => 'top' in e && e.top === 96)!;
    return { done: p.save.flags['q:flooded_home'], raftTop: raft.y, line };
  })).toMatchObject({ done: 2, raftTop: 96, line: expect.stringContaining('отметила внучку') });
});

test('Без плавания поручение не начинается и подводная калитка остаётся закрыта', async ({ page }) => {
  await page.goto('/?world=archive169&room=l_guide_bell&ab=dash&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  expect(await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
    d.tp('l_guide_bell', 10, 6);
    d.drive([['', 8], ['up', 1]]);
    return {
      started: p.save.flags['q:flooded_home'] ?? 0,
      closed: p.map.solidRect(2, 10 * 16, 8, 8),
      hint: p.toast?.text,
    };
  })).toMatchObject({ started: 0, closed: true, hint: expect.stringContaining('только вплавь') });
});
