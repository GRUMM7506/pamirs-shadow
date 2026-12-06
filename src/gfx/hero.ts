/**
 * Герой — молодой курьер. Кадры собираются из ASCII-частей (голова, торс, рюкзак)
 * и «скелета» (конечности — пиксельные линии по углам суставов).
 */
import { getAtlas } from './atlas';
import { Pix, type Palette } from './pixels';

const W = 26;
const H = 28;

const C = {
  skin: '#d9a27a',
  skinD: '#a8694a',
  hair: '#1b1226',
  cap: '#1e5f6e',
  capL: '#3fe0d0',
  jacket: '#2a3d6b',
  jacketL: '#3f5f9e',
  jacketD: '#1a2547',
  pants: '#2b2340',
  pantsD: '#1a1429',
  shoe: '#e8e3f0',
  sole: '#ff3d8b',
  bag: '#f08a24',
  bagD: '#b85a12',
  bagL: '#ffc26b',
  scarf: '#ff3d8b',
  scarfD: '#b0225e',
  lamp: '#ffd46b',
  lampD: '#a8741f',
  glow: '#fff3c4',
  eye: '#140c1c',
  outline: '#0d0716',
};

const HEAD = [
  '..cccc..',
  '.cCCCCcv',
  'hhhhhhhv',
  'hhsssse.',
  'hsssses.',
  'hssssss.',
  '.dsssd..',
];
const HEAD_PAL: Palette = { c: C.cap, C: C.capL, v: C.cap, h: C.hair, s: C.skin, e: C.eye, d: C.skinD };

const TORSO = ['.jjjjj.', 'jJJjjjj', 'jJjjjjj', 'jjjjjjj', 'jjjjjjj', 'dddsddd', 'pppppp.'];
const TORSO_PAL: Palette = { j: C.jacket, J: C.jacketL, d: C.jacketD, s: C.lampD, p: C.pants };

const BAG = ['bbbbb', 'bLLbb', 'bbBbb', 'bbbbb', 'bDDDb', 'DDDDD'];
const BAG_PAL: Palette = { b: C.bag, L: C.bagL, B: C.bagD, D: C.bagD };

export interface Pose {
  bob: number;
  lean: number;
  /** [бедро, колено] в градусах: + вперёд. */
  legB: [number, number];
  legF: [number, number];
  /** [плечо, локоть]. */
  armB: [number, number];
  armF: [number, number];
  scarf: number;
  crouch?: number;
  headDy?: number;
  /** Без рюкзака сзади (например, при отдыхе он снят). */
  noBag?: boolean;
  lampSwing?: number;
}

const rad = (d: number): number => (d * Math.PI) / 180;

function limb(
  p: Pix,
  x: number,
  y: number,
  a1: number,
  l1: number,
  a2: number,
  l2: number,
  col: string,
  end: string,
  endW: number,
  isLeg: boolean,
): void {
  const kx = x + Math.sin(rad(a1)) * l1;
  const ky = y + Math.cos(rad(a1)) * l1;
  const fx = kx + Math.sin(rad(a1 + a2)) * l2;
  const fy = ky + Math.cos(rad(a1 + a2)) * l2;
  p.line(x, y, kx, ky, col, 2);
  p.line(kx, ky, fx, fy, col, 2);
  if (isLeg) {
    // кроссовок, носок вперёд
    const sx = Math.round(fx) - 1;
    const sy = Math.round(fy);
    p.rect(sx, sy - 1, endW, 2, C.shoe);
    p.rect(sx, sy + 1, endW, 1, C.sole);
  } else {
    p.rect(Math.round(fx) - 1, Math.round(fy) - 1, 2, 2, end);
  }
}

