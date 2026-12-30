import { beginArchiveSlot, expectArchiveIsolation } from './fixtures/archive-slot';
import { expect, test } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';
import type { Play } from '../src/game/play';
import { SONG } from '../src/game/lore';

interface GameWindow {
  __dev: DevApi;
  __loop: Loop;
  __game: { render(alpha: number): void; scene: { id: string; variant?: string; text?: string[][] } };
}
test.use({ viewport: { width: 844, height: 390 } });
const titles = { duty: 'Выполненный долг', defer: 'Ещё одно «потом»', dawn: 'Рассвет' } as const;

for (const [index, outcome] of (['duty', 'defer', 'dawn'] as const).entries()) {
  test('Развязка: ' + titles[outcome], async ({ page }, info) => {
    await beginArchiveSlot(page, '/?world=archive169&room=h_throne&ab=dash,light,double,hook&hd=1');
    await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
    const before = await page.evaluate(({ index, ready, songs, capture }) => {
      const { __dev: d, __loop: loop, __game: game } = window as unknown as GameWindow;
      loop.stop();
      const p = d.play()!;
      d.tp('h_throne', 21, 14);
      p.save.flags.hisor_watch_kept = 1;
      if (index !== 0) {
        p.save.flags['sogd_public:open'] = 1;
        p.save.flags.lake_names_restored = 1;
      }
      // Первый вариант должен быть понятен даже без песен и необязательных разговоров.
      for (const id of ready ? songs : index === 0 ? [] : songs.slice(0, -1)) p.save.flags['song:' + id] = 1;
      const sceneFrame = () => {
        const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
        const ctx = canvas.getContext('2d')!;
        const draw = ctx.drawImage as (...args: unknown[]) => void;
        const villagers: HTMLCanvasElement[] = [];
        ctx.drawImage = ((source: CanvasImageSource, ...args: unknown[]) => {
          if (source instanceof HTMLCanvasElement && source.width === 44 && source.height === 40) villagers.push(source);
          draw.call(ctx, source, ...args);
        }) as typeof ctx.drawImage;
        try { game.render(1); } finally { delete (ctx as Partial<CanvasRenderingContext2D>).drawImage; }
        return { actors: new Set(villagers).size, image: capture ? canvas.toDataURL().split(',')[1] : undefined };
      };
      const shadow = p.ents.find((e) => 'bossId' in e && e.bossId === 'shadow') as unknown as { finish(p: Play): void };
      shadow.finish(p);
      const afterBattle = p.save.ending;
      d.drive([['', 40]]);
      if (capture) d.drive([['', 250]]); // титры победы не заслоняют обод на контрольном кадре
      const pending = sceneFrame();
      d.drive([['up', 1], ['', 11]]);
      const open = !!p.modal && 'confirming' in p.modal;
      const decision = capture ? sceneFrame() : undefined;
      const navigate = (n: number) => {
        for (let i = 0; i < n; i++) d.drive([['down', 1], ['', 3]]);
      };
      if (!ready) {
        navigate(2);
        d.drive([['confirm', 1], ['', 13], ['confirm', 1], ['', 12]]);
        const rejected = p.save.ending;
        d.drive([['up', 1], ['', 3], ['up', 1], ['', 3]]);
        if (rejected !== null) throw new Error('Рассвет без песни и свидетельств');
      }
      navigate(index);
      d.drive([['confirm', 1], ['', 12]]);
      const afterPreview = p.save.ending;
      d.drive([['back', 1], ['', 12]]);
      const afterBack = p.save.ending;
      d.drive([['confirm', 1], ['', 12], ['confirm', 1]]);
      const chosen = sceneFrame();
      d.drive([['', 179]]);
      loop.start();
      return { afterBattle, open, afterPreview, afterBack, id: p.save.ending, hatch: p.save.flags.h_hatch, pending, chosen, decision };
    }, { index, ready: outcome === 'dawn', songs: SONG.map((s) => s.id), capture: !!process.env.FINALE_REVIEW });
    for (const [key, shot] of Object.entries({ pending: before.pending, decision: before.decision, [outcome]: before.chosen })) {
      if (shot?.image) await writeFile(info.outputPath(key + '.png'), Buffer.from(shot.image, 'base64'));
    }
    expect(before.pending.actors).toBe(2);
    expect(before.chosen.actors).toBe(2);
    expect(before).toMatchObject({ afterBattle: null, open: true, afterPreview: null, afterBack: null, id: outcome, hatch: 1 });
    await page.waitForFunction(() => (window as unknown as GameWindow).__game.scene.id === 'Ending');
    const reading = await page.evaluate(() => {
      const { __game: { scene } } = window as unknown as GameWindow;
      const s = JSON.parse(localStorage.getItem('archive169:pamir_shadow_slot_0') ?? '{}');
      return { current: scene.variant, title: scene.text?.[0]?.join(' '), stored: s.ending, earned: s.flags['ending:' + s.ending], cleared: s.flags.cleared };
    });
    expect(reading).toEqual({ current: outcome, title: titles[outcome], stored: outcome, earned: 1, cleared: 1 });
    await expectArchiveIsolation(page);
  });
}

