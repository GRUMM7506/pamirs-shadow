import {RIM_NEON_END_ROOM,isAuthoredRimNeonEnd} from '../../world/neon-rim-end-route';
import {RIM_CLOUD_END_ROOM,isAuthoredRimCloudEnd} from '../../world/cloud-rim-end-route';
import {RIM_RIVER_END_ROOM,isAuthoredRimRiverEnd} from '../../world/river-rim-end-route';
import {RIM_WIND_END_ROOM,isAuthoredRimWindEnd} from '../../world/wind-rim-end-route';
import {drawCampSamovar} from '../../gfx/expedition-pamir-camp';
import {CAMP_REST_WORDS} from '../../story/expedition-pamir-camp';
import {SHARIF_ARCH_ROOM,isAuthoredSharifArch} from '../../world/sharif-arch-route';
import {isAuthoredRestCamp} from '../../world/pamir-camp-rest';
import { canTakeHook, hookShrineUnlocked, isAuthoredHookShrine } from '../../world/expedition-hook-shrine';
import { expeditionHookLesson } from '../../story/expedition-hook';
import { atlas, expedition } from '../../world/expedition-mode';
import { isAuthoredCaveMouth } from '../../world/cave-mouth';
import { canTakeWings, isAuthoredWingShrine } from '../../world/wing-shrine';
import { publicNames } from '../../world/sogd-names';
import { expeditionWingLesson } from '../../story/expedition-wings';
import { expeditionLightLesson } from '../../story/expedition-shrine';
import { shoreVisit } from '../shore-visit';
import { POOL_HEART_NOTICE } from '../../story/expedition-underground-pool';
/** Предметы, точки сохранения, святилища, надписи, снаряды. */
import { TILE } from '../../config';
import { ACTIONS, fillKeys, type Device, type Input } from '../../engine/input';
import { animFrame, drawFrame, drawSprite, getAtlas } from '../../gfx/atlas';
import { makeCanvas, mix, rgba } from '../../gfx/canvas';
import { textWidth, wrapText } from '../../gfx/font';
import { promptLabel, signLabel } from '../../ui/labels';
import { Pix } from '../../gfx/pixels';
import { PK } from '../../gfx/particles';
import { drawShot, shotCore } from '../../gfx/mobfx';
import { sound } from '../../audio/sound';
import { T, type Tilemap } from '../../engine/tilemap';
import { Entity, type HitKind } from '../entity';
import type { Play } from '../play';
import type { Ability } from '../player';
import { amuletOn } from '../amulets';
import { copperCacheVisible } from '../copper-glint';
import { coinLuck } from '../skins';

export function itemKey(p: Play, x: number, y: number, kind: string): string {
  return `${kind}:${p.def.id}:${x},${y}`;
}

/** Подпись «↑ Действие» над объектом: рисует и раскладывает её src/ui/labels.ts. */
export function prompt(p: Play, x: number, y: number, text: string): void {
  promptLabel(p, x, y, text, p.game.input.device === 'touch' ? null : '↑', 1, true);
}

/** Стрелка-указатель 7×8, по умолчанию смотрит вниз. */
const ARROW = ['..###..', '..###..', '..###..', '..###..', '#######', '.#####.', '..###..', '...#...'];
function drawArrow(ctx: CanvasRenderingContext2D, cx: number, cy: number, dir: 'down' | 'up' | 'left' | 'right'): void {
  for (let r = 0; r < ARROW.length; r++)
    for (let c = 0; c < 7; c++) {
      if (ARROW[r]![c] !== '#') continue;
      const u = c - 3;
      const v = r - 4;
      const dx = dir === 'down' || dir === 'up' ? u : dir === 'right' ? v : -v - 1;
      const dy = dir === 'down' ? v : dir === 'up' ? -v - 1 : u;
      ctx.fillRect(cx + dx, cy + dy, 1, 1);
    }
}

// ─────────── Чайхана (точка сохранения) ───────────
const chaiCache = new Map<string, HTMLCanvasElement>();
const CHAI_W = 104;
const CHAI_H = 68;
const CHAI_OX = 4;
const CHAI_OY = 12;
/** Самовар с чайником на конфорке; пар идёт из чайника (см. SavePoint.render). */
const SAMOVAR = [
  '......ww........',
  '....wwwwww......',
  '..s.wQwwQw.h....',
  '..swwwQwwwwh....',
  '...swQwwQwh.....',
  '....wwwwww......',
  '.....dbbd.......',
  '....dbBBbd......',
  '..k.obbbbbo.k...',
  '.kkoBGbbbbbdokk.',
  '..oBGGbbbbbbdo..',
  '..oBGbbbbbbbdo..',
  '..oBGbbbbbbbdott',
  '..oBbbbbbbbbdo.t',
  '...obbbbbbbdo...',
  '....oddddddo....',
  '.....dRrRrd.....',
  '....dbbbbbbd....',
  '...dBbbbbbbdd...',
  '..oooooooooooo..',
];
const SAMOVAR_PAL = {
  w: '#f4f0e8',
  Q: '#3a5ac8',
  s: '#d8d4cc',
  h: '#b8b4ac',
  d: '#9a6a1a',
  b: '#d8a03a',
  B: '#f4cc6a',
  G: '#fff6d0',
  o: '#6a4210',
  k: '#3a2010',
  t: '#b07a22',
  R: '#ffd040',
  r: '#ff6a2a',
};
/** Чайник-чинни с хлопковым узором и пиала. */
const TEAPOT = ['...ww...', '.wwwwww.h', 'swQwwQwh', '.swwQwwh', '..wwwwww', '...wwww.'];
const PIALA = ['wQww', '.ww.'];
/** Глиняный кувшин и лаган (блюдо) на полке. */
const JUG = ['.tt.', 'tTTt', '.tt.', 'tTTt', 'TTTt', 'tTTt', '.tt.'];
const CHINA = { w: '#f4f0e8', Q: '#3a5ac8', s: '#d8d4cc', h: '#b8b4ac', t: '#1f8f8a', T: '#4ad8c8' };
/** Узор адраса (икат) на курпачах и подушках: рваные языки цвета. */
const ADRAS = ['#c8283a', '#ffd27a', '#3a4ac8', '#a83a9a', '#1f8f6a'];
function adras(x: number, y: number, shift: number): string {
  const band = Math.floor((x + (y % 2 === 0 ? 0 : 1) + shift) / 5);
  return ADRAS[((band % ADRAS.length) + ADRAS.length) % ADRAS.length]!;
}

