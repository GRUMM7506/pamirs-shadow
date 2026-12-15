import { expect, test } from "@playwright/test";
import type { DevApi } from "../src/dev";
import type { Loop } from "../src/engine/loop";
import type { Game } from "../src/game/game";
import type { Modal } from "../src/ui/modal";
type W = Window & { __dev: DevApi; __loop: Loop; __game: Game };
for (const branch of ["sit", "whistle"])
  test("Берег · отмена, повтор, " + branch, async ({ page }) => {
    await page.goto("/?room=l_shore&tx=17&ty=11&hd=1");
    await page.waitForFunction(() => !!(window as unknown as W).__dev?.play());
    const result = await page.evaluate((path) => {
      const { __dev: d, __loop: l, __game: g } = window as unknown as W;
      l.stop();
      const p = d.play()!,
        f = p.save.flags,
        save = p.save.room;
      const step = (k: string, n = 1) => d.drive([[k, n]]);
      const dialog = () =>
        p.modal as
          (Modal & { block: string; dialog?: Modal; wait: number }) | null;
      const finish = () => {
        for (let i = 0; i < 12 && dialog()?.dialog; i++) {
          step("", 17);
          step("confirm");
          g.render(1);
        }
        step("", 12);
      };
      d.flag("fj_rare_isk", 3);
      d.tp("l_shore", 17, 11);
      step("", 200);
      step("up");
      step("", 15);
      step("back");
      step("", 15);
      if (p.modal || f.fj_rare_isk !== 3) throw Error("cancel");
      step("up");
      finish();
      if (!dialog() || dialog()?.dialog) throw Error("choice");
      if (path === "sit") {
        step("down");
        step("", 2);
      }
      step("confirm");
      const pick = dialog()?.block;
      finish();
      if (!dialog()?.wait) throw Error("no pause");
      step("", 92);
      const touch = dialog()?.block;
      finish();
      step("", 24);
      const leave = dialog()?.block;
      finish();
      step("right", 42);
      step("", 32);
      d.tp("l_shore", 17, 11);
      step("", 210);
      step("up");
      return [
        pick,
        touch,
        leave,
        !!p.modal,
        f.fj_rare_isk,
        f.fj_isk_walk,
        p.save.room === save,
      ];
    }, branch);
    expect(result).toEqual([
      "isk." + branch,
      "isk.touch",
      "isk.leave",
      false,
      4,
      1,
      true,
    ]);
  });

test("Бибигул · яблоко после подарков и песни", async ({ page }) => {
  await page.goto("/?room=l_village&tx=7&ty=10&hd=1");
  await page.waitForFunction(() => !!(window as unknown as W).__dev?.play());
  const start = await page.evaluate(() => {
    const { __dev: d, __loop: l } = window as unknown as W;
    l.stop();
    const p = d.play()!;
    d.flag("boss:nahang");
    d.flag("fj_rare_isk", 4);
    d.drive([["", 50]]);
    return p.save.coins;
  });
  const talk = async () => {
    await page.evaluate(() => {
      const d = (window as unknown as W).__dev;
      d.drive([
        ["", 3],
        ["up", 1],
      ]);
    });
    await page.waitForFunction(
      () => !!(window as unknown as W).__dev.play()?.modal,
    );
    return page.evaluate(() => {
      const d = (window as unknown as W).__dev,
        p = d.play()!;
      const line = (p.modal as Modal & { script: { text: string }[] })
        .script[0]!.text;
      for (let i = 0; i < 30 && p.modal; i++)
        d.drive([
          ["", 16],
          ["confirm", 1],
        ]);
      const f = p.save.flags;
      return [
        line,
        p.save.coins,
        f["song:bread"] ?? 0,
        f.fj_isk_apple ?? 0,
      ] as const;
    });
  };
  const first = await talk();
  expect(first[1]).toBe(start + 40);
  const delivery = await talk();
  expect(delivery[0]).toContain("Курьер");
  expect(delivery.slice(2)).toEqual([0, 0]);
  expect(await page.evaluate(() => (window as unknown as W).__dev.play()!.save.flags["q:bread"])).toBe(1);
  const bread = await talk();
  expect(bread.slice(2)).toEqual([1, 0]);
  let after = await talk();
  for (let n = 0; n < 5 && !after[3]; n++) after = await talk();
  expect(after[0]).toContain("конь");
  expect(after[3]).toBe(1);
  const idle = await talk();
  expect(idle[0]).not.toBe(after[0]);
});
