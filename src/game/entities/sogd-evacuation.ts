import { TILE } from '../../config';
import { drawText } from '../../gfx/font';
import { DialogModal } from '../../ui/dialog';
import { atlas, expedition } from '../../world/expedition-mode';
import { SOGD_PUBLIC, isAuthoredGateTop } from '../../world/sogd-evacuation';
import { Entity } from '../entity';
import type { Play } from '../play';
import { prompt } from './items';

const PALE = '#f3d5a5';
const OUTSIDE_COPY = {
  ru: {
    title: 'Надпись над воротами', plaque: ['ВСЕ ВЫШЛИ'],
    read: 'Прочитать доску', touch: 'Стик вверх: прочитать доску',
    line: 'На доске: «Все вышли».',
    closed: 'Засов снаружи. Створки сомкнуты.',
    reopened: 'Засов отведён. Имена уже прозвучали, а надпись осталась прежней.',
  },
  tg: {
    title: 'Лавҳаи дарвоза', plaque: ['ҲАМА', 'БАРОМАДАНД'],
    read: 'Лавҳаро хон', touch: 'Ба боло: лавҳаро хон',
    line: 'Дар лавҳа: «Ҳама баромаданд».',
    closed: 'Ғалақ дар берун аст. Дарвоза баста аст.',
    reopened: 'Ғалақ ба канор кашида шудааст. Номҳоро хондаанд, аммо навишта ҳамон аст.',
  },
  en: {
    title: 'The gate plaque', plaque: ['ALL GOT OUT'],
    read: 'Read the plaque', touch: 'Stick up: read the plaque',
    line: 'The board reads: "Everyone got out."',
    closed: 'The bolt is outside. The gate leaves are shut.',
    reopened: 'The bolt is drawn back. The names have been read, but the words on the board are unchanged.',
  },
} as const;

