import { enterFullscreen, initInstall } from './ui/install';
import { initUpdate, watchUpdates } from './ui/update';
import { VIEW_H, VIEW_W } from './config';
import { capFor, HD } from './gfx/hd';
import { Loop } from './engine/loop';
import { Game } from './game/game';
import { Play } from './game/play';
import { newSave } from './game/save';
import { buildSprites } from './gfx/sprites';
import { drawIcon } from './gfx/icon';
import { applyQuery, installDev } from './dev';
import { Title } from './ui/title';
import { watchTransferLinks } from './ui/transfer';
import { TouchControls } from './ui/touch';
import { setSound, sound } from './audio/sound';
import { WebAudioSound } from './audio/engine';

const canvas = document.getElementById('game') as HTMLCanvasElement;
setSound(new WebAudioSound());
(window as unknown as { __sound: unknown }).__sound = sound;
const game = new Game(canvas);
game.input.attach(window);
sound.setVolumes(game.settings.music, game.settings.sfx);
// браузер разрешает звук только после жеста пользователя
const unlock = (): void => sound.unlock();
window.addEventListener('keydown', unlock);
window.addEventListener('pointerdown', unlock);
initInstall();
// телефон: первое касание разворачивает игру на весь экран
window.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch' && game.settings.fullscreen) enterFullscreen();
});
window.addEventListener('touchstart', unlock, { passive: true });

const AUTO_KEY = 'pamir_shadow_hdcap';
const hdQuery = /[?&]hd=(\d)/.exec(location.search);
if (hdQuery) {
  HD.forced = true;
  HD.cap = Math.max(1, Math.min(4, Number(hdQuery[1])));
} else {
  HD.cap = capFor(game.settings.quality);
  // в режиме «авто» помним, до какого масштаба эта машина уже опускалась
  const seen = Number(localStorage.getItem(AUTO_KEY) ?? 0);
  if (game.settings.quality === 0 && seen >= 1 && seen <= 4) HD.cap = seen;
}

function resize(): void {
  const dpr = window.devicePixelRatio || 1;
  const pw = window.innerWidth * dpr;
  const ph = window.innerHeight * dpr;
  const fit = Math.min(pw / VIEW_W, ph / VIEW_H);
  // холст держит целое число настоящих пикселей на логический: пиксель-арт остаётся ровным,
  // а свет и фоны рисуются в полном разрешении. Лишнее браузер плавно ужимает до окна.
  const s = HD.forced ? HD.cap : Math.max(1, Math.min(HD.cap, Math.ceil(fit - 0.02)));
  if (s !== HD.s || canvas.width !== VIEW_W * s) {
    HD.s = s;
    canvas.width = VIEW_W * s;
    canvas.height = VIEW_H * s;
  }
  const cw = (VIEW_W * fit) / dpr;
  const ch = (VIEW_H * fit) / dpr;
  const ratio = fit / s;
  canvas.style.imageRendering = Math.abs(ratio - Math.round(ratio)) < 0.01 ? 'pixelated' : 'auto';
  canvas.style.width = `${cw}px`;
  canvas.style.height = `${ch}px`;
  canvas.style.left = `${(window.innerWidth - cw) / 2}px`;
  canvas.style.top = `${(window.innerHeight - ch) / 2}px`;
  game.portrait = window.innerHeight > window.innerWidth && matchMedia('(pointer: coarse)').matches;
}
game.onQuality = (): void => {
  if (!HD.forced) HD.cap = capFor(game.settings.quality);
  localStorage.removeItem(AUTO_KEY);
  resize();
};
window.addEventListener('resize', resize);
resize();

buildSprites();
const touch = new TouchControls(game, canvas);
touch.attach();
(window as unknown as { __touch: TouchControls }).__touch = touch;
const api = installDev(game);
if (/[?&](room|ab|play)=/.test(location.search)) {
  game.setScene(new Play(game, newSave(), 0));
  applyQuery(api);
} else {
  watchTransferLinks();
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

// слабая машина: если кадры стабильно не успевают, холст становится меньше (только в режиме «авто»)
let slowFor = 0;
let lastFpsCheck = 0;
function autoQuality(): void {
  if (HD.forced || game.settings.quality !== 0 || HD.s <= 1 || document.hidden) return;
  const now = performance.now();
  if (now - lastFpsCheck < 500) return;
  lastFpsCheck = now;
  slowFor = loop.fps < 50 ? slowFor + 1 : 0;
  if (slowFor >= 6) {
    slowFor = 0;
    HD.cap = HD.s - 1;
    localStorage.setItem(AUTO_KEY, String(HD.cap));
    resize();
  }
}
loop.start();
(window as unknown as { __game: Game; __loop: Loop }).__game = game;
(window as unknown as { __loop: Loop }).__loop = loop;

(window as unknown as { __icon: (n: number) => string }).__icon = (n: number): string => drawIcon(n).toDataURL('image/png');

// офлайн и установка на телефон (только в сборке)
if (import.meta.env.PROD && 'serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js')
      .then((r) => {
        initUpdate(r, navigator.serviceWorker);
        watchUpdates();
      })
      .catch(() => {
        /* без офлайна тоже можно играть */
      });
  });
}
