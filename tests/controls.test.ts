/** Мышь, наборы клавиш и подсказки, которые показывают то, чем игрок играет на самом деле. */
import { beforeEach, describe, expect, it } from 'vitest';
import { ACTIONS, BINDINGS_VERSION, DEFAULT_BINDINGS, Input, actionLabel, fillKeys, keyLabel, structuredCloneBindings, upgradeBindings, type Bindings } from '../src/engine/input';

type Key = (type: 'keydown' | 'keyup', code: string, repeat?: boolean) => void;
let inp: Input;
let key: Key;

beforeEach(() => {
  const on: Record<string, (e: unknown) => void> = {};
  inp = new Input();
  inp.bindings = structuredCloneBindings(DEFAULT_BINDINGS);
  inp.attach({ addEventListener: (t: string, f: (e: unknown) => void) => (on[t] = f) } as unknown as Window);
  key = (type, code, repeat = false) => on[type]!({ code, repeat, preventDefault: () => undefined });
});

const HINT = '{left} {right} — идти, {jump} — прыжок, {attack} — удар, {dash} — рывок';

describe('подсказки клавиш', () => {
  it('по умолчанию — стрелки и Z X C', () => {
    expect(fillKeys(HINT, inp)).toBe('← → — идти, Z — прыжок, X — удар, C — рывок');
  });

  it('игрок пошёл на WASD — подсказки переходят на WASD и мышь', () => {
    const rev = inp.labelRev;
    key('keydown', 'KeyD');
    expect(inp.keyStyle).toBe(1);
    expect(inp.labelRev).toBeGreaterThan(rev);
    expect(fillKeys(HINT, inp)).toBe('A D — идти, Пробел — прыжок, ЛКМ — удар, ПКМ — рывок');
  });

  it('WASD + J — набор J K L', () => {
    key('keydown', 'KeyA');
    key('keydown', 'KeyJ');
    expect(inp.keyStyle).toBe(2);
    expect(fillKeys(HINT, inp)).toBe('A D — идти, K — прыжок, J — удар, L — рывок');
    // WASD дальше не сбрасывает набор обратно на мышь
    key('keydown', 'KeyW');
    expect(inp.keyStyle).toBe(2);
  });

  it('вернулся на стрелки — подсказки тоже', () => {
    key('keydown', 'KeyD');
    key('keydown', 'ArrowLeft');
    key('keydown', 'ArrowRight');
    expect(inp.keyStyle).toBe(0);
    expect(actionLabel(inp, 'left')).toBe('←');
    expect(actionLabel(inp, 'attack')).toBe('X');
  });

  it('Пробел со стрелками набор не меняет, но прыжок показывает Пробел', () => {
    key('keydown', 'Space');
    expect(inp.keyStyle).toBe(0);
    expect(actionLabel(inp, 'jump')).toBe('Пробел');
    expect(actionLabel(inp, 'attack')).toBe('X');
  });

  it('смешанная игра: показывается клавиша, которой действие делали в последний раз', () => {
    key('keydown', 'ArrowRight');
    key('keydown', 'KeyJ');
    key('keydown', 'ArrowLeft');
    expect(actionLabel(inp, 'attack')).toBe('J');
    expect(actionLabel(inp, 'left')).toBe('←');
  });

  it('автоповтор клавиши набор не трогает', () => {
    key('keydown', 'KeyD', true);
    expect(inp.keyStyle).toBe(0);
  });

  it('набор из настроек не меняется от нажатий', () => {
    inp.setKeyStyle(2, true);
    key('keydown', 'ArrowLeft');
    key('keydown', 'KeyX');
    expect(inp.keyStyle).toBe(2);
    expect(fillKeys(HINT, inp)).toBe('A D — идти, K — прыжок, J — удар, L — рывок');
  });

  it('своя клавиша (первая в списке) важнее набора', () => {
    inp.bindings.attack = ['KeyG', ...inp.bindings.attack];
    expect(actionLabel(inp, 'attack')).toBe('G');
    inp.setKeyStyle(1, false);
    expect(actionLabel(inp, 'attack')).toBe('G');
  });

  it('подписи кнопок мыши', () => {
    expect(['Mouse0', 'Mouse1', 'Mouse2', 'Mouse3', 'Mouse4'].map(keyLabel)).toEqual(['ЛКМ', 'Колесо', 'ПКМ', 'Мышь 4', 'Мышь 5']);
  });
});

