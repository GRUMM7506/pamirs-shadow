import { expect, test } from '@playwright/test';

/**
 * Прохождение по сюжету одним сохранением: с новой игры бот берёт все способности у святилищ
 * по порядку и побеждает всех стражей с тем, что у него есть к этому моменту; финал — титры.
 * Переходы между комнатами проверяет валидатор мира (`npm run validate`), здесь — телепорт.
 */
type Step = { step: string; ok: boolean; attempts: number; seconds: number; hpLeft: number; note: string };

test('сюжет целиком: 7 святилищ, 7 стражей, титры', async ({ page }) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?play=1');
  await page.waitForFunction(() => (window as unknown as { __dev?: unknown }).__dev);
  const steps = await page.evaluate(() => (window as unknown as { __dev: { story(s?: number): Promise<Step[]> } }).__dev.story(0));
  for (const s of steps) console.log(`${s.ok ? '✓' : '✗'} ${s.step} — попыток ${s.attempts}, ${s.seconds} с ${s.note}`);
  for (const s of steps) expect(s.ok, s.step).toBe(true);
  expect(steps.filter((s) => s.step.startsWith('святилище'))).toHaveLength(7);
  expect(steps.filter((s) => s.step.startsWith('страж'))).toHaveLength(7);
  // Бот берёт каждого стража в 75–100 % боёв (замер: npx tsx tools/winrate.ts), исход зависит от случайности атак.
  // Порог — защита от поломки баланса или бота, а не от невезения: семь поражений подряд — уже не случайность.
  for (const s of steps) expect(s.attempts, s.step).toBeLessThanOrEqual(7);
  expect(steps.at(-1)!.step).toBe('титры');
  expect(errors).toEqual([]);
});
