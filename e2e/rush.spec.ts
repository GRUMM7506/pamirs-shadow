import { expect, test, type Page } from '@playwright/test';

/** «Бой со стражами» по своим правилам, облики и телепорт чёрного худи — на настоящей сборке. */
type Ent = { hp?: number; maxHp?: number; bossId?: string; on?: boolean; flag?: string };
type P = {
  rush: { i: number; arenas: unknown[]; official: boolean; cfg: { foe: string; hp: number; amulets: string[] } } | null;
  lockedDoors: boolean;
  def: { id: string };
  player: { x: number; y: number };
  hp: number;
  save: { maxHp: number; difficulty: string; equipped: string[]; coins: number };
  ents: Ent[];
  modal: { win?: boolean; reached?: number } | null;
  bossActive: Ent | null;
  rushNext(): void;
};
type W = { __dev: { play(): P | null; open(w: string): void; drive(s: [string, number][]): { x: number; y: number; state: string }[]; state(): { scene: string } }; __loop: { stop(): void }; __game: { scene: { id: string } } };

async function boot(page: Page, q = ''): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?' + q);
  await page.waitForFunction(() => (window as unknown as W).__dev);
  await page.waitForTimeout(300);
  return errors;
}
const fight = async (page: Page, spec: string): Promise<void> => {
  await page.evaluate((s) => (window as unknown as W).__dev.open('fight:' + s), spec);
  await page.waitForFunction(() => !!(window as unknown as W).__dev.play()?.rush && (window as unknown as W).__game.scene.id === 'Play');
  await page.waitForTimeout(700);
};
const snap = (page: Page): Promise<{ room: string; locked: boolean; tx: number; hp: number; max: number; diff: string; eq: string[]; n: number; official: boolean; levers: number; modal: boolean }> =>
  page.evaluate(() => {
    const p = (window as unknown as W).__dev.play()!;
    return {
      room: p.def.id,
      locked: p.lockedDoors,
      tx: p.player.x / 16,
      hp: p.hp,
      max: p.save.maxHp,
      diff: p.save.difficulty,
      eq: p.save.equipped,
      n: p.rush!.arenas.length,
      official: p.rush!.official,
      // рычаг — сущность с флагом и положением (имена классов в сборке сжаты)
      levers: p.ents.filter((e) => typeof e.on === 'boolean' && typeof e.flag === 'string').length,
      modal: !!p.modal,
    };
  });

test('свои правила: один страж, сердца, сложность и амулеты — как выбрано', async ({ page }) => {
  const errors = await boot(page);
  await fight(page, 'bronze,hard,5,shell+quick');
  const s = await snap(page);
  expect(s.room).toBe('r_boss');
  expect(s.n).toBe(1);
  expect(s.max).toBe(5);
  expect(s.hp).toBe(5);
  expect(s.diff).toBe('hard');
  expect(s.eq).toEqual(['shell', 'quick']);
  expect(s.official).toBe(false);
  expect(s.locked).toBe(true);
  expect(errors).toEqual([]);
});

test('площадь с Аждаҳо: герой не у ворот, рычага нет, выходы закрыты с первой секунды', async ({ page }) => {
  await boot(page);
  await fight(page, 'all,normal,7,blade+quick');
  const s = await snap(page);
  expect(s.room).toBe('c_boss');
  expect(s.n).toBe(7);
  expect(s.official).toBe(true);
  expect(s.locked).toBe(true);
  expect(s.tx).toBeGreaterThanOrEqual(7);
  expect(s.levers).toBe(0);
  // бежим влево до упора: из арены не выйти
  await page.evaluate(() => (window as unknown as W).__loop.stop());
  await page.evaluate(() => (window as unknown as W).__dev.drive([['left', 240]]));
  expect((await snap(page)).room).toBe('c_boss');
});

test('после победы над одним стражем — итог с «Сразиться заново», и он начинает тот же бой', async ({ page }) => {
  const errors = await boot(page);
  await fight(page, 'serpent,easy,9,');
  await page.evaluate(() => (window as unknown as W).__dev.play()!.rushNext());
  await page.waitForFunction(() => (window as unknown as W).__dev.play()?.modal?.win === true, undefined, { timeout: 6000 });
  await page.waitForTimeout(700);
  await page.keyboard.press('Enter');
  // новый бой: та же арена, полные сердца, итог закрыт
  await page.waitForFunction(() => {
    const p = (window as unknown as W).__dev.play();
    return !!p && !p.modal && !!p.rush && p.rush.i === 0 && p.hp === 9;
  }, undefined, { timeout: 6000 });
  const s = await snap(page);
  expect(s.room).toBe('c_boss');
  expect(s.max).toBe(9);
  expect(s.diff).toBe('easy');
  expect(errors).toEqual([]);
});