export function drawHeroPose(pose: Pose): Pix {
  const p = new Pix(W, H);
  const cr = pose.crouch ?? 0;
  const hipX = 12 + pose.lean;
  const hipY = 18 + pose.bob + cr;
  const shY = hipY - 6;
  const shX = hipX + Math.round(pose.lean * 0.6);
  const legLen = 4.5 - cr * 0.35;

  // дальние конечности — темнее
  limb(p, hipX - 1, hipY, pose.legB[0], legLen, pose.legB[1], legLen, C.pantsD, C.pantsD, 3, true);
  limb(p, shX - 1, shY + 1, pose.armB[0], 4, pose.armB[1], 4, C.jacketD, C.skinD, 2, false);

  // шарф развевается
  const sl = pose.scarf;
  for (let i = 0; i < 5; i++) {
    const sx = shX - 2 - i;
    const sy = shY - 1 + Math.round(Math.sin(i * 0.9 + sl) * (i * 0.35)) + Math.round(i * (1 - Math.min(1, Math.abs(sl) * 0)) * 0.3);
    p.set(sx, sy, i < 3 ? C.scarf : C.scarfD);
    if (i < 4) p.set(sx, sy + 1, C.scarfD);
  }

  // рюкзак
  if (!pose.noBag) p.blit(BAG, BAG_PAL, shX - 7, shY);
  // торс
  p.blit(TORSO, TORSO_PAL, shX - 3, shY);
  // голова
  const hy = shY - 7 + (pose.headDy ?? 0);
  p.blit(HEAD, HEAD_PAL, shX - 3, hy);
  // шарф у шеи
  p.rect(shX - 2, shY - 1, 5, 1, C.scarf);
  p.set(shX - 2, shY, C.scarfD);

  // ближняя нога и рука
  limb(p, hipX + 1, hipY, pose.legF[0], legLen, pose.legF[1], legLen, C.pants, C.pants, 3, true);
  // чароғ на поясе
  const lx = hipX + 3 + (pose.lampSwing ?? 0);
  const ly = hipY;
  p.set(lx, ly - 1, C.lampD);
  p.rect(lx - 1, ly, 3, 3, C.lamp);
  p.set(lx, ly + 1, C.glow);
  p.rect(lx - 1, ly + 3, 3, 1, C.lampD);
  limb(p, shX + 1, shY + 1, pose.armF[0], 4, pose.armF[1], 4, C.jacketL, C.skin, 2, false);

  p.outline(C.outline);
  return p;
}

const P = (o: Partial<Pose>): Pose => ({
  bob: 0,
  lean: 0,
  legB: [-8, 4],
  legF: [8, -4],
  armB: [-12, 20],
  armF: [10, 20],
  scarf: 0,
  ...o,
});

