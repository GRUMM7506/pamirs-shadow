/**
 * Переходы между комнатами — только картинка: таймер `Play.roomFade` и его длины не меняются.
 *
 * Проход через край комнаты — шторка: тёмное полотно с мягким краем и золотой каймой уходит
 * в сторону движения, новая комната открывается вслед за героем. Перенос тропой чайханщиков —
 * «зрачок»: тьма расходится кругом от героя, по кругу бегут бусины, как на сюзане.
 */
import { VIEW_H, VIEW_W } from '../config';
import type { Play } from '../game/play';

const INK = '#05020a';
/** Длина шторки при проходе (совпадает с roomFade = 9 в Play.checkExit). */
const WIPE = 9;
/** Длина «зрачка» при переносе (roomFade = 26 в Play.travel). */
const IRIS = 26;

const ease = (k: number): number => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3);

export function drawRoomFade(ctx: CanvasRenderingContext2D, p: Play, dir: string): void {
  const f = p.roomFade;
  if (f <= 0) return;
  ctx.save();
  if (dir === 'l' || dir === 'r' || dir === 'u' || dir === 'd') wipe(ctx, dir, f);
  else iris(ctx, p, f);
  ctx.restore();
  ctx.globalAlpha = 1;
}

/** Шторка: k — сколько экрана ещё закрыто (1 → 0). */
function wipe(ctx: CanvasRenderingContext2D, dir: string, f: number): void {
  // первые два кадра — сплошная тьма (комната только что сменилась), дальше полотно уезжает
  const k = 1 - ease(1 - Math.min(1, f / (WIPE - 2)));
  const horiz = dir === 'l' || dir === 'r';
  const span = horiz ? VIEW_W : VIEW_H;
  const soft = 28;
  // край полотна: от «закрыто всё» до «ушло за экран» вместе с мягкой полосой
  const edge = Math.round((1 - k) * (span + soft) - soft);
  const fwd = dir === 'r' || dir === 'd';
  // в системе координат «полотно справа/снизу», для «влево/вверх» — зеркально
  ctx.translate(fwd ? 0 : horiz ? VIEW_W : 0, fwd ? 0 : horiz ? 0 : VIEW_H);
  ctx.scale(horiz && !fwd ? -1 : 1, !horiz && !fwd ? -1 : 1);
  const cross = horiz ? VIEW_H : VIEW_W;
  const rect = (a: number, len: number): void => {
    if (horiz) ctx.fillRect(a, 0, len, cross);
    else ctx.fillRect(0, a, cross, len);
  };
  const g = horiz ? ctx.createLinearGradient(edge, 0, edge + soft, 0) : ctx.createLinearGradient(0, edge, 0, edge + soft);
  g.addColorStop(0, 'rgba(5,2,10,0)');
  g.addColorStop(1, 'rgba(5,2,10,1)');
  ctx.fillStyle = g;
  rect(edge, soft);
  ctx.fillStyle = INK;
  rect(edge + soft, span - edge);
  // кайма: две тонкие золотые нити и ромбики вдоль края
  if (k < 0.98 && edge + soft < span) {
    const line = edge + soft - 1;
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = '#d8a84a';
    rect(line, 1);
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = '#b8283a';
    rect(line + 3, 1);
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = '#ffd46b';
    for (let c = 6; c < cross; c += 18) {
      if (horiz) {
        ctx.fillRect(line - 1, c, 3, 1);
        ctx.fillRect(line, c - 1, 1, 3);
      } else {
        ctx.fillRect(c, line - 1, 1, 3);
        ctx.fillRect(c - 1, line, 3, 1);
      }
    }
  }
}

/** «Зрачок»: тьма расходится кругом от героя. */
function iris(ctx: CanvasRenderingContext2D, p: Play, f: number): void {
  const k = ease(1 - f / IRIS);
  const pl = p.player;
  const cx = pl.x + pl.body.w / 2 - p.cam.x;
  const cy = pl.y + pl.body.h / 2 - p.cam.y;
  const far = Math.hypot(Math.max(cx, VIEW_W - cx), Math.max(cy, VIEW_H - cy)) + 8;
  const r = Math.max(0, k * far);
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.rect(0, 0, VIEW_W, VIEW_H);
  if (r > 0.5) ctx.arc(cx, cy, r, 0, Math.PI * 2, true);
  ctx.fill('evenodd');
  if (r > 2 && k < 0.97) {
    ctx.globalAlpha = 1 - k;
    ctx.strokeStyle = '#d8a84a';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 1.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#b8283a';
    ctx.beginPath();
    ctx.arc(cx, cy, r + 4.5, 0, Math.PI * 2);
    ctx.stroke();
    // бусины бегут по кругу
    ctx.fillStyle = '#ffd46b';
    const n = 16;
    const turn = f * 0.06;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + turn;
      ctx.fillRect(Math.round(cx + Math.cos(a) * (r + 8)) - 1, Math.round(cy + Math.sin(a) * (r + 8)) - 1, 2, 2);
    }
  }
}
