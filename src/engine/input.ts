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

/**
 * Три привычные раскладки работают одновременно:
 *   стрелки + Z X C V F · WASD + мышь (Пробел, ЛКМ, ПКМ / Shift, E, Q) · WASD + J K L I U.
 * Кнопки мыши — коды Mouse0 (левая), Mouse1 (колесо), Mouse2 (правая), Mouse3/Mouse4 (боковые).
 */
export const DEFAULT_BINDINGS: Bindings = {
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  jump: ['KeyZ', 'Space', 'KeyK'],
  attack: ['KeyX', 'Mouse0', 'KeyJ'],
  dash: ['KeyC', 'Mouse2', 'ShiftLeft', 'KeyL'],
  light: ['KeyV', 'KeyE', 'KeyI'],
  cast: ['KeyF', 'KeyQ', 'KeyU'],
  map: ['Tab', 'KeyM'],
  pause: ['Escape', 'KeyP'],
  confirm: ['Enter', 'Space', 'KeyZ'],
  back: ['Escape', 'Backspace', 'KeyX'],
  heal: ['KeyR', 'KeyO'],
};

/** Что добавилось к раскладке по умолчанию в версии N: старые сохранённые настройки получают это при загрузке. */
export const BINDINGS_VERSION = 2;
const ADDED: [number, Action, string][] = [
  [2, 'attack', 'Mouse0'],
  [2, 'dash', 'Mouse2'],
  [2, 'light', 'KeyE'],
  [2, 'cast', 'KeyQ'],
];

/** Дополнить сохранённую раскладку новыми клавишами по умолчанию (если они ещё никем не заняты). */
export function upgradeBindings(b: Bindings, from: number): void {
  for (const [ver, a, code] of ADDED) {
    if (ver <= from) continue;
    if (ACTIONS.some((x) => b[x].includes(code))) continue;
    b[a].push(code);
  }
}

/**
 * Набор клавиш для подсказок: 0 — стрелки + Z X C, 1 — WASD + мышь, 2 — WASD + J K L.
 * Определяется по тому, что игрок нажимает на самом деле (или задаётся в настройках).
 */
