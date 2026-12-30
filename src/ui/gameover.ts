import { expedition,atlas } from '../world/expedition-mode';
import { cityRoute } from '../game/city-route';
/** Хардкор: герой погиб, сохранение стёрто. Итог пути — и назад, к титульному экрану. */
import { UI_W as VIEW_W } from '../config';
import { fillFrame } from './viewframe';
import { sound } from '../audio/sound';
import { drawText } from '../gfx/font';
import { completion, formatTime, roomsSeen } from '../game/completion';
import type { Game, Scene } from '../game/game';
import type { SaveData } from '../game/save';
import { getRoom } from '../world/world';
import { ZONES } from '../world/zones';
import { UI } from './frame';
import { drawGlow } from '../gfx/light';
import { drawPanel, drawStar, neonText } from './kit';
import { DIM, drawIcon, type IconName } from './icons';

export class GameOver implements Scene {
  readonly id = 'GameOver';
  t = 0;
  private readonly lines: [string, string][];
  constructor(
    readonly game: Game,
    save: SaveData,
    room: string,
  ) {
    const def = getRoom(room);
    const route = expedition ? cityRoute(save) : null;
    this.lines = [
      ['Где', def ? `${ZONES[def.zone].name} — ${def.name}` : '—'],
      ['Время', formatTime(save.time)],
      route ? ['Комнаты', roomsSeen(save).join('/')] : ['Стражей усыплено', String(save.bosses.length)],
      route ? ['Маршрут', `${route.step}/${route.total}`] : ['Пройдено', `${completion(save,expedition&&!atlas)}%`],
    ];
  }
  enter(): void {
    sound.music(null, true);
  }
  update(): void {
    this.t++;
    const inp = this.game.input;
    if (this.t > 120 && (inp.pressed('confirm') || inp.pressed('jump') || inp.pressed('attack') || inp.pressed('back'))) {
      inp.consume();
      void import('./title').then((m) => this.game.setScene(new m.Title(this.game, true), 40));
    }
  }
  render(ctx: CanvasRenderingContext2D): void {
    const t = this.t;
    ctx.fillStyle = '#05020a';
    fillFrame(ctx);
    // тлеющий красный снизу и виньетка
    const g = ctx.createRadialGradient(VIEW_W / 2, 60, 10, VIEW_W / 2, 60, 260);
    g.addColorStop(0, `rgba(120,10,30,${0.35 * Math.max(0, 1 - t / 260) + 0.08})`);
    g.addColorStop(1, 'rgba(5,2,10,0)');
    ctx.fillStyle = g;
    fillFrame(ctx);
    const a = Math.min(1, t / 60);
    // огонёк лампы гаснет, вверх уходит дымок
    const k = Math.max(0, 1 - t / 200);
    const lx = VIEW_W / 2;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.7 * k;
    drawGlow(ctx, '#ffb04a', lx, 40, 30 * k + 4);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = k;
    ctx.fillStyle = '#ffd46b';
    ctx.fillRect(lx - 1, 44 - Math.round(k * 4), 3, 3 + Math.round(k * 4));
    ctx.fillStyle = '#fff3c4';
    if (k > 0.3) ctx.fillRect(lx, 45 - Math.round(k * 3), 1, 2);
    for (let i = 0; i < 10; i++) {
      const life = (t * 0.6 + i * 23) % 120;
      const sa = (1 - life / 120) * Math.min(1, t / 80) * Math.max(0, 1 - (t - 400) / 200);
      if (sa <= 0) continue;
      ctx.globalAlpha = sa * 0.35;
      ctx.fillStyle = '#8a7a98';
      ctx.fillRect(lx + Math.sin((life + i * 9) * 0.08) * (life * 0.12), 42 - life * 0.3, 1, 1);
    }
    // лампа-чароғ
    ctx.globalAlpha = Math.max(0.35, a);
    drawIcon(ctx, 'lamp', lx, 52, DIM);
    ctx.globalAlpha = a;
    neonText(ctx, 'СВЕТ ПОГАС', VIEW_W / 2, 70, '#ff2a4a', '#ff0030', 0.35, 'center', 3);
    drawText(ctx, 'Хардкор: жизнь была одна. Этот путь стёрт.', VIEW_W / 2, 104, { align: 'center', color: UI.dim });
    ctx.globalAlpha = Math.max(0, Math.min(1, (t - 40) / 30));
    drawPanel(ctx, VIEW_W / 2 - 130, 124, 260, 72, { style: 'glass', accent: '#ff2a4a', flat: true });
    ctx.globalAlpha = 1;
    this.lines.forEach(([k2, v], i) => {
      ctx.globalAlpha = Math.max(0, Math.min(1, (t - 60 - i * 14) / 30));
      drawIcon(ctx, ICONS[i]!, VIEW_W / 2 - 112, 137 + i * 14, DIM);
      drawText(ctx, k2, VIEW_W / 2 - 102, 132 + i * 14, { color: UI.dim });
      drawText(ctx, v, VIEW_W / 2 + 118, 132 + i * 14, { align: 'right', color: UI.text });
    });
    ctx.globalAlpha = 1;
    if (t > 120) {
      ctx.globalAlpha = 0.55 + 0.45 * Math.sin(t * 0.08);
      drawText(ctx, 'Дальше', VIEW_W / 2, 220, { align: 'center', color: UI.sel });
      drawStar(ctx, VIEW_W / 2 - 26, 225);
      drawStar(ctx, VIEW_W / 2 + 26, 225);
      ctx.globalAlpha = 1;
    }
  }
}

const ICONS: IconName[] = ['map', 'time', 'guard', 'star'];
