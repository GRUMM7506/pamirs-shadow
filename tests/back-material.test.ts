import { describe, expect, it } from 'vitest';
import { backMaterialTone, materialTone } from '../src/gfx/wallart';
import { ZONES } from '../src/world/zones';

describe('world 4 back-wall materials', () => {
  it('changes the rear material in every zone, keeps seams and stays bounded', () => {
    for (const z of Object.values(ZONES)) {
      const base=materialTone(z,192,128,51);
      const detail=backMaterialTone(z,192,128,51,413);
      const same=backMaterialTone(z,192,128,51,413);
      const other=backMaterialTone(z,192,128,51,414);
      let changed=0, varied=0;
      for (let y=0;y<128;y+=3) for(let x=0;x<192;x+=3) {
        const a=base(x,y), b=detail(x,y);
        expect(Number.isFinite(b),z.id).toBe(true);
        expect(b,z.id).toBeGreaterThanOrEqual(0);
        expect(b,z.id).toBeLessThanOrEqual(4);
        expect(b,z.id).toBe(same(x,y));
        // Raw material tones can be negative; the palette clamps them to black.
        if(a<.55)expect(Math.abs(Math.max(0,a)-b),z.id).toBeLessThanOrEqual(.081);
        if(Math.abs(a-b)>.15)changed++;
        if(Math.abs(b-other(x,y))>.15)varied++;
      }
      expect(changed,z.id).toBeGreaterThan(10);
      expect(varied,z.id).toBeGreaterThan(10);
    }
  });
});
