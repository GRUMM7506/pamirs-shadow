/**
 * Фигурки жителей в мире. Каждая собрана кодом из FaceDef (лицо, убор, борода) и облика из looks.ts
 * (сложение, одежда, вещь в руках). Кадры: дыхание × моргание × поворот головы × поза (покой,
 * своё дело, приветствие рукой у сердца) — запекаются один раз на персонажа и дальше только рисуются.
 */
import { makeCanvas, mix } from './canvas';
import { HD } from './hd';
import { LOOKS, lookOf, type Look } from './looks';
import { Pix } from './pixels';
import { SEDA_STYLE, type FaceDef } from './portraits';

/** Холст кадра и точка опоры (середина ступней). */
export const NPC_W = 44;
export const NPC_H = 40;
export const NPC_CX = 18;
export const NPC_FY = 39;

const OUT = '#0d0716';

type Arm = 'down' | 'hold' | 'chest' | 'raise' | 'up' | 'forward' | 'hip' | 'back' | 'staff' | 'cup';

/** Поза: как держит руки и что делает вещь. */
interface Pose {
  front: Arm;
  back: Arm;
  /** Кадр вещи (у каждой своё значение). */
  k: number;
  /** Голова чуть опущена (смотрит в карту, в ладони). */
  nod?: boolean;
  /** Рот открыт (зевок, «беее»). */
  open?: boolean;
  /** Подпрыгнул. */
  hop?: number;
}

export interface NpcSprite {
  frames: HTMLCanvasElement[];
  /** Число поз: 0 — покой, 1..acts — своё дело, acts+1 — приветствие. */
  acts: number;
  /** Верх головы над ступнями (для «!» и подписи). */
  headUp: number;
  /** Где в кадре пар/капли (относительно опоры, лицом вправо), по позам. */
  fx: { x: number; y: number }[];
  look: Look;
}

const cache = new Map<string, NpcSprite>();

/** Забыть запечённые кадры жителя: его облик поменяли (редактор). */
export function forgetNpcSprite(id: string): void {
  cache.delete(id);
}

export function npcSprite(id: string, f: FaceDef): NpcSprite {
  const hit = cache.get(id);
  if (hit) return hit;
  const L = lookOf(id);
  const poses = posesFor(L);
  const frames: HTMLCanvasElement[] = [];
  const fx: { x: number; y: number }[] = [];
  let headUp = 26;
  poses.forEach((pose, a) => {
    for (let breath = 0; breath < 2; breath++)
      for (let blink = 0; blink < 2; blink++)
        for (let turn = 0; turn < 2; turn++) {
          const r = drawNpc(f, L, pose, breath, !!blink, !!turn);
          frames[frameIndex(a, breath, blink, turn)] = id === 'seda'
            ? operatorFrame(f, frameIndex(a, breath, blink, turn))
            : r.c;
          if (breath === 0 && blink === 0 && turn === 0) {
            fx[a] = r.fx;
            if (a === 0) headUp = r.headUp;
          }
        }
  });
  const s: NpcSprite = { frames, acts: poses.length - 2, headUp, fx, look: L };
  cache.set(id, s);
  return s;
}

export function frameIndex(act: number, breath: number, blink: number, turn: number): number {
  return ((act * 2 + breath) * 2 + blink) * 2 + turn;
}

// World-scale character artwork is unchanged. Registered costumes receive
// individually placed details on a 4x transparent canvas, not a filtered upscale.
// Only requested frames are cached; editor/legacy consumers retain 44x40 frames.
export function hasNpcDetail(id: string): boolean {
  return id === 'hisor_bobo' || Object.hasOwn(LOOKS, id);
}
const detailFrames = new Map<HTMLCanvasElement, HTMLCanvasElement>();
const DETAIL_LIMIT = 48;

