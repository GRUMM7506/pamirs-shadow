import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { drawText } from '../../gfx/font';
import { FANN_TRAIL as F } from '../../world/fann-trail';
import { Entity } from '../entity';
import type { Play } from '../play';
import { prompt } from './items';

export type FannTrailPart = 'chalk' | 'rim' | 'mirror' | 'rope' | 'ledger';
const AMBER = '#ffd99a';
const BLUE = '#a8dfdd';
const MARK_FRAMES = 20;

export class FannTrail extends Entity {
  private warm = 0;
  /** Поворот между попытками. Подтверждённый поворот восстанавливается из флага. */
  private angle = 0;

  constructor(tx: number, ty: number, readonly part: FannTrailPart) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
  }

  private near(p: Play): boolean {
    return Math.abs(this.cx - p.player.cx) < 38 && Math.abs(this.cy - p.player.cy) < 26;
  }

  /** Постоянный ореол освещает метки; проверка зеркала требует направить свет рукой. */
  private directedLight(p: Play): boolean {
    return p.lighting && (!p.perk('starjump') || p.input.down('light'));
  }

  private set(p: Play, flag: string, line: string): void {
    p.save.flags[flag] = 1;
    p.autosave();
    sound.sfx('lever');
    p.toastMsg(line, BLUE);
  }

  override update(p: Play): void {
    if (this.part === 'ledger') return;
    const f = p.save.flags;
    const near = this.near(p);
    const light = p.lighting && near;
    if (this.part === 'rope') {
      if (!near || !p.input.pressed('up') || f[F.rope]) return;
      p.input.consume();
      if (!f[F.aligned]) {
        p.toastMsg('Пока обход не отмечен лучом, верёвка ведёт только в тупик.', AMBER);
        return;
      }
      this.set(p, F.rope, 'Верёвка на двух новых креплениях. Верхняя решётка открыта: наверх, к Вадиму.');
      return;
    }
    if (this.part === 'mirror') {
      if (!near || !p.input.pressed('up') || f[F.aligned]) return;
      const checking = this.directedLight(p);
      p.input.consume();
      if (!f[F.chalk] || !f[F.rim]) {
        p.toastMsg('Сначала прочти обе старые метки. Без них не ясно, куда посылать луч.', AMBER);
      } else if (!checking) {
        this.angle = (this.angle + 1) % 3;
        sound.sfx('blip');
        p.toastMsg(p.perk('starjump')
          ? 'Зеркало повёрнуто. Держи {light} и нажми {up}, чтобы проверить луч.'
          : 'Зеркало повёрнуто. Подсвети его чароғом и проверь отражение.', AMBER);
      } else if (this.angle !== 2) {
        p.toastMsg(this.angle === 1 ? 'Луч на одинарной насечке. Это слепая штольня.' : 'Луч уходит в мокрый свод. На нём нет метки.', AMBER);
      } else {
        this.set(p, F.aligned, 'Луч лёг на две насечки. Сухой обход открыт. Закрепи верёвку в соседней шахте.');
      }
      return;
    }

    if (f[F[this.part]] || !f[F.quest]) return;
    this.warm = light ? this.warm + 1 : 0;
    if (this.warm >= MARK_FRAMES) {
      this.set(p, F[this.part], this.part === 'chalk'
        ? 'Под стрелкой проступила приписка: «К выходу две насечки». У обвала проверь вторую метку.'
        : 'Одинарная насечка ведёт к воде. Двойная указывает на сухой край. Теперь спустись к зеркалу.');
    }
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const f = p.save.flags;
    if (this.part === 'ledger') {
      ctx.fillStyle = '#3e3544';
      ctx.fillRect(x - 3, y - 23, 32, 25);
      ctx.fillStyle = '#c0a992';
      ctx.fillRect(x, y - 21, 26, 19);
      drawText(ctx, f[F.quest] === 2 ? 'ОБХОД' : 'ОБМЕР', x + 13, y - 31, { align: 'center', color: AMBER });
      ctx.fillStyle = f[F.quest] === 2 ? '#457a6e' : '#8d5957';
      ctx.fillRect(x + 5, y - 17, f[F.quest] === 2 ? 16 : 9, 2);
      ctx.fillRect(x + 11, y - 15, 2, 9);
      if (f[F.quest] === 2) ctx.fillRect(x + 11, y - 7, 10, 2);
      return;
    }
    if (this.part === 'rope') {
      const fixed = !!f[F.rope];
      ctx.fillStyle = '#554456';
      ctx.fillRect(x - 7, y - 18, 30, 20);
      ctx.strokeStyle = fixed ? BLUE : AMBER;
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (fixed) {
        ctx.moveTo(x + 8, y - 8);
        ctx.lineTo(x + 63, y - 32);
        ctx.lineTo(x + 63, y + 74);
      } else {
        ctx.arc(x + 8, y - 8, 8, 0, Math.PI * 2);
      }
      ctx.stroke();
      if (!fixed && this.near(p)) prompt(p, x + 8, y - 26, 'Закрепить верёвку');
      return;
    }
    if (this.part === 'mirror') {
      const angle = f[F.aligned] ? 2 : this.angle;
      const beam = !!f[F.aligned] || (this.near(p) && this.directedLight(p));
      for (let i = 0; i < 3; i++) {
        const tx = x + [-48, 5, 56][i]!;
        const ty = y + [-64, -78, -51][i]!;
        if (angle === i && beam) {
          ctx.strokeStyle = i === 2 ? '#b8ece1b0' : '#ffd99a8c';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x + 8, y - 9);
          ctx.lineTo(tx + 7, ty + 8);
          ctx.stroke();
        }
        ctx.fillStyle = '#3d3f58';
        ctx.fillRect(tx, ty, 16, 15);
        ctx.fillStyle = angle === i && beam ? BLUE : '#646b81';
        for (let j = 0; j < i; j++) ctx.fillRect(tx + 4 + j * 6, ty + 4, 2, 7);
      }
      ctx.fillStyle = '#554456';
      ctx.fillRect(x - 4, y + 2, 24, 13);
      ctx.fillStyle = '#83a4ab';
      ctx.fillRect(x + 1 + angle * 3, y - 12, 10, 13);
      if (!f[F.aligned] && this.near(p)) prompt(p, x + 8, y - 26, this.directedLight(p) ? 'Проверить луч' : 'Повернуть зеркало');
      return;
    }

    const seen = !!f[F[this.part]];
    const reveal = seen ? 1 : this.near(p) && p.lighting ? 0.35 + 0.65 * this.warm / MARK_FRAMES : 0;
    ctx.fillStyle = '#424254';
    ctx.fillRect(x - 7, y - 30, 30, 45);
    ctx.fillStyle = '#6c6475';
    ctx.fillRect(x - 4, y - 26, 24, 2);
    if (reveal) {
      ctx.save();
      ctx.globalAlpha = reveal;
      ctx.fillStyle = BLUE;
      ctx.fillRect(x + 3, y - 19, 2, 10);
      ctx.fillRect(x + 12, y - 19, 2, 10);
      drawText(ctx, this.part === 'chalk' ? '←' : '↓', x + 8, y - 7, { align: 'center', color: BLUE });
      ctx.restore();
    }
    if (!seen && this.near(p)) drawText(ctx, 'МЕЛ', x + 8, y - 42, { align: 'center', color: AMBER });
  }

  override lights(p: Play): void {
    if (this.part === 'mirror' && p.save.flags[F.aligned]) p.lightLayer.add(this.cx + 55, this.cy - 57, 97, BLUE, 0.55);
  }
}
