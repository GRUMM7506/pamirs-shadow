/**
 * Пункты меню, нарисованные в последнем кадре, — чтобы на телефоне по ним можно было просто нажать.
 * Каждый пункт помнит якорь (ax, ay): пункты одного списка делят ax (вертикальный список)
 * или ay (строка «Да / Нет»).
 */
export interface TapItem {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  ax: number;
  ay: number;
  sel: boolean;
  /** Справа от valueX — зона значения (ползунок, переключатель): касание = влево/вправо. */
  valueX?: number;
  /** Первое касание только выделяет, второе — выбирает (лавка: не купить случайно). */
  twoStep?: boolean;
  /** Только выделить (вкладки). */
  noConfirm?: boolean;
  preciseY?: boolean;
  /** Сдвиг опорного кадра, в котором нарисован пункт (ставит addTap). */
  dx?: number;
  dy?: number;
}

let cur: TapItem[] = [];
let last: TapItem[] = [];

/** Подпись «Действие» над предметом или жителем: на телефоне её можно нажать пальцем (координаты кадра HUD). */
interface PromptTap {
  x: number;
  y: number;
  w: number;
  h: number;
}
let curPrompts: PromptTap[] = [];
let lastPrompts: PromptTap[] = [];

export function addPrompt(x: number, y: number, w: number, h: number): void {
  curPrompts.push({ x, y, w, h });
}

export function hitPrompt(x: number, y: number): boolean {
  return lastPrompts.some((p) => x >= p.x - PAD_X && x <= p.x + p.w + PAD_X && y >= p.y - PAD_Y && y <= p.y + p.h + PAD_Y);
}

let offX = 0;
let offY = 0;

/** Меню рисуются в опорном кадре со сдвигом: пункт запоминает сдвиг, касание пересчитывается в его координаты. */
export function setTapOffset(x: number, y: number): void {
  offX = x;
  offY = y;
}

export function addTap(it: TapItem): void {
  it.dx = offX;
  it.dy = offY;
  cur.push(it);
}

/** Последний добавленный пункт (чтобы расширить строку настроек до значения). */
export function lastTap(): TapItem | undefined {
  return cur[cur.length - 1];
}

/** Забыть пункты, нарисованные в этом кадре до сих пор: поверх них открылось окно со своим списком. */
export function dropTaps(): void {
  cur = [];
}

/** Вызывается в начале каждого кадра рендера. */
export function beginTapFrame(): void {
  last = cur;
  cur = [];
  lastPrompts = curPrompts;
  curPrompts = [];
}

export function tapItems(): readonly TapItem[] {
  return last;
}

/** Невидимая кайма вокруг пункта: палец толще строки. */
const PAD_X = 6;
const PAD_Y = 5;

/**
 * Пункт под пальцем. Каймы соседей перекрываются, поэтому берётся не первый по списку, а ближайший:
 * раньше верх строки и левый край вкладки доставались предыдущему пункту.
 */
export function hitTap(x: number, y: number): TapItem | undefined {
  let best: TapItem | undefined;
  let near = Infinity;
  for (const i of last) {
    const lx = x - (i.dx ?? 0);
    const ly = y - (i.dy ?? 0);
    const dx = Math.max(i.x0 - lx, lx - i.x1, 0);
    const dy = Math.max(i.y0 - ly, ly - i.y1, 0);
    if (dx > PAD_X || (i.preciseY ? ly < i.y0 || ly >= i.y1 : dy > PAD_Y)) continue;
    const d = dx * dx + dy * dy;
    if (d < near) {
      near = d;
      best = i;
    }
  }
  return best;
}

/**
 * Во что превратить касание: последовательность действий (по одному нажатию на тик).
 * Сдвиг выделения к пункту и подтверждение.
 */
export function tapPlan(hit: TapItem, x: number): ('up' | 'down' | 'left' | 'right' | 'confirm')[] {
  x -= hit.dx ?? 0;
  // зона значения: левая половина — «меньше», правая — «больше»
  const arrow = hit.valueX !== undefined && x > hit.valueX ? (x < (hit.valueX + hit.x1) / 2 ? 'left' : 'right') : null;
  if (hit.sel && arrow) return [arrow];
  const v = last.filter((i) => i.ax === hit.ax).sort((a, b) => a.ay - b.ay);
  const h = last.filter((i) => i.ay === hit.ay).sort((a, b) => a.ax - b.ax);
  const out: ('up' | 'down' | 'left' | 'right' | 'confirm')[] = [];
  const move = (g: TapItem[], back: 'up' | 'left', fwd: 'down' | 'right'): boolean => {
    const s = g.findIndex((i) => i.sel);
    if (s < 0) return false;
    const d = g.indexOf(hit) - s;
    for (let k = 0; k < Math.abs(d); k++) out.push(d < 0 ? back : fwd);
    return true;
  };
  if (!move(v, 'up', 'down')) move(h, 'left', 'right');
  if (hit.noConfirm || (hit.twoStep && !hit.sel)) return out;
  // коснулись стрелки значения в невыбранной строке — перейти к ней и сразу сдвинуть значение
  out.push(arrow ?? 'confirm');
  return out;
}
