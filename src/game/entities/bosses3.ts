/**
 * Страж вне песни — Ашт. Хуршед, чабан: большой, тяжёлый и не злой — просто решил, что герой пришёл за барашками.
 * Давит пузом, кидает посох, свистит отаре, катится через всю кошару и швыряется барашками.
 * Его не убивают: выдохшись, он садится пить чай и остаётся в кошаре собеседником.
 */
import { TILE } from '../../config';
import { sound } from '../../audio/sound';
import { PK } from '../../gfx/particles';
import { KHURSHED_ASHT_EYE,drawKhurshedAsht,drawKhurshedPendingTracks,drawKhurshedStandSweep } from '../../gfx/khurshed-asht';
import { Entity } from '../entity';
import type { Play } from '../play';
import { Boss, BOSS_TYPES, Shockwave } from './bosses';
import { Sheep, springOff } from './flock';
import {KHURSHED_RAM_TIERS,KhurshedRam,khurshedRamMouths,khurshedRamPad,type RamMouth,type RamSummonView} from './khurshed-rams';
import {KHURSHED_STAND_FLOOR,KHURSHED_STAND_TIERS,KhurshedStandSweep,standFlight,type StandBeat,type StandPhase,type StandTell} from './khurshed-last-stand';
import { prompt } from './items';
import { Npc,pickTalk } from './npcs';
import {ASHT_FOLD_CHALLENGE,ASHT_FOLD_WORDS} from '../../story/expedition-asht-fold';
import {ASHT_FOLD_LAYOUT,isAuthoredAshtFold} from '../../world/asht-fold-route';
import {atlas,expedition} from '../../world/expedition-mode';
import { test } from '../../story/cond';
import { D, drawFluffy, E, L, penAt, penWhite, R, star } from './wildart';

const ROBE = '#2f7480';
const ROBE2 = '#1c4a54';
const ROBE3 = '#4a9aa2';
const STRIPE = '#e8c85a';
const STRIPE2 = '#a8842e';
const CRIMSON = '#b8303a';
const SASH = '#d0383e';
const SASH2 = '#8a1c24';
const SKIN = '#d29c72';
const SKIN2 = '#a87250';
const CHEEK = '#e48472';
const BEARD = '#4a4048';
const BEARD2 = '#6e6268';
const GREY = '#c0b8c0';
const DARK = '#1a1420';
const BOOT = '#3a2418';
const BOOT2 = '#6a4228';
const PANTS = '#3a3044';
const PANTS2 = '#4e4258';
const WOOD = '#8a6a3a';
const WOOD2 = '#c8a060';
const CAP = '#141018';
const CAPW = '#f4ecd8';

export type KPose = 'stand' | 'squat' | 'air' | 'flat' | 'ball' | 'sit' | 'throw' | 'bump';
/** Лицо: улыбка, сжатые зубы, «о!», звёзды в глазах, щёки надуты (свист), зажмурился, блаженство. */
export type KFace = 'smile' | 'grit' | 'o' | 'dizzy' | 'puff' | 'squeeze' | 'bliss';

/** Чабан в полный рост — родной масштаб рисунка (раньше растягивался в полтора раза). */
export const KHURSHED_SCALE = 1;

type KOpts = {
  white?: boolean;
  crook?: boolean;
  spin?: number;
  dizzy?: boolean;
  tea?: boolean;
  face?: KFace;
  /** Шагает: сапоги по очереди. */
  walk?: boolean;
  /** Свистит в два пальца. */
  whistle?: boolean;
  /** Держит барашка над головой. */
  lamb?: boolean;
  /** Посох занесён за голову (замах броска). */
  cock?: boolean;
  /** Машет белым платком: «хватит!» (0 — не машет). */
  wave?: number;
  /** Раскраснелся (третья фаза). */
  red?: boolean;
  /** Отхлёбывает из пиалы. */
  sip?: boolean;
  /** Моргнул. */
  blink?: boolean;
};

/**
 * Чабан Хуршед. cx/base — середина и земля, f — куда смотрит, t — время анимации.
 * Один рисунок для стража и для собеседника с пиалой.
 */
export function drawKhurshed(ctx: CanvasRenderingContext2D, cx: number, base: number, f: number, pose: KPose, t: number, o: KOpts = {}): void {
  penAt(ctx, cx, base, f, !!o.white);
  if (pose === 'ball') return kBall(o.spin ?? 0, t);
  if (pose === 'flat') return kFlat(t, o);
  if (pose === 'sit') return kSit(t, o);
  kStand(pose, t, o);
}

/** Брюхо-халат: полосатый эллипс, полосы огибают пузо. dx — сдвиг вперёд. */
function kBelly(bx: number, by: number, rx: number, ry: number, shade: boolean): void {
  E(bx, by, rx + 1, ry + 1, DARK);
  const n = Math.ceil(ry);
  for (let j = -n; j < n; j += 2) {
    const v = (j + 1) / ry;
    if (v <= -1 || v >= 1) continue;
    const w = rx * Math.sqrt(1 - v * v);
    const hw = Math.round(w);
    if (hw < 2) continue;
    const y = Math.round(by) + j;
    const x0 = Math.round(bx);
    R(x0 - hw, y, hw * 2, 2, v > 0.55 ? ROBE2 : ROBE);
    // полосы бегут по кругу пуза
    for (let s = 0; s < STRIPES.length; s += 2) {
      const sx = x0 + Math.round(STRIPES[s]! * w);
      R(sx, y, STRIPES[s + 1]! > 1 ? 2 : 1, 2, STRIPES[s + 1]! > 1 ? (v > 0.55 ? STRIPE2 : STRIPE) : CRIMSON);
    }
    // спина в тени, перёд — в блике
    if (shade) R(x0 - hw, y, Math.max(1, Math.round(w * 0.22)), 2, ROBE2);
    if (v < -0.2 && v > -0.75) R(x0 + Math.round(w * 0.45), y, 2, 2, ROBE3);
  }
}
/** Положения полос (доля полуширины) и толщина: 2 — золото, 1 — тонкая малиновая. */
const STRIPES = [-0.78, 2, -0.55, 1, -0.3, 2, -0.05, 1, 0.2, 2, 0.5, 1, 0.72, 2];

