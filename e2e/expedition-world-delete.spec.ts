/** Actual mobile canvas taps from the title; only disposable synthetic saves. */
import { expect, test, type Page } from '@playwright/test';
import type { Game } from '../src/game/game';
import type { Title } from '../src/ui/title';
import type { Lang } from '../src/game/settings';
import type { TapItem } from '../src/ui/taps';
import { auditTouches, type FannWindow } from './fann-input';
import { installLiveTaps } from './fixtures/preview-source-observers';

const world = 'expedition4:';
const slot = (i: number, prefix = world) => prefix + 'pamir_shadow_slot_' + i;
const trail = (i: number, prefix = world) => prefix + 'pamir_shadow_trail_' + i;
type WindowProbe = Window & { __game: Game; __view(): { w: number; h: number; ox: number; oy: number; rot: boolean };
  __pamirE2ELiveTaps?: {
    tapItems(): readonly TapItem[];
    hitTap(x:number,y:number): TapItem|undefined;
    tapPlan(hit:TapItem,x:number): string[];
  };
};

const readTitle = (page: Page) => page.evaluate(() => {
  const g = (window as unknown as WindowProbe).__game;
  const title = g.scene as Title;
  return {
    screen: title.page, slot: title.slotSel, action: title.slotMenuSel, msg: title.msg,
    label: title.id === 'Title' ? title.slotItemLabel('Стереть') : '',
    actions: title.id === 'Title' ? title.slotItems() : [],
    menu: title.id === 'Title' ? title.mainItems() : [],
    lang: g.settings.lang,
  };
});

async function tapMenu(page: Page, x: number, y: number, confirmation?: 'cancel'|'delete'): Promise<void> {
  // TouchControls intentionally ignores a new menu tap while the previous
  // tapPlan is in its queue. Wait for actual game-input readiness, not a
  // number of browser animation frames (a slow CI render can skip updates).
  await page.waitForFunction(() => {
    const inp=(window as unknown as WindowProbe).__game.input;
    return inp.queue.length===0 && inp.cur===0 && inp.touchMask===0;
  });
  if(confirmation)await installLiveTaps(page);
  const sample = await page.evaluate(({ x, y, confirmation }) => {
    const w = window as unknown as WindowProbe, g=w.__game;
    // beginTapFrame promotes the previous render's registry to last; two
    // renders are required after a page transition, before a new real tap.
    g.render(1);g.render(1);
    const v = w.__view();
    const r = document.querySelector('canvas#game')!.getBoundingClientRect();
    const gx=x+v.ox,gy=y+v.oy,u=gx/v.w,k=gy/v.h;
    const point=v.rot ? { x: r.right - r.width * k, y: r.top + r.height * u }
      : { x: r.left + r.width * u, y: r.top + r.height * k };
    let witness=null;
    if(confirmation){
      const live=w.__pamirE2ELiveTaps!;
      const hit=live.hitTap(gx,gy), rows=live.tapItems().filter(r=>r.ax===240).sort((a,b)=>a.ay-b.ay);
      witness={screen:(g.scene as Title).page,action:(g.scene as Title).slotMenuSel,
        rows:rows.map(r=>({y:r.ay,top:r.y0,bottom:r.y1,selected:r.sel})),
        clicked:hit?.ay??null,selected:hit?.sel??null,plan:hit?live.tapPlan(hit,gx):[]};
    }
    return {point,frame:g.input.frame,queue:g.input.queue.length,cur:g.input.cur,touchMask:g.input.touchMask,witness,
      before:(window as unknown as FannWindow).__fannTouchAudit};
  }, { x, y, confirmation:confirmation??null });
  expect(sample).toMatchObject({queue:0,cur:0,touchMask:0});
  if(confirmation){
    expect(sample.witness).toEqual({screen:'confirm',action:1,
      rows:[{y:131,top:106,bottom:156,selected:true},{y:196,top:171,bottom:221,selected:false}],
      clicked:confirmation==='cancel'?131:196,
      selected:confirmation==='cancel',plan:confirmation==='cancel'?['confirm']:['down','confirm']});
    console.log('actual confirmation hit',confirmation,JSON.stringify(sample.witness));
  }
  await page.touchscreen.tap(sample.point.x, sample.point.y);
  await page.waitForFunction(frame=>{
    const inp=(window as unknown as WindowProbe).__game.input;
    return inp.frame>frame && inp.queue.length===0 && inp.cur===0 && inp.touchMask===0;
  },sample.frame);
  await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve())))));
  const after=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
  expect(after.synthetic).toBe(0);expect(after.keyboard).toBe(0);
  expect(after.trusted.pointerdown??0).toBeGreaterThan(sample.before.trusted.pointerdown??0);
  expect(after.trusted.pointerup??0).toBeGreaterThan(sample.before.trusted.pointerup??0);
}

