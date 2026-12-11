import { expect, test, type Page } from '@playwright/test';

type W = { __dev: { state(): { scene: string; room: string; fading: boolean }; play(): unknown } };
const settled = (page: Page): Promise<unknown> =>
  page.waitForFunction(() => { const s = (window as unknown as W).__dev.state(); return s.scene === 'Play' && !s.fading; }, null, { timeout: 10000 });
const scene = (page: Page): Promise<string> => page.evaluate(() => (window as unknown as W).__dev.state().scene);

test('меню → новая игра → пауза → сохранение → продолжить', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForFunction(() => (window as unknown as { __dev?: unknown }).__dev);
  expect(await scene(page)).toBe('Title');
  // каждое нажатие ждёт, пока титул перейдёт на следующую страницу (под нагрузкой кадры приходят неровно)
  const tpage = (): Promise<string> => page.evaluate(() => (window as unknown as { __game: { scene: { page: string } } }).__game.scene.page);
  const titleReady = async () => {
    await expect.poll(() => page.evaluate(() => (window as unknown as { __game: { scene: { t: number } } }).__game.scene.t)).toBeGreaterThan(20);
  };
  await titleReady();
  // Enter, пока титул не перейдёт на нужную страницу: под нагрузкой нажатие может прийти между кадрами появления
  const enterTo = async (want: string): Promise<void> => {
    for (let i = 0; i < 10 && (await tpage()) !== want; i++) {
      await page.keyboard.press('Enter');
      await expect.poll(tpage, { timeout: 1500 }).toBe(want).catch(() => undefined);
    }
    expect(await tpage()).toBe(want);
  };
  const enterPlay = async () => {
    for (let i = 0; i < 10 && (await scene(page)) === 'Title'; i++) {
      await page.keyboard.press('Enter', { delay: 100 });
      await expect.poll(() => scene(page), { timeout: 2000 }).toBe('Play').catch(() => undefined);
    }
    await settled(page);
  };
  await enterTo('main'); // «нажми любую кнопку»
  await enterTo('slots'); // «Играть»
  await enterTo('slot'); // слот 1
  await enterTo('diff'); // «Новая игра»
  await enterTo('keys'); // сложность: курсор стоит на «Нормальном»; дальше — «Как удобнее играть?»
  await enterPlay(); // набор клавиш: стрелки
  expect((await page.evaluate(() => (window as unknown as W).__dev.state())).room).toBe('c_roof');
  // слот записан
  expect(await page.evaluate(() => localStorage.getItem('pamir_shadow_slot_0'))).not.toBeNull();
  // пауза открывается и закрывается
  await settled(page);
  await page.waitForTimeout(200);
  const modal = (): Promise<boolean> => page.evaluate(() => !!((window as unknown as W).__dev.play() as { modal: unknown }).modal);
  await page.keyboard.press('Escape');
  await expect.poll(modal, { timeout: 5000 }).toBe(true);
  await page.waitForTimeout(200);
  await page.keyboard.press('Escape');
  await expect.poll(modal, { timeout: 5000 }).toBe(false);
  // перезагрузка → «Продолжить» ведёт в игру
  await page.reload();
  await page.waitForFunction(() => (window as unknown as { __dev?: unknown }).__dev);
  await titleReady();
  await enterTo('main');
  await enterPlay(); // «Продолжить»
  expect((await page.evaluate(() => (window as unknown as W).__dev.state())).room).toBe('c_roof');
  expect(errors).toEqual([]);
});

test('бой со стражами и концовка открываются без ошибок', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?play=1');
  await page.waitForFunction(() => (window as unknown as { __dev?: unknown }).__dev);
  await page.evaluate(() => (window as unknown as { __dev: { open(w: string): void } }).__dev.open('ending:true'));
  await page.waitForTimeout(500);
  expect(await scene(page)).toBe('Ending');
  await page.evaluate(() => (window as unknown as { __dev: { skip(n: number): void } }).__dev.skip(3000));
  await page.evaluate(() => (window as unknown as { __dev: { open(w: string): void } }).__dev.open('achievements'));
  await page.waitForTimeout(300);
  expect(await scene(page)).toBe('AchievementsScene');
  expect(errors).toEqual([]);
});