test('Ожидающий выбор переживает загрузку, но старый завершённый финал не переписывается', async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('archive169:pamir_shadow_slot_0')) {
      localStorage.setItem('archive169:pamir_shadow_slot_0', JSON.stringify({
        version: 3, room: 'h_gate', abilities: ['dash', 'pogo', 'wall', 'swim', 'light', 'double', 'hook'],
        flags: { 'boss:shadow': 1, hisor_watch_kept: 1, hisor_finale_ready: 1, h_hatch: 1 }, bosses: ['shadow'], ending: null,
      }));
    }
    localStorage.setItem('archive169:pamir_shadow_last', '0');
  });
  const resume = async () => {
    await page.goto('/?world=archive169&hd=1');
    await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
    return page.evaluate(() => {
      const { __dev: d, __loop: loop } = window as unknown as GameWindow;
      loop.stop();
      d.drive([['', 70], ['confirm', 1], ['', 30], ['confirm', 1], ['', 60]]);
      const p = d.play()!;
      d.tp('h_throne', 21, 14);
      d.drive([['up', 1], ['', 13]]);
      return { decision: !!p.modal && 'confirming' in p.modal, ending: p.save.ending };
    });
  };
  expect(await resume()).toEqual({ decision: true, ending: null });
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('archive169:pamir_shadow_slot_0')!);
    s.ending = 'true';
    s.flags = { 'boss:shadow': 1, h_hatch: 1, 'ending:true': 1, cleared: 1 };
    localStorage.setItem('archive169:pamir_shadow_slot_0', JSON.stringify(s));
  });
  expect(await resume()).toEqual({ decision: false, ending: 'true' });
});

test.describe('тач меню развязки', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 844, height: 390 } });
  test('пальцем можно выбрать другой вариант и подтвердить отдельным касанием', async ({ page }) => {
    await page.goto('/?world=archive169&room=h_throne&ab=light&hd=1');
    await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
    await page.evaluate(() => {
      const { __dev: d, __loop: loop } = window as unknown as GameWindow;
      loop.stop();
      const p = d.play()!;
      p.save.flags['boss:shadow'] = 1;
      p.save.flags.hisor_watch_kept = 1;
      d.tp('h_throne', 21, 14);
      d.drive([['up', 1], ['', 13]]);
      loop.start();
    });
    const size = (await page.locator('canvas').first().boundingBox())!;
    const scale = Math.min(size.width / 480, size.height / 270);
    const x = size.x + (size.width - 480 * scale) / 2 + 81 * scale;
    const y = (row: number) => size.y + (size.height - 270 * scale) / 2 + row * scale;
    await page.waitForTimeout(200);
    await page.touchscreen.tap(x, y(87));
    await page.waitForFunction(() => {
      const m = (window as unknown as GameWindow).__dev.play()?.modal as { selected?: number; confirming?: boolean } | null;
      return m?.selected === 1 && m.confirming;
    });
    expect(await page.evaluate(() => (window as unknown as GameWindow).__dev.play()?.save.ending)).toBeNull();
    await page.waitForTimeout(200);
    await page.touchscreen.tap(x, y(167));
    await page.waitForFunction(() => (window as unknown as GameWindow).__game.scene.id === 'Ending');
    expect(await page.evaluate(() => (window as unknown as GameWindow).__game.scene.variant)).toBe('defer');
  });
});
