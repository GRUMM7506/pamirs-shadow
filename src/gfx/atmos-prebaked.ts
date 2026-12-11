/** Асинхронная подготовка одного набора атмосферы; синхронный генератор остаётся у getAtmos. */
import type { ZoneId } from '../world/zones';
import { atmosPalette, installBakedAtmos, peekAtmos, type Atmos } from './atmos';
import {
  ATMOS_SLOTS, atmosManifestBytes, isAtmosScale, isAtmosZone, readBakedAtmosManifest,
  MAX_ATMOS_DECODED_BYTES, MAX_ATMOS_IMAGE_BYTES, MAX_ATMOS_MANIFEST_BYTES,
  type AtmosScale, type AtmosSlot,
} from './atmos-baked-format';
import type { BakedImage } from './baked-format';
import { makeCanvas } from './canvas';
import { bakeScale } from './hd';

declare const __GFX_REVISION__: string;

const TIMEOUT_MS = 12_000;
type Mode = 'baked' | 'procedural';
export interface AtmosAssetStatus {
  selectedMode: Mode;
  state: 'idle' | 'loading' | 'ready' | 'fallback' | 'disabled';
  zone: ZoneId | null;
  scale: number | null;
  reason: string | null;
  /** Успешно установленные PNG-наборы; попадание в существующий кеш не увеличивает счётчик. */
  readyCount: number;
  failCount: number;
  cancelCount: number;
  loadMs: number;
  /** Зарезервированная сумма RGBA одного pending набора, без копий декодера/драйвера. */
  pendingBytes: number;
  pendingByteLimit: number;
}

function selection(): { mode: Mode; reason: string | null } {
  if (typeof location === 'undefined') return { mode: 'procedural', reason: 'no-document' };
  const query = new URLSearchParams(location.search);
  if (import.meta.env.DEV && ['draft', 'off'].includes(query.get('pack') ?? '')) return { mode: 'procedural', reason: 'development-pack' };
  const want = query.get('atmos');
  const baked = want !== 'procedural' && (import.meta.env.PROD || want === 'baked');
  return { mode: baked ? 'baked' : 'procedural', reason: baked ? null : 'procedural-selected' };
}

const status: AtmosAssetStatus = {
  selectedMode: selection().mode, state: 'idle', zone: null, scale: null, reason: null,
  readyCount: 0, failCount: 0, cancelCount: 0, loadMs: 0,
  pendingBytes: 0, pendingByteLimit: MAX_ATMOS_DECODED_BYTES,
};
export function atmosAssetStatus(): AtmosAssetStatus { return { ...status }; }

interface Request {
  id: number;
  zone: ZoneId;
  scale: AtmosScale;
  palette: string;
  mode: Mode;
  reason: string | null;
  start: number;
  controller: AbortController;
  cancelled: boolean;
  timedOut: boolean;
  done: boolean;
  promise: Promise<void>;
  resolve(): void;
}

let serial = 0;
let currentId = 0;
let active: Request | null = null;
let queued: Request | null = null;
let draining = false;

function cancel(request: Request | null, reason: string): void {
  if (!request || request.done || request.cancelled) return;
  request.cancelled = true;
  request.reason = reason;
  status.cancelCount++;
  request.controller.abort();
}

/** Отменяет только незавершённую работу. Готовый кеш и активные полотна не трогает. */
export function cancelAtmosPreparation(): void {
  if ((!active || active.done || active.cancelled) && (!queued || queued.done || queued.cancelled)) return;
  currentId = ++serial;
  cancel(active, 'cancelled');
  if (queued) {
    cancel(queued, 'cancelled');
    queued.done = true;
    queued.resolve();
    queued = null;
  }
  status.state = 'idle';
  status.reason = 'cancelled';
}