test('телефон: меню нажимаются пальцем, кнопки способностей — только когда найдены', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  type G = { __game: { scene: { page?: string; slotSel?: number; modal?: { page?: string; tab?: number } | null; save?: { abilities: string[] } } }; __touch: { buttons(): { id: string }[] } };
  const g = <T>(f: (w: G) => T): Promise<T> => page.evaluate(`(${f.toString()})(window)`) as Promise<T>;
  const tap = async (vx: number, vy: number): Promise<void> => {
    const r = (await page.locator('#game').boundingBox())!;
    await page.touchscreen.tap(r.x + (vx / 480) * r.width, r.y + (vy / 270) * r.height);
    await page.waitForTimeout(250);
  };
  await page.goto('/');
  await page.waitForTimeout(900);
  await tap(240, 60); // «нажми любую кнопку»
  await expect.poll(() => g((w) => w.__game.scene.page)).toBe('main');
  await tap(240, (await page.evaluate("(() => { const t = window.__game.scene; return t.mainY(t.mainItems().indexOf('Настройки')) + 5; })()")) as number); // Настройки — где бы они ни стояли в списке
  await expect.poll(() => g((w) => w.__game.scene.page)).toBe('settings');
  await tap(466, 14); // ‹ назад
  await expect.poll(() => g((w) => w.__game.scene.page)).toBe('main');
  await tap(240, (await page.evaluate("(() => { const t = window.__game.scene; return t.mainY(t.mainItems().indexOf('Играть')) + 5; })()")) as number); // Играть — где бы ни стояла
  await expect.poll(() => g((w) => w.__game.scene.page)).toBe('slots');
  await tap(240, 110); // слот 2
  await expect.poll(() => g((w) => w.__game.scene.page)).toBe('slot');
  expect(await g((w) => w.__game.scene.slotSel)).toBe(1);

  await page.goto('/?room=v_camp');
  await page.waitForTimeout(1200);
  await tap(300, 150);
  const ids = await g((w) => w.__touch.buttons().map((b) => b.id));
  expect(ids).not.toContain('dash');
  expect(ids).not.toContain('light');
  await tap(466, 14); // пауза
  await expect.poll(() => g((w) => w.__game.scene.modal?.page)).toBe('main');
  await tap(80, 140); // Журнал
  await expect.poll(() => g((w) => w.__game.scene.modal?.page)).toBe('journal');
  await tap(329, 34); // вкладка «Стражи»
  await expect.poll(() => g((w) => w.__game.scene.modal?.tab)).toBe(3);
  await tap(466, 14); // назад
  await expect.poll(() => g((w) => w.__game.scene.modal?.page)).toBe('main');
  await tap(80, 95); // Вернуться
  await expect.poll(() => g((w) => w.__game.scene.modal ?? null)).toBe(null);
  expect(errors).toEqual([]);
  await ctx.close();
});

test('магнитофон: открывается из меню, играет запись, у новичка лишнего в списке нет', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.waitForFunction(() => (window as unknown as { __dev?: unknown }).__dev);
  await page.evaluate(() => (window as unknown as { __dev: { open(w: string): void } }).__dev.open('title'));
  await page.waitForTimeout(400);
  await page.evaluate("__game.scene.mainPick('Магнитофон')");
  await expect.poll(() => scene(page)).toBe('TapeScene');
  await page.waitForTimeout(500); // первые кадры магнитофон нажатий не берёт
  // новая игра: только заставка и чайхана, о прочем магнитофон молчит
  expect(await page.evaluate('__game.scene.list.map((c) => c.id)')).toEqual(['title', 'chay']);
  // между нажатиями — пауза: два нажатия одной кнопки в соседних кадрах игра считает одним
  const key = async (k: string): Promise<void> => {
    await page.keyboard.press(k);
    await page.waitForTimeout(220);
  };
  await key('ArrowDown');
  await key('Enter');
  await expect.poll(() => page.evaluate('__game.scene.now')).toBe('chay');
  await page.waitForTimeout(600);
  await key('Enter');
  await expect.poll(() => page.evaluate('__game.scene.now')).toBe(null);
  // своя кассета: окно открывается и закрывается, без файла слушать нечего
  await key('ArrowDown');
  expect(await page.evaluate('__game.scene.sel')).toBe(2);
  await key('Enter');
  await expect.poll(() => page.evaluate('__game.scene.own')).toBe(true);
  await key('Escape');
  await expect.poll(() => page.evaluate('__game.scene.own')).toBe(false);
  await key('Escape');
  await expect.poll(() => scene(page), { timeout: 5000 }).toBe('Title');
  expect(errors).toEqual([]);
});

test('музыка боя не копит отыгравшие ноты: иначе через минуту звук рвётся', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.waitForFunction(() => (window as unknown as { __dev?: unknown }).__dev);
  await page.keyboard.press('Enter'); // звук включается по первому нажатию
  await page.waitForTimeout(500);
  await page.evaluate("__dev.music('boss1')");
  const notes = (): Promise<number> => page.evaluate('__dev.audio().notes') as Promise<number>;
  await page.waitForTimeout(3000);
  const early = await notes();
  await page.waitForTimeout(5000);
  const late = await notes();
  // за 8 секунд сыграно три сотни нот; в графе должны оставаться только звучащие
  expect(early).toBeGreaterThan(0);
  expect(late).toBeLessThan(110);
  expect(errors).toEqual([]);
});
