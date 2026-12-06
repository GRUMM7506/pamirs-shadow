import { describe, expect, it } from 'vitest';
import { drum, ksPluck, renderSfx, SFX } from '../src/audio/synth';
import { buildSong, TRACKS } from '../src/audio/music';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

function walk(d: string): string[] {
  return readdirSync(d).flatMap((f) => {
    const p = join(d, f);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.ts') ? [p] : [];
  });
}

describe('аудио', () => {
  it('каждый вызванный в коде звук есть в таблице SFX', () => {
    const names = new Set<string>();
    for (const f of walk('src')) {
      for (const m of readFileSync(f, 'utf8').matchAll(/sound\.sfx\('([a-z_]+)'/g)) names.add(m[1]!);
    }
    expect(names.size).toBeGreaterThan(20);
    for (const n of names) expect(SFX[n], n).toBeDefined();
  });
  it('каждый трек из комнат и кода существует', () => {
    const names = new Set<string>();
    for (const f of walk('src')) {
      const t = readFileSync(f, 'utf8');
      for (const m of t.matchAll(/music: '([a-z0-9_]+)'/g)) names.add(m[1]!);
      for (const m of t.matchAll(/sound\.music\('([a-z0-9_]+)'\)/g)) names.add(m[1]!);
    }
    for (const n of names) expect(TRACKS[n], n).toBeDefined();
  });
  it('SFX рендерятся без NaN и не клиппуют сильно', () => {
    for (const [name, def] of Object.entries(SFX)) {
      const d = renderSfx(def, 22050);
      let peak = 0;
      for (const v of d) {
        expect(Number.isFinite(v), name).toBe(true);
        peak = Math.max(peak, Math.abs(v));
      }
      expect(peak, name).toBeGreaterThan(0.01);
      expect(peak, name).toBeLessThan(1.5);
    }
  });
  it('струна Karplus–Strong звучит и затухает', () => {
    const d = ksPluck(220, 22050, 1.5, 0.8);
    const rms = (a: number, b: number): number => Math.sqrt(d.slice(a, b).reduce((s, v) => s + v * v, 0) / (b - a));
    expect(rms(0, 2000)).toBeGreaterThan(rms(d.length - 4000, d.length - 2000));
    expect(rms(0, 2000)).toBeGreaterThan(0.01);
  });
  it('барабаны дойры рендерятся', () => {
    for (const k of ['dum', 'tak', 'jingle', 'kick', 'snare', 'hat'] as const) expect(drum(k, 22050).length).toBeGreaterThan(100);
  });
  it('все треки собираются, детерминированы и имеют слои', () => {
    for (const id of Object.keys(TRACKS)) {
      const s = buildSong(id)!;
      expect(s.events.length, id).toBeGreaterThan(20);
      expect(s.events.every((e) => e.step >= 0 && e.step < s.steps)).toBe(true);
      expect(new Set(s.events.map((e) => e.layer)).has('calm') || id.startsWith('boss'), id).toBe(true);
    }
    expect(buildSong('city')).toBe(buildSong('city'));
    expect(buildSong('boss1')!.events.some((e) => e.layer === 'lead')).toBe(true);
  });
});
