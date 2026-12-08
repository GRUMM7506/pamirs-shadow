import { Input, BIT, type Action } from '../src/engine/input';
import { Tilemap } from '../src/engine/tilemap';
import { Player, type Ability, type PlayerHost, type PlayerEvent } from '../src/game/player';

export function mapFrom(rows: string[]): Tilemap {
  const m = new Tilemap(rows[0]!.length, rows.length);
  const legend: Record<string, number> = { '.': 0, '#': 1, '=': 2, '^': 3, '~': 4, '%': 5, L: 6, I: 7 };
  rows.forEach((r, y) => [...r].forEach((ch, x) => m.set(x, y, legend[ch] ?? 0)));
  return m;
}

export class TestHost implements PlayerHost {
  input = new Input();
  events: PlayerEvent[] = [];
  constructor(
    public map: Tilemap,
    public abilities: Ability[] = [],
  ) {}
  has(a: Ability): boolean {
    return this.abilities.includes(a);
  }
  anchors(): { x: number; y: number; active: boolean }[] {
    return [];
  }
  /** Ветер комнаты (с учётом порыва), ±. */
  blow = 0;
  wind(): number {
    return this.blow;
  }
  /** Надетые амулеты, влияющие на движение. */
  perks: string[] = [];
  perk(id: string): boolean {
    return this.perks.includes(id);
  }
  /** Течение (px/кадр, ±) — одно на всю карту. */
  flow = 0;
  current(): number {
    return this.flow;
  }
  event(e: PlayerEvent): void {
    this.events.push(e);
  }
}

export function mask(...acts: Action[]): number {
  return acts.reduce((m, a) => m | BIT[a], 0);
}

/** Прогнать героя: inputs — маска на каждый кадр. */
export function run(p: Player, h: TestHost, frames: number, inp: (f: number) => number): void {
  for (let f = 0; f < frames; f++) {
    h.input.feed(inp(f));
    p.update(h);
  }
}
