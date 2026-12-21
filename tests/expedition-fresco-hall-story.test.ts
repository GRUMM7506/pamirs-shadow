import { afterEach, expect, test, vi } from 'vitest';
import { FRAME, TILE } from '../src/config';
import { Input } from '../src/engine/input';
import { Tilemap } from '../src/engine/tilemap';
import type { Game } from '../src/game/game';
import { Fresco, FrescoModal } from '../src/game/entities/npcs';
import { FRESCOES, FRESCO_IDS, trueEnding } from '../src/game/lore';
import type { Play } from '../src/game/play';
import { deserialize, newSave, serialize } from '../src/game/save';
import { frescoClose, frescoCount, frescoProgress, frescoTranscription } from '../src/story/expedition-fresco';
import { setLang } from '../src/ui/i18n';
import { PauseMenu } from '../src/ui/pause';
import { beginTapFrame } from '../src/ui/taps';
import { TouchControls } from '../src/ui/touch';
import { mask } from './helpers';

const mode = vi.hoisted(() => ({ expedition: true, atlas: false }));
vi.mock('../src/world/expedition-mode', () => mode);
vi.hoisted(() => {
  const sink: unknown = new Proxy(function () {}, {
    get: (_t, k) => k === Symbol.toPrimitive ? () => 0 : k === 'length' ? 0 : sink,
    set: () => true, apply: () => sink, construct: () => sink as object,
  });
  (globalThis as { OffscreenCanvas?: unknown }).OffscreenCanvas ??= sink;
  (globalThis as { document?: unknown }).document ??= sink;
});
afterEach(() => { mode.expedition = true; setLang('ru'); });

const A = 'ruins_hall_a', B = 'ruins_hall_b';
const def = { id: 'r_frescoes', x: -21, y: 3, w: 3, h: 2, footprint: ['111', '100'] };
function fixture(save = newSave()) {
  const map = new Tilemap(90, 34), input = new Input(), recorded: string[] = [];
  const state = {
    map, input, save, def,
    light: 0, lighting: false,
    modal: null as FrescoModal | PauseMenu | null,
    player: { cx: 0, cy: 0, bottom: 0, state: 'normal', onGround: true },
    parts: { spawn: vi.fn() }, rng: { range: () => 0 }, lightLayer: { add: vi.fn() },
    autosave: () => recorded.push(serialize(save)),
  };
  const p = state as unknown as Play;
  const a = new Fresco(p, 8, 22, A), b = new Fresco(p, 76, 10, B);
  const stand = (panel: Fresco, floor: number, dx = 0) => {
    state.player.cx = panel.cx + dx;
    state.player.bottom = floor * TILE;
    state.player.cy = state.player.bottom - 13;
  };
  const press = (panel: Fresco) => { input.feed(0); input.feed(mask('up')); panel.update(p); };
  const close = (modal: FrescoModal) => {
    input.feed(0);
    for (let i = 0; i < 31; i++) modal.update(p);
    input.feed(mask('back'));
    modal.update(p);
    expect(modal.done).toBe(true);
    state.modal = null;
  };
  return { map, input, state, a, b, stand, press, close, p, recorded };
}

test.each([[A, B], [B, A]] as const)('both canonical frescoes can be opened unlit, once per ID, in order %s then %s', (first, next) => {
  setLang('en');
  const j = fixture();
  const panel = (id: string) => id === A ? [j.a, 23] as const : [j.b, 11] as const;
  const one = panel(first), two = panel(next);
  j.stand(one[0], one[1]); j.press(one[0]);
  const opened = j.state.modal as FrescoModal;
  expect(opened).toMatchObject({ id: first, fresh: true, expeditionPair: true });
  expect(j.state.save.frescoes).toEqual([first]); // discovery is not deferred until dismissal
  j.close(opened);
  j.press(one[0]);
  const reopened = j.state.modal as FrescoModal;
  expect(reopened.fresh).toBe(false);
  j.close(reopened);
  j.stand(two[0], two[1]); j.press(two[0]);
  expect(j.state.modal).toMatchObject({ id: next, fresh: true, expeditionPair: true });
  expect(j.recorded.map(deserialize).map(s => s.frescoes)).toEqual([[first], [first, next]]);
  const saved = deserialize(j.recorded.at(-1)!);
  expect(saved.abilities).toEqual([]);
  expect(saved.flags).toEqual({});
  expect(j.state.light).toBe(0);
  expect(trueEnding(saved)).toBe(false);
  expect(FRESCO_IDS).toHaveLength(9);
  expect(trueEnding({ ...saved, frescoes: [...FRESCO_IDS] })).toBe(true);
});