export function npcDetailFrame(id: string, f: FaceDef, spr: NpcSprite, index: number): HTMLCanvasElement {
  const base = spr.frames[index]!;
  // Seda shares the hero's native pixel grid at every display scale.
  if (id === 'seda' || HD.s < 2 || !hasNpcDetail(id)) return base;
  const hit = detailFrames.get(base);
  if (hit) {
    detailFrames.delete(base);
    detailFrames.set(base, hit);
    return hit;
  }
  const pose = posesFor(spr.look)[Math.floor(index / 8)]!;
  const breath = Math.floor(index / 4) % 2;
  const blink = Math.floor(index / 2) % 2;
  const turn = index % 2;
  const R = rigFor(spr.look, breath, pose.hop ?? 0);
  const hx = NPC_CX - 3 + R.stoop + (pose.nod ? 1 : 0);
  const hy = R.top + (pose.nod ? 1 : 0);
  const X = (u: number) => hx + (turn ? 7 - u : u);
  const left = NPC_CX - R.half, right = NPC_CX + R.half;
  const c = makeCanvas(NPC_W * 4, NPC_H * 4);
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  g.drawImage(base, 0, 0, c.width, c.height);
  g.scale(4, 4);
  // Keep transparent pixels and the original animated silhouette intact.
  g.globalCompositeOperation = 'source-atop';
  const data = base.getContext('2d')!.getImageData(0, 0, NPC_W, NPC_H).data;
  // Restrict embroidery and folds to original fabric/skin pixels, so a
  // raised hand, loaf, phone or other animated prop is never painted over.
  const mask = (colors: (string | undefined)[], x0: number, y0: number, x1: number, y1: number, draw: () => void) => {
    const rgb = colors.filter((s): s is string => !!s).map(s => {
      const n = parseInt(s.slice(1), 16);
      return [n >> 16 & 255, n >> 8 & 255, n & 255];
    });
    g.save();
    g.beginPath();
    for (let y = Math.max(0, Math.floor(y0)); y < Math.min(NPC_H, Math.ceil(y1)); y++)
      for (let x = Math.max(0, Math.floor(x0)); x < Math.min(NPC_W, Math.ceil(x1)); x++) {
        const k = (y * NPC_W + x) * 4;
        if (data[k + 3] && rgb.some(p => {
          const dr = data[k]! - p[0]!, dg = data[k + 1]! - p[1]!, db = data[k + 2]! - p[2]!;
          return dr * dr + dg * dg + db * db < 43 * 43;
        })) g.rect(x, y, 1, 1);
      }
    g.clip();
    draw();
    g.restore();
  };
  const stroke = (color: string, points: number[], width = 0.4) => {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(points[0]!, points[1]!);
    for (let i = 2; i < points.length; i += 2) g.lineTo(points[i]!, points[i + 1]!);
    g.stroke();
  };
  const dot = (color: string, x: number, y: number, r = 0.35) => {
    g.fillStyle = color;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  };
  const diamond = (color: string, x: number, y: number, w = 0.7, h = 0.6) => {
    stroke(color, [x-w,y,x,y-h,x+w,y,x,y+h,x-w,y], 0.32);
  };
  const fabric = f.cloth;
  const pale = lit(fabric, 0.46);
  const dark = shade(fabric, 0.60);
  const trim = f.hatColor2 ?? f.cloth2 ?? '#e8c89a';
  mask([fabric, shade(fabric,0.78), f.cloth2, spr.look.stripe, '#e8e0d0', '#c8c0b0'], left-2, R.shY, right+3, R.hem+1, () => {
    // Common tailoring: seam, shoulder and reflected fold.
    stroke(pale, [left+.7,R.shY+1,left+1.5,R.shY+2.6,left+1.1,R.waist-.3], .55);
    stroke(dark, [right-1.6,R.shY+1.7,right-2.3,R.waist-1,right-1.1,R.hem], .55);
    switch (id) {
      case 'gulchehra':
      case 'zarrina':
        for(let y=R.waist+1.8;y<R.hem;y+=2.5)
          for(let u=left+.9;u<right;u+=2.6) diamond(lit(fabric,.46),u,y,.6,.75);
        stroke(spr.look.sash ?? trim,[left+.6,R.waist+.3,right-.6,R.waist+.3],.6);
        break;
      case 'arzu':
      case 'sitora':
        stroke(trim,[left+1,R.shY+1,NPC_CX,R.shY+3.2,NPC_CX+.2,R.waist],.55);
        stroke(dark,[left+.7,R.waist-1.8,left+2.8,R.waist-1.8],.55);
        for(let y=R.shY+4;y<R.waist;y+=2.2) dot(trim,NPC_CX+.8,y,.32);
        break;
      case 'halim':
        stroke('#c4ab82',[left+.8,R.shY+1,left+2,R.shY+4,left+2,R.waist],.65);
        stroke('#c4ab82',[right-1,R.shY+1,right-2,R.shY+4,right-2,R.waist],.65);
        stroke('#4b5052',[NPC_CX-1.8,R.waist-3,NPC_CX+1.8,R.waist-3,NPC_CX+1.4,R.waist-1],.48);
        break;
      case 'nasiba':
        // A practical plum driving jacket, lapels, zipper and welt pocket.
        stroke('#d8b385', [left+1,R.shY+.9,NPC_CX-.4,R.shY+3,NPC_CX+2,R.shY+.9], .65);
        stroke('#b58b99', [NPC_CX-.4,R.shY+3,NPC_CX-.4,R.waist+.5], .52);
        stroke('#3a283b', [left+.9,R.waist-1.5,left+3,R.waist-1.2], .65);
        stroke('#d8b385', [left+1,R.waist-1.8,left+3,R.waist-1.5], .3);
        dot('#e6c49b',NPC_CX-.4,R.shY+4.1,.42);
        break;
      case 'bobo':
        for (let u = left+1; u < right; u += 2.6)
          stroke(lit(fabric,.34), [u,R.shY+2,u-.2,R.waist-.5,u-.9,R.hem-.5], .4);
        for (let u = left; u < right+1; u += 1.7)
          diamond(trim,u,R.hem-.55,.55,.55);
        break;
      case 'kampir':
        for (let y = R.waist+1.2; y < R.hem; y+=2.1)
          for (let u = left+.6; u<right; u+=2.8) diamond('#e4ba83',u,y,.65,.75);
        stroke('#a37a62',[right-3,R.waist+.8,right-3,R.hem-1,right+.2,R.hem-1],.5);
        break;
      case 'rafik':
        stroke('#f6cd7d',[left+.4,R.shY+3.7,right-.2,R.shY+3.7],.55);
        stroke('#25304e',[NPC_CX-.1,R.shY+1,NPC_CX-.1,R.waist],.55);
        dot('#f9d58b',NPC_CX+.1,R.shY+2.2,.45);
        stroke('#f49a61',[left+1,R.waist-2,left+3,R.waist-2],.65);
        break;
      case 'zebo':
        stroke('#dab079',[left+1,R.shY+.7,left+2.2,R.shY+3.2,right-1,R.waist-.2],.8);
        stroke('#76513d',[left+1.2,R.shY+.7,left+2.4,R.shY+3.2,right-.8,R.waist-.2],.35);
        for (let u=left+1;u<right;u+=2.3) dot('#e2c29b',u,R.waist-.4,.4);
        break;
      case 'alpinist':
        for (let y=R.shY+2.2;y<R.waist;y+=2.6) {
          stroke('#982d52',[left+.3,y,NPC_CX,y+.45,right-.3,y],.6);
          stroke('#ff9bac',[left+.5,y+.75,NPC_CX,y+1.1,right-.7,y+.7],.36);
        }
        stroke('#ffd4df',[NPC_CX,R.shY+1,NPC_CX+.1,R.waist+.1],.55);
        dot('#fce0b5',NPC_CX+.3,R.shY+2,.45);
        break;
    }
  });
  // Native subpixel textile ornament on the moving headwear.
  const hat = f.hatColor ?? f.hair;
  mask([hat,shade(hat,.78),trim],hx-2,hy-4,hx+9,hy+2,() => {
    const band = id==='bobo' ? hy-.55 : hy+.2;
    stroke(lit(hat,.5),[X(.9),band-.5,X(3),band-.8,X(6.2),band-.45],.48);
    if (id==='bobo' || id==='kampir' || id==='zebo') {
      for(let u=1.5;u<6;u+=1.6) diamond(trim,X(u),band,.5,.55);
    } else if (id==='rafik' || id==='nasiba') {
      stroke(id==='nasiba' ? '#e5d3a6' : '#f9c46c',[X(2.3),hy-.55,X(4.5),hy-.55],.6);
    } else if (id==='alpinist') {
      stroke('#ffe4ed',[X(2),hy+.3,X(4.5),hy+.45,X(6.4),hy+.25],.7);
    } else {
      stroke(lit(hat,.42),[X(2),hy+.3,X(4.5),hy+.45,X(6.4),hy+.25],.45);
    }
  });
  // Cheek light and eye glint are small independent details, not pixel smoothing.
  mask([f.skin, shade(f.skin,.78), lit(f.skin,.15)],hx+1,hy+1,hx+8,hy+6.8,() => {
    stroke(lit(f.skin,.42),[X(3.2),hy+2.15,X(5.2),hy+2.15],.45);
    stroke(shade(f.skin,.76),[X(6.5),hy+3.7,X(7.05),hy+4.45,X(5.8),hy+4.6],.43);
    if (f.old) {
      stroke(shade(f.skin,.70),[X(3.25),hy+4.1,X(3.75),hy+4.55],.35);
      stroke(shade(f.skin,.74),[X(5.15),hy+4.5,X(5.65),hy+4.95],.35);
    }
  });
  if (id==='nasiba') {
    // The long hair is drawn in the original low-res silhouette too.
    mask([f.hair,shade(f.hair,.8),lit(f.hair,.3)],hx-2,hy+1,hx+9,hy+12,() => {
      stroke('#795766',[X(.35),hy+2.1,X(.05),hy+5.4,X(-.35),hy+8.7,X(.1),hy+10.5],.42);
      stroke('#b08491',[X(.6),hy+3.5,X(.3),hy+5.6],.28);
    });
    mask([f.skin,shade(f.skin,.78),lit(f.skin,.15)],hx-1,hy+1,hx+9,hy+7,() => {
      stroke('#774c50',[X(4.75),hy+5.65,X(5.55),hy+5.85,X(6.35),hy+5.45],.32);
      stroke('#edbd92',[X(3.2),hy+4.4,X(4.2),hy+4.6],.34);
    });
    dot('#e6b982',X(2.1),hy+4.75,.38);
  }
  if (spr.look.build === 'woman' || spr.look.build === 'oldwoman') {
    mask([f.skin,shade(f.skin,.78),lit(f.skin,.15)],hx-1,hy+1,hx+9,hy+7,() => {
      stroke(shade(f.skin,.69),[X(4.9),hy+5.55,X(5.55),hy+5.76,X(6.15),hy+5.5],.32);
      if(!blink && !f.glasses) stroke(f.hair,[X(5.8),hy+3.04,X(6.65),hy+3.08],.32);
    });
    if(spr.look.earrings && f.hat !== 'scarf' && f.hat !== 'hood')
      dot(spr.look.earrings,X(2.1),hy+4.75,.37);
  }
  if (!blink && !f.glasses) {
    dot('#f8e4bb',X(4.28),hy+3.26,.22);
    dot('#f8e4bb',X(6.26),hy+3.25,.22);
  }
  if (id==='bobo') mask([f.beardColor, f.hair],hx+1,hy+5,hx+8,hy+12,() => {
    for(let u=3.5;u<=6.5;u+=1.2)
      stroke('#a69cae',[X(u),hy+6,X(5+(u-5)*.45),hy+10.3],.42);
    stroke('#fff2d9',[X(5),hy+6.7,X(5.2),hy+10.2],.4);
  });
  g.globalCompositeOperation = 'source-over';
  return cacheDetail(base,c);
}

function cacheDetail(base: HTMLCanvasElement, c: HTMLCanvasElement) {
  if (detailFrames.size >= DETAIL_LIMIT) {
    const oldest = detailFrames.keys().next().value;
    if (oldest) detailFrames.delete(oldest);
  }
  detailFrames.set(base,c);
  return c;
}

