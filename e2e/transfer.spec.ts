import { expect, test, type Page } from '@playwright/test';

/** Перенос прогресса: два «устройства» — два контекста браузера с разной памятью. */
test.use({ permissions: ['clipboard-read', 'clipboard-write'] });
const BASE = `http://localhost:${process.env.E2E_PORT ?? 4173}`;

interface Panel {
  page: string;
  code: string;
  link: string;
  note: string;
  acceptSel: number;
  sel: number;
  items(): string[];
}
interface TitleScene {
  page: string;
  t: number;
  sel: number;
  msg: string;
  transfer: Panel | null;
  slots: ({ coins: number } | null)[];
  mainItems(): string[];
  mainY(i: number): number;
}
type W = { __dev?: unknown; __game: { scene: TitleScene } };
const title = <T>(page: Page, f: (t: TitleScene) => T): Promise<T> =>
  page.evaluate(`(${f.toString()})(window.__game.scene)`) as Promise<T>;
const slot = (page: Page, i: number): Promise<{ coins: number; time: number } | null> =>
  page.evaluate(
    (k) =>
      JSON.parse(localStorage.getItem('pamir_shadow_slot_' + k) ?? 'null') as {
        coins: number;
        time: number;
      } | null,
    i,
  );

/** Открыть игру с заданной памятью и дойти до главного меню. */
async function boot(page: Page, store: Record<string, unknown>, url = '/'): Promise<void> {
  await page.goto('/');
  await page.evaluate((s) => {
    localStorage.clear();
    for (const [k, v] of Object.entries(s))
      localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  }, store);
  // тот же путь с другим «#…» страницу не перезагружает — игра ловит ссылку на лету
  await page.goto(url);
  await page.waitForFunction(() => (window as unknown as W).__dev);
  await dismissTitle(page);
}
/**
 * Подождать несколько тиков игры. Два нажатия одной клавиши в соседних тиках игра считает одним удержанием,
 * а нажатия, попавшие в один тик, сливаются: человек так не умеет, тест на загруженной машине — умеет.
 */
async function ticks(page: Page, n = 3): Promise<void> {
  const frame = (): Promise<number> =>
    page.evaluate(() => (window as unknown as { __game: { input: { frame: number } } }).__game.input.frame);
  const from = await frame();
  await expect.poll(frame, { intervals: [20] }).toBeGreaterThanOrEqual(from + n);
}
async function press(page: Page, key: string): Promise<void> {
  await ticks(page);
  await page.keyboard.down(key);
  try { await ticks(page, 1); }
  finally { await page.keyboard.up(key); }
}
/** Титул начинает принимать ввод только после первых тиков. */
async function dismissTitle(page: Page): Promise<void> {
  await expect.poll(() => title(page, (t) => t.page !== 'press' || t.t > 20)).toBe(true);
  if ((await title(page, (t) => t.page)) === 'press') await press(page, 'Enter');
  await expect.poll(() => title(page, (t) => t.page)).not.toBe('press');
}
/** Дойти стрелками до пункта и нажать его. */
async function pick(page: Page, list: 'main' | 'transfer', name: string): Promise<void> {
  const where = (): Promise<[number, number]> =>
    page.evaluate(
      `(() => { const t = window.__game.scene; const p = ${list === 'main' ? 't' : 't.transfer'}; const items = ${list === 'main' ? 't.mainItems()' : 'p.items()'}; return [p.sel, items.indexOf(${JSON.stringify(name)})]; })()`,
    ) as Promise<[number, number]>;
  for (let guard = 0; guard < 40; guard++) {
    const [at, to] = await where();
    expect(to, `пункт «${name}»`).toBeGreaterThanOrEqual(0);
    if (at === to) break;
    await press(page, to > at ? 'ArrowDown' : 'ArrowUp');
    await expect.poll(async () => (await where())[0]).not.toBe(at);
  }
  await press(page, 'Enter');
}
async function openTransfer(page: Page): Promise<void> {
  await pick(page, 'main', 'Перенос прогресса');
  await expect.poll(() => title(page, (t) => t.page)).toBe('transfer');
}

const SAVE_A = {
  version: 3,
  room: 'v_camp',
  coins: 777,
  time: 60 * 60 * 30,
  abilities: ['dash'],
  visited: ['c_roof', 'c_market', 'v_pass', 'v_camp'],
};