async function openSlotList(page: Page, hasContinue: boolean): Promise<void> {
  await page.waitForFunction(() => {
    const g = (window as unknown as WindowProbe).__game;
    return g?.scene?.id === 'Title' && (g.scene as Title).t > 30;
  });
  await tapMenu(page, 240, 187);
  await expect.poll(() => readTitle(page)).toMatchObject({ screen: 'main' });
  expect((await readTitle(page)).menu.includes('Продолжить')).toBe(hasContinue);
  const point = await page.evaluate(() => {
    const title = (window as unknown as WindowProbe).__game.scene as Title;
    return title.mainPoint(title.mainItems().indexOf('Играть'));
  });
  await tapMenu(page, point.x, point.y);
  await expect.poll(() => readTitle(page)).toMatchObject({ screen: 'slots' });
}

const labels = {
  ru: { delete: 'Удалить мир', success: 'Мир удалён.' },
  tg: { delete: 'Ҷаҳонро пок кардан', success: 'Ҷаҳон пок шуд.' },
  en: { delete: 'Delete world', success: 'World deleted.' },
} as const;
for (const lang of ['ru', 'tg', 'en'] satisfies Lang[]) {
  test.describe('Expedition phone delete · ' + lang, () => {
    const viewport = lang === 'tg' ? { width: 412, height: 915 } : { width: 915, height: 412 };
    test.use({ viewport, isMobile: true, hasTouch: true, deviceScaleFactor: 2, serviceWorkers: 'block' });
    test('cancel is safe, delete affects only the selected world, and slot stays empty after reload', async ({ page }, info) => {
      const save = (coins: number) => JSON.stringify({ version: 3, room: 'c_roof', saveId: 'c_roof', coins, visited: ['c_roof'], flags: {} });
      const fs = {
        [slot(0)]: save(90), [trail(0)]: 'first ghost',
        [slot(1)]: save(123), [trail(1)]: 'second ghost',
        [slot(2)]: save(15), [trail(2)]: 'third ghost',
        [slot(1, '')]: save(55), [trail(1, '')]: 'classic ghost',
        [slot(1, 'atlas4:')]: save(30), [trail(1, 'atlas4:')]: 'atlas ghost',
        [world + 'pamir_shadow_settings']: JSON.stringify({ lang, music: 0, sfx: 0, keysAsked: true, shake: false, vibrate: false }),
        [world + 'pamir_shadow_last']: '1',
      };
      await auditTouches(page);
      await page.addInitScript(fs => {
        if (localStorage.getItem('qa:phone-delete')) return;
        for (const [key, value] of Object.entries(fs)) localStorage.setItem(key, value);
        localStorage.setItem('qa:phone-delete', '1');
      }, fs);
      const tracked = () => page.evaluate(keys => Object.fromEntries(keys.map(k => [k, localStorage.getItem(k)])), Object.keys(fs));
      await page.goto('/?world=expedition&hd=1');
      await openSlotList(page, true);
      const untouched = await tracked();
      expect(untouched).toEqual(fs);
      await tapMenu(page, 240, 116);
      await expect.poll(() => readTitle(page)).toMatchObject({ screen: 'slot', slot: 1, label: labels[lang].delete, lang });
      await info.attach('slot-actions-' + lang, { body: await page.screenshot(), contentType: 'image/png' });
      await tapMenu(page, 240, 131); // large center of “Delete world” on the slot action screen
      await expect.poll(() => readTitle(page)).toMatchObject({ screen: 'confirm', slot: 1, action: 1 });
      await info.attach('slot-confirm-' + lang, { body: await page.screenshot(), contentType: 'image/png' });
      expect(await tracked()).toEqual(untouched);
      await tapMenu(page, 240, 131, 'cancel'); // repeat at the very same location: Cancel, not Delete
      await expect.poll(() => readTitle(page)).toMatchObject({ screen: 'slots', slot: 1 });
      expect(await tracked()).toEqual(untouched);

      await tapMenu(page, 240, 116);
      await expect.poll(() => readTitle(page)).toMatchObject({ screen: 'slot', slot: 1 });
      await tapMenu(page, 240, 131);
      await expect.poll(() => readTitle(page)).toMatchObject({ screen: 'confirm', slot: 1 });
      await tapMenu(page, 240, 196, 'delete'); // intentionally choose the separate destructive button
      await expect.poll(() => readTitle(page)).toMatchObject({ screen: 'slots', slot: 1, msg: labels[lang].success });
      const deleted = { ...untouched, [slot(1)]: null, [trail(1)]: null };
      expect(await tracked()).toEqual(deleted);

      await page.reload();
      await openSlotList(page, false);
      await tapMenu(page, 240, 116);
      await expect.poll(() => readTitle(page)).toMatchObject({ screen: 'slot', slot: 1, actions: ['Новая игра', 'Назад'] });
      expect(await tracked()).toEqual(deleted);
      await tapMenu(page, 240, 105);
      await expect.poll(() => readTitle(page)).toMatchObject({ screen: 'diff', slot: 1 });
      expect(await tracked()).toEqual(deleted); // selecting New Game still waits for difficulty confirmation

      await page.reload();
      await openSlotList(page, false);
      await tapMenu(page, 100, 116);
      await expect.poll(() => readTitle(page)).toMatchObject({ screen: 'slot', slot: 0, actions: ['Играть', 'Стереть', 'Назад'] });
      expect(await tracked()).toEqual(deleted);
    });
  });
}