function chaykhanaArt(accent: string): HTMLCanvasElement {
  const hit = chaiCache.get(accent);
  if (hit) return hit;
  const p = new Pix(96, 56);
  const wood = ['#d8a060', '#8a5a32', '#5a3418', '#3a2010'];
  // сюзане на шесте: сливочное поле, красные медальоны, синие цветы, зелёные листья, бахрома
  const sx0 = 24;
  const sx1 = 72;
  p.rect(sx0 - 3, 2, sx1 - sx0 + 6, 2, wood[2]!);
  p.rect(sx0 - 3, 2, sx1 - sx0 + 6, 1, wood[1]!);
  p.rect(sx0 - 4, 1, 2, 4, wood[0]!);
  p.rect(sx1 + 2, 1, 2, 4, wood[0]!);
  p.rect(sx0, 4, sx1 - sx0, 25, '#d8c49a');
  p.rect(sx0 + 3, 7, sx1 - sx0 - 6, 19, '#e8d8b0');
  for (let x = sx0; x < sx1; x++) {
    p.set(x, 4, '#a82a3a');
    p.set(x, 5, (x - sx0) % 3 === 1 ? '#e8d8b0' : '#a82a3a');
    p.set(x, 27, (x - sx0) % 3 === 1 ? '#e8d8b0' : '#a82a3a');
    p.set(x, 28, '#7a1a2a');
  }
  for (let y = 4; y < 29; y++) {
    p.set(sx0, y, '#a82a3a');
    p.set(sx0 + 1, y, (y - 4) % 3 === 1 ? '#e8d8b0' : '#a82a3a');
    p.set(sx1 - 2, y, (y - 4) % 3 === 1 ? '#e8d8b0' : '#a82a3a');
    p.set(sx1 - 1, y, '#a82a3a');
  }
  for (let x = sx0 + 1; x < sx1; x += 2) p.rect(x, 29, 1, 1 + ((x >> 1) % 2), x % 4 === 1 ? '#ffd27a' : '#a82a3a');
  const medal = (mx: number, my: number, r: number, big: boolean): void => {
    for (let a = 0; a < (big ? 12 : 8); a++) {
      const an = (a * Math.PI * 2) / (big ? 12 : 8);
      p.set(mx + Math.round(Math.cos(an) * (r + 1)), my + Math.round(Math.sin(an) * (r + 1)), '#c8283a');
    }
    p.circle(mx, my, r, '#c8283a');
    p.circle(mx, my, r - 1, '#8a1626');
    p.circle(mx, my, Math.max(1, r - 2), '#c8283a');
    if (big) {
      p.circle(mx, my, r - 4, '#e8803a');
      p.circle(mx, my, r - 6, '#8a1626');
    }
    p.set(mx, my, '#ffd27a');
  };
  const cx = 48;
  medal(cx, 16, 8, true);
  for (const [mx, my] of [
    [sx0 + 8, 11],
    [sx1 - 9, 11],
    [sx0 + 8, 21],
    [sx1 - 9, 21],
  ] as const)
    medal(mx, my, 4, false);
  // листья-завитки и синие цветочки между медальонами
  for (const [lx, ly] of [
    [sx0 + 14, 9],
    [sx1 - 15, 9],
    [sx0 + 14, 23],
    [sx1 - 15, 23],
    [sx0 + 8, 16],
    [sx1 - 9, 16],
  ] as const) {
    p.set(lx, ly, '#2a4a9a');
    p.set(lx - 1, ly, '#3a6ac8');
    p.set(lx + 1, ly, '#3a6ac8');
    p.set(lx, ly - 1, '#3a6ac8');
    p.set(lx, ly + 1, '#3a6ac8');
    p.set(lx - 2, ly - 1, '#2a7a4a');
    p.set(lx + 2, ly + 1, '#2a7a4a');
    p.set(lx - 2, ly + 1, '#4a9a5a');
    p.set(lx + 2, ly - 1, '#4a9a5a');
  }
  // полка-токча слева: лаган на ребре, кувшин, стопка пиал
  p.blit(JUG, CHINA, 3, 20);
  p.circle(10, 13, 4, '#f4f0e8');
  p.circle(10, 13, 3, '#3a5ac8');
  p.circle(10, 13, 2, '#f4f0e8');
  p.set(10, 13, '#3a5ac8');
  p.rect(1, 18, 17, 2, wood[1]!);
  p.rect(1, 18, 17, 1, wood[0]!);
  p.set(3, 20, wood[2]!);
  p.set(15, 20, wood[2]!);
  p.blit(PIALA, CHINA, 10, 23);
  p.blit(PIALA, CHINA, 10, 25);
  p.rect(1, 27, 17, 2, wood[1]!);
  p.rect(1, 27, 17, 1, wood[0]!);
  p.set(3, 29, wood[2]!);
  p.set(15, 29, wood[2]!);
  // резные перильца топчана
  p.rect(3, 30, 90, 1, wood[0]!);
  p.rect(3, 31, 90, 1, wood[1]!);
  for (let x = 4; x < 92; x += 4) p.rect(x, 32, 2, 5, (x >> 2) % 2 ? wood[1]! : wood[2]!);
  // подушки-валики
  for (const [x0, w] of [
    [6, 12],
    [60, 9],
  ] as const) {
    for (let y = 31; y < 37; y++)
      for (let x = x0; x < x0 + w; x++) {
        if ((y === 31 || y === 36) && (x === x0 || x === x0 + w - 1)) continue;
        p.set(x, y, adras(x, y, x0));
      }
    p.rect(x0 + 1, 31, w - 2, 1, '#ffeed0');
  }
  // топчан
  p.rect(2, 40, 92, 2, wood[0]!);
  p.rect(2, 42, 92, 4, wood[1]!);
  for (let x = 5; x < 92; x += 6) {
    p.set(x, 43, wood[0]!);
    p.set(x + 1, 44, wood[0]!);
    p.set(x - 1, 44, wood[0]!);
    p.set(x, 45, wood[2]!);
  }
  p.rect(2, 46, 92, 1, wood[3]!);
  for (const lx of [4, 46, 88]) {
    p.rect(lx, 47, 4, 9, wood[2]!);
    p.rect(lx, 47, 1, 9, wood[1]!);
  }
  // курпачи: стёганые одеяла в ряд, у каждого свой цвет и зигзаг икат, светлая кромка сверху
  const KURP = [
    ['#a82a3a', '#ffb05a'],
    ['#2e3a8a', '#7aa8f0'],
    ['#7a2a6a', '#ff8ac0'],
    ['#1f6a5a', '#ffd27a'],
  ] as const;
  for (let x = 4; x < 92; x++) {
    const seg = Math.floor((x - 4) / 22);
    const [base, hi] = KURP[seg % KURP.length]!;
    const u = (x - 4) % 22;
    for (let y = 36; y < 40; y++) {
      const zig = (u + (y % 2)) % 4 === 0 && y > 36;
      p.set(x, y, u === 0 || u === 21 ? mix(base, '#000000', 0.35) : zig ? hi : base);
    }
    p.set(x, 36, mix(base, '#ffffff', 0.3));
  }
  // дастархан: низкий столик, на нём чайник, пиалы, лепёшка, блюдо с гранатом и виноградом
  p.rect(24, 33, 38, 2, wood[0]!);
  p.rect(24, 35, 38, 1, wood[2]!);
  p.rect(26, 36, 2, 4, wood[2]!);
  p.rect(58, 36, 2, 4, wood[2]!);
  p.blit(TEAPOT, CHINA, 46, 27);
  p.blit(PIALA, CHINA, 55, 31);
  p.blit(PIALA, CHINA, 27, 31);
  p.ellipse(35, 32, 4, 1, '#e8a85a');
  p.set(35, 32, '#c87a3a');
  p.set(33, 32, '#c87a3a');
  p.set(37, 32, '#c87a3a');
  p.ellipse(41, 32, 3, 1, '#f4f0e8');
  p.circle(40, 30, 1, '#c8283a');
  p.set(40, 29, '#ff8a8a');
  p.set(42, 30, '#7a3a9a');
  p.set(43, 31, '#7a3a9a');
  p.set(42, 31, '#a86ac8');
  // самовар на подносе
  p.blit(SAMOVAR, SAMOVAR_PAL, 70, 20);
  p.outline('#0d0716');

  // навес: столбы, балка, полосатая бахрома цвета зоны и виноградная лоза
  const f = new Pix(CHAI_W, CHAI_H);
  for (const x0 of [1, CHAI_W - 4]) {
    f.rect(x0, 4, 3, CHAI_H - 4, wood[1]!);
    f.rect(x0, 4, 1, CHAI_H - 4, wood[0]!);
    f.rect(x0 + 2, 4, 1, CHAI_H - 4, wood[2]!);
    for (let y = 18; y < CHAI_H - 2; y += 11) f.rect(x0, y, 3, 1, wood[2]!);
  }
  f.rect(0, 3, CHAI_W, 3, wood[1]!);
  f.rect(0, 3, CHAI_W, 1, wood[0]!);
  f.rect(0, 5, CHAI_W, 1, wood[2]!);
  for (let x = 0; x < CHAI_W; x++) {
    const stripe = Math.floor(x / 6) % 2 === 0;
    const col = stripe ? accent : '#f4ecd8';
    const drop = 4 - Math.abs((x % 6) - 2.5) * 0.8;
    f.rect(x, 6, 1, Math.round(drop), col);
    if (stripe) f.set(x, 6, mix(accent, '#ffffff', 0.35));
  }
  // лоза: стебель вьётся по левому столбу и по балке, листья, две грозди
  const leaf = (lx: number, ly: number, k: number): void => {
    const c0 = k > 0.66 ? '#7ac85a' : k > 0.33 ? '#4a9a3a' : '#2f6a2a';
    f.set(lx, ly, c0);
    f.set(lx + 1, ly, c0);
    f.set(lx - 1, ly, '#2f6a2a');
    f.set(lx, ly - 1, c0);
    f.set(lx, ly + 1, '#2f6a2a');
    f.set(lx + 1, ly - 1, '#9ae07a');
  };
  for (let y = CHAI_H - 6; y > 6; y--) {
    const vx = 2 + Math.round(Math.sin(y * 0.45) * 1.6);
    f.set(vx, y, '#4a3a1a');
    if (y % 7 === 0) leaf(vx + (y % 14 === 0 ? 2 : -1), y, ((y * 7) % 10) / 10);
  }
  for (let x = 0; x < CHAI_W; x++) {
    const vy = 2 + Math.round(Math.sin(x * 0.3) * 1.2);
    f.set(x, vy, '#4a3a1a');
    const h = (x * 37) % 23;
    if (h < 7 && x > 2 && x < CHAI_W - 4) leaf(x, vy - 1 + (h % 3), h / 7);
  }
  const grapes = (gx: number, gy: number): void => {
    for (let r = 0; r < 5; r++)
      for (let c = 0; c < 4 - (r >> 1); c++) {
        const x = gx + c + (r >> 1) / 2;
        f.set(Math.round(x - 1), gy + r, (r + c) % 2 ? '#5a2a7a' : '#8a4ab0');
      }
    f.set(gx, gy, '#c890e8');
    f.set(gx, gy - 1, '#4a3a1a');
  };
  grapes(30, 9);
  grapes(74, 10);
  grapes(90, 9);
  f.outline('#0d0716');
  const c = makeCanvas(CHAI_W, CHAI_H);
  const g = c.getContext('2d')!;
  g.drawImage(f.toCanvas(), 0, 0);
  g.drawImage(p.toCanvas(), CHAI_OX, CHAI_OY);
  chaiCache.set(accent, c);
  return c;
}

