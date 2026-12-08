import { expect, test } from '@playwright/test';

/** Вылез из ямы в верхнюю комнату — встаёт на край у проёма, а не падает обратно. */
type Frame = { room: string; x: number; y: number; vy: number };
type Dev = {
  tp(id: string, tx?: number, ty?: number): void;
  play(): { player: { facing: number; body: { vy: number; vx: number } } } | null;
  drive(steps: [string, number][]): Frame[];
};

for (const [facing, keys, ledgeTx] of [
  [1, '', 17],
  [-1, '', 12],
  [1, 'left', 12],
] as const) {
  test(`выход из ямы вверх: ${keys || (facing > 0 ? 'смотрит вправо' : 'смотрит влево')} → край ${ledgeTx}`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/?play=1');
    await page.waitForFunction(() => (window as unknown as { __dev?: unknown }).__dev);
    const frames = await page.evaluate(
      ([f, k]) => {
        const dev = (window as unknown as { __dev: Dev }).__dev;
        // Базар → Рынок: проём в полу рынка — столбцы 13–16
        dev.tp('c_bazaar', 14, 2);
        const p = dev.play()!;
        p.player.facing = f as number;
        p.player.body.vx = 0;
        p.player.body.vy = -7;
        return dev.drive([[k as string, 4], ['', 36]]);
      },
      [facing, keys] as const,
    );
    const up = frames.findIndex((f) => f.room === 'c_market');
    expect(up, 'дошёл до верхней комнаты').toBeGreaterThan(-1);
    // через 20 кадров — стоит на краю пола у проёма (дольше ждать нельзя: по рынку ходят враги)
    const last = frames[up + 20]!;
    expect(frames.slice(up).every((f) => f.room === 'c_market')).toBe(true);
    expect(Math.floor((last.x + 5) / 16)).toBe(ledgeTx);
    // стоит (в покое скорость скачет 0 / 0.4 — это прижим к полу)
    for (const f of frames.slice(up + 10, up + 21)) expect(f.y).toBe(15 * 16 - 20);
    expect(errors).toEqual([]);
  });
}

