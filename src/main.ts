import { enterFullscreen, initInstall } from './ui/install';
import { initUpdate, watchUpdates } from './ui/update';
import { VIEW_H, VIEW_W } from './config';
import { Loop } from './engine/loop';
import { Game } from './game/game';
import { Play } from './game/play';
import { newSave } from './game/save';
import { buildSprites } from './gfx/sprites';
import { drawIcon } from './gfx/icon';
import { applyQuery, installDev } from './dev';
import { Title } from './ui/title';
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

function resize(): void {
  const dpr = window.devicePixelRatio || 1;
  const pw = window.innerWidth * dpr;
  const ph = window.innerHeight * dpr;
  const fit = Math.min(pw / VIEW_W, ph / VIEW_H);
  // целый масштаб — идеально ровные пиксели; но если он съедает больше 15% экрана
  // (телефоны, ноутбуки 1366×768), лучше заполнить экран дробным
  let scale = Math.floor(fit);
  if (scale < 1 || scale / fit < 0.85) scale = fit;
  const cw = (VIEW_W * scale) / dpr;
  const ch = (VIEW_H * scale) / dpr;
  canvas.style.width = `${cw}px`;
  canvas.style.height = `${ch}px`;
  canvas.style.left = `${(window.innerWidth - cw) / 2}px`;
  canvas.style.top = `${(window.innerHeight - ch) / 2}px`;
  game.portrait = window.innerHeight > window.innerWidth && matchMedia('(pointer: coarse)').matches;
}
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
} else game.setScene(new Title(game));

const loop = new Loop(
  () => game.update(),
  (a) => {
    game.render(a);
    game.fps = loop.fps;
    game.frameMs = loop.frameMs;
  },
);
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
