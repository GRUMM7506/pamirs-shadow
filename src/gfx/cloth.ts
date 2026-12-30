/** Складка шарфа в системе плеча. Это только анимация: узел не тянет за собой мировые координаты. */
const SAMPLES = 7;
const LAST = SAMPLES - 1;
const STEP = 11.6 / LAST;
const WIDTH = [1.3, 2.7, 3.35, 3.4, 3.05, 2.55, 1.9];
const clamp = (x: number, min: number, max: number): number => Math.max(min, Math.min(max, x));
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export class Ribbon {
  private back = 0;
  private t = 0;
  private stream = 0;
  private prevStream = 0;
  private fall = 0;
  private prevFall = 0;
  private spread = 1;
  private prevSpread = 1;
  private widthScale = 1;
  private x = new Float32Array(SAMPLES);
  private y = new Float32Array(SAMPLES);
  private nx = new Float32Array(SAMPLES);
  private ny = new Float32Array(SAMPLES);

  /** Боковой поток разворачивает складку; вертикальный запаздывает относительно движения плеча. */
  update(back: number, vx: number, vy: number, wind: number, submerged: boolean): void {
    this.t += submerged ? 0.2 : 0.43;
    this.prevStream = this.stream;
    this.prevFall = this.fall;
    this.prevSpread = this.spread;

    if (this.back && this.back !== back) {
      // На развороте ткань сначала прячется за плечом, затем расправляется уже за новой спиной.
      this.prevSpread = this.spread = 0.09;
    } else this.spread = lerp(this.spread, 1, 0.22);
    this.back = back;

    const drag = submerged ? 0.66 : 1;
    const speed = Math.abs(vx) / 3.3 + clamp(wind * back, -1, 1) * 0.17;
    this.stream = lerp(this.stream, clamp(speed * drag, 0, 1), Math.abs(vx) > 3.3 ? 0.52 : 0.26);
    this.fall = lerp(this.fall, clamp(vy * 0.085, -0.32, 0.58) * drag, 0.27);
  }

  render(ctx: CanvasRenderingContext2D, ax: number, ay: number, back: number, a: number, floorY: number, color: string, shade: string, outline: string, accent?: string, snowPattern = false, echoPattern = false): void {
    const stream = lerp(this.prevStream, this.stream, a);
    const fall = lerp(this.prevFall, this.fall, a);
    // Может отличаться только при смене позы под меню, когда шаг симуляции остановлен.
    const spread = back === this.back || this.back === 0 ? lerp(this.prevSpread, this.spread, a) : 0.28;
    this.widthScale = 0.62 + 0.38 * spread;
    const { x, y, nx, ny } = this;
    x[0] = ax;
    y[0] = ay;
    const phase = this.t + a * 0.3;
    for (let i = 1; i < SAMPLES; i++) {
      const r = (i - 0.5) / LAST;
      const curl = Math.sin(phase - r * 4.8) * (0.10 + stream * 0.16) * r;
      const angle = clamp(0.30 + (1.04 - stream * 0.64) * r - stream * 0.42 - fall * (0.48 + 0.52 * r) + curl, -0.38, 1.45);
      x[i] = x[i - 1]! + back * Math.cos(angle) * STEP * spread;
      y[i] = Math.min(floorY, Math.max(ay - 1.8, y[i - 1]! + Math.sin(angle) * STEP));
    }
    for (let i = 0; i < SAMPLES; i++) {
      const fr = Math.max(0, i - 1);
      const to = Math.min(LAST, i + 1);
      const dx = x[to]! - x[fr]!;
      const dy = y[to]! - y[fr]!;
      const d = Math.hypot(dx, dy) || 1;
      // Обе ориентации имеют тень с одной и той же стороны полотна.
      nx[i] = -dy * back / d;
      ny[i] = dx * back / d;
    }

    this.fill(ctx, -1, 1, 0.28, outline);
    this.fill(ctx, -1, 1, 0, color);
    this.fill(ctx, -0.09, 1, 0, shade);
    if (accent) {
      // Одна матовая уточная полоса перед косым подрубленным краем.
      const i = LAST - 1;
      const w = WIDTH[i]! * 0.5 * this.widthScale;
      const alpha = ctx.globalAlpha;
      ctx.globalAlpha = alpha * 0.66;
      ctx.beginPath();
      ctx.moveTo(x[i]! - nx[i]! * w * 0.78, y[i]! - ny[i]! * w * 0.78);
      ctx.lineTo(x[i]! + nx[i]! * w * 0.72 + back * 0.37, y[i]! + ny[i]! * w * 0.72);
      ctx.lineWidth = 0.7;
      ctx.strokeStyle = accent;
      ctx.stroke();
      ctx.globalAlpha = alpha;
    }
    if (snowPattern) this.snowHem(ctx);
    if (echoPattern) this.echoHem(ctx);
  }

  /** Мягкая читаемость в тумане; повторяем складку за спрайтом, не залив её ярким цветом. */
  renderLift(ctx: CanvasRenderingContext2D, color: string, shade: string, snowPattern = false, echoPattern = false): void {
    this.fill(ctx, -1, 1, 0, color);
    this.fill(ctx, -0.09, 1, 0, shade);
    if (snowPattern) this.snowHem(ctx);
    if (echoPattern) this.echoHem(ctx);
  }

  /** Two small crosswise woven threads of the Snow trail: always
   * within the already-computed ribbon normals; never alter its
   * trajectory or silhouette. The old default draw path is exact. */
  private snowHem(ctx: CanvasRenderingContext2D): void {
    const { x, y, nx, ny } = this;
    ctx.save();
    for (const [i, color] of [[2, '#d9cfb3'], [4, '#9bb8c5']] as const) {
      const w = WIDTH[i]! * .5 * this.widthScale;
      ctx.beginPath();
      ctx.moveTo(x[i]! - nx[i]! * w * .70, y[i]! - ny[i]! * w * .70);
      ctx.lineTo(x[i]! + nx[i]! * w * .65, y[i]! + ny[i]! * w * .65);
      ctx.strokeStyle = color; ctx.lineWidth = .7; ctx.stroke();
    }
    ctx.restore();
  }

  private echoHem(ctx:CanvasRenderingContext2D):void{
    const {x,y,nx,ny}=this,i=3,w=WIDTH[i]!*0.5*this.widthScale;
    const dx=x[i+1]!-x[i-1]!,dy=y[i+1]!-y[i-1]!,d=Math.hypot(dx,dy)||1,tx=dx/d,ty=dy/d;
    ctx.save();ctx.beginPath();ctx.moveTo(x[i]!-nx[i]!*w*.70-tx*.35,y[i]!-ny[i]!*w*.70-ty*.35);ctx.lineTo(x[i]!+tx*.35,y[i]!+ty*.35);ctx.lineTo(x[i]!+nx[i]!*w*.65-tx*.35,y[i]!+ny[i]!*w*.65-ty*.35);ctx.strokeStyle='#d3a38c';ctx.lineWidth=.7;ctx.stroke();ctx.restore();
  }
  private fill(ctx: CanvasRenderingContext2D, upper: number, lower: number, grow: number, color: string): void {
    const { x, y, nx, ny } = this;
    const sense = Math.sign(x[LAST]! - x[0]!);
    const scale = 0.5 * this.widthScale;
    ctx.beginPath();
    for (let pass = 0; pass < 2; pass++) {
      const order = pass === 0 ? 1 : -1;
      const side = pass === 0 ? upper : lower;
      for (let k = 0; k < SAMPLES; k++) {
        const i = pass === 0 ? k : LAST - k;
        const width = WIDTH[i]! * scale * side - grow * order;
        // Последние доли полотна подрезаны наискось, но конец не заострён.
        const hem = i === LAST && pass === 1 ? -0.48 : 0;
        const px = x[i]! + nx[i]! * width + sense * hem;
        const py = y[i]! + ny[i]! * width;
        if (pass === 0 && k === 0) ctx.moveTo(px, py);
        else if (k === 0 || k === SAMPLES - 1) ctx.lineTo(px, py);
        else {
          const j = i + order;
          const w = WIDTH[j]! * scale * side - grow * order;
          ctx.quadraticCurveTo(px, py, (px + x[j]! + nx[j]! * w) / 2, (py + y[j]! + ny[j]! * w) / 2);
        }
      }
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }
}