/** Голова: лицо, борода, усы, тюбетейка. hx,hy — середина лица. */
/** Где глаз Хуршеда в осях кисти на последнем рисунке — для блика перед ударом. */
const K_EYE = new Float32Array(2);
function kHead(hx: number, hy: number, t: number, face: KFace, o: KOpts, beardSway: number): void {
  K_EYE[0] = hx + 5;
  K_EYE[1] = hy - 3;
  // ухо
  E(hx - 8, hy, 2.5, 3.2, DARK);
  E(hx - 8, hy, 1.6, 2.4, SKIN2);
  // лицо
  E(hx, hy, 11.5, 12, DARK);
  E(hx, hy, 10.6, 11.1, SKIN);
  // лоб с бликом
  R(hx - 3, hy - 9, 7, 2, '#e4b48a');
  R(hx - 9, hy + 2, 3, 5, SKIN2);
  // румянец: в третьей фазе — красный как помидор
  const ch = o.red ? '#e65a4e' : CHEEK;
  if (face === 'puff') {
    E(hx + 6, hy + 3, 4.5, 3.5, ch);
    E(hx - 3, hy + 3, 3, 3, ch);
  } else {
    E(hx + 6, hy + 3, o.red ? 3.4 : 2.6, o.red ? 2.4 : 1.8, ch);
    if (o.red) E(hx - 3, hy + 3, 2.8, 2.2, ch);
  }
  // борода: окладистая, с проседью; качается
  const b = beardSway;
  E(hx + 3 + (b >> 1), hy + 13, 10, 7.4, DARK);
  E(hx + 3 + (b >> 1), hy + 13, 9, 6.5, BEARD);
  R(hx - 2 + b, hy + 18, 11, 2, BEARD);
  R(hx + b, hy + 20, 7, 1, BEARD);
  R(hx + 2 + b, hy + 21, 3, 1, BEARD2);
  // пряди и седина
  for (let i = 0; i < 6; i++) {
    const sx = hx - 3 + i * 2 + (i > 2 ? b : 0);
    R(sx, hy + 10 + (i & 1) * 2, 1, 5 + (i % 3), i % 3 === 1 ? GREY : BEARD2);
  }
  D(hx + 10, hy + 10, GREY);
  // рот
  if (face === 'o') {
    E(hx + 6, hy + 9, 2, 2.4, '#3a1010');
  } else if (face === 'grit') {
    R(hx + 3, hy + 8, 6, 2, '#f4ecd8');
    R(hx + 3, hy + 9, 6, 1, '#c8b8a0');
  } else if (face === 'squeeze') {
    R(hx + 3, hy + 8, 6, 1, '#3a1010');
  } else if (face !== 'puff') {
    // улыбка из-под усов
    R(hx + 3, hy + 8, 5, 2, '#7a2a24');
    R(hx + 4, hy + 9, 3, 1, '#c85a50');
    D(hx + 8, hy + 7, '#7a2a24');
  }
  // усы: густые, концы вниз
  R(hx + 1, hy + 5, 11, 3, DARK);
  R(hx + 2, hy + 5, 9, 2, BEARD);
  R(hx + 3, hy + 5, 3, 1, BEARD2);
  R(hx, hy + 7, 2, 3, DARK);
  R(hx + 11, hy + 7, 2, 3, DARK);
  // нос картошкой
  E(hx + 10, hy + 2, 3.4, 3.2, DARK);
  E(hx + 10, hy + 2, 2.6, 2.4, SKIN);
  R(hx + 9, hy + 3, 3, 1, SKIN2);
  D(hx + 11, hy + 1, '#f0c8a4');
  D(hx + 10, hy + 4, DARK);
  // глаза и брови
  const ey = hy - 3;
  if (face === 'dizzy') {
    for (let ei = 0; ei < 2; ei++) {
      const ex = hx + 2 + ei * 6;
      D(ex - 1, ey - 1, DARK);
      D(ex + 1, ey - 1, DARK);
      D(ex, ey, DARK);
      D(ex - 1, ey + 1, DARK);
      D(ex + 1, ey + 1, DARK);
    }
    R(hx, ey - 4, 4, 1, BEARD);
    R(hx + 6, ey - 4, 4, 1, BEARD);
  } else if (face === 'o') {
    for (let ei = 0; ei < 2; ei++) {
      const ex = hx + 2 + ei * 6;
      R(ex - 1, ey - 1, 3, 3, '#f4ecd8');
      D(ex, ey, DARK);
    }
    R(hx, ey - 5, 4, 2, BEARD);
    R(hx + 6, ey - 5, 4, 2, BEARD);
  } else if (face === 'grit') {
    // сердитые: брови к носу
    for (let ei = 0; ei < 2; ei++) {
      const ex = hx + 2 + ei * 6;
      R(ex - 1, ey, 3, 2, '#f4ecd8');
      D(ex, ey, DARK);
      D(ex, ey + 1, DARK);
    }
    R(hx, ey - 3, 2, 2, BEARD);
    R(hx + 2, ey - 2, 2, 2, BEARD);
    R(hx + 6, ey - 2, 2, 2, BEARD);
    R(hx + 8, ey - 3, 3, 2, BEARD);
  } else if (face === 'squeeze') {
    // зажмурился: «> <»
    for (const [ex, s] of SQUEEZE) {
      D(hx + ex - s, ey - 1, DARK);
      D(hx + ex, ey, DARK);
      D(hx + ex - s, ey + 1, DARK);
    }
    R(hx, ey - 4, 4, 2, BEARD);
    R(hx + 6, ey - 4, 4, 2, BEARD);
  } else {
    // добрые глаза-щёлочки: дуги смеха (или моргнул)
    for (let ei = 0; ei < 2; ei++) {
      const ex = hx + 2 + ei * 6;
      if (o.blink || face === 'bliss' || face === 'puff') {
        // блаженно зажмурился: дуга вниз
        D(ex - 2, ey, DARK);
        R(ex - 1, ey + 1, 3, 1, DARK);
        D(ex + 2, ey, DARK);
      } else {
        // смеётся глазами: «^ ^»
        D(ex - 2, ey + 1, DARK);
        D(ex - 1, ey, DARK);
        R(ex, ey - 1, 1, 1, DARK);
        D(ex + 1, ey, DARK);
        D(ex + 2, ey + 1, DARK);
      }
      // морщинки-лучики
      D(ex + 3, ey + 2, SKIN2);
    }
    // брови: кустистые, с проседью
    R(hx - 1, ey - 4, 5, 2, BEARD);
    R(hx + 6, ey - 4, 5, 2, BEARD);
    D(hx, ey - 4, GREY);
    D(hx + 8, ey - 4, GREY);
    D(hx - 2, ey - 3, BEARD);
    D(hx + 11, ey - 3, BEARD);
  }
  // тюбетейка: чёрная, с белыми «перчинками»; в третьей фазе съехала набок
  const tilt = o.red ? 1 : 0;
  const cy = hy - 13 - tilt;
  R(hx - 7, cy, 15, 5, DARK);
  R(hx - 6, cy - 1 + tilt, 13, 5, CAP);
  R(hx - 6, cy + 3, 13, 1, '#3a2a44');
  for (let i = 0; i < 3; i++) {
    const px = hx - 5 + i * 4;
    D(px, cy + 1, CAPW);
    D(px + 1, cy, CAPW);
    D(px + 1, cy + 2, CAPW);
  }
  void t;
}
const SQUEEZE: readonly [number, number][] = [
  [2, -1],
  [8, 1],
];

/** Рукав с кистью: плечо → кисть; толстый, полосатый, ладонь — светлая. */
function kArm(sx: number, sy: number, hx: number, hy: number, far: boolean): void {
  L(sx - 3, sy - 3, hx - 3, hy - 3, DARK, 7);
  L(sx - 2, sy - 2, hx - 2, hy - 2, far ? ROBE2 : ROBE, 5);
  if (!far) L(sx - 1, sy - 1, hx - 1, hy - 1, STRIPE, 1);
  // обшлаг и кисть
  R(hx - 3, hy - 3, 6, 6, DARK);
  R(hx - 2, hy - 2, 4, 4, far ? SKIN2 : SKIN);
  D(hx + 1, hy - 2, '#e8b896');
}

/** Посох чабана: длинная палка с крюком наверху. x — где держит, y0 — низ, y1 — верх. */
function kCrook(x: number, y0: number, y1: number): void {
  R(x - 1, y1, 3, y0 - y1, DARK);
  R(x, y1, 1, y0 - y1, WOOD);
  // крюк
  R(x - 5, y1 - 3, 7, 3, DARK);
  R(x - 4, y1 - 2, 5, 1, WOOD2);
  R(x - 6, y1 - 2, 3, 6, DARK);
  R(x - 5, y1 - 2, 1, 5, WOOD2);
}

function kStand(pose: KPose, t: number, o: KOpts): void {
  const squat = pose === 'squat';
  const air = pose === 'air';
  const bump = pose === 'bump';
  const face: KFace = o.face ?? (air ? 'o' : bump ? 'squeeze' : squat ? 'grit' : 'smile');
  // дыхание и шаг
  const br = Math.round(Math.sin(t * 0.06) * 0.8);
  const step = o.walk ? Math.round(Math.sin(t * 0.18) * 2) : 0;
  const bob = o.walk ? Math.abs(step) >> 1 : 0;
  const dy = (squat ? 7 : air ? -2 : 0) - bob; // насколько ниже обычного всё тело
  const bfw = bump ? 7 : 0; // пузо вперёд
  // ноги: сапоги с загнутыми носами, широкие шаровары
  if (air) {
    R(-14, -12, 10, 6, DARK);
    R(-13, -11, 8, 4, BOOT);
    R(4, -12, 10, 6, DARK);
    R(5, -11, 8, 4, BOOT);
    D(13, -13, BOOT2);
  } else {
    const k = squat ? 4 : 0;
    // дальняя нога
    R(-15 + step - k, -15 + k, 11, 10 - k, DARK);
    R(-14 + step - k, -14 + k, 9, 9 - k, PANTS);
    R(-16 + step - k, -6, 12, 6, DARK);
    R(-15 + step - k, -5, 10, 5, BOOT);
    D(-5 + step - k, -6, BOOT);
    D(-4 + step - k, -7, DARK);
    // ближняя
    R(1 - step + k, -15 + k, 11, 10 - k, DARK);
    R(2 - step + k, -14 + k, 9, 9 - k, PANTS2);
    R(1 - step + k, -6, 13, 6, DARK);
    R(2 - step + k, -5, 11, 5, BOOT);
    R(3 - step + k, -5, 9, 1, BOOT2);
    D(12 - step + k, -6, BOOT);
    D(13 - step + k, -7, DARK);
  }
  // дальняя рука (за пузом)
  const shY = -57 + dy;
  if (o.lamb) kArm(-10, shY + 2, -4, shY - 30, true);
  else if (air) kArm(-12, shY + 3, -27, shY - 6, true);
  else if (bump) kArm(-12, shY + 3, -24, shY + 14, true);
  else if (o.cock) kArm(-12, shY + 3, -20, shY - 8, true);
  else kArm(-13, shY + 3, -23, shY + 22 + br, true);
  // халат: подол колоколом и пузо
  const hem = -12 + (air ? -4 : 0);
  for (let x = -24; x <= 25; x += 2) {
    const sw = Math.round(Math.sin(t * 0.09 + x * 0.3) * (air ? 2 : 1));
    const yb = hem + sw + (air ? Math.abs(x) >> 3 : 0) + dy;
    R(x + bfw, yb - 16, 2, 16, x < -14 ? ROBE2 : ROBE);
    R(x + bfw, yb, 2, 1, DARK);
  }
  kBelly(3 + bfw, -36 + dy - br, 28 + (squat ? 3 : 0) + (bump ? 2 : 0), 24 + br, true);
  // пояс-платок с узлом спереди, концы болтаются
  {
    const y = -31 + dy;
    const rx = 28 + (squat ? 3 : 0) + (bump ? 2 : 0);
    R(3 + bfw - rx + 1, y, rx * 2 - 2, 5, DARK);
    R(3 + bfw - rx + 2, y + 1, rx * 2 - 4, 3, SASH);
    R(3 + bfw - rx + 2, y + 3, rx * 2 - 4, 1, SASH2);
    const kx = 3 + bfw + Math.round(rx * 0.55);
    R(kx - 3, y - 1, 7, 7, DARK);
    R(kx - 2, y, 5, 5, SASH);
    const s1 = Math.round(Math.sin(t * 0.11) * 1.5);
    const s2 = Math.round(Math.sin(t * 0.11 + 1.3) * 1.5);
    L(kx, y + 5, kx + 1 + s1, y + 14, SASH, 2);
    L(kx + 2, y + 5, kx + 4 + s2, y + 12, SASH2, 2);
    D(kx + 1 + s1, y + 15, STRIPE);
    D(kx + 4 + s2, y + 13, STRIPE);
  }
  // голова: над пузом, борода ложится на грудь
  const hdx = bump ? -2 : air ? 1 : 0;
  const hy = -70 + dy - (air ? 1 : 0) + (bump ? 2 : 0);
  const beardSw = Math.round(Math.sin(t * 0.07) * 1) + (air ? -1 : 0);
  kHead(5 + hdx, hy, t, face, o, beardSw);
  // ближняя рука и посох
  if (o.lamb) {
    // барашек над головой — сейчас полетит
    kArm(14, shY + 4, 10, shY - 30, false);
    drawFluffy(4, shY - 30, 1, t, 0.8, 0, false, true);
  } else if (o.whistle) {
    // два пальца в рот — свист на всю кошару
    kArm(16, shY + 6, 15, hy + 9, false);
    R(14, hy + 7, 2, 4, SKIN);
    D(16, hy + 9, SKIN);
  } else if (pose === 'throw') {
    kArm(16, shY + 5, 33, shY - 10, false);
  } else if (air) {
    kArm(15, shY + 3, 30, shY - 8, false);
  } else if (bump) {
    kArm(16, shY + 4, 5, shY + 20, false);
  } else if (o.cock) {
    // посох занесён за спину
    kArm(14, shY + 4, 4, shY - 16, false);
    if (o.crook) {
      L(4, shY - 16, -22, shY - 4, DARK, 3);
      L(4, shY - 15, -21, shY - 3, WOOD, 1);
      R(3, shY - 22, 3, 7, DARK);
      R(4, shY - 21, 1, 6, WOOD2);
    }
  } else {
    const hx = squat ? 26 : 24;
    const hyy = shY + 20 + br;
    if (o.crook) kCrook(hx + 1, 0, -82 + dy);
    kArm(16, shY + 5, hx, hyy, false);
  }
  if (o.wave) {
    // белый платок: «хватит, сдаюсь»
    const a = Math.sin(o.wave * 0.35);
    const wx = 30;
    const wy = -86 + dy;
    kArm(16, shY + 5, wx - 2, wy + 6, false);
    for (let i = 0; i < 6; i++) R(wx + i, wy - 2 + Math.round(a * i * 0.6), 2, 6 - (i >> 1), i === 5 ? '#c8c0b0' : '#ffffff');
  }
}

