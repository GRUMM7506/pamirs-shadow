import { expect, test, type Page } from '@playwright/test';
import type { createPerformanceReport, PerformanceSnapshot } from '../src/performance';

type PerformanceReport = ReturnType<typeof createPerformanceReport>;

const panel = (page: Page) => page.getByRole('region', { name: 'Диагностика производительности' });

async function ready(page: Page, query: string): Promise<void> {
  await page.goto('/?' + query);
  await page.waitForFunction(() => (window as unknown as { __dev?: unknown }).__dev);
}

async function report(page: Page): Promise<PerformanceReport> {
  const downloading = page.waitForEvent('download');
  await panel(page).getByRole('button', { name: 'Скачать отчёт' }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toMatch(/^pamirs-shadow-performance-.*\.json$/);
  const stream = await download.createReadStream();
  if (!stream) throw new Error('Браузер не отдал отчёт');
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  const data = JSON.parse(Buffer.concat(chunks).toString('utf8')) as PerformanceReport;
  expect(download.suggestedFilename()).toContain(`v${data.build.version}-`);
  expect(download.suggestedFilename()).toContain(`-${data.build.commit || 'unknown'}-`);
  return data;
}

test('диагностика появляется только по явному perf=1', async ({ page }) => {
  await ready(page, 'room=c_antenna');
  await expect(panel(page)).toHaveCount(0);
  await ready(page, 'room=c_antenna&perf=0');
  await expect(panel(page)).toHaveCount(0);
  await ready(page, 'room=c_antenna&perf=1');
  await expect(panel(page)).toBeVisible();
  await expect(panel(page)).toContainText('Работа кадра:');
  await expect(panel(page)).toContainText('Интервал кадров:');
  await expect(panel(page)).toContainText('не вся RAM');
  await expect(panel(page)).toContainText('Этап CPU:');
  await expect(panel(page)).toContainText('Вода:');
  await expect(page.getByTestId('performance-build')).toBeVisible();
});

test('панель помещается на узком экране и не отдаёт свои нажатия игре', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 600 });
  await ready(page, 'room=c_antenna&perf=1');
  const box = (await panel(page).boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(320);
  expect(box.height).toBeLessThanOrEqual(400);

  await page.evaluate(() => {
    const w = window as unknown as { __perfInput: string[] };
    w.__perfInput = [];
    for (const type of ['pointerdown', 'pointerup', 'click', 'keydown', 'keyup']) {
      window.addEventListener(type, () => w.__perfInput.push(type));
    }
  });
  const collapse = panel(page).getByRole('button', { name: 'Свернуть' });
  const build = page.getByTestId('performance-build');
  const buildText = await build.innerText();
  expect(buildText).toMatch(/^v\d+\.\d+\.\d+/);
  await collapse.click();
  await expect(panel(page).getByRole('button', { name: 'Скачать отчёт' })).toBeHidden();
  await expect(build).toBeVisible();
  await expect(build).toHaveText(buildText);
  await page.screenshot({ path: '.cache/perf-panel-stage3-collapsed.png' });
  const expand = panel(page).getByRole('button', { name: 'Развернуть' });
  await expand.focus();
  await page.keyboard.press('Enter');
  await expect(panel(page).getByRole('button', { name: 'Скачать отчёт' })).toBeVisible();
  const propagated = await page.evaluate(() => (window as unknown as { __perfInput: string[] }).__perfInput);
  expect(propagated).toEqual([]);
  await expect(panel(page)).toContainText('c_antenna');
  await page.screenshot({ path: '.cache/perf-panel-stage3-narrow.png' });
});

test('отчёт ограничен 600 снимками, сброс очищает историю без сброса ресурсов', async ({ page }) => {
  const start = new Date('2026-12-10T00:00:00Z');
  await page.clock.install({ time: start });
  await ready(page, 'room=c_antenna&perf=1&privateKey=omit-query-6baf8f#omit-fragment-8c742a');
  // Останавливаем игровой rAF: проверяем десятиминутный лимит, а не ускоренное прохождение.
  await page.evaluate(() => (window as unknown as { __loop: { stop(): void } }).__loop.stop());
  await page.clock.pauseAt(new Date(start.getTime() + 60_000));
  await page.clock.runFor(601_000);
  await expect(page.getByTestId('performance-samples')).toContainText('600/600');
  const first = await report(page);
  const address = new URL(page.url());
  expect(first.environment).toMatchObject({ origin: address.origin, pathname: address.pathname, mode: 'production' });
  expect(first.environment.parameters).toEqual({ room: 'c_antenna', perf: '1' });
  expect(JSON.stringify(first)).not.toContain('omit-query-6baf8f');
  expect(JSON.stringify(first)).not.toContain('omit-fragment-8c742a');
  await expect(page.getByTestId('performance-build')).toHaveText(`v${first.build.version}${first.build.commit ? ' · ' + first.build.commit : ''}`);
  expect(first.samples).toHaveLength(600);
  expect(first.samples.every((s) => Number.isFinite(s.elapsedMs))).toBe(true);
  expect(first.samples[0]!.elapsedMs).toBeGreaterThan(0);
  expect(first.samples[599]!.elapsedMs).toBeGreaterThan(first.samples[0]!.elapsedMs);

  const before = await page.evaluate(() => {
    const w = window as unknown as { __dev: { renderStats(): PerformanceSnapshot } };
    const s = w.__dev.renderStats();
    return { created: s.canvases.created, caches: s.caches, room: s.room };
  });
  await panel(page).getByRole('button', { name: 'Сбросить', exact: true }).click();
  await expect(page.getByTestId('performance-samples')).toContainText('0/600');
  const empty = await report(page);
  expect(empty.samples).toEqual([]);
  const after = await page.evaluate(() => {
    const w = window as unknown as { __dev: { renderStats(): PerformanceSnapshot } };
    const s = w.__dev.renderStats();
    return { created: s.canvases.created, caches: s.caches, room: s.room };
  });
  expect(after).toEqual(before);
});
