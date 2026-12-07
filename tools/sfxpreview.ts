/**
 * WAV-превью звуков без браузера: для каждого синтезированного звука — старая версия, пауза,
 * все вариации (у шагов — по каждой поверхности). tsx tools/sfxpreview.ts [папка] [имена...]
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { loudness, RECIPES, renderRecipe, type Surface } from '../src/audio/sfxlib';
import { renderSfx, SFX } from '../src/audio/synth';

const args = process.argv.slice(2);
const dir = args[0] ?? 'music-preview/sfx';
const only = args.slice(1);
const sr = 44100;
mkdirSync(dir, { recursive: true });

function wav(chunks: Float32Array[]): Buffer {
  const n = chunks.reduce((a, c) => a + c.length, 0);
  const b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0);
  b.writeUInt32LE(36 + n * 2, 4);
  b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(sr, 24);
  b.writeUInt32LE(sr * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write('data', 36);
  b.writeUInt32LE(n * 2, 40);
  let o = 44;
  for (const c of chunks)
    for (const v of c) {
      b.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(v * 32000))), o);
      o += 2;
    }
  return b;
}

const gap = (s: number): Float32Array => new Float32Array(Math.floor(sr * s));
const surfs: Surface[] = ['brick', 'rock', 'pebble', 'sandstone', 'crystal', 'snow', 'adobe'];

for (const [name, rec] of Object.entries(RECIPES)) {
  if (only.length && !only.includes(name)) continue;
  const old = SFX[name] ? renderSfx(SFX[name]!, sr) : null;
  const target = old ? loudness(old, sr) : 0.08;
  const chunks: Float32Array[] = [];
  if (old) chunks.push(old, gap(0.8));
  for (const s of rec.surface ? surfs : (['rock'] as Surface[])) {
    for (let v = 0; v < rec.variants; v++)
      chunks.push(renderRecipe(name, sr, v, s, target)!, gap(name === 'step' ? 0.18 : 0.35));
    if (rec.surface) chunks.push(gap(0.6));
  }
  writeFileSync(join(dir, name + '.wav'), wav(chunks));
  console.log(name);
}
