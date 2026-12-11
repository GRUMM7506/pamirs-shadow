/** Загрузка build-time атласа. До успешной проверки обеих картинок живая графика не меняется. */
import { Atlas, getAtlas, installBakedAtlas } from './atlas';
import { MAX_IMAGE_BYTES, MAX_MANIFEST_BYTES, readBakedManifest, type BakedImage } from './baked-format';
import { makeCanvas } from './canvas';
import { heroTint, prepareBakedHero } from './hero';
import { buildSprites, spritesReady } from './sprites';

declare const __GFX_REVISION__: string;

export interface AssetStatus {
  mode: 'baked' | 'procedural';
  state: 'idle' | 'loading' | 'ready' | 'fallback';
  reason: string | null;
  revision: string;
  loadMs: number;
  encodedBytes: number;
  decodedBytes: number;
  frames: number;
  animations: number;
}
const status: AssetStatus = { mode: 'procedural', state: 'idle', reason: null, revision: typeof __GFX_REVISION__ === 'string' ? __GFX_REVISION__ : '', loadMs: 0, encodedBytes: 0, decodedBytes: 0, frames: 0, animations: 0 };
export function assetStatus(): AssetStatus { return { ...status }; }

function proceduralStats(): void {
  const at = getAtlas();
  const tint = heroTint()?.canvas;
  status.frames = at.frames.size;
  status.animations = at.anims.size;
  status.decodedBytes = (at.canvas.width * at.canvas.height + (tint ? tint.width * tint.height : 0)) * 4;
}

async function readBytes(url: URL, max: number, signal: AbortSignal): Promise<Uint8Array<ArrayBuffer>> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`Загрузка спрайтов: HTTP ${response.status}`);
  if (Number(response.headers.get('content-length')) > max) throw new Error('Файл спрайтов слишком большой');
  if (!response.body) {
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.length > max) throw new Error('Файл спрайтов слишком большой');
    return bytes;
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > max) throw new Error('Файл спрайтов слишком большой');
      chunks.push(value);
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
  const result = new Uint8Array(size);
  let at = 0;
  for (const chunk of chunks) { result.set(chunk, at); at += chunk.byteLength; }
  return result;
}

async function loadImage(base: URL, spec: BakedImage, signal: AbortSignal): Promise<HTMLCanvasElement> {
  const bytes = await readBytes(new URL(spec.file, base), MAX_IMAGE_BYTES, signal);
  // Размер PNG проверяется до декодирования, чтобы ошибочный файл не развернулся в огромный bitmap.
  const header = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length !== spec.bytes || bytes.length < 24 || header.getUint32(0) !== 0x89504e47 || header.getUint32(4) !== 0x0d0a1a0a || header.getUint32(16) !== spec.width || header.getUint32(20) !== spec.height) throw new Error('Размер PNG не совпадает с манифестом');
  const url = URL.createObjectURL(new Blob([bytes], { type: 'image/png' }));
  const img = new Image();
  try {
    await new Promise<void>((resolve, reject) => {
      const stop = (): void => { img.src = ''; reject(new Error('Загрузка спрайтов отменена')); };
      img.onload = () => { signal.removeEventListener('abort', stop); resolve(); };
      img.onerror = () => { signal.removeEventListener('abort', stop); reject(new Error('PNG спрайтов не декодируется')); };
      if (signal.aborted) { stop(); return; }
      signal.addEventListener('abort', stop, { once: true });
      img.src = url;
    });
    if (img.naturalWidth !== spec.width || img.naturalHeight !== spec.height) throw new Error('Неверный размер декодированных спрайтов');
    const canvas = makeCanvas(spec.width, spec.height);
    canvas.getContext('2d')!.drawImage(img, 0, 0);
    return canvas;
  } finally {
    img.onload = img.onerror = null;
    img.src = '';
    URL.revokeObjectURL(url);
  }
}

let preparation: Promise<void> | null = null;
/** PROD использует PNG; ?assets=procedural даёт исходный путь для сравнения на том же устройстве. */
export function prepareSprites(): Promise<void> {
  return (preparation ??= prepare());
}

async function prepare(): Promise<void> {
  const start = performance.now();
  const params = new URLSearchParams(location.search);
  const wantBaked = params.get('assets') !== 'procedural' && (import.meta.env.PROD || params.get('assets') === 'baked');
  // Только разработка позволяет менять набор через URL; запечённая графика соответствует shipped pack.
  const customPack = import.meta.env.DEV && ['draft', 'off'].includes(params.get('pack') ?? '');
  if (!wantBaked || customPack) {
    buildSprites();
    proceduralStats();
    status.state = 'ready';
    status.reason = customPack ? 'development-pack' : 'procedural-selected';
    status.loadMs = performance.now() - start;
    return;
  }
  status.state = 'loading';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);
  try {
    const base = new URL('generated/sprites/', document.baseURI);
    const bytes = await readBytes(new URL('manifest.json', base), MAX_MANIFEST_BYTES, controller.signal);
    const data = readBakedManifest(JSON.parse(new TextDecoder().decode(bytes)) as unknown, status.revision);
    const [atlasCanvas, tintCanvas] = await Promise.all([loadImage(base, data.atlas, controller.signal), loadImage(base, data.tint, controller.signal)]);
    const at = Atlas.fromBaked(data, atlasCanvas);
    const installHero = prepareBakedHero(at, data.hero, tintCanvas);
    installBakedAtlas(at);
    installHero();
    spritesReady();
    Object.assign(status, { mode: 'baked', state: 'ready', reason: null, encodedBytes: bytes.byteLength + data.atlas.bytes + data.tint.bytes, decodedBytes: (data.atlas.width * data.atlas.height + data.tint.width * data.tint.height) * 4, frames: data.frames.length, animations: data.animations.length });
  } catch (e) {
    controller.abort();
    status.state = 'fallback';
    status.reason = e instanceof Error ? e.message : String(e);
    console.warn('Запечённые спрайты недоступны; используем генератор:', status.reason);
    buildSprites();
    proceduralStats();
  } finally {
    clearTimeout(timer);
    controller.abort();
    status.loadMs = performance.now() - start;
  }
}
