import { describe, expect, it } from 'vitest';
import { ZONES, type ZoneId } from '../src/world/zones';
import { sculptWalls, fracturePalette } from '../src/gfx/terrain-relief';
import { fracturePixels, FRACTURE_VARIANTS } from '../src/gfx/fracture-art';
import { platformPixels, platformVariant, PLATFORM_VARIANTS } from '../src/gfx/platform-art';
import { hexRgb } from '../src/gfx/canvas';

describe('large terrain relief and readable breakable walls',()=>{
  it('keeps the same city masonry when an empty rear layer is omitted',()=>{
    const w=96,h=72;
    const front=new Uint8ClampedArray(w*h*4).fill(75);
    const fake=new Uint8ClampedArray(front.length);
    fake.set(front.subarray(0,front.length/2));
    front.fill(0,0,front.length/2);
    const outdoor=front.slice(), hidden=fake.slice();
    sculptWalls(w,h,ZONES.city,42,front,new Uint8ClampedArray(front.length),fake);
    sculptWalls(w,h,ZONES.city,42,outdoor,undefined,hidden);
    expect(outdoor).toEqual(front);
    expect(hidden).toEqual(fake);
  });
  it('changes wall colours, preserves all masks and continues across hidden walls',()=>{
    const w=192,h=128;
    for(const z of Object.values(ZONES)){
      const base=new Uint8ClampedArray(w*h*4);
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const i=(y*w+x)*4;
        if(x>10&&x<w-9&&y>8&&y<h-7)base.set([50,47,58,255],i);
      }
      const front=base.slice(),back=base.slice();
      sculptWalls(w,h,z,71,front,back);
      const split=base.slice(),fake=new Uint8ClampedArray(base.length),other=base.slice();
      for(let y=0;y<h;y++)for(let x=w/2;x<w;x++){
        const i=(y*w+x)*4;
        fake.set(split.subarray(i,i+4),i);split.fill(0,i,i+4);
      }
      sculptWalls(w,h,z,71,split,other,fake);
      let changed=0;
      for(let i=0;i<base.length;i+=4){
        expect(front[i+3]).toBe(base[i+3]);
        expect(back[i+3]).toBe(base[i+3]);
        for(let c=0;c<4;c++)expect(split[i+c]!+fake[i+c]!).toBe(front[i+c]);
        if(Math.abs(front[i]!-base[i]!)>=8)changed++;
      }
      expect(changed,z.id).toBeGreaterThan(w*h*.08);
      expect(other).toEqual(back);
    }
  });
  it('keeps each span coherent and its landing edge intact',()=>{
    for(const id of Object.keys(ZONES) as ZoneId[]){
      const silhouettes=new Set<string>();
      for(let v=0;v<PLATFORM_VARIANTS;v++){
        const p=platformPixels(id,false,false,v);
        for(let x=0;x<16;x++)for(let y=0;y<6;y++)expect(p.get(x,y)).toBe(255);
        silhouettes.add(Array.from({length:16*10},(_,i)=>p.get(i%16,6+Math.floor(i/16))).join(','));
      }
      expect(silhouettes.size).toBeGreaterThan(0);
      const style=platformVariant(5,8,0,45)%4;
      for(let i=0;i<32;i++)expect(platformVariant(5,8,i,45)%4).toBe(style);
    }
  });
  it('gives every breakable tile dark cores and bright edges',()=>{
    for(const id of Object.keys(ZONES) as ZoneId[]){
      const palette=fracturePalette(ZONES[id]);
      const bright=hexRgb(palette.glint), dark=hexRgb(palette.core);
      expect(bright.reduce((a,b)=>a+b,0)-dark.reduce((a,b)=>a+b,0)).toBeGreaterThan(350);
      for(let v=0;v<FRACTURE_VARIANTS;v++){
        const p=fracturePixels(id,v);
        let occupied=0,high=0;
        for(let y=0;y<16;y++)for(let x=0;x<16;x++)if(p.get(x,y)){
          occupied++;
          const rgb=p.rgbAt(x,y);
          if(rgb[0]+rgb[1]+rgb[2]>450)high++;
        }
        expect(occupied).toBeGreaterThan(30);
        expect(occupied).toBeLessThan(170);
        expect(high).toBeGreaterThan(5);
      }
    }
  });
});