/** Медный фонарь с прорезями: два кадра мерцания, печём один раз. */
let lanternArt: HTMLCanvasElement[] | null = null;
function chaiLantern(): HTMLCanvasElement[] {
  if (lanternArt) return lanternArt;
  const rows = ['...o...', '..ooo..', '.obbbo.', 'obYWYbo', 'oYWWWYo', 'obYWYbo', 'oYWWWYo', '.obbbo.', '..ooo..', '...o...'];
  lanternArt = [
    { b: '#b07a22', o: '#6a4210', Y: '#ffb84a', W: '#ffe08a' },
    { b: '#c8902a', o: '#6a4210', Y: '#ffd46b', W: '#fff6d0' },
  ].map((pal) => {
    const l = new Pix(9, 12);
    l.blit(rows, pal, 1, 1);
    l.outline('#0d0716');
    return l.toCanvas();
  });
  return lanternArt;
}

const MOUTH_TEA = {
  ru: { prompt: 'Отдохнуть и сохраниться', touch: 'Стик вверх: сохранить игру', saved: 'Чай налит. Игра сохранена.' },
  tg: { prompt: 'Дам гир ва захира кун', touch: 'Ба боло: бозиро захира кун', saved: 'Чой рехта шуд. Бозӣ захира шуд.' },
  en: { prompt: 'Rest and save', touch: 'Stick up: save the game', saved: 'Tea poured. Game saved.' },
} as const;