/** Покой, кадры своего дела, приветствие. */
function posesFor(L: Look): Pose[] {
  const greet: Pose = { front: 'chest', back: 'down', k: 0 };
  const rest = (front: Arm, back: Arm = 'down'): Pose => ({ front, back, k: 0 });
  if (L.stance === 'brace') return [
    rest('down', 'back'),
    { front: 'forward', back: 'forward', k: 0, nod: true },
    greet,
  ];
  switch (L.prop) {
    case 'piala':
      return [
        rest('hold', 'back'),
        { front: 'raise', back: 'back', k: 1 },
        { front: 'raise', back: 'back', k: 1, nod: true },
        { front: 'hold', back: 'back', k: 0 },
        { front: 'chest', back: 'back', k: 0 },
      ];
    case 'phone':
      return [
        rest('hold'),
        { front: 'raise', back: 'down', k: 1 },
        { front: 'raise', back: 'hip', k: 2 },
        { front: 'raise', back: 'hip', k: 1 },
        { front: 'up', back: 'down', k: 3 },
      ];
    case 'rod':
      return [
        rest('staff', 'hold'),
        { front: 'staff', back: 'hold', k: 1 },
        { front: 'staff', back: 'hold', k: 2 },
        { front: 'staff', back: 'hold', k: 1 },
        { front: 'staff', back: 'chest', k: 0 },
      ];
    case 'bread':
      return [
        rest('hold', 'hold'),
        { front: 'hold', back: 'hold', k: 1, nod: true },
        { front: 'forward', back: 'down', k: 2 },
        { front: 'hold', back: 'hold', k: 1, nod: true },
        greet,
      ];
    case 'map':
      return [
        rest('hold', 'hold'),
        { front: 'hold', back: 'hold', k: 0, nod: true },
        { front: 'raise', back: 'hold', k: 1, nod: true },
        { front: 'hold', back: 'hold', k: 0, nod: true },
        { front: 'chest', back: 'hold', k: 2 },
      ];
    case 'coins':
      return [
        rest('hold', 'hip'),
        { front: 'hold', back: 'hip', k: 1 },
        { front: 'hold', back: 'hip', k: 2 },
        { front: 'hold', back: 'hip', k: 1 },
        greet,
      ];
    case 'lamp':
      return [
        rest('down', 'hip'),
        { front: 'raise', back: 'hip', k: 1 },
        { front: 'raise', back: 'hip', k: 2 },
        { front: 'raise', back: 'hip', k: 1 },
        { front: 'up', back: 'hip', k: 0 },
      ];
    case 'crook':
      return [
        rest('staff', 'back'),
        { front: 'staff', back: 'back', k: 0, nod: true },
        { front: 'staff', back: 'cup', k: 0, open: true },
        { front: 'staff', back: 'back', k: 0 },
        { front: 'staff', back: 'chest', k: 0 },
      ];
    case 'binoculars':
      return [
        rest('down', 'down'),
        { front: 'raise', back: 'raise', k: 1 },
        { front: 'raise', back: 'raise', k: 1 },
        { front: 'raise', back: 'raise', k: 1 },
        greet,
      ];
    case 'stick':
      return [
        rest('hold'),
        { front: 'up', back: 'down', k: 1, hop: 1 },
        { front: 'up', back: 'up', k: 2, hop: 0 },
        { front: 'hold', back: 'down', k: 0 },
        { front: 'up', back: 'down', k: 0 },
      ];
    case 'axe':
      return [
        rest('down', 'hip'),
        { front: 'forward', back: 'hip', k: 1 },
        { front: 'forward', back: 'forward', k: 1, nod: true },
        { front: 'forward', back: 'hip', k: 1 },
        { front: 'up', back: 'hip', k: 2 },
      ];
    case 'telescope':
      return [
        rest('hold', 'back'),
        { front: 'raise', back: 'raise', k: 1 },
        { front: 'raise', back: 'raise', k: 1 },
        { front: 'hold', back: 'back', k: 0 },
        { front: 'chest', back: 'back', k: 2 },
      ];
    case 'spear':
      return [
        rest('staff', 'down'),
        { front: 'staff', back: 'cup', k: 0, open: true },
        { front: 'staff', back: 'cup', k: 0, open: true },
        { front: 'staff', back: 'down', k: 0 },
        { front: 'staff', back: 'chest', k: 0 },
      ];
    case 'abacus':
      return [
        rest('hold', 'hold'),
        { front: 'hold', back: 'hold', k: 1, nod: true },
        { front: 'hold', back: 'hold', k: 2, nod: true },
        { front: 'hold', back: 'hold', k: 1, nod: true },
        greet,
      ];
    case 'oar':
      return [
        rest('staff', 'down'),
        { front: 'staff', back: 'hip', k: 0 },
        { front: 'staff', back: 'up', k: 0 },
        { front: 'staff', back: 'hip', k: 0 },
        { front: 'staff', back: 'chest', k: 0 },
      ];
    case 'brush':
      return [
        rest('hold', 'hold'),
        { front: 'hold', back: 'hold', k: 1, nod: true },
        { front: 'hold', back: 'hold', k: 2, nod: true },
        { front: 'hold', back: 'hold', k: 1, nod: true },
        greet,
      ];
    case 'scale':
      return [
        rest('forward', 'down'),
        { front: 'forward', back: 'hold', k: 1 },
        { front: 'forward', back: 'hold', k: 2 },
        { front: 'forward', back: 'hold', k: 1 },
        greet,
      ];
    case 'water':
      return [
        rest('cup', 'cup'),
        { front: 'cup', back: 'raise', k: 1, nod: true },
        { front: 'cup', back: 'cup', k: 2, nod: true },
        { front: 'raise', back: 'cup', k: 3, nod: true },
        { front: 'chest', back: 'down', k: 0 },
      ];
    default:
      return [
        rest('down'),
        { front: 'hip', back: 'down', k: 0 },
        { front: 'hip', back: 'hip', k: 0 },
        { front: 'hip', back: 'down', k: 0 },
        greet,
      ];
  }
}

// ─────────── сборка ───────────
function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, Math.round(((n >> 16) & 255) * k)));
  const g = Math.max(0, Math.min(255, Math.round(((n >> 8) & 255) * k)));
  const b = Math.max(0, Math.min(255, Math.round((n & 255) * k)));
  return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
}
const lit = (hex: string, k: number): string => mix(hex, '#fff0d0', k);

interface Rig {
  top: number;
  shY: number;
  waist: number;
  half: number;
  stoop: number;
  kid: boolean;
  /** Низ одежды. */
  hem: number;
}

function rigFor(L: Look, breath: number, hop: number): Rig {
  let top = NPC_FY - 25;
  let half = 4;
  let stoop = 0;
  let torso = 8;
  switch (L.build) {
    case 'old':
      top += 1;
      stoop = 1;
      break;
    case 'woman':
      top += 1;
      half = 4;
      torso = 7;
      break;
    case 'oldwoman':
      top += 2;
      half = 5;
      stoop = 1;
      torso = 7;
      break;
    case 'kid':
      top = NPC_FY - 18;
      half = 3;
      torso = 5;
      break;
    case 'stout':
      half = 5;
      break;
    case 'thin':
      top -= 1;
      half = 3;
      torso = 9;
      break;
    case 'spirit':
      top -= 1;
      half = 3;
      torso = 7;
      break;
    case 'guard':
      top -= 1;
      half = 5;
      torso = 9;
      break;
  }
  top -= hop;
  const shY = top + 7 + breath;
  const waist = top + 7 + torso;
  let hem = waist + 1;
  switch (L.garment) {
    case 'chapan':
      hem = NPC_FY - 3;
      break;
    case 'dress':
      hem = NPC_FY - 1;
      break;
    case 'coat':
    case 'caftan':
      hem = NPC_FY - 4;
      break;
    case 'armor':
      hem = waist + 4;
      break;
    case 'puffer':
    case 'jacket':
      hem = waist + 1;
      break;
    case 'vest':
    case 'overalls':
      hem = waist;
      break;
  }
  if (L.build === 'spirit') hem = NPC_FY - 2;
  return { top: top + breath, shY, waist, half, stoop, kid: L.build === 'kid', hem: hem - hop };
}

