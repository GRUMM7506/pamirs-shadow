/** Абстракция действий поверх клавиатуры, геймпада и тача + запись/воспроизведение. */

export const ACTIONS = [
  'left',
  'right',
  'up',
  'down',
  'jump',
  'attack',
  'dash',
  'light',
  'cast',
  'map',
  'pause',
  'confirm',
  'back',
  'heal',
] as const;
export type Action = (typeof ACTIONS)[number];
export const BIT: Record<Action, number> = Object.fromEntries(ACTIONS.map((a, i) => [a, 1 << i])) as Record<
  Action,
  number
>;

export type Device = 'kb' | 'xbox' | 'ps' | 'touch';

export type Bindings = Record<Action, string[]>;

export const DEFAULT_BINDINGS: Bindings = {
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  jump: ['KeyZ', 'Space', 'KeyK'],
  attack: ['KeyX', 'KeyJ'],
  dash: ['KeyC', 'ShiftLeft', 'KeyL'],
  light: ['KeyV', 'KeyI'],
  cast: ['KeyF', 'KeyU'],
  map: ['Tab', 'KeyM'],
  pause: ['Escape', 'KeyP'],
  confirm: ['Enter', 'Space', 'KeyZ'],
  back: ['Escape', 'Backspace', 'KeyX'],
  heal: ['KeyR', 'KeyO'],
};

/** Стандартная раскладка Gamepad API: индекс кнопки → действия. */
const PAD_MAP: [number, Action[]][] = [
  [0, ['jump', 'confirm']],
  [1, ['back', 'dash']],
  [2, ['attack']],
  [3, ['cast']],
  [4, ['heal']],
  [5, ['dash']],
  [6, ['light']],
  [7, ['dash']],
  [8, ['map']],
  [9, ['pause']],
  [12, ['up']],
  [13, ['down']],
  [14, ['left']],
  [15, ['right']],
];

export class Input {
  cur = 0;
  prev = 0;
  /** Нажатия, случившиеся между тиками, чтобы не терять быстрые тапы. */
  private latch = 0;
  private keys = new Set<string>();
  touchMask = 0;
  /** Очередь масок по одной на тик (касание пункта меню → «вниз, вниз, выбрать»). */
  queue: number[] = [];
  bindings: Bindings = structuredCloneBindings(DEFAULT_BINDINGS);
  device: Device = 'kb';
  /** Запись ввода (маска на каждый тик). */
  recording: number[] | null = null;
  playback: ArrayLike<number> | null = null;
  playIndex = 0;
  /** Ожидание переназначения клавиши. */
  rebindCallback: ((code: string) => void) | null = null;
  anyKeyCallback: (() => void) | null = null;
  private attached = false;
  frame = 0;