function kBall(spin: number, t: number): void {
  // свернулся клубком и катится: полосы бегут по кругу, мелькают шапка, борода и сапоги
  const r = 22;
  const cy = -r;
  K_EYE[0] = 0;
  K_EYE[1] = cy;
  E(0, cy, r + 1, r + 1, DARK);
  E(0, cy, r, r, ROBE);
  E(-4, cy + 4, r - 6, r - 6, ROBE2);
  E(3, cy - 4, r - 8, r - 9, ROBE);
  for (let i = 0; i < 6; i++) {
    const a = spin + (i * Math.PI) / 3;
    const c = Math.cos(a);
    const s = Math.sin(a);
    L(Math.round(c * 6), Math.round(cy + s * 6), Math.round(c * (r - 2)), Math.round(cy + s * (r - 2)), i & 1 ? CRIMSON : STRIPE, i & 1 ? 1 : 2);
  }
  // пояс — кольцом
  const sa = spin + 0.5;
  L(Math.round(Math.cos(sa) * -r * 0.9), Math.round(cy + Math.sin(sa) * -r * 0.9), Math.round(Math.cos(sa) * r * 0.9), Math.round(cy + Math.sin(sa) * r * 0.9), SASH, 3);
  const dot = (a: number, rad: number, s: number, col: string): void => R(Math.round(Math.cos(a) * rad - s / 2), Math.round(cy + Math.sin(a) * rad - s / 2), s, s, col);
  dot(spin, 16, 9, DARK);
  dot(spin, 16, 7, SKIN);
  dot(spin + 0.45, 15, 6, BEARD);
  dot(spin - 0.4, 17, 5, CAP);
  dot(spin + Math.PI, 17, 7, DARK);
  dot(spin + Math.PI, 17, 5, BOOT);
  dot(spin + Math.PI + 0.6, 17, 5, BOOT);
  // блик сверху
  R(-6, cy - r + 3, 10, 2, ROBE3);
  R(-9, cy - r + 5, 4, 2, ROBE3);
  void t;
}

function kFlat(t: number, o: KOpts): void {
  // плюхнулся на пузо: ноги задраны, руки врозь, тюбетейка слетела
  const br = Math.round(Math.sin(t * 0.08));
  // сапоги кверху
  L(-26, -14, -34, -26, DARK, 6);
  L(-25, -13, -33, -25, PANTS, 4);
  R(-38, -31, 9, 6, DARK);
  R(-37, -30, 7, 4, BOOT);
  L(-20, -12, -24, -24, DARK, 6);
  L(-19, -11, -23, -23, PANTS2, 4);
  R(-28, -29, 9, 6, DARK);
  R(-27, -28, 7, 4, BOOT);
  // руки врозь
  kArm(-6, -12, -18, -3, true);
  kBelly(-2, -13 - br, 27, 13 + br, false);
  R(-27, -16, 50, 4, DARK);
  R(-26, -15, 48, 2, SASH);
  kArm(10, -12, 26, -3, false);
  // голова на земле щекой
  kHead(29, -12, t, 'dizzy', o, 2);
  // слетевшая тюбетейка рядом
  R(42, -5, 10, 5, DARK);
  R(43, -4, 8, 4, CAP);
  D(45, -3, CAPW);
  D(48, -3, CAPW);
}

function kSit(t: number, o: KOpts): void {
  // сидит, ноги вперёд; после боя — с пиалой и чайником
  const br = Math.round(Math.sin(t * 0.05) * 0.8);
  if (o.tea) {
    // чайник-чойнак: белый с синим узором
    E(-32, -6, 6, 5, DARK);
    E(-32, -6, 5, 4, '#f4f0e8');
    R(-35, -7, 6, 1, '#3a7ac8');
    D(-33, -5, '#3a7ac8');
    D(-30, -5, '#3a7ac8');
    R(-33, -12, 3, 2, DARK);
    L(-27, -7, -24, -10, DARK, 2);
    L(-38, -8, -39, -4, DARK, 2);
  }
  // ноги вперёд
  R(-6, -9, 30, 9, DARK);
  R(-5, -8, 28, 7, PANTS);
  R(6, -8, 16, 3, PANTS2);
  // сапоги носками вверх
  R(21, -13, 7, 13, DARK);
  R(22, -12, 5, 12, BOOT);
  R(22, -12, 1, 12, BOOT2);
  R(25, -16, 4, 4, DARK);
  R(26, -15, 2, 3, BOOT);
  if (o.crook) kCrook(-26, 0, -60);
  kArm(-12, -40, -24, -18, true);
  kBelly(2, -27 - br, 25, 19 + br, true);
  R(-21, -24, 46, 5, DARK);
  R(-20, -23, 44, 3, SASH);
  R(-20, -21, 44, 1, SASH2);
  const face: KFace = o.dizzy ? 'dizzy' : o.sip ? 'bliss' : o.face ?? 'smile';
  kHead(4, -55, t, face, o, Math.round(Math.sin(t * 0.05)));
  if (o.tea) {
    // пиала: у рта, когда отхлёбывает
    const px = o.sip ? 17 : 22;
    const py = o.sip ? -45 : -33;
    kArm(14, -40, px - 2, py + 4, false);
    R(px - 3, py - 1, 9, 5, DARK);
    R(px - 2, py, 7, 3, '#f4f0e8');
    R(px - 2, py, 7, 1, '#3a7ac8');
    D(px, py + 2, '#3a7ac8');
    D(px + 3, py + 2, '#3a7ac8');
  } else if (o.wave) {
    const a = Math.sin(o.wave * 0.35);
    kArm(14, -40, 28, -66, false);
    for (let i = 0; i < 6; i++) R(30 + i, -72 + Math.round(a * i * 0.6), 2, 6 - (i >> 1), i === 5 ? '#c8c0b0' : '#ffffff');
  } else kArm(14, -40, 22, -24, false);
}


type FoldSpan = readonly [left: number, right: number];
const FOLD_DECK: FoldSpan = [ASHT_FOLD_LAYOUT.lane[0] * TILE, (ASHT_FOLD_LAYOUT.lane[1] + 1) * TILE];

function clampFoldX(x: number, span: FoldSpan, width: number): number {
  return Math.max(span[0], Math.min(span[1] - width, x));
}

