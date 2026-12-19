import { TILE } from '../../config';
import { drawText } from '../../gfx/font';
import { DialogModal } from '../../ui/dialog';
import { atlas, expedition } from '../../world/expedition-mode';
import { SOGD_PUBLIC, isAuthoredGateInside, isAuthoredGateTop } from '../../world/sogd-evacuation';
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

const INSIDE_COPY = {
  ru: {
    title: 'Ворота изнутри', read: 'Осмотреть створки', touch: 'Стик вверх: осмотреть створки',
    closed: 'Здесь нет засова. У щели видны следы ладоней: один выше, другой ниже.',
    reopened: 'Створки разошлись. На дереве остались оба следа: один выше, другой ниже. Засов был снаружи.',
  },
  tg: {
    title: 'Дарвоза аз дарун', read: 'Дарвозаро бубин', touch: 'Ба боло: дарвозаро бубин',
    closed: 'Дар ин тараф ғалақ нест. Назди шикоф ду изи каф мондааст: яке болотар, дигаре поёнтар.',
    reopened: 'Табақаҳои дарвоза аз ҳам ҷудо шудаанд. Ҳар ду изи каф дар чӯб мондаанд: яке болотар, дигаре поёнтар.',
  },
  en: {
    title: 'See inside', read: 'Inspect the gate', touch: 'Stick up: inspect the gate',
    closed: 'There is no bolt on this side. Two handprints remain by the slit, one higher than the other.',
    reopened: 'The leaves have drawn apart. Both handprints are still on the wood, at different heights. The bolt was on the other side.',
  },
} as const;

type GateFace = 'inside' | 'outside';
type GatePixel = (color: string, dx: number, dy: number, w: number, h: number) => void;

/** Two faces of the same ruined public gate. The way through is the water-carriers' passage. */
export class SogdEvacuation extends Entity {
  private noticed = false;
  constructor(tx: number, ty: number, readonly inside: boolean) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
  }

  private authoredFace(p: Play): GateFace | null {
    if (!expedition || atlas || p.rush) return null;
    if (this.inside) return isAuthoredGateInside(p.def) ? 'inside' : null;
    return isAuthoredGateTop(p.def) ? 'outside' : null;
  }

  private canInspect(p: Play): boolean {
    const pl = p.player, floor = this.y + TILE;
    if (!pl.onGround || Math.abs(pl.bottom - floor) >= 8 || Math.abs(pl.cx - this.cx) > 56) return false;
    // Same level is not enough if a real wall or solid shutter intervenes.
    const dx = this.cx + (this.inside ? 6 : 0) - pl.cx;
    const dy = floor - (this.inside ? 41 : 57) - pl.cy;
    const steps = Math.ceil(Math.hypot(dx, dy));
    for (let i = 1; i < steps; i++)
      if (p.map.solidRect(pl.cx + dx * i / steps, pl.cy + dy * i / steps, 1, 1)) return false;
    return true;
  }

  private publicGateOpen(p: Play): boolean {
    return (p.save.flags[SOGD_PUBLIC] ?? 0) > 0;
  }

  override update(p: Play): void {
    const face = this.authoredFace(p);
    if (face) {
      if (!p.modal && p.input.pressed('up') && this.canInspect(p)) {
        p.input.consume();
        const lang = p.game.settings.lang, opened = this.publicGateOpen(p);
        if (face === 'outside') {
          const copy = OUTSIDE_COPY[lang];
          // The inscription is a constant; the second line is the courier's observation.
          const comment = opened ? copy.reopened : copy.closed;
          p.modal = new DialogModal([
            { who: 'gateNotice', speakerName: copy.title, silent: true, text: copy.line + '\n' + comment },
          ]);
        } else {
          const copy = INSIDE_COPY[lang];
          p.modal = new DialogModal([
            { who: 'gateInside', speakerName: copy.title, silent: true, text: opened ? copy.reopened : copy.closed },
          ]);
        }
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
    const face = this.authoredFace(p);
    const opened = face ? this.publicGateOpen(p) : !!p.save.flags[SOGD_PUBLIC];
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
      if (face) {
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
      if (this.inside && !face) return;
    }
    if (!this.inside) {
      const copy = face === 'outside' ? OUTSIDE_COPY[p.game.settings.lang] : undefined;
      px('#342633', -35, -66, 70, copy ? 18 : 16);
      px('#c49571', -34, -65, 68, 1);
      const plaque = copy?.plaque ?? ['ВСЕ ВЫШЛИ'];
      for (const [i, line] of plaque.entries())
        drawText(ctx, line, cx, floor - (plaque.length > 1 ? 65 : 62) + i * 8, { align: 'center', color: PALE, shadow: null });
      if (copy && !p.modal && this.canInspect(p))
        prompt(p, cx, floor - 88, p.input.device === 'touch' ? copy.touch : copy.read);
      if (opened) {
        // The same bolt remains visible but pulled into its right bracket.
        if (face === 'outside') {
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
    if (face === 'inside') {
      this.drawInsideFace(px, opened);
      if (!p.modal && this.canInspect(p)) {
        const copy = INSIDE_COPY[p.game.settings.lang];
        prompt(p, cx, floor - 87, p.input.device === 'touch' ? copy.touch : copy.read);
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

  private drawInsideFace(px: GatePixel, opened: boolean): void {
    if (!opened) {
      // A slit in the wood, not a walkable doorway or a barrel bolt.
      px('#2c232b', 3, -57, 7, 35);
      px('#9f7158', 4, -57, 1, 34);
      px('#48343b', 9, -55, 1, 32);
      for (let i = 0; i < 4; i++) px('#b48569', 5, -49 + i * 6, 2, 2);
    }
    // In the open state the two marks go with their leaves. The backing
    // remains brick, and the old prints are still on wood, not painted anew.
    for (const [ox, y, side] of [[-8, -40, -1], [14, -24, 1]] as const) {
      const x = ox + (opened ? side * 8 : 0);
      for (const [dx, dy, h] of [[-1,-3,3], [1,-5,5], [3,-6,5], [5,-4,4]] as const)
        px('#bd9785', x + dx, y + dy, 1, h);
      px('#b18b79', x, y - 1, 6, 4);
      px('#bc9986', x + 1, y, 4, 2);
      px('#a78273', x + (side > 0 ? 5 : -2), y + 1, 2, 2);
      px('#8f6d66', x + 1, y + 3, 4, 1);
    }
    for (const x of [-23, 24]) {
      px('#5a5257', x, -64, 3, 9);
      px('#a48673', x + 1, -62, 1, 2);
    }
  }

  override lights(p: Play): void {
    p.lightLayer.add(this.cx, this.y - (this.inside ? 20 : 41), this.inside ? 48 : 56, '#efb985', this.inside ? 0.46 : 0.56, 0.04);
  }
}