/** Кисть: куда приходит рука в позе (относительно плеча). */
function armPts(a: Arm, front: boolean, R: Rig): { e: [number, number]; h: [number, number] } {
  const s = R.kid ? 0.7 : 1;
  const P = (x: number, y: number): [number, number] => [Math.round(x * s), Math.round(y * s)];
  switch (a) {
    case 'down':
      return { e: P(0, 4), h: P(0, 7) };
    case 'hold':
      return { e: P(0, 4), h: P(3, 4) };
    case 'chest':
      return front ? { e: P(1, 4), h: P(-2, 3) } : { e: P(0, 4), h: P(2, 3) };
    case 'raise':
      return { e: P(2, 3), h: P(3, -2) };
    case 'up':
      return { e: P(2, -1), h: P(3, -5) };
    case 'forward':
      return { e: P(2, 2), h: P(5, 2) };
    case 'hip':
      return { e: P(2, 3), h: P(1, 6) };
    case 'back':
      return { e: P(-1, 4), h: P(-1, 6) };
    case 'staff':
      return { e: P(1, 3), h: P(3, 3) };
    case 'cup':
      return { e: P(1, 4), h: P(4, 3) };
  }
}

function drawNpc(
  f: FaceDef,
  L: Look,
  pose: Pose,
  breath: number,
  blink: boolean,
  turn: boolean,
): { c: HTMLCanvasElement; fx: { x: number; y: number }; headUp: number } {
  const p = new Pix(NPC_W, NPC_H);
  const R = rigFor(L, breath, pose.hop ?? 0);
  const CX = NPC_CX;
  const FY = NPC_FY;
  const c1 = f.cloth;
  const c2 = f.cloth2 ?? L.stripe ?? lit(c1, 0.3);
  const st = L.stripe ?? c2;
  const skin = f.skin;
  const skD = shade(skin, 0.78);
  const pants = L.pants ?? '#2a2234';
  const boots = L.boots ?? '#2a1a14';
  const sleeve = L.garment === 'vest' ? (f.cloth2 ?? '#e8e0d0') : L.garment === 'overalls' ? '#7a7a8a' : c1;
  const x0 = CX - R.half;
  const x1 = CX + R.half - 1;

  // ── за спиной ──
  const sx = R.shY;
  if (L.back === 'thermobox') {
    p.rect(x0 - 6, sx - 1, 7, 8, '#e85a2a');
    p.rect(x0 - 6, sx - 1, 7, 1, '#ff8a5a');
    p.rect(x0 - 6, sx + 6, 7, 1, '#a83a1a');
    p.rect(x0 - 5, sx + 2, 5, 2, '#ffd46b');
  } else if (L.back === 'pack') {
    p.rect(x0 - 4, sx - 1, 5, 9, '#5a4a6a');
    p.rect(x0 - 4, sx - 1, 5, 1, '#7a6a8a');
    p.rect(x0 - 4, sx + 3, 5, 1, '#e83a5a');
    p.rect(x0 - 3, sx - 3, 3, 2, '#e8c85a'); // скатка-верёвка
  } else if (L.back === 'tube') {
    p.line(x0 - 3, sx + 8, x0 + 1, sx - 4, '#6a4a2a', 2);
    p.set(x0 + 1, sx - 5, '#c8a070');
  }
  if (f.hat === 'scarf' && L.build !== 'kid') {
    // хвост платка по спине
    const hx = CX - 3 + R.stoop;
    for (let y = R.top + 1; y < sx + 6; y++)
      p.set(hx - 1 - (y > sx + 2 ? 1 : 0), y, shade(f.hatColor ?? c1, 0.8));
  }

  // ── задняя рука ──
  const shF: [number, number] = [x1, sx + 1];
  const shB: [number, number] = [x0, sx + 1];
  const aB = armPts(pose.back, false, R);
  const backSleeve = shade(sleeve, 0.72);
  const bE: [number, number] = [shB[0] + aB.e[0], shB[1] + aB.e[1]];
  const bH: [number, number] = [shB[0] + aB.h[0], shB[1] + aB.h[1]];
  if (pose.back !== 'back') {
    p.line(shB[0], shB[1], bE[0], bE[1], backSleeve, 2);
    p.line(bE[0], bE[1], bH[0], bH[1], backSleeve, 2);
    p.set(bH[0], bH[1], skD);
  }

  // ── ноги ──
  if (L.build !== 'spirit') {
    const legTop = Math.min(R.waist, R.hem);
    const legX = [CX - 3 + (R.half > 4 ? 0 : 1) - (R.kid ? 0 : 0), CX + (R.half > 4 ? 1 : 0)];
    legX.forEach((lx, i) => {
      for (let y = legTop; y <= FY - (pose.hop ?? 0); y++) {
        const boot = y >= FY - 1 - (pose.hop ?? 0);
        const c = boot ? (i ? boots : shade(boots, 0.75)) : i ? pants : shade(pants, 0.75);
        p.set(lx, y, c);
        p.set(lx + 1, y, c);
        if (boot && y === FY - (pose.hop ?? 0)) p.set(lx + 2, y, c);
      }
    });
    if (L.garment === 'dress') {
      // шаровары-эзор с вышитой каймой
      for (const lx of legX) {
        p.set(lx, FY - 2, st);
        p.set(lx + 1, FY - 2, st);
      }
    }
  }

  // ── туловище ──
  const belly = L.build === 'stout' ? 1 : 0;
  for (let y = sx; y <= R.hem; y++) {
    const flare = y > R.waist ? Math.min(2, Math.floor((y - R.waist) / 3)) : 0;
    // Distinguish the adult woman's cut from the straight male rig.
    // Shoulders and arm anchors stay unchanged; only the waist is tailored.
    const fitted = L.build === 'woman' && L.garment !== 'puffer' &&
      y >= R.waist - 3 && y <= R.waist + 1 ? 1 : 0;
    const l = x0 - flare + fitted;
    const r = x1 + flare - fitted + (belly && y > sx + 2 && y < R.waist + 1 ? 1 : 0);
    for (let x = l; x <= r; x++) {
      if (y === sx && (x === l || x === r)) continue;
      let c = c1;
      const rel = (x - l) / Math.max(1, r - l);
      if (L.garment === 'chapan' && (x - CX + 40) % 3 === 0) c = st;
      if (L.garment === 'dress' && L.build !== 'spirit' && y > R.waist && (x + y) % 4 === 0) c = st;
      if (L.garment === 'dress' && L.build !== 'spirit' && y > R.waist && (x + y) % 4 === 2)
        c = shade(c1, 0.8);
      if (L.garment === 'puffer' && (y - sx) % 3 === 2) c = shade(c1, 0.75);
      if (L.garment === 'armor')
        c = (y - sx) % 2 === 1 ? shade(c1, 0.7) : (x + (y - sx)) % 3 === 0 ? lit(c1, 0.2) : c1;
      if (L.garment === 'overalls' && y < sx + 3 && x !== l + 1 && x !== r - 1) c = sleeve;
      if (L.garment === 'vest' && x > l + 1 && x < r - 1 && y <= R.waist) c = f.cloth2 ?? '#e8e0d0';
      if (L.garment === 'jacket' || L.garment === 'puffer') if (y > R.waist) c = shade(c1, 0.85);
      if (rel < 0.25) c = shade(c, 0.78);
      else if (rel > 0.8 && x === r) c = lit(c, 0.12);
      p.set(x, y, c);
    }
  }
  // детали одежды
  switch (L.garment) {
    case 'chapan':
    case 'caftan':
    case 'coat': {
      // запах спереди, кант, рубаха в вырезе
      for (let y = sx; y <= R.hem; y++)
        p.set(
          x1 - 1 + (y > R.waist ? Math.min(2, Math.floor((y - R.waist) / 3)) : 0),
          y,
          L.garment === 'coat' ? shade(c1, 0.6) : c2,
        );
      p.set(x1 - 1, sx, '#e8e0d0');
      p.set(x1 - 2, sx, '#e8e0d0');
      if (L.garment === 'caftan') {
        for (let k = 0; k < 3; k++)
          for (let j = 0; j <= 2 - k; j++) p.set(x1 - 1 - j, sx + k, k + j === 0 ? '#f4ecd8' : c2);
      }
      if (L.garment === 'coat') for (let k = 0; k < 3; k++) p.set(x1 - 2, sx + 2 + k * 2, st);
      break;
    }
    case 'jacket':
      p.set(x1, sx, lit(c1, 0.3));
      if (L.stripe) for (let x = x0; x <= x1 + belly; x++) p.set(x, sx + 4, L.stripe);
      if (L.scarf) {
        // шейный платок: полоса у ворота и узелок с хвостиком спереди
        for (let x = x0 - 1; x <= x1 + 1; x++) {
          p.set(x, sx - 1, x < x0 + 1 ? shade(L.scarf, 0.75) : lit(L.scarf, 0.2));
          p.set(x, sx, x < x0 + 1 ? shade(L.scarf, 0.75) : L.scarf);
        }
        // хвостик развевается за спину, узелок — спереди
        p.set(x0 - 2, sx, L.scarf);
        p.set(x0 - 3, sx + 1, shade(L.scarf, 0.85));
        p.set(x1, sx + 1, L.scarf);
        p.set(x1, sx + 2, shade(L.scarf, 0.8));
      }
      break;
    case 'overalls':
      if (L.stripe) for (let x = x0; x <= x1; x++) p.set(x, R.waist - 1, L.stripe);
      for (let y = R.waist + 1; y < FY - 1; y++) {
        // штанины комбинезона
        p.set(CX - 2, y, shade(c1, 0.75));
        p.set(CX - 1, y, shade(c1, 0.75));
        p.set(CX + 1, y, c1);
        p.set(CX + 2, y, c1);
      }
      break;
    case 'armor':
      for (let x = x0 - 1; x <= x1 + 1; x++) p.set(x, sx, L.stripe ?? '#c8a040');
      p.set(x0 - 1, sx + 1, shade(c1, 0.8));
      p.set(x1 + 1, sx + 1, c1);
      break;
    case 'dress':
      p.set(x1 - 1, sx, st);
      p.set(x1 - 2, sx + 1, st);
      if (L.build === 'spirit') {
        // подол растворяется струями
        for (let x = x0 - 2; x <= x1 + 2; x++) {
          const len = 2 + ((x * 7) % 3);
          for (let k = 0; k < len; k++)
            p.set(x, R.hem + 1 + k, k === len - 1 ? lit(c1, 0.5) : shade(c1, 0.9 - k * 0.08));
        }
      }
      break;
  }
  // кушак
  if (L.sash && L.garment !== 'armor') {
    for (let x = x0 - 1; x <= x1 + 1 + belly; x++) p.set(x, R.waist, x === x1 ? lit(L.sash, 0.3) : L.sash);
    p.set(x1, R.waist + 1, L.sash);
    p.set(x1, R.waist + 2, shade(L.sash, 0.8));
  } else if (L.garment === 'armor') {
    for (let x = x0 - 1; x <= x1 + 1; x++) p.set(x, R.waist, L.sash ?? '#8a2a2a');
  }
  // фартук у Бибигул
  if (L.apron)
    for (let y = R.waist; y < FY - 2; y++)
      for (let x = x1 - 3; x <= x1 + 1; x++)
        p.set(x, y, x === x1 + 1 ? '#c8c0b0' : y === R.waist ? '#c8a040' : '#e8e0d0');

  // ── голова ──
  const hx = CX - 3 + R.stoop + (pose.nod ? 1 : 0);
  const hy = R.top + (pose.nod ? 1 : 0);
  head(p, f, L, hx, hy, blink, turn, !!pose.open);
  // шея
  p.set(CX - 1 + R.stoop, hy + 7, skD);
  p.set(CX + R.stoop, hy + 7, skD);

  // ── передняя рука и вещь ──
  const aF = armPts(pose.front, true, R);
  const fE: [number, number] = [shF[0] + aF.e[0], shF[1] + aF.e[1]];
  const fH: [number, number] = [shF[0] + aF.h[0], shF[1] + aF.h[1]];
  const fx = prop(p, f, L, pose, fH, bH, hx, hy, R, 'under');
  p.line(shF[0], shF[1], fE[0], fE[1], sleeve, 2);
  p.line(fE[0], fE[1], fH[0], fH[1], sleeve, 2);
  p.set(fE[0], fE[1] - 1, lit(sleeve, 0.12));
  p.set(fH[0], fH[1], skin);
  p.set(fH[0] + 1, fH[1], skin);
  prop(p, f, L, pose, fH, bH, hx, hy, R, 'over');
  p.outline(OUT);
  // свечение духа: край не чёрный, а тёмно-золотой — дух светится, но силуэт читается и на светлом фоне
  if (f.glow) {
    const n = parseInt(mix(f.glow, OUT, 0.62).slice(1), 16);
    for (let i = 0; i < p.w * p.h; i++)
      if (p.data[i * 4 + 3] && p.data[i * 4] === 0x0d && p.data[i * 4 + 1] === 0x07) {
        p.data[i * 4] = (n >> 16) & 255;
        p.data[i * 4 + 1] = (n >> 8) & 255;
        p.data[i * 4 + 2] = n & 255;
        p.data[i * 4 + 3] = 225;
      }
  }
  return { c: p.toCanvas(), fx: { x: fx[0] - CX, y: fx[1] - FY }, headUp: FY - R.top + 2 };
}