export class SavePoint extends Entity {
  sitting = false;
  steam = 0;
  constructor(
    tx: number,
    ty: number,
    readonly saveId: string,
  ) {
    super();
    this.w = 96;
    this.h = 40;
    this.x = tx * TILE + TILE / 2 - 48;
    this.y = (ty + 1) * TILE - 40;
  }
  get near(): boolean {
    return false;
  }
  // Ordinary samovars keep their existing behavior; the authored last-pass
  // station may require its real local ladder witness before the same rest.
  protected canRest(_p:Play):boolean {return true;}
  override update(p: Play): void {
    const pl = p.player;
    const near = Math.abs(pl.cx - this.cx) < 36 && Math.abs(pl.bottom - (this.y + this.h)) < 20;
    if (this.sitting) {
      if (p.input.axisX() !== 0 || p.input.pressed('jump') || p.input.pressed('down')) {
        this.sitting = false;
        pl.state = 'normal';
        sound.intensity(0);
      }
      return;
    }
    if (near && pl.onGround && p.input.pressed('up') && pl.state === 'normal' && this.canRest(p)) this.rest(p);
    if (this.t % 6 === 0 && !(expedition && this.saveId === 'l_wreck')) {
      const camp=this.campTea(p);
      p.parts.spawn(this.cx + (camp?23:29) + p.rng.range(-1, 1), this.y + (camp?8:3), p.rng.range(-0.1, 0.1), -0.35, 50, 'rgba(255,255,255,0.35)', 1, -0.002);

    }
  }
  private campTea(p:Play) {
    return expedition&&!atlas&&!p.rush&&(this.saveId==='p_camp'&&isAuthoredRestCamp(p.def)||this.saveId===RIM_WIND_END_ROOM&&isAuthoredRimWindEnd(p.def))?CAMP_REST_WORDS[p.game.settings.lang]:null;
  }
  private sharifTea(p:Play) {
    return expedition&&!atlas&&!p.rush&&(this.saveId===SHARIF_ARCH_ROOM&&isAuthoredSharifArch(p.def)||this.saveId===RIM_RIVER_END_ROOM&&isAuthoredRimRiverEnd(p.def)||this.saveId===RIM_CLOUD_END_ROOM&&isAuthoredRimCloudEnd(p.def)||this.saveId===RIM_NEON_END_ROOM&&isAuthoredRimNeonEnd(p.def))?CAMP_REST_WORDS[p.game.settings.lang]:null;
  }
  rest(p: Play): void {
    if (!p.rush && p.def.zone !== 'lake' && p.save.flags.fj_rare_isk)
      p.save.flags.fj_rare_isk = shoreVisit(p.save.flags.fj_rare_isk, 'rest');
    const pl = p.player;
    this.sitting = true;
    pl.state = 'sit';
    pl.anim = 'hero_sit';
    pl.animT = 0;
    pl.body.vx = 0;
    pl.body.x = Math.round(this.cx - pl.body.w / 2 - 10);
    pl.facing = 1;
    p.hp = p.maxHearts;
    p.light = p.save.lightMax;
    p.save.room = p.def.id;
    p.save.saveId = this.saveId;
    this.persistRest(p);
    const tea = expedition && !atlas && isAuthoredCaveMouth(p.def) ? MOUTH_TEA[p.game.settings.lang] : undefined;
    p.toastMsg(this.campTea(p)?.saved ?? this.sharifTea(p)?.saved ?? tea?.saved ?? (expedition && this.saveId === 'l_wreck'
      ? 'Воздух восстановлен. Игра сохранена.' : 'Чай налит. Игра сохранена.'), '#ffd46b');
    sound.sfx('save');
    sound.intensity(-1);
    p.parts.burst(this.cx, this.y + 20, 20, '#ffd46b', 1.5, p.rng, 40, -0.02, 1, PK.GLOW);
    this.openRestMenu(p);
  }
  /** Default samovar persistence, preserving legacy editor-draft behavior. */
  protected persistRest(p:Play):void {p.autosave();}
  /** Presentation only; native rest and persistence remain in rest(). */
  protected openRestMenu(p:Play):void {
    void import('../../ui/chaykhana').then((m) => {
      // пока меню грузилось, могло открыться другое окно (пауза) — его не затираем
      if (this.sitting && !p.modal) p.modal = new m.ChaykhanaMenu(this);
    });
  }
  standUp(p: Play): void {
    this.sitting = false;
    p.player.state = 'normal';
  }
  /** Приехал тропой чайханщиков: отдохнувший, игра сохранена здесь, но садиться заново не нужно. */
  arrive(p: Play): void {
    p.hp = p.maxHearts;
    p.light = p.save.lightMax;
    p.save.room = p.def.id;
    p.save.saveId = this.saveId;
    p.autosave();
    sound.sfx('save');
    p.parts.burst(this.cx, this.y + 20, 20, '#ffd46b', 1.5, p.rng, 40, -0.02, 1, PK.GLOW);
  }
  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    if (expedition && this.saveId === 'l_wreck') {
      ctx.fillStyle='#1a3038';ctx.fillRect(x+14,y+8,66,32);
      ctx.fillStyle='#9e6f4e';ctx.fillRect(x+16,y+12,62,6);
      ctx.fillStyle='#ffce80';ctx.fillRect(x+16,y+12,62,2);
      ctx.fillStyle='#576e70';ctx.fillRect(x+55,y-22,23,33);
      ctx.fillStyle='#ecdec1';ctx.fillRect(x+57,y-20,19,29);
      ctx.fillStyle='#c15045';ctx.fillRect(x+64,y-12,5,15);ctx.fillRect(x+59,y-7,15,5);
      if (!this.sitting && Math.abs(p.player.cx-this.cx)<36 && Math.abs(p.player.bottom-this.y-this.h)<20)
        prompt(p,x+48,y-32,'Отдохнуть');
      return;
    }
    const camp=this.campTea(p);
    if(camp){
      drawCampSamovar(ctx,x+this.w/2,y+this.h,p.time);
      const pl=p.player;
      if(!this.sitting&&this.canRest(p)&&Math.abs(pl.cx-this.cx)<36&&Math.abs(pl.bottom-this.y-this.h)<20)
        prompt(p,x+this.w/2,y-32,camp.prompt);
      return;
    }
    ctx.drawImage(chaykhanaArt(p.zone.accent), x - CHAI_OX, y - 16 - CHAI_OY);
    // пар из чайника на самоваре: колечки поднимаются и тают (по времени, без случайности)
    for (let i = 0; i < 4; i++) {
      const ph = (p.time * 0.5 + i * 15) % 60;
      const k = ph / 60;
      const sx = Math.round(x + 77 + Math.sin(ph * 0.12 + i * 2) * (1 + k * 2));
      const sy = Math.round(y + 3 - ph * 0.42);
      ctx.fillStyle = rgba('#ffffff', 0.55 * (1 - k));
      ctx.fillRect(sx, sy, k > 0.4 ? 2 : 1, k > 0.6 ? 2 : 1);
    }
    // медный фонарь на балке навеса: качается и мерцает
    const lx = x + 16;
    const sw = Math.round(Math.sin(p.time * 0.04) * 1);
    ctx.fillStyle = '#5a3418';
    ctx.fillRect(lx, y - 23, 1, 3);
    const lt = chaiLantern();
    ctx.drawImage(lt[Math.sin(p.time * 0.3) + Math.sin(p.time * 0.17) > 1.2 ? 1 : 0]!, lx - 4 + sw, y - 21);
    const pl = p.player;
    if (!this.sitting && Math.abs(pl.cx - this.cx) < 36 && Math.abs(pl.bottom - (this.y + this.h)) < 20) {
      const tea = expedition && !atlas && isAuthoredCaveMouth(p.def) ? MOUTH_TEA[p.game.settings.lang] : undefined;
      prompt(p, x + this.w / 2, y - 32, this.sharifTea(p)?.prompt ?? (tea ? p.game.input.device === 'touch' ? tea.touch : tea.prompt : 'Отдохнуть'));
    }
  }
  override lights(p: Play): void {
    p.lightLayer.add(this.cx, this.y - 6, 120, '#ffb05a', 0.45, 0.08);
    p.lightLayer.add(this.x + 16, this.y - 15, 40, '#ffd46b', 0.5, 0.15);
  }
}

// ─────────── Монеты ───────────
export class Coin extends Entity {
  vx: number;
  vy: number;
  life = 0;
  value: number;
  /** Летит к герою сама (см. lost). */
  back = false;
  private backT = 0;
  constructor(x: number, y: number, vx: number, vy: number, value = 1) {
    super();
    this.x = x;
    this.y = y;
    this.w = 6;
    this.h = 6;
    this.vx = vx;
    this.vy = vy;
    this.value = value;
    this.z = 1;
  }
  override update(p: Play): void {
    this.life++;
    const pl = p.player;
    const magnet = amuletOn(p, 'magnet');
    const dx = pl.cx - this.cx;
    const dy = pl.cy - this.cy;
    const d = Math.hypot(dx, dy) || 1;
    // на шипах монета лежит и ждёт: снять её оттуда умеет только «Магнит курьера» (или терпи укол)
    const spiked = p.map.spikeHit(this.x, this.y, this.w, this.h);
    // остальное не теряется: из лавы, глубины, провала в полу и просто залежавшаяся — летит к герою сама
    if (!this.back && !spiked && this.life > 20 && (this.life > 60 * 20 || this.lost(p))) {
      this.back = true;
      p.parts.spawn(this.cx, this.cy, 0, -0.6, 16, '#fff0a0', 1, 0, PK.GLOW);
    }
    if (this.back) {
      const sp = Math.min(7, 2.5 + this.backT++ * 0.15);
      this.x += (dx / d) * sp;
      this.y += (dy / d) * sp;
      return;
    }
    if (this.life > 20 && d < (magnet ? 90 : spiked ? 0 : 24)) {
      this.vx += (dx / d) * 0.6;
      this.vy += (dy / d) * 0.6;
      this.vx *= 0.9;
      this.vy *= 0.9;
      this.x += this.vx;
      this.y += this.vy;
      return;
    }
    this.vy = Math.min(this.vy + 0.25, 5);
    this.vx *= 0.97;
    const nx = this.x + this.vx;
    if (p.map.solidRect(nx, this.y, this.w, this.h)) this.vx *= -0.5;
    else this.x = nx;
    const ny = this.y + this.vy;
    // настил ловим по пересечению за шаг: дробная скорость почти никогда не ставит монету ровно на его верх
    const plank = this.vy > 0 ? p.map.oneWayCross(this.x, this.y + this.h, ny + this.h, this.w) : null;
    if (plank !== null || p.map.solidRect(this.x, ny, this.w, this.h)) {
      if (plank !== null) this.y = plank - this.h;
      this.vy *= -0.45;
      if (Math.abs(this.vy) < 0.8) this.vy = 0;
      this.vx *= 0.8;
    } else this.y = ny;
  }
  /** Монета там, откуда её не достать. */
  private lost(p: Play): boolean {
    const m = p.map;
    if (this.y + this.h >= m.ph - 1 || this.x < 0 || this.x + this.w > m.pw) return true;
    if (m.touches(this.x, this.y, this.w, this.h, T.LAVA)) return true;
    return !p.has('swim') && m.at(this.cx, this.cy) === T.WATER && m.at(this.cx, this.cy - TILE) === T.WATER;
  }
  override onTouch(p: Play): void {
    if (this.life < 12) return;
    this.dead = true;
    p.save.coins += this.value;
    sound.sfx('coin', 1 + Math.min(0.5, p.rng.next() * 0.3));
    p.parts.spawn(this.cx, this.cy, 0, -0.5, 12, '#fff0a0', 1, 0, PK.GLOW);
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    const big = this.value >= 5;
    const a = getAtlas().anims.get(big ? 'tilla' : 'coin')!;
    drawFrame(ctx, animFrame(a, this.life + this.value * 7), x + 3, y + 6 + (big ? 1 : 0));
    // искорка пробегает по монете: видно издалека, что это добыча
    twinkle(ctx, x + (big ? 2 : 4), y + (big ? -1 : 1), (this.life + Math.round(this.x) * 3) % 48);
  }
}

