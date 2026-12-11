import { describe, expect, it } from 'vitest';
import {
  atmosLayout,
  atmosManifestBytes,
  MAX_ATMOS_DECODED_BYTES,
  MAX_ATMOS_ENCODED_BYTES,
  MAX_ATMOS_IMAGE_BYTES,
  readBakedAtmosManifest,
  type AtmosExpectation,
  type AtmosScale,
  type BakedAtmosManifest,
} from '../src/gfx/atmos-baked-format';
import type { BakedImage } from '../src/gfx/baked-format';
import type { ZoneId } from '../src/world/zones';

const revision = '0123456789abcdef0123';
const palette = '#060a12|#a8d56a|#c8d8e0';
// Эталон геометрии исходных генераторов, независимо от atmosLayout.
const zones: [ZoneId, boolean, boolean, number][] = [
  ['city', false, true, 0], ['varzob', true, true, 1], ['lake', true, true, 1],
  ['ruins', true, true, 0.4], ['caves', false, true, 0], ['pamir', true, true, 0.4],
  ['hisor', true, true, 0], ['tugai', true, true, 1], ['asht', true, false, 1], ['under', false, false, 0],
];

function fixture(zone: ZoneId = 'pamir', scale: AtmosScale = 2): BakedAtmosManifest {
  const [, shaft, fog, sway] = zones.find(([id]) => id === zone)!;
  const spec = (id: number, width: number, height: number): BakedImage => ({
    file: `atmos-${id.toString(16).padStart(16, '0')}.png`, width, height, bytes: 128 + id,
  });
  return {
    format: 1, revision, zone, scale, palette, sway,
    images: {
      bottom: spec(1, 960 * scale, 120 * scale),
      top: spec(2, 960 * scale, 120 * scale),
      shaft: shaft ? spec(3, Math.ceil(228.8 * scale), 330 * scale) : null,
      fog: fog ? spec(4, 720 * scale, 64 * scale) : null,
      blizzard: zone === 'pamir' ? spec(5, 256 * scale, 135 * scale) : null,
    },
  };
}
const expectation = (data: BakedAtmosManifest): AtmosExpectation => ({ revision, palette, zone: data.zone, scale: data.scale });

