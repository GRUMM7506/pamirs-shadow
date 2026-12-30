import { TILE } from '../../config';
import { paintExpeditionResonanceCabin } from '../../gfx/expedition-resonance-lift';
import type { Play } from '../play';
import { MovingPlatform } from './mech';

/** This cabin runs continuously and meets both dry docks at an exact floor. */
export class ResonanceLift extends MovingPlatform {
  /** Measured in actual simulation frames, not drawing time. */
  static readonly dwell = 70;
  readonly high: number;
  readonly low: number;

  constructor(p: Play, x: number, y: number, w: number, rise: number, period: number) {
    super(p, x, y, w, 0, rise, period);
    this.low = this.oy;
    this.high = (y + rise) * TILE;
    // First arrival finds the elevator at the top, rather than starting with a wait.
    this.y = this.py = this.solid.y = this.high;
  }

  override render(c:CanvasRenderingContext2D, _p:Play, x:number, y:number):void {
    const atDock=this.solid.dy===0&&(this.y===this.low||this.y===this.high);
    paintExpeditionResonanceCabin(c,x,y,this.w,atDock);
  }

  /** Exact contact on the moving one-way carrier, not its surrounding stone lip. */
  supports(p: Play): boolean {
    const pl = p.player;
    return this.solid.active && pl.bottom === this.y &&
      pl.x + pl.body.w > this.x && pl.x < this.x + this.w && pl.body.vy >= 0;
  }

  override update(p: Play): void {
    const rider = this.supports(p);
    const phase = this.t % this.period;
    const half = this.period / 2;
    const dwell = ResonanceLift.dwell;
    const u = phase < half
      ? Math.max(0, (phase - dwell) / (half - dwell))
      : 1 - Math.max(0, (phase - half - dwell) / (half - dwell));
    const next = Math.round(this.high + (this.low - this.high) * (1 - Math.cos(u * Math.PI)) / 2);
    const dy = next - this.y;
    this.y = this.solid.y = next;
    this.solid.dx = 0;
    this.solid.dy = dy;
    if (!rider || !dy) return;
    // The cabin is one-way and non-crushing. Use the same pixel sweep as the
    // Player. In particular, do not snap a blocked rider through a dock lip.
    // On a dock lip blocked during descent, the player remains standing there.
    p.player.body.moveY(p.map, dy, true);
  }
}
