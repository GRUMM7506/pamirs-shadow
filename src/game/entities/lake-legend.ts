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
import { makeCanvas } from "../../gfx/canvas";
type C = CanvasRenderingContext2D;
const lang = (p: Play) =>
  p.game.settings.lang === "tg" ? 1 : p.game.settings.lang === "en" ? 2 : 0;
type Block = keyof typeof data.blocks;
const beats = [48, 64, 83, 106];
const silver = "#d6f6ed";
// The white horse has its own high-resolution anatomy and a finite gait
// cycle. Only the visual layer changes; scene timing and hoof contact
// coordinates in the shoreline sequence stay the same.
const horseFrames = new Map<number, HTMLCanvasElement>();
function horseFrame(key: number, walk: boolean): HTMLCanvasElement {
  const cached = horseFrames.get(key);
  if (cached) return cached;
  const canvas = makeCanvas(272, 208);
  const g = canvas.getContext("2d")!;
  g.scale(4,4);
  g.translate(34,50);
  const phase = walk ? (key-16) * Math.PI * 2 / 12 : 0;
  const nod = walk ? Math.sin(phase) * 1.4 : key % 8;
  const outline = "#455d72", dark = "#8299ad", mid = "#b7ced7", light = "#e0eceb", cream = "#fff5df";
  const poly = (color: string, a: number[]) => {
    g.fillStyle=color;
    g.beginPath(); g.moveTo(a[0]!,a[1]!);
    for(let i=2;i<a.length;i+=2)g.lineTo(a[i]!,a[i+1]!);
    g.closePath();g.fill();
  };
  const stroke = (color:string, width:number, a:number[]) => {
    g.strokeStyle=color; g.lineWidth=width;g.lineJoin="round";g.lineCap="round";
    g.beginPath();g.moveTo(a[0]!,a[1]!);
    for(let i=2;i<a.length;i+=2)g.lineTo(a[i]!,a[i+1]!);
    g.stroke();
  };
  const oval = (color:string,x:number,y:number,rx:number,ry:number) => {
    g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill();
  };
  const leg = (u:number, hind:boolean, far:boolean, offset:number) => {
    const s=walk?Math.sin(phase+offset):!far&&!hind&&key>=8?0.5:0;
    const swing=s*4;
    const lift=walk?Math.max(0,s)*4:!far&&!hind&&key>=8?1:0;
    const bend=u+(hind?-2:1)+swing*.65;
    const hoof=u+swing;
    stroke(outline,4.7,[u,-22,bend,-11,hoof,-2-lift]);
    stroke(far?dark:light,3.2,[u,-22,bend,-11,hoof,-2-lift]);
    stroke(far?mid:cream,.7,[u-.7,-21,bend-.7,-11,hoof-.7,-3-lift]);
    poly("#526d7f",[hoof-1.9,-3-lift,hoof+2.2,-3-lift,hoof+3,-.2-lift,hoof-2.2,-.2-lift]);
  };
  // Tail and far legs are behind the barrel of the body.
  const tail=walk?Math.sin(phase)*2:Math.sin(nod*.6)*1.3;
  poly(outline,[-15,-29,-23,-25,-26+tail,-16,-30+tail,-12,-28+tail,-8,-22,-14,-18,-22]);
  poly(dark,[-17,-27,-22,-23,-25+tail,-16,-28+tail,-10,-23,-15,-19,-23]);
  stroke(cream,.75,[-19,-25,-23,-21,-25+tail,-14]);
  leg(-12,true,true,Math.PI);leg(10,false,true,0);
  // Rounded rump, rib cage, and the chest under the neck.
  poly(outline,[-20,-25,-16,-30,-7,-32,4,-30,13,-33,19,-29,18,-20,11,-15,-10,-15,-18,-18]);
  poly(mid,[-18,-24,-15,-29,-7,-30.5,4,-28.5,12,-31,17,-28,16,-21,10,-16.5,-9,-16.5,-16,-19]);
  poly(light,[-17,-25,-12,-29,-7,-29.5,3,-27.5,12,-30,15,-26,10,-22,0,-22,-9,-19,-15,-21]);
  poly(dark,[-16,-20,-9,-17,4,-17,10,-20,7,-16.5,-10,-16.5]);
  stroke(cream,1.15,[-15,-27,-9,-29,-3,-28,4,-27.5,9,-28.5]);
  leg(-15,true,false,0);leg(12,false,false,Math.PI);
  // Neck and head, with a separate nod and an illuminated mane.
  g.save();g.translate(0,nod);
  poly(outline,[8,-24,7,-31,12,-40,18,-45,25,-44,28,-39,32,-35,31,-29,25,-27,21,-31,18,-27,15,-22]);
  poly(mid,[9,-25,9,-31,13,-39,18,-43,24,-42,26,-38,30,-34,29,-30,25,-29,21,-33,17,-27,14,-23]);
  poly(light,[11,-26,12,-33,17,-41,22,-42,24,-38,27,-35,25,-32,21,-34,17,-29,14,-26]);
  poly(dark,[23,-36,28,-35,30,-34,29,-30,25,-29,23,-31]);
  poly(outline,[17,-43,16,-49,19,-48,21,-43,22,-49,25,-47,25,-42]);
  poly(cream,[17.2,-47.5,19,-46.5,19.4,-43.8,18.2,-43.5]);
  poly(mid,[23,-47.3,24,-46.1,24.3,-43.1,22.8,-43.3]);
  poly(cream,[16,-42,12,-38,10,-32,7,-28,9,-36,12,-42,17,-45,20,-43]);
  for(let i=0;i<5;i++)stroke(mid,.65,[17-i*1.55,-43+i*2.45,15-i*1.5,-39+i*2.25]);
  oval(outline,24.2,-38.6,1.25,.9);
  oval(cream,24.4,-38.9,.42,.33);
  oval("#435363",29.2,-33.1,.65,.45);
  stroke("#72899d",.6,[26.6,-31.2,28.8,-30.9]);
  stroke(cream,.65,[20,-42,21.5,-40.8,22.3,-39.6]);
  g.restore();
  // The restrained saddlecloth is a regional woven accent, not a glow cue.
  poly("#486b76",[-7,-30,6,-29,8,-22,-6,-21,-10,-25]);
  poly("#789ba1",[-6.5,-29.4,5,-28.7,6,-23,-6,-22.2,-8.5,-25]);
  stroke("#f0dbb2",.65,[-8,-25,-6,-22.2,6,-23,5,-28.7]);
  for(let i=0;i<3;i++){const u=-5+i*4;poly("#d9c8a7",[u,-26.5,u+1,-27.5,u+2,-26.5,u+1,-25.5]);}
  horseFrames.set(key,canvas);
  return canvas;
}
function horse(c: C, x: number, y: number, t: number, walk = false) {
  const key=walk?16+Math.floor(t*.13/(Math.PI*2)*12)%12:Math.min(6,Math.round(t*.09))+(t<48&&Math.sin(t*.5)>0?8:0);
  c.drawImage(horseFrame(key,walk),Math.round(x)-34,Math.round(y)-50,68,52);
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