test('пауза в бою: свои пункты, «Начать заново» спрашивает и перезапускает', async ({ page }) => {
  await boot(page);
  await fight(page, 'dev,normal,6,long');
  await page.evaluate(() => (window as unknown as W).__dev.open('pause'));
  await page.waitForTimeout(300);
  const items = await page.evaluate(() => ((window as unknown as W).__dev.play()!.modal as unknown as { items(): string[] }).items());
  expect(items).toEqual(['Вернуться', 'Начать заново', 'Изменить бой', 'Способности', 'Настройки', 'Выйти в меню']);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(200);
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => {
    const p = (window as unknown as W).__dev.play();
    return !!p && !p.modal && !!p.rush && p.def.id === 'v_bridge' && p.hp === 6;
  }, undefined, { timeout: 6000 });
});

test('экран правил открывается и уходит в бой по «В бой!»', async ({ page }) => {
  const errors = await boot(page);
  await page.evaluate(() => (window as unknown as W).__dev.open('rush'));
  await page.waitForFunction(() => (window as unknown as W).__game.scene.id === 'RushSetup');
  await page.waitForTimeout(400);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => !!(window as unknown as W).__dev.play()?.rush, undefined, { timeout: 6000 });
  expect(errors).toEqual([]);
});

test('чёрное худи: вместо рывка — мгновенный перенос, и дальше рывка', async ({ page }) => {
  const dist = async (skin: string): Promise<{ d: number; dashed: boolean }> => {
    await boot(page, `room=c_market&ab=all&skin=${skin}`);
    await page.evaluate(() => (window as unknown as W).__loop.stop());
    const f = await page.evaluate(() => (window as unknown as W).__dev.drive([['', 40], ['right', 2], ['dash', 1], ['', 2]]));
    return { d: f[44]!.x - f[41]!.x, dashed: f.slice(42).some((s) => s.state === 'dash') };
  };
  const dash = await dist('courier');
  const blink = await dist('hoodie');
  expect(dash.dashed).toBe(true);
  expect(blink.dashed).toBe(false);
  expect(blink.d).toBeGreaterThan(60);
  expect(blink.d).toBeGreaterThan(dash.d + 30);
});

test('Хуршед при случае пьёт чай и лечится, а удар чай проливает', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pamir_shadow_ach', JSON.stringify(['khurshed'])));
  await boot(page);
  await fight(page, 'khurshed,normal,12,');
  await page.evaluate(() => (window as unknown as W).__loop.stop());
  const r = await page.evaluate(() => {
    const d = (window as unknown as W).__dev;
    const p = d.play()! as unknown as { hp: number; player: { x: number }; bossActive: { hp: number; maxHp: number; state: number; stateT: number; x: number; awake: boolean; onHit(p: unknown, dmg: number, dir: number, kind: string): void } | null; ents: { bossId?: string; wake?(p: unknown): void }[] };
    // разбудить и ранить стража: чай он пьёт, только когда есть что лечить и герой далеко
    d.drive([['right', 30]]);
    const b = p.bossActive!;
    b.hp = Math.round(b.maxHp * 0.5);
    const hp0 = b.hp;
    let best = hp0;
    let tea = -1;
    for (let i = 0; i < 1800 && tea < 0; i++) {
      p.hp = 12;
      // держимся подальше от стража
      d.drive([[b.x > p.player.x ? 'left' : 'right', 1]]);
      if (b.hp > best) {
        best = b.hp;
        tea = b.state;
      }
    }
    // дождаться ещё глотка и пролить
    const mid = b.hp;
    b.onHit(p, 1, 1, 'slash');
    const after = b.state;
    return { hp0, best, tea, mid, after };
  });
  expect(r.best).toBeGreaterThan(r.hp0);
  expect(r.tea).toBe(9);
  expect(r.after).not.toBe(9);
});

test('телефон: правила боя меняются касанием, «В бой!» запускает бой', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  const errors = await boot(page);
  const tap = async (vx: number, vy: number): Promise<void> => {
    const r = (await page.locator('#game').boundingBox())!;
    await page.touchscreen.tap(r.x + (vx / 480) * r.width, r.y + (vy / 270) * r.height);
    await page.waitForTimeout(250);
  };
  await page.evaluate(() => (window as unknown as W).__dev.open('rush'));
  await page.waitForFunction(() => (window as unknown as W).__game.scene.id === 'RushSetup');
  await page.waitForTimeout(500);
  type Setup = { cfg: { foe: string; diff: string; hp: number }; sel: number };
  const cfg = (): Promise<Setup['cfg']> => page.evaluate(() => ({ ...((window as unknown as W).__game.scene as unknown as Setup).cfg }));
  const before = await cfg();
  await tap(130, 80); // строка «Сложность»
  const after = await cfg();
  expect(after.diff).not.toBe(before.diff);
  await tap(130, 100); // «Сердца»
  expect((await cfg()).hp).not.toBe(after.hp);
  await tap(90, 153); // «В бой!»
  await page.waitForFunction(() => !!(window as unknown as W).__dev.play()?.rush, undefined, { timeout: 6000 });
  expect(errors).toEqual([]);
  await ctx.close();
});
