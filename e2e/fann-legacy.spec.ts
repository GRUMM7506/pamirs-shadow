import { expect, test, type Page } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Game } from '../src/game/game';
import type { SaveData } from '../src/game/save';
import type { Title } from '../src/ui/title';

interface GameWindow { __dev: DevApi; __game: Game }

/** Старый слот проходит обычные «Нажми кнопку» → «Продолжить». */
async function loadLegacy(page: Page, saved: Partial<SaveData>): Promise<void> {
  await page.addInitScript((save) => {
    localStorage.setItem('archive169:pamir_shadow_slot_0', JSON.stringify(save));
    localStorage.setItem('archive169:pamir_shadow_last', '0');
  }, {
    version: 3, room: 'k_entry', abilities: ['dash', 'pogo', 'wall', 'swim', 'light', 'double'],
    coins: 73, flags: { 'song:dark': 1 }, bosses: [], visited: ['k_entry', 'k_root', 'k_boss'],
    ...saved,
  });
  await page.goto('/?world=archive169&hd=1');
  await page.waitForFunction(() => {
    const g = (window as unknown as GameWindow).__game;
    return g?.scene?.id === 'Title' && (g.scene as Title).t > 20;
  });
  await press(page, 'Enter');
  await page.waitForFunction(() => ((window as unknown as GameWindow).__game.scene as Title).page === 'main');
  await press(page, 'Enter');
  await page.waitForFunction(() => (window as unknown as GameWindow).__dev?.play()?.def.id === 'k_entry');
}

async function frames(page: Page, count: number): Promise<void> {
  const frame = await page.evaluate(() => (window as unknown as GameWindow).__game.input.frame);
  await page.waitForFunction(({ frame, count }) => (window as unknown as GameWindow).__game.input.frame >= frame + count, { frame, count });
}

async function press(page: Page, key: string): Promise<void> {
  await page.keyboard.press(key);
  const frame = await page.evaluate(() => (window as unknown as GameWindow).__game.input.frame);
  await page.waitForFunction((after) => {
    const i = (window as unknown as GameWindow).__game.input;
    return i.frame >= after + 2 && i.cur === 0 && i.queue.length === 0;
  }, frame);
}

async function place(page: Page, room: string, x: number, y: number): Promise<void> {
  // Только исходная точка испытания; дальше работают живой ввод и столкновения.
  await page.evaluate(({ room, x, y }) => (window as unknown as GameWindow).__dev.tp(room, x, y), { room, x, y });
  await frames(page, 8);
  await page.waitForFunction(() => (window as unknown as GameWindow).__dev.play()!.player.onGround);
}

async function progress(page: Page) {
  return page.evaluate(() => {
    const p = (window as unknown as GameWindow).__dev.play()!;
    return {
      coins: p.save.coins,
      songs: Object.fromEntries(Object.entries(p.save.flags).filter(([key]) => key.startsWith('song:'))),
      echo: p.save.flags.fann_echo_addressed ?? 0,
      vadim: p.save.flags['q:fann_trail'] ?? 0,
      drain: p.save.flags.k_fann_drain_latch ?? 0,
      trail: Object.fromEntries(Object.entries(p.save.flags).filter(([key]) => key.startsWith('k_trail_'))),
      bossFlag: p.save.flags['boss:dark'] ?? 0,
      bosses: p.save.bosses,
    };
  });
}

for (const marker of ['flag', 'array'] as const) {
  for (const gate of ['k_root', 'k_glow'] as const) {
    test(`Старый v3 ${marker}: физический проход прежних ворот ${gate} без новых поручений`, async ({ page }) => {
      await loadLegacy(page, {
        flags: { 'song:dark': 1, ...(marker === 'flag' ? { 'boss:dark': 1 } : {}) },
        bosses: marker === 'array' ? ['dark'] : [],
      });
      const expected = {
        coins: 73, songs: { 'song:dark': 1 }, echo: 0, vadim: 0, drain: 0, trail: {},
        // При входе в мир обе прежние записи победы дают один и тот же флаг.
        bossFlag: 1, bosses: marker === 'array' ? ['dark'] : [],
      };
      expect(await progress(page)).toEqual(expected);
      await place(page, gate, gate === 'k_root' ? 53 : 41, 14);
      const open = await page.evaluate((room) => {
        const p = (window as unknown as GameWindow).__dev.play()!;
        return !p.map.solidRect(room === 'k_root' ? 56 * 16 : 44 * 16, room === 'k_root' ? 9 * 16 : 15 * 16, 8, 8);
      }, gate);
      expect(open).toBe(true);
      await page.keyboard.down('ArrowRight');
      try {
        if (gate === 'k_glow') {
          await page.waitForFunction(() => (window as unknown as GameWindow).__dev.play()!.player.cx >= 706);
        } else {
          await page.waitForFunction(() => (window as unknown as GameWindow).__dev.play()!.def.id === 'k_boss');
        }
      } finally {
        await page.keyboard.up('ArrowRight');
      }
      if (gate === 'k_glow') {
        await frames(page, 8);
        const approach = await page.evaluate(() => {
          const p = (window as unknown as GameWindow).__dev.play()!;
          return { room: p.def.id, x: p.player.cx, feet: p.player.bottom };
        });
        expect(approach.room).toBe('k_glow');
        expect(approach.x).toBeGreaterThan(43 * 16 + 5);
        expect(approach.x).toBeLessThan(47 * 16 - 5);
        expect(approach.feet).toBe(240);
        await page.keyboard.down('ArrowDown');
        await page.keyboard.down('KeyZ');
        try {
          await page.waitForFunction(() => (window as unknown as GameWindow).__dev.play()!.def.id === 'k_boss');
        } finally {
          await page.keyboard.up('KeyZ');
          await page.keyboard.up('ArrowDown');
        }
      }
      expect(await page.evaluate(() => (window as unknown as GameWindow).__dev.play()!.def.id)).toBe('k_boss');
      expect(await progress(page)).toEqual(expected);
    });
  }
}

