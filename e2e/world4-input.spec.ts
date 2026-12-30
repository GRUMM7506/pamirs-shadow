import { touchPoints } from './touch-points';
import { expect, test } from "@playwright/test";
import type { Game } from "../src/game/game";
import type { Loop } from "../src/engine/loop";
import type { DevApi } from "../src/dev";
type W = Window & { __dev: DevApi; __game: Game; __loop: Loop };
test.use({ viewport: { width: 960, height: 540 }, hasTouch: true });
test("Водомер · мультитач без подмены кнопок", async ({ page }) => {
  await page.goto("/?world=archive169&room=k_sill_01&tx=6&ty=14&ab=double,dash&hd=1");
  await page.waitForFunction(() => !!(window as unknown as W).__dev?.play());
  const start = await page.evaluate(() => {
    const { __game: g, __loop: l, __dev: d } = window as unknown as W;
    l.stop();
    for (let i = 0; i < 50; i++) g.update();
    return {
      x: d.play()!.player.cx,
      hp: d.play()!.hp,
    };
  });
  const client = await page.context().newCDPSession(page);
  const touch = (
    type: "touchStart" | "touchMove" | "touchEnd",
    ...pts: number[][]
  ) =>
    client.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: pts.map(([x, y], id) => ({ x, y, id: id + 1 })),
    });
  const step = (n: number) =>
    page.evaluate((n) => {
      const { __game: g, __dev: d } = window as unknown as W;
      for (let i = 0; i < n; i++) g.update();
      const p = d.play()!,
        z = p.player;
      return [z.cx, z.bottom, p.hp, g.input.device, z.state] as const;
    }, n);
  const right = [162, 436];
  const { jump, dash } = await touchPoints(page, ['jump', 'dash'] as const);
  await touch("touchStart", [102, 436]);
  await touch("touchMove", right);
  const lead = await step(18);
  await touch("touchStart", right, jump);
  await step(32);
  await touch("touchEnd");
  await touch("touchStart", [102, 436]);
  await touch("touchMove", right);
  await step(1);
  await touch("touchStart", right, jump);
  await step(32);
  await touch("touchMove", right, dash);
  await page.evaluate(
    () =>
      new Promise<void>((r) =>
        requestAnimationFrame(() => requestAnimationFrame(() => r())),
      ),
  );
  await step(25);
  await touch("touchEnd");
  const end = await step(45);
  console.log({ start, lead, end });
  expect(end[0]).toBeGreaterThanOrEqual(373);
  expect(end.slice(1, 4)).toEqual([208, start.hp, "touch"]);
});
test("Телебашня · авторский подъём к Варзобу с рывком после Змея", async ({
  page,
}) => {
  // The authored stair here has its middle tread at x12–15/f9; public Classic has x22–26/f9.
  await page.goto("/?world=archive169&room=c_antenna&tx=24&ty=14&ab=dash&hd=1");
  await page.waitForFunction(() => !!(window as unknown as W).__dev?.play());
  const result = await page.evaluate(() => {
    const { __loop: l, __dev: d } = window as unknown as W;
    l.stop();
    const p = d.play()!,
      z = p.player,
      hp = p.hp;
    p.save.flags["boss:serpent"] = 1;
    const step = (k: string, n: number) => d.drive([[k, n]]);
    const at = (x: number) => {
      for (let i = 0; i < 120 && Math.abs(z.cx - x) > 2; i++)
        step(z.cx < x ? "right" : "left", 1);
      step("", 9);
    };
    step("", 30);
    at(392);
    step("jump", 42);
    step("", 10);
    const heights = [z.bottom];
    step("left", 5);
    step("left+jump", 27);
    step("left+jump+dash", 1);
    step("left+jump", 15);
    step("", 22);
    heights.push(z.bottom);
    at(242);
    step("right+jump", 25);
    step("right+jump+dash", 1);
    step("right+jump", 19);
    step("", 26);
    heights.push(z.bottom);
    at(334);
    step("left+jump", 21);
    step("", 26);
    heights.push(z.bottom);
    at(244);
    step("jump", 20);
    step("", 26);
    return [heights, p.def.id, p.hp - hp];
  });
  expect(result).toEqual([[192, 144, 96, 48], "v_foot", 0]);
});

test("Водомер · клавиатура и отпускание перед вторым импульсом", async ({
  page,
}) => {
  await page.goto("/?world=archive169&room=k_sill_01&tx=6&ty=14&ab=double,dash&hd=1");
  await page.waitForFunction(() => !!(window as unknown as W).__dev?.play());
  const step = (ticks: number) =>
    page.evaluate((n) => {
      const { __game: g, __dev: d, __loop: l } = window as unknown as W;
      l.stop();
      for (let i = 0; i < n; i++) g.update();
      const p = d.play()!;
      return [p.player.cx, p.player.bottom, p.hp, g.input.device] as const;
    }, ticks);
  const init = await step(45);
  const k = page.keyboard;
  await k.down("ArrowRight");
  await step(18);
  await k.down("z");
  await step(32);
  await k.up("z");
  await step(1);
  await k.down("z");
  await step(32);
  await k.down("c");
  await step(25);
  await k.up("c");
  await k.up("z");
  await k.up("ArrowRight");
  const end = await step(45);
  expect(end[0]).toBeGreaterThanOrEqual(373);
  expect(end.slice(1)).toEqual([208, init[2], "kb"]);
});