/** Последняя заявка побеждает; одновременно работает не более одного fetch/decode набора. */
export function prepareAtmos(zone: ZoneId, scale = bakeScale()): Promise<void> {
  const chosen = selection();
  if (!isAtmosZone(zone) || !isAtmosScale(scale)) {
    cancelAtmosPreparation();
    Object.assign(status, { selectedMode: chosen.mode, zone: isAtmosZone(zone) ? zone : null, scale, state: 'fallback', reason: 'invalid-zone-or-scale', loadMs: 0 });
    status.failCount++;
    return Promise.resolve();
  }
  const palette = atmosPalette(zone);
  const matches = (r: Request): boolean => !r.done && !r.cancelled && r.zone === zone && r.scale === scale && r.palette === palette && r.mode === chosen.mode;
  if (queued && matches(queued)) return queued.promise;
  if (!queued && active && matches(active)) return active.promise;
  currentId = ++serial;
  cancel(active, 'superseded');
  if (queued) {
    cancel(queued, 'superseded');
    queued.done = true;
    queued.resolve();
  }
  let resolve!: () => void;
  const promise = new Promise<void>((done) => { resolve = done; });
  queued = {
    id: currentId, zone, scale, palette, mode: chosen.mode, reason: chosen.reason,
    start: performance.now(), controller: new AbortController(), cancelled: false,
    timedOut: false, done: false, promise, resolve,
  };
  Object.assign(status, { selectedMode: chosen.mode, zone, scale, state: chosen.mode === 'baked' ? 'loading' : 'disabled', reason: chosen.reason, loadMs: 0 });
  void drain();
  return promise;
}

/** Старый job сначала отпускает свои декодеры/blob, только затем начинается последняя заявка. */
async function drain(): Promise<void> {
  if (draining) return;
  draining = true;
  try {
    while (queued) {
      const request = queued;
      queued = null;
      active = request;
      try {
        await load(request);
      } catch (error) {
        if (!request.cancelled && request.id === currentId) {
          status.failCount++;
          status.state = 'fallback';
          status.reason = request.timedOut ? 'timeout' : error instanceof Error ? error.message : String(error);
        }
      } finally {
        request.controller.abort();
        request.done = true;
        status.pendingBytes = 0;
        if (request.id === currentId) {
          status.loadMs = performance.now() - request.start;
          if (request.cancelled) {
            status.state = 'idle';
            status.reason = request.reason;
          }
        }
        active = null;
        request.resolve();
      }
    }
  } finally {
    draining = false;
  }
}

function current(request: Request): void {
  if (!request.cancelled && (request.id !== currentId || request.scale !== bakeScale() || request.palette !== atmosPalette(request.zone))) cancel(request, 'stale-request');
  if (request.cancelled || request.controller.signal.aborted) throw new Error(request.reason ?? 'Загрузка атмосферы отменена');
}

async function readBytes(url: URL, limit: number, signal: AbortSignal): Promise<Uint8Array<ArrayBuffer>> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`Атмосфера: HTTP ${response.status}`);
  if (Number(response.headers.get('content-length')) > limit || !response.body) {
    await response.body?.cancel();
    throw new Error('Неверный размер потока атмосферы');
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    while (true) {
      if (signal.aborted) throw new Error('Загрузка атмосферы отменена');
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > limit) throw new Error('Файл атмосферы слишком большой');
      chunks.push(value);
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
  const bytes = new Uint8Array(length);
  let at = 0;
  for (const chunk of chunks) { bytes.set(chunk, at); at += chunk.byteLength; }
  return bytes;
}

