/**
 * Тембр звуков в числах: каждый рецепт из sfxlib — центр спектра и доли энергии по полосам.
 * «Звенит» — это много энергии выше 2 кГц и узкий пик; сюда смотрю до и после правок.
 * npx tsx tools/sfxtone.ts [имена] [--surf=brick]
 */
import { RECIPES, renderRecipe, type Surface } from '../src/audio/sfxlib';

const args = process.argv.slice(2);
const surf = (args.find((a) => a.startsWith('--surf='))?.slice(7) ?? 'brick') as Surface;
const names = args.filter((a) => !a.startsWith('--'));
const SR = 44100;

function fft(re: Float64Array, im: Float64Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j]!, re[i]!];
      [im[i], im[j]] = [im[j]!, im[i]!];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    for (let i = 0; i < n; i += len)
      for (let k = 0; k < len / 2; k++) {
        const wr = Math.cos(ang * k);
        const wi = Math.sin(ang * k);
        const a = i + k;
        const b = a + len / 2;
        const xr = re[b]! * wr - im[b]! * wi;
        const xi = re[b]! * wi + im[b]! * wr;
        re[b] = re[a]! - xr;
        im[b] = im[a]! - xi;
        re[a] = re[a]! + xr;
        im[a] = im[a]! + xi;
      }
  }
}

function measure(x: Float32Array): { cen: number; share: number[]; peak: number; peakShare: number } {
  let N = 1024;
  while (N < x.length) N <<= 1;
  const re = new Float64Array(N);
  const im = new Float64Array(N);
  re.set(x);
  fft(re, im);
  const edges = [0, 250, 1000, 2000, 4000, 22050];
  const share = new Array<number>(5).fill(0);
  let total = 0;
  let cen = 0;
  let pk = 0;
  let pkF = 0;
  const pow = new Float64Array(N / 2);
  for (let i = 1; i < N / 2; i++) {
    const f = (i * SR) / N;
    const p = re[i]! * re[i]! + im[i]! * im[i]!;
    pow[i] = p;
    total += p;
    cen += p * f;
    share[edges.findIndex((e, k) => f >= e && f < edges[k + 1]!)]! += p;
  }
  // самый громкий узкий пик выше 1,5 кГц (окно ±3 %): «звонок»
  for (let i = 1; i < N / 2; i++) {
    const f = (i * SR) / N;
    if (f < 1500) continue;
    let s = 0;
    const w = Math.max(1, Math.round(i * 0.03));
    for (let k = Math.max(1, i - w); k <= Math.min(N / 2 - 1, i + w); k++) s += pow[k]!;
    if (s > pk) {
      pk = s;
      pkF = f;
    }
  }
  return { cen: cen / total, share: share.map((s) => (s / total) * 100), peak: pkF, peakShare: (pk / total) * 100 };
}

console.log('звук            центр, Гц  <250  250–1к  1–2к  2–4к  >4к   пик>1,5к (Гц, %)');
for (const name of names.length ? names : Object.keys(RECIPES)) {
  const d = renderRecipe(name, SR, 0, surf, 0.1);
  if (!d) continue;
  const m = measure(d);
  console.log(name.padEnd(14), String(Math.round(m.cen)).padStart(8), ' ', m.share.map((s) => s.toFixed(1).padStart(5)).join(' '), ' ', String(Math.round(m.peak)).padStart(6), m.peakShare.toFixed(1).padStart(5));
}
