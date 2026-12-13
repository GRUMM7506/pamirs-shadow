import { expect, test, type Page } from '@playwright/test';

/** Мышь в игре и в меню, выбор набора клавиш перед первой игрой, подсказки под клавиши игрока. */

interface G {
  scene: { id: string; page?: string; keysSel?: number; toast?: { text: string } | null; modal?: unknown; attack?: { t?: number } | null };
  input: { keyStyle: number; frame: number; cur: number; queue: number[]; down(a: string): boolean; bindings: Record<string, string[]> };
  settings: { keysAsked: boolean; keyStyle: number; bindings: Record<string, string[]>; mouse: boolean };
}
const g = <T>(page: Page, f: string): Promise<T> => page.evaluate(`(() => { const g = window.__game; return ${f}; })()`) as Promise<T>;

async function open(page: Page, url = '/'): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url);
  await page.waitForFunction(() => (window as unknown as { __game?: G }).__game);
  await page.waitForTimeout(700);
  return errors;
}
const press = async (page: Page, key: string, n = 1): Promise<void> => {
  for (let i = 0; i < n; i++) {
    await page.keyboard.press(key);
    const after = await g<number>(page, 'g.input.frame');
    // Следующее нажатие — после обработки и отпускания предыдущего, независимо от FPS CI.
    await page.waitForFunction((frame) => {
      const input = (window as unknown as { __game: G }).__game.input;
      return input.frame >= frame + 2 && input.cur === 0 && input.queue.length === 0;
    }, after);
  }
};

test('первая игра: спросить набор клавиш; подсказка показывает то, чем игрок играет', async ({ page }) => {
  const errors = await open(page);
  const phase = () => g<string>(page, 'g.scene.page');
  // Не полагаемся на миллисекунды: каждый keydown и keyup должен увидеть хотя бы один тик.
  const tick = () => g<number>(page, 'g.input.frame');
  const nextTick = async () => {
    const current = await tick();
    await expect.poll(tick, { intervals: [20] }).toBeGreaterThan(current);
  };
  const key = async (code: string) => {
    await page.keyboard.down(code);
    try { await nextTick(); }
    finally { await page.keyboard.up(code); }
    await nextTick();
  };
  const enter = async (next: string) => {
    await key('Enter');
    await expect.poll(phase).toBe(next);
  };
  await expect.poll(() => g<boolean>(page, 'g.scene?.id === "Title" && g.scene.t > 20'), { timeout: 10000 }).toBe(true);
  await enter('main'); // любая кнопка
  await enter('slots'); // Играть
  await enter('slot'); // слот
  await enter('diff'); // Новая игра
  // игрок листает на W/S — значит, WASD: этот набор и предложен
  await key('KeyS');
  await key('KeyW');
  await enter('keys');
  expect(await g<number>(page, 'g.scene.keysSel')).toBe(1);
  await key('Enter');
  await expect.poll(() => g<string>(page, 'g.scene.id'), { timeout: 10000 }).toBe('Play');
  expect(await g<boolean>(page, 'g.settings.keysAsked')).toBe(true);
  expect(await g<number>(page, 'g.settings.keyStyle')).toBe(1);

  // первая подсказка — под WASD; взялся за стрелки — она тут же переписалась
  await page.keyboard.down('KeyD');
  await expect.poll(() => g<string>(page, 'g.scene.toast?.text ?? ""'), { timeout: 10000 }).toContain('A D — идти');
  await page.keyboard.up('KeyD');
  expect(await g<string>(page, 'g.scene.toast.text')).toContain('Пробел — прыжок');
  await key('ArrowLeft');
  await expect.poll(() => g<string>(page, 'g.scene.toast?.text ?? ""')).toContain('← → — идти, Z — прыжок');
  // пока герой стоит в зоне подсказки, она не гаснет
  await page.waitForTimeout(4000);
  expect(await g<string>(page, 'g.scene.toast?.text ?? ""')).toContain('идти');
  expect(errors).toEqual([]);
});

test('мышь: левая кнопка — удар, правая — рывок, в паузе правая — назад', async ({ page }) => {
  const errors = await open(page, '/?room=c_market&ab=dash');
  await expect.poll(() => g<string>(page, 'g.scene.id')).toBe('Play');
  await page.waitForTimeout(600);
  const box = (await page.locator('#game').boundingBox())!;
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  expect(await g<boolean>(page, 'g.input.down("attack") || g.input.keys.has("Mouse0")')).toBe(true);
  // вторая кнопка при зажатой первой
  await page.mouse.down({ button: 'right' });
  expect(await g<boolean>(page, 'g.input.keys.has("Mouse2")')).toBe(true);
  await page.mouse.up({ button: 'right' });
  await page.mouse.up();
  expect(await g<number>(page, '[...g.input.keys].filter((k) => k.startsWith("Mouse")).length')).toBe(0);
  // подсказки в паузе знают про мышь
  await page.keyboard.press('KeyD');
  expect(await g<string>(page, 'g.input.shownCode("attack")')).toBe('Mouse0');
  expect(await g<string>(page, 'g.input.shownCode("dash")')).toBe('Mouse2');

  await press(page, 'Escape');
  await expect.poll(() => g<boolean>(page, '!!g.scene.modal')).toBe(true);
  // в меню клик героем не управляет
  await page.mouse.down({ button: 'middle' });
  await page.mouse.up({ button: 'middle' });
  await page.mouse.click(cx, cy, { button: 'right' });
  await expect.poll(() => g<boolean>(page, '!!g.scene.modal')).toBe(false);
  expect(errors).toEqual([]);
});

test('управление: действие можно посадить на кнопку мыши', async ({ page }) => {
  const errors = await open(page, '/?room=c_market');
  await expect.poll(() => g<string>(page, 'g.scene.id')).toBe('Play');
  await page.waitForTimeout(600);
  await page.evaluate(() => (window as unknown as { __dev: { open(w: string): void } }).__dev.open('pause'));
  await expect.poll(() => g<boolean>(page, '!!g.scene.modal')).toBe(true);
  await press(page, 'ArrowDown', 5); // Настройки
  await press(page, 'Enter');
  await expect.poll(() => g<string>(page, 'g.scene.modal.page')).toBe('settings');
  // «Управление» — найти строку и открыть
  const row = await g<number>(page, 'g.scene.modal.settings.rows().findIndex((r) => r.label === "Управление")');
  await page.evaluate(`window.__game.scene.modal.settings.sel = ${row}`);
  await press(page, 'Enter');
  expect(await g<string>(page, 'g.scene.modal.settings.page')).toBe('controls');
  const jump = await g<number>(page, 'g.scene.modal.settings.rows().findIndex((r) => r.label === "Прыжок")');
  await page.evaluate(`window.__game.scene.modal.settings.sel = ${jump}`);
  await press(page, 'Enter');
  expect(await g<string>(page, 'g.scene.modal.settings.waiting')).toBe('jump');
  const box = (await page.locator('#game').boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + 20, { button: 'right' });
  await expect.poll(() => g<string>(page, 'g.settings.bindings.jump[0]')).toBe('Mouse2');
  // кнопка ушла с рывка, остальные клавиши прыжка на месте
  expect(await g<boolean>(page, 'g.settings.bindings.dash.includes("Mouse2")')).toBe(false);
  expect(await g<boolean>(page, 'g.settings.bindings.jump.includes("Space")')).toBe(true);
  expect(await g<string>(page, 'g.input.shownCode("jump")')).toBe('Mouse2');
  expect(errors).toEqual([]);
});
