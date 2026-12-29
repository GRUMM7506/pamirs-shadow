import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {T,Tilemap} from '../src/engine/tilemap';
import {bakeRoom} from '../src/gfx/tiles';
import {hall,MASONS_TREADS,masonsTreadVeils,masonsWallRestoreAllowed} from '../src/world/expedition-hall';
import {parseRoom} from '../src/world/room';

class Pixels {
  readonly data:Uint8ClampedArray;
  readonly width:number;
  readonly height:number;
  // Both standard signatures: (width, height) and (data, width, height).
  constructor(a:number|Uint8ClampedArray,b:number,c=0){
    [this.width,this.height]=typeof a==='number'?[a,b]:[b,c];
    this.data=typeof a==='number'?new Uint8ClampedArray(a*b*4):a;
  }
}
// Collect the actual dense pixel mask put into each canvas and the actual
// plank draw calls. No graphics device, broad room bake or browser needed.
class Raster {
  static made:Raster[]=[];
  pixels?:Pixels;
  draws:{source:Raster;args:number[]}[]=[];
  constructor(readonly width:number,readonly height:number){Raster.made.push(this);}
  getContext(){
    return new Proxy({
      createImageData:(w:number,h:number)=>new Pixels(w,h),
      getImageData:(_x:number,_y:number,w:number,h:number)=>new Pixels(w,h),
      putImageData:(image:Pixels)=>{this.pixels=image;},
      drawImage:(source:Raster,...args:number[])=>this.draws.push({source,args}),
      createLinearGradient:()=>({addColorStop(){}}),
    },{get:(t,k)=>Reflect.get(t,k)??(()=>undefined)});
  }
}
function alpha(r:Raster,x:number,y:number):number {
  return r.pixels!.data[(y*r.width+x)*4+3]!;
}

test('eight real treads have an opaque procedural cover in the existing fake layer, without an exposed luminous edge',()=>{
  const {map}=parseRoom(hall),ox=145,oy=22;
  const cell=new Tilemap(27,11);
  const back=new Uint8Array(cell.w*cell.h);
  for(let y=0;y<cell.h;y++)for(let x=0;x<cell.w;x++){
    cell.set(x,y,map.raw(x+ox,y+oy));
    back[y*cell.w+x]=cell.raw(x,y)===T.SOLID?0:1;
  }
  const original=cell.data.slice(),spans=masonsTreadVeils(hall,ox,oy)!;
  expect(masonsTreadVeils({...hall,rows:hall.rows.map((s,y)=>y===23?s.replace('%%%','###'):s)})).toBeUndefined();
  expect(spans).toEqual([[6,8,3],[4,8,6]]);
  vi.stubGlobal('OffscreenCanvas',Raster);
  vi.stubGlobal('ImageData',Pixels);
  try {
    const pure=bakeRoom(cell,'ruins',back,321);
    const pureCount=Raster.made.filter(r=>r.width===cell.pw&&r.height===cell.ph).length;
    Raster.made=[];
    const masked=bakeRoom(cell,'ruins',back,321,null,false,undefined,false,spans);
    expect(Raster.made.filter(r=>r.width===cell.pw&&r.height===cell.ph)).toHaveLength(pureCount);
    expect(cell.data).toEqual(original);
    expect(masked.fake).not.toBeNull();
    const veil=masked.fake as unknown as Raster,front=masked.front as unknown as Raster,oldFake=pure.fake as unknown as Raster;
    for(const [l,r,y] of MASONS_TREADS)for(let tx=l;tx<=r;tx++){
      const x=tx-ox,ty=y-oy;
      expect(cell.raw(x,ty)).toBe(T.ONEWAY);
      expect(alpha(oldFake,x*TILE+8,ty*TILE+8)).toBe(0);
      for(let dy=0;dy<TILE;dy++)for(let dx=0;dx<TILE;dx++)
        expect(alpha(veil,x*TILE+dx,ty*TILE+dy)).toBe(255);
      expect(front.draws.some(({source,args:[l,t]})=>source.width===TILE&&source.height===TILE&&l===x*TILE&&t===ty*TILE)).toBe(true);
      for(let i=0;i<masked.edges.length;i+=3){
        const [l,t,w]=masked.edges.slice(i,i+3);
        expect(t===ty*TILE && l!<(x+1)*TILE && l!+w!>x*TILE).toBe(false);
      }
    }
    // The same rock painter hasn't changed the physics or covered extra
    // openings: the ancient hoisting bay above the slab remains readable.
    expect(cell.raw(0,0)).toBe(T.EMPTY);
    expect(alpha(veil,8,8)).toBe(0);
    expect(map.raw(151,25)).toBe(T.ONEWAY);
  }finally{vi.unstubAllGlobals();Raster.made=[];}
});

test('only exact cap keys can restore the new break group; unrelated wall migrations are unchanged',()=>{
  for(const x of [151,152,153])expect(masonsWallRestoreAllowed(hall,`wall:r_hall1:${x},23`,x,23)).toBe(true);
  for(const key of ['wall:r_hall1:151,23,junk','wall:r_hall1:bogus:151,23','wall:r_hall1:0151,23','wall:r_hall1:151,2.3e1','wall:r_hall1: 151,23','wall:r_hall1:151, 23']){
    const [x,y]=key.slice(key.lastIndexOf(':')+1).split(',').map(Number);
    expect([x,y]).toEqual([151,23]);
    expect(masonsWallRestoreAllowed(hall,key,x!,y!)).toBe(false);
  }
  expect(masonsWallRestoreAllowed(hall,'wall:r_hall1:140,23,junk',140,23)).toBe(true);
  expect(masonsWallRestoreAllowed(hall,'wall:r_hall1:151,22,junk',151,22)).toBe(true);
  expect(masonsWallRestoreAllowed({...hall,id:'other'},'wall:other:151,23,junk',151,23)).toBe(true);
});
