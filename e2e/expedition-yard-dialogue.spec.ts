import { expect, test } from '@playwright/test';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Loop } from '../src/engine/loop';
import type { DialogModal } from '../src/ui/dialog';

type W = Window & { __game: Game; __loop: Loop };
test.use({ serviceWorkers: 'block', viewport: { width: 667, height: 375 }, hasTouch: true, isMobile: true });
test('Tajik witness text and both speaker plates in the actual viewport', async ({page}, info) => {
  await page.addInitScript(() => localStorage.setItem('expedition4:pamir_shadow_settings', JSON.stringify({lang:'tg'})));
  await page.goto('/?world=expedition&room=r_threshold_yard&ab=dash,pogo,swim&hd=1');
  await page.waitForFunction(() => !!(window as unknown as W).__loop);
  // Isolated visual fixture; the separate courtyard journey tests the real pedal and entry.
  await page.evaluate(() => {
    const {__game:g,__loop:loop}=window as unknown as W; loop.stop();
    const p=g.scene as Play;
    Object.assign(p.save.flags,{'boss:nahang':1,r_threshold_lifted:1});
    p.loadRoom('r_threshold_yard',{x:69.1*16-p.player.body.w/2,y:28*16-p.player.body.h});
    for(let i=0;i<18;i++)g.update();
  });
  const down=async(key:string,n:number)=>{
    await page.keyboard.down(key);
    try {
      await page.evaluate(n=>{const g=(window as unknown as W).__game;for(let i=0;i<n;i++)g.update();},n);
    } finally {
      await page.keyboard.up(key);
      await page.evaluate(()=>{const g=(window as unknown as W).__game;g.update();});
    }
  };
  await down('ArrowUp',3);
  const take=()=>page.evaluate(()=>{
    const g=(window as unknown as W).__game;
    for(let i=0;i<210;i++) g.update();
    g.render(1);
    const p=g.scene as Play;
    const m=p.modal as DialogModal;
    return {lang:p.game.settings.lang,i:m.i,name:m.script[m.i]?.speakerName,lines:m.lines[m.i]?.length,witnessed:p.save.flags.r_threshold_witnessed};
  });
  expect(await take()).toMatchObject({lang:'tg',i:0,name:'Посбон'});
  await page.screenshot({path:info.outputPath('tajik-keeper-667x375.png')});
  await down('Enter',2); await take();
  await down('Enter',2);
  const courier = await take();
  expect(courier).toMatchObject({ lang: 'tg', i: 2, name: 'Паёмрасон' });
  expect(courier.witnessed).toBeUndefined();
  await page.screenshot({path:info.outputPath('tajik-courier-667x375.png')});
});
