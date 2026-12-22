import { TILE } from "../../config";
import { SHARIF_BOOT, sharifBootProof } from "../../story/expedition-sharif-boot";
import { SHARIF_FAMILY_CALL, SHARIF_SHOP_WORDS, sharifShopDialogue } from "../../story/expedition-sharif-shop";
import { Entity } from "../entity";
import type { Play } from "../play";
import { DialogModal, registerSpeaker } from "../../ui/dialog";
import { prompt } from "./items";
import { drawGlow } from "../../gfx/light";
import { drawText } from "../../gfx/font";
import { sound } from "../../audio/sound";
import { T } from "../../engine/tilemap";
import { makeCanvas } from "../../gfx/canvas";
import { registerFace } from "../../gfx/portraits";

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
// A small, independently drawn 4x sprite. Cache the finite idle frames;
// the world-space footprint, interaction distance and save flags stay unchanged.
const sharifFrames = new Map<number, HTMLCanvasElement>();
function sharifFrame(nod: boolean, blink: boolean, fixed: boolean, calling: boolean): HTMLCanvasElement {
  const key = Number(nod) | (Number(blink) << 1) | (Number(fixed) << 2) | (Number(calling) << 3);
  const cached = sharifFrames.get(key);
  if (cached) return cached;
  const image = makeCanvas(144, 176);
  const g = image.getContext("2d")!;
  g.scale(4, 4);
  const outline = "#302330", skin = "#ca946a", skinLight = "#efbe88", shadow = "#936044";
  const cloth = "#386467", clothLight = "#65918a", clothDark = "#26454b";
  const leather = "#95613f", leatherDark = "#64402e", brass = "#e7b879";
  const poly = (col: string, points: number[]) => {
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(points[0]!, points[1]!);
    for (let i = 2; i < points.length; i += 2) g.lineTo(points[i]!, points[i + 1]!);
    g.closePath();
    g.fill();
  };
  const box = (col: string, x: number, y: number, w: number, h: number) => {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
  };
  // Body, work shirt and leather apron.
  poly(outline, [14,19,24,17,31,20,35,27,35,43,10,43,9,31,10,24]);
  poly(cloth, [15,20,24,19,30,22,33,28,33,42,12,42,12,29]);
  poly(clothDark, [26,21,30,23,33,29,33,42,26,42,28,32]);
  poly(clothLight, [15,21,20,20,16,25,14,31,12,29]);
  poly(leatherDark, [16,26,25,25,30,42,13,42]);
  poly(leather, [17,27,24,27,28,41,15,41]);
  poly("#b17a50", [17,27,19,27,17,39,15,41]);
  box(leatherDark, 20, 35, 6.5, 5.5);
  box("#b67e52", 20.5, 35.5, 5.5, 1);
  for (let i = 0; i < 5; i++) box(brass, 16 + i * 2.4, 40, 0.7, 0.5);
  // Apron straps, tool pocket and narrow scarf.
  poly("#d3a476", [15,22,17,21,21,28,19,29]);
  poly(leatherDark, [26,20,28,21,24,28,22,28]);
  box(brass, 19, 27, 1.5, 1.5);
  box("#655b59", 23, 32, 1.2, 6);
  box(brass, 22.75, 32, 1.7, 2.2);
  poly("#713e3b", [14,19,21,20,27,19,28,23,21,25,14,23]);
  poly("#bc7259", [14,20,21,21,27,20,26,21.4,20,23]);
  // Head moves separately from the shoulders.
  g.save();
  g.translate(0, nod ? 0.75 : 0);
  poly(outline, [12,6,25,4,30,8,30,17,26,22,18,23,13,20,11,15,9,14,10,12,11,8]);
  poly(shadow, [12,8,25,6,28,9,28,17,25,20,18,21,13,18,12,15,10,13]);
  poly(skin, [13,8,23,7,26,10,25,17,22,19,15,17,13,14,10.5,13,13,11]);
  poly(skinLight, [13,9,20,8,23,10,20,11,14,11,12,13,11,13]);
  poly("#e0ad7b", [14,14,18,13,21,14,21,16,18,17,14,16]);
  // Ear, eyebrow, expressive eye, nose and age lines.
  poly(skin, [25,11,28,11,28,15,25,16,24,14]);
  box(shadow, 26, 12, 0.75, 2.5);
  poly("#59423e", [12.5,10.8,17.2,10.1,19,11,17,11.5,13,11.8]);
  if (blink) box("#412d32", 13.5, 12.5, 3, 0.65);
  else {
    box("#f5d4a1", 13.5, 12, 3.4, 1.6);
    box(outline, 13.8, 12, 1.2, 1.8);
    box("#fff0cc", 14, 12, 0.5, 0.5);
  }
  poly(shadow, [12,12,10,13.5,12.5,14.2,13.8,13.7]);
  box("#b7795a", 18, 13.7, 2, 0.55);
  // Salt-and-pepper beard, moustache and a small smile.
  poly("#53454a", [12,15,15,15.5,17,17,22,16.5,25,13.5,26,17.5,24,21,20,22.5,15,21,12,18]);
  poly("#a99b8c", [13,17.5,16,18.5,18,18,21,19,24,17,23,20,20,21.3,15,20]);
  poly("#766962", [13,18,16,20,17,19,19,21,21,19,23,18,22,21,19,22,15,21]);
  box("#432e30", 14.5, 16.5, 3, 0.65);
  box("#e4b88d", 15.25, 17.25, 2.1, 0.6);
  // Embroidered local skullcap; preserve the original teal identity.
  poly(outline, [11,6,12,3,17,1.5,24,2,29,4.5,30,8.5,24,9,17,8.5,11,8]);
  poly(clothDark, [12,6,13,3.5,18,2.5,24,3,28,5,28.5,7.5,12,7.5]);
  poly(clothLight, [13,4.2,18,2.8,24,3.3,27,4.8,23,5,17,4.2]);
  box(brass, 12, 6.75, 16.5, 0.75);
  for (let i = 0; i < 4; i++) {
    const x = 14.5 + 3.4 * i;
    poly("#e4c7a0", [x,4.6,x+1,3.9,x+2,4.6,x+1,5.7]);
  }
  g.restore();
  // Rolled sleeve and hand; the original repair/call state remains visible.
  poly(outline, [11,24,15,26,14,31,9,35,5,34,4,30,7,27]);
  poly("#bdb79e", [11,25,14,27,12,31,8,33,5,31,8,28]);
  poly("#eee1bd", [10,26,12,27,10,29,7,30,7,28]);
  poly(skin, [6,29,9,30,7,34,3,34.5,2,32,3,30]);
  box(skinLight, 3, 30, 3.4, 1);
  const phoneY = nod ? 26.75 : 26;
  if (calling) {
    poly(leatherDark, [1,38,10,38,13,43,0,43]);
    box(leather, 1, 39, 10, 2);
  }
  if (fixed) {
    box(outline, 0.5, phoneY + 4, 13.5, 7.5);
    box("#428a89", 1.5, phoneY + 5, 11.5, 5.25);
    box("#b9ebe0", 2, phoneY + 5.5, 10.5, 1);
    if (calling) {
      box("#d6ae87", 6, phoneY + 6.5, 3, 2.5);
      box("#54454e", 6.5, phoneY + 6, 2.5, 0.9);
    }
  } else {
    box(outline, 2, phoneY, 7, 13);
    box("#5b9291", 2.8, phoneY + 1.4, 5.4, 9.8);
    box("#a2d9d0", 3.4, phoneY + 2, 4.1, 1);
    box("#b1c3b6", 4.7, phoneY + 11.7, 1.7, 0.5);
  }
  sharifFrames.set(key, image);
  return image;
}
function drawSharif(c: C, t: number, fixed: boolean, calling: boolean, x=281, y=163): void {
  const frame = sharifFrame(t % 56 >= 28, t % 173 < 5, fixed, calling);
  c.drawImage(frame, x, y, 36, 44);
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
function registerSharifSpeakers(): void {
  registerFace("sharif", { skin: "#ca946a", hair: "#736660", beard: "short", beardColor: "#a99b8c", hat: "tubeteika", hatColor: "#386467", hatColor2: "#e7b879", cloth: "#95613f", cloth2: "#bdb79e", old: true, smile: true }, warm);
  registerSpeaker("sharif", "Шариф", warm, 0.84);
  registerSpeaker("grandchild", "Внучка", cold, 1.3);
}

class SharifConversation extends DialogModal {
  constructor(script:ConstructorParameters<typeof DialogModal>[0],complete:(p:Play)=>void,private readonly cancel:()=>void) {
    super(script,complete);
  }
  override update(p:Play):void {
    if(p.input.pressed('back')){
      this.done=true;
      this.cancel();
      p.input.consume();
      return;
    }
    super.update(p);
  }
}

/** The single grounded Expedition actor; fixtures are painted by the room. */
export class ExpeditionSharif extends Entity {
  readonly id='sharif';
  talking=false;
  constructor(tx:number,ty:number){
    super();
    this.w=36;this.h=44;
    this.px=this.x=(tx+.5)*TILE-this.w/2;
    this.py=this.y=(ty+1)*TILE-this.h;
    registerSharifSpeakers();
  }
  private inReach(p:Play):boolean {
    const pl=p.player;
    return pl.state==='normal'&&pl.onGround&&!pl.inWater&&Math.abs(pl.bottom-(this.y+this.h))<=2&&Math.abs(pl.cx-this.cx)<39;
  }
  override update(p:Play):void {
    if(p.modal||!p.input.pressed('up')||!this.inReach(p))return;
    const f=p.save.flags,words=SHARIF_SHOP_WORDS[p.game.settings.lang];
    const fixed=sharifBootProof(f[SHARIF_BOOT.fixed]),called=sharifBootProof(f[SHARIF_FAMILY_CALL]);
    if(called||fixed&&!sharifBootProof(f[SHARIF_BOOT.tested])){
      p.input.consume();
      p.toastMsg(called?words.done:words.waiting,warm);
      return;
    }
    const phase=fixed?'family':'repair';
    this.talking=true;
    p.input.consume();
    p.modal=new SharifConversation(sharifShopDialogue(p.game.settings.lang,phase,f),host=>{
      this.talking=false;
      const flags=host.save.flags;
      if(!sharifBootProof(flags[SHARIF_FAMILY_CALL])){
        if(phase==='repair'&&!sharifBootProof(flags[SHARIF_BOOT.fixed])){
          // A legacy test without a repaired boot cannot attest this new repair.
          if(sharifBootProof(flags[SHARIF_BOOT.tested]))Reflect.deleteProperty(flags,SHARIF_BOOT.tested);
          flags[SHARIF_BOOT.fixed]=1;
        }else if(phase==='family'&&sharifBootProof(flags[SHARIF_BOOT.fixed])&&sharifBootProof(flags[SHARIF_BOOT.tested])){
          flags[SHARIF_FAMILY_CALL]=1;
        }else return;
        host.autosave();
        sound.sfx('clink',0.9,0.35);
      }
    },()=>{this.talking=false;});
  }
  override render(c:C,p:Play,x:number,y:number):void {
    const flags=p.save.flags;
    drawSharif(c,this.t,sharifBootProof(flags[SHARIF_BOOT.fixed]),sharifBootProof(flags[SHARIF_FAMILY_CALL]),x,y);
    if(!p.modal&&this.inReach(p))prompt(p,x+this.w/2,y-4,SHARIF_SHOP_WORDS[p.game.settings.lang].talk);
  }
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
    registerSharifSpeakers();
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
      drawSharif(c, this.t, !!f.fj_sharif_fixed, !!f.fj_sharif_call);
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
