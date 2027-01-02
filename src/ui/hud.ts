import { phoneUI } from './phone-menu';
import {isAuthoredTugaiWhisper} from '../world/whisper-route';
import {isAuthoredFannGlass} from '../world/glass-route';
import {FANN_PIPE_ROOM} from '../world/fann-pipe';
import {FANN_SIPHON_ROOM} from '../world/fann-siphon';
import {pipeLinked} from '../story/expedition-fann-pipe-route';
/**
 * HUD: сердца, свет, монеты, таймеры, мини-карта, баннер зоны, подсказки, достижения, поручения.
 *
 * Раскладка считается раз в кадр (`hudLayout`) по сетке из layout.ts: у каждого элемента своё место,
 * плавающие карточки (баннер, победа, поручение) уступают HUD, тач-кнопкам и герою;
 * игровая подсказка живёт в нижней полосе, достижение — в верхней. Анимации идут по игровому времени
 * (`p.time`): на экране 120 Гц они не ускоряются, а на снимках с остановленным циклом — предсказуемы.
 */
import { expedition, atlas } from '../world/expedition-mode';
import { FANN_SUMP_ROOM, isAuthoredFannSump } from '../world/fann-sump';
import { FANN_BELLOWS_ROOM } from '../world/fann-bellows';
import { sumpAllows, sumpLinked } from '../story/expedition-fann-sump-route';
import { getRoom } from '../world/world';
import { FRAME, MOVE, TILE, SAFE_H as VIEW_H, SAFE_W as VIEW_W } from '../config';
import { charWidth, drawText, textWidth } from '../gfx/font';
import { fitBottomToast, fitTopToast, type BottomToastFit } from './toastfit';
import type { Play } from '../game/play';
import { formatTime } from '../game/completion';
import { breadLeft } from '../game/quests';
import { drawMinimap } from './minimap';
import { captionAlpha, captionMem, fadeStep } from './hudfade';
import { t as tr } from './i18n';
import { makeCanvas } from '../gfx/canvas';
import { bakeScale, crispText, HD } from '../gfx/hd';
import { drawGlow } from '../gfx/light';
import { drawCached } from './textcache';
import { clearZones, fpsSpot, overlap, reserve, hitZone, zoneAt } from './layout';
import { reserveTouch, touchShown } from './touch';
import { drawBossUi } from './bosscard';

// ───────────── общие украшения ─────────────