/** Четырёхлучевая искорка: k — кадр цикла (видна первые 8 кадров). */
export function twinkle(ctx: CanvasRenderingContext2D, x: number, y: number, k: number): void {
  if (k >= 8) return;
  const r = k < 4 ? k >> 1 : (7 - k) >> 1;
  ctx.fillStyle = '#fff0a0';
  ctx.fillRect(x - r - 1, y, r * 2 + 3, 1);
  ctx.fillRect(x, y - r - 1, 1, r * 2 + 3);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x, y, 1, 1);
}

export function dropCoins(p: Play, x: number, y: number, total: number): void {
  let left = Math.round(total * coinLuck());
  while (left > 0) {
    const v = left >= 10 ? 5 : 1;
    left -= v;
    p.ents.push(new Coin(x, y, p.rng.range(-1.8, 1.8), p.rng.range(-4, -1.5), v));
  }
}

/** Мешочек/россыпь монет на уровне (одноразово). */
export class CoinCache extends Entity {
  constructor(
    tx: number,
    ty: number,
    readonly amount: number,
    readonly key: string,
    readonly purse = false,
    private readonly revealed?: (p:Play)=>boolean,
  ) {
    super();
    this.x = tx * TILE + 3;
    this.y = ty * TILE + 6;
    this.w = 10;
    this.h = 10;
    this.hittable = true;
  }
  override onHit(p: Play): boolean {
    if(this.revealed&&!this.revealed(p))return false;
    this.open(p);
    return true;
  }
  override onTouch(p: Play): void {
    this.open(p);
  }
  open(p: Play): void {
    if(this.dead||(this.revealed&&!this.revealed(p)))return;
    this.dead = true;
    p.save.collected.push(this.key);
    // The sealed purse is one transaction, even if the player immediately reloads.
    if (this.purse) {
      p.save.coins += this.amount;
      p.ring(this.cx, this.cy, 30, '#ffd46b', 20);
      p.autosave();
    } else dropCoins(p, this.cx, this.cy - 4, this.amount);
    sound.sfx('chest');
  }
  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    if(this.revealed&&!this.revealed(p))return;
    // сундучок, окованный медью; по замку пробегает искра
    const c = chestArt();
    ctx.drawImage(c, x + 5 - Math.floor(c.width / 2), y + 10 - c.height);
    twinkle(ctx, x + 6, y + 3, (p.time + this.amount * 11) % 70);
    // A small in-sprite clasp highlight, never a world-space beacon or a reveal.
    if (!this.dead && copperCacheVisible(p,this.cx,this.cy) && !p.save.collected.includes(this.key)) {
      ctx.save();
      ctx.fillStyle=p.time%80<40?'#e8ad72':'#d49863';
      ctx.fillRect(x+2,y+3,1,2);
      ctx.fillRect(x+8,y+3,1,2);
      ctx.restore();
    }
  }
  override lights(p: Play): void {
    if(this.revealed&&!this.revealed(p))return;
    if (this.purse && p.map.get(Math.floor(this.cx/TILE), Math.floor(this.cy/TILE)) === T.FAKE && p.fakeAlpha > 0.5) return;
    p.lightLayer.add(this.cx, this.cy, 26, '#ffd46b', 0.3, 0.2);
  }
}

let chestCanvas: HTMLCanvasElement | null = null;
function chestArt(): HTMLCanvasElement {
  if (chestCanvas) return chestCanvas;
  const p = new Pix(14, 12);
  const wd = '#5a3418';
  const w = '#8a5228';
  const wl = '#c07a3a';
  const br = '#d8a84a';
  const bl = '#fff0a0';
  // крышка-горбик
  p.rect(2, 1, 10, 1, wl);
  p.rect(1, 2, 12, 3, w);
  p.rect(1, 2, 12, 1, wl);
  p.rect(1, 5, 12, 1, br);
  p.rect(1, 5, 12, 1, br);
  // короб
  p.rect(1, 6, 12, 5, wd);
  p.rect(1, 6, 12, 1, w);
  p.rect(2, 8, 10, 1, w);
  // медные полосы и уголки
  for (const bx of [3, 10]) {
    p.rect(bx, 1, 1, 10, br);
    p.set(bx, 1, bl);
    p.set(bx, 6, bl);
  }
  // замок со скважиной
  p.rect(6, 4, 2, 3, bl);
  p.set(6, 6, '#3a2410');
  p.set(7, 4, '#ffffff');
  // монетка выглядывает из-под крышки
  p.set(9, 5, bl);
  p.outline('#0d0716');
  chestCanvas = p.toCanvas();
  return chestCanvas;
}

// ─────────── Улучшения ───────────
export class Upgrade extends Entity {
  constructor(
    tx: number,
    ty: number,
    readonly kind: 'heart' | 'vessel',
    readonly key: string,
    private readonly poolRevealed?: (p:Play)=>boolean,
  ) {
    super();
    this.x = tx * TILE + 3;
    this.y = ty * TILE + 3;
    this.w = 10;
    this.h = 10;
  }
  override onTouch(p: Play): void {
    if (this.dead || (this.poolRevealed && !this.poolRevealed(p))) return;
    this.dead = true;
    p.save.collected.push(this.key);
    sound.sfx('upgrade');
    p.flash = 6;
    p.flashColor = '#ffffff';
    p.hitstop = 10;
    p.parts.burst(this.cx, this.cy, 30, this.kind === 'heart' ? '#ff5a8a' : '#ffd46b', 3, p.rng, 40, 0, 1, PK.GLOW);
    if (this.kind === 'heart') {
      p.save.heartShards++;
      const poolNotice=this.poolRevealed?POOL_HEART_NOTICE[p.game.settings.lang]:undefined;
      if (p.save.heartShards % 2 === 0) {
        p.save.maxHp++;
        p.hp = p.maxHearts;
        p.toastMsg(poolNotice?.[1]??'Сердце стало крепче! +1 к здоровью', '#ff7aa0');
      } else p.toastMsg(poolNotice?.[0]??'Осколок сердца (1/2). Найди ещё один.', '#ff7aa0');
    } else {
      p.save.lightMax++;
      p.light = p.save.lightMax;
      p.toastMsg('Сосуд света: свет чароға вмещает больше', '#ffd46b');
    }
    p.autosave();
  }
  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    if(this.poolRevealed&&!this.poolRevealed(p))return;
    const bob = Math.round(Math.sin(this.t * 0.08) * 2);
    drawSprite(ctx, this.kind === 'heart' ? 'heart_shard' : 'vessel', x + 5, y + 10 + bob);
    twinkle(ctx, x + 2, y + 2 + bob, this.t % 56);
  }
  override lights(p: Play): void {
    if(this.poolRevealed&&!this.poolRevealed(p))return;
    p.lightLayer.add(this.cx, this.cy, 40, this.kind === 'heart' ? '#ff5a8a' : '#ffd46b', 0.5, 0.2);
  }
}

export { ABILITY_INFO } from '../../story/abilities';

