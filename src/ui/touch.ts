/**
 * Тач-управление: плавающий стик слева (появляется там, где коснулся), кнопки справа,
 * пауза и карта сверху. Мультитач по pointerId. Размер, прозрачность и сдвиг — в настройках.
 *
 * Вид: полупрозрачные диски с золотой бусиной по кругу и нарисованными кодом значками действий
 * (стрелка, клинок, двойной шеврон, солнце, молния, сердце). Каждая кнопка печётся один раз
 * в разрешении экрана; нажатая — залита своим цветом, от неё расходится кольцо.
 */
import { phoneUI } from './phone-menu';
import { FRAME, SAFE_H as VIEW_H, SAFE_W as VIEW_W } from '../config';
import { BIT, type Action } from '../engine/input';
import type { Game } from '../game/game';
import { touchLabels,touchLocale } from './touch-labels';
import { drawText, textWidth } from '../gfx/font';
import { makeCanvas } from '../gfx/canvas';
import { HD } from '../gfx/hd';
import { hitPrompt, hitTap, tapItems, tapPlan } from './taps';
import { toView } from './screen';
import { reserve } from './layout';

interface Btn {
  id: string;
  label: string;
  bits: number;
  x: number;
  y: number;
  r: number;
  color: string;
}

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
const touchScale = (size: number): number => Math.min(clamp(size, 0.7, 1.5), (VIEW_W - 16) / 302, (VIEW_H - 16) / 151);

function stickHome(size: number, ox: number, oy: number): { x: number; y: number; r: number } {
  const r = 30 * touchScale(size);
  return {
    x: clamp(76 - ox, r + 8, VIEW_W * 0.3),
    y: clamp(VIEW_H - 62 + oy, r + 8, VIEW_H - r - 8),
    r,
  };
}

/** Give a visible circle priority over another button's invisible touch padding. */
function hitButton(buttons: readonly Btn[], x: number, y: number, padding: number): Btn | undefined {
  let nearest: Btn | undefined;
  let best = Infinity;
  for (const b of buttons) {
    const d = Math.hypot(x - b.x, y - b.y) - b.r;
    if (d <= padding && d < best) {
      nearest = b;
      best = d;
    }
  }
  return nearest;
}

// ───────────── значки ─────────────

const ICONS: Record<string, readonly string[]> = {
  jump: ['.....#.....', '....###....', '...#####...', '..#######..', '.#########.', '....###....', '....###....', '....###....', '...........', '.#########.'],
  attack: ['.........##', '........###', '.......###.', '......###..', '.....###...', '.#..###....', '..####.....', '...##......', '..#..#.....', '.#.........', '#..........'],
  dash: ['##...##....', '.##...##...', '..##...##..', '...##...##.', '..##...##..', '.##...##...', '##...##....'],
  light: ['.....#.....', '.#...#...#.', '..#.....#..', '....###....', '...#####...', '##.#####.##', '...#####...', '....###....', '..#.....#..', '.#...#...#.', '.....#.....'],
  cast: ['......####.', '.....####..', '....####...', '...####....', '..########.', '.....####..', '....####...', '...###.....', '..##.......', '.#.........'],
  heal: ['.###...###.', '###########', '#####.#####', '#####.#####', '###.....###', '.####.####.', '..###.###..', '...#####...', '....###....', '.....#.....'],
  pause: ['##.##', '##.##', '##.##', '##.##', '##.##', '##.##', '##.##'],
  map: ['#########', '#...#...#', '#.#.#...#', '#...#.#.#', '#...#...#', '#########'],
  back: ['...##', '..##.', '.##..', '##...', '.##..', '..##.', '...##'],
};

/** Цвета действий — общие для кнопок и окна новой способности. */
export const ACTION_COLORS: Record<string, string> = {
  jump: '#3fe0d0',
  attack: '#ff7a5a',
  dash: '#c8a0ff',
  light: '#ffd46b',
  cast: '#9ae8ff',
  heal: '#ffb0c8',
};

