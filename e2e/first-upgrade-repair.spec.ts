import { readFileSync } from 'node:fs';
import { expect, test, type BrowserContext } from '@playwright/test';
import type { DevApi } from '../src/dev';
type DebugWindow = Window & {__dev?:Pick<DevApi, 'rooms'>};

const root = 'https://grumm7506.github.io/pamirs-shadow/';
const origin = new URL(root).origin;
const local = `http://127.0.0.1:${Number(process.env.E2E_PORT ?? 4173)}`;
const back = { name: 'Вернуться без проверки' };
const openRepair = { name: 'Восстановить загрузку' };
test.use({serviceWorkers: 'block'}); // Actual worker/caches are covered separately in update.spec.

async function intercept(context: BrowserContext) {
  let legacyShell = true;
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    // Synthetic previous page. Even the intentionally cross-origin example stays offline.
    if ((url.origin === origin && url.pathname === '/unrelated-app/') ||
        (url.origin === 'https://previous-page.invalid' && url.pathname === '/') ||
        (url.origin === origin && url.pathname === '/pamirs-shadow/no-referrer-fixture')) {
      const noReferrer = url.pathname.endsWith('/no-referrer-fixture');
      return route.fulfill({contentType: 'text/html; charset=utf-8', body:
        '<a href="'+root+'repair.html" '+(noReferrer?'rel="noreferrer"':'referrerpolicy="unsafe-url"')+'>Восстановить загрузку</a>'});
    }
    if (url.origin !== origin || !url.pathname.startsWith('/pamirs-shadow/')) return route.abort();
    if (url.pathname === '/pamirs-shadow/' && legacyShell) {
      // Byte-for-byte public pre-4.0 main 4b0cf274 index.html, blob ae67d3e1.
      // Its lost entry script exposes the real original fallback link without a mode.
      return route.fulfill({contentType:'text/html', body:readFileSync('e2e/fixtures/pre-4.0-public-loader.html')});
    }
    if (url.pathname === '/pamirs-shadow/repair.html') {
      // GitHub Pages serves the old link's exact .html pathname. The real
      // extensionless Cloudflare redirect is exercised on a loopback server in update.spec.
      return route.fulfill({contentType:'text/html',body:readFileSync('dist/repair.html')});
    }
    const path = url.pathname.slice('/pamirs-shadow'.length);
    // Never forward query strings, fragments, or a request to the actual production origin.
    const build = await context.request.get(local+path);
    return route.fulfill({response:build});
  });
  return () => {legacyShell = false;};
}

test('the genuine pre-4.0 fallback link returns an explicitly Classic player to the same world after the first upgrade', async ({context,page})=>{
  const upgrade=await intercept(context);
  await page.goto(root+'?world=classic&pack=fixture-only#fixture-private-fragment');
  const fallback=page.getByRole('link',openRepair);
  await expect(fallback).toBeVisible({timeout:25_000});
  await expect(fallback).toHaveAttribute('href','./repair.html');
  await page.evaluate(()=>{
    localStorage.setItem('pamir_shadow_slot_1','original-classic-bytes');
    localStorage.setItem('expedition4:pamir_shadow_slot_1','original-expedition-bytes');
  });
  await fallback.click();
  await expect(page).toHaveURL(root+'repair.html');
  expect(await page.evaluate(()=>new URL(document.referrer).searchParams.get('world'))).toBe('classic');
  await expect(page.getByRole('link',back)).toHaveAttribute('href',root+'?world=classic');
  await page.reload();
  await expect(page.getByRole('link',back)).toHaveAttribute('href',root+'?world=classic');
  upgrade();
  await page.getByRole('link',back).click();
  await expect(page).toHaveURL(root+'?world=classic');
  await expect.poll(()=>page.evaluate(()=>(window as DebugWindow).__dev?.rooms().length), {timeout:30_000}).toBe(95);
  expect(await page.evaluate(()=>['pamir_shadow_slot_1','expedition4:pamir_shadow_slot_1'].map(k=>localStorage.getItem(k))))
    .toEqual(['original-classic-bytes','original-expedition-bytes']);
});

test('repair does not infer an edition from another install, a foreign origin or a missing referrer',async({context,page})=>{
  const upgrade=await intercept(context);
  upgrade();
  for (const url of [origin+'/unrelated-app/?world=classic','https://previous-page.invalid/?world=classic',root+'no-referrer-fixture?world=classic']){
    await page.goto(url);
    await page.getByRole('link',openRepair).click({timeout:10_000});
    await expect(page).toHaveURL(root+'repair.html');
    const ref=await page.evaluate(()=>document.referrer);
    if (url.includes('no-referrer-fixture')) expect(ref).toBe('');
    else expect(ref).toBe(url);
    await expect(page.getByRole('link',back)).toHaveAttribute('href',root);
  }
  await page.getByRole('link',back).click();
  await expect(page).toHaveURL(root);
  await expect.poll(()=>page.evaluate(()=>(window as DebugWindow).__dev?.rooms().length),{timeout:30_000}).toBe(292);
});
