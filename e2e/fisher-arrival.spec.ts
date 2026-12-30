import { expect, test, type Page } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';
import type { DialogModal } from '../src/ui/dialog';

interface W { __dev: DevApi; __loop: Loop }

async function load(page: Page, room: 'v_camp' | 'l_pier', flags: Record<string, number>) {
  await page.addInitScript(({ room, flags }) => {
    if (localStorage.getItem('pamir_shadow_slot_0')) return;
    localStorage.setItem('pamir_shadow_slot_0', JSON.stringify({
      version: 3, room, coins: 72, maxHp: 10, hp: 10, heartShards: 0,
      abilities: ['dash', 'pogo', 'wall', 'swim'], visited: [room], flags,
    }));
    localStorage.setItem('pamir_shadow_last', '0');
  }, { room, flags });
  await page.goto('/?hd=1');
  await standByFisher(page, room);
}

async function standByFisher(page: Page, room: 'v_camp' | 'l_pier') {
  await page.waitForFunction(() => !!(window as unknown as Partial<W>).__dev);
  await page.evaluate((r) => {
    const { __dev: d, __loop: loop } = window as unknown as W;
    loop.stop();
    d.drive([['', 70], ['confirm', 1], ['', 28], ['confirm', 1], ['', 55]]);
    const p = d.play()!;
    if (p.def.id !== r) throw new Error('Слот загрузился в другой комнате: ' + p.def.id);
    d.tp(r, 22, r === 'l_pier' ? 10 : 14);
    d.drive([['', 10]]);
  }, room);
}

async function talk(page: Page) {
  return page.evaluate(async () => {
    const { __dev: d } = window as unknown as W;
    const p = d.play()!;
    d.drive([['', 8], ['up', 1]]);
    for (let i = 0; i < 60 && !p.modal; i++) await new Promise<void>((resolve) => setTimeout(resolve, 10));
    const m = p.modal as DialogModal | null;
    if (!m?.script) throw new Error('Нет разговора: ' + JSON.stringify(d.state()));
    const lines = m.script.map((l) => l.text).join(' ');
    for (let i = 0; i < 42 && p.modal; i++) d.drive([['', 12], ['confirm', 1]]);
    if (p.modal) throw new Error('Окно не закрылось');
    return { lines, coins: p.save.coins, shards: p.save.heartShards, flags: { ...p.save.flags } };
  });
}

test('На Пирсе Ҳамид сначала рассказывает, что приехал, и предлагает поиск поплавка даже без знакомства в Варзобе', async ({ page }) => {
  await load(page, 'l_pier', { 'boss:dev': 1, 'boss:nahang': 1 });
  const arrived = await talk(page);
  expect(arrived.lines).toContain('Пришлось приехать');
  expect(arrived.flags).toMatchObject({ 'talk:f3': 1 });
  expect(arrived.coins).toBe(132);
  const quest = await talk(page);
  expect(quest.lines).toContain('Камыши на Искандеркуле');
  expect(quest.lines).toContain('На дно, под корягу');
  expect(quest.flags).toMatchObject({ 'q:float': 1, 'talk:q_float': 1 });
  const bridge = await talk(page);
  expect(bridge.lines).not.toContain('Увидишь на Искандеркуле');
  expect(bridge.flags).toMatchObject({ 'talk:f2': 1 });
  expect(bridge.coins).toBe(162);
  await page.reload();
  await standByFisher(page, 'l_pier');
  const later = await talk(page);
  expect(later.coins).toBe(162);
  expect(later.flags).toMatchObject({ 'talk:f2': 1, 'talk:f3': 1, 'q:float': 1 });
});

test('Слот после Наҳанга без отметки Дева не возвращает разговор у реки', async ({ page }) => {
  await load(page, 'l_pier', { 'boss:nahang': 1 });
  expect((await talk(page)).flags).toMatchObject({ 'talk:f3': 1 });
  const quest = await talk(page);
  expect(quest.flags).toMatchObject({ 'q:float': 1, 'talk:q_float': 1 });
  expect(quest.lines).toContain('Камыши на Искандеркуле');
  expect(quest.lines).toContain('На дно, под корягу');
  expect(quest.flags['talk:f1']).toBeUndefined();
  expect(quest.flags['talk:f2']).toBeUndefined();
  expect(quest.flags['boss:dev']).toBeUndefined();
  expect(quest.coins).toBe(132);
});

test('В Варзобе сохранились раннее знакомство и поплавок', async ({ page }) => {
  await load(page, 'v_camp', {});
  expect((await talk(page)).flags).toMatchObject({ 'talk:f1': 1 });
  expect((await talk(page)).flags).toMatchObject({ 'q:float': 1 });
});

test('До переезда благодарность за мост по-прежнему приходит в Варзобе', async ({ page }) => {
  await load(page, 'v_camp', { 'boss:dev': 1 });
  const bridge = await talk(page);
  expect(bridge.coins).toBe(102);
  expect(bridge.flags).toMatchObject({ 'talk:f2': 1 });
  expect(bridge.flags['talk:f3']).toBeUndefined();
});

test('Найденный поплавок и письмо можно сдать после переезда: награды выдаются один раз', async ({ page }) => {
  await load(page, 'l_pier', { 'boss:dev': 1, 'boss:nahang': 1, 'qi:float': 1, 'qi:let_baliqchi': 1, 'talk:f2': 1 });
  const float = await talk(page);
  expect(float.shards).toBe(1);
  expect(float.flags).toMatchObject({ 'q:float': 2, 'talk:q_float_done': 1 });
  const letter = await talk(page);
  expect(letter.coins).toBe(97);
  expect(letter.flags).toMatchObject({ 'talk:q_let_baliqchi': 1 });
  expect((await talk(page)).coins).toBe(157);
  await page.reload();
  await standByFisher(page, 'l_pier');
  const later = await talk(page);
  expect(later.coins).toBe(157);
  expect(later.shards).toBe(1);
});