test('ссылка: скопировали на одном устройстве — открыли на другом', async ({ page, browser }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await boot(page, {
    pamir_shadow_slot_0: SAVE_A,
    pamir_shadow_ach: ['first', 'postman'],
    pamir_shadow_last: '0',
  });
  await openTransfer(page);
  await expect.poll(() => title(page, (t) => t.transfer!.code.length)).toBeGreaterThan(20);
  await pick(page, 'transfer', 'Скопировать ссылку');
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain('#perenos=TP1');
  const link = await page.evaluate(() => navigator.clipboard.readText());
  expect(link.startsWith(`${BASE}/#perenos=`)).toBe(true);
  expect(await title(page, (t) => t.transfer!.note)).toContain('Ссылка скопирована');

  // второе устройство: чистая память, свой слот 2
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
  const other = await ctx.newPage();
  other.on('pageerror', (e) => errors.push(e.message));
  await other.goto(`${BASE}/`);
  await other.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('pamir_shadow_slot_1', JSON.stringify({ version: 3, coins: 5 }));
    localStorage.setItem('pamir_shadow_ach', JSON.stringify(['edge']));
  });
  await other.goto('about:blank'); // холодный запуск по ссылке, как из мессенджера
  await other.goto(link);
  await other.waitForFunction(() => (window as unknown as W).__dev);
  // код из адреса убран сразу: обновление страницы не предложит перенос второй раз
  await expect.poll(() => other.evaluate(() => location.hash)).toBe('');
  await dismissTitle(other);
  await expect.poll(() => title(other, (t) => t.transfer?.page ?? t.page)).toBe('accept');
  expect(await slot(other, 0)).toBeNull(); // до «Принять» ничего не меняется
  expect(await title(other, (t) => t.transfer!.acceptSel)).toBe(0);
  await press(other, 'Enter');
  await expect.poll(() => title(other, (t) => t.page)).toBe('slots');
  expect((await slot(other, 0))?.coins).toBe(777);
  expect((await slot(other, 1))?.coins).toBe(5); // чужой слот не тронут
  expect(
    await other.evaluate(() => (JSON.parse(localStorage.getItem('pamir_shadow_ach')!) as string[]).sort()),
  ).toEqual(['edge', 'first', 'postman']);
  expect(await title(other, (t) => t.msg)).toContain('Прогресс перенесён');
  expect(await title(other, (t) => t.slots[0]?.coins)).toBe(777);
  await ctx.close();
  expect(errors).toEqual([]);
});

test('код: поле для вставки, мусор, предупреждение о потере', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // «другое устройство» — та же страница с другой памятью: сначала берём код маленького сохранения
  await boot(page, { pamir_shadow_slot_0: { version: 3, coins: 11, time: 600 } });
  await openTransfer(page);
  await expect.poll(() => title(page, (t) => t.transfer!.code.length)).toBeGreaterThan(20);
  const code = await title(page, (t) => t.transfer!.code);

  // здесь пройдено больше, чем в коде
  await boot(page, { pamir_shadow_slot_0: SAVE_A });
  await openTransfer(page);
  await pick(page, 'transfer', 'Вставить код');
  const field = page.locator('#transfer-code');
  await expect(field).toBeVisible();
  // поле лежит внутри рамки на холсте
  const box = (await field.boundingBox())!;
  const canvas = (await page.locator('#game').boundingBox())!;
  expect(box.x).toBeGreaterThan(canvas.x + canvas.width * 0.1);
  expect(box.x + box.width).toBeLessThan(canvas.x + canvas.width * 0.9);
  expect(box.y).toBeGreaterThan(canvas.y + canvas.height * 0.2);

  // клавиши в поле — текст, а не управление: Enter с мусором меню не трогает
  await field.fill('привет, это не код');
  await field.press('Enter');
  await expect.poll(() => title(page, (t) => t.transfer!.note)).toContain('не код переноса');
  expect(await title(page, (t) => t.transfer!.page)).toBe('paste');
  // обрезанный код
  await field.fill(code.slice(0, code.length - 12));
  await field.press('Enter');
  await expect.poll(() => title(page, (t) => t.transfer!.note)).toContain('обрезан');

  // настоящий код узнаётся сам, без Enter; здесь пройдено больше — курсор на «Отмена»
  await field.fill(`вот: ${code}`);
  await expect.poll(() => title(page, (t) => t.transfer!.page)).toBe('accept');
  await expect(field).toHaveCount(0);
  expect(await title(page, (t) => t.transfer!.acceptSel)).toBe(1);
  // «Отмена» — ничего не изменилось
  await press(page, 'Enter');
  await expect.poll(() => title(page, (t) => t.transfer!.page)).toBe('menu');
  expect((await slot(page, 0))?.coins).toBe(777);

  // ещё раз — и теперь принять. Enter держим, как человек: поле открывается, пока клавиша ещё нажата,
  // и её отпускание приходит уже в поле — игра не должна после этого считать Enter зажатым
  await ticks(page);
  await page.keyboard.down('Enter');
  await expect(field).toBeVisible();
  await page.keyboard.up('Enter');
  await field.fill(code);
  await expect.poll(() => title(page, (t) => t.transfer!.page)).toBe('accept');
  await press(page, 'ArrowLeft');
  await expect.poll(() => title(page, (t) => t.transfer!.acceptSel)).toBe(0);
  await press(page, 'Enter');
  await expect.poll(() => title(page, (t) => t.page)).toBe('slots');
  expect((await slot(page, 0))?.coins).toBe(11);
  expect(errors).toEqual([]);
});