describe('запечённая атмосфера: проверка до декодирования и установки', () => {
  it('принимает все 10 зон в 1×/2× с точной геометрией и отсутствующими слоями', () => {
    for (const [zone] of zones) for (const scale of [1, 2] as const) {
      const data = fixture(zone, scale);
      const parsed = readBakedAtmosManifest(JSON.parse(JSON.stringify(data)), expectation(data));
      expect(parsed, `${zone}/${scale}`).toEqual(data);
      const dimensions = Object.fromEntries(Object.entries(data.images).map(([slot, image]) => [slot, image ? { width: image.width, height: image.height } : null]));
      expect(atmosLayout(zone, scale)).toEqual({ sway: data.sway, images: dimensions });
      expect(atmosManifestBytes(parsed).decoded).toBeLessThanOrEqual(MAX_ATMOS_DECODED_BYTES);
    }
  });

  it('отклоняет другую ревизию, зону, масштаб, палитру и силу качания', () => {
    const data = fixture();
    for (const change of [
      { format: 2 }, { revision: 'fedcba9876543210fedc' }, { zone: 'city' }, { zone: '__proto__' },
      { scale: 1 }, { scale: 4 }, { scale: NaN }, { palette: '#ffffff|#a8d56a|#c8d8e0' },
      { palette: '#060a12|#ffffff|#c8d8e0' }, { palette: '#060a12|#a8d56a|#ffffff' }, { sway: 1 },
    ]) expect(() => readBakedAtmosManifest({ ...data, ...change }, expectation(data))).toThrow();
    for (const expected of [
      { ...expectation(data), revision: '' }, { ...expectation(data), palette: 'red|green|blue' },
      { ...expectation(data), zone: 'unknown' }, { ...expectation(data), scale: 3 },
    ]) expect(() => readBakedAtmosManifest(data, expected as AtmosExpectation)).toThrow();
  });

  it('не допускает пропущенные, лишние и неуместные для зоны полотна', () => {
    const data = fixture();
    for (const slot of Object.keys(data.images)) {
      const missing = Object.fromEntries(Object.entries(data.images).filter(([name]) => name !== slot));
      expect(() => readBakedAtmosManifest({ ...data, images: missing }, expectation(data))).toThrow();
      expect(() => readBakedAtmosManifest({ ...data, images: { ...data.images, [slot]: null } }, expectation(data))).toThrow();
    }
    expect(() => readBakedAtmosManifest({ ...data, images: { ...data.images, extra: data.images.bottom } }, expectation(data))).toThrow();
    const city = fixture('city');
    expect(() => readBakedAtmosManifest({ ...city, images: { ...city.images, blizzard: data.images.blizzard } }, expectation(city))).toThrow();
  });

  it('отклоняет чужие пути и чрезмерные размеры до появления bitmap', () => {
    for (const file of ['../atmos-0123456789abcdef.png', 'https://example.com/x.png', '/atmos-0123456789abcdef.png', 'atmos-0123456789abcdef.png?v=1', 'atmos-0123456789abcdef.jpg', 'atlas-0123456789abcdef.png']) {
      const data = fixture();
      data.images.bottom.file = file;
      expect(() => readBakedAtmosManifest(data, expectation(data))).toThrow();
    }
    for (const change of [{ width: 65536 }, { height: 65536 }, { width: 1919 }, { height: 241 }, { width: NaN }, { bytes: 0 }, { bytes: Infinity }, { bytes: 1.5 }, { bytes: MAX_ATMOS_IMAGE_BYTES + 1 }]) {
      const data = fixture();
      Object.assign(data.images.bottom, change);
      expect(() => readBakedAtmosManifest(data, expectation(data))).toThrow();
    }
  });

  it('ограничивает общий объём PNG, даже если каждый файл укладывается в свой предел', () => {
    const data = fixture('city');
    data.images.bottom.bytes = MAX_ATMOS_IMAGE_BYTES;
    data.images.top.bytes = MAX_ATMOS_IMAGE_BYTES - 1;
    data.images.fog!.bytes = 1;
    expect(atmosManifestBytes(readBakedAtmosManifest(data, expectation(data))).encoded).toBe(MAX_ATMOS_ENCODED_BYTES);
    data.images.fog!.bytes++;
    expect(() => readBakedAtmosManifest(data, expectation(data))).toThrow();
  });

  it('считает общее полотно один раз и запрещает противоречивые метаданные одного файла', () => {
    const data = fixture('city');
    data.images.bottom.bytes = MAX_ATMOS_IMAGE_BYTES;
    data.images.top = { ...data.images.bottom };
    const parsed = readBakedAtmosManifest(data, expectation(data));
    expect(atmosManifestBytes(parsed)).toEqual({
      encoded: data.images.bottom.bytes + data.images.fog!.bytes,
      decoded: (1920 * 240 + 1440 * 128) * 4,
    });
    data.images.top.bytes--;
    expect(() => readBakedAtmosManifest(data, expectation(data))).toThrow();
    const mismatchedShape = fixture();
    mismatchedShape.images.shaft!.file = mismatchedShape.images.bottom.file;
    expect(() => readBakedAtmosManifest(mismatchedShape, expectation(mismatchedShape))).toThrow();
  });

  it('возвращает собственные дескрипторы, которые не меняются вслед за исходным JSON', () => {
    const data = fixture();
    const parsed = readBakedAtmosManifest(data, expectation(data));
    data.images.bottom.width = 1;
    data.images.fog!.file = '../changed.png';
    expect(parsed.images.bottom.width).toBe(1920);
    expect(parsed.images.fog!.file).toBe('atmos-0000000000000004.png');
  });
});