export type KeyStyle = 0 | 1 | 2;
/** К какому набору относится клавиша: 'w' — WASD (оба набора с WASD). Остальные — общие. */
const STYLE_OF: Record<string, KeyStyle | 'w'> = {
  ArrowLeft: 0,
  ArrowRight: 0,
  ArrowUp: 0,
  ArrowDown: 0,
  KeyZ: 0,
  KeyX: 0,
  KeyC: 0,
  KeyV: 0,
  KeyF: 0,
  KeyA: 'w',
  KeyD: 'w',
  KeyW: 'w',
  KeyS: 'w',
  Space: 'w',
  Mouse0: 1,
  Mouse1: 1,
  Mouse2: 1,
  Mouse3: 1,
  Mouse4: 1,
  ShiftLeft: 1,
  KeyE: 1,
  KeyQ: 1,
  KeyJ: 2,
  KeyK: 2,
  KeyL: 2,
  KeyI: 2,
  KeyU: 2,
  KeyO: 2,
};
function fitsStyle(code: string, style: KeyStyle): boolean {
  const st = STYLE_OF[code];
  return st === undefined || st === style || (st === 'w' && style > 0);
}
const MOVE: ReadonlySet<Action> = new Set<Action>(['left', 'right', 'up', 'down']);
/** Действия игры (не меню): по ним определяется набор клавиш. */
const PLAY_ACTIONS: readonly Action[] = ['left', 'right', 'up', 'down', 'jump', 'attack', 'dash', 'light', 'cast', 'heal'];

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
  /** Opt-in confirmation for gestures whose commit must not treat a lost input as a release. */
  lightCancelRevision = 0;
  private pendingLightRelease = false;
  private lightReleaseFrame = -1;
  private litPad: {index:number;id:string} | null = null;
  /** Набор клавиш для подсказок и последний набор с WASD (мышь или J K L). */
  keyStyle: KeyStyle = 0;
  /** Движение на стрелках (иначе WASD): может не совпадать с набором ударов — «стрелки + J K L». */
  moveArrows = true;
  private wasdStyle: KeyStyle = 1;
  /** Набор задан в настройках — по нажатиям не меняется. */
  styleLocked = false;
  /** Какой клавишей игрок в последний раз делал действие (её и показывает подсказка). */
  lastUsed: Partial<Record<Action, string>> = {};
  /** Растёт, когда подписи кнопок могли измениться: по нему подсказки на экране обновляют текст. */
  labelRev = 0;
  /** Мышь управляет героем (удар, рывок на кнопках мыши); выключается в настройках. */
  mouseEnabled = true;

  attach(target: Window): void {
    if (this.attached) return;
    this.attached = true;
    target.addEventListener('keydown', (e) => {
      if (this.rebindCallback) {
        e.preventDefault();
        // автоповтор клавиши, которой выбрали строку (держали Enter), — не новое нажатие
        if (e.repeat) return;
        const cb = this.rebindCallback;
        this.rebindCallback = null;
        cb(e.code);
        return;
      }
      if (e.code === 'Tab' || e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
      // автоповтор клавиши, чьё нажатие игра не видела (её нажали в текстовом поле), — не нажатие
      if (e.repeat && !this.keys.has(e.code)) return;
      if (!e.repeat) {
        this.latch |= this.maskForCode(e.code);
        this.noteUse(e.code);
      }
      this.keys.add(e.code);
      this.setDevice('kb');
      this.anyKeyCallback?.();
    });
    target.addEventListener('keyup', (e) => this.releaseCode(e.code,true));
    target.addEventListener('blur', () => {
      this.keys.clear();
      this.cancelLightGesture();
    });
  }

  /** Клавиатура, геймпад или тач: смена устройства меняет подписи кнопок. */
  setDevice(d: Device): void {
    if (d === this.device) return;
    this.device = d;
    this.labelRev++;
  }

  /** Запомнить, чем игрок играет: клавиша действия и набор клавиш для подсказок. */
  private noteUse(code: string): void {
    let move = false;
    let act = false;
    for (const a of PLAY_ACTIONS) {
      if (!this.bindings[a].includes(code)) continue;
      if (MOVE.has(a)) move = true;
      else act = true;
      if (this.lastUsed[a] !== code) {
        this.lastUsed[a] = code;
        this.labelRev++;
      }
    }
    if (this.styleLocked) return;
    const st = STYLE_OF[code];
    if (st === undefined) return;
    let arrows = this.moveArrows;
    let style = this.keyStyle;
    if (move && (st === 0 || st === 'w')) {
      arrows = st === 0;
      // сменил стрелки на WASD (или обратно) — скорее всего, и остальное под ту же руку
      if (arrows !== this.moveArrows) style = arrows ? 0 : this.wasdStyle;
    }
    // Пробел годится и к мыши, и к J K L — набор не выбирает. Клик при игре на стрелках — тоже:
    // чаще всего это щелчок по окну, а не смена рук (сама кнопка в подсказке всё равно покажется)
    if (act && st !== 'w' && !(arrows && code.startsWith('Mouse'))) style = st;
    this.setStyle(style, arrows);
  }

  private setStyle(style: KeyStyle, arrows: boolean): void {
    if (style === this.keyStyle && arrows === this.moveArrows) return;
    this.keyStyle = style;
    this.moveArrows = arrows;
    if (style !== 0) this.wasdStyle = style;
    // клавиши прошлого набора больше не показываем
    for (const a of PLAY_ACTIONS) {
      const c = this.lastUsed[a];
      if (c && !fitsStyle(c, MOVE.has(a) ? this.moveStyle() : style)) this.lastUsed[a] = undefined;
    }
    this.labelRev++;
  }

  /** Набор, из которого берутся клавиши движения: стрелки или WASD. */
  private moveStyle(): KeyStyle {
    return this.moveArrows ? 0 : this.wasdStyle;
  }

  /** Задать набор клавиш (настройки, первый запуск). */
  setKeyStyle(st: KeyStyle, locked: boolean): void {
    if (locked !== this.styleLocked) this.labelRev++;
    this.styleLocked = locked;
    this.setStyle(st, st === 0);
  }

  /** Клавиша действия, которую показать игроку: та, которой он играет, или из его набора клавиш. */
  shownCode(a: Action): string | undefined {
    const list = this.bindings[a];
    const lu = this.lastUsed[a];
    // авто: чем игрок делал это в последний раз — то и показать (движение и удары могут быть из разных наборов)
    if (!this.styleLocked && lu && list.includes(lu)) return lu;
    return this.codeFor(a, MOVE.has(a) ? this.moveStyle() : this.keyStyle) ?? list[0];
  }

  /**
   * Клавиша действия в наборе `style`. Своя клавиша игрока (не из наборов, стоит первой) важнее набора;
   * дальше — клавиша именно этого набора, потом общая (WASD и Пробел для обоих наборов с WASD).
   */
  codeFor(a: Action, style: KeyStyle): string | undefined {
    const list = this.bindings[a];
    const first = list[0];
    if (first && STYLE_OF[first] === undefined) return first;
    return list.find((c) => STYLE_OF[c] === style) ?? list.find((c) => fitsStyle(c, style));
  }

  /** Кнопка мыши нажата (0 левая, 1 колесо, 2 правая, 3–4 боковые). true — игра её забрала. */
  mouseDown(button: number): boolean {
    const code = `Mouse${button}`;
    if (this.rebindCallback) {
      const cb = this.rebindCallback;
      this.rebindCallback = null;
      cb(code);
      return true;
    }
    if (!this.mouseEnabled) return false;
    const m = this.maskForCode(code);
    if (!m) return false;
    this.latch |= m;
    this.keys.add(code);
    this.noteUse(code);
    this.setDevice('kb');
    this.anyKeyCallback?.();
    return true;
  }

  mouseUp(button: number, deliberate = true): void {
    this.releaseCode(`Mouse${button}`,deliberate);
  }

  private releaseCode(code:string, deliberate:boolean):void {
    const existed=this.keys.delete(code);
    if(!existed||!this.bindings.light.includes(code))return;
    if(!deliberate){this.cancelLightGesture();return;}
    if(!this.bindings.light.some(k=>this.keys.has(k)))this.noteLightRelease();
  }

  /** Used by the adapters only after an actual release of an observed Light hold. */
  noteLightRelease():void {this.pendingLightRelease=true;}

  /** Blur, off-button or cancelled touch are explicitly not confirmation. */
  cancelLightGesture():void {
    this.pendingLightRelease=false;
    this.lightReleaseFrame=-1;
    this.lightCancelRevision++;
  }

  deliberateLightRelease():boolean {return this.lightReleaseFrame===this.frame;}

  private sampleLightRelease():void {
    if(!this.pendingLightRelease)return;
    if(this.released('light'))this.lightReleaseFrame=this.frame;
    // Real up and new down in one poll are not a continuous hold. The raw
    // action remains unchanged; only the opt-in gesture resets.
    else if(this.down('light'))this.cancelLightGesture();
    this.pendingLightRelease=false;
  }

  /** Отпустить все кнопки мыши (открылось меню, окно потеряло фокус). */
  releaseMouse(): void {
    for (let b = 0; b < 5; b++) this.releaseCode(`Mouse${b}`,false);
  }

  private maskForCode(code: string): number {
    let m = 0;
    for (const a of ACTIONS) if (this.bindings[a].includes(code)) m |= BIT[a];
    return m;
  }

  private pollPad(): number {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) {
      if(this.litPad){this.litPad=null;this.cancelLightGesture();}
      return 0;
    }
    let m = 0;
    const pads = navigator.getGamepads();
    const previous=this.litPad;
    if(previous){
      const pad=pads[previous.index];
      const light=pad?.buttons[6];
      if(!pad||!pad.connected||pad.id!==previous.id||!light){this.litPad=null;this.cancelLightGesture();}
      else if(!light.pressed&&light.value<=.5){this.litPad=null;this.noteLightRelease();}
    }
    for (const p of pads) {
      if (!p) continue;
      let used = false;
      for (const [idx, acts] of PAD_MAP) {
        const b = p.buttons[idx];
        if (b && (b.pressed || b.value > 0.5)) {
          if(idx===6&&p.connected&&!this.litPad)this.litPad={index:p.index,id:p.id};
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
        this.setDevice(/054c|playstation|dualshock|dualsense|wireless controller/.test(id) ? 'ps' : 'xbox');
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
      this.pendingLightRelease=false; // recorded bit edges are not physical confirmation
      return;
    }
    let m = this.latch;
    this.latch = 0;
    if (this.queue.length) m |= this.queue.shift()!;
    for (const code of this.keys) m |= this.maskForCode(code);
    m |= this.pollPad();
    m |= this.touchMask;
    this.cur = m;
    this.sampleLightRelease();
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
    this.sampleLightRelease();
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
    this.cancelLightGesture();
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
    ControlRight: 'Ctrl',
    AltLeft: 'Alt',
    AltRight: 'Alt',
    Mouse0: 'ЛКМ',
    Mouse1: 'Колесо',
    Mouse2: 'ПКМ',
    Mouse3: 'Мышь 4',
    Mouse4: 'Мышь 5',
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
  const code = input.shownCode(a);
  return code ? keyLabel(code) : '?';
}

/** Подставить кнопки в текст подсказки: «{jump} — прыжок» → «Z — прыжок». */
export function fillKeys(text: string, input: Input): string {
  return text.replace(/\{([a-z]+)\}/g, (m, a: string) => ((ACTIONS as readonly string[]).includes(a) ? actionLabel(input, a as Action) : m));
}
