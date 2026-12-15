import "./runtime.mjs";
import { survey } from "./plan.mjs";
import { readFileSync, writeFileSync } from "node:fs";
const { allRooms } = await import("../../src/world/world.ts");
const { ZONES } = await import("../../src/world/zones.ts");
const { roomInfos } = await import("../../src/ui/worldmap.ts");
const { parseRoom } = await import("../../src/world/room.ts");
const live = allRooms().map((r) => {
  const m = roomInfos().get(r.id),
    ents = parseRoom(r).ents,
    pick = (type, field) =>
      ents.filter((e) => e.type === type).map((e) => e[field]);
  const tags = [];
  for (const [yes, name] of [
    [r.boss, "Босс"],
    [m.save, "Самовар"],
    [m.npc, "Житель"],
    [m.shrine, "Святилище"],
    [r.wind, "Ветер"],
    [r.rows.some((s) => /[~w]/.test(s)), "Вода"],
    [m.hidden.length || r.secret || m.secrets.length, "Секрет"],
    [ents.some((e) => e.type === "anchor"), "Крюк"],
    [m.fresco.length, "Фреска"],
  ])
    if (yes) tags.push(name);
  const pilot = r.id.startsWith("k_sharif") || r.id === "k_resonance_01" || r.id === "k_sill_01";
  const skill = {
    c_roof: 4,
    c_last_call: 8,
    k_resonance_01: 3, k_sharif_arch: 6,
    k_sharif_shop: 1,
    k_sill_01: 7,
  }[r.id];
  const puzzle = { k_resonance_01: 1, k_sharif_arch: 1, k_sharif_shop: 0, k_sill_01: 3 }[r.id];
  const info = [
    r.boss,
    ({k_sharif_arch: "Двойной прыжок • срез из мастерской", k_sill_01: "Двойной прыжок + рывок • три отзвука", k_sharif_shop: "Усто Шариф • ремонт ботинка", k_resonance_01: "Подъёмник • вниз + прыжок"})[r.id],
    ...pick("npc", "id"),
    ...pick("shrine", "ability"),
    ...pick("gate", "flag"),
    ...m.fresco,
    r.note,
  ].filter(Boolean);
  const links = [
    ...m.doors.map((d) => ({ ...d, kind: "Переход" })),
    ...m.hidden.map((d) => ({ ...d, kind: "Тайник" })),
  ];
  return {
    id: r.id,
    name: r.name || r.id,
    zone: r.zone,
    x: r.x,
    y: r.y,
    w: r.w,
    h: r.h,
    shape: r.footprint || Array(r.h).fill("1".repeat(r.w)),
    status: pilot ? "Проба" : "В игре",
    tags,
    info,
    links,
    skill,
    puzzle,
    secret: r.secret || r.zone === "under",
  };
});
const rooms = survey(live),
  zones = Object.fromEntries(
    Object.values(ZONES).map((z) => [z.id, [z.name, z.accent]]),
  );
const template = readFileSync(
  new URL("atlas.template.html", import.meta.url),
  "utf8",
);
writeFileSync(
  new URL("../../docs/WORLD_4_MAP.html", import.meta.url),
  template.replace("/*DATA*/", () =>
    JSON.stringify({ rooms, zones }).replaceAll("<", "\\u003c"),
  ),
);
console.log(live.length, rooms.length);