/** Значок действия пикселями (как на тач-кнопке) с центром в (cx, cy). Возвращает false, если значка нет. */
export function drawActionIcon(ctx: CanvasRenderingContext2D, id: string, cx: number, cy: number, color: string, q = 1): boolean {
  const rows = ICONS[id];
  if (!rows) return false;
  const x0 = Math.round(cx - (rows[0]!.length * q) / 2);
  const y0 = Math.round(cy - (rows.length * q) / 2);
  for (const [ink, d] of [
    ['rgba(5,2,10,0.7)', 1],
    [color, 0],
  ] as const) {
    ctx.fillStyle = ink;
    for (let y = 0; y < rows.length; y++) for (let x = 0; x < rows[y]!.length; x++) if (rows[y]![x] === '#') ctx.fillRect(x0 + x * q + d, y0 + y * q + d, q, q);
  }
  return true;
}

/** Ярлык кнопки помещается внутрь диска только у крупных кнопок; у мелких — рядом, слева. */
const INNER_LABEL = new Set(['jump', 'attack', 'dash', 'light']);

const sprites = new Map<string, HTMLCanvasElement>();

/** Испечь кнопку: диск, кромка, бусины, значок, ярлык. Размер — в настоящих пикселях экрана. */
function bakeButton(b: Btn, pressed: boolean): HTMLCanvasElement {
  const s = HD.s;
  const rows=ICONS[b.id],inner=INNER_LABEL.has(b.id)&&b.r>=15;
  // Only captions painted into the baked sprite belong in this cache key.
  // External labels are drawn from today’s button list each frame.
  const key = `${b.id}|${pressed ? 1 : 0}|${b.r.toFixed(2)}|${s}|${b.color}|${inner||!rows?b.label:''}`;
  const hit = sprites.get(key);
  if (hit) return hit;
  if (sprites.size > 80) sprites.clear();
  const R = b.r + 3;
  const size = Math.ceil(R * 2 * s);
  const cv = makeCanvas(size, size);
  const c = cv.getContext('2d')!;
  c.imageSmoothingEnabled = false;
  c.scale(s, s);
  const cx = R;
  const cy = R;
  // тень под диском
  c.fillStyle = 'rgba(0,0,0,0.35)';
  c.beginPath();
  c.arc(cx, cy + 1, b.r + 1, 0, Math.PI * 2);
  c.fill();
  // диск
  const g = c.createRadialGradient(cx, cy - b.r * 0.4, b.r * 0.1, cx, cy, b.r);
  if (pressed) {
    g.addColorStop(0, b.color);
    g.addColorStop(1, mixDark(b.color));
  } else {
    g.addColorStop(0, 'rgba(34,22,52,0.72)');
    g.addColorStop(1, 'rgba(10,6,20,0.82)');
  }
  c.fillStyle = g;
  c.beginPath();
  c.arc(cx, cy, b.r, 0, Math.PI * 2);
  c.fill();
  // кромка
  c.strokeStyle = b.color;
  c.lineWidth = 1.5;
  c.beginPath();
  c.arc(cx, cy, b.r - 0.75, 0, Math.PI * 2);
  c.stroke();
  // бусины по кругу, как стежки сюзане
  const beads = b.r >= 15 ? 12 : 8;
  c.fillStyle = pressed ? 'rgba(13,7,22,0.55)' : b.color;
  c.globalAlpha = pressed ? 1 : 0.45;
  for (let i = 0; i < beads; i++) {
    const a = (i / beads) * Math.PI * 2 + Math.PI / beads;
    c.fillRect(Math.round((cx + Math.cos(a) * (b.r - 4)) * s) / s - 0.5, Math.round((cy + Math.sin(a) * (b.r - 4)) * s) / s - 0.5, 1, 1);
  }
  c.globalAlpha = 1;
  // значок
  const ink = pressed ? '#0d0716' : b.color;
  if (rows) {
    const q = Math.max(1, Math.round((b.r / (inner ? 17 : 13)) * s) / s);
    const iw = rows[0]!.length * q;
    const ih = rows.length * q;
    const ix = Math.round((cx - iw / 2) * s) / s;
    const iy = Math.round((cy - ih / 2 - (inner ? 3.5 : 0)) * s) / s;
    // тёмная подложка значка — чтобы читался на любом фоне
    if (!pressed) {
      c.fillStyle = 'rgba(5,2,10,0.6)';
      for (let y = 0; y < rows.length; y++)
        for (let x = 0; x < rows[y]!.length; x++) if (rows[y]![x] === '#') c.fillRect(ix + x * q + q * 0.5, iy + y * q + q * 0.5, q, q);
    }
    c.fillStyle = ink;
    for (let y = 0; y < rows.length; y++)
      for (let x = 0; x < rows[y]!.length; x++) if (rows[y]![x] === '#') c.fillRect(ix + x * q, iy + y * q, q, q);
  } else {
    drawText(c, b.label, cx, cy - 5, { align: 'center', color: ink, shadow: null });
  }
  if (inner) {
    const ly = Math.round(cy + b.r * 0.3);
    drawText(c, b.label, cx, ly, { align: 'center', color: pressed ? '#0d0716' : '#f4ecd8', shadow: pressed ? null : '#05020a' });
  }
  sprites.set(key, cv);
  return cv;
}

