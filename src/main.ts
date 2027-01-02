import { atlas, expedition } from './world/expedition-mode';
import { enterFullscreen, initFullscreen, initInstall } from './ui/install';
import { fitScreen, screenFit } from './ui/screen';
import { initUpdate, watchUpdates } from './ui/update';
import { FRAME, setView, VIEW_H, VIEW_W } from './config';
import { capFor, HD } from './gfx/hd';
import { configureGraphics } from './gfx/graphics';
import { qualityPolicy, restoreAdaptiveQuality, type QualityContext } from './gfx/quality-policy';
import { Loop } from './engine/loop';
import { Game } from './game/game';
import { loadPack } from './mod/load';
import { Play } from './game/play';
import { newSave, storeGet, storeRemove, storeSet } from './game/save';
import { prepareSprites } from './gfx/prebaked';
import { prepareAtmos } from './gfx/atmos-prebaked';
import { prepareWaterGpu } from './gfx/water-gpu';
import { getRoom } from './world/world';
import { setHeroSkin } from './gfx/hero';
import { loadSkin } from './game/skins';
import { drawIcon } from './gfx/icon';
import { applyQuery, installDev } from './dev';
import { Title } from './ui/title';
import { watchTransferLinks } from './ui/transfer';
import { selectWorld } from './world/world-selection';
import { TouchControls } from './ui/touch';
import { setSound, sound } from './audio/sound';
import { WebAudioSound } from './audio/engine';
import { markHeard } from './game/heard';
import { loadTape } from './game/tape';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const engine = new WebAudioSound();
// магнитофон запоминает, какие записи уже звучали; своя кассета игрока — из его же браузера
engine.onMusic = markHeard;
setSound(engine);
void loadTape();
(window as unknown as { __sound: unknown }).__sound = sound;
// встроенная игра, поверх — набор правок из сборки (до старта игры)
loadPack();
const game = new Game(canvas);
game.input.attach(window);
sound.setVolumes(game.settings.music, game.settings.sfx);
// браузер разрешает звук только после жеста пользователя
const unlock = (): void => sound.unlock();
window.addEventListener('keydown', unlock);
window.addEventListener('pointerdown', unlock);
initInstall();
// телефон: первое касание разворачивает игру на весь экран. Жестом браузер считает отпускание
// пальца, а не нажатие — поэтому pointerup (и touchend для старых Safari)
const coarse = matchMedia('(pointer: coarse)');
const autoFullscreen = (): void => {
  if (coarse.matches && game.settings.fullscreen) enterFullscreen(true);
};
window.addEventListener('pointerup', (e) => {
  if (e.pointerType !== 'mouse') autoFullscreen();
});
window.addEventListener('touchend', autoFullscreen, { passive: true });
window.addEventListener('touchstart', unlock, { passive: true });

const AUTO_KEY = 'pamir_shadow_hdcap';
/**
 * Предел масштаба холста. В «авто» на телефоне и планшете — 3×, пока экрану этого хватает. Если на логический
 * пиксель приходится заметно больше трёх настоящих (телефоны 1080p — ровно 4), картинка 3× растягивалась
 * бы дробно и мылилась, поэтому там 4×. Не тянет — авто-качество само опустит масштаб.
 */
function autoCap(): number {
  const cap = capFor(game.settings.quality, game.settings.customGraphics.resolution);
  return game.settings.quality === 0 && coarse.matches && windowFit() < 3.3 ? Math.min(cap, 3) : cap;
}
/** Настоящих пикселей экрана на логический в этом окне. */
function windowFit(): number {
  const dpr = window.devicePixelRatio || 1;
  const ww = window.innerWidth || document.documentElement.clientWidth;
  const wh = window.innerHeight || document.documentElement.clientHeight;
  return fitScreen(ww, wh, dpr, wh > ww && coarse.matches, false).fit;
}
const hdQuery = /[?&]hd=(\d)/.exec(location.search);
if (hdQuery) {
  HD.forced = true;
  HD.cap = Math.max(1, Math.min(4, Number(hdQuery[1])));
  HD.lite = /[?&]lite=1/.test(location.search);
} else {
  HD.cap = autoCap();
  HD.lite = game.settings.quality === 4;
  // в режиме «авто» помним, до какого масштаба эта машина уже опускалась (0 — до «эконома»)
  if (game.settings.quality === 0) Object.assign(HD, restoreAdaptiveQuality(storeGet(AUTO_KEY), autoCap()));
}

