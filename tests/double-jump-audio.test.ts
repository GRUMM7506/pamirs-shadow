import { expect, test } from 'vitest';
import { loudness, RECIPES, renderRecipe } from '../src/audio/sfxlib';
import { renderSfx, SFX } from '../src/audio/synth';

const rms = (d: Float32Array, start: number, end: number, rate: number): number => {
  const a = Math.floor(start*rate), b = Math.floor(end*rate);
  let power = 0;
  for (let i=a;i<b;i++) power += d[i]!**2;
  return Math.sqrt(power/(b-a));
};

const texture = (d: Float32Array): number => {
  let highs = 0, power = 0;
  for (let i=1;i<d.length;i++) {
    highs += (d[i]!-d[i-1]!)**2;
    power += d[i]!**2;
  }
  return Math.sqrt(highs/power);
};

test('the air jump is a short, quiet flutter with a soft attack, not another ground strike', () => {
  for (const rate of [44100,48000]) {
    const legacy = (name: 'djump'|'jump') => loudness(renderSfx(SFX[name]!,rate),rate);
    const ground = renderRecipe('jump',rate,0,'rock',legacy('jump'))!;
    const raws = Array.from({length:RECIPES.djump!.variants},(_,seed)=>renderRecipe('djump',rate,seed,'rock',legacy('djump'))!);
    expect(raws).toHaveLength(4);
    for (const air of raws) {
      expect(air.length/rate).toBeCloseTo(.19,3);
      expect(loudness(air,rate)).toBeGreaterThan(.055);
      expect(loudness(air,rate)).toBeLessThan(loudness(ground,rate)*.75);
      expect(rms(air,0,.009,rate)).toBeLessThan(rms(air,.022,.07,rate));
      expect(rms(air,.155,.185,rate)).toBeLessThan(rms(air,.022,.07,rate)*.03);
      expect(texture(air)).toBeGreaterThan(texture(ground)*1.35);
      expect(air.every(Number.isFinite)).toBe(true);
      expect(air.reduce((peak,v)=>Math.max(peak,Math.abs(v)),0)).toBeLessThan(.9);
    }
    expect(new Set(raws.map(a=>a[rate/20|0])).size).toBe(4);
  }
});
