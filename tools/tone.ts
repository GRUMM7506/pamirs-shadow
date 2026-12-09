/**
 * Тембр музыки в числах: офлайн-рендер трека и доли энергии по полосам.
 * «Пискляво» — это много энергии в 1–4 кГц у голоса мелодии; сюда смотрю до и после правок.
 * npx tsx tools/tone.ts [треки] [--solo=nay,bell]
 */
import { launch, newPage, startServer } from './browser';

const args = process.argv.slice(2);
const solo = args.find((a) => a.startsWith('--solo='))?.slice(7).split(',');
const ids = args.filter((a) => !a.startsWith('--'));
const list = ids.length ? ids : ['title', 'city', 'varzob', 'varzob2', 'lake', 'ruins', 'caves', 'pamir', 'pamir2', 'hisor2', 'tugai', 'asht', 'asht2', 'boss1', 'boss6', 'final', 'ending_true'];
const SEC = 40;

/** БПФ по основанию 2 (на месте). */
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
    for (let i = 0; i < n; i += len) {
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
}

function bands(x: Float32Array, sr: number): { centroid: number; share: number[] } {
  const N = 4096;
  const pow = new Float64Array(N / 2);
  for (let o = 0; o + N <= x.length; o += N / 2) {
    const re = new Float64Array(N);
    const im = new Float64Array(N);
    for (let i = 0; i < N; i++) re[i] = x[o + i]! * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
    fft(re, im);
    for (let i = 0; i < N / 2; i++) pow[i] = pow[i]! + re[i]! * re[i]! + im[i]! * im[i]!;
  }
  const edges = [0, 250, 1000, 2000, 4000, 22050];
  const share = new Array<number>(edges.length - 1).fill(0);
  let total = 0;
  let cen = 0;
  for (let i = 1; i < N / 2; i++) {
    const f = (i * sr) / N;
    total += pow[i]!;
    cen += pow[i]! * f;
    share[edges.findIndex((e, k) => k > 0 && f < e) - 1]! += pow[i]!;
  }
  return { centroid: cen / total, share: share.map((s) => s / total) };
}

const { server, url } = await startServer(5203);
const browser = await launch();
try {
  const page = await newPage(browser);
  await page.goto(url + '?play=1');
  await page.waitForFunction(() => (window as unknown as { __dev?: unknown }).__dev);
  console.log('трек'.padEnd(12), 'центр, Гц', ' <250  250–1к  1–2к  2–4к  >4к   (доли энергии, %)');
  for (const id of list) {
    const res = await page.evaluate(([m, sec, so]) => (window as unknown as { __dev: { renderMusic(id: string, sec: number, solo?: string[], wav?: boolean): Promise<{ wav?: string }> } }).__dev.renderMusic(m as string, sec as number, so as string[] | undefined, true), [id, SEC, solo] as const);
    if (!res.wav) continue;
    const raw = Buffer.from(res.wav, 'base64');
    const n = (raw.length - 44) / 4;
    const mono = new Float32Array(n);
    for (let i = 0; i < n; i++) mono[i] = (raw.readInt16LE(44 + i * 4) + raw.readInt16LE(46 + i * 4)) / 65536;
    const b = bands(mono, 44100);
    console.log(id.padEnd(12), String(Math.round(b.centroid)).padStart(8), ' ', b.share.map((s) => (s * 100).toFixed(1).padStart(5)).join(' '));
  }
} finally {
  await browser.close();
  await server.close();
}