let bandCv: HTMLCanvasElement | null = null;
let bandK = 0;
/** Тёмная полоса под надписью: к краям экрана и по вертикали растворяется, а не обрывается. */
export function drawBand(ctx: CanvasRenderingContext2D, y: number, h: number, alpha: number, halfW = VIEW_W / 2, cx = VIEW_W / 2): void {
  const k = bakeScale();
  if (!bandCv || bandK !== k) {
    bandK = k;
    bandCv = makeCanvas(256 * k, 64 * k);
    const c = bandCv.getContext('2d')!;
    const g = c.createLinearGradient(0, 0, 256 * k, 0);
    g.addColorStop(0, 'rgba(5,2,10,0)');
    g.addColorStop(0.3, 'rgba(5,2,10,0.82)');
    g.addColorStop(0.7, 'rgba(5,2,10,0.82)');
    g.addColorStop(1, 'rgba(5,2,10,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 256 * k, 64 * k);
    const v = c.createLinearGradient(0, 0, 0, 64 * k);
    v.addColorStop(0, 'rgba(0,0,0,1)');
    v.addColorStop(0.22, 'rgba(0,0,0,0)');
    v.addColorStop(0.78, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(0,0,0,1)');
    c.globalCompositeOperation = 'destination-out';
    c.fillStyle = v;
    c.fillRect(0, 0, 256 * k, 64 * k);
  }
  const a0 = ctx.globalAlpha;
  ctx.globalAlpha = a0 * alpha;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(bandCv, cx - halfW, y, halfW * 2, h);
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = a0;
}

/** Орнамент-линия: расходится от центра (cx), ромб посередине, точки на концах. */
export function drawRule(ctx: CanvasRenderingContext2D, y: number, half: number, color: string, cx = VIEW_W / 2): void {
  if (half < 2) return;
  cx = Math.round(cx);
  ctx.fillStyle = color;
  const a0 = ctx.globalAlpha;
  ctx.fillRect(cx - half, y, half - 5, 1);
  ctx.fillRect(cx + 6, y, half - 5, 1);
  // ромб
  ctx.fillRect(cx, y - 2, 1, 5);
  ctx.fillRect(cx - 1, y - 1, 3, 3);
  ctx.fillRect(cx - 2, y, 5, 1);
  ctx.fillRect(cx - half - 3, y, 1, 1);
  ctx.fillRect(cx + half + 3, y, 1, 1);
  ctx.globalAlpha = a0 * 0.35;
  ctx.fillRect(cx - half * 1.3, y, half * 0.3 - 5, 1);
  ctx.fillRect(cx + half + 5, y, half * 0.3 - 5, 1);
  ctx.globalAlpha = a0;
}

/** Ромбик 5×5 (концы подсказки, маркеры). */
function diamond(ctx: CanvasRenderingContext2D, x: number, y: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(x, y - 2, 1, 5);
  ctx.fillRect(x - 1, y - 1, 3, 3);
  ctx.fillRect(x - 2, y, 5, 1);
}

// ───────────── значки ─────────────

/** Картинка из строк: символ → цвет, точка — пусто. */
function pix(rows: readonly string[], pal: Record<string, string>): HTMLCanvasElement {
  const w = rows[0]!.length;
  const c = makeCanvas(w, rows.length);
  const g = c.getContext('2d')!;
  rows.forEach((r, y) => {
    for (let x = 0; x < w; x++) {
      const col = pal[r[x]!];
      if (!col) continue;
      g.fillStyle = col;
      g.fillRect(x, y, 1, 1);
    }
  });
  return c;
}

const HEART = ['.ooo.ooo.', 'oWWrorrro', 'oWrrrrrro', 'orrrrrrdo', '.orrrrdo.', '..orrdo..', '...odo...', '....o....'];
const ORB = ['..ooo..', '.oLLlo.', 'oLWLllo', 'oLLlllo', 'olllldo', '.olldo.', '..ooo..'];
const COIN = ['..ooo..', '.oYYyo.', 'oYyyyyo', 'oyyoyho', 'oyyyyho', '.ohhho.', '..ooo..'];
const STAR = ['....o....', '...oYo...', 'oooyYyooo', 'oYYYYYyyo', '.oyYYyyo.', '..oyyyo..', '.oyyoyyo.', '.oyo.oyo.', '.oo...oo.'];
const BREAD = ['.ooooooo.', 'oHHhhhhho', 'ohbhhbhho', 'ohhhbhhbo', 'ohhhhhhdo', '.oddddddo', '..ooooooo'];
const SKULL = ['.ooooo.', 'oWWWWWo', 'oWoWoWo', 'oWWWWWo', '.oWWWo.', '.oWoWo.', '..ooo..'];

interface Icons {
  heart: HTMLCanvasElement;
  heartEmpty: HTMLCanvasElement;
  heartFlash: HTMLCanvasElement;
  orb: HTMLCanvasElement;
  orbEmpty: HTMLCanvasElement;
  coin: HTMLCanvasElement;
  star: HTMLCanvasElement;
  bread: HTMLCanvasElement;
  skull: HTMLCanvasElement;
}
let icons: Icons | null = null;
function getIcons(): Icons {
  if (icons) return icons;
  const o = '#14050c';
  icons = {
    heart: pix(HEART, { o, r: '#ff2a5a', W: '#ffd0dc', d: '#b3123e' }),
    heartEmpty: pix(HEART, { o, r: '#3a1a2a', W: '#54303f', d: '#2a1020' }),
    heartFlash: pix(HEART, { o: '#ffffff', r: '#ffffff', W: '#ffffff', d: '#ffffff' }),
    orb: pix(ORB, { o: '#1a0f04', L: '#ffd46b', l: '#ffb02a', W: '#ffffff', d: '#c26a10' }),
    orbEmpty: pix(ORB, { o: '#1a0f04', L: '#4a3a2a', l: '#3a2a1a', W: '#5a4a3a', d: '#2a1a10' }),
    coin: pix(COIN, { o: '#1a1006', Y: '#fff3b0', y: '#e8b43a', h: '#9a6a1a' }),
    star: pix(STAR, { o: '#2a1404', Y: '#fff3b0', y: '#ffc84a' }),
    bread: pix(BREAD, { o: '#2a1406', H: '#ffd890', h: '#e8a850', b: '#a8682a', d: '#b8702a' }),
    skull: pix(SKULL, { o: '#1a0408', W: '#ff6a7a' }),
  };
  return icons;
}

let plateCv: HTMLCanvasElement | null = null;
/** Мягкое тёмное пятно под блоком здоровья: читается и на ярком небе Ашта, но не выглядит коробкой. */
function statusPlate(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  if (!plateCv) {
    plateCv = makeCanvas(96, 48);
    const c = plateCv.getContext('2d')!;
    const g = c.createRadialGradient(0, 0, 4, 0, 0, 96);
    g.addColorStop(0, 'rgba(6,3,12,0.62)');
    g.addColorStop(0.55, 'rgba(6,3,12,0.4)');
    g.addColorStop(1, 'rgba(6,3,12,0)');
    c.setTransform(1, 0, 0, 0.5, 0, 0);
    c.fillStyle = g;
    c.fillRect(0, 0, 96, 96);
  }
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(plateCv, 0, 0, w, h);
  ctx.imageSmoothingEnabled = false;
}

const ease = (k: number): number => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3);
const clamp01 = (k: number): number => Math.min(1, Math.max(0, k));

// ───────────── раскладка ─────────────

const ACH = '★ Достижение: ';

/** Всё, что HUD знает о кадре: места элементов и состояние уведомлений. */
const L = {
  sc: 1,
  touch: false,
  /** Блок здоровья (в немасштабированных координатах). */
  statusW: 0,
  statusH: 0,
  rowAir: 0,
  rowHard: 0,
  rowBread: 0,
  mapOn: false,
  mapX: 0,
  mapY: 6,
  timerOn: false,
  timerX: 0,
  timerY: 0,
  bossBarY: 0,
  bossTop: false,
  /** Полоса уведомлений. */
  laneL: 0,
  laneR: 0,
  laneTop: 12,
  below: 58,
  hint: null as BottomToastFit | null,
  /** Телефон: подсказка наверху и позади героя (её рисует Play, а не HUD). */
  hintBehind: false,
  achX: 0,
  achY: 0,
  achW: 0,
  bannerY: 44,
  victoryY: 92,
  questY: VIEW_H - 62,
  /** Герой на экране. */
  hx: 0,
  hy: 0,
  hw: 0,
  hh: 0,
  /** Подпись комнаты под мини-картой. */
  capText: '',
  capX: 0,
  capY: 0,
  capA: 0,
};

/** Блоки, уходящие в полупрозрачность, когда под ними герой. */
const fade = { save: null as object | null, at: 0, status: 1, map: 1 };
const caption = captionMem();

/** Подсказка: последняя из `p.toast` (не достижение); после ухода тоста гаснет сама. */
const hint = { src: null as object | null, text: '', icon: '' as HintIcon, color: '', alpha: 0, t: 0, keep: false, dim: 1 };
/** Очередь достижений: по одному, каждое ~3,5 секунды. */
const ach = { src: null as object | null, queue: [] as string[], cur: '', start: 0, dim: 1 };
const ACH_T = 210;
/** Чьи это уведомления: сохранение игры, для которой они копились. */
let notesOf: object | null = null;

let frame = 0;
let fresh = false;
/** Номер кадра HUD (для подписей в мире). */
export function hudFrame(): number {
  return frame;
}

/** Плавное затухание HUD под диалогом — по настоящему времени: мир в это время стоит. */
const quiet = { k: 1, last: 0 };

function heroBox(p: Play): void {
  const pl = p.player;
  // HUD живёт в кадре без вырезов экрана: герой пересчитывается в его координаты
  L.hx = Math.round((pl.x - p.cam.x) * p.cam.zoom) - 6 - FRAME.il;
  L.hy = Math.round((pl.y - p.cam.y) * p.cam.zoom) - 12 - FRAME.it;
  L.hw = pl.body.w + 12;
  L.hh = pl.body.h + 16;
}
const onHero = (x: number, y: number, w: number, h: number): boolean => overlap(x, y, w, h, L.hx, L.hy, L.hw, L.hh);

/** Первое место из кандидатов, где прямоугольник не задевает занятые зоны и героя. */
function pickY(x: number, w: number, h: number, cands: readonly number[]): number {
  for (const y of cands) if (y >= 2 && y + h <= VIEW_H - 2 && hitZone(x, y, w, h) < 0 && !onHero(x, y, w, h)) return y;
  for (const y of cands) if (y >= 2 && y + h <= VIEW_H - 2 && hitZone(x, y, w, h) < 0) return y;
  return cands[0]!;
}

/** Посчитать раскладку кадра (один раз; подписи в мире зовут это раньше самого HUD). */
export function hudLayout(p: Play): void {
  if (fresh) return;
  fresh = true;
  frame++;
  clearZones();
  const s = p.save;
  const st = p.game.settings;
  // размер интерфейса округляется до целого числа настоящих пикселей на пиксель значка — иначе 1,25 даёт рваные сердца
  const mobile = phoneUI();
  const desired = st.uiScale * (mobile ? 1.35 : 1);
  const sc = (L.sc = mobile && HD.s < 2 ? desired : desired === 1 ? 1 : Math.max(1,Math.round(desired * HD.s)) / HD.s);
  L.touch = touchShown();
  heroBox(p);

  // блок здоровья: сердца, свет, монеты и строки под ними
  let row = 40;
  const oxygenActive = p.player.swimming || p.player.air < MOVE.airMax;
  // Preserve the original lake HUD; the new genuinely authored wet mine
  // uses the same oxygen meter, including its dry recovery countdown.
  const mineAir = expedition && !atlas && !p.rush && oxygenActive && sumpAllows(s) && !!p.def &&
    (isAuthoredFannSump(p.def) || (p.def.id === FANN_BELLOWS_ROOM && sumpLinked(getRoom(FANN_SUMP_ROOM), p.def)) ||
      (p.def.id===FANN_PIPE_ROOM&&pipeLinked(p.def,getRoom(FANN_SIPHON_ROOM),'siphon')) ||
      (p.def.id===FANN_SIPHON_ROOM&&p.player.cx>=12*TILE&&p.player.cx<=27*TILE&&p.player.cy>=11*TILE&&
        pipeLinked(getRoom(FANN_PIPE_ROOM),p.def,'siphon')));
  const glassAir=expedition&&!atlas&&!p.rush&&oxygenActive&&p.save.abilities.includes('swim')&&!!p.def&&isAuthoredFannGlass(p.def);
  const whisperAir=expedition&&!atlas&&!p.rush&&oxygenActive&&Array.isArray(p.save.abilities)&&p.save.abilities.includes('swim')&&!!p.def&&isAuthoredTugaiWhisper(p.def);
  L.rowAir = (expedition && p.def?.zone === 'lake' && p.has('swim') && oxygenActive) || mineAir || glassAir || whisperAir ? row : 0;
  if (L.rowAir) row += 11;
  L.rowHard = p.permadeath ? row : 0;
  if (p.permadeath) row += 11;
  L.rowBread = breadLeft(s) > 0 ? row : 0;
  if (L.rowBread) row += 11;
  L.statusW = Math.max(p.maxHearts * 10, s.lightMax * 9, L.rowAir ? 62 : 40) + 8;
  L.statusH = row;
  reserve(0, 0, (L.statusW + 4) * sc, (L.statusH + 2) * sc);

  // мини-карта, секундомер
  L.mapOn = st.minimap && !p.bossActive && !p.rush;
  L.mapX = VIEW_W - 78 - (L.touch ? (phoneUI() ? 40 : 32) : 6);
  if (L.mapOn) reserve(L.mapX - 2, L.mapY - 2, 82, 48);
  L.timerOn = st.speedrunTimer || !!p.rush;
  L.timerX = L.mapOn ? L.mapX + 78 : VIEW_W - (L.touch ? (phoneUI() ? 40 : 32) : 8);
  L.timerY = L.mapOn ? 52 : 8;
  if (L.timerOn) reserve(L.timerX - 64, L.timerY - 1, 66, 12);
  // счётчик FPS: на таче внизу справа кнопки — он уходит вниз по центру
  const fpsX = L.touch ? VIEW_W / 2 : VIEW_W - 4;
  const fpsY = VIEW_H - 12;
  // счётчик рисует Game в координатах всего кадра
  fpsSpot.x = fpsX + FRAME.il;
  fpsSpot.y = fpsY + FRAME.it;
  fpsSpot.align = L.touch ? 'center' : 'right';
  if (st.showFps) reserve(fpsX - (L.touch ? 45 : 90), fpsY - 1, 90, 12);

  // полоса стража: на таче — наверху, внизу её закрыли бы кнопки
  const boss = p.bossActive as unknown as BossLike | null;
  const bossBar = !!boss && boss.awake && boss.introT <= 0 && !p.bossIntro && p.rules.bossBar;
  L.bossTop = L.touch;
  L.bossBarY = L.bossTop ? 20 : VIEW_H - 18;
  // полоса стража с именем сверху и камнями фаз снизу
  if (bossBar) reserve(VIEW_W / 2 - 114, L.bossBarY - 22, 228, 38);

  // верхняя полоса уведомлений: между блоком здоровья и мини-картой
  L.laneL = Math.round((L.statusW + 4) * sc) + 4;
  L.laneR = (L.mapOn ? L.mapX - 2 : L.timerOn ? L.timerX - 66 : L.touch ? VIEW_W - (phoneUI() ? 38 : 30) : VIEW_W - 4) - 6;
  L.laneTop = bossBar && L.bossTop ? 42 : 12;
  L.below = Math.max(Math.round((L.statusH + 2) * sc), L.mapOn ? 52 : 0, L.timerOn ? L.timerY + 12 : 0, L.laneTop) + 8;
  updateNotes(p);
  const detailedHint = hint.alpha > 0 && !p.bossIntro && !p.modal;
  if (L.touch) reserveTouch(detailedHint);
  let laneBottom = 0;
  if (ach.cur && !p.bossIntro) {
    L.achW = Math.max(textWidth(ach.cur), textWidth('Достижение')) + 34;
    // под полосой стража наверху (телефон) — с зазором от камней фаз, а не вплотную
    const top = bossBar && L.bossTop ? L.laneTop + 4 : L.laneTop - 6;
    const fits = L.laneR - L.laneL >= L.achW;
    L.achX = Math.round(fits ? Math.max(L.laneL, Math.min(L.laneR - L.achW, VIEW_W / 2 - L.achW / 2)) : VIEW_W / 2 - L.achW / 2);
    L.achY = fits ? top : L.below;
    reserve(L.achX, L.achY, L.achW, 26);
    laneBottom = L.achY + 26;
  }

  L.hint = null;
  if (detailedHint) {
    const scale = mobile ? crispText(Math.max(1, Math.min(1.5, st.uiScale))) : 1;
    L.hintBehind = mobile;
    const f = (mobile ? fitTopToast(hint.text, scale, L.laneL, L.laneR, L.laneTop, L.below, (x, y, w, h) => {
      const i = hitZone(x, y, w, h);
      return i < 0 ? null : zoneAt(i).y + zoneAt(i).h;
    }) : null) ?? fitBottomToast(hint.text, scale, (x, y, w, h) => {
      const i = hitZone(x, y, w, h);
      return i < 0 ? null : zoneAt(i).y;
    });
    L.hint = f;
    if (f) reserve(f.x - 4, f.y - 4, f.w + 8, f.h + 8);
  }

  placeCaption(p);

  // Keep legacy conservative touch-cluster reservations for world labels and
  // other floating cards; only the lesson strip uses individual controls.
  if (L.touch && detailedHint) reserveTouch();

  // баннер зоны: под полосой уведомлений и не на герое
  if (p.banner && !p.bossIntro) {
    const w = textWidth(p.banner.title, 2) + 60;
    const x = VIEW_W / 2 - w / 2;
    const y0 = Math.max(44, laneBottom - 6);
    L.bannerY = pickY(x, w, 50, [y0 + 8, y0 + 56, VIEW_H - 120]) - 8;
    reserve(x, L.bannerY + 8, w, 50);
  }
  // карточка победы
  if (p.victory && p.victory.t >= 20) {
    const x = VIEW_W / 2 - 110;
    const y0 = Math.max(92, laneBottom + 16);
    L.victoryY = pickY(x, 220, 58, [y0 - 12, y0 + 48, 40]) + 12;
    reserve(x, L.victoryY - 12, 220, 58);
  }
  // карточка поручения: внизу по центру, а если там герой или кнопки — выше или под уведомлениями
  if (p.questNote && !p.bossIntro && !p.bossActive) {
    const n = p.questNote;
    const w = Math.max(textWidth(n.name) + 12, textWidth(n.head)) + 40;
    const x = VIEW_W / 2 - w / 2;
    L.questY = pickY(x, w, 34, [VIEW_H - 70, VIEW_H - 104, Math.max(laneBottom + 4, 60)]) + 8;
    reserve(x, L.questY - 8, w, 34);
  }
}

/**
 * Подпись «где я» после перехода в другую комнату той же зоны. Только текущая комната — тайны не выдаются.
 * Места ей нет (герой, уведомление, кнопки) — её просто нет: это украшение, а не сообщение.
 */
function placeCaption(p: Play): void {
  L.capA = 0;
  const def = p.def;
  if (!def) return;
  const a = captionAlpha(caption, p.save, def.id, def.zone, p.time);
  if (a <= 0 || !def.name || !L.mapOn || p.rush || p.banner || p.bossIntro) return;
  const text = tr(def.name);
  const w = textWidth(text) + 10;
  const x = L.mapX + 78 - w;
  // секундомер занимает первую строку под картой
  const y = L.timerOn ? L.timerY + 13 : L.mapY + 47;
  if (hitZone(x, y, w, 13) >= 0 || onHero(x, y, w, 13)) return;
  L.capText = text;
  L.capX = x;
  L.capY = y;
  L.capA = a;
  reserve(x, y, w, 13);
}

function drawCaption(ctx: CanvasRenderingContext2D, A: number): void {
  if (L.capA <= 0) return;
  ctx.globalAlpha = A * L.capA;
  const w = L.mapX + 78 - L.capX;
  drawBand(ctx, L.capY - 1, 15, 0.8, w / 2 + 10, L.capX + w / 2);
  drawCached(ctx, L.capText, L.mapX + 74, L.capY, { align: 'right', color: '#e8d6a8', outline: '#05020a' });
  diamond(ctx, L.mapX + 77, L.capY + 6, '#d8a84a');
  ctx.globalAlpha = A;
}

/** Плавно убрать блоки, под которыми оказался герой. Здоровье не прячется, когда оно важно. */
function updateFade(p: Play): void {
  const ticks = fade.save === p.save ? p.time - fade.at : -1;
  fade.save = p.save;
  fade.at = p.time;
  const important = p.hp === 1 || p.time - mem.popAt < 90 || p.time - mem.growAt < 90 ||
    (!!L.rowAir && p.player.air <= MOVE.airMax * 0.3);
  const sc = L.sc;
  fade.status = important ? 1 : fadeStep(fade.status, onHero(0, 0, L.statusW * sc, L.statusH * sc), ticks);
  fade.map = fadeStep(fade.map, L.mapOn && onHero(L.mapX, L.mapY, 78, 44), ticks);
}

function updateNotes(p: Play): void {
  // началась другая игра: её время идёт с нуля, и карточка прошлой игры «висела» бы невидимой,
  // не пуская следующие. Подсказку и очередь достижений прошлой игры с собой не берём
  if (notesOf !== p.save || p.time < ach.start) {
    notesOf = p.save;
    ach.src = null;
    ach.queue.length = 0;
    ach.cur = '';
    ach.start = 0;
    hint.src = null;
    hint.alpha = 0;
  }
  const t = p.toast;
  const isAch = !!t && t.text.startsWith(ACH);
  if (t && t !== (isAch ? ach.src : hint.src)) {
    if (isAch) {
      ach.src = t;
      const name = t.text.slice(ACH.length);
      if (ach.cur !== name && !ach.queue.includes(name)) ach.queue.push(name);
    } else {
      hint.src = t;
      // тот же текст ещё на экране (повтор каждый кадр, «Нужен воздух!») — без мигания
      hint.keep = hint.text === t.text && hint.alpha > 0.5;
      if (hint.text !== t.text) {
        hint.text = t.text;
        hint.icon = hintIcon(t.text);
      }
      hint.color = t.color;
    }
  }
  if (t && !isAch && t === hint.src) {
    hint.t = hint.keep ? 99 : t.t;
    hint.alpha = clamp01(t.t < 10 && !hint.keep ? t.t / 10 : t.t > 150 ? (180 - t.t) / 30 : 1);
  } else if (hint.alpha > 0) hint.alpha = expedition && !t ? 0 : Math.max(0, hint.alpha - 0.1);
  // достижение: по одному, своим таймером
  if (ach.cur && p.time - ach.start > ACH_T) ach.cur = '';
  if (!ach.cur && ach.queue.length && !p.bossIntro) {
    ach.cur = ach.queue.shift()!;
    ach.start = p.time;
  }
}

// ───────────── память для анимаций ─────────────

const mem = {
  save: null as object | null,
  hp: -1,
  maxHp: 0,
  popI: -1,
  popAt: -999,
  gain: false,
  growAt: -999,
  light: 0,
  lightAt: -999,
  coins: 0,
  shown: 0,
  gainSum: 0,
  gainAt: -999,
  lossAt: -999,
  tick: -1,
};

function track(p: Play): void {
  const s = p.save;
  if (mem.save !== s) {
    mem.save = s;
    mem.hp = p.hp;
    mem.maxHp = p.maxHearts;
    mem.coins = mem.shown = s.coins;
    mem.light = p.light;
    mem.popAt = mem.gainAt = mem.lossAt = mem.lightAt = mem.growAt = -999;
  }
  // сердец стало больше или меньше: нашёл новое, надел или снял зерно граната
  const hearts = p.maxHearts;
  if (hearts > mem.maxHp) mem.growAt = p.time;
  if (hearts !== mem.maxHp) {
    mem.maxHp = hearts;
    mem.hp = Math.min(mem.hp, p.hp);
  }
  if (p.hp !== mem.hp) {
    mem.gain = p.hp > mem.hp;
    mem.popI = mem.gain ? p.hp - 1 : p.hp;
    mem.popAt = p.time;
    mem.hp = p.hp;
  }
  if (p.light > mem.light + 0.001) mem.lightAt = p.time;
  mem.light = p.light;
  if (s.coins !== mem.coins) {
    if (s.coins > mem.coins) {
      mem.gainSum = p.time - mem.gainAt < 60 ? mem.gainSum + (s.coins - mem.coins) : s.coins - mem.coins;
      mem.gainAt = p.time;
    } else mem.lossAt = p.time;
    mem.coins = s.coins;
  }
  // счётчик монет докручивается, а не прыгает — по шагу на игровой кадр
  if (mem.tick !== p.time) {
    const steps = mem.tick < 0 ? 1 : Math.max(0, Math.min(4, p.time - mem.tick));
    mem.tick = p.time;
    for (let i = 0; i < steps && mem.shown !== s.coins; i++) {
      const d = s.coins - mem.shown;
      mem.shown += Math.sign(d) * Math.max(1, Math.ceil(Math.abs(d) * 0.12));
    }
  }
}

// ───────────── рисование ─────────────

export function drawHud(ctx: CanvasRenderingContext2D, p: Play): void {
  // HUD — в кадре без вырезов экрана (чёлка, скруглённые углы)
  ctx.save();
  ctx.translate(FRAME.il, FRAME.it);
  drawHudSafe(ctx, p);
  ctx.restore();
}

function drawHudSafe(ctx: CanvasRenderingContext2D, p: Play): void {
  hudLayout(p);
  fresh = false;
  // под диалогом HUD тихо уходит, после — возвращается
  const now = performance.now();
  const dt = quiet.last ? Math.min(100, now - quiet.last) : 16;
  quiet.last = now;
  const target = p.modal?.quietHud ? 0 : 1;
  quiet.k += Math.sign(target - quiet.k) * Math.min(Math.abs(target - quiet.k), dt / 160);
  if (quiet.k <= 0.01) return;
  const A = quiet.k;
  track(p);
  // заставка стража — кино: блок здоровья и карта уходят вместе с появлением чёрных полос
  const bi = p.bossIntro;
  const S = A * (bi ? 1 - clamp01(bi.t < 20 ? bi.t / 20 : (150 - bi.t) / 20) : 1);
  updateFade(p);
  if (S > 0.01) {
    ctx.globalAlpha = S * fade.status;
    drawStatus(ctx, p, S * fade.status);
  }
  if (L.mapOn && S > 0.01) {
    ctx.globalAlpha = S * fade.map;
    drawMinimap(ctx, p, L.mapX, L.mapY);
  }
  ctx.globalAlpha = S;
  if (L.timerOn) {
    const f = p.save.time;
    const cs = Math.floor(((f % 60) / 60) * 100);
    // секундомер меняется каждый кадр — мимо кэша строк
    drawText(ctx, `${formatTime(f)}.${String(cs).padStart(2, '0')}`, L.timerX, L.timerY, { align: 'right', color: '#9aff9a', outline: '#05020a' });
  }
  ctx.globalAlpha = A;
  drawCaption(ctx, A);
  drawBanner(ctx, p, A);
  drawBossUi(ctx, p, { barY: L.bossBarY, victoryY: L.victoryY, lift: L.touch ? 44 : 0 });
  ctx.globalAlpha = A;
  drawQuest(ctx, p, A);
  if (!L.hintBehind) drawHint(ctx, A);
  drawAchievement(ctx, p, A);
  ctx.globalAlpha = 1;
}

function drawStatus(ctx: CanvasRenderingContext2D, p: Play, A: number): void {
  const s = p.save;
  const sc = L.sc;
  const ic = getIcons();
  if (sc !== 1) {
    ctx.save();
    ctx.scale(sc, sc);
  }
  statusPlate(ctx, L.statusW + 30, L.statusH + 18);
  // сердца: потерянное раскалывается, вернувшееся подпрыгивает, последнее бьётся
  const low = p.hp === 1 && s.maxHp > 1;
  const popK = 1 - (p.time - mem.popAt) / 26;
  const growK = 1 - (p.time - mem.growAt) / 60;
  const hearts = p.maxHearts;
  for (let i = 0; i < hearts; i++) {
    const full = p.hp >= i + 1;
    const hx = 7 + i * 10;
    let hy = 6;
    const pop = popK > 0 && i === mem.popI ? popK : 0;
    if (pop > 0 && mem.gain) hy -= Math.round(Math.sin(pop * Math.PI) * 3);
    const beat = low && i === 0 ? Math.max(0, 1 - (p.time % 72) / 10) : 0;
    if (beat > 0) {
      // удар сердца: на миг крупнее
      const k = 1 + beat * 0.3;
      ctx.drawImage(ic.heart, hx + 4.5 - 4.5 * k, hy + 4 - 4 * k, 9 * k, 8 * k);
    } else ctx.drawImage(full ? ic.heart : ic.heartEmpty, hx, hy);
    if (pop > 0 && !mem.gain) {
      // осколки: половинки разлетаются и падают
      const f = 1 - pop;
      const dx = Math.round(f * 4);
      const dy = Math.round(f * f * 10 - f * 3);
      ctx.globalAlpha = A * pop;
      ctx.drawImage(ic.heart, 0, 0, 5, 8, hx - dx, hy + dy, 5, 8);
      ctx.drawImage(ic.heart, 4, 0, 5, 8, hx + 4 + dx, hy + dy + 1, 5, 8);
      ctx.globalAlpha = A;
    }
    if (pop > 0 || (growK > 0 && i === hearts - 1)) {
      const k = Math.max(pop, growK);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = A * k;
      if (mem.gain || growK > 0) ctx.drawImage(ic.heartFlash, hx, hy);
      drawGlow(ctx, mem.gain || growK > 0 ? '#ffd0e0' : '#ff3d6b', hx + 4.5, hy + 4, 6 + (1 - k) * (mem.gain ? 6 : 12));
      ctx.globalAlpha = A;
      ctx.globalCompositeOperation = 'source-over';
    }
  }
  // свет: шарики наполняются снизу, полный заряд мягко светится
  const lightK = clamp01(1 - (p.time - mem.lightAt) / 16);
  for (let i = 0; i < s.lightMax; i++) {
    const v = p.light - i;
    const ox = 7 + i * 9;
    const oy = 18;
    if (v >= 1) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = A * (0.3 + 0.08 * Math.sin(p.time * 0.08 + i) + lightK * 0.45);
      drawGlow(ctx, '#ffc24a', ox + 3.5, oy + 3.5, 7);
      ctx.globalAlpha = A;
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.drawImage(v >= 1 ? ic.orb : ic.orbEmpty, ox, oy);
    if (v > 0 && v < 1) {
      // уровень: строки снизу вверх (внутри шарика — пять строк)
      const rows = Math.max(1, Math.round(v * 5));
      ctx.drawImage(ic.orb, 0, 6 - rows, 7, rows, ox, oy + 6 - rows, 7, rows);
      ctx.globalAlpha = A * 0.5;
      ctx.fillStyle = '#fff0c0';
      ctx.fillRect(ox + 2, oy + 6 - rows, 3, 1);
      ctx.globalAlpha = A;
    }
  }
  // монеты: счётчик докручивается, сверху всплывает «+N», потеря мигает красным (в бою со стражами монет нет)
  if (!p.rush) {
    const coinY = 29;
    ctx.drawImage(ic.coin, 7, coinY);
    const lost = p.time - mem.lossAt < 40 && Math.floor((p.time - mem.lossAt) / 5) % 2 === 0;
    const rolling = mem.shown !== s.coins;
    const cw = drawCached(ctx, String(mem.shown), 17, coinY - 2, { color: lost ? '#ff5a6a' : rolling ? '#fff6d0' : '#ffe9a8', outline: '#05020a' });
    const ga = p.time - mem.gainAt;
    if (ga < 70 && mem.gainSum > 0) {
      ctx.globalAlpha = A * clamp01((70 - ga) / 25);
      drawCached(ctx, `+${mem.gainSum}`, 21 + cw, coinY - 2 - Math.round(ease(ga / 30) * 3), { color: '#fff3b0', outline: '#05020a' });
      ctx.globalAlpha = A;
    }
    if (rolling && p.time % 6 < 3) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = A * 0.6;
      drawGlow(ctx, '#ffd46b', 10.5, coinY + 3.5, 6);
      ctx.globalAlpha = A;
      ctx.globalCompositeOperation = 'source-over';
    }
  }
  if (L.rowAir) {
    const air = p.player.air / MOVE.airMax;
    const color = air > 0.3 ? '#58e4fc' : air > 0.15 ? '#ffbc51' : '#ff4867';
    for (let i = 0; i < 10; i++) {
      const x = 7 + i * 6, y = L.rowAir;
      const full = i < air * 10;
      ctx.fillStyle = full ? color : '#39516a';
      ctx.fillRect(x + 1, y, 3, 5);
      ctx.fillRect(x, y + 1, 5, 3);
      ctx.fillStyle = full ? '#fbffff' : '#101226';
      ctx.fillRect(x + 1, y + 1, full ? 2 : 3, full ? 1 : 3);
    }
  }
  // хардкор: жизнь одна
  if (L.rowHard) {
    ctx.drawImage(ic.skull, 7, L.rowHard);
    drawCached(ctx, 'одна жизнь', 17, L.rowHard - 2, { color: '#ff5a6a', outline: '#05020a' });
  }
  // горячие лепёшки: сколько ещё нести
  if (L.rowBread) {
    const sec = Math.ceil(breadLeft(s) / 60);
    const hurry = sec <= 20;
    const blink = hurry && Math.floor(s.time / 15) % 2 === 0;
    const by = L.rowBread + (hurry ? Math.round(Math.sin(p.time * 0.5)) : 0);
    ctx.drawImage(ic.bread, 6, by);
    drawCached(ctx, `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`, 18, L.rowBread - 2, { color: blink ? '#ff5a3a' : '#ffb05a', outline: '#05020a' });
  }
  if (sc !== 1) ctx.restore();
}