export class Shrine extends Entity {
  taken: boolean;
  private readonly authoredWing: boolean;
  private readonly authoredHook: boolean;
  constructor(
    tx: number,
    ty: number,
    readonly ability: Ability,
    p: Play,
    readonly needFlag = '',
  ) {
    super();
    this.w = 24;
    this.h = 28;
    this.x = tx * TILE + TILE / 2 - 12;
    this.y = (ty + 1) * TILE - 28;
    this.taken = p.has(ability);
    this.authoredWing = expedition && !atlas && !p.rush && ability === 'double' && isAuthoredWingShrine(p.def);
    this.authoredHook = expedition && !atlas && !p.rush && ability === 'hook' && isAuthoredHookShrine(p.def);
  }
  private offered(p: Play): boolean {
    return !this.taken && (this.authoredWing ? publicNames(p.save.flags)
      : this.authoredHook ? hookShrineUnlocked(p.save)
      : !this.needFlag || (p.save.flags[this.needFlag] ?? 0) > 0);
  }
  override update(p: Play): void {
    if (this.offered(p) && this.t % 4 === 0) {
      p.parts.spawn(this.cx + p.rng.range(-6, 6), this.y + 8, 0, -0.4, 40, '#ffd46b', 1, 0, PK.GLOW);
    }
  }
  override onTouch(p: Play): void {
    if (!this.offered(p) || p.has(this.ability)) return;
    if (this.authoredWing && !canTakeWings(p.save.flags, p.player, { bottom: this.y + this.h, cx: this.cx })) return;
    if (this.authoredHook && !canTakeHook(p.save, p.player, { bottom: this.y + this.h, cx: this.cx })) return;
    this.taken = true;
    p.save.abilities.push(this.ability);
    p.hitstop = 30;
    p.flash = 6;
    p.flashColor = '#fff3c4';
    p.shake(3, 30);
    p.parts.burst(this.cx, this.y + 6, 60, '#ffd46b', 4, p.rng, 60, 0, 1, PK.GLOW);
    sound.sfx('ability');
    p.autosave();
    void import('../../ui/dialog').then((m) => {
      if (this.authoredWing && (p.modal || !isAuthoredWingShrine(p.def))) return;
      if (this.authoredHook && (p.modal || !isAuthoredHookShrine(p.def))) return;
      const lesson = this.authoredWing ? { ...expeditionWingLesson[p.game.settings.lang], tapAdvance: true }
        : this.authoredHook ? { ...expeditionHookLesson[p.game.settings.lang], tapAdvance: true }
        : expedition && !atlas && p.def.id === 'r_shrine' && this.ability === 'light'
          ? expeditionLightLesson[p.game.settings.lang] : undefined;
      p.modal = m.abilityModal(p, this.ability, lesson);
    });
  }
  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    drawSprite(ctx, 'shrine', x + 12, y + 28);
    if (this.offered(p)) {
      const bob = Math.round(Math.sin(this.t * 0.06) * 2);
      drawSprite(ctx, 'orb', x + 12, y + 7 + bob);
    }
  }
  override lights(p: Play): void {
    if (this.offered(p)) p.lightLayer.add(this.cx, this.y + 6, 70, '#ffd46b', 0.6, 0.15);
  }
}

// ─────────── Крюк, кристалл, табличка ───────────
export class Anchor extends Entity {
  anchor = true;
  constructor(tx: number, ty: number) {
    super();
    this.x = tx * TILE + 4;
    this.y = ty * TILE + 4;
    this.w = 8;
    this.h = 8;
  }
  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const pl = p.player;
    const near = p.has('hook') && Math.hypot(pl.cx - this.cx, pl.cy - this.cy) < 110;
    const aim = near ? pl.aimAnchor(p) : null;
    if (aim && aim.x === this.cx && aim.y === this.cy) {
      // цель следующего броска: пунктир от героя и яркая рамка — видно, куда полетишь
      const hx = x + 4 + (pl.cx - this.cx);
      const hy = y + 4 + (pl.cy - this.cy);
      const n = Math.floor(Math.hypot(hx - x - 4, hy - y - 4) / 7);
      ctx.fillStyle = rgba('#bff8ff', 0.55);
      for (let i = 2; i < n; i++) {
        const k = (i + ((this.t / 6) % 1)) / n;
        ctx.fillRect(Math.round(hx + (x + 4 - hx) * k), Math.round(hy + (y + 4 - hy) * k), 1, 1);
      }
      const g = 4 + Math.round(Math.abs(Math.sin(this.t * 0.12)) * 2);
      ctx.strokeStyle = '#bff8ff';
      ctx.strokeRect(x + 4 - g - 0.5, y + 4 - g - 0.5, g * 2 + 1, g * 2 + 1);
    } else if (near && this.t % 30 < 15) {
      ctx.strokeStyle = rgba('#3fe0d0', 0.5);
      ctx.strokeRect(x - 2.5, y - 2.5, 13, 13);
    } else if (!near) {
      // волна расходится от кольца: зацепку видно и без способности
      const k = (this.t % 90) / 90;
      if (k < 0.6) {
        const r = 5 + k * 14;
        ctx.strokeStyle = rgba('#7af0e8', 0.4 * (1 - k / 0.6));
        ctx.beginPath();
        ctx.arc(x + 4, y + 4, r, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    drawSprite(ctx, 'anchor', x + 4, y + 4);
  }
  override lights(p: Play): void {
    p.lightLayer.add(this.cx, this.cy, 36, '#3fe0d0', 0.5, 0.3);
  }
}

/** A ring bolted upright to the old overlapping Watch Rear brace. */
export class RearAscentAnchor extends Anchor {
  override render(ctx:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    ctx.fillStyle='#384956';ctx.fillRect(x+3,y+6,3,6);
    ctx.fillStyle='#82909a';ctx.fillRect(x+4,y+6,1,5);ctx.fillRect(x+1,y+11,7,1);
    super.render(ctx,p,x,y);
  }
}

export class Crystal extends Entity {
  glow = 0;
  constructor(tx: number, ty: number, readonly reflector = false) {
    super();
    this.x = tx * TILE + 3;
    this.y = ty * TILE + 6;
    this.w = 10;
    this.h = 10;
    this.hittable = true;
  }
  override onHit(p: Play): boolean {
    this.glow = 600;
    p.gainLight(1);
    sound.sfx('crystal');
    p.parts.burst(this.cx, this.cy, 10, '#c0a8ff', 2, p.rng, 30, 0.05, 1, PK.GLOW);
    return true;
  }
  override onLit(): void {
    this.glow = Math.max(this.glow, 300);
  }
  override update(): void {
    if (this.glow > 0) this.glow--;
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    drawSprite(ctx, 'crystal', x + 5, y + 10);
  }
  renderEmit(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    if (!this.reflector || this.glow <= 0) return;
    // A short reflection skims the upper support only. It never points into
    // the void or acts as a collision surface, switch, or persistent unlock.
    ctx.save();
    const alpha = ctx.globalAlpha, fade = Math.min(1, this.glow / 45);
    for (const [dx,dy,w] of [[17,-4,3],[34,-9,5],[56,-15,5],[83,-21,4]] as const) {
      const phase = .72 + .28 * Math.sin(p.time / 13 + dx / 18);
      ctx.globalAlpha = alpha * fade * phase * .85;
      ctx.fillStyle = '#bdbce6';
      ctx.fillRect(x + dx, y + dy, w, 1);
      ctx.fillStyle = '#8476b2';
      ctx.fillRect(x + dx + w - 1, y + dy - 2, 2, 2);
    }
    ctx.restore();
  }
  override lights(p: Play): void {
    const k = this.glow > 0 ? 1 : 0.35;
    p.lightLayer.add(this.cx, this.cy, 34 + (this.glow > 0 ? 50 : 0), '#a88cff', 0.4 * k, 0.15);
  }
}

// Compile once, without a global flag: unknown braces keep the legacy sign.
const SIGN_KEY_TOKEN = new RegExp('\\{(?:' + ACTIONS.join('|') + ')\\}');

/** Надпись на стене/табличка — текст появляется рядом. */
export class Sign extends Entity {
  lines: string[];
  private boxW: number;
  private readonly keyHints: boolean;
  private keyInput?: Input;
  private keyDevice?: Device;
  private keyRevision = -1;
  private resolvedText?: string;
  show = 0;
  constructor(
    tx: number,
    ty: number,
    readonly text: string,
    readonly wall: boolean,
    /** Указатель: стрелка над табличкой видна издалека. */
    readonly dir: 'down' | 'up' | 'left' | 'right' | null = null,
    readonly isVisible: (p: Play) => boolean = () => true,
  ) {
    super();
    this.w = 14;
    this.h = 16;
    this.x = tx * TILE + 1;
    this.y = ty * TILE;
    this.lines = wrapText(text, 170);
    this.boxW = Math.max(...this.lines.map((l) => textWidth(l))) + 10;
    this.keyHints = expedition && !atlas && SIGN_KEY_TOKEN.test(text);
  }
  /** Reflow only a dynamic Expedition sign, and only when its real
   * device or input-label revision changes. Keep unchanged wraps alive. */
  private refreshKeyHints(p: Play): void {
    if (!this.keyHints || !expedition || atlas || p.rush) return;
    const input = p.input;
    if (!input || (this.keyInput === input && this.keyRevision === input.labelRev && this.keyDevice === input.device)) return;
    this.keyInput = input;
    this.keyRevision = input.labelRev;
    this.keyDevice = input.device;
    const resolved = fillKeys(this.text, input);
    if (resolved === this.resolvedText) return;
    this.resolvedText = resolved;
    this.lines = wrapText(resolved, 170);
    this.boxW = Math.max(...this.lines.map((l) => textWidth(l))) + 10;
  }
  override update(p: Play): void {
    const near = this.isVisible(p) && Math.abs(p.player.cx - this.cx) < 30 && Math.abs(p.player.cy - this.cy) < 30;
    this.show += ((near ? 1 : 0) - this.show) * 0.15;
  }
  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    if (!this.isVisible(p)) return;
    if (this.wall) {
      // процарапанная надпись
      ctx.fillStyle = rgba('#f4ecd8', 0.35);
      ctx.fillRect(x + 1, y + 5, 12, 1);
      ctx.fillRect(x + 3, y + 8, 9, 1);
      ctx.fillRect(x + 2, y + 11, 7, 1);
    } else drawSprite(ctx, 'sign', x + 7, y + 16);
    if (this.dir && this.show < 0.6) {
      // стрелка покачивается в свою сторону; рядом с табличкой уступает место тексту
      const bob = Math.round(Math.sin(p.time * 0.1) * 2);
      const vert = this.dir === 'down' || this.dir === 'up';
      const sgn = this.dir === 'down' || this.dir === 'right' ? 1 : -1;
      const ax = Math.round(x + 7 + (vert ? 0 : sgn * bob));
      const ay = Math.round(y - 10 + (vert ? sgn * bob : 0));
      ctx.globalAlpha = 1 - this.show / 0.6;
      ctx.fillStyle = 'rgba(12,6,22,0.9)';
      for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) drawArrow(ctx, ax + ox, ay + oy, this.dir);
      ctx.fillStyle = '#ffd46b';
      drawArrow(ctx, ax, ay, this.dir);
      ctx.globalAlpha = 1;
    }
    // текст — поверх стен и темноты, у края экрана не уезжает за край и уступает место HUD
    if (this.show > 0.05) {
      this.refreshKeyHints(p);
      signLabel(p, x + 7, y - 6, this.lines, this.boxW, this.show);
    }
  }
}

