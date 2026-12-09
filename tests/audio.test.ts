import { describe, expect, it } from 'vitest';
import { drum, ksPluck, renderSfx, SFX } from '../src/audio/synth';
import { buildSong, musicianBar, TRACKS } from '../src/audio/music';
import { SCENES } from '../src/audio/ambience';
import { ZONES } from '../src/world/zones';
import { loudness, RECIPES, renderRecipe, surfaceOf, type Surface } from '../src/audio/sfxlib';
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
    for (const n of names) expect(SFX[n] ?? RECIPES[n], n).toBeDefined();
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
    const rms = (a: number, b: number): number =>
      Math.sqrt(d.slice(a, b).reduce((s, v) => s + v * v, 0) / (b - a));
    expect(rms(0, 2000)).toBeGreaterThan(rms(d.length - 4000, d.length - 2000));
    expect(rms(0, 2000)).toBeGreaterThan(0.01);
  });
  it('барабаны дойры рендерятся', () => {
    for (const k of ['dum', 'tak', 'jingle', 'kick', 'snare', 'hat', 'tom', 'crash', 'clap'] as const)
      expect(drum(k, 22050).length).toBeGreaterThan(100);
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
  it('песни длинные, с формой и мелодией, ноты в слышимом диапазоне', () => {
    for (const id of Object.keys(TRACKS)) {
      const s = buildSong(id)!;
      expect(s.steps / 16, id).toBeGreaterThanOrEqual(32);
      const voices = new Set(s.events.map((e) => e.inst));
      expect(
        ['nay', 'ghijak', 'rubab', 'santur', 'lead'].some((v) => voices.has(v as never)),
        id,
      ).toBe(true);
      for (const e of s.events) if (e.midi > 0) expect(e.midi, id).toBeGreaterThanOrEqual(24);
      for (const e of s.events) expect(e.midi, id).toBeLessThanOrEqual(100);
      expect(s.byStep.reduce((n, x) => n + x.length, 0)).toBe(s.events.length);
    }
  });
  it('у каждой зоны две песни, цепочка замкнута', () => {
    for (const z of ['city', 'varzob', 'lake', 'ruins', 'caves', 'pamir', 'hisor', 'tugai', 'asht']) {
      const a = buildSong(z)!;
      expect(a.next, z).toBeDefined();
      const b = buildSong(a.next!)!;
      expect(b.id).not.toBe(z);
      expect(b.next).toBe(z);
    }
  });
  it('лейтмотив: тема титула звучит в финале и концовках тем же ритмом', () => {
    const onsets = (id: string): number[] => {
      const s = buildSong(id)!;
      const mel = s.events.filter(
        (e) => e.inst === (id === 'final' ? 'solo' : TRACKS[id]!.melody) && e.layer !== 'action',
      );
      const first = mel[0]!.step;
      return mel.filter((e) => e.step - first < 32).map((e) => e.step - first);
    };
    expect(onsets('final')).toEqual(onsets('title'));
    expect(onsets('ending')).toEqual(onsets('title'));
  });
  it('у стражей три стиля боя: рок, фонк и народный бой — у каждого свои голоса', () => {
    const bosses = Object.keys(TRACKS).filter((k) => TRACKS[k]!.lead && TRACKS[k]!.beat !== 'broken');
    expect(bosses.length).toBeGreaterThan(8);
    const by = (st: string): string[] => bosses.filter((k) => (TRACKS[k]!.style ?? 'rock') === st);
    // ни один стиль не занимает больше половины боёв — иначе все бои звучат одинаково
    for (const st of ['rock', 'phonk', 'folk']) {
      expect(by(st).length, st).toBeGreaterThanOrEqual(3);
      expect(by(st).length, st).toBeLessThanOrEqual(bosses.length / 2);
    }
    const insts = (id: string): Set<string> => new Set(buildSong(id)!.events.map((e) => e.inst));
    const WANT: Record<string, { has: string[]; no: string[]; melody: string }> = {
      rock: { has: ['solo', 'riff', 'bass', 'kick', 'snare', 'hat', 'tom', 'brass'], no: ['lead', 'cowbell', 'b808'], melody: 'solo' },
      phonk: { has: ['cowbell', 'b808', 'kick', 'clap', 'hat'], no: ['riff', 'solo', 'lead', 'dum', 'tak', 'rubab', 'dutar'], melody: 'cowbell' },
      folk: { has: ['ghijak', 'dutar', 'rubab', 'dum', 'tak', 'tom', 'brass', 'bass', 'kick'], no: ['riff', 'solo', 'lead', 'cowbell', 'b808', 'snare'], melody: 'ghijak' },
    };
    for (const [st, w] of Object.entries(WANT))
      for (const id of by(st)) {
        const set = insts(id);
        for (const i of w.has) expect(set.has(i), `${id} (${st}): нужен ${i}`).toBe(true);
        for (const i of w.no) expect(set.has(i), `${id} (${st}): лишний ${i}`).toBe(false);
        const s = buildSong(id)!;
        // тема — в слое боя, своим голосом
        expect(s.events.some((e) => e.inst === w.melody && e.layer === 'lead'), id).toBe(true);
        // ничего не забирается в писк
        for (const e of s.events) if (e.inst === 'solo' || e.inst === 'ghijak') expect(e.midi, id).toBeLessThanOrEqual(79);
        for (const e of s.events) if (e.inst === 'cowbell') expect(e.midi >= 60 && e.midi <= 81, `${id} ковбелл ${e.midi}`).toBe(true);
        // бас 808 — внизу, но не ниже слышимого
        for (const e of s.events) if (e.inst === 'b808') expect(e.midi >= 31 && e.midi <= 55, `${id} 808 ${e.midi}`).toBe(true);
      }
    // у рокеров и рисунки риффов разные
    const riffOf = (id: string): string =>
      buildSong(id)!
        .events.filter((e) => e.inst === 'riff' && e.step < 32)
        .map((e) => e.step)
        .join(',');
    expect(new Set(by('rock').map(riffOf)).size).toBeGreaterThanOrEqual(2);
  });
  it('у стражей драйв: бочка, тарелка на первой доле части и нарастание перед следующей', () => {
    for (const id of Object.keys(TRACKS).filter((k) => TRACKS[k]!.lead)) {
      const s = buildSong(id)!;
      expect(s.drive, id).toBe(true);
      const has = (i: string): boolean => s.events.some((e) => e.inst === i);
      for (const i of ['kick', 'crash', 'riser']) expect(has(i), `${id} ${i}`).toBe(true);
    }
    expect(buildSong('city')!.drive).toBe(false);
  });
  it('синтезированные звуки: все вариации и поверхности, без NaN и клипа, вариации различаются', () => {
    const surfs: Surface[] = ['brick', 'rock', 'pebble', 'sandstone', 'crystal', 'snow', 'adobe'];
    for (const [name, rec] of Object.entries(RECIPES)) {
      for (const surf of rec.surface ? surfs : (['rock'] as Surface[])) {
        const a = renderRecipe(name, 22050, 0, surf, 0.1)!;
        const b = renderRecipe(name, 22050, 1, surf, 0.1)!;
        let pk = 0;
        for (const v of a) {
          expect(Number.isFinite(v), name).toBe(true);
          pk = Math.max(pk, Math.abs(v));
        }
        expect(pk, name).toBeLessThanOrEqual(0.951);
        expect(loudness(a, 22050), name).toBeGreaterThan(0.02);
        if (rec.variants > 1)
          expect(
            a.some((v, i) => Math.abs(v - (b[i] ?? 0)) > 1e-3),
            name,
          ).toBe(true);
      }
    }
    // шаги по снегу и по кирпичу звучат по-разному
    const snow = renderRecipe('step', 22050, 0, 'snow', 0.1)!;
    const brick = renderRecipe('step', 22050, 0, 'brick', 0.1)!;
    expect(snow.some((v, i) => Math.abs(v - (brick[i] ?? 0)) > 1e-3)).toBe(true);
    expect(surfaceOf('pamir', 'granite')).toBe('snow');
    expect(surfaceOf('city', 'brick')).toBe('brick');
  });
  it('повтор песни звучит иначе, но с той же темой', () => {
    for (const id of Object.keys(TRACKS)) {
      const a = buildSong(id, 0)!;
      const b = buildSong(id, 1)!;
      expect(b.steps, id).toBe(a.steps);
      const sig = (s: typeof a): string => s.events.map((e) => `${e.inst}${e.step}:${e.midi}`).join();
      expect(sig(b), id).not.toBe(sig(a));
      expect(buildSong(id, 2), id).toBe(a);
    }
  });
  it('дутарист в чайхане играет в ладу песни и в такт', () => {
    let seed = 7;
    const r = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (const id of ['city', 'lake', 'pamir', 'caves2', 'hisor']) {
      const s = buildSong(id)!;
      const basses = [...new Set(s.events.filter((e) => e.inst === 'bass').map((e) => e.midi))];
      for (const chord of basses.length ? basses : [s.root - 24])
        for (let bar = 0; bar < 8; bar++) {
          const ev = musicianBar(bar, chord, s.root, s.scale, r);
          expect(ev.length, id).toBeGreaterThan(2);
          for (const e of ev) {
            expect(e.step, id).toBeGreaterThanOrEqual(0);
            expect(e.step, id).toBeLessThan(16);
            expect(e.midi, id).toBeGreaterThanOrEqual(45);
            expect(e.midi, id).toBeLessThanOrEqual(84);
            expect(s.scale, `${id} ${e.midi}`).toContain((((e.midi - s.root) % 12) + 12) % 12);
          }
        }
    }
  });
  it('у каждой зоны свой фон, события фона синтезируются', () => {
    for (const z of Object.keys(ZONES)) {
      const sc = SCENES[z];
      expect(sc, z).toBeDefined();
      expect(sc!.beds.length, z).toBeGreaterThan(0);
      for (const e of sc!.events) expect(RECIPES[e.name], `${z} ${e.name}`).toBeDefined();
    }
  });
});