function head(
  p: Pix,
  f: FaceDef,
  L: Look,
  hx: number,
  hy: number,
  blink: boolean,
  turn: boolean,
  open: boolean,
): void {
  // рисуем лицом вправо в своей сетке 7×7, при повороте — зеркалим
  const X = (dx: number): number => (turn ? hx + 6 - dx : hx + dx);
  const S = (dx: number, dy: number, c: string): void => p.set(X(dx), hy + dy, c);
  const skin = f.shadow ? '#2a1644' : f.skin;
  const skD = shade(skin, 0.78);
  const skL = lit(skin, 0.15);
  const hair = f.hair;
  const hc = f.hatColor ?? hair;
  const h2 = f.hatColor2 ?? '#ffd27a';
  const eye = f.shadow ? '#ff3d8b' : (f.eyes ?? '#1a1020');
  // лицо
  for (let dy = 1; dy < 7; dy++)
    for (let dx = 1; dx < 7; dx++) {
      if (dy === 6 && (dx === 1 || dx === 6)) continue;
      S(dx, dy, dx <= 2 ? skD : dy === 2 && dx > 3 ? skL : skin);
    }
  S(7, 4, skin); // нос
  if (L.build !== 'woman' && L.build !== 'oldwoman' && L.build !== 'spirit') S(7, 3, skD);
  // ухо
  S(2, 3, shade(skin, 0.68));
  S(2, 4, skD);
  // глаза
  if (blink) {
    S(4, 3, shade(skin, 0.6));
    S(6, 3, shade(skin, 0.6));
  } else {
    S(4, 3, eye);
    S(6, 3, eye);
    if (!f.shadow) S(4, 2, f.old ? shade(f.beardColor ?? hair, 1) : shade(hair, 1));
  }
  if (f.old) S(5, 4, skD);
  // рот
  if (open) {
    S(5, 5, '#3a0e14');
    S(6, 5, '#3a0e14');
    S(6, 6, '#3a0e14');
  } else if (f.smile) {
    S(5, 5, shade(skin, 0.6));
    S(6, 5, shade(skin, 0.7));
  } else S(6, 5, shade(skin, 0.62));
  if (f.glasses) {
    S(3, 3, '#c8f0ff');
    S(4, 3, blink ? '#8ab0c8' : '#c8f0ff');
    S(5, 3, '#5a6a7a');
    S(6, 3, blink ? '#8ab0c8' : '#c8f0ff');
    S(7, 3, '#c8f0ff');
  }
  // волосы
  const bald = !!f.old && (f.hat === 'none' || !f.hat);
  if (bald) {
    S(0, 2, hair);
    S(0, 3, hair);
    S(1, 2, hair);
    S(1, 3, shade(hair, 0.8));
    for (let dx = 1; dx < 6; dx++) S(dx, 0, dx === 3 ? lit(skin, 0.3) : skin);
    for (let dx = 1; dx < 7; dx++) S(dx, 1, dx === 4 ? lit(skin, 0.25) : skin);
  } else {
    for (let dx = 1; dx < 6; dx++) S(dx, 0, hair);
    for (let dx = 0; dx < 6; dx++) S(dx, 1, dx === 3 ? lit(hair, 0.2) : hair);
    for (let dy = 2; dy < 5; dy++) {
      S(0, dy, hair);
      S(1, dy, hair);
    }
    S(6, 1, hair);
    if (L.hairLong)
      for (let dy = 2; dy < 11; dy++) {
        S(0, dy, dy % 3 ? hair : lit(hair, 0.3));
        S(-1, dy + 1, shade(hair, 0.8));
      }
  }
  // борода
  const bc = f.beardColor ?? hair;
  if (f.beard === 'long') {
    // борода от скул клином на грудь
    const rows: [number, number][] = [
      [3, 7],
      [3, 7],
      [3, 6],
      [4, 6],
      [4, 6],
      [4, 5],
      [5, 5],
    ];
    rows.forEach(([a, b], i) => {
      for (let dx = a; dx <= b; dx++)
        S(dx, 5 + i, (dx + i) % 3 === 0 ? shade(bc, 0.78) : dx === b ? lit(bc, 0.2) : bc);
    });
    S(5, 4, bc);
    S(6, 4, bc);
    S(7, 4, shade(bc, 0.85));
    if (open) S(6, 5, '#3a0e14');
  } else if (f.beard === 'short') {
    for (let dx = 2; dx < 7; dx++) S(dx, 6, bc);
    S(2, 5, bc);
    S(3, 5, bc);
    S(4, 5, bc);
    S(5, 4, shade(bc, 0.85));
    S(6, 4, bc);
    S(7, 5, shade(bc, 0.85));
    S(3, 7, shade(bc, 0.8));
    S(4, 7, bc);
    S(5, 7, bc);
  } else if (f.beard === 'mustache') {
    S(5, 4, bc);
    S(6, 4, bc);
    S(7, 5, shade(bc, 0.85));
  }
  // головной убор
  switch (f.hat) {
    case 'tubeteika':
      for (let dx = 2; dx < 6; dx++) S(dx, -2, lit(hc, 0.25));
      for (let dx = 1; dx < 7; dx++) S(dx, -1, hc);
      S(3, -1, h2);
      S(5, -1, h2);
      for (let dx = 1; dx < 7; dx++) S(dx, 0, dx % 2 ? h2 : shade(hc, 0.8));
      break;
    case 'cap':
      for (let dy = -1; dy < 2; dy++)
        for (let dx = 0; dx < 7; dx++)
          if (!(dy === -1 && (dx === 0 || dx === 6))) S(dx, dy, dy === -1 ? lit(hc, 0.2) : hc);
      if (L.capBack) {
        S(-1, 1, shade(hc, 0.8));
        S(-2, 1, shade(hc, 0.8));
      } else {
        S(7, 1, shade(hc, 0.8));
        S(8, 1, shade(hc, 0.8));
      }
      S(3, 0, h2);
      break;
    case 'turban':
      for (let dy = -3; dy < 2; dy++)
        for (let dx = 0; dx < 8; dx++) {
          if ((dy === -3 && (dx < 2 || dx > 5)) || (dy === -2 && (dx === 0 || dx === 7))) continue;
          S(dx, dy, (dx + dy) % 3 === 0 ? shade(hc, 0.78) : dy === -3 ? lit(hc, 0.2) : hc);
        }
      S(6, -1, h2);
      S(6, -2, '#f4ecd8');
      break;
    case 'scarf':
      for (let dy = -1; dy < 2; dy++)
        for (let dx = 0; dx < 7; dx++)
          if (!(dy === -1 && (dx === 0 || dx === 6))) S(dx, dy, (dx + dy) % 3 === 0 ? h2 : hc);
      for (let dy = 2; dy < 7; dy++) {
        S(0, dy, hc);
        S(1, dy, dy % 2 ? h2 : hc);
      }
      S(7, 1, hc);
      break;
    case 'hood':
      if (L.hood === 'back') {
        // капюшон откинут на спину, на шее платок
        for (let dy = 3; dy < 9; dy++) S(-1, dy, shade(hc, 0.85));
        for (let dy = 5; dy < 9; dy++) S(0, dy, hc);
        S(4, 7, f.cloth2 ?? h2);
        S(5, 7, f.cloth2 ?? h2);
        S(6, 7, shade(f.cloth2 ?? h2, 0.8));
        break;
      }
      for (let dy = -1; dy < 8; dy++)
        for (let dx = -1; dx < 8; dx++) {
          const face = dx >= 3 && dy >= 1 && dy <= 6;
          if (face || (dy === -1 && (dx === -1 || dx > 5)) || (dx === 7 && dy > 1)) continue;
          S(dx, dy, dx <= 0 ? shade(hc, 0.8) : dy === -1 ? lit(hc, 0.2) : hc);
        }
      for (let dy = 1; dy < 7; dy++) S(3, dy, L.hood === 'fur' ? (dy % 2 ? h2 : lit(h2, 0.3)) : h2);
      if (L.hood === 'fur') for (let dx = 3; dx < 7; dx++) S(dx, 0, dx % 2 ? h2 : lit(h2, 0.3));
      if (L.goggles) {
        S(4, 0, '#2a2a3a');
        S(5, 0, '#ffb05a');
        S(6, 0, '#ffb05a');
        S(7, 0, '#2a2a3a');
      }
      break;
    case 'helmet':
      if (L.helmet === 'guard') {
        for (let dy = -3; dy < 2; dy++) {
          const w = dy === -3 ? 1 : dy === -2 ? 3 : 7;
          for (let k = 0; k < w; k++) S(3 - Math.floor(w / 2) + k, dy, k === 0 && w > 1 ? lit(hc, 0.4) : hc);
        }
        S(3, -4, h2);
        for (let dx = 0; dx < 8; dx++) S(dx, 1, dx % 2 ? h2 : shade(h2, 0.75));
        S(7, 2, hc);
        S(7, 3, hc);
        for (let dy = 2; dy < 8; dy++) {
          S(0, dy, dy % 2 ? '#8a9ab8' : '#5a6a8a');
          S(1, dy, dy % 2 ? '#5a6a8a' : '#8a9ab8');
        }
      } else {
        for (let dy = -2; dy < 1; dy++)
          for (let dx = 0; dx < 7; dx++)
            if (!(dy === -2 && (dx === 0 || dx === 6))) S(dx, dy, dy === -2 ? lit(hc, 0.3) : hc);
        for (let dx = -1; dx < 9; dx++) S(dx, 1, shade(hc, 0.75));
        S(6, -1, '#3a3a4a');
        S(7, -1, '#fff4c8');
        S(7, 0, '#3a3a4a');
      }
      break;
    case 'crown':
      for (let dx = 1; dx < 7; dx++) S(dx, 0, h2);
      S(1, -1, h2);
      S(4, -1, h2);
      S(6, -1, h2);
      break;
  }
}

