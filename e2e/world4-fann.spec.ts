import { expect, test } from "@playwright/test";
import type { DevApi } from "../src/dev";
import type { Loop } from "../src/engine/loop";
type W = Window & { __dev: DevApi; __loop: Loop };
for (const [width, height] of [
  [960, 540],
  [1280, 540],
  [800, 600],
]) {
  test("Фаны · от зеркала к водомеру и обратно " + width, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/?world=archive169&hd=1&room=k_trail_mirror&ab=double,dash&tx=2&ty=14");
    await page.waitForFunction(() => !!(window as unknown as W).__dev?.play());
    const outcome = await page.evaluate(() => {
      const { __dev: d, __loop: l } = window as unknown as W;
      l.stop();
      const p = d.play()!,
        z = p.player,
        f = p.save.flags,
        hp = p.hp;
      const enter: string[] = [];
      let tick = 0;
      const step = (k: string, n = 1) => {
        tick += n;
        d.drive([[k, n]]);
      };
      const fail = (label: string) => {
        throw Error([label, p.def.id, z.cx, z.bottom, p.hp, tick].join(" "));
      };
      const at = (x: number, tolerance = 9) => {
        for (let i = 0; i < 600 && Math.abs(z.cx - x) > 2; i++)
          step(z.cx < x ? "right" : "left");
        step("", 9);
        if (Math.abs(z.cx - x) > tolerance) fail("x=" + x);
      };
      const go = (k: string, id: string) => {
        for (let i = 0; i < 700 && p.def.id !== id; i++) step(k);
        step("", 4);
        if (p.def.id !== id || p.map.solidRect(z.x, z.y, z.body.w, z.body.h))
          fail(id);
        enter.push(id);
      };
      const talk = () => {
        step("up");
        if (!p.modal) fail("dialog");
        for (let i = 0; i < 30 && p.modal; i++) {
          step("", 16);
          step("confirm");
          step("", 13);
        }
      };
      const shop = "k_sharif_shop",
        arch = "k_sharif_arch";
      go("left", "k_resonance_01");
      at(245);
      step("down+jump", 15);
      step("down", 145);
      step("", 320);
      for (let i = 0; i < 630 && z.bottom < 761; i++) step("");
      step("right", 70);
      go("right", arch);
      at(188);
      const crossBoards = () => {
        const start = tick;
        step("jump", 43);
        step("", 9);
        for (const [dir, end, wait] of [
          ["right", 24, 26],
          ["left", 13, 25],
          ["right", 28, 24],
        ] as const) {
          step(dir + "+jump", 19);
          step(dir);
          step(dir + "+jump", end);
          step("", wait);
        }
        if (z.bottom !== 256) fail("настил");
        at(1220);
        step("", 90);
        at(1137, 14);
        step("down+jump", 7);
        step("", 36);
        at(1120);
        if (Number(z.bottom) !== 512) fail("восточная дверь");
        return tick - start;
      };
      const top = crossBoards();
      go("left", shop);

      if (!f.fj_sharif_open || !f.fj_sharif_heard) fail("флаги");
      at(282);
      talk();
      at(87);
      talk();
      go("left", arch);
      at(188);
      crossBoards();
      go("left", shop);
      at(282);
      talk();
      if (!f.fj_sharif_tested || !f.fj_sharif_call) fail("внучка");
      go("left", arch);
      at(188);
      const cut = tick;
      go("right", shop);
      go("right", arch);
      at(1120);
      const short = tick - cut;
      for (let i = 0; i < 10; i++) {
        go("left", shop);
        go("left", arch);
        go("right", shop);
        go("right", arch);
      }
      go("right", "k_sill_01");
      for (const x of [56, 88, 120]) {
        at(x);
        step("up");
        step("", 30);
      }
      if (f.fj_watermark) fail("ошибка принята");
      for (const x of [120, 56, 88]) {
        at(x);
        step("up");
        step("", 30);
      }
      at(100);
      step("right", 20);
      step("right+jump", 32);
      step("right");
      step("right+jump", 32);
      step("right+dash", 11);
      step("right", 36);
      step("", 20);
      if (z.cx < 427 || Number(z.bottom) !== 208 || !f.fj_watermark)
        fail("водомер");
      step("left+jump", 33);
      go("left", arch);
      go("left", shop);
      go("left", arch);
      go("left", "k_resonance_01");
      at(243);
      for (let i = 0; i < 640 && p.roomTime % 610 !== 600; i++) step("");
      step("jump", 44);
      step("", 275);
      go("right", "k_trail_mirror");
      return {
        top,
        short,
        hp: p.hp - hp,
        room: p.def.id,
        door: enter.length,
        fixed: f.fj_sharif_fixed,
        map: f.fj_sharif_map,
      };
    });
    console.log(outcome);
    expect(outcome.short).toBeLessThan(outcome.top);
    expect(outcome.door).toBe(54);
    expect(outcome).toMatchObject({
      hp: 0,
      room: "k_trail_mirror",
      fixed: 1,
      map: 1,
    });
  });
}

test("Фаны · возвращение к самовару в западной части свода", async ({
  page,
}) => {
  await page.goto("/?world=archive169&hd=1&room=k_sharif_arch&tx=4&ty=31");
  await page.waitForFunction(() => !!(window as unknown as W).__dev?.play());
  const visit = await page.evaluate(() => {
    const { __dev: d, __loop: l } = window as unknown as W;
    l.stop();
    const p = d.play()!;
    p.travel("c_roof");
    d.drive([["", 50]]);
    p.travel("k_sharif_arch");
    d.drive([["", 50]]);
    const z = p.player;
    return [
      p.def.id,
      p.save.room,
      z.cx,
      z.bottom,
      z.onGround,
      p.map.solidRect(z.x, z.y, z.body.w, z.body.h),
    ];
  });
  expect(visit).toEqual([
    "k_sharif_arch",
    "k_sharif_arch",
    72,
    512,
    true,
    false,
  ]);
});
