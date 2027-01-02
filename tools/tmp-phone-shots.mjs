import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
const dir = process.argv[2];
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const PHONES = { s26: [832, 384, 2.8125], iphone: [844, 390, 3], small: [667, 375, 2], portrait: [384, 832, 2.8125] };
for (const [name, [width, height, dpr]] of Object.entries(PHONES)) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log(name, 'PAGE ERROR', e.message));
  const go = async (q) => {
    await page.goto('http://127.0.0.1:4173/?' + q);
    await page.waitForFunction(() => window.__view && window.__game?.scene);
    await page.waitForTimeout(1500);
    await page.touchscreen.tap(width / 2, height / 2);
    await page.waitForTimeout(600);
  };
  const shot = async (n) => { await page.screenshot({ path: `${dir}/${name}-${n}.png` }); };
  const ev = (s) => page.evaluate(s);
  try {
    await go('room=c_antenna&ab=dash,light');
    console.log(name, await ev('JSON.stringify({z:__game.scene.cam.zoom,v:__view(),c:[game.width,game.height,game.style.width,game.style.height,game.style.imageRendering]})'));
    await shot('1play');
    await ev("__game.scene.toastMsg('Замах: держи {attack} и отпусти — получится тяжёлый удар.')");
    await page.waitForTimeout(500);
    await shot('2hint');
    await ev("(()=>{const p=__game.scene,v=__view();__loop.stop();const q=p.player;q.x=q.prevX=p.cam.x+v.w/2/p.cam.zoom;q.y=q.prevY=p.cam.y+10/p.cam.zoom;__game.render(1)})()");
    await shot('3hint-hero');
    await go('room=l_village&tx=8&ty=10&ab=all');
    await shot('4prompt');
    await ev('__loop.stop();__dev.drive([["up",1],["",2]])');
    await page.waitForFunction(() => !!__game.scene.modal, null, { timeout: 5000 }).catch(() => console.log(name, 'no dialog'));
    await ev('__loop.start()');
    await page.waitForTimeout(2500);
    await shot('5dialog');
    await go('room=c_roof&ab=all');
    await ev('__game.scene.openPause()');
    await page.waitForTimeout(900);
    await shot('6pause');
    await ev("__game.scene.modal.page='journal'");
    await page.waitForTimeout(500);
    await shot('7journal');
    await ev('__game.scene.modal=null');
    await ev('__game.scene.openMap()');
    await page.waitForTimeout(900);
    await shot('8map');
    await ev("(()=>{const p=__game.scene;p.save.amulets=['blade','quick','luck'];p.modal=null})()");
    await go('');
    await shot('9title');
    await ev("__game.scene.page='settings'").catch(() => {});
    await page.waitForTimeout(500);
    await shot('9title2');
  } catch (e) { console.log(name, 'FAILED', e.message); await shot('error'); }
  await ctx.close();
}
await browser.close();
