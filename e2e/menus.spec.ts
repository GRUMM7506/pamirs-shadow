import { expect, test, type Page } from '@playwright/test';

type W = { __dev: { state(): { scene: string; room: string; fading: boolean }; play(): unknown } };
const settled = (page: Page): Promise<unknown> =>
  page.waitForFunction(() => { const s = (window as unknown as W).__dev.state(); return s.scene === 'Play' && !s.fading; }, null, { timeout: 30000 });
const scene = (page: Page): Promise<string> => page.evaluate(() => (window as unknown as W).__dev.state().scene);

test('меню → новая игра → пауза → сохранение → продолжить', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForFunction(() => (window as unknown as { __dev?: unknown }).__dev);
  expect(await scene(page)).toBe('Title');
  // каждое нажатие ждёт, пока титул перейдёт на следующую страницу (под нагрузкой кадры приходят неровно)
  const tpage = (): Promise<string> => page.evaluate(() => (window as unknown as { __game: { scene: { page: string } } }).__game.scene.page);
  const titleReady = async () => {
    await expect.poll(() => page.evaluate(() => (window as unknown as { __game: { scene: { t: number } } }).__game.scene.t)).toBeGreaterThan(20);
  };
  await titleReady();
  // Enter, пока титул не перейдёт на нужную страницу: под нагрузкой нажатие может прийти между кадрами появления
  const enterTo = async (want: string): Promise<void> => {
    for (let i = 0; i < 10 && (await tpage()) !== want; i++) {
      await page.keyboard.press('Enter');
      await expect.poll(tpage, { timeout: 1500 }).toBe(want).catch(() => undefined);
    }
    expect(await tpage()).toBe(want);
  };
  const enterPlay = async () => {
    for (let i = 0; i < 10 && (await scene(page)) === 'Title'; i++) {
      await page.keyboard.press('Enter', { delay: 100 });
      await expect.poll(() => scene(page), { timeout: 2000 }).toBe('Play').catch(() => undefined);
    }
    // Fresh worlds start with the real prologue. Wait for the requested transition, then use its documented skip input.
    await page.waitForFunction(() => {
      const s = (window as unknown as W).__dev.state();
      return !s.fading && (s.scene === 'Play' || s.scene === 'Prologue');
    }, null, {timeout: 30000});
    if (await scene(page) === 'Prologue') await page.keyboard.press('Escape', {delay: 100});
    await settled(page);
  };
  await enterTo('main'); // «нажми любую кнопку»
  await enterTo('slots'); // «Играть»
  await enterTo('slot'); // слот 1
  await enterTo('diff'); // «Новая игра»
  await enterTo('keys'); // сложность: курсор стоит на «Нормальном»; дальше — «Как удобнее играть?»
  await enterPlay(); // набор клавиш: стрелки
  expect((await page.evaluate(() => (window as unknown as W).__dev.state())).room).toBe('c_roof');
  // слот записан
  expect(await page.evaluate(() => localStorage.getItem('pamir_shadow_slot_0'))).not.toBeNull();
  // пауза открывается и закрывается
  await settled(page);
  await page.waitForTimeout(200);
  const modal = (): Promise<boolean> => page.evaluate(() => !!((window as unknown as W).__dev.play() as { modal: unknown }).modal);
  await page.keyboard.press('Escape');
  await expect.poll(modal, { timeout: 5000 }).toBe(true);
  await page.waitForTimeout(200);
  await page.keyboard.press('Escape');
  await expect.poll(modal, { timeout: 5000 }).toBe(false);
  // перезагрузка → «Продолжить» ведёт в игру
  await page.reload();
  await page.waitForFunction(() => (window as unknown as { __dev?: unknown }).__dev);
  await titleReady();
  await enterTo('main');
  await enterPlay(); // «Продолжить»
  expect((await page.evaluate(() => (window as unknown as W).__dev.state())).room).toBe('c_roof');
  expect(errors).toEqual([]);
});

