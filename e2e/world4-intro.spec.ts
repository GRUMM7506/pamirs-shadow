import { expect, test } from '@playwright/test';
import type { Game } from '../src/game/game';
import type { Title } from '../src/ui/title';
import type { Loop } from '../src/engine/loop';
import type { Play } from '../src/game/play';

type Win = Window & { __game: Game; __loop: Loop };
test('Повтор из меню не записывает слот и не выдаёт умения', async ({ page }) => {
  await page.goto('/?hd=1');
  await page.waitForFunction(() => (window as unknown as Win).__game?.scene?.id === 'Title');
  const result = await page.evaluate(() => {
    const { __game: g, __loop: l } = window as unknown as Win;
    l.stop();
    const title = g.scene as Title;
    const before = JSON.stringify(localStorage);
    title.mainPick('Вступление');
    for (let i = 0; i < 45; i++) g.update();
    const intro = g.scene?.id;
    for (let i = 0; i < 4450 && g.scene !== title; i++) {
      g.update();
      if (i % 83 === 0) g.render(1);
    }
    return [intro, g.scene === title, JSON.stringify(localStorage) === before];
  });
  expect(result).toEqual(['Prologue', true, true]);
});
test('Новая игра, пропуск касанием и продолжение', async ({ page }) => {
  // Bare localhost deliberately means restored Classic95, whose New Game does
  // not run the Expedition film. Test the full 4.0 contract in its own world.
  const slot = 'expedition4:pamir_shadow_slot_0';
  await page.addInitScript(() => {
    const key = 'expedition4:pamir_shadow_settings';
    if (localStorage.getItem(key) === null) localStorage.setItem(key, JSON.stringify({ keysAsked: true, fullscreen: false }));
  });
  const press = async (key: string) => {
    await page.keyboard.down(key);
    await page.evaluate(() => (window as unknown as Win).__game.update());
    await page.keyboard.up(key);
    await page.evaluate(() => (window as unknown as Win).__game.update());
  };
  const titlePage = () => page.evaluate(() => ((window as unknown as Win).__game.scene as Title).page);
  const selectedMain = () => page.evaluate(() => {
    const t = (window as unknown as Win).__game.scene as Title;
    return t.mainItems()[t.sel];
  });
  const stopAtTitle = async () => {
    await page.waitForFunction(() => (window as unknown as Win).__game?.scene?.id === 'Title');
    await page.evaluate(() => {
      const { __game: g, __loop: loop } = window as unknown as Win;
      loop.stop();
      for (let i = 0; i < 30; i++) g.update();
      g.render(1);
    });
    expect(await titlePage()).toBe('press');
    await press('Enter');
    expect(await titlePage()).toBe('main');
  };
  await page.goto('/?world=expedition&hd=1');
  await stopAtTitle();
  expect(await selectedMain()).toBe('Играть');
  await press('Enter');
  expect(await titlePage()).toBe('slots');
  await press('Enter');
  expect(await titlePage()).toBe('slot');
  expect(await page.evaluate(() => {
    const t = (window as unknown as Win).__game.scene as Title;
    return [t.slotSel, t.slotItems()[t.slotMenuSel]];
  })).toEqual([0, 'Новая игра']);
  await press('Enter');
  expect(await titlePage()).toBe('diff');
  await press('Enter');
  expect(await page.evaluate(() => {
    const g = (window as unknown as Win).__game;
    for (let i = 0; i < 120 && (g.scene?.id !== 'Prologue' || g.fading); i++) g.update();
    g.render(1); g.render(1);
    return [g.scene?.id, g.fading];
  })).toEqual(['Prologue', false]);
  const box = (await page.locator('#game').boundingBox())!;
  await page.touchscreen.tap(box.x + box.width * .88, box.y + box.height * .92);
  expect(await page.evaluate(() => {
    const g = (window as unknown as Win).__game;
    for (let i = 0; i < 120 && (g.scene?.id !== 'Play' || g.fading); i++) g.update();
    const p = g.scene as Play;
    return [p.id, p.def.id, p.player.cx, p.player.bottom, p.save.abilities, p.slot];
  })).toEqual(['Play', 'c_roof', 568, 384, [], 0]);
  const saved = await page.evaluate(key => localStorage.getItem(key), slot);
  expect(saved).not.toBeNull();
  await page.reload();
  await stopAtTitle();
  expect(await selectedMain()).toBe('Продолжить');
  await press('Enter');
  expect(await page.evaluate(() => {
    const g = (window as unknown as Win).__game;
    for (let i = 0; i < 120 && (g.scene?.id !== 'Play' || g.fading); i++) g.update();
    const p = g.scene as Play;
    return [p.id, p.def.id, p.save.abilities, p.slot];
  })).toEqual(['Play', 'c_roof', [], 0]);
  expect(await page.evaluate(key => localStorage.getItem(key), slot)).toBe(saved);
});
test.use({ hasTouch: true });

