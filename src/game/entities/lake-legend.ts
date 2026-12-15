import data from "../../../docs/first-journey/production/lake.json";
import { Entity } from "../entity";
import type { Play } from "../play";
import { shoreVisit } from "../shore-visit";
import { prompt } from "./items";
import { drawGlow } from "../../gfx/light";
import { drawText } from "../../gfx/font";
import { drawPanel, menuItem } from "../../ui/kit";
import { DialogModal, registerSpeaker } from "../../ui/dialog";
import { okOrBack, type Modal } from "../../ui/modal";
import { sound } from "../../audio/sound";
type C = CanvasRenderingContext2D;
const lang = (p: Play) =>
  p.game.settings.lang === "tg" ? 1 : p.game.settings.lang === "en" ? 2 : 0;
type Block = keyof typeof data.blocks;
const beats = [48, 64, 83, 106];
const silver = "#d6f6ed";
function horse(c: C, x: number, y: number, t: number, walk = false) {
  c.save();
  c.translate(Math.round(x), Math.round(y));
  const col = "#d9e4ea",
    shade = "#819bb6";
  const fill = (x: number, y: number, w: number, h: number, v = col) => {
    c.fillStyle = v;
    c.fillRect(x, Math.round(y), w, h);
  };
  const nod = walk ? Math.sin(t * 0.1) * 2 : Math.min(6, t * 0.09);
  for (const [i, u] of [-15, 7, -10, 12].entries()) {
    const f = walk ? Math.sin(t * 0.13 + i * Math.PI * 0.5) : 0;
    const leg =
      !walk && i === 3 && t < 48
        ? Math.round(Math.sin(t * 0.5))
        : Math.round(f * 3);
    fill(u, -20, 4, 10, i < 2 ? shade : col);
    fill(
      u + leg,
      -11,
      3,
      10 - Math.max(0, Math.round(f * 3)),
      i < 2 ? shade : col,
    );
    fill(u + leg, -3 - Math.max(0, Math.round(f * 3)), 5, 3, "#537784");
  }
  for (let i = 0; i < 12; i++)
    fill(-19 - Math.floor(i * 0.6), -26 + i, 5, 5, shade);
  fill(-19, -26, 7, 9, shade);
  fill(-18, -28, 35, 11);
  fill(-14, -30, 27, 14);
  fill(-11, -18, 18, 3, shade);
  fill(-11, -30, 23, 2, "#fffcea");
  fill(-15, -26, 3, 2, "#fffcea");
  fill(-8, -19, 17, 2, "#b1cad3");
  fill(6, -24, 3, 5, "#aac4d2");
  fill(3, -21, 2, 2, "#aac4d2");
  for (let i = 0; i < 12; i++) fill(7 + i, -28 - i + nod, 9, 10);
  fill(15, -41 + nod, 11, 9);
  fill(22, -37 + nod, 8, 7);
  fill(26, -34 + nod, 5, 5, shade);
  fill(16, -46 + nod, 3, 6);
  fill(21, -45 + nod, 2, 5);
  fill(22, -39 + nod, 2, 2, "#202337");
  fill(29, -33 + nod, 1, 1, "#172032");
  fill(24, -30 + nod, 4, 1, shade);
  fill(24, -39 + nod, 3, 2, "#fffcea");
  for (let i = 0; i < 7; i++) fill(13 - i, -40 + i * 2 + nod, 4, 5, "#fff4d8");
  c.restore();
}

class LakeTalk implements Modal {
  done = false;
  choice = 0;
  ready = 0;
  block: Block = "isk.begin";
  dialog?: DialogModal;
  wait = 0;
  constructor(
    p: Play,
    readonly event: LakeLegend,
  ) {
    for (const key of ["traveller", "iskandar"] as const)
      registerSpeaker(key, data.labels[key][lang(p)]!, silver, 0.8);
    this.read(p, "isk.begin");
  }
  get quietHud() {
    return true;
  }
  get tapAdvance() {
    return !!this.dialog;
  }
  read(p: Play, id: Block) {
    this.block = id;
    this.dialog = new DialogModal(
      data.blocks[id].map((row) => ({
        who: row[0]!,
        text: row[lang(p) + 1]!,
        silent: id === "isk.touch",
      })),
      () => {
        this.dialog = undefined;
        if (id === "isk.begin") this.ready = 9;
        if (id === "isk.leave") {
          this.done = true;
          this.event.walk = 1;
          this.event.lastX = p.player.cx;
          p.save.flags.fj_rare_isk = shoreVisit(3, "complete");
          p.autosave();
        } else if (id !== "isk.begin") this.wait = id === "isk.touch" ? 24 : 91;
      },
    );
  }
  update(p: Play) {
    const a = p.input;
    if (a.pressed("back") || a.pressed("pause")) {
      this.done = true;
      this.event.approach = 0;
      a.consume();
      return;
    }
    if (this.dialog) {
      this.dialog.update(p);
      return;
    }
    if (this.wait > 0) {
      const touch = this.block === "isk.touch";
      if (!touch) {
        this.event.approach++;
        if (this.wait === 90) sound.sfx("splash", 0.76, 0.23);
      }
      if (--this.wait === 0) {
        this.read(p, touch ? "isk.leave" : "isk.touch");
        a.consume();
      }
      return;
    }
    if (this.ready > 0) {
      this.ready--;
      return;
    }
    if (a.pressed("up") || a.pressed("down")) this.choice = 1 - this.choice;
    if (okOrBack(a) === "ok") {
      this.read(p, this.choice ? "isk.sit" : "isk.whistle");
      a.consume();
    }
  }
  render(c: C, p: Play) {
    if (this.dialog) {
      this.dialog.render(c, p);
      return;
    }
    if (this.wait > 0) {
      if (this.wait < 48 && this.wait > 6 && this.block !== "isk.touch")
        drawText(c, data.labels.breath[lang(p)]!, 240, 62, {
          align: "center",
          color: silver,
          outline: "#161326",
        });
      return;
    }
    drawPanel(c, 130, 36, 220, 66);
    [data.labels.whistle, data.labels.sit].forEach((v, i) =>
      menuItem(c, v[lang(p)]!, 149, 52 + i * 23, this.choice === i, {
        barW: 182,
      }),
    );
  }
}

