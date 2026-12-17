/**
 * Лента на ветру: цепочка точек (интегратор Верле). Шарф героя тянется за шеей, провисает,
 * полощется на бегу и взлетает при падении. Только картинка — на игру не влияет и случайность не трогает.
 */
import { HD } from './hd';

export class Ribbon {
  readonly n: number;
  private x: Float32Array;
  private y: Float32Array;
  private px: Float32Array;
  private py: Float32Array;
  /** Положения на прошлом шаге — для сглаживания между шагами симуляции. */
  private ox: Float32Array;
  private oy: Float32Array;
  private rx: Float32Array;
  private ry: Float32Array;
  private t = 0;
  private back = 0;

  constructor(
    n: number,
    private seg: number,
    private w0: number,
    private w1: number,
  ) {
    this.n = n;
    this.x = new Float32Array(n);
    this.y = new Float32Array(n);
    this.px = new Float32Array(n);
    this.py = new Float32Array(n);
    this.ox = new Float32Array(n);
    this.oy = new Float32Array(n);
    this.rx = new Float32Array(n);
    this.ry = new Float32Array(n);
  }

  /** Сложить ленту в точку привязки (телепорт, новая комната). */
  reset(ax: number, ay: number, dir: number): void {
    for (let i = 0; i < this.n; i++) {
      this.x[i] = this.px[i] = this.ox[i] = ax - dir * i * this.seg * 0.5;
      this.y[i] = this.py[i] = this.oy[i] = ay + i * this.seg * 0.8;
    }
  }

  /**
   * Шаг симуляции. (ax, ay) — узел у шеи; back — куда «назад» (−направление взгляда);
   * wind — ветер комнаты; floorY — ниже не падать (земля под ногами).
   */
  update(ax: number, ay: number, back: number, wind: number, floorY: number): void {
    const { x, y, px, py, n, seg } = this;
    this.t++;
    // Разворот проходит через инерцию ткани, без щелчка на другую сторону.
    this.back += (back - this.back) * 0.18;
    this.ox.set(x);
    this.oy.set(y);
    // слишком далеко от привязки (смена комнаты) — не тянуть через весь экран
    if (Math.abs(x[0]! - ax) + Math.abs(y[0]! - ay) > 48) this.reset(ax, ay, -back);
    x[0] = ax;
    y[0] = ay;
    for (let i = 1; i < n; i++) {
      const k = i / (n - 1);
      const vx = (x[i]! - px[i]!) * 0.86;
      // вверх лента сама не летит: рывок узла (приземлился, встал) иначе подбрасывает её выше головы
      const vy = Math.max(-0.9, (y[i]! - py[i]!) * 0.86);
      px[i] = x[i]!;
      py[i] = y[i]!;
      // лёгкая ткань: слабая тяжесть, ветер и постоянное трепетание
      const flutter = Math.sin(this.t * 0.21 + i * 1.1) * 0.05 + Math.sin(this.t * 0.13 + i * 0.7) * 0.04;
      x[i] = x[i]! + vx + this.back * (0.12 + 0.06 * k) + wind * (0.1 + 0.12 * k) + flutter * (0.4 + Math.abs(wind) * 2);
      y[i] = y[i]! + vy + 0.07 + flutter * 0.5;
    }
    // У шеи ткань выходит вбок поверх плеча, затем свободно провисает.
    // Это сохраняет читаемый кончик даже в безветренном покое.
    x[1] = ax + this.back * seg * 0.9;
    y[1] = ay + seg * 0.4;
    for (let it = 0; it < 3; it++) {
      for (let i = 1; i < n; i++) {
        const dx = x[i]! - x[i - 1]!;
        const dy = y[i]! - y[i - 1]!;
        const d = Math.hypot(dx, dy) || 0.001;
        const k = seg / d;
        x[i] = x[i - 1]! + dx * k;
        y[i] = y[i - 1]! + dy * k;
        if (y[i]! > floorY) y[i] = floorY;
      }
    }
  }