test('Экспедиция без аудиоустройства доходит до Крыш после оборванного вызова на 2590-м такте', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => {
    for (const name of ['AudioContext', 'webkitAudioContext']) {
      Object.defineProperty(window, name, { value: undefined, configurable: true });
    }
  });
  await page.goto('/?world=expedition&hd=2');
  await page.waitForFunction(() => (window as unknown as Win).__game?.scene?.id === 'Title');
  await page.evaluate(() => {
    const { __game: g, __loop: loop } = window as unknown as Win;
    loop.stop();
    const title = g.scene as Title;
    g.settings.keysAsked = true;
    title.slotSel = 0;
    title.slotPick('Новая игра');
  });
  await page.keyboard.down('Enter');
  await page.evaluate(() => (window as unknown as Win).__game.update());
  await page.keyboard.up('Enter');
  const result = await page.evaluate(() => {
    const g = (window as unknown as Win).__game;
    for (let i = 0; i < 60 && g.scene?.id !== 'Prologue'; i++) g.update();
    const scene = g.scene as unknown as { tick: number; id: string };
    if (scene.id !== 'Prologue') throw Error(scene.id);
    // The engine consumes a frame to clear the title fade before scene updates resume.
    for (let i = 0; g.fading && i < 60; i++) g.update();
    if (g.fading || scene.tick > 60) throw Error('Title fade did not finish');
    while (scene.tick < 2589 && g.scene?.id === 'Prologue') {
      const previous = scene.tick;
      g.update();
      if (scene.tick !== previous + 1)
        throw Error(['Film clock stalled', previous, scene.tick, g.scene?.id, g.fading].join(' '));
      if (scene.tick % 59 === 0) g.render(1);
    }
    const before = g.scene?.id;
    g.update();
    const p = g.scene as Play;
    return [before, p.id, p.def.id, p.player.cx, p.player.bottom, p.save.abilities, p.save.deaths];
  });
  expect(result).toEqual(['Prologue', 'Play', 'c_roof', 568, 384, [], 0]);
  expect(errors).toEqual([]);
});

test('Повтор в широком кадре с сокращённым движением и сменой языка', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1280, height: 540 });
  await page.goto('/?world=expedition&hd=2');
  await page.waitForFunction(() => (window as unknown as Win).__game?.scene?.id === 'Title');
  await page.evaluate(() => {
    const { __game: g, __loop: loop } = window as unknown as Win;
    loop.stop();
    (g.scene as Title).mainPick('Вступление');
    for (let i = 0; i < 60; i++) g.update();
  });
  for (const [frame, lang] of [
    [745, 'tg'],
    [1230, 'en'],
    [1580, 'ru'],
    [1800, 'en'],
    [2400, 'tg'],
    [2486, 'ru'],
    [2545, 'en'],
  ] as const) {
    await page.evaluate(
      ({ frame, lang }) => {
        const g = (window as unknown as Win).__game;
        g.settings.lang = lang;
        const scene = g.scene as unknown as { tick: number };
        for (let n = scene.tick; n < frame; n++) g.update();
        g.render(1);
        g.render(1);
      },
      { frame, lang },
    );
    await page.screenshot({ path: info.outputPath('wide-' + frame + '.png') });
  }
  await page.keyboard.down('Escape');
  expect(
    await page.evaluate(() => {
      const g = (window as unknown as Win).__game;
      g.update();
      return g.scene?.id;
    }),
  ).toBe('Title');
  await page.keyboard.up('Escape');
});