/** Построить все кадры героя в атласе. */
export function buildHeroSprites(): void {
  const at = getAtlas();
  const add = (name: string, pose: Pose): void => {
    at.add(name, drawHeroPose(pose), 13, 27, { white: true });
  };

  // покой: дыхание
  for (let i = 0; i < 4; i++) {
    add(`hero_idle${i}`, P({ bob: i === 2 ? 1 : 0, headDy: i === 2 ? 0 : 0, scarf: i * 0.5, armB: [-6, 12 + (i === 2 ? 4 : 0)], armF: [6, 14 + (i === 2 ? 4 : 0)] }));
  }
  at.anim('hero_idle', ['hero_idle0', 'hero_idle1', 'hero_idle2', 'hero_idle3'], [22, 12, 22, 12]);

  // бег: 8 кадров
  const runNames: string[] = [];
  for (let i = 0; i < 8; i++) {
    const ph = (i / 8) * Math.PI * 2;
    const s = Math.sin(ph);
    const c = Math.cos(ph);
    const s2 = Math.sin(ph + Math.PI);
    const c2 = Math.cos(ph + Math.PI);
    add(`hero_run${i}`, {
      bob: Math.abs(s) > 0.7 ? 1 : 0,
      lean: 1,
      legF: [38 * s, -12 - 50 * Math.max(0, -c)],
      legB: [38 * s2, -12 - 50 * Math.max(0, -c2)],
      armF: [-40 * s, 50],
      armB: [-40 * s2, 50],
      scarf: i * 0.8,
      lampSwing: s > 0.3 ? 1 : 0,
    });
    runNames.push(`hero_run${i}`);
  }
  at.anim('hero_run', runNames, 4);

  add('hero_jump0', P({ legF: [30, -70], legB: [-10, -30], armF: [150, 20], armB: [140, 20], scarf: -1, lean: 0 }));
  add('hero_jump1', P({ legF: [25, -50], legB: [-5, -20], armF: [120, 30], armB: [100, 30], scarf: 1 }));
  add('hero_apex', P({ legF: [30, -60], legB: [-20, -40], armF: [80, 40], armB: [60, 40], scarf: 2 }));
  add('hero_fall0', P({ legF: [15, -20], legB: [-15, -10], armF: [120, -20], armB: [140, -20], scarf: 3 }));
  add('hero_fall1', P({ legF: [10, -15], legB: [-20, -5], armF: [130, -30], armB: [150, -30], scarf: 4 }));
  at.anim('hero_jump', ['hero_jump0', 'hero_jump1'], [5, 100], false);
  at.anim('hero_fall', ['hero_fall0', 'hero_fall1'], 6);

  // рывок
  add('hero_dash0', P({ lean: 3, legF: [60, -30], legB: [-50, 10], armF: [80, 10], armB: [-80, 10], scarf: 5, headDy: 1, crouch: 1 }));
  add('hero_dash1', P({ lean: 3, legF: [70, -40], legB: [-60, 20], armF: [90, 0], armB: [-90, 0], scarf: 6, headDy: 1, crouch: 1 }));
  at.anim('hero_dash', ['hero_dash0', 'hero_dash1'], 4);

  // по стене (лицом от стены: рисуем «спиной к стене»)
  add('hero_wall0', P({ legF: [30, -60], legB: [10, -50], armF: [-150, 20], armB: [-130, 30], scarf: 1, lean: -1 }));
  add('hero_wall1', P({ legF: [32, -62], legB: [12, -50], armF: [-150, 20], armB: [-130, 30], scarf: 2, lean: -1 }));
  at.anim('hero_wall', ['hero_wall0', 'hero_wall1'], 8);

  // атаки: 3 удара комбо + вверх + вниз
  add('hero_atk1a', P({ armF: [-140, 0], armB: [-60, 30], lean: -1, legF: [20, -10], legB: [-20, 10] }));
  add('hero_atk1b', P({ armF: [95, 0], armB: [-40, 30], lean: 2, legF: [30, -10], legB: [-25, 10] }));
  add('hero_atk2a', P({ armF: [40, 60], armB: [-40, 30], lean: 0, legF: [25, -10], legB: [-25, 10] }));
  add('hero_atk2b', P({ armF: [80, -10], armB: [-80, 20], lean: 2, legF: [35, -20], legB: [-30, 10] }));
  add('hero_atk3a', P({ armF: [-170, 0], armB: [-150, 0], lean: -2, crouch: 1, legF: [30, -30], legB: [-30, 20] }));
  add('hero_atk3b', P({ armF: [70, 0], armB: [60, 10], lean: 3, crouch: 1, legF: [40, -30], legB: [-40, 20] }));
  add('hero_atkup', P({ armF: [170, 0], armB: [140, 10], legF: [10, -10], legB: [-10, 10] }));
  add('hero_atkdown', P({ armF: [10, 0], armB: [-20, 0], legF: [40, -80], legB: [10, -70], crouch: 1 }));
  add('hero_cast', P({ armF: [90, 0], armB: [70, 10], lean: -1, legF: [20, -10], legB: [-20, 10] }));

  add('hero_hurt', P({ lean: -3, armF: [-120, 30], armB: [-140, 30], legF: [20, -40], legB: [-30, -10], headDy: -1, scarf: 4 }));
  // смерть
  add('hero_die0', P({ lean: -2, crouch: 2, armF: [-30, 40], armB: [-40, 40], legF: [40, -80], legB: [30, -70] }));
  add('hero_die1', P({ lean: -2, crouch: 4, armF: [30, 40], armB: [20, 40], legF: [80, -100], legB: [70, -100], headDy: 2 }));
  at.anim('hero_die', ['hero_hurt', 'hero_die0', 'hero_die1'], [10, 14, 999], false);

  // отдых в чайхане: сидит, скрестив ноги
  add('hero_sit0', P({ crouch: 5, legF: [80, -150], legB: [70, -140], armF: [30, 40], armB: [20, 40], headDy: 0, noBag: true }));
  add('hero_sit1', P({ crouch: 5, bob: 1, legF: [80, -150], legB: [70, -140], armF: [30, 40], armB: [20, 40], noBag: true }));
  at.anim('hero_sit', ['hero_sit0', 'hero_sit1'], 40);

  // плавание
  const swim: string[] = [];
  for (let i = 0; i < 4; i++) {
    const s = Math.sin((i / 4) * Math.PI * 2);
    add(`hero_swim${i}`, P({ lean: 2, legF: [60 + 20 * s, -10], legB: [60 - 20 * s, -10], armF: [100 + 50 * s, 10], armB: [100 - 50 * s, 10], scarf: i }));
    swim.push(`hero_swim${i}`);
  }
  at.anim('hero_swim', swim, 8);

  // приземление-присед и рывок к точке (крюк)
  add('hero_land', P({ crouch: 2, legF: [30, -60], legB: [-30, 50], armF: [40, 20], armB: [-40, 20] }));
  add('hero_hook', P({ armF: [150, 0], armB: [-60, 30], lean: 2, legF: [-20, -30], legB: [-40, -20], scarf: 5 }));
  add('hero_look_up', P({ headDy: -1, armF: [20, 10], armB: [-10, 10] }));
}