test('grounded, normal, unobstructed reading; no prompt particles or discovery through a thin active shutter', () => {
  const j = fixture();
  j.stand(j.a, 23, -20);
  j.state.player.onGround = false;
  j.press(j.a);
  expect(j.state.modal).toBeNull();
  j.state.player.onGround = true;
  j.state.player.state = 'hurt';
  j.press(j.a);
  expect(j.state.modal).toBeNull();
  j.state.player.state = 'normal';
  j.state.parts.spawn.mockClear();
  const shutter = { x: j.a.cx - 8.8, y: j.a.y, w: 0.4, h: 50, oneWay: false, active: true, dx: 0, dy: 0 };
  j.map.solids.push(shutter);
  j.press(j.a);
  expect(j.state.parts.spawn).not.toHaveBeenCalled();
  expect(j.state.modal).toBeNull();
  expect(j.recorded).toEqual([]);
  j.a.lights(j.p);
  expect(j.state.lightLayer.add).not.toHaveBeenCalled();
  shutter.active = false;
  j.a.lights(j.p);
  expect(j.state.lightLayer.add).toHaveBeenLastCalledWith(j.a.cx, j.a.cy + 10, 24, '#ddb58d', 0.15, 0.06, true);
  const oldModal = new PauseMenu();
  j.state.modal = oldModal;
  j.press(j.a);
  expect(j.state.modal).toBe(oldModal);
  j.state.modal = null;
  j.press(j.a);
  expect(j.state.modal).toMatchObject({ id: A, fresh: true });
  j.state.lightLayer.add.mockClear();
  j.a.lights(j.p);
  expect(j.state.lightLayer.add).not.toHaveBeenCalled();
});

test.each([
  ['ru', 'Мастер ламп', 'Ночь без песни', /2 из 9/],
  ['tg', 'Устои чароғсоз', 'Шаби бесуруд', /2 аз 9/],
  ['en', 'The Lamp-Maker', 'A Night Without Song', /2 of 9/],
] as const)('Journal and world modal show the same bounded canon in %s', (lang, a, b, progress) => {
  setLang(lang);
  const world = fixture();
  const open = (panel: Fresco, floor: number) => {
    world.stand(panel, floor);
    world.press(panel);
    const modal = world.state.modal as FrescoModal;
    world.close(modal);
    return modal;
  };
  const inWorld = [open(world.a, 23), open(world.b, 11)];
  expect(inWorld.map(m => m.f.title)).toEqual([a, b]);
  for (const [i, id] of [A, B].entries()) {
    const j = fixture(deserialize(world.recorded.at(-1)!));
    const pause = new PauseMenu();
    pause.page = 'journal';
    pause.sub = FRESCO_IDS.indexOf(id);
    j.state.modal = pause;
    j.input.feed(mask('confirm'));
    pause.update(j.p);
    const modal = j.state.modal as FrescoModal | PauseMenu | null;
    expect(modal).toBeInstanceOf(FrescoModal);
    const entry = modal as FrescoModal;
    expect(entry).toMatchObject({ id, fresh: false, expeditionPair: true });
    expect(entry.f).toEqual(inWorld[i]?.f);
    expect(entry.lines.length).toBeLessThanOrEqual(6);
    expect(j.recorded).toEqual([]);
  }
  expect(frescoProgress([A, B, A, 'unrelated'])).toMatch(progress);
  expect(frescoCount([A, B, A, 'unrelated'])).toBe(2);
  expect(frescoTranscription('ruins_watch', FRESCOES.ruins_watch!, true)).toBe(FRESCOES.ruins_watch);
});