/** Посох-бумеранг: летит через кошару и возвращается в руку. Низкий — перепрыгнуть, высокий — не прыгать. */
export class Crook extends Entity {
  life = 0;
  private vx: number;
  constructor(
    private readonly owner: Khurshed,
    y: number,
    readonly dir: number,
    v0: number,
  ) {
    super();
    this.w = 20;
    this.h = 8;
    this.x = owner.cx + dir * 34 - 10;
    if (owner.foldDeck) this.x = clampFoldX(this.x, owner.foldDeck, this.w);
    this.y = y - 4;
    this.vx = dir * v0;
    this.touchDamage = 1;
    this.z = 2;
  }
  override update(p: Play): void {
    this.life++;
    this.vx -= this.dir * 0.105;
    this.x += this.vx;
    const deck = this.owner.foldDeck;
    if (deck && this.x !== clampFoldX(this.x, deck, this.w)) {
      this.x = clampFoldX(this.x, deck, this.w);
      if (this.vx * this.dir < 0) {
        this.dead = true;
        return;
      }
      this.vx = -this.dir * Math.max(2, Math.abs(this.vx) * 0.6);
    }
    // о стену — сразу назад
    if (this.vx * this.dir > 0 && p.map.solidRect(this.x + 4, this.y + 2, this.w - 8, this.h - 4)) this.vx = -this.dir * Math.max(2, Math.abs(this.vx) * 0.6);
    if (this.life % 3 === 0) p.parts.spawn(this.cx, this.cy, 0, 0, 10, '#ffe0a0', 1, 0, PK.GLOW, 0.9);
    if (this.life % 12 === 0) sound.sfx('swing', 1.4, 0.25);
    const back = this.vx * this.dir < 0;
    if ((back && (this.cx - this.owner.cx) * this.dir < 16) || this.life > 220) this.dead = true;
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    const a = this.life * 0.42 * this.dir;
    const cx = x + this.w / 2;
    const cy = y + this.h / 2;
    // след вращения: бледный веер из прошлых положений
    ctx.fillStyle = '#ffe0a0';
    for (let k = 1; k <= 3; k++) {
      const b = a - this.dir * k * 0.16;
      ctx.globalAlpha = 0.32 - k * 0.09;
      for (let i = -5; i <= 5; i += 2) ctx.fillRect(Math.round(cx + Math.cos(b) * i * 2.2) - 1, Math.round(cy + Math.sin(b) * i * 2.2) - 1, 2, 2);
    }
    ctx.globalAlpha = 1;
    penAt(ctx, cx, cy, 1);
    const c = Math.cos(a);
    const sn = Math.sin(a);
    // палка с обводкой, на конце — крюк
    L(Math.round(-c * 11) - 1, Math.round(-sn * 11) - 1, Math.round(c * 11) - 1, Math.round(sn * 11) - 1, DARK, 3);
    L(Math.round(-c * 11), Math.round(-sn * 11), Math.round(c * 11), Math.round(sn * 11), WOOD, 1);
    const hx = Math.round(c * 11);
    const hy = Math.round(sn * 11);
    const nx = Math.round(-sn * 4);
    const ny = Math.round(c * 4);
    L(hx - 1, hy - 1, hx + nx - 1, hy + ny - 1, DARK, 3);
    L(hx, hy, hx + nx, hy + ny, WOOD2, 1);
    D(Math.round(-c * 11), Math.round(-sn * 11), WOOD2);
  }
  override lights(p: Play): void {
    const deck = this.owner.foldDeck;
    const radius = deck ? Math.min(22, this.cx - deck[0], deck[1] - this.cx) : 22;
    if (radius > 0) p.lightLayer.add(this.cx, this.cy, radius, '#ffd8a0', 0.35);
  }
}


/** Овца из отары, что несётся на свист. Сбоку — сбивает; по спинам можно пробежать: каждая подбросит. */
export class StampedeSheep extends Entity {
  life = 0;
  private out = 0;
  private squash = 0;
  private vy = 0;
  constructor(
    x: number,
    floor: number,
    readonly dir: number,
    private readonly horned: boolean,
    private readonly deck?: FoldSpan,
  ) {
    super();
    this.w = 18;
    this.h = 12;
    this.x = x - 9;
    this.y = floor - 12;
    this.touchDamage = 1;
    this.hittable = true;
    this.z = 2;
  }
  override update(p: Play): void {
    this.life++;
    this.squash *= 0.8;
    if (this.out > 0) {
      // шлёпнули — отскочила в сторону и убежала
      this.out++;
      this.vy += 0.3;
      this.y += this.vy;
      this.x += this.dir * 1.2;
      if (this.out > 34 || (this.deck && this.x !== clampFoldX(this.x, this.deck, this.w))) this.dead = true;
      return;
    }
    this.x += this.dir * 3.3;
    if (this.deck && this.x !== clampFoldX(this.x, this.deck, this.w)) {
      this.dead = true;
      return;
    }
    if (springOff(p, this)) this.squash = 1;
    if (this.life % 5 === 0) p.parts.spawn(this.cx - this.dir * 8, this.y + this.h, -this.dir * 0.4, -0.5, 12, '#c8a878', 1, 0.05, PK.SQUARE);
    if (this.life % 40 === 7) sound.sfx('bleat', 1 + (this.life % 3) * 0.15, 0.35);
    if (this.x < -40 || this.x > p.map.pw + 40 || this.life > 420) this.dead = true;
  }
  override onHit(p: Play): boolean {
    if (this.out > 0) return false;
    this.out = 1;
    this.vy = -3;
    this.touchDamage = 0;
    this.hittable = false;
    sound.sfx('bleat', 1.3, 0.8);
    p.parts.burst(this.cx, this.cy, 6, '#f4ecd8', 1.6, p.rng, 18, 0.05, 1);
    return false;
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    // несётся вскачь: подпрыгивает, ножки мелькают; шлёпнули — кувырком прочь
    const hop = this.out > 0 ? 0 : (this.life >> 2) & 1;
    if (this.out > 0) ctx.globalAlpha = Math.max(0, 1 - this.out / 34);
    penAt(ctx, x + this.w / 2, y + this.h - hop, this.dir);
    drawFluffy(0, 0, 1, this.life * 2, 1, this.squash, this.horned, this.out > 0, this.out === 0);
    ctx.globalAlpha = 1;
  }
}

// Sheep thrown onto this deck still spring the player, but may not wander into other room routes.
class FoldCombatSheep extends Sheep {
  constructor(p: Play, private readonly deck: FoldSpan) { super(p, 0, 0); }

  override move(p: Play, vx: number, vy: number): [boolean, boolean] {
    const wanted = this.x + vx;
    const target = clampFoldX(wanted, this.deck, this.w);
    const [hx, hy] = super.move(p, target === wanted ? vx : target - this.x, vy);
    return [hx || target !== wanted, hy];
  }
}

/** Барашек, которого швырнул чабан: в полёте — снаряд, приземлился — обычная овца. На неё можно запрыгнуть. */
export class TossedSheep extends Entity {
  life = 0;
  constructor(
    x: number,
    y: number,
    private vx: number,
    private vy: number,
    private readonly floor: number,
    private readonly deck?: FoldSpan,
  ) {
    super();
    this.w = 16;
    this.h = 12;
    this.x = this.deck ? clampFoldX(x - 8, this.deck, this.w) : x - 8;
    this.y = y - 6;
    this.touchDamage = 1;
    this.z = 2;
  }
  override update(p: Play): void {
    this.life++;
    this.vy += 0.26;
    this.x += this.vx;
    this.y += this.vy;
    if (this.life % 16 === 3) sound.sfx('bleat', 1.5, 0.4);
    if (this.deck) {
      const edge = clampFoldX(this.x, this.deck, this.w);
      if (this.x !== edge) {
        this.x = edge;
        this.vx = -this.vx;
      }
    } else if (this.x < 20 || this.x > p.map.pw - 36) this.vx = -this.vx;
    if (this.y + this.h < this.floor || this.vy <= 0) return;
    // приземлилась: отряхнулась и пасётся. В кошаре не больше трёх — старшая уходит
    this.dead = true;
    const s = this.deck ? new FoldCombatSheep(p, this.deck) : new Sheep(p, 0, 0);
    s.x = this.deck ? clampFoldX(this.x, this.deck, s.w) : this.x;
    s.y = this.floor - s.h;
    s.homeX = s.x;
    s.squash = 1;
    s.fluffy = true;
    s.facing = this.vx > 0 ? 1 : -1;
    const flock = p.ents.filter((e) => e instanceof Sheep && !e.dead && (!this.deck || e instanceof FoldCombatSheep));
    if (flock.length >= 3) {
      const old = flock[0]!;
      old.dead = true;
      p.parts.burst(old.cx, old.cy, 10, '#f4ecd8', 1.8, p.rng, 22, 0.03, 2);
    }
    p.ents.push(s);
    p.parts.burst(this.cx, this.floor - 2, 8, '#c8a878', 1.6, p.rng, 18, 0.1, 1);
    sound.sfx('land', 0.8);
  }
  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    // тень-метка на земле: куда упадёт
    const sy = Math.round(this.floor - p.cam.y);
    const near = Math.max(0, Math.min(1, 1 - (this.floor - (this.y + this.h)) / 120));
    ctx.fillStyle = '#140a08';
    ctx.globalAlpha = 0.2 + near * 0.3;
    const sw = Math.round(this.w * (0.5 + near * 0.5));
    ctx.fillRect(x + (this.w - sw) / 2, sy - 1, sw, 2);
    ctx.globalAlpha = 1;
    // кувыркается в полёте
    ctx.save();
    ctx.translate(x + this.w / 2, y + this.h / 2);
    ctx.rotate(this.life * 0.22 * (this.vx >= 0 ? 1 : -1));
    penAt(ctx, 0, 6, this.vx >= 0 ? 1 : -1);
    drawFluffy(0, 0, 1, this.life * 3, 0.85, 0.3 * Math.sin(this.life * 0.5), false, false, true);
    ctx.restore();
  }
}

/** Каким приёмам какой номер состояния (нужно тестам и снимкам). */
export const K = { idle: 0, flop: 1, crook: 2, whistle: 3, roll: 4, dazed: 5, rest: 6, toss: 7, bump: 8, tea: 9, summon: 10, finalStand: 11 } as const;
/** Чаепитие: сколько кадров он пьёт и на какую долю здоровья поправляется, если не помешать. */
export const TEA_FRAMES = 150;
export const TEA_HEAL = 0.12;
const TEA_SIPS = 8;