/** Баннер зоны: полоса растворяется к краям, орнамент расходится от центра, название всплывает. */
function drawBanner(ctx: CanvasRenderingContext2D, p: Play, A: number): void {
  if (!p.banner || p.bossIntro) return;
  const t = p.banner.t;
  const a = clamp01(t < 30 ? t / 30 : t > 200 ? (240 - t) / 40 : 1);
  const y = L.bannerY;
  const acc = p.zone.accent;
  const title = p.banner.title;
  ctx.globalAlpha = A * a;
  const w = textWidth(title, 2);
  // нити расходятся от центра на входе и сходятся обратно на выходе
  const open = ease(t / 45) * (t > 200 ? ease((240 - t) / 40) : 1);
  const half = (w / 2 + 26) * open;
  drawBand(ctx, y, 64, 0.9, Math.min(VIEW_W / 2, w / 2 + 110));
  drawRule(ctx, y + 11, half, acc);
  drawRule(ctx, y + 53, half, acc);
  // бусины-кайма вдоль нитей
  ctx.globalAlpha = A * a * 0.45;
  ctx.fillStyle = acc;
  for (let d = 12; d < half - 6; d += 7) {
    ctx.fillRect(VIEW_W / 2 - d, y + 8, 1, 1);
    ctx.fillRect(VIEW_W / 2 + d, y + 8, 1, 1);
    ctx.fillRect(VIEW_W / 2 - d, y + 56, 1, 1);
    ctx.fillRect(VIEW_W / 2 + d, y + 56, 1, 1);
  }
  ctx.globalAlpha = A * a;
  rosette(ctx, VIEW_W / 2, y + 11, acc);
  rosette(ctx, VIEW_W / 2, y + 53, acc);
  // название проявляется по буквам, каждая чуть всплывает
  const x0 = Math.round(VIEW_W / 2 - w / 2);
  const ty = y + 18;
  const n = title.length;
  const done = t > 12 + n * 2 + 14;
  if (done) drawCached(ctx, title, VIEW_W / 2, ty, { align: 'center', scale: 2, color: '#f4ecd8', outline: '#05020a' });
  else {
    let cx = x0;
    for (let i = 0; i < n; i++) {
      const ch = title[i]!;
      const k = clamp01((t - 6 - i * 2) / 14);
      if (k > 0 && ch !== ' ') {
        ctx.globalAlpha = A * a * k;
        drawCached(ctx, ch, cx, ty + Math.round((1 - ease(k)) * 6), { scale: 2, color: '#f4ecd8', outline: '#05020a' });
      }
      cx += charWidth(ch) * 2;
    }
    ctx.globalAlpha = A * a;
  }
  // блик пробегает по названию
  if (t > 46 && t < 86) {
    const gx = x0 - 16 + ((t - 46) / 40) * (w + 32);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(gx, ty - 2);
    ctx.lineTo(gx + 12, ty - 2);
    ctx.lineTo(gx + 6, ty + 24);
    ctx.lineTo(gx - 6, ty + 24);
    ctx.closePath();
    ctx.clip();
    ctx.globalAlpha = A * a * 0.85;
    drawCached(ctx, title, VIEW_W / 2, ty, { align: 'center', scale: 2, color: '#ffffff', shadow: null });
    ctx.restore();
  }
  ctx.globalAlpha = A * a * ease((t - 20) / 30);
  drawCached(ctx, p.banner.sub, VIEW_W / 2, y + 40 + Math.round((1 - ease((t - 20) / 30)) * 3), { align: 'center', color: acc });
  ctx.globalAlpha = A;
}

