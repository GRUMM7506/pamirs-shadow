/** Хардкор: герой погиб, сохранение стёрто. Итог пути — и назад, к титульному экрану. */
import { VIEW_H, VIEW_W } from '../config';
import { sound } from '../audio/sound';
import { drawText } from '../gfx/font';
import { completion, formatTime } from '../game/completion';
import type { Game, Scene } from '../game/game';
import type { SaveData } from '../game/save';
import { getRoom } from '../world/world';
import { ZONES } from '../world/zones';
import { UI } from './frame';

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
    this.lines = [
      ['Где', def ? `${ZONES[def.zone].name} — ${def.name}` : '—'],
      ['Время', formatTime(save.time)],
      ['Стражей усыплено', String(save.bosses.length)],
      ['Пройдено', `${completion(save)}%`],
    ];
  }
  enter(): void {
    sound.music(null);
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
    ctx.fillStyle = '#05020a';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const a = Math.min(1, this.t / 60);
    // огонёк лампы гаснет
    const k = Math.max(0, 1 - this.t / 200);
    ctx.globalAlpha = k;
    ctx.fillStyle = '#ffd46b';
    ctx.fillRect(VIEW_W / 2 - 1, 46 - Math.round(k * 4), 3, 3 + Math.round(k * 4));
    ctx.globalAlpha = a;
    drawText(ctx, 'СВЕТ ПОГАС', VIEW_W / 2, 64, { align: 'center', scale: 3, color: '#ff2a4a', outline: '#1a0508' });
    drawText(ctx, 'Хардкор: жизнь была одна. Этот путь стёрт.', VIEW_W / 2, 100, { align: 'center', color: UI.dim });
    this.lines.forEach(([k2, v], i) => {
      ctx.globalAlpha = Math.max(0, Math.min(1, (this.t - 60 - i * 14) / 30));
      drawText(ctx, k2, VIEW_W / 2 - 8, 132 + i * 14, { align: 'right', color: UI.dim });
      drawText(ctx, v, VIEW_W / 2 + 8, 132 + i * 14, { color: UI.text });
    });
    ctx.globalAlpha = 1;
    if (this.t > 120 && Math.floor(this.t / 30) % 2 === 0) drawText(ctx, 'Дальше', VIEW_W / 2, 224, { align: 'center', color: UI.sel });
  }
}
