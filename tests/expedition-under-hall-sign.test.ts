import { expect, test, vi } from 'vitest';
import { Sign } from '../src/game/entities/items';
import type { Play } from '../src/game/play';
import { spawnEntity } from '../src/game/spawn';
import { hasGlyph, textWidth } from '../src/gfx/font';
import { UNDER_HALL_WALL_NOTE } from '../src/story/expedition-under-hall';

vi.hoisted(() => {
  const sink:unknown = new Proxy(function(){}, {
    get: (_target,key) => key === Symbol.toPrimitive ? () => 0 : key === 'length' ? 0 : sink,
    set: () => true, apply: () => sink, construct: () => sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas ??= sink;
  (globalThis as {document?:unknown}).document ??= sink;
});

test.each([
  ['ru', 'незаконченные штрихи'],
  ['tg', 'хати нотамом'],
  ['en', 'unfinished strokes'],
] as const)('the %s wall scratch fits the native sign and does not expose a directional arrow', (lang, cue) => {
  // Exercise the standard entity/localization path; physical placement is checked by the real route test.
  const ent = spawnEntity({type:'sign',x:8,y:10,wall:true,...UNDER_HALL_WALL_NOTE},
    {game:{settings:{lang}}} as Play);
  expect(ent).toBeInstanceOf(Sign);
  const sign = ent as Sign;
  expect(sign.wall).toBe(true);
  expect(sign.dir).toBeNull();
  expect(sign.text).toContain(cue);
  expect([...sign.text].filter(ch => !hasGlyph(ch))).toEqual([]);
  expect(sign.lines.length).toBeLessThanOrEqual(3);
  expect(sign.lines.every(line => textWidth(line) <= 170)).toBe(true);
});