// ─────────────────────────────────────────────────────────────
// 10. Хуршед — чабан Ашта.
export class Khurshed extends Boss {
  readonly bossId = 'khurshed';
  readonly foldDeck?: FoldSpan;
  /** Пузом сверху и клубком — тяжёлые удары. */
  protected override heavyStates: readonly number[] = [K.flop, K.roll];
  readonly title = 'Хуршед';
  /** Только картинка: где на экране глаз в этом кадре (для блика «вот сейчас»). */
  private eyeSx = 0;
  private eyeSy = 0;
  readonly sub = 'Чабан. Тяжёлый на подъём — и на руку';
  override readonly color = '#ff8a5a';
  override victoryHead: string | undefined = 'Чабан сдаётся';
  private last = -1;
  /** Куда целит прыжок пузом. */
  private aimX = 0;
  private airVx = 0;
  private hops = 0;
  private passes = 0;
  private rolling = false;
  private fromFlop = false;
  private n = 0;
  private spin = 0;
  /** Пиал в запасе: одна на фазу. */
  teaLeft = 1;
  /** Пиалу выбили из рук — чай разлит. */
  private spilled = false;
  private ramMouths:readonly RamMouth[]=[];
  private rams:KhurshedRam[]=[];
  private ramReleased=0;
  private ramStarted=-1;
  private ramRecovery=-1;
  private ramCalledPhase=0;
  private ramSafeUntil=0;
  private finalStarted=false;
  private standStep=0;
  private standRound=0;
  private standBeat:StandBeat='low';
  private standPhase:StandPhase='tell';
  private standAt=0;
  private standDuration=0;
  private standDirection:1|-1=1;
  private standMouth?:RamMouth;
  private standFlight?:StandTell['flight'];
  private standCount=0;
  private standTick=-1;
  private standHazard?:KhurshedStandSweep|KhurshedRam;

  get encounterPhase():number{return this.finalStarted?4:this.phase;}
  get standTell():StandTell|null{
    if(!this.foldDeck||!this.finalStarted||this.state!==K.finalStand||this.dyingT>0)return null;
    return {beat:this.standPhase==='open'?'open':this.standBeat,phase:this.standPhase,elapsed:this.animT-this.standAt,
      duration:this.standDuration,direction:this.standDirection,x:this.cx,floor:KHURSHED_STAND_FLOOR,mouth:this.standMouth?.x,
      round:this.standRound,step:this.standStep,count:this.standCount,
      flight:this.standPhase==='open'?undefined:this.standFlight};
  }

  get ramSummon():RamSummonView|null{
    if(!this.foldDeck||this.state!==K.summon||this.ramStarted<0||this.dyingT>0||!this.ramMouths.length)return null;
    return {phase:this.ramRecovery>=0?'recovery':this.ramReleased?'release':'call',
      elapsed:this.animT-this.ramStarted,duration:this.ramMouths[0]!.delay,mouths:this.ramMouths};
  }

  constructor(p: Play, tx: number, ty: number) {
    super(p, tx, ty, 60, 68, 78);
    if (expedition && !atlas && !p.rush && isAuthoredAshtFold(p.def)) {
      this.foldDeck = FOLD_DECK;
      this.hp=this.maxHp=Math.round(this.maxHp*KHURSHED_STAND_TIERS[p.rules.id].hp);
      this.touchDamage = 0;
    }
  }
  override shouldWake(p: Play): boolean {
    if (!this.foldDeck) return super.shouldWake(p);
    const player = p.player;
    return player.state === 'normal' && player.onGround &&
      Math.abs(player.y + player.body.h - ASHT_FOLD_LAYOUT.lane[2] * TILE) <= 1 &&
      player.cx - player.body.w / 2 >= this.foldDeck[0] &&
      player.cx <= ASHT_FOLD_LAYOUT.wake * TILE;
  }
  override wake(p:Play):void {
    super.wake(p);
    if(this.foldDeck&&p.bossIntro)p.bossIntro.sub=ASHT_FOLD_CHALLENGE[p.game.settings.lang];
  }
  override move(p: Play, vx: number, vy: number): [boolean, boolean] {
    if (!this.foldDeck) return super.move(p, vx, vy);
    const wanted = this.x + vx;
    const target = clampFoldX(wanted, this.foldDeck, this.w);
    const [hx, hy] = super.move(p, target === wanted ? vx : target - this.x, vy);
    return [hx || target !== wanted, hy];
  }
  private tryRamSummon(p:Play):boolean{
    if(!this.foldDeck||this.ramCalledPhase>=this.phase||this.retortT>0||!this.onGround(p)||
      p.ents.some(e=>!e.dead&&(e instanceof Crook||e instanceof StampedeSheep&&e.touchDamage>0||
        e instanceof TossedSheep||e instanceof Shockwave)))return false;
    const tier=KHURSHED_RAM_TIERS[p.rules.id];
    const mouths=khurshedRamMouths(tier,this.phase,p.player.cx);
    if(!mouths.length||!mouths.every(m=>khurshedRamPad(p,m.x)))return false;
    this.ramCalledPhase=this.phase;
    this.ramMouths=mouths;this.ramReleased=0;this.ramStarted=this.animT;this.ramRecovery=-1;
    this.press=0;
    this.begin(K.summon);
    this.tell(tier.call,.84);
    sound.sfx('whistle',.76,.7);
    return true;
  }

  private runRamSummon(p:Play):void{
    const view=this.ramSummon;
    if(!view){this.setState(K.idle);return;}
    const tier=KHURSHED_RAM_TIERS[p.rules.id];
    const mouth=this.ramMouths[this.ramReleased];
    if(mouth&&view.elapsed>=mouth.delay){
      this.ramReleased++;
      if(khurshedRamPad(p,mouth.x)&&this.rams.filter(e=>!e.dead).length<2){
        const ram=new KhurshedRam(p,this,mouth,tier);
        this.rams.push(ram);
        p.ents.push(ram);
        p.parts.burst(mouth.x,ASHT_FOLD_LAYOUT.lane[2]*TILE-4,9,'#c6a16a',1.5,p.rng,20,.08,1);
        sound.sfx('bleat',.72,.55);
      }
    }
    if(this.ramReleased<this.ramMouths.length||this.rams.some(e=>!e.dead))return;
    if(this.ramRecovery<0){
      this.ramRecovery=this.animT;
      this.windup=0;
    }else if(this.animT-this.ramRecovery>=tier.settle){
      this.clearSummonedRams();
      // The courier can finish a jump or step clear before body contact returns.
      this.ramSafeUntil=this.animT+14;
      this.setState(K.idle);
    }
  }

  private clearSummonedRams():void{
    for(const ram of this.rams)ram.retire();
    this.rams=[];this.ramMouths=[];this.ramReleased=0;this.ramStarted=-1;this.ramRecovery=-1;
  }

  private startLastStand(p:Play):void{
    this.curl(p,false);
    this.clearSummonedRams();
    // A new beat never inherits a returning projectile or a previous charge.
    for(const e of p.ents){
      if(e instanceof Crook||e instanceof Shockwave||e instanceof StampedeSheep||e instanceof TossedSheep){
        e.dead=true;e.touchDamage=0;
      }
    }
    this.finalStarted=true;
    this.retortT=this.press=0;
    this.touchDamage=0;
    this.setState(K.finalStand);
    this.prepareStandBeat(p);
  }

  private prepareStandBeat(p:Play):void{
    const tier=KHURSHED_STAND_TIERS[p.rules.id];
    this.standCount=tier.sequence.length;
    this.standBeat=tier.sequence[(this.standRound+this.standStep)%tier.sequence.length]!;
    this.standPhase='tell';
    this.standAt=this.animT;
    this.standDuration=this.standBeat==='ram'?tier.ramTell:tier.tell;
    this.standDirection=p.player.cx<this.cx?-1:1;
    this.facing=this.standDirection;
    this.standMouth=undefined;
    this.standFlight=undefined;
    if(this.standBeat==='ram'){
      const mouth=khurshedRamMouths(KHURSHED_RAM_TIERS[p.rules.id],3,p.player.cx)[0];
      if(mouth&&khurshedRamPad(p,mouth.x)){
        this.standMouth=mouth;
        this.standDirection=mouth.direction;
        this.facing=mouth.direction;
      }
    }else this.standFlight=standFlight(this.cx,this.standBeat,this.standDirection,tier.reach);
    this.tell(this.standDuration,this.standBeat==='high'?1.25:this.standBeat==='low'?.73:.94);
  }

  private runLastStand(p:Play):void{
    if(this.standTick===this.animT)return;
    this.standTick=this.animT; // Boss tempo may call fight twice, not two actual tell ticks.
    const tier=KHURSHED_STAND_TIERS[p.rules.id],elapsed=this.animT-this.standAt;
    if(this.standPhase==='tell'&&elapsed>=this.standDuration){
      this.standAt=this.animT;this.standDuration=0;this.standPhase='active';this.windup=0;
      if(this.standBeat==='ram'){
        if(this.standMouth&&khurshedRamPad(p,this.standMouth.x)){
          this.standHazard=new KhurshedRam(p,this,this.standMouth,KHURSHED_RAM_TIERS[p.rules.id]);
          sound.sfx('bleat',.75,.6);
        }
      }else{
        this.standHazard=new KhurshedStandSweep(this,this.standBeat,this.standDirection,tier.speed,tier.reach);
        sound.sfx('swing',1.1,this.standBeat==='high'?.58:.74);
      }
      if(this.standHazard)p.ents.push(this.standHazard);
    }
    if(this.standPhase==='active'&&(!this.standHazard||this.standHazard.dead)){
      this.standHazard=undefined;
      this.standAt=this.animT;this.standDuration=tier.gap;this.standPhase='gap';
    }else if(this.standPhase==='gap'&&elapsed>=this.standDuration){
      if(++this.standStep<this.standCount)this.prepareStandBeat(p);
      else{
        this.standAt=this.animT;this.standDuration=tier.open;this.standPhase='open';
        sound.sfx('land',.64,.52);
      }
    }else if(this.standPhase==='open'&&elapsed>=this.standDuration){
      this.standRound++;this.standStep=0;
      this.prepareStandBeat(p);
    }
  }

