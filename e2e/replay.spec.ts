import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

/** Записанные ботом реплеи (npm run bot record) воспроизводятся детерминированно и приводят к цели. */
for (const kind of ['zone1', 'boss1']) {
  test(`реплей ${kind}`, async ({ page }) => {
    const saved = JSON.parse(readFileSync(`tests/replays/${kind}.json`, 'utf8')) as { masks: number[]; hash: string; done: boolean };
    await page.goto('/?world=classic&play=1');
    await page.waitForFunction(() => (window as unknown as { __dev?: unknown }).__dev);
    expect(await page.evaluate('window.__dev.rooms().length')).toBe(95);
    const r = (await page.evaluate(`window.__dev.replay(${JSON.stringify(kind)}, ${JSON.stringify(saved.masks)})`)) as { hash: string; done: boolean; error: string };
    expect(r.error).toBe('');
    expect(r.done).toBe(true);
    expect(r.hash).toBe(saved.hash);
  });
}

/** Камера на таче держит героя выше (низ экрана заняли кнопки) — на игру это не влияет: реплей тот же. */
test('реплей с тач-камерой совпадает', async ({ page }) => {
  const saved = JSON.parse(readFileSync('tests/replays/zone1.json', 'utf8')) as { masks: number[]; hash: string };
  await page.goto('/?world=classic&play=1');
  await page.waitForFunction(() => (window as unknown as { __dev?: unknown }).__dev);
  expect(await page.evaluate('window.__dev.rooms().length')).toBe(95);
  await page.evaluate(() => ((window as unknown as { __game: { input: { device: string } } }).__game.input.device = 'touch'));
  const r = (await page.evaluate(`window.__dev.replay('zone1', ${JSON.stringify(saved.masks)})`)) as { hash: string; error: string };
  expect(r.error).toBe('');
  expect(await page.evaluate('window.__dev.play().cam.bias')).toBe(18);
  expect(r.hash).toBe(saved.hash);
});