/** Two faces of the same ruined public gate. The way through is the water-carriers' passage. */
export class SogdEvacuation extends Entity {
  private noticed = false;
  constructor(tx: number, ty: number, readonly inside: boolean) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
  }

  private authoredOutside(p: Play): boolean {
    return !this.inside && expedition && !atlas && !p.rush && isAuthoredGateTop(p.def);
  }

  private canReadOutside(p: Play): boolean {
    const pl = p.player, floor = this.y + TILE;
    if (!pl.onGround || Math.abs(pl.bottom - floor) >= 8 || Math.abs(pl.cx - this.cx) > 56) return false;
    // Same level is not enough if a real wall or solid shutter intervenes.
    const dx = this.cx - pl.cx, dy = floor - 57 - pl.cy;
    const steps = Math.ceil(Math.hypot(dx, dy));
    for (let i = 1; i < steps; i++)
      if (p.map.solidRect(pl.cx + dx * i / steps, pl.cy + dy * i / steps, 1, 1)) return false;
    return true;
  }

  private publicOutside(p: Play): boolean {
    return (p.save.flags[SOGD_PUBLIC] ?? 0) > 0;
  }

  override update(p: Play): void {
    if (this.authoredOutside(p)) {
      if (!p.modal && p.input.pressed('up') && this.canReadOutside(p)) {
        p.input.consume();
        const copy = OUTSIDE_COPY[p.game.settings.lang];
        // The inscription is a constant. The second, clearly separate line
        // is what the courier can now see, not a rewrite of the testimony.
        const comment = this.publicOutside(p) ? copy.reopened : copy.closed;
        p.modal = new DialogModal([
          { who: 'gateNotice', speakerName: copy.title, silent: true, text: copy.line + '\n' + comment },
        ]);
      }
      return;
    }
    if (this.noticed || p.modal || Math.abs(p.player.bottom - (this.y + TILE)) > 25
      || Math.abs(p.player.cx - this.cx) > 72) return;
    this.noticed = true;
    const restored = !!p.save.flags[SOGD_PUBLIC];
    p.toastMsg(this.inside
      ? (restored ? 'Створки разошлись. Над двором тоже открыт короткий путь.'
        : 'Здесь засов не достать. У щели на дереве остались следы ладоней.')
      : restored ? 'Люк под полотном теперь открыт. Во двор можно попасть напрямую.'
        : 'На доске «Все вышли». Засов снаружи. Ход водоносов уходит под ворота слева.', PALE);
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const cx = Math.round(x + 8), floor = Math.round(y + TILE);
    const px = (color: string, dx: number, dy: number, w: number, h: number) => {
      ctx.fillStyle = color;
      ctx.fillRect(cx + dx, floor + dy, w, h);
    };
    const authored = this.authoredOutside(p);
    const opened = authored ? this.publicOutside(p) : !!p.save.flags[SOGD_PUBLIC];
    // The outline is carved stone, tied into the plinth; planks and fasteners show each face.
    for (let row = 0; row < 80; row++) {
      const cut = Math.max(0, 15 - row);
      const edge = 44 - cut;
      const mortar = row % 8 === 7;
      px(mortar ? '#503641' : row % 5 === 0 ? '#986b59' : '#7c514d', -edge, row - 80, edge * 2, 1);
      if (row > 6) px('#362534', -edge + 7, row - 80, (edge - 7) * 2, 1);
    }
    for (let i = -33; i < 34; i += 7) {
      const rise = Math.max(0, Math.abs(i) - 26);
      px(i % 3 ? '#61414a' : '#6d4548', i, rise - 68, 6, 66 - rise);
      for (let j = 0; j < 5; j++) px('#755256', i + 2, -59 + 10 * j + ((i + 33) % 5), 1, 4);
    }
    px('#8e6255', -48, -3, 96, 3);
    for (const a of [-30, 27]) {
      px('#423747', a, -58, 4, 47);
      for (const dy of [-54, -39, -16]) px('#c69975', a + 1, dy, 2, 1);
    }
    if (opened) {
      // The paired leaves slide to the sides: the view changes on return, even without a toast.
      px('#28232e', -13, -67, 26, 64);
      if (authored) {
        // This is a blind ceremonial recess, not a view of a new room.
        for (let row = -59; row < -5; row += 8) {
          px('#443741', -9, row, 18, 6);
          px('#4d4049', -9, row, 18, 1);
          px('#302831', row % 16 === -3 ? 2 : -5, row + 1, 1, 5);
        }
      } else px('#f2c48d', -2, -58, 6, 44);
      px('#9a775d', -15, -66, 4, 63);
      px('#9a775d', 11, -66, 4, 63);
      px('#a07b60', -12, -4, 24, 1);
      if (this.inside) return;
    }
    if (!this.inside) {
      const copy = authored ? OUTSIDE_COPY[p.game.settings.lang] : undefined;
      px('#342633', -35, -66, 70, copy ? 18 : 16);
      px('#c49571', -34, -65, 68, 1);
      const plaque = copy?.plaque ?? ['ВСЕ ВЫШЛИ'];
      for (const [i, line] of plaque.entries())
        drawText(ctx, line, cx, floor - (plaque.length > 1 ? 65 : 62) + i * 8, { align: 'center', color: PALE, shadow: null });
      if (copy && !p.modal && this.canReadOutside(p))
        prompt(p, cx, floor - 88, p.input.device === 'touch' ? copy.touch : copy.read);
      if (opened) {
        // The same bolt remains visible but pulled into its right bracket.
        if (authored) {
          px('#362630', 16, -34, 24, 9);
          px('#ae7756', 18, -33, 20, 5);
          px('#d29e6d', 18, -33, 19, 1);
          px('#514452', 29, -36, 6, 13);
          px('#d3aa85', 31, -33, 2, 2);
        }
        return;
      }
      px('#362630', -39, -34, 78, 10);
      px('#ae7756', -38, -33, 76, 6);
      px('#d29e6d', -38, -33, 76, 1);
      for (const a of [-29, 22]) {
        px('#514452', a, -37, 7, 15);
        px('#d3aa85', a + 2, -34, 3, 2);
      }
      return;
    }
    // No bolt on this side. Under the seam there are two smudged hands at different heights.
    px('#bf8b62', -1, -65, 2, 54);
    for (const [dx, dy] of [[-10, -31], [7, -20]] as const) {
      px('#ba8f78', dx, dy, 5, 5);
      for (let i = 0; i < 4; i++) px('#b29382', dx + i, dy - (i % 2 ? 4 : 3), 1, 3);
      px('#a3776b', dx - 2, dy + 2, 2, 2);
    }
    for (const [dx, dy] of [[-37, -4], [30, 0]] as const) {
      px('#563c47', dx - 4, dy - 13, 10, 13);
      px('#a36a56', dx - 6, dy - 10, 14, 6);
      px('#c58965', dx - 4, dy - 13, 10, 2);
      px('#3f2d39', dx - 2, dy - 12, 6, 2);
    }
  }

  override lights(p: Play): void {
    p.lightLayer.add(this.cx, this.y - (this.inside ? 20 : 41), this.inside ? 48 : 56, '#efb985', this.inside ? 0.46 : 0.56, 0.04);
  }
}
