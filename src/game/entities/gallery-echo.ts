import { TILE } from '../../config';
import { sound } from '../../audio/sound';
import { drawFannSignal } from '../../gfx/fann-mine';
import { GALLERY_ECHO, galleryWords } from '../../story/expedition-gallery';
import type { GalleryEchoRole } from '../../world/fann-gallery';
import { Entity } from '../entity';
import type { Play } from '../play';
import { prompt } from './items';

const sig = {
  caller: { kind: 0, tone: '#e0bb8d' },
  keeper: { kind: 1, tone: '#a4c6c2' },
  traveler: { kind: 2, tone: '#b3addb' },
} as const;

/** Local recordings, not three extra lines in the collectible song. */
export class GalleryEcho extends Entity {
  sequenceFrame = -1;
  beatIndex = 0;
  pulse = 0;

  constructor(tx: number, ty: number, readonly role: GalleryEchoRole) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
    this.h = TILE;
  }

  private near(p: Play, horizontal = 31): boolean {
    const pl = p.player;
    return Math.abs(pl.cx - this.cx) < horizontal && Math.abs(pl.bottom - this.y - this.h) < 13;
  }

  override update(p: Play): void {
    if (p.rush || p.deathT || !this.near(p, 44)) {
      this.sequenceFrame = -1;
      this.pulse = 0;
      return;
    }
    if (this.pulse) this.pulse--;
    if (p.modal) return;
    if (this.sequenceFrame < 0 && p.player.onGround && this.near(p) && p.input.pressed('up')) {
      p.input.consume();
      this.sequenceFrame = 0;
      this.beatIndex = 0;
    }
    if (this.sequenceFrame < 0) return;
    const score = GALLERY_ECHO[this.role];
    const beat = score[this.beatIndex];
    if (beat && this.sequenceFrame === beat.at) {
      const words = galleryWords[p.game.settings.lang];
      if (beat.tone) {
        sound.sfx(beat.tone, beat.pitch ?? 1, .48);
        this.pulse = 15;
      }
      p.toastMsg(words[beat.caption], sig[this.role].tone);
      this.beatIndex++;
    }
    if (++this.sequenceFrame > score.at(-1)!.at + 16) this.sequenceFrame = -1;
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const {kind,tone} = sig[this.role];
    const cx = Math.round(x + this.w / 2), floor = Math.round(y + this.h);
    // Small engraved signal on the foreground object; pulsing ticks remain visible when muted.
    if (kind===0) drawFannSignal(ctx,0,cx,floor-17,this.pulse>0);
    else {
      ctx.fillStyle = this.pulse>0 ? tone : '#827281';
      if (kind===1) {
        const y=floor-28;
        ctx.fillRect(cx-8,y-4,3,8);
        ctx.fillRect(cx+7,y-4,3,8);
        ctx.fillRect(cx-5,y-1,12,2);
        ctx.fillRect(cx+1,y+1,2,4);
      } else {
        // Two handed-down leather patterns on the work surface.
        for(const [u,dy] of [[cx-8,1],[cx+3,-1]] as const) {
          ctx.fillRect(u,floor-33+dy,3,5);
          ctx.fillRect(u+1,floor-35+dy,4,3);
          ctx.fillRect(u+1,floor-27+dy,3,2);
        }
      }
    }
    if (this.pulse) {
      ctx.fillStyle = tone;
      const wave = Math.round(13+(15-this.pulse)*.6), ky = floor-34;
      ctx.fillRect(cx-wave,ky,4,1);
      ctx.fillRect(cx+wave-3,ky,4,1);
      ctx.fillRect(cx-wave+1,ky-2,1,4);
      ctx.fillRect(cx+wave-1,ky-2,1,4);
    }
    if (this.sequenceFrame < 0 && this.near(p) && p.player.onGround && !p.modal) {
      const words = galleryWords[p.game.settings.lang];
      prompt(p,cx,floor-44,words.listen+' · '+words[this.role]);
    }
  }

  override lights(p: Play): void {
    if (this.pulse) p.lightLayer.add(this.cx,this.y-14,24,sig[this.role].tone,.10 + this.pulse*.025,.14);
  }
}
