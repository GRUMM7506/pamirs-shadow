import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

/** Редактор — только у разработчика: в собранной (опубликованной) игре его нет, и черновики она не читает. */

test('в сборке нет страницы редактора и его кода', () => {
  expect(existsSync('dist/index.html')).toBe(true);
  expect(existsSync('dist/editor.html')).toBe(false);
  const files = readdirSync('dist/assets');
  expect(files.some((f) => /editor/i.test(f))).toBe(false);
  for (const f of files.filter((x) => x.endsWith('.js'))) {
    const code = readFileSync(`dist/assets/${f}`, 'utf8');
    expect(code.includes('Редактор игры'), f).toBe(false);
    expect(code.includes('__editor'), f).toBe(false);
    expect(code.includes('pamir_shadow_draft'), f).toBe(false);
  }
  expect(readFileSync('dist/sw.js', 'utf8')).not.toContain('editor');
});

test('игра не показывает редактор в меню и не берёт черновик из браузера', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => (window as unknown as { __game?: unknown }).__game);
  // черновик, каким его оставил бы редактор на этом же адресе
  await page.evaluate(() => {
    const draft = { format: 1, title: 'Чужой', author: '', texts: { 'zone.city.name': 'ВЗЛОМ' }, talks: { r1: { lines: [['rafik', 'ВЗЛОМ']] } }, idle: {}, extra: [], cast: {}, rooms: {}, values: { 'move.jumpVel': 9 } };
    localStorage.setItem('pamir_shadow_draft', JSON.stringify(draft));
    localStorage.setItem('pamir_shadow_story', JSON.stringify(draft));
    localStorage.setItem('pamir_shadow_story_draft', JSON.stringify(draft));
  });
  for (const q of ['?pack=draft', '?story=draft', '']) {
    await page.goto('/' + q + (q ? '&' : '?') + 'room=c_bazaar&open=talk:r1');
    await page.waitForFunction(() => (window as unknown as { __game?: unknown }).__game);
    const line = (): Promise<string | undefined> => page.evaluate(() => (window as unknown as { __game?: { scene?: { modal?: { script?: { text: string }[] } } } }).__game?.scene?.modal?.script?.[0]?.text);
    // встроенная реплика Рафика, а не подложенная (сам текст может меняться — сверяем начало)
    await expect.poll(line, { timeout: 15000 }).toMatch(/^О, коллега!/);
  }
  await page.goto('/');
  await page.waitForFunction(() => (window as unknown as { __game?: { scene?: { mainItems?: unknown } } }).__game?.scene?.mainItems);
  const items = await page.evaluate(() => (window as unknown as { __game: { scene: { mainItems(): string[] } } }).__game.scene.mainItems());
  expect(items.join(' ')).not.toMatch(/едактор/);
  const res = await page.request.get('/__editor/pack', { headers: { 'X-Pamir-Editor': '1' } });
  expect((await res.text()).includes('"format"')).toBe(false);
});