test('Старый собранный осколок в Колодце ответа не появляется и не выдаётся повторно', async ({ page }) => {
  const key = 'heart:k_fann_return:8,12';
  await loadLegacy(page, { collected: [key], heartShards: 1, maxHp: 5 });
  await place(page, 'k_fann_return', 7, 12);
  const before = await progress(page);
  const reward = () => page.evaluate(() => {
    const p = (window as unknown as GameWindow).__dev.play()!;
    return {
      // Любой новый heart здесь означал бы повторную награду, в том числе после переноса координат.
      spawned: p.ents.some((e) => 'kind' in e && e.kind === 'heart' && !e.dead),
      collected: p.save.collected,
      heartShards: p.save.heartShards,
      maxHp: p.save.maxHp,
    };
  });
  expect(await reward()).toEqual({ spawned: false, collected: [key], heartShards: 1, maxHp: 5 });
  await page.keyboard.down('ArrowRight');
  try {
    await page.waitForFunction(() => (window as unknown as GameWindow).__dev.play()!.player.cx >= 155);
  } finally {
    await page.keyboard.up('ArrowRight');
  }
  await frames(page, 8);
  expect(await reward()).toEqual({ spawned: false, collected: [key], heartShards: 1, maxHp: 5 });
  expect(await progress(page)).toEqual(before);
});

test('Старая тень над камнем доступна прыжком и возвращает 37 монет ровно один раз', async ({ page }) => {
  await loadLegacy(page, {
    flags: { 'song:dark': 1, 'q:fann_trail': 1, k_trail_chalk: 1 },
    dropped: { room: 'k_trail_marks', x: 180, y: 172, amount: 37 },
  });
  await place(page, 'k_trail_marks', 11, 12);
  const shade = () => page.evaluate(() => {
    const p = (window as unknown as GameWindow).__dev.play()!;
    return {
      room: p.def.id, coins: p.save.coins, dropped: p.save.dropped,
      shades: p.ents.filter((e) => 'amount' in e && e.amount === 37 && !e.dead).map((e) => ({ x: e.x, y: e.y })),
    };
  });
  expect(await shade()).toEqual({
    room: 'k_trail_marks', coins: 73,
    dropped: { room: 'k_trail_marks', x: 180, y: 172, amount: 37 }, shades: [{ x: 180, y: 172 }],
  });
  await page.keyboard.down('KeyZ');
  try {
    await page.waitForFunction(() => {
      const p = (window as unknown as GameWindow).__dev.play()!;
      return p.save.coins === 110 && !p.player.onGround && p.player.y < 188;
    });
  } finally {
    await page.keyboard.up('KeyZ');
  }
  await page.waitForFunction(() => (window as unknown as GameWindow).__dev.play()!.player.onGround);
  expect(await shade()).toEqual({ room: 'k_trail_marks', coins: 110, dropped: null, shades: [] });

  // Выйти и вернуться ногами: сущности комнаты создаются заново, старой тени уже нет.
  await page.keyboard.down('ArrowRight');
  try {
    await page.waitForFunction(() => (window as unknown as GameWindow).__dev.play()!.def.id === 'k_bats');
  } finally {
    await page.keyboard.up('ArrowRight');
  }
  await frames(page, 8);
  await page.keyboard.down('ArrowLeft');
  try {
    await page.waitForFunction(() => (window as unknown as GameWindow).__dev.play()!.def.id === 'k_trail_marks');
  } finally {
    await page.keyboard.up('ArrowLeft');
  }
  await frames(page, 8);
  expect(await shade()).toEqual({ room: 'k_trail_marks', coins: 110, dropped: null, shades: [] });
  const final = await progress(page);
  expect(final.songs).toEqual({ 'song:dark': 1 });
  expect(final.echo).toBe(0);
  expect(final.vadim).toBe(1);
  expect(final.trail).toEqual({ k_trail_chalk: 1 });
});