const ROSETTE = ['...g...', '..gag..', '.gaRag.', 'gaRWRag', '.gaRag.', '..gag..', '...g...'];
/** Розетка-медальон 7×7 в центре нити баннера. */
function rosette(ctx: CanvasRenderingContext2D, cx: number, cy: number, accent: string): void {
  const x0 = Math.round(cx) - 3;
  const y0 = Math.round(cy) - 3;
  for (let y = 0; y < 7; y++)
    for (let x = 0; x < 7; x++) {
      const c = ROSETTE[y]![x]!;
      if (c === '.') continue;
      ctx.fillStyle = c === 'g' ? '#ffd46b' : c === 'a' ? accent : c === 'R' ? '#b8283a' : '#fff0c0';
      ctx.fillRect(x0 + x, y0 + y, 1, 1);
    }
}

/** Карточка поручения. */
function drawQuest(ctx: CanvasRenderingContext2D, p: Play, A: number): void {
  if (!p.questNote || p.bossIntro || p.bossActive) return;
  const n = p.questNote;
  const a = clamp01(n.t < 14 ? n.t / 14 : n.t > 180 ? (210 - n.t) / 30 : 1);
  ctx.globalAlpha = A * a;
  const w = Math.max(textWidth(n.name), textWidth(n.head));
  const y = L.questY;
  const slide = Math.round((1 - ease(n.t / 16)) * 6);
  drawBand(ctx, y - 12 + slide, 48, 0.92, w / 2 + 70);
  drawRule(ctx, y - 3 + slide, (w / 2 + 18) * ease(n.t / 30), n.color);
  rosette(ctx, VIEW_W / 2, y - 3 + slide, n.color);
  drawCached(ctx, n.head, VIEW_W / 2, y + 3 + slide, { align: 'center', color: n.color });
  drawCached(ctx, `«${n.name}»`, VIEW_W / 2, y + 15 + slide, { align: 'center', color: '#f4ecd8', outline: '#05020a' });
  ctx.globalAlpha = A;
}

