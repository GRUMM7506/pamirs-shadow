import { vi } from 'vitest';
import { TILE } from '../src/config';
import { Input, type Action } from '../src/engine/input';
import { MovingPlatform } from '../src/game/entities/mech';
import type { Game } from '../src/game/game';
import { Play } from '../src/game/play';
import { newSave, type SaveData } from '../src/game/save';
import type { Journey, Key, LakeDriver } from '../e2e/fixtures/lake-refit-plan';
import { mask } from './helpers';

/** Real Play and Input without a canvas: the plan's keys are the only source of movement. */
export function nativeLake(start: Journey['save'], patch: (s: SaveData) => void = () => {}) {
  const save = newSave();
  Object.assign(save, { room: start.room, saveId: start.room, difficulty: 'normal', coins: 41,
    abilities: [...start.abilities], visited: [...start.visited, start.room], bosses: [...(start.bosses ?? [])],
    flags: { ...start.flags }, collected: ['preserved:old'] });
  patch(save);
  const input = new Input(), writes: number[] = [];
  const game = { input, settings: { lang: 'ru', shake: false, vibrate: false, flashes: false }, setScene: vi.fn(),
    fadeTo: (_n: number, f: () => void) => f() } as unknown as Game;
  const p = new Play(game, save, -1);
  Object.assign(p, { weather: () => {}, prepareSeamCamera: () => {}, hintOnce: () => {}, autosave: () => writes.push(p.time) });
  vi.spyOn(p.heroView, 'update').mockImplementation(() => {});
  p.enter();
  const trace: string[] = [];
  let low = 600, at = 'start';
  const foe = () => {
    let best: { dx: number; dy: number } | null = null;
    for (const e of p.ents) if (e.enemy && !e.dead) {
      const dx = (e.cx - p.player.cx) / TILE, dy = (e.cy - p.player.cy) / TILE;
      if (Math.abs(dx) < 14 && Math.abs(dy) < 8 && (!best || Math.hypot(dx, dy) < Math.hypot(best.dx, best.dy))) best = { dx, dy };
    }
    return best;
  };
  const cradle = () => { const e = p.ents.find(q => q instanceof MovingPlatform); return e ? { x: e.x / TILE, y: e.y / TILE } : null; };
  const driver: LakeDriver = {
    read: () => Promise.resolve({ room: p.def.id, x: p.player.cx / TILE, y: p.player.cy / TILE, feet: p.player.bottom / TILE,
      air: p.player.air, hp: p.hp, light: p.light, deaths: p.save.deaths, wet: p.player.inWater, ground: p.player.onGround,
      foe: foe(), cradle: cradle(), coins: p.save.coins, collected: [...p.save.collected], flags: { ...p.save.flags } }),
    flowAt: (x, y) => Promise.resolve(p.current(x * TILE, y * TILE)),
    hold: (keys: readonly Key[], ticks: number) => {
      for (let i = 0; i < ticks; i++) {
        const hp = p.hp, room = p.def.id, air = p.player.air;
        input.feed(mask(...keys as Action[]));
        p.update();
        if (p.player.air < low) { low = p.player.air; at = `${p.def.id} ${(p.player.cx / TILE).toFixed(1)},${(p.player.cy / TILE).toFixed(1)}`; }
        if (process.env.LAKE_TRACE && p.time % 10 === 0) trace.push(`  ${p.time} ${(p.player.cx / TILE).toFixed(1)},${(p.player.cy / TILE).toFixed(1)}  cr=${cradle()?.x.toFixed(1)} [${keys.join('+')}] flow=${p.current(p.player.cx, p.player.cy)} air=${p.player.air}`);
        if (p.hp < hp) trace.push(`hurt ${room} ${(p.player.cx / TILE).toFixed(1)},${(p.player.cy / TILE).toFixed(1)} air=${air} t=${p.time}`);
        if (p.def.id !== room) trace.push(`${room}→${p.def.id} t=${p.time}`);
      }
      return Promise.resolve();
    },
  };
  return { p, driver, trace, low: () => low, lowAt: () => at, writes };
}
