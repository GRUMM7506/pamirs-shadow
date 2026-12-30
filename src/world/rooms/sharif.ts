import { CELL_W, CELL_H, type RoomDef } from "../room";

/** Hand-cut horizontal runs in tile coordinates, inclusive. No random seed or generator at runtime. */
function cut(w: number, h: number) {
  const grid = Array.from({ length: h * CELL_H }, () =>
    Array<string>(w * CELL_W).fill("#"),
  );
  return {
    span(y: number, a: number, b: number, t = ".") {
      grid[y]!.fill(t, a, b + 1);
    },
    hall(top: number, bottom: number, a: number, b: number) {
      for (let y = top; y <= bottom; y++) grid[y]!.fill(".", a, b + 1);
    },
    rows() {
      return grid.map((row) => row.join(""));
    },
  };
}
const hoist = cut(2, 3);
hoist.hall(4, 14, 7, 55);
hoist.hall(11, 14, 55, 59);
hoist.hall(15, 48, 11, 19);
hoist.hall(39, 48, 4, 25);
hoist.hall(45, 48, 26, 29);
hoist.hall(23, 30, 8, 10);
hoist.hall(33, 39, 20, 22);
hoist.span(3, 15, 38);
hoist.span(2, 24, 29);
hoist.span(4, 7, 13, "#");
hoist.span(5, 7, 10, "#");
hoist.span(6, 49, 55, "#");
hoist.span(5, 45, 55, "#");
hoist.span(4, 39, 55, "#");
hoist.span(15, 11, 19, "=");

const vault = cut(3, 2);
vault.hall(28, 31, 0, 29);
vault.hall(28, 31, 60, 89);
vault.hall(19, 27, 6, 24);
vault.hall(9, 18, 11, 21);
vault.hall(5, 15, 16, 73);
vault.hall(8, 18, 67, 81);
vault.hall(19, 27, 63, 85);
vault.hall(3, 4, 27, 49);
vault.hall(2, 2, 35, 41);
vault.hall(4, 4, 55, 66);
vault.span(27, 4, 25);
vault.span(26, 6, 26);
vault.span(19, 8, 23);
vault.span(18, 10, 21);
vault.span(9, 11, 15, "#");
vault.span(10, 11, 12, "#");
vault.span(8, 72, 81, "#");
vault.span(9, 78, 81, "#");
vault.span(27, 62, 86);
vault.span(16, 21, 29);
vault.span(16, 60, 68);
vault.span(16, 30, 59, "#"); // hollow boards above the workshop
vault.span(29, 7, 13, "=");
vault.span(24, 16, 20, "=");
vault.span(19, 12, 15, "=");
vault.span(16, 19, 29, "=");
vault.span(16, 60, 71, "=");
vault.span(21, 74, 81, "=");
vault.span(27, 69, 74, "=");
vault.span(18, 20, 21, "#");
vault.span(19, 20, 23, "#");
vault.span(20, 21, 24, "#");
vault.span(21, 23, 24, "#");
vault.span(17, 67, 68, "#");
vault.span(18, 67, 69, "#");
vault.span(19, 63, 69, "#");
vault.span(20, 63, 66, "#");
vault.span(21, 63, 64, "#");
const shop = cut(1, 1);
shop.hall(4, 14, 2, 27);
shop.hall(11, 14, 0, 29);
shop.hall(3, 3, 6, 23);
shop.span(4, 2, 4, "#");
shop.span(4, 25, 27, "#");
const sill = cut(1, 1);
sill.hall(3, 14, 1, 28);
sill.hall(11, 14, 0, 1);
sill.hall(2, 2, 8, 19);
sill.span(3, 1, 5, "#");
sill.span(3, 24, 28, "#");
sill.span(4, 26, 28, "#");
sill.span(15, 9, 22, "^");
sill.span(14, 23, 28, "#");
sill.span(13, 23, 28, "#");
export const SHARIF: RoomDef[] = [
  {
    id: "k_resonance_01",
    platformRating: 3,
    puzzleRating: 1,
    zone: "caves",
    name: "Каблук проводника",
    x: -10,
    y: 9,
    w: 2,
    h: 3,
    footprint: ["11", "10", "10"],
    dark: 0.32,
    foreground: false,
    sceneryDensity: 0.42,
    rows: hoist.rows(),
    ents: [
      { type: "platform", x: 11, y: 48, w: 9, dy: -34, period: 610 },
      {
        type: "sign",
        x: 22,
        y: 14,
        text: "Трое стукнули разом. Кто ближе, того первым и услышишь. На водомере повтори порядок эха.",
      },
      {
        type: "sign",
        x: 22,
        y: 48,
        text: "Подъёмник ходит сам. На верхней площадке иди вправо.",
      },
    ],
  },
  {
    id: "k_sharif_arch",
    platformRating: 6,
    puzzleRating: 1,
    zone: "caves",
    name: "Над сапожной",
    x: -9,
    y: 10,
    w: 3,
    h: 2,
    footprint: ["111", "101"],
    dark: 0.36,
    foreground: false,
    sceneryDensity: 0.45,
    rows: vault.rows(),
    ents: [
      {
        type: "gate",
        x: 29,
        y: 28,
        h: 4,
        flag: "fj_sharif_open",
        style: "shutter",
      },
      {
        type: "sign",
        x: 27,
        y: 31,
        text: "Вход с той стороны.   Ниже другим мелом — Усто, а та сторона где?",
      },
      {
        type: "sign",
        x: 45,
        y: 15,
        text: "От воды до дуба две версты, до меди одна, до сланца три. Сквозь доски сыплется труха.",
      },
      { type: "save", x: 4, y: 31 },
    ],
  },
  {
    id: "k_sharif_shop",
    platformRating: 1,
    puzzleRating: 0,
    zone: "caves",
    name: "Сапожная Шарифа",
    x: -8,
    y: 11,
    w: 1,
    h: 1,
    indoor: true,
    dark: 0.21,
    foreground: false,
    sceneryDensity: 0,
    rows: shop.rows(),
  },
  {
    id: "k_sill_01",
    platformRating: 7,
    puzzleRating: 3,
    zone: "caves",
    name: "Порог водомера",
    x: -6,
    y: 11,
    w: 1,
    h: 1,
    foreground: false,
    dark: 0.32,
    sceneryDensity: 0.32,
    rows: sill.rows(),
    ents: [
      {
        type: "sign",
        x: 1,
        y: 14,
        text: "Водомер. Отзвуки трёх переправ. Вверху на настиле осталась ведомость расстояний.",
      },
      { type: "gate", x: 26, y: 3, h: 10, flag: "fj_watermark", style: "bars" },
      { type: "coins", amount: 32, x: 27, y: 12 },
      {
        type: "sign",
        x: 28,
        y: 12,
        text: "На камне вырезано детской рукой — Бобо, я дошла сама. Обратно неси меня ты.",
      },
    ],
  },
];