type HintIcon = '' | 'heart' | 'bread' | 'coin' | 'orb' | 'star';
/** О чём подсказка: сердце, лепёшки, монеты, свет, находка — тот же значок, что в блоке здоровья. Считается раз на текст. */
function hintIcon(text: string): HintIcon {
  const s = text.toLowerCase();
  if (s.includes('сердц') || s.includes('здоров')) return 'heart';
  if (s.includes('лепёш')) return 'bread';
  if (s.includes('монет')) return 'coin';
  if (s.includes('свет')) return 'orb';
  if (s.includes('тайник') || s.includes('рекорд')) return 'star';
  return '';
}

const hintBox = { x: 0, y: 0, w: 0, h: 0 };
/** Место подсказки на телефоне в координатах всего кадра; null — показывать нечего. */
export function phoneHint(p: Play): Readonly<typeof hintBox> | null {
  hudLayout(p);
  const f = L.hint;
  if (!f || !L.hintBehind || hint.alpha <= 0 || quiet.k <= 0.01) return null;
  // запас в 4 пикселя — на выезд плашки при появлении
  hintBox.x = f.x + FRAME.il;
  hintBox.y = f.y + FRAME.it;
  hintBox.w = f.w;
  hintBox.h = f.h + 4;
  return hintBox;
}
export function drawPhoneHint(ctx: CanvasRenderingContext2D, p: Play): void {
  if (!phoneHint(p)) return;
  ctx.save();
  ctx.translate(FRAME.il, FRAME.it);
  drawHint(ctx, quiet.k);
  ctx.restore();
}

