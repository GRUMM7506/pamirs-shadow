/* eslint-disable */
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
const dir = process.argv[2];
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const PHONES0 = { s26: [832, 384, 2.8125], iphone: [844, 390, 3], small: [667, 375, 2], portrait: [384, 832, 2.8125] };
const PHONES = { s26: PHONES0.s26 };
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
  const emit = (n, b) => { const t = b.toString('base64'); for (let i = 0; i < t.length; i += 6000) console.log('IMG ' + n + ' ' + t.slice(i, i + 6000)); };
  const shot = async (n) => {
    emit(`${name}-${n}`, await page.screenshot({ type: 'jpeg', quality: 72, scale: 'css' }));
    // кусок в настоящих пикселях экрана — видно чёткость
    if (name === 's26' && /^(1|3|5)/.test(n)) emit(`${name}-${n}-crop`, await page.screenshot({ type: 'png', clip: n[0] === '5' ? { x: 80, y: 0, width: 300, height: 120 } : { x: 300, y: n[0] === '3' ? 0 : 150, width: 220, height: 140 } }));
  };
  const ev = (s) => page.evaluate(s);
  try {
    await go('room=c_antenna&ab=dash,light');
    console.log(name, await ev('JSON.stringify({z:__game.scene.cam.zoom,v:__view(),c:[game.width,game.height,game.style.width,game.style.height,game.style.imageRendering]})'));
    await shot('1play');
    await ev("__game.scene.toastMsg('Замах: держи {attack} и отпусти — получится тяжёлый удар.')");
    await page.waitForTimeout(500);
    await shot('2hint');
    await ev("(()=>{const p=__game.scene,v=__view();__loop.stop();const q=p.player;q.body.x=q.prevX=p.cam.x+v.w/2/p.cam.zoom;q.body.y=q.prevY=p.cam.y+10/p.cam.zoom;__game.render(1)})()");
    if (name === 's26') {
      const st = await ev("(()=>{const p=__game.scene;const c=document.createElement('canvas');c.width=1100;c.height=300;c.getContext('2d').drawImage(document.getElementById('game'),620,0,1100,300,0,0,1100,300);return {u:c.toDataURL('image/png').split(',')[1],x:p.player.x,y:p.player.y,cx:p.cam.x,cy:p.cam.y,st:p.player.state,m:!!p.modal}})()");
      emit('s26-hero-raw', Buffer.from(st.u, 'base64')); delete st.u; console.log('s26 state', JSON.stringify(st));
    }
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
    const pt = await ev("(()=>{const t=__game.scene,i=t.mainItems().indexOf('Настройки'),q=t.mainPoint(i),v=__view();return {x:(q.x+v.ox)/v.w,y:(q.y+v.oy)/v.h,rot:v.rot}})()");
    await page.touchscreen.tap(pt.rot ? width * (1 - pt.y) : width * pt.x, pt.rot ? height * pt.x : height * pt.y);
    await page.waitForTimeout(700);
    await shot('9title2');
  } catch (e) { console.log(name, 'FAILED', e.message); await shot('error'); }
  await ctx.close();
}
await browser.close();