/** Вырезы экрана (чёлка, скруглённые углы, полоска жестов) в CSS-пикселях: слева, сверху, справа, снизу. */
const safeProbe = document.getElementById('safe');
const safe = [0, 0, 0, 0];
/** ?safe=слева,сверху,справа,снизу — вырезы вручную (проверка чёлки на обычном экране). */
const safeQuery = /[?&]safe=([\d,]+)/.exec(location.search)?.[1]?.split(',').map(Number);
function readSafe(): void {
  if (safeQuery) {
    for (let i = 0; i < 4; i++) safe[i] = safeQuery[i] ?? 0;
    return;
  }
  if (!safeProbe) return;
  const cs = getComputedStyle(safeProbe);
  safe[0] = parseFloat(cs.paddingLeft) || 0;
  safe[1] = parseFloat(cs.paddingTop) || 0;
  safe[2] = parseFloat(cs.paddingRight) || 0;
  safe[3] = parseFloat(cs.paddingBottom) || 0;
}

let seenW = 0;
let seenH = 0;
let seenDpr = 0;

function resize(): void {
  const dpr = window.devicePixelRatio || 1;
  const ww = window.innerWidth || document.documentElement.clientWidth;
  const wh = window.innerHeight || document.documentElement.clientHeight;
  seenW = ww;
  seenH = wh;
  seenDpr = dpr;
  // телефон держат вертикально (поворот экрана выключен или браузер не дал его закрепить):
  // игра сама поворачивает кадр на 90°, телефон остаётся положить на бок
  const rot = wh > ww && coarse.matches;
  const f = fitScreen(ww, wh, dpr, rot, game.settings.fitView);
  Object.assign(screenFit, f, { ww, wh });
  readSafe();
  // отступы от вырезов — в логических пикселях; при повороте стороны экрана меняются местами
  const k = dpr / f.fit;
  const [sl, st, sr, sb] = safe as [number, number, number, number];
  const over = (pad: number, free: number): number => Math.max(0, Math.ceil((pad - Math.max(0, free)) * k));
  // поля по бокам (кадр упёрся в предел) уже отодвигают картинку от выреза
  const freeX = ((rot ? wh : ww) - f.cw) / 2;
  const freeY = ((rot ? ww : wh) - f.ch) / 2;
  if (rot) setView(f.w, f.h, over(st, freeX), over(sr, freeY), over(sb, freeX), over(sl, freeY));
  else setView(f.w, f.h, over(sl, freeX), over(st, freeY), over(sr, freeX), over(sb, freeY));
  const fit = f.fit;
  // холст держит целое число настоящих пикселей на логический: пиксель-арт остаётся ровным,
  // а свет и фоны рисуются в полном разрешении. Лишнее браузер плавно ужимает до окна.
  if (!HD.forced && game.settings.quality === 0) {
    // предел зависит от окна: ушли панели браузера — экран вырос. Если машина уже просила меньшего, её выбор в силе
    HD.cap = restoreAdaptiveQuality(storeGet(AUTO_KEY), autoCap()).cap;
  }
  const s = HD.forced ? HD.cap : Math.max(1, Math.min(HD.cap, Math.ceil(fit - 0.02)));
  if (s !== HD.s || canvas.width !== VIEW_W * s || canvas.height !== VIEW_H * s) {
    HD.s = s;
    HD.grid = s;
    canvas.width = VIEW_W * s;
    canvas.height = VIEW_H * s;
  }
  const ratio = fit / s;
  canvas.style.imageRendering = Math.abs(ratio - Math.round(ratio)) < 0.01 ? 'pixelated' : 'auto';
  canvas.style.width = `${f.cw}px`;
  canvas.style.height = `${f.ch}px`;
  // край холста — на целом пикселе экрана: сдвиг на полпикселя размывал бы весь кадр
  canvas.style.left = `${Math.round(((ww - f.cw) / 2) * dpr) / dpr}px`;
  canvas.style.top = `${Math.round(((wh - f.ch) / 2) * dpr) / dpr}px`;
  canvas.style.transform = rot ? 'rotate(90deg)' : '';
  qualityPolicy.configure(qualityContext(), performance.now());
}
function qualityContext(): QualityContext {
  return {
    setting: game.settings.quality, forced: HD.forced, webdriver: navigator.webdriver, hidden: document.hidden,
    scale: HD.s, cap: HD.cap, lite: HD.lite, baseCap: autoCap(),
    maxScale: Math.max(1, Math.min(autoCap(), Math.ceil(screenFit.fit - 0.02))),
  };
}
/** Телефоны не всегда сообщают о новом размере окна (поворот, панели браузера): сверяемся сами. */
function watchSize(): void {
  const ww = window.innerWidth || document.documentElement.clientWidth;
  const wh = window.innerHeight || document.documentElement.clientHeight;
  if (ww !== seenW || wh !== seenH || (window.devicePixelRatio || 1) !== seenDpr) resize();
}
game.onQuality = (): void => {
  configureGraphics(game.settings.quality, game.settings.customGraphics, game.settings.flashes);
  if (!HD.forced) {
    HD.cap = autoCap();
    HD.lite = game.settings.quality === 4;
  }
  storeRemove(AUTO_KEY);
  resize();
};
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', resize);
window.addEventListener('pageshow', resize);
window.visualViewport?.addEventListener('resize', resize);
coarse.addEventListener?.('change', resize);
initFullscreen(() => {
  resize();
  // размер окна после входа в полный экран приходит с опозданием
  setTimeout(resize, 120);
  setTimeout(resize, 500);
});
setInterval(watchSize, 500);
resize();