// ─────────── Тень героя с монетами ───────────
export class ShadeCoins extends Entity {
  constructor(
    x: number,
    y: number,
    readonly amount: number,
  ) {
    super();
    this.x = x;
    this.y = y;
    this.w = 12;
    this.h = 16;
    this.hittable = true;
  }
  override onTouch(p: Play): void {
    this.take(p);
  }
  override onHit(p: Play): boolean {
    this.take(p);
    return true;
  }
  take(p: Play): void {
    if (this.dead) return;
    this.dead = true;
    p.save.dropped = null;
    p.save.coins += this.amount;
    p.toastMsg(`Вернул монеты: ${this.amount}`, '#ffe9a8');
    sound.sfx('chest');
    p.parts.burst(this.cx, this.cy, 20, '#ffd46b', 2.5, p.rng, 30, 0, 1, PK.GLOW);
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    const bob = Math.round(Math.sin(this.t * 0.05) * 2);
    ctx.globalAlpha = 0.85;
    drawSprite(ctx, 'shade', x + 6, y + 16 + bob);
    ctx.globalAlpha = 1;
  }
  override lights(p: Play): void {
    p.lightLayer.add(this.cx, this.cy, 30, '#ffd46b', 0.3, 0.3);
  }
}

// ─────────── Снаряды ───────────
export class LightBolt extends Entity {
  life = 0;
  constructor(
    x: number,
    y: number,
    readonly dir: number,
  ) {
    super();
    this.x = x - 4;
    this.y = y - 3;
    this.w = 8;
    this.h = 6;
    this.z = 1;
  }
  override update(p: Play): void {
    this.life++;
    this.x += this.dir * 6;
    if (this.life % 2 === 0) p.parts.spawn(this.cx, this.cy + p.rng.range(-2, 2), -this.dir * 0.5, p.rng.range(-0.3, 0.3), 14, '#ffd46b', 1, 0, PK.GLOW);
    if (this.life > 50 || p.map.solidRect(this.x, this.y, this.w, this.h)) {
      this.pop(p);
      return;
    }
    for (const e of p.ents) {
      if (e === this || !e.hittable || e.dead) continue;
      if (this.x < e.x + e.w && this.x + this.w > e.x && this.y < e.y + e.h && this.y + this.h > e.y) {
        if (e.onHit(p, 2, this.dir, 'light' as HitKind)) {
          p.hitstop = Math.max(p.hitstop, 3);
          this.pop(p);
          return;
        }
      }
    }
  }
  pop(p: Play): void {
    this.dead = true;
    p.parts.burst(this.cx, this.cy, 10, '#fff3c4', 2, p.rng, 16, 0, 1, PK.GLOW);
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    drawFrame(ctx, animFrame(getAtlas().anims.get('bolt')!, this.life), x + 4, y + 3, this.dir < 0);
  }
  override lights(p: Play): void {
    p.lightLayer.add(this.cx, this.cy, 48, '#ffcf6a', 0.6);
  }
}

/**
 * Отбитое ударом летит обратно. Если по ту сторону удара есть страж (или удар вверх/вниз) — прямо в него,
 * иначе по направлению удара. Возвращает скорость.
 */
export function deflectAim(p: Play, x: number, y: number, dir: number, speed: number): { vx: number; vy: number } {
  let best: Entity | null = null;
  let bd = Infinity;
  for (const e of p.ents) {
    if (e.dead || !e.enemy || !('bossId' in e)) continue;
    if (dir !== 0 && Math.sign(e.cx - x) !== dir) continue;
    const d = Math.hypot(e.cx - x, e.cy - y);
    if (d < bd) {
      bd = d;
      best = e;
    }
  }
  if (best) {
    const d = bd || 1;
    return { vx: ((best.cx - x) / d) * speed, vy: ((best.cy - y) / d) * speed };
  }
  return { vx: (dir || 1) * speed, vy: -0.6 };
}

/** Сколько кадров страж не принимает второе отбитое подряд: залп, отбитый одним взмахом, считается одним ударом. */
export const DEFLECT_GAP = 36;

/**
 * Отбитое задело врага или стража: урон ему. true — попало (снаряд гаснет).
 * Стражу отбитое стоит на единицу меньше, чем врагу (обычное — как удар клинка, тяжёлое — как удар с замахом),
 * и чаще, чем раз в DEFLECT_GAP кадров, не ранит: иначе густые залпы превращались в оружие героя.
 */