describe('мышь', () => {
  it('левая кнопка — удар, правая — рывок; отпускание снимает', () => {
    expect(inp.mouseDown(0)).toBe(true);
    inp.poll();
    expect(inp.pressed('attack')).toBe(true);
    expect(inp.down('attack')).toBe(true);
    inp.mouseDown(2);
    inp.poll();
    expect(inp.pressed('dash')).toBe(true);
    expect(inp.down('attack')).toBe(true);
    inp.mouseUp(0);
    inp.mouseUp(2);
    inp.poll();
    expect(inp.down('attack')).toBe(false);
    expect(inp.down('dash')).toBe(false);
  });

  it('клик показывает кнопку мыши; весь набор «WASD + мышь» — когда игрок возьмётся за WASD', () => {
    inp.mouseDown(0);
    // щелчок по окну при игре на стрелках набор не меняет — но саму кнопку подсказка покажет
    expect(inp.keyStyle).toBe(0);
    expect(actionLabel(inp, 'attack')).toBe('ЛКМ');
    expect(actionLabel(inp, 'dash')).toBe('C');
    expect(actionLabel(inp, 'left')).toBe('←');
    key('keydown', 'KeyA');
    expect(inp.keyStyle).toBe(1);
    expect(actionLabel(inp, 'dash')).toBe('ПКМ');
    expect(actionLabel(inp, 'left')).toBe('A');
    expect(actionLabel(inp, 'right')).toBe('D');
    expect(actionLabel(inp, 'attack')).toBe('ЛКМ');
  });

  it('не бывает «← D»: смена стрелок на WASD меняет всю четвёрку', () => {
    key('keydown', 'KeyD');
    key('keydown', 'ArrowLeft');
    expect(fillKeys('{left} {right}', inp)).toBe('← →');
    key('keydown', 'KeyD');
    expect(fillKeys('{left} {right}', inp)).toBe('A D');
  });

  it('кнопка без действия ничего не делает', () => {
    expect(inp.mouseDown(1)).toBe(false);
    inp.poll();
    expect(ACTIONS.some((a) => inp.down(a))).toBe(false);
  });

  it('выключенная в настройках мышь героем не управляет', () => {
    inp.mouseEnabled = false;
    expect(inp.mouseDown(0)).toBe(false);
    inp.poll();
    expect(inp.down('attack')).toBe(false);
  });

  it('переназначение принимает кнопку мыши (даже если мышь в игре выключена)', () => {
    inp.mouseEnabled = false;
    let got = '';
    inp.rebindCallback = (c) => (got = c);
    expect(inp.mouseDown(3)).toBe(true);
    expect(got).toBe('Mouse3');
    expect(inp.rebindCallback).toBeNull();
  });

  it('потеря фокуса отпускает кнопки', () => {
    inp.mouseDown(0);
    inp.releaseMouse();
    inp.poll();
    inp.poll();
    expect(inp.down('attack')).toBe(false);
  });
});

describe('старые настройки', () => {
  const old = (): Bindings => ({
    ...structuredCloneBindings(DEFAULT_BINDINGS),
    attack: ['KeyX', 'KeyJ'],
    dash: ['KeyC', 'ShiftLeft', 'KeyL'],
    light: ['KeyV', 'KeyI'],
    cast: ['KeyF', 'KeyU'],
  });

  it('получают мышь и E / Q', () => {
    const b = old();
    upgradeBindings(b, 1);
    expect(b.attack).toEqual(['KeyX', 'KeyJ', 'Mouse0']);
    expect(b.dash).toContain('Mouse2');
    expect(b.light).toContain('KeyE');
    expect(b.cast).toContain('KeyQ');
  });

  it('занятую игроком клавишу не отбирают', () => {
    const b = old();
    b.heal = ['KeyE'];
    upgradeBindings(b, 1);
    expect(b.light).not.toContain('KeyE');
    expect(b.heal).toEqual(['KeyE']);
  });

  it('уже обновлённые — не трогают', () => {
    const b = old();
    upgradeBindings(b, BINDINGS_VERSION);
    expect(b.attack).toEqual(['KeyX', 'KeyJ']);
  });
});