async function loadImage(base: URL, spec: BakedImage, signal: AbortSignal): Promise<HTMLCanvasElement> {
  const bytes = await readBytes(new URL(spec.file, base), MAX_ATMOS_IMAGE_BYTES, signal);
  const header = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length !== spec.bytes || bytes.length < 24 || header.getUint32(0) !== 0x89504e47 || header.getUint32(4) !== 0x0d0a1a0a || header.getUint32(8) !== 13 || header.getUint32(12) !== 0x49484452 || header.getUint32(16) !== spec.width || header.getUint32(20) !== spec.height) throw new Error('Размер PNG атмосферы не совпадает с манифестом');
  if (signal.aborted) throw new Error('Загрузка атмосферы отменена');
  const url = URL.createObjectURL(new Blob([bytes], { type: 'image/png' }));
  const img = new Image();
  let stop: (() => void) | null = null;
  let decoding: Promise<void> | null = null;
  try {
    await new Promise<void>((resolve, reject) => {
      const done = (): void => { if (stop) signal.removeEventListener('abort', stop); resolve(); };
      const fail = (): void => { if (stop) signal.removeEventListener('abort', stop); reject(new Error('PNG атмосферы не декодируется')); };
      stop = () => { img.src = ''; reject(new Error('Загрузка атмосферы отменена')); };
      signal.addEventListener('abort', stop, { once: true });
      if (signal.aborted) { stop(); return; }
      img.onerror = fail;
      if (typeof img.decode !== 'function') img.onload = done;
      img.src = url;
      if (typeof img.decode === 'function') {
        decoding = img.decode();
        void decoding.then(done, fail);
      }
    });
    if (signal.aborted) throw new Error('Загрузка атмосферы отменена');
    if (img.naturalWidth !== spec.width || img.naturalHeight !== spec.height) throw new Error('Неверный размер декодированной атмосферы');
    const canvas = makeCanvas(spec.width, spec.height);
    canvas.getContext('2d')!.drawImage(img, 0, 0);
    return canvas;
  } finally {
    if (stop) signal.removeEventListener('abort', stop);
    img.onload = img.onerror = null;
    img.src = '';
    URL.revokeObjectURL(url);
    // Смена src отменяет native decode. Не запускаем следующий job до его завершения.
    if (decoding) await (decoding as Promise<void>).catch(() => {});
  }
}

async function load(request: Request): Promise<void> {
  if (request.mode === 'procedural') {
    status.state = 'disabled';
    status.reason = request.reason;
    return;
  }
  current(request);
  if (peekAtmos(request.zone, request.scale)) {
    status.state = 'ready';
    status.reason = 'already-cached';
    return;
  }
  const timer = window.setTimeout(() => { request.timedOut = true; request.controller.abort(); }, TIMEOUT_MS);
  const images = new Map<string, HTMLCanvasElement>();
  try {
    const signal = request.controller.signal;
    const base = new URL('generated/atmos/', document.baseURI);
    const bytes = await readBytes(new URL(`${request.zone}-${request.scale}.json`, base), MAX_ATMOS_MANIFEST_BYTES, signal);
    current(request);
    const manifest = readBakedAtmosManifest(JSON.parse(new TextDecoder().decode(bytes)) as unknown, {
      revision: __GFX_REVISION__, zone: request.zone, scale: request.scale, palette: request.palette,
    });
    status.pendingBytes = atmosManifestBytes(manifest).decoded;
    const surfaces = {} as Record<AtmosSlot, HTMLCanvasElement | null>;
    for (const slot of ATMOS_SLOTS) {
      current(request);
      if (peekAtmos(request.zone, request.scale)) {
        status.state = 'ready';
        status.reason = 'already-cached';
        return;
      }
      const spec = manifest.images[slot];
      if (!spec) { surfaces[slot] = null; continue; }
      let image = images.get(spec.file);
      if (!image) {
        // Последовательные fetch + decode отдают управление между полотнами;
        // Promise.all не собирает все CPU-копирования в одну длинную микрозадачу.
        image = await loadImage(base, spec, signal);
        current(request);
        images.set(spec.file, image);
      }
      surfaces[slot] = image;
    }
    current(request);
    // Пока шла сеть, сцена могла синхронно собрать fallback. Не держим второй набор.
    if (peekAtmos(request.zone, request.scale)) {
      status.state = 'ready';
      status.reason = 'already-cached';
      return;
    }
    const atmosphere: Atmos = {
      bottom: surfaces.bottom!, top: surfaces.top!, shaft: surfaces.shaft, fog: surfaces.fog,
      blizzard: surfaces.blizzard, sway: manifest.sway, zid: request.zone,
      k: request.scale, palette: request.palette,
    };
    if (!installBakedAtmos(atmosphere)) throw new Error('Атмосфера не поместилась в кеш');
    status.readyCount++;
    status.state = 'ready';
    status.reason = null;
  } finally {
    window.clearTimeout(timer);
    images.clear();
  }
}
