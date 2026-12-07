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
}

let cur: TapItem[] = [];
let last: TapItem[] = [];

export function addTap(it: TapItem): void {
  cur.push(it);
}

/** Последний добавленный пункт (чтобы расширить строку настроек до значения). */
export function lastTap(): TapItem | undefined {
  return cur[cur.length - 1];
}

/** Вызывается в начале каждого кадра рендера. */
export function beginTapFrame(): void {
  last = cur;
  cur = [];
}

export function tapItems(): readonly TapItem[] {
  return last;
}

export function hitTap(x: number, y: number): TapItem | undefined {
  return last.find((i) => x >= i.x0 - 6 && x <= i.x1 + 6 && y >= i.y0 - 3 && y <= i.y1 + 3);
}

/**
 * Во что превратить касание: последовательность действий (по одному нажатию на тик).
 * Сдвиг выделения к пункту и подтверждение.
 */
export function tapPlan(hit: TapItem, x: number): ('up' | 'down' | 'left' | 'right' | 'confirm')[] {
  if (hit.sel && hit.valueX !== undefined && x > hit.valueX) return [x < hit.x1 - 35 ? 'left' : 'right'];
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
  out.push('confirm');
  return out;
}
