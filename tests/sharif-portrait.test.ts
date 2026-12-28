import {expect,test,vi} from 'vitest';

// Real native Pix.toCanvas output, without importing either Workshop or the
// game. The old completed journal needs this even on a cold page reload.
class PixelCanvas {
  pixels=new Uint8ClampedArray();
  constructor(readonly width:number,readonly height:number){}
  getContext(){return {createImageData:(w:number,h:number)=>({data:new Uint8ClampedArray(w*h*4)}),
    putImageData:(img:{data:Uint8ClampedArray})=>{this.pixels=new Uint8ClampedArray(img.data);}};}
}

test('Cold portrait registry paints the exact old Sharif face before any Workshop exists and preserves its cache',async()=>{
  vi.resetModules();
  vi.stubGlobal('OffscreenCanvas',PixelCanvas);
  try{
    const {registerSharifPortrait,registerFace,getPortrait}=await import('../src/gfx/portraits');
    expect(getPortrait('sharif',42)).toBeNull();
    registerSharifPortrait();
    const portrait=getPortrait('sharif',42) as unknown as PixelCanvas;
    expect([portrait.width,portrait.height]).toEqual([48,48]);
    const colors=new Set<string>();let ink=0;
    for(let i=0;i<portrait.pixels.length;i+=4)if(portrait.pixels[i+3]!>0){ink++;colors.add(portrait.pixels.slice(i,i+3).join(','));}
    expect(ink).toBeGreaterThan(500);expect(colors.size).toBeGreaterThanOrEqual(8);
    registerSharifPortrait();expect(getPortrait('sharif',42)).toBe(portrait);
    // Reference is the unchanged pre-R60 Workshop registerFace descriptor.
    registerFace('sharif',{skin:'#ca946a',hair:'#736660',beard:'short',beardColor:'#a99b8c',hat:'tubeteika',hatColor:'#386467',hatColor2:'#e7b879',cloth:'#95613f',cloth2:'#bdb79e',old:true,smile:true},'#ffbf70');
    const old=getPortrait('sharif',42) as unknown as PixelCanvas;
    expect(old.pixels).toEqual(portrait.pixels);
  }finally{vi.unstubAllGlobals();}
});