export function deflectHit(p: Play, s: Entity, dmg: number, vx: number): boolean {
  for (const e of p.ents) {
    if (!e.enemy || e.dead || !e.hittable) continue;
    if (s.x < e.x + e.w && s.x + s.w > e.x && s.y < e.y + e.h && s.y + s.h > e.y) {
      const boss = 'deflectT' in e ? (e as Entity & { deflectT: number }) : null;
      if (boss && boss.deflectT > 0) {
        // слишком часто: звенит и гаснет
        p.parts.burst(s.cx, s.cy, 5, '#ffffff', 1.8, p.rng, 10);
        sound.sfx('clink', 1.3, 0.5);
        return true;
      }
      if (e.onHit(p, boss ? Math.max(1, dmg - 1) : dmg, Math.sign(vx), 'light')) {
        if (boss) boss.deflectT = DEFLECT_GAP;
        p.impact(s.cx, s.cy, Math.sign(vx));
        p.shake(3, 8);
        p.parts.burst(s.cx, s.cy, 10, '#fff3c4', 2.4, p.rng, 16, 0, 1, PK.GLOW);
        return true;
      }
    }
  }
  return false;
}

/** Общий отклик на отбитие: звук, кольцо, жест героя, подсказка. */
export function deflectFx(p: Play, x: number, y: number): void {
  p.ring(x, y, 16, '#fff3c4', 12);
  sound.sfx('deflect');
  p.heroView.deflect(p, x, y);
  p.hintOnce('hint:deflect', 'Отбито! Снаряды и камни можно возвращать ударом — в стража тоже.', '#fff3c4');
}

export class Shot extends Entity {
  life = 0;
  /** Отбит ударом: летит обратно и бьёт врагов. */
  friendly = false;
  constructor(
    x: number,
    y: number,
    public vx: number,
    public vy: number,
    readonly grav = 0,
    public color = '#ff3d8b',
  ) {
    super();
    this.x = x - 3;
    this.y = y - 3;
    this.w = 6;
    this.h = 6;
    this.touchDamage = 1;
    this.z = 1;
    this.hittable = true;
  }
  override update(p: Play): void {
    this.life++;
    this.vy += this.grav;
    this.x += this.vx;
    this.y += this.vy;
    if (this.friendly) {
      if (this.life % 2 === 0) p.parts.spawn(this.cx, this.cy, 0, 0, 10, '#fff3c4', 1, 0, PK.GLOW);
      if (deflectHit(p, this, 2, this.vx)) {
        this.dead = true;
        return;
      }
    }
    if (this.life > 240 || p.map.solidRect(this.x + 1, this.y + 1, this.w - 2, this.h - 2) || p.map.at(this.cx, this.cy) === T.WATER) {
      this.dead = true;
      p.parts.burst(this.cx, this.cy, 5, this.color, 1.5, p.rng, 12);
    }
  }
  override onHit(p: Play, _dmg: number, dir: number, kind: HitKind): boolean {
    if (this.friendly) return false;
    if (kind === 'melee') {
      // отбит: возвращается быстрее, чем прилетел
      this.friendly = true;
      this.touchDamage = 0;
      this.life = 0;
      const sp = Math.max(4, Math.hypot(this.vx, this.vy) * 1.6);
      if (dir !== 0) {
        this.vx = dir * sp;
        this.vy = this.vy * -0.3;
      } else {
        const d = Math.hypot(this.vx, this.vy) || 1;
        this.vx = (-this.vx / d) * sp;
        this.vy = (-this.vy / d) * sp;
      }
      this.color = '#fff3c4';
      p.ring(this.cx, this.cy, 14, '#fff3c4', 12);
      sound.sfx('deflect');
      p.heroView.deflect(p, this.cx, this.cy);
      p.hintOnce('hint:deflect', 'Отбито! Снаряды можно возвращать ударом.', '#fff3c4');
      return true;
    }
    this.dead = true;
    p.parts.burst(this.cx, this.cy, 6, this.color, 1.5, p.rng, 12);
    return true;
  }
  override onTouch(): void {
    if (!this.friendly) this.dead = true;
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    drawShot(ctx, x + 3, y + 3, this.vx, this.vy, this.color, this.life, this.friendly);
  }
  /** Ядро светится и в темноте (проход свечения врагов). */
  renderEmit(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    shotCore(ctx, x + 3, y + 3, this.color, this.life);
  }
  override lights(p: Play): void {
    p.lightLayer.add(this.cx, this.cy, 24, this.color, 0.5);
  }
}

/** Падающий камень (ущелье Варзоб). */
export class FallingRock extends Entity {
  vy = 0;
  vx = 0;
  warn = 50;
  /** Отбит ударом: летит в стража и бьёт его. */
  friendly = false;
  constructor(x: number, y: number) {
    super();
    this.x = x;
    this.y = y;
    this.w = 10;
    this.h = 10;
    this.z = 1;
    this.hittable = true;
  }
  override onHit(p: Play, _dmg: number, dir: number, kind: HitKind): boolean {
    if (this.friendly || this.warn > 0) return false;
    if (kind !== 'melee') {
      this.vy = -2;
      return true;
    }
    this.friendly = true;
    this.touchDamage = 0;
    const v = deflectAim(p, this.cx, this.cy, dir, 6);
    this.vx = v.vx;
    this.vy = v.vy;
    deflectFx(p, this.cx, this.cy);
    return true;
  }
  /**
   * Камень с потолка над точкой (x, fromY): из-под ближайшей скалы над ней, а не с самого верха комнаты.
   * Сверху комнаты часто толстый потолок — камень рождался внутри скалы, висел там за стенами
   * и на первом же шаге падения «разбивался» о неё, до героя не долетая.
   */
  static fromCeiling(map: Tilemap, x: number, fromY: number): FallingRock {
    const cx = map.clampX(x, 10);
    return new FallingRock(cx, map.ceilingAbove(cx, 10, fromY, -10));
  }
  override update(p: Play): void {
    if (this.warn > 0) {
      this.warn--;
      if (this.warn % 8 === 0) p.parts.spawn(this.cx + p.rng.range(-4, 4), this.y + 10, 0, 1, 20, '#75625c', 1, 0.1);
      return;
    }
    if (this.friendly) {
      this.x += this.vx;
      this.y += this.vy;
      if (p.rng.chance(0.6)) p.parts.spawn(this.cx, this.cy, 0, 0, 10, '#fff3c4', 1, 0, PK.GLOW);
      if (deflectHit(p, this, 3, this.vx) || p.map.solidRect(this.x + 1, this.y + 1, this.w - 2, this.h - 2) || this.y > p.map.ph || this.y < -40 || this.x < -40 || this.x > p.map.pw + 40) {
        this.dead = true;
        p.parts.burst(this.cx, this.cy, 8, '#75625c', 2, p.rng, 24, 0.15, 2);
        sound.sfx('rock', 1, 0.5);
      }
      return;
    }
    this.touchDamage = 1;
    this.vy = Math.min(this.vy + 0.3, 7);
    const bottom0 = this.y + this.h;
    this.y += this.vy;
    // о настил камень тоже разбивается: иначе он пролетает сквозь доски моста за ними
    const plank = p.map.oneWayCross(this.x, bottom0, this.y + this.h, this.w);
    if (plank !== null) this.y = plank - this.h;
    if (plank !== null || p.map.solidRect(this.x, this.y, this.w, this.h) || this.y > p.map.ph) {
      this.dead = true;
      p.parts.burst(this.cx, this.cy, 8, '#75625c', 2, p.rng, 24, 0.15, 2);
      sound.sfx('rock', 1, 0.5);
    }
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    if (this.warn > 0) {
      ctx.fillStyle = rgba('#ffffff', 0.15 + 0.1 * Math.sin(this.warn));
      ctx.fillRect(x + 3, y + 10, 4, 200);
    }
    drawSprite(ctx, 'rock', x + 5, y + 10);
  }
}
