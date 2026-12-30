import console from "node:console";
// node --experimental-transform-types tools/world4/physics.mjs
import "./runtime.mjs";
import process from "node:process";
const expedition = process.argv.includes("--expedition");
process.env.PAMIR_WORLD = expedition ? "expedition" : "classic";
import assert from "node:assert/strict";
const { Player } = await import("../../src/game/player.ts");
const { MOVE } = await import("../../src/config.ts");
const { Input, BIT } = await import("../../src/engine/input.ts");
const { Tilemap, T } = await import("../../src/engine/tilemap.ts");
const { parseRoom } = await import("../../src/world/room.ts");
const { allRooms, getRoom } = await import("../../src/world/world.ts");
const { right: R, left: L, jump: J, dash: D } = BIT;
function run(
  keys,
  {
    map,
    x = 320,
    y = 480,
    vx = MOVE.runMax,
    ab = [],
    perk = "",
    wind = 0,
    flow = 0,
    anchors = [],
    frames = 130,
    land = true,
  } = {},
) {
  const p = new Player(),
    input = new Input(),
    events = [],
    trace = [];
  if (!map) {
    map = new Tilemap(64, 40);
    for (let i = 0; i < 64; i++) map.set(i, 30, T.SOLID);
  }
  p.place(x - p.body.w / 2, y - p.body.h);
  p.body.vx = vx;
  let tick = 0,
    air = false,
    high = 0;
  const host = {
    map,
    input,
    has: (a) => ab.includes(a),
    anchors: () => anchors,
    wind: () => wind,
    current: () => flow,
    perk: (id) => id === perk,
    event: (e) => events.push([tick, e]),
  };
  for (; tick < frames; tick++) {
    input.feed(keys(tick));
    p.update(host);
    high = Math.max(high, y - p.bottom);
    trace.push([p.cx, p.bottom]);
    const grounded = p.body.onGround(map) && p.body.vy >= 0;
    if (!grounded) air = true;
    if (land && air && grounded) break;
  }
  return {
    high,
    range: p.cx - x,
    ticks: trace.length,
    feet: p.bottom,
    events,
    trace,
  };
}
const brief = ({ high, range, ticks }) => ({ high, range, ticks });
const full = (t) => R | (t < 35 ? J : 0);
const base = run(full);
const out = {
  body: [MOVE.hitboxW, MOVE.hitboxH],
  coyote: MOVE.coyoteFrames,
  buffer: MOVE.jumpBufferFrames,
  run: brief(base),
  rest: brief(run(full, { vx: 0 })),
  tap: brief(run((t) => R | (t === 0 ? J : 0))),
  reverseAt20: brief(run((t) => (t < 20 ? R : L) | J)),
  dash: brief(
    run((t) => R | (t ? 0 : D), { ab: ["dash"], frames: MOVE.dashFrames }),
  ),
  gust: [-0.35, -0.175, 0.15].map((wind) => [wind, brief(run(full, { wind }))]),
  perks: ["swift", "leap", "starjump"].map((perk) => [
    perk,
    brief(run(full, { perk })),
  ]),
};
for (const kind of ["double", "dash", "both"]) {
  let far = { range: 0 },
    high = { high: 0 };
  for (const jump of kind === "dash"
    ? [0]
    : Array.from({ length: 65 }, (_, i) => i + 2)) {
    for (const dash of kind === "double"
      ? [0]
      : Array.from({ length: 80 }, (_, i) => i + 1)) {
      const s = run(
        (t) => R | (t === jump - 1 ? 0 : J) | (dash && t === dash ? D : 0),
        { ab: ["dash", "double"] },
      );
      if (
        (jump && !s.events.some((e) => e[1] === "djump")) ||
        (dash && !s.events.some((e) => e[1] === "dash"))
      )
        continue;
      const a = { ...brief(s), jump, dash };
      if (s.range > far.range) far = a;
      if (s.high > high.high) high = a;
    }
  }
  out[kind + "Combo"] = { far, high };
}
const water = new Tilemap(64, 40);
water.data.fill(T.WATER);
out.swim60 = [-1.45, 0, 3.2].map((flow) => [
  flow,
  brief(
    run(() => R, {
      map: water,
      ab: ["swim"],
      flow,
      vx: 0,
      frames: 60,
      land: false,
    }),
  ),
]);
out.hook = [MOVE.grappleRange - 1, MOVE.grappleRange].map((d) => {
  const s = run((t) => R | (t ? 0 : D), {
    ab: ["hook"],
    anchors: [{ x: 320 + d, y: 480 - MOVE.hitboxH / 2, active: true }],
  });
  return [d, s.events.some((e) => e[1] === "hook"), brief(s)];
});
const wall = new Tilemap(64, 40);
for (let i = 0; i < 40; i++) wall.set(19, i, T.SOLID);
const kick = run((t) => (t < 2 ? L : R | J), {
  map: wall,
  x: 325,
  vx: 0,
  ab: ["wall"],
  frames: 40,
});
assert(kick.events.some((e) => e[1] === "walljump"));
out.wall40 = brief(kick);
const ledge = new Tilemap(64, 40);
for (let i = 0; i < 20; i++) ledge.set(i, 30, T.SOLID);
out.coyoteAfterEdge = [];
out.bufferBeforeContact = [];
for (let delay = 0; delay < 10; delay++) {
  const a = run((t) => R | (t >= delay + 1 ? J : 0), {
    map: ledge,
    x: 324,
    frames: 14,
  });
  if (a.events.some((e) => e[1] === "jump"))
    out.coyoteAfterEdge.push(delay + 1);
  const b = run((t) => R | (t === base.ticks - delay || t < 31 ? J : 0), {
    land: false,
    frames: 65,
  });
  if (b.events.filter((e) => e[1] === "jump").length === 2)
    out.bufferBeforeContact.push(delay);
}
// The same input grid for every takeoff. Full hitbox on target, no damage or retries.
function windowFor(id, x, y, left, right, top) {
  const { map } = parseRoom(getRoom(id)),
    ok = [];
  for (let wait = 0; wait <= 32; wait++) {
    const holds = [];
    for (let hold = 1; hold <= 36; hold++) {
      const s = run((t) => R | (t >= wait && t < wait + hold ? J : 0), {
        map,
        x,
        y,
      });
      if (
        s.feet === top &&
        s.range + x >= left + MOVE.hitboxW / 2 &&
        s.range + x <= right - MOVE.hitboxW / 2 &&
        s.events.some((e) => e[1] === "jump") &&
        !s.events.some((e) => e[1] === "hazard")
      )
        holds.push(hold);
    }
    if (holds.length) ok.push([wait, holds.length, holds[0], holds.at(-1)]);
  }
  return {
    id,
    x,
    y,
    left,
    right,
    top,
    hits: ok.reduce((n, row) => n + row[1], 0),
    ok,
  };
}
out.dashRecovery = MOVE.dashCooldown;
out.dashByTick = [6, 19, 30].map(tick => [tick, brief(run(
  t => full(t) | (t === tick ? D : 0), { ab: ["dash"] }
))]);
out.brake = run(() => 0, { frames: 12 }).range;
out.windows = expedition ? [
  windowFor("c_roof", 672, 384, 768, 864, 352),
  windowFor("c_roof", 820, 352, 928, 1008, 384),
  windowFor("c_bazaar", 230, 176, 400, 464, 176),
] : [
  windowFor("c_roof", 160, 208, 272, 464, 176),
  windowFor("c_roof", 416, 176, 560, 704, 160),
  windowFor("c_last_call", 214, 96, 288, 448, 48),
];
const city = allRooms().filter((r) => r.zone === "city");
out.neon = city.map((r) => {
  const { map, ents } = parseRoom(r),
    spans = [];
  for (let y = 2; y < map.h; y++) {
    let start = -1;
    for (let x = 0; x <= map.w; x++) {
      const good =
        x < map.w &&
        [T.SOLID, T.ONEWAY, T.ICE].includes(map.get(x, y)) &&
        [1, 2].every((k) => [T.EMPTY, T.ONEWAY].includes(map.get(x, y - k)));
      if (good && start < 0) start = x;
      if (!good && start >= 0) {
        spans.push([start, y, x - start]);
        start = -1;
      }
    }
  }
  return {
    id: r.id,
    spans,
    hazards: map.data.filter((t) => t === T.SPIKE || t === T.LAVA).length,
    enemies: ents.filter((e) => e.type === "enemy").length,
  };
});
if (expedition) {
  assert(out.windows[0].hits > 0 && out.windows[1].hits > 0);
  assert.equal(out.windows[2].hits, 0, "Bazaar requires dash");
} else {
// Last Call: lower plank -> left shelf, hold jump, brake after 47 ticks.
const { map } = parseRoom(getRoom("c_last_call"));
out.leftShelf = [];
for (let lead = 0; lead <= 12; lead++) {
  const ticks = [];
  for (let dash = 0; dash <= 43; dash++) {
    const s = run(
      (t) =>
        t >= lead + 47
          ? 0
          : L | (t >= lead ? J : 0) | (t === lead + dash ? D : 0),
      {
        map,
        x: 215,
        y: 192,
        vx: 0,
        ab: ["dash"],
        frames: lead + 66,
        land: false,
      },
    );
    if (
      s.feet === 144 &&
      s.range + 215 >= 21 &&
      s.range + 215 <= 59 &&
      s.events.some((e) => e[1] === "dash")
    )
      ticks.push(dash);
  }
  if (ticks.length) out.leftShelf.push({ lead, ticks });
}
assert(out.leftShelf.some((r) => r.ticks.includes(27)));
}
console.log(JSON.stringify(out));
