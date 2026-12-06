import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

/** Записанные ботом реплеи (npm run bot record) воспроизводятся детерминированно и приводят к цели. */
for (const kind of ['zone1', 'boss1']) {
  test(`реплей ${kind}`, async ({ page }) => {
    const saved = JSON.parse(readFileSync(`tests/replays/${kind}.json`, 'utf8')) as { masks: number[]; hash: string; done: boolean };
    await page.goto('/?play=1');
    await page.waitForFunction(() => (window as unknown as { __dev?: unknown }).__dev);
    const r = (await page.evaluate(`window.__dev.replay(${JSON.stringify(kind)}, ${JSON.stringify(saved.masks)})`)) as { hash: string; done: boolean; error: string };
    expect(r.error).toBe('');
    expect(r.done).toBe(true);
    expect(r.hash).toBe(saved.hash);
  });
}