test('Esc в поле возвращает в меню; битая ссылка — понятная строка, а не тишина', async ({ page }) => {
  await boot(page, {});
  await openTransfer(page);
  // переносить нечего: «Скопировать ссылку» не срабатывает
  await pick(page, 'transfer', 'Скопировать ссылку');
  expect(await title(page, (t) => t.transfer!.page)).toBe('menu');
  await pick(page, 'transfer', 'Вставить код');
  const field = page.locator('#transfer-code');
  await expect(field).toBeVisible();
  await field.press('Escape');
  await expect(field).toHaveCount(0);
  expect(await title(page, (t) => t.transfer!.page)).toBe('menu');
  await press(page, 'Escape');
  await expect.poll(() => title(page, (t) => t.page)).toBe('main');

  await boot(page, {}, '/#perenos=TP1z.AAAA');
  await expect.poll(() => title(page, (t) => t.msg)).toContain('Код обрезан');
  expect(await title(page, (t) => t.page)).toBe('main');
  expect(await page.evaluate(() => location.hash)).toBe('');
});

test('телефон: перенос открывается пальцем, поле не заставляет экран приближаться', async ({ browser }) => {
  const ctx = await browser.newContext({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  const page = await ctx.newPage();
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const tap = async (vx: number, vy: number): Promise<void> => {
    const r = (await page.locator('#game').boundingBox())!;
    await page.touchscreen.tap(r.x + (vx / 480) * r.width, r.y + (vy / 270) * r.height);
    await page.waitForTimeout(250);
  };
  await page.goto('/');
  // PNG теперь загружаются асинхронно: load ещё не означает, что сцена уже создана.
  await page.waitForFunction(() => (window as unknown as W).__dev);
  // титул принимает нажатие только после первых кадров (на медленной машине сборка музыки их задерживает)
  await expect.poll(() => title(page, (t) => t.t)).toBeGreaterThan(20);
  await tap(240, 60); // «нажми любую кнопку»
  await expect.poll(() => title(page, (t) => t.page)).toBe('main');
  const at = await title(page, (t) => t.mainY(t.mainItems().indexOf('Перенос прогресса')));
  await tap(240, at + 5);
  await expect.poll(() => title(page, (t) => t.page)).toBe('transfer');
  // «Вставить код»: под заголовком второго раздела
  const row = await title(page, (t) => t.transfer!.items().indexOf('Вставить код'));
  await tap(190, 70 + row * 13 + 16 + 5);
  await expect.poll(() => title(page, (t) => t.transfer!.page)).toBe('paste');
  const field = page.locator('#transfer-code');
  await expect(field).toBeVisible();
  expect(await field.evaluate((el) => getComputedStyle(el).fontSize)).toBe('16px');
  await field.fill('ерунда');
  await tap(466, 14); // ‹ назад
  await expect.poll(() => title(page, (t) => t.transfer!.page)).toBe('menu');
  await expect(field).toHaveCount(0);
  await tap(466, 14);
  await expect.poll(() => title(page, (t) => t.page)).toBe('main');
  await ctx.close();
  expect(errors).toEqual([]);
});

test('перенос при отказе записи сохраняет существующие слот и призрак', async ({ page, browser }) => {
  await boot(page, {
    pamir_shadow_slot_0: SAVE_A,
    pamir_shadow_slot_2: { version: 3, coins: 222 },
    pamir_shadow_last: '0',
  });
  await openTransfer(page);
  await expect.poll(() => title(page, (t) => t.transfer!.link)).toContain('#perenos=TP1');
  const link = await title(page, (t) => t.transfer!.link);
  const ctx = await browser.newContext();
  try {
    const other = await ctx.newPage();
    await other.goto(BASE);
    const old = JSON.stringify({ version: 3, coins: 47 });
    await other.evaluate((original) => {
      localStorage.setItem('pamir_shadow_slot_0', original);
      localStorage.setItem('pamir_shadow_trail_0', 'старый призрак');
      localStorage.setItem('pamir_shadow_last', '0');
    }, old);
    await other.addInitScript(() => {
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (key === 'pamir_shadow_slot_0') throw new DOMException('test failure', 'QuotaExceededError');
        set.call(this, key, value);
      };
    });
    await other.goto('about:blank');
    await other.goto(link);
    await other.waitForFunction(() => (window as unknown as W).__dev);
    await dismissTitle(other);
    await expect.poll(() => title(other, (t) => t.transfer?.page ?? t.page)).toBe('accept');
    await press(other, 'Enter');
    await expect.poll(() => title(other, (t) => t.page)).toBe('slots');
    expect(await other.evaluate(() => [
      localStorage.getItem('pamir_shadow_slot_0'),
      localStorage.getItem('pamir_shadow_trail_0'),
      localStorage.getItem('pamir_shadow_last'),
    ])).toEqual([old, 'старый призрак', '2']);
    expect((await slot(other, 2))?.coins).toBe(222);
    expect(await title(other, (t) => t.msg)).toContain('Не записаны слоты: 1.');
  } finally {
    await ctx.close();
  }
});