  override shielded(dir:number,kind:Parameters<Boss['onHit']>[3],p:Play):boolean{
    return !!this.foldDeck&&this.finalStarted&&this.state===K.finalStand&&this.standPhase!=='open'||
      super.shielded(dir,kind,p);
  }

  private crookOut(p: Play): boolean {
    return p.ents.some((e) => e instanceof Crook && !e.dead);
  }
  /** Клубком он ниже: одиночный прыжок через него успевает. */
  private curl(p: Play, on: boolean): void {
    if (on === this.rolling) return;
    this.rolling = on;
    // хитбокс клубка меньше рисунка: одиночный прыжок берёт 54 px, клубок — 44
    this.x += on ? 6 : -6;
    this.w = on ? 48 : 60;
    this.y += on ? 24 : -24;
    this.h = on ? 44 : 68;
    if (this.foldDeck) this.x = clampFoldX(this.x, this.foldDeck, this.w);
    if (on || !p.map.solidRect(this.x, this.y, this.w, this.h)) return;
    // клубок докатился вплотную к стене или воротам, а встал он шире: отодвинуть, иначе вязнет в них до конца боя
    for (let d = 1; d <= 12; d++) {
      for (const s of [d, -d]) {
        if (p.map.solidRect(this.x + s, this.y, this.w, this.h) ||
          (this.foldDeck && this.x + s !== clampFoldX(this.x + s, this.foldDeck, this.w))) continue;
        this.x += s;
        return;
      }
    }
  }
  override fight(p: Play): void {
    const pl = p.player;
    const dx = pl.cx - this.cx;
    this.gravity(p);
    const floor = this.y + this.h;
    const ground = this.onGround(p);
    switch (this.state) {
      case K.idle: {
        this.facing = dx > 0 ? 1 : -1;
        if (Math.abs(dx) > 84) this.move(p, this.facing * (0.45 + this.phase * 0.1), 0);
        if (this.stateT > 58 - this.phase * 8) {
          if(this.tryRamSummon(p))break;
          // вплотную — толчок пузом; иначе что-нибудь из запаса, не повторяясь
          let pick: number;
          if (Math.abs(dx) < 64 && Math.abs(pl.cy - this.cy) < 46 && this.last !== K.bump) pick = K.bump;
          else if (this.teaLeft > 0 && this.hp < this.maxHp * 0.85 && Math.abs(dx) > 96 && this.last !== K.tea) pick = K.tea;
          else {
            const opts = ([K.flop, K.crook, K.whistle, K.roll, K.toss] as number[]).filter((o) => o !== this.last);
            pick = opts[Math.floor(p.rng.next() * opts.length)] ?? K.flop;
          }
          this.begin(pick);
        }
        break;
      }
      case K.finalStand:
        this.runLastStand(p);
        break;
      case K.summon:
        this.runRamSummon(p);
        break;
      case K.flop:
        // пузом: приседает, взлетает и падает туда, где стоял герой; от удара по земле бегут две волны
        if (this.stateT === 34) {
          this.aimX = this.foldDeck ? clampFoldX(pl.cx - this.w / 2, this.foldDeck, this.w) + this.w / 2
            : Math.max(184, Math.min(p.map.pw - 70, pl.cx));
          this.airVx = Math.max(-4.2, Math.min(4.2, (this.aimX - this.cx) / 50));
          this.vy = -8.6;
          sound.sfx('jump', 0.45, 0.9);
          p.parts.burst(this.cx, floor - 2, 10, '#c8a878', 2, p.rng, 20, 0.1, 2);
        } else if (this.stateT > 34) {
          this.move(p, this.airVx, 0);
          if (ground && this.vy >= 0 && this.stateT > 46) {
            p.shake(9, 22);
            sound.sfx('slam', 0.7);
            const sp = 2.3 + this.phase * 0.3;
            const west = this.foldDeck ? clampFoldX(this.x - 10, this.foldDeck, 10) : this.x - 10;
            const east = this.foldDeck ? clampFoldX(this.x + this.w, this.foldDeck, 10) : this.x + this.w;
            p.ents.push(new Shockwave(west, floor, -1, sp, '#e8c88a', this.foldDeck), new Shockwave(east, floor, 1, sp, '#e8c88a', this.foldDeck));
            p.parts.burst(this.cx, floor - 2, 18, '#c8a878', 2.6, p.rng, 26, 0.1, 2);
            if (--this.hops > 0) {
              // в третьей фазе — сразу второй прыжок
              this.stateT = 16;
              this.tell(18, 0.7);
            } else {
              this.fromFlop = true;
              this.setState(K.dazed);
            }
          }
        }
        break;
      case K.crook: {
        // посох: низом — перепрыгнуть; со второй фазы следом верхом — не прыгать; в третьей — ещё один низом
        const n = this.phase;
        for (let i = 0; i < n; i++)
          if (this.stateT === 28 + i * 34) {
            p.ents.push(new Crook(this, floor - (i % 2 ? 46 : 11), this.facing, 6.4));
            sound.sfx('swing', 0.7);
          }
        if (this.stateT > 28 + (n - 1) * 34 + 30 && !this.crookOut(p)) this.setState(K.rest);
        break;
      }
      case K.whistle: {
        // свист: отара несётся через кошару из-за спины чабана
        if (this.stateT === 18) sound.sfx('whistle');
        const n = 3 + this.phase;
        if (this.stateT >= 40 && this.n < n && (this.stateT - 40) % 30 === 0) {
          const fromL = this.facing > 0;
          const entry = this.foldDeck ? (fromL ? this.foldDeck[0] + 12 : this.foldDeck[1] - 12)
            : (fromL ? 150 : p.map.pw - 40);
          p.ents.push(new StampedeSheep(entry, floor, fromL ? 1 : -1, this.n % 3 === 2, this.foldDeck));
          p.parts.burst(entry, floor - 4, 6, '#c8a878', 1.6, p.rng, 18, 0.08, 1);
          this.n++;
        }
        if (this.stateT > 40 + n * 30 + 10) this.setState(K.idle);
        break;
      }
      case K.roll:
        // клубком через всю кошару; от стены — обратно (по разу на фазу), потом кружится голова
        if (this.stateT === 36) this.curl(p, true);
        if (this.stateT >= 36) {
          const sp = 3.5 + this.phase * 0.4;
          const [hx] = this.move(p, this.facing * sp, 0);
          this.spin += this.facing * sp * 0.055;
          if (this.stateT % 3 === 0) p.parts.spawn(this.cx - this.facing * 14, this.y + this.h, -this.facing * 0.8, -0.8, 16, '#c8a878', 2, 0.08, PK.SQUARE);
          if (hx || this.stateT > 400) {
            p.shake(6, 14);
            sound.sfx('slam', 0.9);
            if (--this.passes > 0) this.facing = -this.facing;
            else {
              this.curl(p, false);
              this.fromFlop = false;
              this.setState(K.dazed);
            }
          }
        }
        break;
      case K.dazed:
        // выдохся: лежит на пузе или сидит и считает звёзды — окно для ударов
        if (this.stateT % 8 === 0) p.parts.spawn(this.cx + p.vrng.range(-12, 12), this.y - 4, p.vrng.range(-0.5, 0.5), -0.9, 24, '#ffd46b', 1, 0.04, PK.GLOW);
        if (this.stateT > 80 - this.phase * 8) this.setState(K.idle);
        break;
      case K.rest:
        if (this.stateT > 28 - this.phase * 4) this.setState(K.idle);
        break;
      case K.toss: {
        // швыряет барашков навесом: по одному на фазу. Приземлившись, они остаются — и на них можно прыгать
        const n = this.phase;
        if (this.stateT >= 24 && this.n < n && (this.stateT - 24) % 26 === 0) {
          const lead = pl.cx + pl.body.vx * 14;
          const tgt = this.foldDeck ? clampFoldX(lead - 8, this.foldDeck, 16) + 8 : lead;
          p.ents.push(new TossedSheep(this.cx + this.facing * 10, this.y - 8, Math.max(-4.6, Math.min(4.6, (tgt - this.cx) / 52)), -6.2, floor, this.foldDeck));
          this.n++;
          sound.sfx('swing', 0.6);
          sound.sfx('bleat', 1.4, 0.7);
        }
        if (this.stateT > 24 + n * 26 + 26) this.setState(K.rest);
        break;
      }
      case K.tea: {
        // перерыв на чай: садится, наливает и пьёт — с каждым глотком поправляется. Ударишь — пиала вдребезги.
        if (this.stateT === 30) {
          this.teaLeft--;
          sound.sfx('clink', 0.5, 0.6);
        }
        const sipT = TEA_FRAMES / TEA_SIPS;
        if (this.stateT > 30 && (this.stateT - 30) % sipT < 1 && this.hp < this.maxHp) {
          this.hp = Math.min(this.maxHp, this.hp + Math.max(1, Math.round((this.maxHp * TEA_HEAL) / TEA_SIPS)));
          sound.sfx('healed', 1.2, 0.45);
          for (let i = 0; i < 6; i++) p.parts.spawn(this.cx + p.vrng.range(-22, 22), this.y + this.h - p.vrng.range(4, 50), p.vrng.range(-0.2, 0.2), -p.vrng.range(0.5, 1.1), 34, i & 1 ? '#7dffb0' : '#d8ffe4', i % 3 ? 1 : 2, -0.01, PK.GLOW, 0.97);
        }
        if (this.stateT > 30 + TEA_FRAMES + 10) this.setState(K.idle);
        break;
      }
      case K.bump:
        // толчок пузом: короткий шаг вперёд — отбрасывает далеко
        if (this.stateT === 16) {
          this.move(p, this.facing * 14, 0);
          sound.sfx('swing', 0.5);
          p.shake(3, 8);
        }
        if (this.stateT >= 16 && this.stateT < 26) {
          const x0 = this.facing > 0 ? this.cx : this.cx - 62;
          const left = this.foldDeck ? Math.max(x0, this.foldDeck[0]) : x0;
          const right = this.foldDeck ? Math.min(x0 + 62, this.foldDeck[1]) : x0 + 62;
          if (left < right && pl.x < right && pl.x + pl.body.w > left && pl.y < floor && pl.y + pl.body.h > this.y) {
            const hp0 = p.hp;
            p.damage(1, this.cx);
            if (p.hp < hp0) {
              pl.body.vx = this.facing * 5.5;
              pl.body.vy = -3.4;
            }
          }
        }
        if (this.stateT > 44) this.setState(K.rest);
        break;
    }
  }
  /** Начать приём: замах и счётчики. */
  begin(pick: number): void {
    this.last = pick;
    this.spilled = false;
    this.n = 0;
    this.setState(pick);
    if (pick === K.flop) {
      this.hops = this.phase === 3 ? 2 : 1;
      this.tell(34, 0.6);
    } else if (pick === K.crook) this.tell(28, 1.1);
    else if (pick === K.whistle) this.tell(40, 1.4);
    else if (pick === K.roll) {
      this.passes = this.phase;
      this.tell(36, 0.5);
    } else if (pick === K.toss) this.tell(24, 0.9);
    else if (pick !== K.tea && pick !== K.summon && pick !== K.finalStand) this.tell(16, 0.9);
  }
  override onPhase(p: Play): void {
    this.curl(p, false);
    if(this.foldDeck&&this.ramStarted>=0){
      this.clearSummonedRams();
      this.ramSafeUntil=this.animT+14;
    }
    this.teaLeft = 1;
    sound.sfx('bleat', 0.7, 0.8);
  }
  override update(p: Play): void {
    if (this.dyingT > 0) {
      // не гибнет: шатается, садится и машет рукой — хватит
      this.animT++;
      this.dyingT++;
      if (this.flashT > 0) this.flashT--;
      this.gravity(p);
      if (this.dyingT === 44) {
        p.shake(5, 14);
        sound.sfx('slam', 0.8, 0.7);
        p.parts.burst(this.cx, this.y + this.h - 2, 14, '#c8a878', 2.2, p.rng, 24, 0.1, 2);
      }
      if (this.dyingT % 12 === 0) p.parts.spawn(this.cx + p.vrng.range(-14, 14), this.y - 2, p.vrng.range(-0.5, 0.5), -0.9, 26, '#ffd46b', 1, 0.04, PK.GLOW);
      if (this.dyingT > 110) this.finish(p);
      return;
    }
    // Do not stack the generic close-range retaliation on a different,
    // simultaneously active ground pattern. Normal melee still hurts him.
    if(this.foldDeck&&(this.state===K.summon||this.state===K.finalStand))this.retortT=this.press=0;
    super.update(p);
    if(this.foldDeck&&this.awake&&this.introT===0&&this.dyingT===0&&!this.dead){
      const threshold=KHURSHED_STAND_TIERS[p.rules.id].threshold;
      if(!this.finalStarted&&this.phase===3&&this.hp<=this.maxHp*threshold&&this.onGround(p)&&
        this.y+this.h===KHURSHED_STAND_FLOOR)this.startLastStand(p);
      this.touchDamage=this.state===K.summon||this.state===K.finalStand||this.animT<this.ramSafeUntil?0:1;
    }
    this.dress(p);
  }
  override die(p: Play): void {
    if (this.dyingT > 0) return;
    this.curl(p, false);
    super.die(p);
    if(this.foldDeck){
      this.clearSummonedRams();
      this.standHazard?.retire();
      this.standHazard=undefined;
    }
    for (const e of p.ents) if (e instanceof Crook || e instanceof StampedeSheep || e instanceof TossedSheep || (this.foldDeck && e instanceof FoldCombatSheep)) e.dead = true;
  }
  /** Сел пить чай: в кошаре остаётся собеседник. */
  override onDefeated(p: Play): void {
    if(expedition&&!atlas&&!p.rush&&isAuthoredAshtFold(p.def)){
      if(!p.ents.some(e=>e instanceof KhurshedNpc&&!e.dead))p.ents.push(new KhurshedNpc(p,...ASHT_FOLD_LAYOUT.tea));
      return;
    }
    const npc = new KhurshedNpc(p, 0, Math.round((this.y + this.h) / TILE) - 1);
    npc.x = this.cx - npc.w / 2;
    p.ents.push(npc);
  }
  override onHit(p: Play, dmg: number, dir: number, kind: Parameters<Boss['onHit']>[3]): boolean {
    const fl = this.flashT;
    const hp = this.hp;
    const r = super.onHit(p, dmg, dir, kind);
    if ((!this.foldDeck || this.hp < hp) && this.state === K.tea && this.stateT >= 12 && this.dyingT === 0 && this.hp > 0) {
      // чай разлит: черепки, пар и обида — лечение сорвано
      this.spilled = true;
      const v = p.vrng;
      for (let i = 0; i < 8; i++) p.parts.spawn(this.cx + this.facing * 20, this.y + this.h - 34, v.range(-1.8, 1.8), v.range(-2.4, -0.4), 30, i % 3 === 0 ? '#3a7ac8' : '#f4f0e8', i & 1 ? 2 : 1, 0.16, PK.SQUARE, 0.96);
      for (let i = 0; i < 5; i++) p.parts.spawn(this.cx + this.facing * 20, this.y + this.h - 30, v.range(-1.2, 1.2), v.range(-1.6, -0.2), 26, '#c8823a', 1, 0.14, PK.SQUARE);
      sound.sfx('break', 1.5, 0.6);
      sound.sfx('bleat', 0.6, 0.7);
      this.setState(K.rest);
    }
    if (this.flashT === 5 && fl !== 5) {
      // пыль с халата и капля пота
      const v = p.vrng;
      for (let i = 0; i < 5; i++) p.parts.spawn(this.cx + v.range(-14, 14), this.cy + v.range(-14, 10), dir * v.range(0.3, 1.4), v.range(-1.2, -0.2), 26, i & 1 ? '#c8a878' : '#e8d8b8', 2, 0.03, PK.SQUARE, 0.93);
      p.parts.spawn(this.cx - this.facing * 6, this.y - 6, -this.facing * v.range(0.6, 1.2), -1.6, 30, '#9ad8ff', 1, 0.14, PK.SQUARE);
    }
    return r;
  }
  /** Только картинка: пыль из-под сапог, пот, пар из ушей в третьей фазе. Визуальный RNG. */
  private dress(p: Play): void {
    const v = p.vrng;
    const t = this.animT;
    const floor = this.y + this.h;
    if (this.dyingT > 0) return;
    if (this.state === K.idle && this.awake && this.introT === 0 && Math.abs(p.player.cx - this.cx) > 84 && t % 9 === 0)
      p.parts.spawn(this.cx - this.facing * v.range(4, 14), floor - 1, -this.facing * v.range(0.2, 0.6), -v.range(0.2, 0.6), 24, '#c8a878', 2, 0.02, PK.SQUARE, 0.94);
    if (this.state === K.bump && this.stateT === 16) for (let i = 0; i < 8; i++) p.parts.spawn(this.cx + v.range(-20, 20), floor - 1, v.range(-1.2, 1.2), -v.range(0.4, 1.4), 28, '#c8a878', 2, 0.05, PK.SQUARE, 0.94);
    // пот: со второй фазы, на замахе
    if (this.phase >= 2 && this.windup > 0 && t % 10 === 0) p.parts.spawn(this.cx + this.facing * v.range(-4, 10), this.y - 14, this.facing * v.range(-0.8, 0.8), -1.2, 26, '#9ad8ff', 1, 0.14, PK.SQUARE);
    // третья фаза: закипел, как чайник — пар из ушей
    if (this.phase === 3 && this.state !== K.roll && this.state !== K.dazed && t % 7 === 0) {
      const ex = this.cx - this.facing * 3;
      p.parts.spawn(ex, this.y - 4, -this.facing * v.range(0.3, 0.8), -v.range(0.5, 1), 34, '#f4f0e8', 2, -0.01, PK.SQUARE, 0.94);
    }
  }
  /** Блик «вот сейчас» перед ударом — на глазу (поза меняет, где голова). */
  protected override glow(): void {
    // This phase has physical staff and ram-pad cues, not a blinking overlay over the pose.
    if(this.state!==K.finalStand)this.cue(this.eyeSx, this.eyeSy);
  }
  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const cx = x + this.w / 2;
    const base = y + this.h;
    const st = this.state;
    const sT = this.stateT;
    const ph = this.phase;
    const dying = this.dyingT > 0;
    const crook = !this.crookOut(p);
    const authored=!!this.foldDeck;
    const summon=authored?this.ramSummon:null;
    const finalStand=authored?this.standTell:null;
    let pose: KPose = 'stand';
    let face: KFace | undefined;
    let whistle = false;
    let lamb = false;
    let cock = false;
    let wave = 0;
    let walk = false;
    let tea = false;
    let sip = false;
    if (dying) {
      pose = this.dyingT > 44 ? 'sit' : 'stand';
      face = this.dyingT > 44 && this.dyingT < 70 ? 'dizzy' : this.dyingT > 44 ? 'smile' : 'o';
      if (this.dyingT > 60) wave = this.dyingT;
    } else if (this.introT > 0) {
      // гость в кошаре?! — удивился, потом засучил рукава
      face = this.introT > 80 ? 'o' : 'grit';
      cock = this.introT < 50;
    } else if (st === K.flop) pose = sT < 34 ? 'squat' : 'air';
    else if (st === K.roll) pose = sT < 36 ? 'squat' : 'ball';
    else if (st === K.dazed) pose = this.fromFlop ? 'flat' : 'sit';
    else if (st === K.tea) {
      pose = sT < 12 ? 'squat' : 'sit';
      tea = sT >= 12;
      sip = sT > 30 && (sT - 30) % (TEA_FRAMES / TEA_SIPS) < 9;
    }
    else if (st === K.bump) pose = sT >= 16 && sT < 30 ? 'bump' : 'squat';
    else if (st === K.crook && sT >= 28 && (sT - 28) % 34 < 12 && (sT - 28) / 34 < ph) pose = 'throw';
    else if (st === K.toss && sT >= 24 && (sT - 24) % 26 < 12 && (sT - 24) / 26 < ph) pose = 'throw';
    else if (st === K.crook && sT < 28 + (ph - 1) * 34) {
      cock = true;
      face = 'grit';
    } else if (st === K.toss && sT < 24 + (ph - 1) * 26 + 1) {
      lamb = true;
      face = 'grit';
    } else if (st === K.whistle && sT >= 8 && sT < 48) {
      whistle = true;
      face = 'puff';
    } else if (this.windup > 0) pose = 'squat';
    else if (st === K.idle && this.awake && Math.abs(p.player.cx - this.cx) > 84) walk = true;
    if (pose === 'throw') face = 'grit';
    if (st === K.rest && !dying) face = this.spilled ? 'grit' : 'bliss';
    const wob = dying && this.dyingT <= 44 ? Math.round(Math.sin(this.dyingT * 0.5) * 2) : 0;
    const draw=authored?drawKhurshedAsht:drawKhurshed;
    draw(ctx, cx + wob, base, this.facing, pose, this.animT, {
      summon,
      finalStand,
      white: this.white,
      crook,
      spin: this.spin,
      dizzy: !dying && st === K.dazed,
      face,
      walk,
      whistle,
      lamb,
      cock,
      wave,
      tea,
      sip,
      red: ph === 3 && !dying,
    });
    penWhite(false);
    if (whistle && sT >= 18) {
      // свист: дуги от губ — отара услышит
      const c = (sT - 18) % 12;
      ctx.globalAlpha = 1 - c / 12;
      for (let i = 0; i < 3; i++) {
        const r = 4 + c * 1.5 + i * 5;
        const mouthX=authored?KHURSHED_ASHT_EYE[0]!+6:20;
        const mouthY=authored?KHURSHED_ASHT_EYE[1]!+13:-60;
        for (let a = -0.9; a <= 0.5; a += 0.18)
          D(Math.round(mouthX + Math.cos(a) * r), Math.round(mouthY + Math.sin(a) * r), '#ffffff');
      }
      ctx.globalAlpha = 1;
    }
    if (!dying && tea && sT > 30) {
      // поправляется: зелёные плюсики всплывают над головой
      for (let i = 0; i < 3; i++) {
        const c = (this.animT + i * 14) % 42;
        ctx.globalAlpha = Math.min(1, (42 - c) / 20);
        const px = -22 + i * 22;
        const py = -80 - Math.round(c * 0.5) - (i & 1) * 5;
        R(px - 2, py, 5, 1, '#7dffb0');
        R(px, py - 2, 1, 5, '#7dffb0');
      }
      ctx.globalAlpha = 1;
    }
    if (!dying && st === K.dazed) {
      // звёзды кружат над головой (или над лежачим)
      const sx = this.fromFlop ? 29 : 4;
      const sy = this.fromFlop ? -30 : -76;
      for (let i = 0; i < 4; i++) {
        const a = this.animT * 0.1 + i * 1.571;
        star(Math.round(sx + Math.cos(a) * 13), Math.round(sy + Math.sin(a) * 3), i & 1 ? '#fff6dc' : '#ffd46b', Math.sin(a) > 0);
      }
    }
    if (!dying && pose === 'ball') {
      // клубок: пыльные дуги позади
      ctx.globalAlpha = 0.5;
      for (let i = 0; i < 3; i++) {
        const a = 1.9 + i * 0.5;
        for (let k = 0; k < 5; k++) D(Math.round(Math.cos(a + k * 0.12) * (25 + i * 3)), Math.round(-22 + Math.sin(a + k * 0.12) * (25 + i * 3)), '#e8d8b0');
      }
      ctx.globalAlpha = 1;
    }
    const eye=authored?KHURSHED_ASHT_EYE:K_EYE;
    this.eyeSx = cx + wob + this.facing * eye[0]!;
    this.eyeSy = base + eye[1]!;
    this.mark(x, y);
    if (!dying&&!finalStand) this.bang(ctx, cx, y - (authored?42:26));
  }
  override renderFx(ctx: CanvasRenderingContext2D, p: Play, camX: number, camY: number): void {
    if (this.dyingT > 0) return;
    super.renderFx(ctx, p, camX, camY);
    const stand=this.standTell;
    if(stand?.phase==='tell'){
      const flight=stand.flight;
      if(flight)drawKhurshedStandSweep(ctx,flight.from-camX,flight.to-camX,flight.y-camY,
        stand.direction,stand.elapsed,stand.duration);
      if(stand.mouth!==undefined&&khurshedRamPad(p,stand.mouth))
        drawKhurshedPendingTracks(ctx,stand.mouth-camX,stand.floor-camY,stand.direction,stand.elapsed,stand.duration);
    }
    const summon=this.foldDeck?this.ramSummon:null;
    if(summon&&summon.phase!=='recovery'){
      const floor=ASHT_FOLD_LAYOUT.lane[2]*TILE;
      for(const mouth of summon.mouths)
        if(summon.elapsed<mouth.delay&&khurshedRamPad(p,mouth.x))
          drawKhurshedPendingTracks(ctx,mouth.x-camX,floor-camY,mouth.direction,summon.elapsed,mouth.delay);
    }
    if (this.state === K.flop && this.stateT >= 34) {
      // тень на земле: сюда он упадёт; ближе к земле — гуще и шире
      const fy = Math.round(p.map.ph - 2 * TILE - camY);
      const fx = this.cx - camX;
      const k = Math.max(0.35, 1 - (p.map.ph - 2 * TILE - (this.y + this.h)) / 130);
      ctx.fillStyle = '#140a08';
      ctx.globalAlpha = 0.25 + k * 0.3;
      ctx.beginPath();
      ctx.ellipse(fx, fy, 34 * k, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.7;
      ctx.fillStyle = this.color;
      for (let i = -4; i <= 4; i++) ctx.fillRect(Math.round(fx) + i * 8 - 1, fy + 4, 3, 1);
      ctx.globalAlpha = 1;
    }
  }
}