export class LakeLegend extends Entity {
  phase = -30;
  approach = 0;
  walk = 0;
  lastX = 0;
  followed = 0;
  private near(p: Play) {
    const z = p.player;
    return (
      z.bottom === (data.anchor.y + 1) * 16 &&
      Math.abs(z.cx - (data.anchor.x * 16 + 8)) <= data.anchor.radiusPx &&
      z.body.onGround(p.map)
    );
  }
  override update(p: Play) {
    const z = p.player;
    if (this.walk) {
      if (++this.walk > 420) {
        this.dead = true;
        return;
      }
      if (
        !p.save.flags.fj_isk_walk &&
        z.cx > this.lastX &&
        z.cx >= 256 &&
        z.body.onGround(p.map) &&
        p.input.down("right") &&
        z.state === "normal"
      ) {
        this.followed += Math.min(3, z.cx - this.lastX);
        if (this.followed >= 28) {
          p.save.flags.fj_isk_walk = 1;
          p.autosave();
        }
      }
      this.lastX = z.cx;
      return;
    }
    if (
      p.modal ||
      p.game.fading ||
      p.bossActive ||
      p.respawnT ||
      z.state !== "normal"
    )
      return;
    if (
      this.phase < 0 &&
      (!z.body.onGround(p.map) || Math.abs(z.body.vx) > 0.1 || z.cx < 256)
    ) {
      this.phase = -30;
      return;
    }
    if (this.phase < 157) this.phase++;
    const i = beats.indexOf(this.phase);
    if (i >= 0) {
      sound.sfx("step", 0.65 + i * 0.14, 0.7);
      if (!i) p.toastMsg(data.labels.foot[lang(p)]!, silver);
    }
    if (this.phase === 157 && this.near(p) && p.input.pressed("up")) {
      p.input.consume();
      p.modal = new LakeTalk(p, this);
    }
  }
  override render(c: C, p: Play, x: number, y: number) {
    if (this.phase < 0) return;
    c.save();
    c.translate(x, y);
    c.globalAlpha = Math.min(
      1,
      (this.phase + 1) / 36,
      Math.max(0, (420 - this.walk) / 100),
    );
    drawGlow(c, "#92ddff", 148, 193, 45);
    for (let k = -10; k < 11; k += 2) {
      const w = Math.round(Math.sqrt(121 - k * k));
      c.fillStyle = silver;
      c.fillRect(
        148 - w + Math.round(Math.sin(this.t * 0.05 + k) * 3),
        196 + k,
        2 * w,
        1,
      );
    }
    for (const [i, t] of beats.entries())
      if (this.phase >= t) {
        c.strokeStyle = silver;
        c.lineWidth = 2;
        c.beginPath();
        c.arc(131 + i * 29, 171 + (i % 2) * 2, 3, -0.3, 3.4);
        c.stroke();
      }
    if (this.phase > 106) {
      c.fillStyle = "#583726";
      c.fillRect(260, 182, 13, 10);
      c.fillStyle = "#d8a063";
      c.fillRect(261, 183, 11, 4);
      c.fillRect(266, 186, 2, 4);
    }
    if (this.walk) {
      // Each hoof lands on the bridge, the rock or the lower shore. No physical platform.
      const pos = Math.round(239 + this.walk * 0.49);
      const ground = (u: number) => (u < 256 ? 176 : u < 304 ? 192 : 240);
      for (let u = 239; u < pos; u += 11) {
        c.fillStyle = "#b1cbc8";
        c.fillRect(u, ground(u) - 2, 4, 2);
        if (u > 260) c.fillRect(u + 3, ground(u + 3) - 3, 2, 2);
      }
      c.save();
      c.globalAlpha *= 0.82;
      horse(c, pos, ground(pos), this.walk, true);
      c.restore();
    } else if (this.approach)
      horse(c, 198 + Math.min(41, this.approach), 176, this.approach);
    c.restore();
    if (this.phase === 157 && !p.modal && !this.walk && this.near(p))
      prompt(p, x + 280, y + 148, data.labels.talk[lang(p)]!);
  }
}

/** Local, noncollectible reminder on the dry edge of the jetty. */
export class ShoreApple extends Entity {
  override render(c: C, _p: Play, x: number, y: number) {
    c.fillStyle = "#3c1830";
    c.fillRect(x + 232, y + 174, 12, 2);
    c.fillStyle = "#d53a38";
    c.fillRect(x + 234, y + 168, 6, 7);
    c.fillRect(x + 233, y + 169, 3, 4);
    c.fillRect(x + 239, y + 172, 2, 2);
    c.fillStyle = "#ffe3a1";
    c.fillRect(x + 238, y + 169, 2, 3);
    c.fillRect(x + 237, y + 170, 2, 1);
    c.fillStyle = "#aee599";
    c.fillRect(x + 236, y + 166, 3, 2);
    c.fillRect(x + 233, y + 165, 4, 2);
  }
}