/** Игровая подсказка: компактная плашка. На телефоне — полупрозрачная: сквозь неё видна комната. */
function drawHint(ctx: CanvasRenderingContext2D, A: number): void {
  const f = L.hint;
  if (!f || hint.alpha <= 0) return;
  // The player can cross this strip, but the lesson must remain legible.
  hint.dim += ((onHero(f.x, f.y, f.w, f.h) ? 0.82 : 1) - hint.dim) * 0.15;
  ctx.save();
  ctx.globalAlpha = A * hint.alpha * hint.dim;
  // The four-pixel entrance is inside the reserved margin.
  ctx.translate(f.x, f.y + Math.round((1 - ease(hint.t / 12)) * 3));
  ctx.scale(f.scale, f.scale);
  const w = f.w / f.scale, h = f.h / f.scale;
  ctx.fillStyle = L.hintBehind ? 'rgba(10,6,20,0.6)' : 'rgba(10,6,20,0.92)';
  ctx.fillRect(1, 0, w - 2, h);
  ctx.fillRect(0, 1, w, h - 2);
  ctx.fillStyle = hint.color;
  ctx.fillRect(2, 0, w - 4, 1);
  ctx.fillRect(2, h - 1, w - 4, 1);
  const mid = Math.round(h / 2);
  if (hint.icon) {
    const ic = getIcons()[hint.icon];
    ctx.drawImage(ic, 9 - (ic.width >> 1), mid - (ic.height >> 1));
  } else diamond(ctx, 9, mid, hint.color);
  diamond(ctx, Math.round(w - 9), mid, hint.color);
  for (let i = 0; i < f.lines.length; i++) {
    drawCached(ctx, f.lines[i]!, w / 2, 5 + i * 13, { align: 'center', color: '#f4ecd8', outline: '#05020a' });
  }
  ctx.restore();
}
/** Достижение: карточка со звездой выезжает сверху, по ней пробегает блик. */
function drawAchievement(ctx: CanvasRenderingContext2D, p: Play, A: number): void {
  if (!ach.cur || p.bossIntro) return;
  const t = p.time - ach.start;
  const a = clamp01(Math.min(t / 12, (ACH_T - t) / 20));
  if (a <= 0) return;
  const x = L.achX;
  const w = L.achW;
  const h = 26;
  const y = L.achY - Math.round((1 - ease(t / 16)) * 10);
  ach.dim += ((onHero(x, y, w, h) ? 0.4 : 1) - ach.dim) * 0.15;
  ctx.globalAlpha = A * a * ach.dim;
  // плашка с двойной кромкой
  ctx.fillStyle = 'rgba(14,8,26,0.92)';
  ctx.fillRect(x + 1, y, w - 2, h);
  ctx.fillRect(x, y + 1, w, h - 2);
  ctx.fillStyle = '#d8a84a';
  ctx.fillRect(x + 2, y, w - 4, 1);
  ctx.fillRect(x + 2, y + h - 1, w - 4, 1);
  ctx.fillRect(x, y + 2, 1, h - 4);
  ctx.fillRect(x + w - 1, y + 2, 1, h - 4);
  ctx.fillStyle = '#7a5222';
  ctx.fillRect(x + 3, y + 2, w - 6, 1);
  ctx.fillRect(x + 3, y + h - 3, w - 6, 1);
  // медальон со звездой
  ctx.fillStyle = '#3a2410';
  ctx.fillRect(x + 4, y + 5, 17, 16);
  ctx.fillRect(x + 5, y + 4, 15, 18);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = A * a * ach.dim * (0.5 + 0.2 * Math.sin(t * 0.15));
  drawGlow(ctx, '#ffd46b', x + 12.5, y + 13, 10);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = A * a * ach.dim;
  ctx.drawImage(getIcons().star, x + 8, y + 8);
  drawCached(ctx, 'Достижение', x + 26, y + 3, { color: '#c8a040', shadow: null });
  drawCached(ctx, ach.cur, x + 26, y + 13, { color: '#fff3d0', outline: '#05020a' });
  // блик
  if (t > 8 && t < 44) {
    const sx = x - 20 + ((t - 8) / 36) * (w + 40);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.globalAlpha = A * a * 0.22;
    ctx.fillStyle = '#fff6d8';
    for (let i = 0; i < h; i++) ctx.fillRect(Math.round(sx - i * 0.5), y + i, 6, 1);
    ctx.restore();
  }
  ctx.globalAlpha = A;
}

interface BossLike {
  hp: number;
  maxHp: number;
  title: string;
  color: string;
  awake: boolean;
  introT: number;
  dyingT: number;
}