/** Тёмный край залитой кнопки. */
function mixDark(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const k = 0.55;
  return `rgb(${Math.round(((n >> 16) & 255) * k)},${Math.round(((n >> 8) & 255) * k)},${Math.round((n & 255) * k)})`;
}

/** Основание стика: кольцо, бусины и четыре шеврона-направления. */
function bakeStick(r: number, knob: boolean): HTMLCanvasElement {
  const s = HD.s;
  const key = `stick|${knob ? 1 : 0}|${r.toFixed(2)}|${s}`;
  const hit = sprites.get(key);
  if (hit) return hit;
  const R = r + 3;
  const size = Math.ceil(R * 2 * s);
  const cv = makeCanvas(size, size);
  const c = cv.getContext('2d')!;
  c.scale(s, s);
  if (knob) {
    const g = c.createRadialGradient(R, R - r * 0.4, r * 0.1, R, R, r);
    g.addColorStop(0, 'rgba(244,236,216,0.95)');
    g.addColorStop(1, 'rgba(160,140,180,0.85)');
    c.fillStyle = 'rgba(0,0,0,0.35)';
    c.beginPath();
    c.arc(R, R + 1, r, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = g;
    c.beginPath();
    c.arc(R, R, r, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#d8a84a';
    c.lineWidth = 1;
    c.beginPath();
    c.arc(R, R, r - 2.5, 0, Math.PI * 2);
    c.stroke();
  } else {
    c.fillStyle = 'rgba(10,6,20,0.35)';
    c.beginPath();
    c.arc(R, R, r, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#f4ecd8';
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(R, R, r - 0.75, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = '#d8a84a';
    for (let i = 0; i < 16; i++) {
      if (i % 4 === 0) continue;
      const a = (i / 16) * Math.PI * 2;
      c.fillRect(R + Math.cos(a) * (r - 4) - 0.5, R + Math.sin(a) * (r - 4) - 0.5, 1, 1);
    }
    // шевроны вверх/вниз/влево/вправо
    c.fillStyle = '#f4ecd8';
    for (let d = 0; d < 4; d++) {
      c.save();
      c.translate(R, R);
      c.rotate((d * Math.PI) / 2);
      for (let k = 0; k < 3; k++) {
        c.fillRect(-k - 0.5, -(r - 5) + k, 1, 1);
        c.fillRect(k - 0.5, -(r - 5) + k, 1, 1);
      }
      c.restore();
    }
  }
  sprites.set(key, cv);
  return cv;
}

// ───────────── управление ─────────────

let live: TouchControls | null = null;
function setLive(t: TouchControls): void {
  live = t;
}

/** Видны ли тач-кнопки (для раскладки HUD). */
export function touchShown(): boolean {
  return !!live && live.active && live.game.input.device === 'touch';
}

/** Занять под тач-кнопки место на экране: подписи и карточки HUD их обходят. */
export function reserveTouch(detailed = false): void {
  if (!live) return;
  const bs = live.buttons();
  let x0 = VIEW_W;
  let y0 = VIEW_H;
  let any = false;
  for (const b of bs) {
    if (b.id === 'pause' || b.id === 'map' || b.id === 'back') {
      reserve(b.x - b.r - 3, b.y - b.r - 3, b.r * 2 + 6, b.r * 2 + 6);
      continue;
    }
    any = true;
    const left = b.x - b.r - (INNER_LABEL.has(b.id) ? 3 : 4 + textWidth(b.label));
    const top = b.y - b.r - 3;
    if (detailed) reserve(left, top, b.x + b.r + 3 - left, b.r * 2 + 6);
    x0 = Math.min(x0, left);
    y0 = Math.min(y0, top);
  }
  if (any && !detailed) reserve(x0, y0, VIEW_W - x0, VIEW_H - y0);
  live.reserveStick();
}

/** То, что видно сквозь кнопки: враги, страж, жители. Только чтение — на симуляцию не влияет. */
interface SeenEnt {
  x: number;
  y: number;
  w: number;
  h: number;
  dead: boolean;
  enemy: boolean;
  talking?: boolean;
}
interface SeenScene {
  ents?: readonly SeenEnt[];
  cam?: { x: number; y: number; zoom?: number };
}
/** Насколько гаснет кнопка, под которой враг или житель (доля от обычной яркости). */
const VEIL_MIN = 0.35;

export class TouchControls {
  /** Плавная «вуаль» по кнопкам и стику: 1 — как обычно, VEIL_MIN — под ней кто-то важный. */
  private veil = new Map<string, number>();
  private stick: { id: number; ox: number; oy: number; x: number; y: number } | null = null;
  private held = new Map<number, Btn>();
  /** Палец лёг на подпись над предметом. */
  private promptTap: { id: number; x: number; y: number; at: number } | null = null;
  /** Когда кнопку нажали (для кольца-отклика) — по настоящему времени. */
  private pressAt = new Map<string, number>();
  private cache: Btn[] = [];
  private cacheKey = '';
  active = false;
  constructor(
    readonly game: Game,
    readonly canvas: HTMLCanvasElement,
  ) {
    setLive(this);
  }

  /** Под кругом (cx, cy, r) на экране стоит враг, страж или житель? */
  private covered(cx: number, cy: number, r: number): boolean {
    const sc = this.game.scene as unknown as SeenScene;
    const ents = sc.ents;
    const cam = sc.cam;
    if (!ents || !cam) return false;
    for (let i = 0; i < ents.length; i++) {
      const e = ents[i]!;
      if (e.dead || !(e.enemy || e.talking !== undefined)) continue;
      const zoom = cam.zoom ?? 1;
      const x = (e.x - cam.x) * zoom - FRAME.il;
      const y = (e.y - cam.y) * zoom - FRAME.it;
      const nx = cx < x ? x : cx > x + e.w * zoom ? x + e.w * zoom : cx;
      const ny = cy < y ? y : cy > y + e.h * zoom ? y + e.h * zoom : cy;
      if ((nx - cx) * (nx - cx) + (ny - cy) * (ny - cy) < r * r) return true;
    }
    return false;
  }
  /** Вуаль кнопки: плавно гаснет над врагом или жителем, нажатая — не ниже 0,7. */
  private veilFor(id: string, cx: number, cy: number, r: number, held: boolean): number {
    const target = this.covered(cx, cy, r) ? (held ? 0.7 : VEIL_MIN) : 1;
    const v = this.veil.get(id) ?? 1;
    const nv = v + (target - v) * 0.12;
    this.veil.set(id, nv);
    return nv;
  }

  /** Меню: пункты на экране или вообще не игра (титул, титры, концовка). */
  menuMode(): boolean {
    return tapItems().length > 0 || this.game.scene?.id !== 'Play';
  }

  /** Диалог: кнопок нет, касание где угодно — «дальше». */
  advanceMode(): boolean {
    return !!(this.game.scene as unknown as { modal?: { tapAdvance?: boolean } | null }).modal?.tapAdvance;
  }

  buttons(): Btn[] {
    const s = this.game.settings;
    // Older test fixtures/imported preferences can omit or contain an invalid lang.
    const lang=touchLocale(s.lang),labels=touchLabels(lang);
    const k = touchScale(s.touchSize);
    const edge = phoneUI() ? 18 : 14, edgeR = phoneUI() ? 14 : 10;
    const ox = s.touchOffsetX;
    const oy = s.touchOffsetY;
    const menu = this.menuMode();
    const adv = !menu && this.advanceMode();
    // Звёздный ореол даёт свет до святилища; кнопка нужна, чтобы направить его в зеркало.
    const sc = this.game.scene as unknown as { has?: (a: string) => boolean; perk?: (id: string) => boolean };
    const has = (a: string): boolean => !sc.has || sc.has(a);
    const dash = !menu && (has('dash') || has('hook'));
    const light = !menu && (has('light') || !!sc.perk?.('starjump'));
    const key = `${VIEW_W}|${VIEW_H}|${edge}|${k}|${ox}|${oy}|${menu ? 1 : 0}|${adv ? 1 : 0}|${dash ? 1 : 0}|${light ? 1 : 0}|${lang}`;
    if (key === this.cacheKey) return this.cache;
    this.cacheKey = key;
    // Keep the whole cluster inside the safe frame, including at maximum user offsets.
    const bx = clamp(VIEW_W - 34 - 21 * k + ox, VIEW_W * 0.34 + 125 * k, VIEW_W - 27 * k - 9);
    const by = clamp(VIEW_H - 34 - 22 * k + oy, 71 * k + 9, VIEW_H - 27 * k - 9);
    const b = (id: string, label: string, acts: Action[], x: number, y: number, r: number, color: string): Btn => ({
      id,
      label,
      bits: acts.reduce((m, a) => m | BIT[a], 0),
      x,
      y,
      r,
      color,
    });
    // в меню — только «назад»: пункты нажимаются прямо пальцем
    if (menu) this.cache = [b('back', '‹', ['back'], VIEW_W - edge, edge, edgeR, '#8a7aa8')];
    else if (adv) this.cache = [];
    else
      this.cache = [
        b('jump', labels.jump, ['jump', 'confirm'], bx, by, 24 * k, '#3fe0d0'),
        b('attack', labels.attack, ['attack'], bx - 54 * k, by + 4 * k, 22 * k, '#ff7a5a'),
        ...(dash ? [b('dash', labels.dash, ['dash'], bx - 35 * k, by - 48 * k, 22 * k, '#c8a0ff')] : []),
        ...(light ? [b('light', labels.light, ['light'], bx + 6 * k, by - 52 * k, 18 * k, '#ffd46b')] : []),
        b('cast', labels.cast, ['cast'], bx - 82 * k, by - 34 * k, 16 * k, '#9ae8ff'),
        b('heal', labels.heal, ['heal'], bx - 99 * k, by + 8 * k, 16 * k, '#ffb0c8'),
        b('pause', 'II', ['pause', 'back'], VIEW_W - edge, edge, edgeR, '#a898c8'),
        b('map', '◆', ['map'], VIEW_W - edge, 2 * edge + 12, edgeR, '#a898c8'),
      ];
    return this.cache;
  }

  attach(): void {
    const c = this.canvas;
    const pos = (e: PointerEvent): { x: number; y: number } => {
      // кнопки живут в кадре без вырезов экрана
      const v = toView(e.clientX, e.clientY);
      v.x -= FRAME.il;
      v.y -= FRAME.it;
      return v;
    };
    // ── мышь: в игре кнопки — действия (удар, рывок…), в меню и диалогах — указатель ──
    /** Кнопки мыши, что сейчас зажаты (как `PointerEvent.buttons`). */
    let mouseMask = 0;
    const cancelledLightPointers=new Set<number>();
    /** Бит `buttons` → номер кнопки (`MouseN`): левая, правая, колесо, боковые. */
    const BTN = [0, 2, 1, 3, 4];
    const mouse = (e: PointerEvent): void => {
      const inp = this.game.input;
      const now = e.type === 'pointerup' || e.type === 'pointercancel' ? e.buttons & ~(1 << BTN.indexOf(e.button)) : e.buttons;
      const went = now & ~mouseMask;
      const gone = mouseMask & ~now;
      mouseMask = now;
      for (let i = 0; i < 5; i++) if (gone & (1 << i)) inp.mouseUp(BTN[i]!,e.type==='pointerup');
      if (!went) return;
      e.preventDefault();
      c.setPointerCapture?.(e.pointerId);
      for (let i = 0; i < 5; i++) {
        if (!(went & (1 << i))) continue;
        const btn = BTN[i]!;
        // настройка управления ждёт кнопку — отдать ей любую
        if (inp.rebindCallback) {
          inp.mouseDown(btn);
          continue;
        }
        const menu = this.menuMode();
        if (menu || this.advanceMode()) {
          if (inp.queue.length) continue;
          const p = pos(e);
          const item = menu && btn === 0 ? hitTap(p.x + FRAME.il, p.y + FRAME.it) : undefined;
          // левая: пункт под курсором — выбрать; экран без пунктов и диалог — «дальше». Правая — «назад»
          if (item) for (const a of tapPlan(item, p.x + FRAME.il)) inp.queue.push(BIT[a], 0);
          else if (btn === 0 && (!menu || tapItems().length === 0)) inp.queue.push(BIT.confirm, 0);
          else if (btn === 2) inp.queue.push(BIT.back, 0);
          continue;
        }
        if (inp.mouseDown(btn)) this.active = false;
      }
    };
    const wheel = (e: WheelEvent): void => {
      e.preventDefault();
      // колесо листает меню
      const inp = this.game.input;
      if (!this.menuMode() || inp.queue.length || e.deltaY === 0) return;
      inp.queue.push(e.deltaY < 0 ? BIT.up : BIT.down, 0);
    };
    const down = (e: PointerEvent): void => {
      if (e.pointerType === 'mouse') return mouse(e);
      cancelledLightPointers.delete(e.pointerId);
      const p = pos(e);
      // меню: касание по пункту — перейти к нему и выбрать
      let item = this.menuMode() ? hitTap(p.x + FRAME.il, p.y + FRAME.it) : undefined;
      // видимый круг «назад» важнее вкладки, на угол которой он заходит
      if (item && hitButton(this.buttons(), p.x, p.y, 0)) item = undefined;
      if (item) {
        e.preventDefault();
        const inp = this.game.input;
        if (inp.queue.length === 0) for (const a of tapPlan(item, p.x + FRAME.il)) inp.queue.push(BIT[a], 0);
        this.active = true;
        inp.setDevice('touch');
        if (this.game.settings.vibrate) navigator.vibrate?.(8);
        return;
      }
      e.preventDefault();
      this.active = true;
      this.game.input.setDevice('touch');
      const hit = hitButton(this.buttons(), p.x, p.y, 6);
      // подпись «Поговорить», «Читать»…: короткое касание — действие, а если палец поехал — это обычный стик
      if (!hit && !this.menuMode() && !this.advanceMode() && hitPrompt(p.x, p.y)) this.promptTap = { id: e.pointerId, x: p.x, y: p.y, at: performance.now() };
      if (hit) {
        this.held.set(e.pointerId, hit);
        this.pressAt.set(hit.id, performance.now());
        if (this.game.settings.vibrate) navigator.vibrate?.(8);
      } else if (this.menuMode() || this.advanceMode()) {
        // мимо пунктов меню — ничего, чтобы случайно не выбрать; экран без пунктов и диалог — «дальше»
        if (tapItems().length === 0) this.held.set(e.pointerId, { id: 'tap', label: '', bits: BIT.confirm, x: p.x, y: p.y, r: 0, color: '' });
      } else if (p.x < VIEW_W * 0.45 && !this.stick) {
        this.stick = { id: e.pointerId, ox: p.x, oy: p.y, x: p.x, y: p.y };
      } else {
        // тап в пустое место справа — «выбор» в меню
        this.held.set(e.pointerId, { id: 'tap', label: '', bits: BIT.confirm, x: p.x, y: p.y, r: 0, color: '' });
      }
      c.setPointerCapture?.(e.pointerId);
      this.sync();
    };
    const move = (e: PointerEvent): void => {
      // вторая кнопка мыши при зажатой первой приходит как pointermove
      if (e.pointerType === 'mouse') return e.buttons !== mouseMask ? mouse(e) : undefined;
      const p = pos(e);
      if (this.stick && this.stick.id === e.pointerId) {
        this.stick.x = p.x;
        this.stick.y = p.y;
        // стик «едет» за пальцем, если ушёл далеко
        const dx = p.x - this.stick.ox;
        const dy = p.y - this.stick.oy;
        const d = Math.hypot(dx, dy);
        const max = 30 * touchScale(this.game.settings.touchSize);
        if (d > max) {
          this.stick.ox = p.x - (dx / d) * max;
          this.stick.oy = p.y - (dy / d) * max;
        }
      } else if (this.held.has(e.pointerId)) {
        // скольжение пальца между кнопками
        const hit = hitButton(this.buttons(), p.x, p.y, 4);
        const cur = this.held.get(e.pointerId)!;
        if(cur.id==='light'&&hit?.id!=='light'){
          cancelledLightPointers.add(e.pointerId);
          this.game.input.cancelLightGesture();
        }
        if (hit && hit.id !== cur.id && cur.id !== 'tap') {
          this.held.set(e.pointerId, hit);
          this.pressAt.set(hit.id, performance.now());
        }
      }
      this.sync();
    };
    const up = (e: PointerEvent): void => {
      if (e.pointerType === 'mouse') return mouse(e);
      if (this.stick?.id === e.pointerId) this.stick = null;
      const tap = this.promptTap;
      if (tap?.id === e.pointerId) {
        this.promptTap = null;
        const q = pos(e);
        const still = Math.hypot(q.x - tap.x, q.y - tap.y) < 7 && performance.now() - tap.at < 400;
        if (still && e.type === 'pointerup' && !this.menuMode() && this.game.input.queue.length === 0) {
          this.game.input.queue.push(BIT.up, 0);
          if (this.game.settings.vibrate) navigator.vibrate?.(8);
        }
      }
      const light=this.held.get(e.pointerId)?.id==='light';
      const cancelled=cancelledLightPointers.delete(e.pointerId);
      this.held.delete(e.pointerId);
      if(light){
        const p=pos(e),under=hitButton(this.buttons(),p.x,p.y,4);
        if(!cancelled&&e.type==='pointerup'&&under?.id==='light'){
          if(!this.isHeld('light'))this.game.input.noteLightRelease();
        }else this.game.input.cancelLightGesture();
      }
      this.sync();
    };
    c.addEventListener('pointerdown', down, { passive: false });
    c.addEventListener('pointermove', move);
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', up);
    c.addEventListener('lostpointercapture', e => {
      if(this.held.get(e.pointerId)?.id==='light'){
        cancelledLightPointers.add(e.pointerId);
        this.game.input.cancelLightGesture();
      }
    });
    c.addEventListener('wheel', wheel, { passive: false });
    // правая кнопка — рывок, а не меню браузера; боковые — не «назад по истории»
    c.addEventListener('contextmenu', (e) => e.preventDefault());
    const noNav = (e: MouseEvent): void => {
      if (e.button > 2) e.preventDefault();
    };
    c.addEventListener('mousedown', noNav);
    c.addEventListener('mouseup', noNav);
    c.addEventListener('auxclick', (e) => e.preventDefault());
    window.addEventListener('blur', () => {
      mouseMask = 0;
      this.game.input.releaseMouse();
    });
    window.addEventListener('keydown', () => {
      this.active = false;
    });
    this.game.overlay = (ctx) => this.render(ctx);
  }

  private sync(): void {
    let m = 0;
    for (const b of this.held.values()) m |= b.bits;
    // палец остался на стике, а сверху открылось меню: стик не листает пункты вместе с касаниями
    const s = this.menuMode() || this.advanceMode() ? null : this.stick;
    if (s) {
      const dx = s.x - s.ox;
      const dy = s.y - s.oy;
      const dead = 7;
      // сектора: «вверх/вниз» — только когда палец заметно ушёл по вертикали (иначе при беге
      // случайно срабатывали удар вверх и спрыгивание с настила), «влево/вправо» — не при чистой вертикали
      const ax = Math.abs(dx);
      const ay = Math.abs(dy);
      if (ax > dead && ax > ay * 0.45) m |= dx < 0 ? BIT.left : BIT.right;
      if (ay > dead * 1.6 && ay > ax * 0.6) m |= dy < 0 ? BIT.up : BIT.down;
    }
    const inp = this.game.input;
    inp.latchBits(m & ~inp.touchMask);
    inp.touchMask = m;
  }

  /** The floating stick may move far from home while the player is reading.
   * Reserve its actual base and thumb knob, not an invisible home position. */
  reserveStick(): void {
    if (this.menuMode() || this.advanceMode()) return;
    const { touchSize, touchOffsetX, touchOffsetY } = this.game.settings;
    const home = stickHome(touchSize, touchOffsetX, touchOffsetY);
    const s = this.stick;
    const x = s?.ox ?? home.x, y = s?.oy ?? home.y, r = home.r;
    reserve(x - r - 4, y - r - 4, r * 2 + 8, r * 2 + 8);
    if (s) {
      const kr = 11 * touchScale(touchSize) + 4;
      const kx = clamp(s.x, x - r, x + r), ky = clamp(s.y, y - r, y + r);
      reserve(kx - kr, ky - kr, kr * 2, kr * 2);
    }
  }

  private isHeld(id: string): boolean {
    for (const h of this.held.values()) if (h.id === id) return true;
    return false;
  }

  render(ctx: CanvasRenderingContext2D): void {
    if (!this.active || this.game.input.device !== 'touch') return;
    // заставка стража — кино: кнопки почти гаснут, чтобы не спорить с именем
    const intro = !!(this.game.scene as unknown as { bossIntro?: unknown }).bossIntro;
    const a0 = this.game.settings.touchOpacity * (intro ? 0.35 : 1);
    let a: number;
    const now = performance.now();
    ctx.save();
    ctx.translate(FRAME.il, FRAME.it);
    ctx.imageSmoothingEnabled = true;
    const menu = this.menuMode();
    for (const b of this.buttons()) {
      const pressed = this.isHeld(b.id);
      const cv = bakeButton(b, pressed);
      // под кнопкой враг, страж или житель — кнопка бледнеет, чтобы его было видно
      a = menu ? a0 : a0 * this.veilFor(b.id, b.x, b.y, b.r + 2, pressed);
      if (menu) {
        // в меню «‹» сидит на углу рамки — тёмная подложка отделяет кнопку от орнамента
        ctx.globalAlpha = 0.85;
        ctx.fillStyle = '#07040d';
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r + 3, 0, Math.PI * 2);
        ctx.fill();
      }
      const R = b.r + 3;
      // нажатая — ярче и чуть меньше, будто утоплена
      const k = pressed ? 0.94 : 1;
      ctx.globalAlpha = pressed ? Math.min(1, 0.45 + a) : Math.min(1, 0.2 + a * 1.1);
      ctx.drawImage(cv, b.x - R * k, b.y - R * k, R * 2 * k, R * 2 * k);
      // кольцо-отклик расходится от кнопки
      const since = now - (this.pressAt.get(b.id) ?? -1e9);
      if (since < 260) {
        const f = since / 260;
        ctx.globalAlpha = (1 - f) * 0.7 * Math.min(1, a + 0.4);
        ctx.strokeStyle = b.color;
        ctx.lineWidth = 1.5 * (1 - f) + 0.5;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r + 2 + f * 9, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (!INNER_LABEL.has(b.id) && ICONS[b.id] && b.id !== 'pause' && b.id !== 'map' && b.id !== 'back') {
        // ярлык мелкой кнопки — слева от неё
        ctx.globalAlpha = Math.min(1, 0.25 + a * 1.2);
        ctx.imageSmoothingEnabled = false;
        drawText(ctx, b.label, b.x - b.r - 3, b.y - 5, { align: 'right', color: b.color, shadow: '#05020a' });
        ctx.imageSmoothingEnabled = true;
      }
    }
    if (this.menuMode() || this.advanceMode()) {
      ctx.restore();
      return;
    }
    const { touchSize, touchOffsetX, touchOffsetY } = this.game.settings;
    const k = touchScale(touchSize);
    const s = this.stick;
    const home = stickHome(touchSize, touchOffsetX, touchOffsetY);
    const sx = s ? s.ox : home.x;
    const sy = s ? s.oy : home.y;
    const r = home.r;
    a = a0 * this.veilFor('stick', sx, sy, r + 2, !!s);
    const base = bakeStick(r, false);
    ctx.globalAlpha = Math.min(1, a * (s ? 1.4 : 0.7));
    ctx.drawImage(base, sx - r - 3, sy - r - 3, (r + 3) * 2, (r + 3) * 2);
    const kr = 11 * k;
    const knob = bakeStick(kr, true);
    const kx = s ? Math.max(sx - r, Math.min(sx + r, s.x)) : sx;
    const ky = s ? Math.max(sy - r, Math.min(sy + r, s.y)) : sy;
    // направление: подсвеченная дуга в сторону пальца
    if (s && Math.hypot(kx - sx, ky - sy) > 6) {
      const ang = Math.atan2(ky - sy, kx - sx);
      ctx.globalAlpha = Math.min(1, a * 1.6);
      ctx.strokeStyle = '#3fe0d0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, sy, r - 0.75, ang - 0.5, ang + 0.5);
      ctx.stroke();
    }
    ctx.globalAlpha = Math.min(1, a * (s ? 1.8 : 0.9));
    ctx.drawImage(knob, kx - kr - 3, ky - kr - 3, (kr + 3) * 2, (kr + 3) * 2);
    ctx.restore();
  }
}