/** Вещь в руках. Возвращает точку эффекта (пар, капли, блик). */
function prop(
  p: Pix,
  f: FaceDef,
  L: Look,
  pose: Pose,
  h: [number, number],
  hb: [number, number],
  hx: number,
  hy: number,
  R: Rig,
  layer: 'under' | 'over',
): [number, number] {
  const [x, y] = h;
  const k = pose.k;
  const wood = '#8a6a3a';
  const woodD = '#5a3a1a';
  let fx: [number, number] = [x, y - 3];
  const under = layer === 'under';
  switch (L.prop) {
    case 'piala':
      if (!under) {
        p.rect(x - 1, y - 2, 4, 1, '#f4ecd8');
        p.set(x, y - 2, '#2a6ac8');
        p.set(x + 2, y - 2, '#2a6ac8');
        p.rect(x, y - 1, 2, 1, '#e8e0d0');
        p.set(x, y - 3, '#8a4a1a');
        p.set(x + 1, y - 3, '#8a4a1a');
      }
      fx = [x + 1, y - 4];
      break;
    case 'phone':
      if (!under) {
        p.rect(x, y - 3, 2, 3, '#1a1a2a');
        p.set(x, y - 3, k === 2 ? '#ff3d8b' : '#5ef0e0');
        p.set(x + 1, y - 2, k === 2 ? '#ff7aa0' : '#3fe0d0');
        if (k === 2) p.set(x + 2, y - 4, '#ff3d8b');
      }
      fx = [x + 1, y - 3];
      break;
    case 'rod': {
      if (under) {
        const tip: [number, number] = [x + 16, y - 20 + (k === 1 ? 2 : k === 2 ? 4 : 0)];
        p.line(x, y + 1, tip[0], tip[1], woodD);
        p.line(x - 2, y + 3, x, y + 1, '#3a2a1a', 2);
        // леска и поплавок
        for (let yy = tip[1] + 1; yy < NPC_FY - 2 + (k === 2 ? 0 : -1); yy += 2)
          p.set(tip[0] + 1, yy, '#c8d8e8');
        const by = NPC_FY - 2 + (k === 2 ? 1 : 0);
        p.set(tip[0] + 1, by, '#e8452a');
        p.set(tip[0] + 1, by + 1, '#f4ecd8');
        fx = [tip[0] + 1, by];
      }
      break;
    }
    case 'bread':
      if (!under) {
        const bx = k === 2 ? x + 1 : x - 1;
        const by = k === 2 ? y - 2 : y - 2;
        p.rect(bx - 1, by, 6, 3, '#c8783a');
        p.rect(bx, by - 1, 4, 1, '#d8904a');
        p.rect(bx, by + 3, 4, 1, '#a8582a');
        p.rect(bx + 1, by + 1, 2, 1, '#f0c070');
        p.set(bx, by + 1, '#7a3a1a');
        p.set(bx + 3, by + 1, '#7a3a1a');
        fx = [bx + 2, by - 2];
      }
      break;
    case 'map':
      if (!under) {
        // развёрнутая карта между ладонями
        const mx = Math.min(x, hb[0]) - 1;
        const my = Math.min(y, hb[1]) - 3 + (k === 1 ? 0 : 0);
        p.rect(mx, my, 7, 5, '#e8d8b0');
        p.rect(mx, my, 7, 1, '#f4ecd8');
        p.line(mx + 1, my + 3, mx + 3, my + 1, '#5a8a3a');
        p.line(mx + 3, my + 1, mx + 5, my + 3, '#3a7ac8');
        p.set(mx + 4, my + 2, '#e8452a');
        if (k === 1) p.line(x + 1, y - 1, x + 3, y - 4, '#ffd46b');
        if (k === 2) p.set(mx + 6, my - 1, '#c8a0ff');
        fx = [mx + 3, my];
      }
      break;
    case 'coins':
      if (!under) {
        p.set(x + 1, y - 1, '#ffd46b');
        p.set(x + 2, y - 1, '#c8a040');
        if (k > 0) {
          const cy = y - 2 - k * 2;
          p.set(x + 1, cy, '#fff4c8');
          p.set(x + 1, cy + 1, '#ffd46b');
        }
        // кошель у пояса
        p.rect(x - 4, R.waist + 1, 3, 3, '#5a2a14');
        p.set(x - 3, R.waist + 1, '#ffd46b');
      }
      fx = [x + 1, y - 2 - k * 2];
      break;
    case 'lamp':
      fx = [hx + 7, hy - 1];
      if (!under && k === 2) {
        // фонарь мигнул — стучит по каске
        p.set(hx + 7, hy - 1, '#5a5a4a');
      }
      break;
    case 'crook':
      if (under) {
        const top = R.top - 4;
        for (let yy = top; yy <= NPC_FY; yy++) p.set(x + 1, yy, yy % 5 === 0 ? woodD : wood);
        p.set(x, top - 1, wood);
        p.set(x - 1, top - 1, wood);
        p.set(x - 2, top, wood);
        p.set(x - 2, top + 1, wood);
        p.set(x + 1, top - 1, wood);
      }
      break;
    case 'binoculars':
      if (!under) {
        if (k === 1) {
          p.rect(hx + 5, hy + 2, 3, 2, '#2a2a2a');
          p.set(hx + 8, hy + 2, '#5ab8e8');
          p.set(hx + 8, hy + 3, '#3a6a8a');
        } else {
          p.rect(R.half + NPC_CX - 3, R.shY + 3, 2, 2, '#2a2a2a');
          p.set(R.half + NPC_CX - 3, R.shY + 4, '#5ab8e8');
        }
      }
      break;
    case 'stick':
      if (!under) {
        if (k === 1) p.line(x + 1, y - 8, x + 4, y - 12, wood);
        else if (k === 2) p.line(x, y - 4, x + 3, y - 1, wood);
        else p.line(x - 1, y + 3, x + 4, y - 3, wood);
      }
      break;
    case 'axe':
      if (!under) {
        if (k === 0) {
          p.line(x, y, x, y + 6, '#3a3a4a');
          p.rect(x - 2, y + 6, 4, 1, '#c8d8f8');
          p.set(x + 2, y + 7, '#c8d8f8');
        } else {
          p.line(x - 1, y + 1, x + 4, y - 4, '#3a3a4a');
          p.rect(x + 3, y - 6, 1, 4, '#c8d8f8');
          p.set(x + 4, y - 6, '#ffffff');
          if (k === 2) p.set(x + 5, y - 7, '#ffffff');
        }
      }
      break;
    case 'telescope':
      if (!under) {
        if (k === 1) {
          p.line(hx + 5, hy + 3, hx + 11, hy - 2, '#c8a040', 2);
          p.set(hx + 11, hy - 3, '#fff4c8');
          fx = [hx + 12, hy - 4];
        } else {
          p.line(x - 1, y + 2, x + 3, y - 2, '#c8a040', 2);
          p.set(x + 3, y - 3, '#8a6a2a');
        }
      }
      break;
    case 'spear':
      if (under) {
        const top = R.top - 9;
        for (let yy = top + 3; yy <= NPC_FY; yy++) p.set(x + 1, yy, yy % 6 === 0 ? woodD : '#6a4a2a');
        p.rect(x, top, 3, 3, '#c8d8f8');
        p.set(x + 1, top - 1, '#ffffff');
        p.set(x + 1, top + 3, '#c8a040');
        p.set(x + 2, top + 4, '#8a2a2a');
        p.set(x + 2, top + 5, '#8a2a2a');
      }
      break;
    case 'abacus':
      if (!under) {
        const ax = Math.min(x, hb[0]) - 1;
        const ay = y - 4;
        p.rect(ax, ay, 7, 5, '#5a3418');
        for (let r = 0; r < 3; r++) {
          p.rect(ax + 1, ay + 1 + r, 5, 1, '#3a2010');
          const off = k === 0 ? 0 : (r + k) % 2;
          p.set(ax + 1 + off, ay + 1 + r, '#ffd46b');
          p.set(ax + 2 + off, ay + 1 + r, '#e8452a');
          p.set(ax + 5 - (r % 2), ay + 1 + r, '#f4ecd8');
        }
        fx = [ax + 3, ay - 1];
      }
      break;
    case 'oar':
      if (under) {
        const top = R.top - 6;
        for (let yy = top; yy <= NPC_FY - 6; yy++) p.set(x + 1, yy, wood);
        p.rect(x, NPC_FY - 6, 3, 6, '#2a8a9a');
        p.rect(x, NPC_FY - 6, 3, 1, '#5ef0e0');
        p.set(x + 1, top - 1, woodD);
      }
      break;
    case 'brush':
      if (!under) {
        // черепок в одной руке, кисточка в другой
        p.rect(hb[0] - 1, hb[1] - 3, 3, 2, '#c8783a');
        p.set(hb[0], hb[1] - 3, '#e0a060');
        const bx = x + (k === 1 ? -2 : k === 2 ? 0 : 1);
        p.line(bx, y, bx + 2, y - 3, wood);
        p.set(bx + 2, y - 4, '#f4ecd8');
        fx = [hb[0], hb[1] - 4];
      }
      break;
    case 'scale':
      if (!under) {
        const tilt = k === 1 ? 1 : k === 2 ? -1 : 0;
        p.set(x + 1, y - 2, '#c8a040');
        p.set(x + 1, y - 1, '#c8a040');
        p.line(x - 2, y - 2 + tilt, x + 4, y - 2 - tilt, '#c8a040');
        p.rect(x - 3, y + 1 + tilt, 3, 1, '#c8a040');
        p.set(x - 2, y + tilt, '#e8452a');
        p.rect(x + 3, y + 1 - tilt, 3, 1, '#c8a040');
        p.set(x - 2, y - 1 + tilt, '#8a8a8a');
        p.set(x + 4, y - 1 - tilt, '#8a8a8a');
      }
      break;
    case 'water':
      if (!under) {
        const c = '#c8f0ff';
        if (k === 1) {
          p.set(x + 1, y - 3, c);
          p.set(x + 2, y - 2, c);
        }
        if (k === 2) {
          p.set(x + 1, y - 1, c);
          p.set(x + 1, y - 2, '#ffffff');
        }
        if (k === 3) {
          p.set(x - 1, y + 2, c);
          p.set(x - 2, y + 4, c);
        }
        p.set(x + 1, y - 1, '#9ae8ff');
        fx = [x + 1, y - 2];
      }
      break;
  }
  void f;
  return fx;
}