  /**
   * Лента с тёмной обводкой и тенью по нижней кромке. accent — поперечные полосы, как на атласе
   * (таджикская ткань с переливом): по ним видно, как шарф перекручивается и полощется.
   */
  render(ctx: CanvasRenderingContext2D, camX: number, camY: number, a: number, color: string, shade: string, outline: string, accent?: string, anchorX?: number, anchorY?: number): void {
    const { n, rx, ry } = this;
    const dx = anchorX === undefined ? 0 : anchorX - (this.ox[0]! + (this.x[0]! - this.ox[0]!) * a - camX);
    const dy = anchorY === undefined ? 0 : anchorY - (this.oy[0]! + (this.y[0]! - this.oy[0]!) * a - camY);
    for (let i = 0; i < n; i++) {
      rx[i] = this.ox[i]! + (this.x[i]! - this.ox[i]!) * a - camX + dx;
      ry[i] = this.oy[i]! + (this.y[i]! - this.oy[i]!) * a - camY + dy;
    }
    const o = 1 / Math.min(2, HD.s) + 0.35;
    this.shape(ctx, o, 0);
    ctx.fillStyle = outline;
    ctx.fill();
    this.shape(ctx, 0, 0);
    ctx.fillStyle = shade;
    ctx.fill();
    // светлая сторона — верхняя половина ленты
    this.shape(ctx, 0, 0.55);
    ctx.fillStyle = color;
    ctx.fill();
    if (accent) this.bands(ctx, accent);
  }

  /** Та же лента одним цветом по точкам последнего render (повторный проход поверх тумана). */
  renderFlat(ctx: CanvasRenderingContext2D, color: string): void {
    this.shape(ctx, 0, 0);
    ctx.fillStyle = color;
    ctx.fill();
  }

  /** Поперечные полосы атласа на нескольких узлах. */
  private bands(ctx: CanvasRenderingContext2D, color: string): void {
    const { n, rx, ry } = this;
    ctx.beginPath();
    for (let i = n - 3; i < n - 1; i++) {
      const tx = rx[i + 1]! - rx[i - 1]!;
      const ty = ry[i + 1]! - ry[i - 1]!;
      const d = Math.hypot(tx, ty) || 1;
      const k = i / (n - 1);
      const w = (this.w0 + (this.w1 - this.w0) * k) * 0.5 * 0.9;
      const nx = (ty / d) * w;
      const ny = (-tx / d) * w;
      // зубец: полоса чуть наискось — так выглядит переход цвета на атласе
      ctx.moveTo(rx[i]! + nx, ry[i]! + ny);
      ctx.lineTo(rx[i]! - nx + (tx / d) * 0.8, ry[i]! - ny + (ty / d) * 0.8);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = 0.9;
    ctx.stroke();
  }

  private shape(ctx: CanvasRenderingContext2D, grow: number, inset: number): void {
    const { n, rx, ry } = this;
    ctx.beginPath();
    // верхняя кромка туда, нижняя обратно
    for (let pass = 0; pass < 2; pass++) {
      for (let j = 0; j < n; j++) {
        const i = pass === 0 ? j : n - 1 - j;
        const i0 = Math.max(0, i - 1);
        const i1 = Math.min(n - 1, i + 1);
        let tx = rx[i1]! - rx[i0]!;
        let ty = ry[i1]! - ry[i0]!;
        const d = Math.hypot(tx, ty) || 1;
        tx /= d;
        ty /= d;
        const k = i / (n - 1);
        const w = (this.w0 + (this.w1 - this.w0) * k) * 0.5;
        // нормаль всегда с одной стороны ленты: при перегибе она не перекручивается
        const nx = ty;
        const ny = -tx;
        const side = pass === 0 ? w + grow : inset > 0 ? w * (1 - inset * 2) : -(w + grow);
        const ex = i === n - 1 ? tx * grow : i === 0 ? -tx * grow : 0;
        const ey = i === n - 1 ? ty * grow : i === 0 ? -ty * grow : 0;
        const x = Math.round((rx[i]! + nx * side + ex) * 2) / 2;
        const y = Math.round((ry[i]! + ny * side + ey) * 2) / 2;
        if (pass === 0 && j === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
    }
    ctx.closePath();
  }
}
