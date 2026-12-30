import { expect, test, type Page } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Lamp } from '../src/game/entities/mech';
import type { Shrine } from '../src/game/entities/items';
import type { SkinsScene } from '../src/ui/skins';
import type { TouchControls } from '../src/ui/touch';

interface Runtime { __dev: DevApi; __loop: Loop; __game: Game; __touch: TouchControls }
test.use({ serviceWorkers: 'block' });

async function start(page: Page, unlocked = true, room = 'c_market', world: 'classic' | 'archive169' = 'classic'): Promise<void> {
  await page.addInitScript(({ unlocked, world }) => {
    const key = world === 'archive169' ? 'archive169:' : '';
    localStorage.setItem(key + 'pamir_shadow_ach', JSON.stringify(unlocked ? ['allstars'] : []));
    localStorage.setItem(key + 'pamir_shadow_skin', 'star');
    localStorage.setItem(key + 'pamir_shadow_settings', JSON.stringify({ quality: 1, fullscreen: false }));
  }, { unlocked, world });
  await page.goto(`/?world=${world}&room=${room}&hd=1&water=canvas`);
  await page.waitForFunction(() => !!(window as unknown as Runtime).__dev?.play());
  await page.evaluate(() => (window as unknown as Runtime).__loop.stop());
}

test('звёздный скрыт до открытия: сохранённый id не даёт ни облик, ни пассивки', async ({ page }) => {
  await start(page, false);
  const before = await page.evaluate(() => {
    const { __dev: d, __touch: touch } = window as unknown as Runtime;
    const p = d.play()!;
    p.light = 0;
    d.drive([['', 300]]);
    return { star: p.perk('starjump'), lit: p.lighting, light: p.light, lightButton: touch.buttons().some((b) => b.id === 'light') };
  });
  expect(before).toEqual({ star: false, lit: false, light: 0, lightButton: false });
  await page.evaluate(() => (window as unknown as Runtime).__dev.open('skins'));
  await page.waitForFunction(() => ((window as unknown as Runtime).__game.scene as SkinsScene).id === 'SkinsScene');
  const ids = await page.evaluate(() => ((window as unknown as Runtime).__game.scene as SkinsScene).list.map((s) => s.id));
  expect(ids).not.toContain('star');
});

test('звёздный восстанавливает свет с нуля, будит лампы до святилища и сохраняет получение способности', async ({ page }) => {
  await start(page);
  const result = await page.evaluate(() => {
    const { __dev: d } = window as unknown as Runtime;
    const p = d.play()!;
    p.light = 0;
    d.drive([['', 300]]);
    const recovered = { light: p.light, lit: p.lighting, learned: p.has('light') };
    // Удержание и отпускание кнопки не выключают пассивный чароғ и не расходуют заряд.
    d.drive([['light', 60], ['', 60]]);
    const afterInput = { light: p.light, lit: p.lighting, hint: p.toast?.text ?? '' };
    p.light = p.save.lightMax;
    d.drive([['', 60]]);
    const capped = p.light;
    d.tp('r_well', 24, 13);
    const lamp = p.ents.find((e) => 'flag' in e && e.flag === 'well' && 'lit' in e) as Lamp;
    if (!lamp) throw new Error('Нет светильника колодца');
    d.drive([['', 60]]);
    const lampLit = lamp.lit;
    d.tp('r_shrine', 20, 10);
    const shrine = p.ents.find((e) => 'ability' in e && e.ability === 'light') as Shrine;
    if (!shrine) throw new Error('Нет святилища чароға');
    const shrineVisible = !shrine.taken;
    p.player.place(shrine.x, shrine.y);
    d.drive([['', 1]]);
    const learned = p.has('light');
    p.die();
    const deadLight = p.light;
    d.drive([['', 20]]);
    return { recovered, afterInput, capped, max: p.save.lightMax, lampLit, shrineVisible, learned, deadLit: p.lighting, deadRecovery: p.light - deadLight };
  });
  expect(result.recovered.learned).toBe(false);
  expect(result.recovered.lit).toBe(true);
  expect(result.recovered.light).toBeCloseTo(1, 6);
  expect(result.afterInput.light).toBeCloseTo(1.4, 6);
  expect(result.afterInput.lit).toBe(true);
  expect(result.afterInput.hint).not.toContain('Свет ещё впереди');
  expect(result.capped).toBe(result.max);
  expect(result.lampLit).toBe(true);
  expect(result.shrineVisible).toBe(true);
  expect(result.learned).toBe(true);
  expect(result.deadLit).toBe(false);
  expect(result.deadRecovery).toBe(0);
});

