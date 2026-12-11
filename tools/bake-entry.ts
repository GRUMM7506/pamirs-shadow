/** Изолированный браузерный вход сборщика: не запускает игру, звук, PWA или сохранения. */
import { getAtlas } from '../src/gfx/atlas';
import { BAKED_FORMAT, type BakedManifest } from '../src/gfx/baked-format';
import { bakedHero } from '../src/gfx/hero';
import { buildSprites } from '../src/gfx/sprites';
import { loadPack } from '../src/mod/load';
import { atmosPalette, getAtmos } from '../src/gfx/atmos';
import { ATMOS_SLOTS, ATMOS_ZONES, BAKED_ATMOS_FORMAT, type AtmosSlot, type BakedAtmosManifest } from '../src/gfx/atmos-baked-format';
import { HD } from '../src/gfx/hd';

export interface BakedSurfaceExport { width: number; height: number; png: string }
export interface BakedAtmosExport {
  manifest: Omit<BakedAtmosManifest, 'revision' | 'images'>;
  images: Record<AtmosSlot, BakedSurfaceExport | null>;
}

export interface BakedExport {
  manifest: Omit<BakedManifest, 'revision' | 'atlas' | 'tint'>;
  atlas: { width: number; height: number; png: string };
  tint: { width: number; height: number; png: string };
  atmos: BakedAtmosExport[];
}
loadPack('', false);
buildSprites();
const atlas = getAtlas().baked();
const hero = bakedHero();
const atmos: BakedAtmosExport[] = [];
for (const scale of [1, 2] as const) {
  HD.s = scale;
  for (const zone of ATMOS_ZONES) {
    const a = getAtmos(zone);
    const images = {} as BakedAtmosExport['images'];
    for (const slot of ATMOS_SLOTS) {
      const canvas = a[slot];
      images[slot] = canvas ? { width: canvas.width, height: canvas.height, png: canvas.toDataURL('image/png') } : null;
    }
    atmos.push({ manifest: { format: BAKED_ATMOS_FORMAT, zone, scale, palette: atmosPalette(zone), sway: a.sway }, images });
  }
}
const result: BakedExport = {
  manifest: { format: BAKED_FORMAT, frames: atlas.frames, animations: atlas.animations, hero: hero.data },
  atlas: { width: atlas.canvas.width, height: atlas.canvas.height, png: atlas.canvas.toDataURL('image/png') },
  tint: { width: hero.canvas.width, height: hero.canvas.height, png: hero.canvas.toDataURL('image/png') },
  atmos,
};
(window as unknown as { __bakedExport: BakedExport }).__bakedExport = result;
