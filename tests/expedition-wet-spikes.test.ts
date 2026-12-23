import { describe, expect, it, vi } from 'vitest';
import { TILE } from '../src/config';
import { T, Tilemap } from '../src/engine/tilemap';
import { Player } from '../src/game/player';
import { isSubmergedFloorSpike, liquidRects, paintLiquidPixels, submergedSpikeWater } from '../src/gfx/liquid-textures';
import { bakeRoom } from '../src/gfx/tiles';
import { configureGraphics, defaultGraphics } from '../src/gfx/graphics';
import { Liquids, waterTops } from '../src/gfx/water';
import { buoys } from '../src/world/expedition-buoys';
import { hasExpeditionSubmergedSpikes } from '../src/world/expedition-buoy-spikes';
import { parseRoom } from '../src/world/room';
import { mask, TestHost } from './helpers';

function inlet(): Tilemap { return parseRoom(buoys[0]!).map; }

function alpha(map: Tilemap, x: number, y: number, back: boolean): number {
  const r = liquidRects(map).find(({x:l,y:t,w,h}) => x>=l&&x<l+w&&y>=t&&y<t+h);
  if (!r) return 0;
  const pixels = new Uint8ClampedArray(r.w*r.h*4);
  paintLiquidPixels(map,waterTops(map),r,[75,138,178],[15,22,32],pixels,r.w,back);
  return pixels[((y-r.y)*r.w+x-r.x)*4+3]!;
}

function dive(map: Tilemap, offset = 0) {
  const h = new TestHost(map,['swim']), p = new Player();
  p.place(32*TILE+offset-p.body.w/2,30.25*TILE-p.body.h);
  const step = (...keys: Parameters<typeof mask>) => {
    h.input.feed(mask(...keys)); p.update(h);
  };
  return { h,p,step,hit:()=>h.events.includes('hazard') };
}

describe('Expedition cove spike beds keep real water without changing the authored tile', () => {
  it('fills the former transparent holes in both depth-aware production rasters on the 19 eligible teeth only', () => {
    const eligible = [];
    for (const r of buoys) {
      const {map}=parseRoom(r);
      expect(hasExpeditionSubmergedSpikes(r)).toBe(true);
      expect(hasExpeditionSubmergedSpikes({...r,x:r.x+1})).toBe(false);
      expect(hasExpeditionSubmergedSpikes({...r,footprint:undefined})).toBe(false);
      expect(submergedSpikeWater(map,false)).toBe(map);
      const original=map.data.slice();
      const image=submergedSpikeWater(map,true),tops=waterTops(image);
      const under: number[][] = [];
      for(let y=0;y<map.h;y++)for(let x=0;x<map.w;x++) {
        if(!isSubmergedFloorSpike(map,x,y)){
          expect(image.raw(x,y)).toBe(map.raw(x,y));
          continue;
        }
        under.push([x,y]);
        expect([map.raw(x,y),image.raw(x,y),map.at((x+.5)*TILE,(y+.5)*TILE)]).toEqual([T.SPIKE,T.WATER,T.SPIKE]);
        expect(tops[y*map.w+x]).toBeLessThan(y);
        expect(alpha(image,x*TILE,y*TILE,false)).toBeGreaterThan(100);
        expect(alpha(image,x*TILE,y*TILE,true)).toBeGreaterThan(150);
      }
      expect(map.data).toEqual(original);
      eligible.push(under.length);
    }
    expect(eligible).toEqual([8,7,4]);
    const legacy=inlet();
    expect(alpha(legacy,32*TILE,32*TILE,false)).toBe(0);
    expect(alpha(legacy,32*TILE,32*TILE,true)).toBe(0);
  });

  it('a fresh visual bake preserves actual Down contact, swimming and air frames', () => {
    const initial=inlet(), same=inlet();
    const maskImage=submergedSpikeWater(same,true);
    expect(maskImage.raw(32,32)).toBe(T.WATER);
    expect(same.raw(32,32)).toBe(T.SPIKE);
    const old=dive(initial), after=dive(same), tip=dive(same,8);
    for(let i=0;i<25;i++)for(const j of [old,after,tip])j.step('down');
    expect([old.hit(),after.hit(),tip.hit()]).toEqual([false,false,false]);
    for(const j of [old,after,tip]) {
      j.step('down');
      expect([j.hit(),j.p.bottom/TILE,j.p.inWater,j.p.swimming,j.p.air]).toEqual([true,32.3125,true,true,574]);
    }
  });

  it('an actual swimmer can turn up at the readable tips and leaves the hazard without losing swim control', () => {
    const j=dive(inlet());
    for(let i=0;i<25;i++)j.step('down');
    expect(j.hit()).toBe(false);
    // Jump buffers an upward stroke even before the vertical stick reverses.
    j.step('up','jump');
    for(let i=0;i<55;i++)j.step('up','right');
    expect(j.hit()).toBe(false);
    expect(j.p.cx/TILE).toBeGreaterThan(36);
    expect(j.p.bottom/TILE).toBeLessThan(29);
  });

  it('does not flood dry, side-mounted or ceiling-mounted traps, or change their original contact rectangle',()=>{
    const map=new Tilemap(9,7);
    [2,4,6].forEach(x=>map.set(x,3,T.SPIKE));
    map.set(2,4,T.SOLID); // true base, but water is only alongside it
    map.set(1,3,T.WATER);
    map.set(4,2,T.SOLID);
    map.set(4,4,T.WATER);
    map.set(5,3,T.SOLID);
    map.set(6,2,T.WATER);
    expect(submergedSpikeWater(map,true)).toBe(map);
    for(const x of [2,4,6]) {
      expect(isSubmergedFloorSpike(map,x,3)).toBe(false);
      expect(map.spikeHit(x*TILE+3,3*TILE+4,1,1)).toBe(true);
    }
  });
});