test('постоянный звёздный чароғ не блокирует повторное направление света в пробном затворе', async ({ page }) => {
  await start(page, true, 'h_seal_test', 'archive169');
  const result = await page.evaluate(() => {
    const { __dev: d } = window as unknown as Runtime;
    const p = d.play()!;
    d.tp('h_seal_test', 20, 14);
    d.drive([['light', 60]]);
    const before = !!p.save.flags.hisor_trace_read;
    d.drive([['up+light', 1], ['light', 100]]);
    const demonstrated = !!p.save.flags.hisor_pressure_seen;
    const held = !!p.save.flags.hisor_trace_read;
    // Кнопка отпущена, но ореол всё время светит и завершает чтение борозды.
    const frames = d.drive([['', 55]]);
    return { before, demonstrated, held, read: !!p.save.flags.hisor_trace_read, litThroughout: frames.every((f) => f.lit), learned: p.has('light') };
  });
  expect(result).toEqual({ before: false, demonstrated: true, held: false, read: true, litThroughout: true, learned: false });
});

test('звёздный читает меловые метки ореолом, поворачивает зеркало и направляет луч на две насечки', async ({ page }) => {
  await start(page, true, 'k_trail_marks', 'archive169');
  const result = await page.evaluate(() => {
    const { __dev: d, __touch: touch } = window as unknown as Runtime;
    const p = d.play()!;
    p.save.flags['q:fann_trail'] = 1;
    const step = (keys: string, frames = 1) => d.drive([[keys, frames]]);
    d.tp('k_trail_marks', 19, 14);
    step('', 25);
    const chalk = !!p.save.flags.k_trail_chalk;
    d.tp('k_trail_fault', 12, 14);
    step('', 25);
    const surveyedOnly = !p.save.flags.k_trail_rim;
    for (let n = 0; n < 90 && p.player.cx < 283; n++) step('right');
    step('', 7);
    const rim = !!p.save.flags.k_trail_rim;
    d.tp('k_trail_mirror', 19, 14);
    step('', 10);
    step('light+up');
    const roof = p.toast?.text;
    step('', 3);
    step('up');
    const rotationHint = p.toast?.text;
    step('', 3);
    step('light+up');
    const one = p.toast?.text;
    step('', 3);
    step('up');
    const needsCheck = !p.save.flags.k_trail_aligned;
    step('', 3);
    step('light+up');
    const aligned = !!p.save.flags.k_trail_aligned;
    const remainsLit = step('', 3).every((frame) => frame.lit);
    d.tp('k_trail_rope', 20, 2);
    step('', 1);
    step('up');
    return { chalk, surveyedOnly, rim, roof, rotationHint, one, needsCheck, aligned, remainsLit, rope: !!p.save.flags.k_trail_rope, learned: p.has('light'), lightButton: touch.buttons().some((b) => b.id === 'light') };
  });
  expect(result).toEqual({
    chalk: true, surveyedOnly: true, rim: true, roof: expect.stringContaining('мокрый свод'),
    rotationHint: expect.stringContaining('чтобы проверить луч'), one: expect.stringContaining('одинарной насечке'),
    needsCheck: true, aligned: true, remainsLit: true, rope: true, learned: false, lightButton: true,
  });
});
