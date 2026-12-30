import { describe, expect, it } from 'vitest';
import { ZONES, type ZoneId } from '../src/world/zones';
import { PLATFORM_VARIANTS, platformEdge, platformPixels } from '../src/gfx/platform-art';
import { frontMaterialTone, backMaterialTone } from '../src/gfx/wallart';
import { hexRgb } from '../src/gfx/canvas';

describe('world 4 surfaces', () => {
  it('keeps the landing edge continuous for all static and moving platforms', () => {
    for(const id of Object.keys(ZONES) as ZoneId[]){
      const variants=new Set<string>();
      for(let v=0;v<PLATFORM_VARIANTS;v++)for(const left of [false,true])for(const right of [false,true]){
        const p=platformPixels(id,left,right,v), m=platformPixels(id,left,right,v,true);
        expect(p.w).toBe(16);
        expect(p.h).toBe(16);
        expect(m.h).toBe(8);
        for(let x=0;x<16;x++){
          expect(p.rgbAt(x,0)).toEqual(hexRgb(platformEdge(id)));
          for(let y=0;y<6;y++){
            expect(p.get(x,y)).toBe(255);
            expect(m.get(x,y)).toBe(255);
          }
        }
        if(!left&&!right)variants.add(p.data.join(','));
        expect(platformPixels(id,left,right,v).data).toEqual(p.data);
      }
      expect(variants.size,id).toBeGreaterThanOrEqual(16);
    }
  });
  it('generates bounded stable room-specific wall materials', () => {
    for(const z of Object.values(ZONES))for(const make of [frontMaterialTone,backMaterialTone]){
      const a=make(z,160,96,71,19), b=make(z,160,96,71,19), c=make(z,160,96,71,20);
      let varied=0;
      for(let y=0;y<96;y+=3)for(let x=0;x<160;x+=3){
        const v=a(x,y);
        expect(Number.isFinite(v),z.id).toBe(true);
        expect(v,z.id).toBeGreaterThanOrEqual(0);
        expect(v,z.id).toBeLessThanOrEqual(4);
        expect(v).toBe(b(x,y));
        if(Math.abs(v-c(x,y))>.15)varied++;
      }
      expect(varied,z.id).toBeGreaterThan(10);
    }
  });
});
