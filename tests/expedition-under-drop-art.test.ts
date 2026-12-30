import { describe, expect, it } from 'vitest';
import { TILE } from '../src/config';
import { expeditionUnderDropArchitecture } from '../src/gfx/expedition-under-drop';
import type { RoomDef } from '../src/world/room';
import { EXPEDITION } from '../src/world/expedition';

function fixture(): RoomDef {
  const rows = Array.from({ length: 51 }, () => '.'.repeat(90));
  rows[0] = '#'.repeat(43) + '????' + '#'.repeat(43);
  rows[23] = '.'.repeat(40) + '#'.repeat(14) + '.'.repeat(36);
  return { id: 'x_drop', zone: 'under', name: 'Ниже карты', x: -13, y: 19,
    w: 3, h: 3, footprint: ['111', '011', '011'], secret: true, rows, ents: [] };
}

function record(room: RoomDef) {
  const paint = expeditionUnderDropArchitecture(room);
  expect(paint).toBeTypeOf('function');
  const chips: { ink: string; x: number; y: number; w: number; h: number }[] = [];
  const ctx = {
    fillStyle: '', save() {}, restore() {}, beginPath() {}, rect() {}, clip() {},
    fillRect(x: number, y: number, w: number, h: number) {
      chips.push({ ink: this.fillStyle, x, y, w, h });
    },
  };
  paint!(ctx as unknown as CanvasRenderingContext2D);
  return chips;
}

describe('the return seam is a grounded interior mineral mark', () => {
  it('paints the underside landmark on the safe approach, not on the hidden roof or the sign', () => {
    const chips = record(fixture());
    expect(chips.some(q => q.ink === '#a67768')).toBe(true);
    expect(Math.max(...chips.map(q => q.y + q.h))).toBe(23 * TILE);
    expect(Math.min(...chips.map(q => q.y))).toBeGreaterThanOrEqual(21 * TILE);
    expect(chips.every(q => q.x >= 43 * TILE && q.x + q.w < 47 * TILE)).toBe(true);
  });

  it('ties a tread to the genuine rock cheek, refusing an unsupported single-pixel face', () => {
    const room = fixture();
    const set = (y: number, x: number, tiles: string) =>
      room.rows[y] = room.rows[y]!.slice(0, x) + tiles + room.rows[y]!.slice(x + tiles.length);
    set(8, 39, '=====');
    set(8, 36, '#');
    set(9, 36, '#');
    expect(record(room).some(({ ink }) => ink === '#5b5058')).toBe(false);
    set(10, 36, '#');
    const pads = record(room).filter(({ ink }) => ink === '#5b5058');
    expect(pads.map(q => [q.x, q.y])).toEqual([[39.5 * TILE - 3, 8 * TILE + 3], [37 * TILE - 2, 8 * TILE + 21]]);
  });

  it('cuts off the far mineral exposure at real stone and gives it no door or lamp', () => {
    const room = fixture();
    for (let y = 22; y < 27; y++)
      room.rows[y] = room.rows[y]!.slice(0, 79) + '#' + '.'.repeat(10);
    room.rows[27] = '.'.repeat(76) + '####' + '.'.repeat(10);
    const ore = record(room).filter(q => q.x > 75 * TILE);
    expect(ore.length).toBeGreaterThan(67);
    expect(ore.every(q => q.x + q.w <= 79 * TILE && q.y >= 22 * TILE && q.y + q.h <= 27 * TILE)).toBe(true);
    room.rows[25] = '.'.repeat(90);
    expect(record(room).some(q => q.x > 75 * TILE)).toBe(false);
  });

  it('moves the fossil onto the stone roof only after the entire east seam is cut', () => {
    const room = fixture();
    const set = (y: number, x: number, tiles: string) =>
      room.rows[y] = room.rows[y]!.slice(0, x) + tiles + room.rows[y]!.slice(x + tiles.length);
    set(22, 79, '###');
    set(25, 89, '#');
    expect(record(room).some(q => q.ink === '#66545a')).toBe(false);
    set(25, 89, '.');
    const face = record(room).filter(q => q.ink === '#66545a');
    expect(face.length).toBeGreaterThan(8);
    expect(face.every(q => q.x >= 79*TILE && q.x + q.w < 83*TILE && q.y>=23*TILE && q.y+q.h<=25*TILE)).toBe(true);
  });

  it('places the cue, seated knees, and fault on the live Expedition room', () => {
    const drop = EXPEDITION.find(r => r.id === 'x_drop');
    expect(drop).toBeDefined();
    const marks = record(drop!);
    expect(marks.some(q => q.ink === '#a67768' && Math.floor(q.y / TILE) >= 21)).toBe(true);
    const roofPads = marks.filter(q => q.ink === '#706068' && q.y === TILE);
    expect(roofPads.map(q => Math.floor((q.x + 3) / TILE))).toEqual([42, 47]);
    const knees = marks.filter(q => q.ink === '#5b5058' && q.y % TILE === 3);
    for (const row of [5, 8, 11, 14, 20])
      expect(knees.some(q => Math.floor(q.y / TILE) === row)).toBe(true);
    expect(marks.some(q => q.ink === '#66545a' && q.x > 79 * TILE)).toBe(true);
    expect(marks.some(q => q.ink === '#645257' && q.x > 75 * TILE)).toBe(false);
    const feet = marks.filter(q => q.ink === '#78666a');
    expect(feet.map(q => [q.x, q.y + q.h])).toEqual([46, 49].map(x => [(x + .5) * TILE - 5, 23 * TILE]));
    for (const x of [46, 49]) {
      expect(drop!.rows[17]![x]).toBe('=');
      expect(drop!.rows[20]![x]).toBe('=');
      expect(drop!.rows[23]![x]).toBe('#');
    }
  });

  it('paints neither a Classic/Roots lookalike nor floating art when the real support is absent', () => {
    const shutter = fixture();
    shutter.rows[0] = '#'.repeat(90);
    expect(expeditionUnderDropArchitecture(shutter)).toBeUndefined();
    const noSupport = fixture();
    noSupport.rows[23] = '.'.repeat(90);
    expect(expeditionUnderDropArchitecture(noSupport)).toBeUndefined();
    expect(expeditionUnderDropArchitecture({ ...fixture(), id: 'k_root' })).toBeUndefined();
    expect(expeditionUnderDropArchitecture({ ...fixture(), w: 1, h: 1, footprint: ['1'] })).toBeUndefined();
  });
});
