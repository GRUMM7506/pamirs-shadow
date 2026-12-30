import console from "node:console";
import "./runtime.mjs";
const { Player } = await import("../../src/game/player.ts");
const { Input, BIT } = await import("../../src/engine/input.ts");
const { parseRoom } = await import("../../src/world/room.ts");
const { getRoom } = await import("../../src/world/world.ts");
const { MOVE } = await import("../../src/config.ts");
const { map } = parseRoom(getRoom("k_sill_01"));
function cross(x, second, dash, perk = "", speed = MOVE.runMax) {
  const p = new Player(),
    input = new Input();
  p.place(x - p.body.w / 2, 240 - p.body.h);
  p.body.vx = speed;
  const host = {
    map,
    input,
    has: (a) => (a === "double" && second > 0) || (a === "dash" && dash > 0),
    perk: (k) => k === perk,
    wind: () => 0,
    current: () => 0,
    anchors: () => [],
    event: () => {},
  };
  for (let t = 0; t < 128; t++) {
    input.feed(
      BIT.right |
        (t === second - 1 ? 0 : BIT.jump) |
        (dash === t && dash ? BIT.dash : 0),
    );
    p.update(host);
    if (map.spikeHit(p.x, p.y, p.body.w, p.body.h)) return false;
    if (t && p.body.vy >= 0 && p.body.onGround(map))
      return p.bottom === 208 && p.x >= 368 && p.x + p.body.w <= 416;
  }
  return false;
}
for (const x of [128, 136, 144]) {
  let best = 0,
    count = 0,
    singles = 0;
  const bands = [];
  for (let second = 0; second <= 48; second++) {
    let dashes = [];
    for (let dash = 0; dash <= 82; dash++)
      if (cross(x, second, dash)) {
        if (!second || !dash) singles++;
        dashes.push(dash);
        count++;
      }
    if (dashes.length > best) best = dashes.length;
    if (dashes.length) bands.push([second, dashes]);
  }
  console.log(JSON.stringify({ x, count, best, singles, bands }));
}
console.log(
  ["", "leap", "starjump", "swift"].map((perk) => [
    perk,
    cross(136, 33, 65, perk),
    cross(136, 33, 65, perk, 0),
  ]),
);