test('Экспедиция: титры остаются отдельно от пропуска на узком сенсорном экране', async ({ page }, info) => {
  await page.setViewportSize({ width: 667, height: 375 });
  await page.goto('/?world=expedition&hd=1');
  await page.waitForFunction(() => (window as unknown as Win).__game?.scene?.id === 'Title');
  await page.evaluate(() => {
    const { __game: g, __loop: loop } = window as unknown as Win;
    loop.stop();
    const title = g.scene as Title;
    g.settings.keysAsked = true;
    title.slotSel = 0;
    title.slotPick('Новая игра');
  });
  await page.keyboard.down('Enter');
  await page.evaluate(() => (window as unknown as Win).__game.update());
  await page.keyboard.up('Enter');
  await page.evaluate(() => {
    const g = (window as unknown as Win).__game;
    for (let i = 0; i < 80 && (g.scene?.id !== 'Prologue' || g.fading); i++) g.update();
    g.settings.lang = 'tg';
    const scene = g.scene as unknown as { tick: number; id: string };
    if (scene.id !== 'Prologue') throw Error(scene.id);
    while (scene.tick < 2400) g.update();
    g.render(1);
    g.render(1);
  });
  await page.screenshot({ path: info.outputPath('touch-tajik-caption.png') });
  const canvas = (await page.locator('#game').boundingBox())!;
  await page.touchscreen.tap(canvas.x + canvas.width * .52, canvas.y + canvas.height * .74);
  expect(await page.evaluate(() => {
    const g = (window as unknown as Win).__game;
    g.update();
    return g.scene?.id;
  })).toBe('Prologue');
  await page.touchscreen.tap(canvas.x + canvas.width * .88, canvas.y + canvas.height * .92);
  expect(await page.evaluate(() => {
    const g = (window as unknown as Win).__game;
    for (let i = 0; i < 60 && g.scene?.id !== 'Play'; i++) g.update();
    const p = g.scene as Play;
    return [p.id, p.def?.id, p.player?.cx, p.player?.bottom, p.save?.abilities];
  })).toEqual(['Play', 'c_roof', 568, 384, []]);
});

test('При обрыве связи искры затухают, не затрагивая управление и субтитры', async ({ page }) => {
  await page.goto('/?world=expedition&hd=1');
  await page.waitForFunction(() => (window as unknown as Win).__game?.scene?.id === 'Title');
  const frames = await page.evaluate(() => {
    const { __game: g, __loop: loop } = window as unknown as Win;
    loop.stop();
    (g.scene as Title).mainPick('Вступление');
    for (let i = 0; i < 80 && (g.scene?.id !== 'Prologue' || g.fading); i++) g.update();
    const scene = g.scene as unknown as { id: string; tick: number; still: boolean };
    if (scene.id !== 'Prologue') throw Error(scene.id);
    const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
    const c = canvas.getContext('2d')!;
    const read = () => c.getImageData(0, 0, canvas.width, canvas.height).data;
    return [2418, 2434, 2455, 2588].map(t => {
      while (scene.tick < t) g.update();
      scene.still = true;
      g.render(1);
      g.render(1);
      const reduced = read();
      scene.still = false;
      g.render(1);
      const animated = read();
      let count = 0, low = 0;
      for (let i = 0; i < animated.length; i += 4) {
        const delta = Math.abs(animated[i]! - reduced[i]!) + Math.abs(animated[i + 1]! - reduced[i + 1]!)
          + Math.abs(animated[i + 2]! - reduced[i + 2]!);
        if (delta < 12) continue;
        count++;
        if (Math.floor(i / 4 / canvas.width) > canvas.height * .66) low++;
      }
      return { count, low };
    });
  });
  expect(frames[0]).toEqual({ count: 0, low: 0 });
  expect(frames[1]!.count).toBeGreaterThan(8);
  expect(frames[2]!.count).toBeGreaterThan(8);
  expect(frames[3]).toEqual({ count: 0, low: 0 });
  expect(frames.every(f => f.low === 0)).toBe(true);
});

test('Душанбе: жилые окна не гаснут, отключается только линия 04', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?world=expedition&hd=1');
  await page.waitForFunction(() => (window as unknown as Win).__game?.scene?.id === 'Title');
  const result = await page.evaluate(() => {
    const { __game: g, __loop: loop } = window as unknown as Win;
    loop.stop();
    (g.scene as Title).mainPick('Вступление');
    for (let i = 0; i < 80 && (g.scene?.id !== 'Prologue' || g.fading); i++) g.update();
    const scene = g.scene as unknown as { tick: number; preview: Play | null };
    const at = (frame: number) => {
      while (scene.tick < frame) g.update();
      g.render(1);
      g.render(1);
    };
    // Static rain/camera; count visible warm pixels on the apartment façades.
    const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
    const ctx = canvas.getContext('2d')!;
    const windows = (frame: number) => {
      at(frame);
      const pixels = ctx.getImageData(0, Math.round(canvas.height * .55),
        canvas.width, Math.round(canvas.height * .13)).data;
      let lit = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        const r = pixels[i]!, g = pixels[i + 1]!, b = pixels[i + 2]!;
        if (r > 140 && r > g * 1.1 && g > b * 1.12) lit++;
      }
      return lit;
    };
    const before = windows(1460), after = windows(1666);
    const states = [2040, 2230, 2460].map(t => { at(t); return scene.preview?.cinematicLine; });
    return { before, after, states };
  });
  expect(result.before).toBeGreaterThan(100);
  expect(result.after).toBeGreaterThanOrEqual(result.before * .9);
  expect(result.states).toEqual(['call', 'linked', 'idle']);
});
