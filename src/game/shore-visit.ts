// A local draw independent of combat, visuals, time of day and frame rate.
function ticket() {
  const n = new Uint16Array(1);
  do crypto.getRandomValues(n);
  while (n[0]! >= 60000);
  return n[0]! % 10000;
}
export function shoreVisit(
  value: number | undefined,
  event: "enter" | "away" | "return" | "outside" | "rest" | "complete",
  draw = ticket,
): number {
  const v = [1, 2, 3, 4].includes(value ?? 0) ? value! : 0;
  if (v === 4) return 4;
  if (v === 3) return event === "complete" ? 4 : 3;
  if (event === "rest") return 0;
  if (v === 1 && event === "away") return 2;
  if (v === 2 && event === "outside") return 0;
  if (v === 2 && (event === "return" || event === "enter")) return 1;
  if (v || event !== "enter") return v;
  const n = draw();
  if (!Number.isInteger(n) || n < 0 || n >= 10000)
    throw RangeError("shore ticket");
  return n < 50 ? 3 : 1;
}