// Authored on the same 44x40 integer grid as the world sprites. The panel
// stays to her left while her face, headset and microphone turn together.
function operatorFrame(f: FaceDef, index: number): HTMLCanvasElement {
  const p = new Pix(NPC_W, NPC_H);
  const act = index >> 3;
  const reach = act === 1, online = act === 2, greet = act === 4;
  const dy = index & 4 ? -1 : 0;
  const blink = !!(index & 2), turn = !!(index & 1);
  const trim = SEDA_STYLE.hatColor2, scarf = SEDA_STYLE.hatColor;
  const pal = {
    o: OUT, h: f.hair, H: lit(f.hair, .3), s: f.skin,
    d: shade(f.skin, .76), l: lit(f.skin, .17),
    c: f.cloth, C: lit(f.cloth, .27), D: shade(f.cloth, .65),
    r: scarf, R: lit(scarf, .24), t: trim, b: '#373044', B: '#65516b',
  };
  // Stable feet, split trousers and a scalloped kurta hem.
  p.blit([
    '.bbb.bbb.',
    '.bBb.bBb.',
    '.bBb.bBb.',
    '.bbb.bbb.',
    'oooo.oooo',
    'oBbo.oBbo',
    'oooo.oooo',
  ], pal, NPC_CX - 4, NPC_FY - 6);
  p.blit([
    '...ooooo...',
    '..oCCcCco..',
    '.oCCctcDco.',
    '.oCctrcDco.',
    '.oCctrcDco.',
    '..oCtrcDo..',
    '..oCctcDo..',
    '..oCcccDo..',
    '.oCCcccDDo.',
    '.oCctttcDo.',
    '.octctctco.',
    '..ooooooo..',
  ], pal, NPC_CX - 5, 22 + dy);
  // Each hand stays on its own side, with a short upper arm and bent elbow.
  p.line(14, 24 + dy, 12, 27 + dy, OUT, 4);
  p.line(12, 27 + dy, reach ? 10 : 13, (reach ? 25 : 28) + dy, OUT, 3);
  p.line(14, 24 + dy, 12, 27 + dy, pal.C, 2);
  p.line(12, 27 + dy, reach ? 10 : 13, (reach ? 25 : 28) + dy, pal.c, 2);
  p.rect(reach ? 9 : 12, (reach ? 24 : 27) + dy, 3, 2, pal.s);
  // Gathered bun and the loose embroidered scarf tail.
  p.blit([
    '.ohho.',
    'ohHhho',
    'ohhhho',
    '.orro.',
    '..rto.',
    '..rto.',
    '..rRo.',
    '...rto',
    '...rto',
    '...oo.',
  ], pal, NPC_CX + 2, 12 + dy);
  p.blit([
    '...oooooo...',
    '..orRttRro..',
    '.orRrrrRrro.',
    '.orttttttro.',
    '.ohhsssshho.',
    '.ohdsllssho.',
    '.ohdsssssso.',
    '..odssssso..',
    '...odssso...',
    '....orro....',
    '...orRtro...',
    '....orrro...',
  ], pal, NPC_CX - 6, 11 + dy, turn);
  const X = (x: number) => turn ? NPC_CX - 1 - x : NPC_CX + x;
  const S = (x: number, y: number, c: string) => p.set(X(x), y + dy, c);
  // Two dark eyes, warm cheek and a quiet smile remain legible at 1x.
  S(-2, 17, blink ? pal.d : OUT);
  S(1, 17, blink ? pal.d : OUT);
  S(-2, 16, pal.h);
  S(1, 16, pal.h);
  S(2, 18, pal.l);
  S(-2, 19, '#d88d7e');
  S(0, 20, '#914958');
  if (online) S(1, 20, '#914958');
  // Compact square spectacles share the portrait's dark frames and pale glints.
  for (const x of [-3, 0]) {
    for (let u = 0; u < 3; u++) { S(x + u, 16, '#2a2a3a'); S(x + u, 18, '#2a2a3a'); }
    S(x, 17, '#2a2a3a'); S(x + 2, 17, '#2a2a3a');
    if (!blink) S(x + 1, 17, '#c8f0ff');
  }
  S(-1, 17, '#2a2a3a');
  // Steel headband, ear cup, brass hinge and stepped microphone boom.
  for (const [x, y] of [[-2,11],[-1,11],[0,12],[1,12],[2,13],[3,14]]) S(x!,y!,'#9b9bad');
  for (let y = 15; y <= 18; y++) {
    S(3,y,OUT); S(4,y,OUT);
  }
  S(3,16,online ? '#73c8b3' : '#a47d7c');
  S(3,17,'#63586f');
  S(3,19,trim);
  S(2,19,OUT); S(2,20,OUT); S(1,21,OUT); S(0,21,OUT);
  // A square-pixel cable follows the shoulder to the panel.
  p.line(X(4), 19 + dy, 23, 25 + dy, '#241b31');
  p.line(23, 25 + dy, 23, 30 + dy, '#241b31');
  p.line(23, 30 + dy, 18, 31 + dy, '#241b31');
  p.line(18, 31 + dy, 15, 31 + dy, '#241b31');
  const handX = online ? 23 : greet ? 21 : 24;
  const handY = (online ? 19 : greet ? 24 : 28) + dy;
  p.line(22, 24 + dy, 25, (online ? 23 : 27) + dy, OUT, 4);
  p.line(25, (online ? 23 : 27) + dy, handX, handY, OUT, 3);
  p.line(22, 24 + dy, 25, (online ? 23 : 27) + dy, pal.C, 2);
  p.line(25, (online ? 23 : 27) + dy, handX, handY, pal.C, 2);
  p.rect(handX - 1, handY - 1, 3, 3, pal.d);
  p.rect(handX - 1, handY - 1, 2, 2, pal.s);
  p.set(handX, handY - 1, pal.l);
  if (reach) {
    p.rect(handX - 2, handY - 1, 1, 3, trim);
    p.set(handX - 2, handY - 2, '#d8e6dc');
  }
  return p.toCanvas();
}
