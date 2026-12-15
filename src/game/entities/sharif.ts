import { Entity } from "../entity";
import type { Play } from "../play";
import { DialogModal, registerSpeaker } from "../../ui/dialog";
import { prompt } from "./items";
import { drawGlow } from "../../gfx/light";
import { drawText } from "../../gfx/font";
import { sound } from "../../audio/sound";
import { T } from "../../engine/tilemap";

const warm = "#ffbf70",
  cold = "#8bddce",
  ink = "#231927";
type C = CanvasRenderingContext2D;
function rect(c: C, x: number, y: number, w: number, h: number, col: string) {
  c.fillStyle = col;
  c.fillRect(Math.round(x), Math.round(y), w, h);
}
function boot(c: C, x: number, y: number) {
  rect(c, x, y - 10, 6, 10, ink);
  rect(c, x + 2, y - 9, 3, 6, "#994f35");
  rect(c, x, y - 5, 12, 5, ink);
  rect(c, x + 3, y - 5, 7, 3, "#c57d4e");
  rect(c, x, y - 2, 12, 2, "#532e2a");
  rect(c, x + 2, y - 12, 3, 4, "#ebd3a6");
}
function lamp(c: C, x: number, y: number, len: number) {
  rect(c, x, y, 2, len, ink);
  rect(c, x - 4, y + len, 10, 12, ink);
  rect(c, x - 2, y + len + 2, 6, 8, warm);
  rect(c, x, y + len + 4, 2, 6, "#fff6b4");
  drawGlow(c, warm, x, y + len + 6, 25);
}
const parts = ["Дуб", "Сланец", "Медь"];
const tones = [0.85, 0.61, 1.4];
// One verst of round-trip delay per notch in the ledger above the shop.
const distance = [2, 3, 1];
const echoDelay = (index: number) => distance[index]! * 14;
export const ECHO_ORDER = [0, 1, 2].sort((a, b) => echoDelay(a) - echoDelay(b));
export function strike(notes: number[], value: number) {
  notes.push(value);
  if (notes.length < 3) return "wait";
  const ok = notes.every((v, i) => v === ECHO_ORDER[i]);
  notes.length = 0;
  return ok ? "open" : "retry";
}
export class Workshop extends Entity {
  private spoken = 0;
  private next = 0;
  private wasOn = false;
  private clap = 0;
  private notes: number[] = [];
  private echoes: { index: number; start: number }[] = [];
  private returned = false;
  constructor(private firstVisit: boolean) {
    super();
    registerSpeaker("sharif", "Шариф", warm, 0.84);
    registerSpeaker("grandchild", "Внучка", cold, 1.3);
  }
  private near(p: Play, x: number, y: number, r = 23) {
    return Math.abs(p.player.cx - x) < r && Math.abs(p.player.bottom - y) < 16;
  }
  private talk(p: Play, script: string[], key: string) {
    p.input.consume();
    p.modal = new DialogModal(
      script.map((s) => ({
        who: s[0] === "+" ? "hero" : s[0] === "*" ? "grandchild" : "sharif",
        text: s.slice(1),
      })),
      () => {
        p.save.flags[key] = 1;
        p.autosave();
        sound.sfx("clink", 0.9, 0.35);
      },
    );
  }
  override update(p: Play) {
    const f = p.save.flags,
      z = p.player,
      id = p.def.id;
    if (id === "k_sharif_arch") {
      const on =
        z.bottom === 256 && z.cx >= 480 && z.cx < 960 && z.body.onGround(p.map);
      if (on && f.fj_sharif_fixed && !f.fj_sharif_tested) {
        f.fj_sharif_tested = 1;
        p.autosave();
      }
      if (
        on &&
        !f.fj_sharif_fixed &&
        (!this.wasOn || (z.stepT % 10 === 0 && Math.abs(z.body.vx) > 1))
      ) {
        if (this.clap === 0) this.clap = 9;
        if (this.spoken < 2 && this.t >= this.next) {
          p.toastMsg(
            !this.spoken
              ? "Снизу · Эй! Ещё раз правой!"
              : p.save.visited.some((v) => v.startsWith("p_"))
                ? "Снизу · И давно ты так ходишь?"
                : "Снизу · Ага. До Памира не дойдёшь.",
            warm,
          );
          this.spoken++;
          this.next = this.t + 158;
          if (!f.fj_sharif_heard) {
            f.fj_sharif_heard = 1;
            p.autosave();
          }
        }
      }
      this.wasOn = on;
      if (this.clap > 0 && --this.clap === 4) sound.sfx("step", 1.32, 0.5);
      if (this.near(p, 410, 512, 85) && this.t % 30 === 0)
        sound.sfx(
          "clink",
          [0.82, 0.97, 1.22, 1.09][Math.floor(this.t / 30) % 4],
          0.1,
        );
    }
    if (id === "k_sharif_shop" && !p.modal && p.input.pressed("up")) {
      if (this.near(p, 87, 240, 32)) {
        this.talk(
          p,
          [
            "+А можно у вас карту купить?",
            "-Сорок второй или сорок третий?",
            "-Вот сюда пяткой. Где большой палец, там верх.",
          ],
          "fj_sharif_map",
        );
      } else if (this.near(p, 282, 240, 39)) {
        if (!f.fj_sharif_fixed)
          this.talk(
            p,
            [
              ...(f.fj_sharif_heard
                ? ["+Вы меня там наверху напугали.", "-А ты мне в чай насыпал."]
                : []),
              "-Дай правый.",
              "+Усто, у меня денег только на машину.",
              "-Хорошо. Тогда ты мне почитаешь. Очки дома оставил.",
              "+«Бобо, у меня второй выпал». И ещё семь фотографий.",
              "-Семь? А я одну и ту же открываю со вчера.",
              "+Вот так. Пальцем вбок.",
              "+Усто. Ботинок.",
              "-А, да. Держи вот тут крепко.",
            ],
            "fj_sharif_fixed",
          );
        else if (!f.fj_sharif_call && f.fj_sharif_tested)
          this.talk(
            p,
            [
              "+Теперь не слышно?",
              "-Слышно. Только теперь я тебя с остальными путаю.",
              "*Бобо, это он тебя научил?",
              "-Он. Смотри, какой молодой.",
              "*Бобо, ты потолок показываешь.",
            ],
            "fj_sharif_call",
          );
        else
          p.toastMsg(
            f.fj_sharif_call
              ? "Под телефоном подставка из каблука."
              : "Шариф кивает на доски над головой.",
            warm,
          );
      }
    }
    if (id === "k_sill_01") {
      if (
        !this.returned &&
        z.cx >= 373 &&
        z.bottom === 208 &&
        z.body.onGround(p.map)
      ) {
        this.returned = true;
        for (let i = 9; i <= 22; i++) p.map.set(i, 14, T.ONEWAY);
        sound.sfx("lever");
      }
      for (let i = this.echoes.length - 1; i >= 0; i--) {
        const e = this.echoes[i]!;
        const dt = this.t - e.start - echoDelay(e.index);
        if (dt === 0) sound.sfx("clink", tones[e.index], 0.32);
        if (dt >= 10) this.echoes.splice(i, 1);
      }
      if (!f.fj_watermark && p.input.pressed("up") && !p.modal) {
        const index = parts.findIndex((_, i) =>
          this.near(p, 56 + i * 32, 240, 15),
        );
        if (index >= 0) {
          this.echoes.push({ index, start: this.t });
          sound.sfx("clink", tones[index], 0.7);
          p.input.consume();
          const result = strike(this.notes, index);
          if (result === "open") {
            f.fj_watermark = 1;
            p.autosave();
            p.toastMsg("Из-за решётки вернулись три удара.", cold);
          } else if (result === "retry")
            p.toastMsg("Удары наложились. Снова тихо.", warm);
          else p.toastMsg(this.notes.map((n) => parts[n]).join(" · "), cold);
        }
      }
    }
  }
  override lights(p: Play) {
    const add = (x: number, y: number, r: number, color = warm) =>
      p.lightLayer.add(x, y, r, color, 0.52, 0.08);
    switch (p.def.id) {
      case "k_sharif_shop":
        add(280, 152, 135);
        add(99, 145, 86);
        break;
      case "k_sharif_arch":
        add(440, 474, 93);
        add(995, 469, 94);
        add(721, 224, 125);
        add(220, 350, 90, cold);
        break;
      case "k_resonance_01":
        add(248, 128, 91);
        add(251, 693, 113, cold);
        break;
      case "k_sill_01":
        add(91, 193, 95, cold);
        add(442, 158, 93);
        break;
    }
  }
  override render(c: C, p: Play, x: number, y: number) {
    const f = p.save.flags;
    c.save();
    c.translate(x, y);
    const hint = (u: number, v: number, s: string, r = 23) => {
      if (this.near(p, u, v, r)) prompt(p, x + u, y + v - 42, s);
    };
    if (p.def.id === "k_sharif_shop") {
      rect(c, 56, 76, 368, 9, ink);
      rect(c, 56, 78, 368, 3, "#86563b");
      for (const u of [62, 193, 384]) {
        rect(c, u, 84, 9, 156, ink);
        rect(c, u + 2, 86, 4, 154, "#835638");
        for (let i = 0; i < 24; i++)
          rect(c, u + 5 + i, 103 - i, 4, 5, "#634032");
      }
      for (let j = 0; j < 3; j++) {
        rect(c, 74, 124 + 29 * j, 118, 5, "#a16947");
        for (let k = 0; k < 6; k++) boot(c, 80 + 18 * k, 124 + 29 * j);
      }
      lamp(c, 100, 84, 46);
      lamp(c, 280, 84, 54);
      rect(c, 230, 206, 143, 8, "#a06b49");
      rect(c, 230, 214, 143, 3, ink);
      for (const u of [235, 351]) rect(c, u, 217, 8, 23, "#5a372b");
      boot(c, 260, 206);
      boot(c, 334, 206);
      const nod = Math.round(Math.sin(this.t * 0.09));
      rect(c, 294, 183, 18, 23, "#325858");
      rect(c, 297, 169 + nod, 13, 15, "#d99867");
      rect(c, 295, 167 + nod, 17, 5, "#417274");
      rect(c, 295, 170 + nod, 17, 1, warm);
      rect(c, 298, 174 + nod, 2, 2, ink);
      rect(c, 296, 179 + nod, 11, 7, "#ebe0bf");
      rect(c, 288, 190 + nod, 14, 5, "#c4875b");
      if (f.fj_sharif_call) rect(c, 282, 200, 15, 6, "#7c422c");
      rect(
        c,
        282,
        188 + nod,
        f.fj_sharif_fixed ? 14 : 7,
        f.fj_sharif_fixed ? 8 : 14,
        "#8df3eb",
      );
      for (let i = 0; i < 4; i++)
        rect(
          c,
          80 + i * 3,
          233 - i - (this.t % 30 < 5 ? 2 : 0),
          21,
          4,
          "#efdaaf",
        );
      const move = this.firstVisit ? Math.min(40, this.t) : 40;
      const bench = 85 - move * 2;
      rect(c, 14, 222, bench, 4, "#794c33");
      for (let i = 0; i < 4; i++) boot(c, 15 + i * 18 + move * 2, 222 - move);
      hint(87, 240, "Листки", 32);
      hint(282, 240, "Поговорить", 39);
    } else if (p.def.id === "k_sharif_arch") {
      for (let u = 480; u < 960; u += 16) {
        rect(c, u, 252, 15, 4, "#a6744c");
        rect(c, u + 2, 252, 2, 2, ink);
      }
      for (const u of [489, 704, 928]) lamp(c, u, 48, 91);
      for (const u of [400, 975]) {
        const left = u < 500;
        rect(c, u, 439, 8, 73, "#573528");
        rect(c, u - 17, 437, 48, 6, "#b88452");
        for (let n = 0; n < 18; n++)
          rect(c, u + 6 + n, 460 - n, 4, 4, "#71452d");
        lamp(c, u + 21, 442, 21);
        for (let k = 0; k < 3; k++) boot(c, u + 11 + k * 15, 512);
        rect(c, left ? 455 : 960, 510, left ? 24 : 20, 2, warm);
      }
      if (this.clap > 0 && this.clap < 6) {
        const px = p.player.cx;
        for (let j = 0; j < 4; j++)
          rect(c, px - 6 + j * 4, 258 + 6 - this.clap + j, 1, 2, warm);
        rect(c, px, 250, 7, 2, warm);
      }
      for (let i = 0; i < 5; i++)
        rect(
          c,
          146 + i * 12,
          300 + ((this.t * 2 + i * 47) % 149),
          1,
          4,
          "#71cddf",
        );
    } else if (p.def.id === "k_resonance_01") {
      for (const u of [183, 310]) {
        rect(c, u, 32, 2, 752, "#6b5651");
        for (let j = 0; j < 60; j++)
          rect(c, u - 1, 55 + j * 12, 4, 2, "#c5945b");
      }
      rect(c, 176, 59, 143, 6, "#5d402e");
      rect(c, 176, 59, 143, 2, "#a6754b");
      for (const u of [183, 310]) {
        rect(c, u - 5, 55, 12, 12, ink);
        rect(c, u - 3, 57, 8, 8, "#af7950");
        rect(c, u, 60, 2, 2, ink);
      }
      lamp(c, 246, 65, 53);
      lamp(c, 160, 624, 54);
      for (let i = 0; i < 4; i++) boot(c, 371 + i * 17, 240);
    } else {
      lamp(c, 399, 64, 48);
      for (let i = 0; i < 3; i++) {
        const u = 56 + 32 * i,
          col = ["#c09262", "#b2a4cd", "#ed8248"][i]!;
        rect(c, u - 9, 211, 18, 29, ink);
        rect(c, u - 7, 215, 14, 22, col);
        for (let j = 0; j <= i; j++) rect(c, u - 5 + 4 * j, 220, 2, 9, ink);
        for (const e of this.echoes) {
          if (e.index !== i) continue;
          const age = this.t - e.start,
            delay = echoDelay(i);
          if (age < 6 || age >= delay) {
            drawGlow(c, col, u, 220, 35);
            rect(c, u - 7, 211, 14, 2, age < 6 ? warm : cold);
          } else {
            // Out and back on the same track. A second flash matches the quieter return.
            const h = Math.min(age, delay - age);
            rect(c, u - 5, 210 - h, 10, 2, age * 2 < delay ? warm : cold);
          }
        }
        if (!f.fj_watermark) hint(u, 240, parts[i]!, 15);
      }
      if (this.returned)
        for (let i = 9; i < 23; i++) rect(c, i * 16, 224, 15, 4, cold);
      drawText(c, "I   II   III", 87, 180, { align: "center", color: cold });
    }
    c.restore();
  }
}
