/** Портреты персонажей 24×24, собранные кодом из параметров (кожа, причёска, головной убор, борода, одежда). */
import { Pix } from './pixels';

export interface FaceDef {
  skin: string;
  hair: string;
  eyes?: string;
  hat?: 'cap' | 'tubeteika' | 'turban' | 'hood' | 'scarf' | 'none' | 'helmet' | 'crown';
  hatColor?: string;
  hatColor2?: string;
  beard?: 'none' | 'short' | 'long' | 'mustache';
  beardColor?: string;
  cloth: string;
  cloth2?: string;
  old?: boolean;
  glasses?: boolean;
  glow?: string;
  smile?: boolean;
  shadow?: boolean;
}

const defs: Record<string, FaceDef> = {
  hero: { skin: '#d9a27a', hair: '#1b1226', hat: 'cap', hatColor: '#1e5f6e', hatColor2: '#3fe0d0', cloth: '#2a3d6b', cloth2: '#ff3d8b', smile: true },
};

export function registerFace(id: string, f: FaceDef): void {
  defs[id] = f;
  cache.delete(id);
}

const cache = new Map<string, HTMLCanvasElement>();

export function getPortrait(id: string): HTMLCanvasElement | null {
  const hit = cache.get(id);
  if (hit) return hit;
  const f = defs[id];
  if (!f) return null;
  const c = drawFace(f).toCanvas();
  cache.set(id, c);
  return c;
}

function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, Math.round(((n >> 16) & 255) * k)));
  const g = Math.max(0, Math.min(255, Math.round(((n >> 8) & 255) * k)));
  const b = Math.max(0, Math.min(255, Math.round((n & 255) * k)));
  return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
}

export function drawFace(f: FaceDef): Pix {
  const p = new Pix(24, 24);
  // фон
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) p.set(x, y, y < 12 ? '#1a1030' : '#140c26');
  if (f.glow) p.circle(12, 11, 10, shade(f.glow, 0.35));
  const sk = f.shadow ? '#2a1644' : f.skin;
  const skD = shade(sk, 0.75);
  // плечи и одежда
  p.ellipse(12, 23, 10, 4, f.cloth);
  p.rect(2, 21, 20, 3, f.cloth);
  if (f.cloth2) {
    p.rect(11, 19, 2, 5, f.cloth2);
    p.set(8, 22, f.cloth2);
    p.set(15, 22, f.cloth2);
  }
  // шея
  p.rect(10, 16, 4, 4, skD);
  // голова
  p.ellipse(12, 11, 6, 7, sk);
  p.rect(7, 13, 1, 3, skD);
  p.rect(17, 13, 1, 3, skD);
  // уши
  p.set(5, 11, skD);
  p.set(19, 11, skD);
  // волосы
  if (f.hat !== 'hood' && f.hat !== 'turban' && f.hat !== 'helmet') {
    p.rect(6, 4, 12, 3, f.hair);
    p.rect(5, 6, 2, 5, f.hair);
    p.rect(17, 6, 2, 5, f.hair);
    p.rect(8, 6, 4, 1, f.hair);
  }
  // глаза
  const eye = f.shadow ? '#ff3d8b' : (f.eyes ?? '#140c1c');
  if (f.old) {
    p.rect(8, 11, 3, 1, eye);
    p.rect(13, 11, 3, 1, eye);
    p.rect(8, 9, 3, 1, f.beardColor ?? '#d8d0c8');
    p.rect(13, 9, 3, 1, f.beardColor ?? '#d8d0c8');
  } else {
    p.rect(9, 10, 2, 2, eye);
    p.rect(13, 10, 2, 2, eye);
    if (!f.shadow) {
      p.set(9, 10, '#ffffff');
      p.set(13, 10, '#ffffff');
    }
    p.rect(8, 8, 3, 1, f.hair);
    p.rect(13, 8, 3, 1, f.hair);
  }
  if (f.glasses) {
    p.rect(8, 10, 3, 3, '#3fe0d0');
    p.rect(13, 10, 3, 3, '#3fe0d0');
    p.set(11, 11, '#3fe0d0');
    p.set(12, 11, '#3fe0d0');
  }
  // нос и рот
  p.set(12, 12, skD);
  p.set(12, 13, skD);
  if (f.smile) {
    p.rect(10, 15, 4, 1, '#8a3a3a');
    p.set(9, 14, '#8a3a3a');
    p.set(14, 14, '#8a3a3a');
  } else p.rect(10, 15, 4, 1, shade(sk, 0.55));
  // борода
  const bc = f.beardColor ?? f.hair;
  if (f.beard === 'short') {
    p.rect(7, 14, 10, 3, bc);
    p.rect(9, 17, 6, 1, bc);
    p.rect(10, 15, 4, 1, '#5a2a2a');
  } else if (f.beard === 'long') {
    p.rect(7, 13, 10, 5, bc);
    p.rect(8, 18, 8, 2, bc);
    p.rect(10, 20, 4, 2, bc);
    p.rect(10, 15, 4, 1, shade(bc, 0.6));
  } else if (f.beard === 'mustache') {
    p.rect(9, 14, 6, 1, bc);
    p.set(8, 15, bc);
    p.set(15, 15, bc);
  }
  // головной убор
  const hc = f.hatColor ?? '#2a2a3a';
  const hc2 = f.hatColor2 ?? '#ffd27a';
  switch (f.hat) {
    case 'cap':
      p.rect(6, 3, 12, 3, hc);
      p.rect(7, 2, 10, 1, hc);
      p.rect(14, 5, 7, 2, hc);
      p.rect(7, 4, 10, 1, hc2);
      break;
    case 'tubeteika':
      p.rect(6, 2, 12, 4, '#1a1a1a');
      p.rect(7, 1, 10, 1, '#1a1a1a');
      for (let x = 7; x < 17; x += 3) {
        p.set(x, 3, '#ffffff');
        p.set(x + 1, 4, '#ffffff');
      }
      break;
    case 'turban':
      p.ellipse(12, 4, 8, 4, hc);
      p.rect(5, 5, 14, 2, shade(hc, 0.8));
      p.line(6, 2, 16, 6, shade(hc, 0.8));
      p.set(12, 3, hc2);
      break;
    case 'hood':
      p.ellipse(12, 9, 9, 10, hc);
      p.ellipse(12, 11, 6, 7, sk);
      p.rect(9, 10, 2, 2, eye);
      p.rect(13, 10, 2, 2, eye);
      break;
    case 'scarf':
      p.rect(5, 3, 14, 4, hc);
      p.rect(4, 6, 3, 10, hc);
      p.rect(17, 6, 3, 10, hc);
      for (let x = 6; x < 18; x += 3) p.set(x, 4, hc2);
      break;
    case 'helmet':
      p.ellipse(12, 6, 7, 5, hc);
      p.rect(5, 6, 14, 3, hc);
      p.rect(11, 0, 2, 3, hc2);
      p.rect(5, 8, 14, 1, hc2);
      break;
    case 'crown':
      p.rect(6, 3, 12, 3, hc2);
      p.set(7, 2, hc2);
      p.set(12, 1, hc2);
      p.set(17, 2, hc2);
      p.set(12, 4, '#ff2a4a');
      break;
  }
  p.outline('#05020a');
  return p;
}