// Атмосфера готовится параллельно; медленная сеть не задерживает появление титула.
const initialAtmos = prepareAtmos('city');
await Promise.all([prepareSprites(), prepareWaterGpu()]);
setHeroSkin(loadSkin());
const touch = new TouchControls(game, canvas);
touch.attach();
(window as unknown as { __touch: TouchControls }).__touch = touch;
const directPlay = atlas || /[?&](room|ab|play)=/.test(location.search);
if (directPlay) {
  // Dev-переход ждёт свою графику до публикации __dev: проверяющий видит уже готовую сцену.
  await initialAtmos;
  const query = new URLSearchParams(location.search);
  // Direct room/ability links are disposable previews, not a selected save.
  // Editor drafts alone retain their existing isolated preview storage.
  const draftPreview = import.meta.env.DEV && query.get('pack') === 'draft';
  game.setScene(new Play(game, newSave(), draftPreview ? 0 : -1, true));
  const queryRoom = getRoom(query.get('room') ?? 'c_roof');
  if (queryRoom) await prepareAtmos(queryRoom.zone);
}
const api = installDev(game);
if (directPlay) {
  applyQuery(api);
  if (atlas) (await import('./ui/atlas-picker')).installAtlasPicker();
}
else {
  if (!expedition) watchTransferLinks();
  else window.addEventListener('hashchange', () => {
    // Pasting an old bare Classic transfer into the open 4.0 title changes only
    // the fragment. Reload into its proper edition; never redirect during play.
    if (game.scene?.id === 'Title' && selectWorld(location) === 'classic95') location.reload();
  });
  game.setScene(new Title(game));
}

const loop = new Loop(
  () => game.update(),
  (a) => {
    game.render(a);
    game.fps = loop.fps;
    game.frameMs = loop.frameMs;
    autoQuality();
  },
);

// Авто получает новые измерения, а не счётчик FPS с другим окном. Ручной/URL-режим не меняется.
let lastQualityCheck = 0;
let seenWork = 0;
let seenIntervals = 0;
function newAverage(values: Float32Array, count: number, previous: number): { avg: number; frames: number } {
  const frames = Math.max(0, Math.min(values.length, count - previous));
  let total = 0;
  for (let i = 1; i <= frames; i++) total += values[(count - i) % values.length]!;
  return { avg: frames ? total / frames : 0, frames };
}
function autoQuality(): void {
  const now = performance.now();
  if (now - lastQualityCheck < 500) return;
  lastQualityCheck = now;
  const work = newAverage(loop.work, loop.workN, seenWork);
  const interval = newAverage(loop.intervals, loop.intervalN, seenIntervals);
  seenWork = loop.workN;
  seenIntervals = loop.intervalN;
  const decision = qualityPolicy.sample(qualityContext(), { workAvgMs: work.avg, intervalAvgMs: interval.avg, workFrames: work.frames, intervalFrames: interval.frames }, now);
  if (decision) {
    HD.cap = decision.to.cap;
    HD.lite = decision.to.lite;
    storeSet(AUTO_KEY, String(HD.lite ? 0 : HD.cap));
    resize();
  }
}
document.addEventListener('visibilitychange', () => {
  seenWork = loop.workN;
  seenIntervals = loop.intervalN;
  qualityPolicy.configure(qualityContext(), performance.now());
});
loop.start();
window.dispatchEvent(new Event('pamir-ready'));
(window as unknown as { __game: Game; __loop: Loop }).__game = game;
(window as unknown as { __loop: Loop }).__loop = loop;

// для тестов: размер видимого кадра и место опорного 480×270 в нём
(window as unknown as { __view: () => object }).__view = () => ({ w: VIEW_W, h: VIEW_H, ...FRAME, rot: screenFit.rot });
(window as unknown as { __icon: (n: number) => string }).__icon = (n: number): string => drawIcon(n).toDataURL('image/png');

// офлайн и установка на телефон (только в сборке)
if (import.meta.env.PROD && 'serviceWorker' in navigator && location.protocol !== 'file:') {
  const registerWorker = (): void => {
    navigator.serviceWorker
      .register('./sw.js', { updateViaCache: 'none' })
      .then((r) => {
        initUpdate(r, navigator.serviceWorker);
        watchUpdates();
      })
      .catch(() => {
        /* без офлайна тоже можно играть */
      });
  };
  // Загрузка PNG асинхронная: событие load могло произойти до завершения подготовки.
  if (document.readyState === 'complete') registerWorker();
  else window.addEventListener('load', registerWorker, { once: true });
}
