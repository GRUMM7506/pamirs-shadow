import { expect, it } from "vitest";
import { shoreVisit } from "../src/game/shore-visit";
it("shore draw is strict, once per genuine visit and survives a return", () => {
  let wins = 0;
  for (let n = 0; n < 10000; n++)
    if (shoreVisit(undefined, "enter", () => n) === 3) wins++;
  expect(wins).toBe(50);
  const never = (): never => {
    throw Error("reroll");
  };
  expect(shoreVisit(1, "away", never)).toBe(2);
  expect(shoreVisit(2, "return", never)).toBe(1);
  expect(shoreVisit(1, "enter", never)).toBe(1);
  expect(shoreVisit(2, "outside", never)).toBe(0);
  expect(shoreVisit(2, "rest", never)).toBe(0);
  expect(shoreVisit(2, "enter", never)).toBe(1);
  for (const e of ["enter", "away", "return", "outside", "rest"] as const) {
    expect(shoreVisit(3, e, never)).toBe(3);
    expect(shoreVisit(4, e, never)).toBe(4);
  }
  expect(shoreVisit(3, "complete", never)).toBe(4);
});