/** Хуршед после боя: сидит в кошаре с пиалой. */
export class KhurshedNpc extends Npc {
  constructor(p: Play, tx: number, ty: number) {
    super(p, tx, ty, 'khurshed');
    this.label = 'Чаю?';
  }
  override near(p: Play): boolean {
    const pl = p.player;
    if(expedition&&!atlas&&!p.rush&&isAuthoredAshtFold(p.def)&&
      (!pl.onGround||pl.inWater||pl.bottom!==this.y+this.h))return false;
    return Math.abs(pl.cx - this.cx) < 52 && Math.abs(pl.bottom - (this.y + this.h)) < 18;
  }
  override update(p: Play): void {
    super.update(p);
    const f = p.player.cx < this.cx ? -1 : 1;
    const sip = this.t % 300 > 250;
    if (this.t % 22 === 0) p.parts.spawn(this.cx + f * (sip ? 18 : 23), this.y + this.h - (sip ? 48 : 36), p.vrng.range(-0.1, 0.1), -0.32, 50, '#f4ecd8', 1, -0.002, PK.GLOW, 0.98);
  }
  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const face = p.player.cx < this.cx ? -1 : 1;
    const t = this.t;
    const draw=expedition&&!atlas&&!p.rush&&isAuthoredAshtFold(p.def)?drawKhurshedAsht:drawKhurshed;
    draw(ctx, x + this.w / 2, y + this.h, face, 'sit', t, { crook: true, tea: true, sip: t % 300 > 250, blink: t % 170 < 6 });
    const authored=expedition&&!atlas&&!p.rush&&isAuthoredAshtFold(p.def);
    if(!this.talking&&this.near(p))prompt(p,x+8,y-66,authored?ASHT_FOLD_WORDS[p.game.settings.lang].tea:this.label);
    else if(!this.talking&&(authored?!!pickTalk(p,this.id).key:
      this.d.talks.some(tk=>test(tk.when,p.save)&&!p.save.flags['talk:'+tk.id]))) {
      const b = Math.round(Math.sin(this.t * 0.1));
      ctx.fillStyle = this.d.color;
      ctx.fillRect(Math.round(x) + 7, Math.round(y) - 58 + b, 2, 4);
      ctx.fillRect(Math.round(x) + 7, Math.round(y) - 53 + b, 2, 1);
    }
  }
}

BOSS_TYPES.khurshed = Khurshed;