test('бой со стражами и концовка открываются без ошибок', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?play=1');
  await page.waitForFunction(() => (window as unknown as { __dev?: unknown }).__dev);
  await page.evaluate(() => (window as unknown as { __dev: { open(w: string): void } }).__dev.open('ending:true'));
  await page.waitForTimeout(500);
  expect(await scene(page)).toBe('Ending');
  await page.evaluate(() => (window as unknown as { __dev: { skip(n: number): void } }).__dev.skip(3000));
  await page.evaluate(() => (window as unknown as { __dev: { open(w: string): void } }).__dev.open('achievements'));
  await page.waitForTimeout(300);
  expect(await scene(page)).toBe('AchievementsScene');
  expect(errors).toEqual([]);
});

test('телефон: меню нажимаются пальцем, кнопки способностей — только когда найдены', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  type G = { __game: { scene: { page?: string; slotSel?: number; modal?: { page?: string; tab?: number } | null; save?: { abilities: string[] } } }; __touch: { buttons(): { id: string }[] } };
  const g = <T>(f: (w: G) => T): Promise<T> => page.evaluate(`(${f.toString()})(window)`) as Promise<T>;
  type TouchProbe = { __view(): {w:number;h:number;ox:number;oy:number;il:number;it:number;rot:boolean}; __game:{render(alpha:number):void}; __touch:{buttons():{id:string;x:number;y:number}[]} };
  const tap = async (vx: number, vy: number, world = false): Promise<void> => {
    const pt = await page.evaluate(({vx,vy,world})=>{
      const w = window as unknown as TouchProbe; w.__game.render(1);
      const v=w.__view(), r=document.querySelector('#game')!.getBoundingClientRect();
      const u=(vx+(world?0:v.ox))/v.w, k=(vy+(world?0:v.oy))/v.h;
      return v.rot?{x:r.right-r.width*k,y:r.top+r.height*u}:{x:r.left+r.width*u,y:r.top+r.height*k};
    },{vx,vy,world});
    await page.touchscreen.tap(pt.x,pt.y);
    await page.evaluate(()=>new Promise<void>(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  };
  const touchButton=async(id:string)=>{
    const pos=await page.evaluate(id=>{const w=window as unknown as TouchProbe;const b=w.__touch.buttons().find(b=>b.id===id)!;const v=w.__view();return {x:b.x+v.il,y:b.y+v.it};},id);
    await tap(pos.x,pos.y,true);
  };
  await page.goto('/');
  await page.waitForFunction(()=>{const s=(window as unknown as {__game?:{scene?:{id:string;t:number}}}).__game?.scene;return s?.id==='Title'&&s.t>30;},null,{timeout:60000});
  await tap(240, 60); // «нажми любую кнопку»
  await expect.poll(() => g((w) => w.__game.scene.page)).toBe('main');
  { const pt=await page.evaluate("(() => { const t=window.__game.scene; return t.mainPoint(t.mainItems().indexOf('Настройки')); })()") as {x:number;y:number}; await tap(pt.x,pt.y); }
  await expect.poll(() => g((w) => w.__game.scene.page)).toBe('settings');
  await touchButton('back'); // ‹ назад
  await expect.poll(() => g((w) => w.__game.scene.page)).toBe('main');
  { const pt=await page.evaluate("(() => { const t=window.__game.scene; return t.mainPoint(t.mainItems().indexOf('Играть')); })()") as {x:number;y:number}; await tap(pt.x,pt.y); }
  await expect.poll(() => g((w) => w.__game.scene.page)).toBe('slots');
  await tap(240, 110); // слот 2
  await expect.poll(() => g((w) => w.__game.scene.page)).toBe('slot');
  expect(await g((w) => w.__game.scene.slotSel)).toBe(1);

  await page.goto('/?room=v_camp');
  await page.waitForFunction(()=>{
    const w=window as unknown as {__touch?:unknown;__game?:{scene?:{id:string};fading?:boolean}};
    return !!w.__touch && w.__game?.scene?.id==='Play' && !w.__game.fading;
  },null,{timeout:60000});
  await tap(300, 150);
  const ids = await g((w) => w.__touch.buttons().map((b) => b.id));
  expect(ids).not.toContain('dash');
  expect(ids).not.toContain('light');
  await touchButton('pause'); // пауза
  await expect.poll(() => g((w) => w.__game.scene.modal?.page)).toBe('main');
  const pauseRow = (label:string) => page.evaluate(label=>{const m=(window as unknown as {__game:{scene:{modal:import('../src/ui/pause').PauseMenu}}}).__game.scene.modal;return m.mainRowY(m.items().indexOf(label))+5;},label);
  await tap(80, await pauseRow('Журнал'));
  await expect.poll(() => g((w) => w.__game.scene.modal?.page)).toBe('journal');
  await tap(329, 34); // вкладка «Стражи»
  await expect.poll(() => g((w) => w.__game.scene.modal?.tab)).toBe(3);
  await touchButton('back'); // назад
  await expect.poll(() => g((w) => w.__game.scene.modal?.page)).toBe('main');
  await tap(80, await pauseRow('Вернуться'));
  await expect.poll(() => g((w) => w.__game.scene.modal ?? null)).toBe(null);
  expect(errors).toEqual([]);
  await ctx.close();
});

test('магнитофон: открывается из меню, играет запись, у новичка лишнего в списке нет', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.waitForFunction(() => (window as unknown as { __dev?: unknown }).__dev);
  await page.evaluate(() => (window as unknown as { __dev: { open(w: string): void } }).__dev.open('title'));
  await page.waitForTimeout(400);
  await page.evaluate("__game.scene.mainPick('Магнитофон')");
  await expect.poll(() => scene(page)).toBe('TapeScene');
  await page.waitForTimeout(500); // первые кадры магнитофон нажатий не берёт
  // новая игра: только заставка и чайхана, о прочем магнитофон молчит
  expect(await page.evaluate('__game.scene.list.map((c) => c.id)')).toEqual(['title', 'chay']);
  // между нажатиями — пауза: два нажатия одной кнопки в соседних кадрах игра считает одним
  const key = async (k: string): Promise<void> => {
    await page.keyboard.press(k);
    await page.waitForTimeout(220);
  };
  await key('ArrowDown');
  await key('Enter');
  await expect.poll(() => page.evaluate('__game.scene.now')).toBe('chay');
  await page.waitForTimeout(600);
  await key('Enter');
  await expect.poll(() => page.evaluate('__game.scene.now')).toBe(null);
  // своя кассета: окно открывается и закрывается, без файла слушать нечего
  await key('ArrowDown');
  expect(await page.evaluate('__game.scene.sel')).toBe(2);
  await key('Enter');
  await expect.poll(() => page.evaluate('__game.scene.own')).toBe(true);
  await key('Escape');
  await expect.poll(() => page.evaluate('__game.scene.own')).toBe(false);
  await key('Escape');
  await expect.poll(() => scene(page), { timeout: 5000 }).toBe('Title');
  expect(errors).toEqual([]);
});

test('музыка боя не копит отыгравшие ноты: иначе через минуту звук рвётся', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.waitForFunction(() => (window as unknown as { __dev?: unknown }).__dev);
  await page.keyboard.press('Enter'); // звук включается по первому нажатию
  await page.waitForTimeout(500);
  await page.evaluate("__dev.music('boss1')");
  const notes = (): Promise<number> => page.evaluate('__dev.audio().notes') as Promise<number>;
  await page.waitForTimeout(3000);
  const early = await notes();
  await page.waitForTimeout(5000);
  const late = await notes();
  // за 8 секунд сыграно три сотни нот; в графе должны оставаться только звучащие
  expect(early).toBeGreaterThan(0);
  expect(late).toBeLessThan(110);
  expect(errors).toEqual([]);
});
