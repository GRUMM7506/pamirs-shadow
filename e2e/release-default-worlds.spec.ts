import { expect, test } from '@playwright/test';
import { newSave } from '../src/game/save';
import type { DevApi } from '../src/dev';

const site = 'https://grumm7506.github.io/pamirs-shadow/';
const local = `http://127.0.0.1:${Number(process.env.E2E_PORT ?? 4173)}`;
type Probe = Window & {__game?:{scene:{page:string;t:number;mainPick(label:string):void;transfer?:{code:string;link:string;page:string;bundle?:{slots:({room:string;coins:number}|null)[]}}}}};

// Real browser origin/path and shipped bytes, fulfilled only from our local production build.
// The offline/update worker lifecycle is checked separately by the full update.spec suite.
test.use({ serviceWorkers: 'block' });

test('the official default opens 292 rooms, Classic opens its original 95; a historical transfer survives reload in Classic, with no implicit write', async ({page,context}) => {
  await context.route('**/*', async route => {
    const requested = new URL(route.request().url());
    if (requested.origin !== new URL(site).origin || !requested.pathname.startsWith('/pamirs-shadow/')) return route.abort();
    // Deliberately do not send any request to the real live site.
    const path = requested.pathname.slice('/pamirs-shadow'.length);
    const built = await context.request.get(local + path + requested.search);
    await route.fulfill({response:built});
  });
  const classic = JSON.stringify({...newSave(),room:'k_sharif_arch',saveId:'k_sharif_arch',coins:71}), expedition = JSON.stringify({...newSave(),coins:53});
  await context.addInitScript(({classic,expedition})=>{
    if (!localStorage.getItem('seeded-test-session')) {
      localStorage.setItem('pamir_shadow_slot_0',classic);localStorage.setItem('expedition4:pamir_shadow_slot_0',expedition);
      localStorage.setItem('pamir_shadow_trail_0','old classic trail');localStorage.setItem('expedition4:pamir_shadow_trail_0','separate trail');
      localStorage.setItem('seeded-test-session','1');
    }
  },{classic,expedition});
  const rooms = () => page.evaluate(() => (window as unknown as {__dev?:DevApi}).__dev?.rooms()?.length ?? 0);
  const ready = async (count:number) => {
    await expect.poll(rooms,{timeout:30_000,intervals:[100,250,500]}).toBe(count);
    await page.waitForFunction(()=>!!(window as Probe).__game?.scene,undefined,{timeout:30_000});
  };
  const bytes = () => page.evaluate(() => ['pamir_shadow_slot_0','expedition4:pamir_shadow_slot_0','pamir_shadow_trail_0','expedition4:pamir_shadow_trail_0'].map(k => localStorage.getItem(k)));
  const before=[classic,expedition,'old classic trail','separate trail'];
  await page.goto(site); await ready(292); expect(await bytes()).toEqual(before);
  await page.goto(site+'?world=classic'); await ready(95); expect(await bytes()).toEqual(before);
  // Obtain the actual transfer token from the compiled Classic menu, using fixture data only.
  // The Node test runner must not load the runtime map or silently use another world's encoder.
  await page.evaluate(()=>(window as Probe).__game!.scene.mainPick('Перенос прогресса'));
  await expect.poll(()=>page.evaluate(()=>(window as Probe).__game!.scene.transfer?.code??''),{timeout:30_000}).toMatch(/^TP1[zj]\./);
  const code=await page.evaluate(()=>(window as Probe).__game!.scene.transfer!.code);
  const generated=await page.evaluate(()=>(window as Probe).__game!.scene.transfer!.link);
  expect(new URL(generated).searchParams.get('world')).toBe('classic');
  expect(await bytes()).toEqual(before);
  await page.goto(site+'?world=archive169'); await ready(292); // local-only QA fixture never opens in public
  await page.goto(site+'?world=expedition'); await ready(292);
  await page.goto(site+'#perenos='+code); await ready(95);
  await expect.poll(()=>page.url(),{timeout:30_000}).toBe(site+'?world=classic'); expect(await bytes()).toEqual(before);
  await page.waitForFunction(()=>(window as Probe).__game!.scene.t>15);
  await page.keyboard.press('Enter',{delay:50});
  await expect.poll(()=>page.evaluate(()=>(window as Probe).__game!.scene.transfer?.page),{timeout:30_000}).toBe('accept');
  expect(await page.evaluate(()=>(window as Probe).__game!.scene.transfer?.bundle?.slots[0])).toMatchObject({room:'k_sharif_arch',coins:71});
  expect(await bytes()).toEqual(before);
  await page.reload(); await ready(95); expect(await bytes()).toEqual(before);
  await page.goto(site); await ready(292);
  await page.evaluate(code=>{location.hash='perenos='+code;},code);
  await expect.poll(()=>page.url(),{timeout:30_000}).toBe(site+'?world=classic');
  await ready(95);expect(await bytes()).toEqual(before);
});
