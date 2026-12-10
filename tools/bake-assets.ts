/** Запускается перед Vite build. Все PNG произведены собственными генераторами проекта. */
import { createHash } from 'node:crypto';
import { mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { assetRevision } from './asset-revision';
import { launch, startServer } from './browser';
import { readBakedManifest, type BakedImage } from '../src/gfx/baked-format';
import type { BakedExport } from './bake-entry';

const start = performance.now();
const revision = assetRevision();
const { server, url } = await startServer(5198);
let browser: Awaited<ReturnType<typeof launch>> | null = null;
const target = join('public', 'generated', 'sprites');
const staging = join('public', 'generated', 'sprites-tmp');
try {
  browser = await launch();
  const page = await browser.newPage();
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(new URL('tools/bake.html', url).href);
  await page.waitForFunction(() => !!(window as unknown as { __bakedExport?: unknown }).__bakedExport, null, { timeout: 60_000 });
  if (errors.length) throw new Error(errors.join('\n'));
  const data = await page.evaluate(() => (window as unknown as { __bakedExport: BakedExport }).__bakedExport);
  mkdirSync(staging, { recursive: true });
  const save = (key: 'atlas' | 'tint'): BakedImage => {
    const image = data[key];
    const bytes = Buffer.from(image.png.slice('data:image/png;base64,'.length), 'base64');
    const digest = createHash('sha256').update(bytes).digest('hex').slice(0, 16);
    const file = `${key}-${digest}.png`;
    writeFileSync(join(staging, file), bytes);
    return { file, width: image.width, height: image.height, bytes: bytes.byteLength };
  };
  const manifest = readBakedManifest({ ...data.manifest, revision, atlas: save('atlas'), tint: save('tint') }, revision);
  writeFileSync(join(staging, 'manifest.json'), JSON.stringify(manifest));
  rmSync(target, { recursive: true, force: true });
  renameSync(staging, target);
  console.log(`Запечено ${manifest.frames.length} кадров / ${manifest.animations.length} анимаций; PNG ${Math.round((manifest.atlas.bytes + manifest.tint.bytes) / 1024)} КиБ; RGBA ${((manifest.atlas.width * manifest.atlas.height + manifest.tint.width * manifest.tint.height) * 4 / 1048576).toFixed(2)} МиБ; ${Math.round(performance.now() - start)} мс.`);
} finally {
  await browser?.close();
  await server.close();
  rmSync(staging, { recursive: true, force: true });
}