test('Classic keeps its original Russian titles and particle/light contract', () => {
  mode.expedition = false;
  setLang('en');
  const j = fixture();
  j.stand(j.a, 23);
  j.a.lights(j.p);
  expect(j.state.lightLayer.add).toHaveBeenCalledWith(j.a.cx, j.a.cy + 10, 44, '#ffd46b', 0.22, 0.12);
  j.press(j.a);
  expect(j.state.modal).toMatchObject({ f: FRESCOES[A], expeditionPair: false });
  expect(j.state.save.frescoes).toEqual([A]);
});

test('pair reading drops mobile attack/stick mode and real TouchControls sends a new tap to Confirm', () => {
  const win = new EventTarget();
  vi.stubGlobal('window', win);
  try {
    const canvas = new EventTarget();
    const j = fixture();
    // Start in the game control state and clear the previous rendered tap layout.
    beginTapFrame(); beginTapFrame();
    const scene = { id: 'Play', has: () => true, modal: null as FrescoModal | null };
    const controls = new TouchControls({
      input: j.input, scene, settings: { touchSize: 1, touchOffsetX: 0, touchOffsetY: 0, vibrate: false },
    } as unknown as Game, canvas as unknown as HTMLCanvasElement);
    controls.attach();
    expect(controls.buttons().some(b => b.id === 'attack')).toBe(true);
    j.stand(j.b, 11);
    j.press(j.b);
    const reader = j.state.modal as FrescoModal;
    scene.modal = reader;
    expect(reader.quietHud).toBe(true);
    expect(controls.advanceMode()).toBe(true);
    expect(controls.buttons()).toEqual([]);
    j.input.feed(0);
    for (let i = 0; i < 32; i++) reader.update(j.p);
    const touch = (type: string) => canvas.dispatchEvent(Object.assign(new Event(type, { cancelable: true }),
      { pointerType: 'touch', pointerId: 7, clientX: 326 + FRAME.il, clientY: 234 + FRAME.it }));
    touch('pointerdown');
    j.input.poll();
    expect(j.input.device).toBe('touch');
    expect(j.input.pressed('confirm')).toBe(true);
    expect(j.input.pressed('attack')).toBe(false);
    reader.update(j.p);
    touch('pointerup');
    expect(reader.done).toBe(true);
    scene.modal = new FrescoModal(B, FRESCOES[B]!, true); // Classic or any ordinary fresco
    expect(scene.modal.quietHud).toBe(false);
    expect(controls.advanceMode()).toBe(false);
    expect(controls.buttons().some(b => b.id === 'attack')).toBe(true);
  } finally { vi.unstubAllGlobals(); }
});

test('touch Confirm on a reread returns to the same journal selection; native buttons stay valid', () => {
  const j = fixture();
  j.state.save.frescoes = [A, B];
  setLang('tg');
  expect(frescoClose()).toBe('Пӯшидан');
  const pause = new PauseMenu();
  pause.page = 'journal';
  pause.sub = FRESCO_IDS.indexOf(B);
  j.state.modal = pause;
  j.input.feed(mask('confirm'));
  pause.update(j.p);
  const opened = j.state.modal as FrescoModal | PauseMenu | null;
  expect(opened).toBeInstanceOf(FrescoModal);
  const modal = opened as FrescoModal;
  expect(modal.tapAdvance).toBe(true);
  j.input.feed(0);
  for (let i = 0; i < 32; i++) modal.update(j.p);
  j.input.setDevice('touch');
  j.input.feed(mask('confirm')); // same BIT sent by the real pointer path above
  modal.update(j.p);
  expect(j.state.modal).toBe(pause);
  expect(pause.sub).toBe(FRESCO_IDS.indexOf(B));
  for (const [device, button] of [['xbox', 'confirm'], ['ps', 'back'], ['kb', 'back']] as const) {
    const reader = new FrescoModal(B, FRESCOES[B]!, false, true);
    j.input.setDevice(device);
    j.input.feed(0);
    for (let i = 0; i < 32; i++) reader.update(j.p);
    j.input.feed(mask(button));
    reader.update(j.p);
    expect(reader.done).toBe(true);
  }
  expect(j.recorded).toEqual([]);
});