  attach(target: Window): void {
    if (this.attached) return;
    this.attached = true;
    target.addEventListener('keydown', (e) => {
      if (this.rebindCallback) {
        e.preventDefault();
        const cb = this.rebindCallback;
        this.rebindCallback = null;
        cb(e.code);
        return;
      }
      if (e.code === 'Tab' || e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
      // автоповтор клавиши, чьё нажатие игра не видела (её нажали в текстовом поле), — не нажатие
      if (e.repeat && !this.keys.has(e.code)) return;
      if (!e.repeat) this.latch |= this.maskForCode(e.code);
      this.keys.add(e.code);
      this.device = 'kb';
      this.anyKeyCallback?.();
    });
    target.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });
    target.addEventListener('blur', () => this.keys.clear());
  }

  private maskForCode(code: string): number {
    let m = 0;
    for (const a of ACTIONS) if (this.bindings[a].includes(code)) m |= BIT[a];
    return m;
  }

  private pollPad(): number {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return 0;
    let m = 0;
    const pads = navigator.getGamepads();
    for (const p of pads) {
      if (!p) continue;
      let used = false;
      for (const [idx, acts] of PAD_MAP) {
        const b = p.buttons[idx];
        if (b && (b.pressed || b.value > 0.5)) {
          for (const a of acts) m |= BIT[a];
          used = true;
        }
      }
      const ax = p.axes[0] ?? 0;
      const ay = p.axes[1] ?? 0;
      if (ax < -0.4) m |= BIT.left;
      if (ax > 0.4) m |= BIT.right;
      if (ay < -0.5) m |= BIT.up;
      if (ay > 0.5) m |= BIT.down;
      if (Math.abs(ax) > 0.4 || Math.abs(ay) > 0.5) used = true;
      if (used) {
        const id = p.id.toLowerCase();
        this.device = /054c|playstation|dualshock|dualsense|wireless controller/.test(id) ? 'ps' : 'xbox';
        this.anyKeyCallback?.();
      }
    }
    return m;
  }

  /** Вызывается один раз за фиксированный тик. */
  poll(): void {
    this.prev = this.cur;
    this.frame++;
    if (this.playback) {
      this.cur = this.playIndex < this.playback.length ? this.playback[this.playIndex++]! : 0;
      return;
    }
    let m = this.latch;
    this.latch = 0;
    if (this.queue.length) m |= this.queue.shift()!;
    for (const code of this.keys) m |= this.maskForCode(code);
    m |= this.pollPad();
    m |= this.touchMask;
    this.cur = m;
    if (this.recording) this.recording.push(m);
  }

  /** Тач: короткое касание между тиками не теряется. */
  latchBits(m: number): void {
    this.latch |= m;
  }

  /** Задать маску напрямую (для тестов/бота). */
  feed(mask: number): void {
    this.prev = this.cur;
    this.cur = mask;
    this.frame++;
  }

  down(a: Action): boolean {
    return (this.cur & BIT[a]) !== 0;
  }
  pressed(a: Action): boolean {
    return (this.cur & BIT[a]) !== 0 && (this.prev & BIT[a]) === 0;
  }
  released(a: Action): boolean {
    return (this.cur & BIT[a]) === 0 && (this.prev & BIT[a]) !== 0;
  }
  axisX(): number {
    return (this.down('right') ? 1 : 0) - (this.down('left') ? 1 : 0);
  }
  axisY(): number {
    return (this.down('down') ? 1 : 0) - (this.down('up') ? 1 : 0);
  }
  /** Сбросить «нажатия», чтобы кнопка из меню не сработала в игре. */
  consume(): void {
    this.prev = this.cur | this.prev;
  }
  clearKeys(): void {
    this.keys.clear();
    this.latch = 0;
    this.cur = 0;
    this.prev = 0;
  }
}

export function structuredCloneBindings(b: Bindings): Bindings {
  const out = {} as Bindings;
  for (const a of ACTIONS) out[a] = [...b[a]];
  return out;
}

/** Человеческое имя клавиши для подсказок. */
export function keyLabel(code: string): string {
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  const map: Record<string, string> = {
    ArrowLeft: '←',
    ArrowRight: '→',
    ArrowUp: '↑',
    ArrowDown: '↓',
    Space: 'Пробел',
    ShiftLeft: 'Shift',
    ShiftRight: 'Shift',
    Escape: 'Esc',
    Enter: 'Enter',
    Tab: 'Tab',
    Backspace: 'Bksp',
    ControlLeft: 'Ctrl',
  };
  return map[code] ?? code;
}

const PAD_LABELS: Record<'xbox' | 'ps', Partial<Record<Action, string>>> = {
  xbox: { jump: 'A', attack: 'X', dash: 'RT', cast: 'Y', light: 'LT', heal: 'LB', map: 'View', pause: 'Menu', confirm: 'A', back: 'B' },
  ps: { jump: '✕', attack: '□', dash: 'R2', cast: '△', light: 'L2', heal: 'L1', map: 'Share', pause: 'Options', confirm: '✕', back: '○' },
};
const TOUCH_LABELS: Partial<Record<Action, string>> = {
  jump: 'Прыжок',
  attack: 'Удар',
  dash: 'Рывок',
  cast: 'Луч',
  light: 'Свет',
  heal: 'Вдох',
  map: 'Карта',
  pause: 'Пауза',
  up: '↑',
  down: '↓',
};

export function actionLabel(input: Input, a: Action): string {
  if (input.device === 'xbox' || input.device === 'ps') {
    const l = PAD_LABELS[input.device][a];
    if (l) return l;
    if (a === 'up') return '↑';
    if (a === 'down') return '↓';
  }
  if (input.device === 'touch') return TOUCH_LABELS[a] ?? a;
  const code = input.bindings[a][0];
  return code ? keyLabel(code) : '?';
}

/** Подставить кнопки в текст подсказки: «{jump} — прыжок» → «Z — прыжок». */
export function fillKeys(text: string, input: Input): string {
  return text.replace(/\{([a-z]+)\}/g, (m, a: string) => ((ACTIONS as readonly string[]).includes(a) ? actionLabel(input, a as Action) : m));
}
