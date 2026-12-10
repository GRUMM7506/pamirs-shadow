/** Изолированный браузерный вход сборщика: не запускает игру, звук, PWA или сохранения. */
import { getAtlas } from '../src/gfx/atlas';
import { BAKED_FORMAT, type BakedManifest } from '../src/gfx/baked-format';
import { bakedHero } from '../src/gfx/hero';
import { buildSprites } from '../src/gfx/sprites';
import { loadPack } from '../src/mod/load';

export interface BakedExport {
  manifest: Omit<BakedManifest, 'revision' | 'atlas' | 'tint'>;
  atlas: { width: number; height: number; png: string };
  tint: { width: number; height: number; png: string };
}
loadPack('', false);
buildSprites();
const atlas = getAtlas().baked();
const hero = bakedHero();
const result: BakedExport = {
  manifest: { format: BAKED_FORMAT, frames: atlas.frames, animations: atlas.animations, hero: hero.data },
  atlas: { width: atlas.canvas.width, height: atlas.canvas.height, png: atlas.canvas.toDataURL('image/png') },
  tint: { width: hero.canvas.width, height: hero.canvas.height, png: hero.canvas.toDataURL('image/png') },
};
(window as unknown as { __bakedExport: BakedExport }).__bakedExport = result;