class TestPixels {
  readonly data: Uint8ClampedArray;
  constructor(readonly width: number, readonly height: number) {
    this.data = new Uint8ClampedArray(width*height*4);
  }
}
class PaintStub {
  pixels?: TestPixels;
  draws: { source: PaintStub; args: number[] }[] = [];
  constructor(readonly width: number, readonly height: number){}
  getContext() {
    return new Proxy({
      createImageData:(w:number,h:number)=>new TestPixels(w,h),
      getImageData:(_x:number,_y:number,w:number,h:number)=>new TestPixels(w,h),
      putImageData:(image:TestPixels)=>{
        const out=new TestPixels(this.width,this.height);
        for(let y=0;y<this.height;y++)
          out.data.set(image.data.subarray(y*image.width*4,(y*image.width+this.width)*4),y*this.width*4);
        this.pixels=out;
      },
      drawImage:(source:PaintStub,...args:number[])=>this.draws.push({source,args}),
      createLinearGradient:()=>({addColorStop(){}}),
    },{get:(target,key)=>Reflect.get(target,key)??(()=>undefined)});
  }
}
function spikeImage(map: Tilemap,x: number,y: number,wet=false): TestPixels {
  const layers=bakeRoom(map,'lake',null,781,null,false,undefined,wet);
  const painted=(layers.front as unknown as PaintStub).draws.find(({source,args:[l,t]})=>
    source.width===TILE&&source.height===TILE&&l===x*TILE&&t===y*TILE);
  expect(painted).toBeDefined();
  return painted!.source.pixels!;
}
function pix(img: TestPixels,x: number,y: number) {
  const at=(y*TILE+x)*4;
  return Array.from(img.data.slice(at,at+4));
}

it('the production baked front draws cool illuminated floor teeth over water and retains original dry orientation',()=>{
  vi.stubGlobal('OffscreenCanvas',PaintStub);
  vi.stubGlobal('ImageData',TestPixels);
  try{
    const map=new Tilemap(12,9);
    for(const [x,y] of [[2,6],[6,4],[9,4]] as const) map.set(x,y,T.SPIKE);
    map.set(2,7,T.SOLID); map.set(2,5,T.WATER); // floor-mounted and genuinely under water
    map.set(6,3,T.SOLID); // hanging from ceiling
    map.set(8,4,T.SOLID); // mounted in a side wall
    const original=spikeImage(map,2,6),ceil=spikeImage(map,6,4),side=spikeImage(map,9,4);
    const wet=spikeImage(map,2,6,true);
    expect(pix(wet,8,4)).toEqual([213,239,223,255]);
    expect(pix(wet,3,4)[3]).toBe(0); // the visible empty corner really is not a contact point
    expect(pix(original,8,4)).not.toEqual(pix(wet,8,4));
    expect(ceil.data).toEqual(spikeImage(map,6,4,true).data);
    expect(side.data).toEqual(spikeImage(map,9,4,true).data);
    expect(pix(ceil,8,11)[3]).toBe(255); // down
    expect(pix(side,11,8)[3]).toBe(255); // right
    expect(map.spikeHit(2*TILE+3,6*TILE+4,1,1)).toBe(true); // untouched damage model
    expect(map.raw(2,6)).toBe(T.SPIKE);
  }finally{vi.unstubAllGlobals();}
});

it('the actual 1× Canvas liquid frame draws both water passes over a submerged trap but not its stone mount',()=>{
  vi.stubGlobal('OffscreenCanvas',PaintStub);
  vi.stubGlobal('ImageData',TestPixels);
  configureGraphics(5,{...defaultGraphics(),reflections:0,caustics:false,waterWaves:false});
  try{
    const map=new Tilemap(12,9);
    map.set(2,6,T.SPIKE);map.set(2,7,T.SOLID);
    for(let y=2;y<6;y++)for(let x=1;x<=4;x++)map.set(x,y,T.WATER);
    const frame=(wet:boolean,back:boolean)=>{
      const liquid=new Liquids(map,'#4b8ab2',wet);
      const canvas=new PaintStub(480,270);
      const ctx=canvas.getContext() as unknown as CanvasRenderingContext2D;
      if(back)liquid.renderBack(ctx,0,0,1);
      else liquid.render(ctx,0,0,1);
      return canvas.draws;
    };
    const read=(draws:PaintStub['draws'],x:number,y:number)=>{
      for(const {source,args} of draws){
        if(!source.pixels||args.length!==8)continue;
        const [sx,sy,sw,sh,dx,dy]=args as [number,number,number,number,number,number];
        if(x<dx||y<dy||x>=dx+sw||y>=dy+sh)continue;
        const offset=((y-dy+sy)*source.width+x-dx+sx)*4+3;
        return source.pixels.data[offset]!;
      }
      return 0;
    };
    for(const back of [true,false]){
      expect(read(frame(false,back),2*TILE+1,6*TILE+1)).toBe(0);
      const now=frame(true,back);
      expect(read(now,2*TILE+1,6*TILE+1)).toBeGreaterThan(100);
      expect(read(now,2*TILE+1,7*TILE+1)).toBe(0);
    }
  }finally{configureGraphics(0,defaultGraphics());vi.unstubAllGlobals();}
});
