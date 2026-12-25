import {describe,it,expect} from 'vitest';
import {TILE} from '../src/config';
import {fannGlassArchitecture} from '../src/gfx/expedition-fann-glass';
import {glassFireflyFrame,glassWingFrame} from '../src/gfx/fann-glass-trial';
import {undergroundPoolArchitecture} from '../src/gfx/expedition-underground-pool';
import {FANN_GLASS_LAYOUT as L} from '../src/world/glass-route';
import {glassLinked} from '../src/story/expedition-glass-route';
import {makeFannGlass} from '../src/world/expedition-fann-glass';
import {makeUndergroundPool,undergroundPool} from '../src/world/expedition-underground-pool';
import {makeGlowGrotto,glowGrotto} from '../src/world/expedition-glow';
import type {SceneGlow} from '../src/gfx/scenery';
type Mark={col:string,x:number,y:number,w:number,h:number};
function capture(f:(c:CanvasRenderingContext2D,lights:SceneGlow[])=>void):{marks:Mark[],lights:SceneGlow[]}{
  const marks:Mark[]=[],lights:SceneGlow[]=[];
  const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push({col:c.fillStyle,x,y,w,h});}};
  f(c as unknown as CanvasRenderingContext2D,lights);return{marks,lights};
}
const linked=makeFannGlass(true,true),pool=makeUndergroundPool(true),glow=makeGlowGrotto(true);
describe('glass native art',()=>{
  it('preserves old Pool and Glow painter prefix, rejects sealed/invalid pair',()=>{
    expect(glassLinked(linked,pool,'pool')).toBe(true);expect(glassLinked(linked,glow,'glow')).toBe(true);
    const base=undergroundPoolArchitecture(undergroundPool)!;
    expect(fannGlassArchitecture(undergroundPool,linked,undergroundPool,glow,base)).toBe(base);
    const before=capture(base),after=capture(fannGlassArchitecture(pool,linked,pool,glow,base)!);
    expect(after.marks.slice(0,before.marks.length)).toEqual(before.marks);
    expect(after.lights).toEqual(before.lights);
    expect(after.marks.slice(before.marks.length).length).toBeGreaterThan(0);
    expect(fannGlassArchitecture(glowGrotto,linked,pool,glowGrotto,base)).toBe(base);
    const g=capture(fannGlassArchitecture(glow,linked,pool,glow,base)!);
    expect(g.marks.slice(0,before.marks.length)).toEqual(before.marks);
    expect(g.marks.slice(before.marks.length).length).toBeGreaterThan(0);
    const wrong={...linked,secret:false};
    expect(fannGlassArchitecture(pool,wrong,pool,glow,base)).toBe(base);
  });
  it('mounts the real short overhang and actual wet bed, no static wing or new lamps',()=>{
    const {marks,lights}=capture(fannGlassArchitecture(linked,linked,pool,glow)!);
    const [a,c,b,d]=L.lip;
    expect(c-a).toBeGreaterThan(0); // authored lip width
    for(let x=a;x<=c;x++)expect(linked.rows[d]?.[x]).toBe('#');
    expect(marks.some(m=>m.x>=a*TILE&&m.x<(c+1)*TILE&&m.y===(d+1)*TILE)).toBe(true);
    const [w,,z,h]=L.poolWater;
    expect(marks.some(m=>m.x>=w*TILE&&m.x<(z+1)*TILE&&m.y===(h+1)*TILE-3)).toBe(true);
    expect(lights).toEqual([]);
    expect(marks.some(m=>m.col==='#ddcfb1')).toBe(false);
    expect(b).toBeLessThan(d);
  });
  it('draws one actual insect and only its separate broken delayed waterline reflection',()=>{
    const one=capture(c=>glassFireflyFrame(c,580,436,553,464,true)).marks;
    const two=capture(c=>glassFireflyFrame(c,580,436,565,464,true)).marks;
    expect(one.filter(m=>m.y<464)).toEqual(two.filter(m=>m.y<464));
    expect(one.filter(m=>m.y>=464)).not.toEqual(two.filter(m=>m.y>=464));
    expect(one.filter(m=>m.y>=464).every(m=>m.y>=466&&m.y+m.h<=471&&m.h===1)).toBe(true);
    expect(capture(c=>glassFireflyFrame(c,580,436,553,464,false)).marks).toEqual([]);
  });
  it('mounts the same supported paper, reveals a separate charcoal wing only when earned',()=>{
    const [tx,ty]=L.read,x=(tx+.5)*TILE,v=(ty+1)*TILE;
    expect(linked.rows[ty+1]?.[tx]).toBe('#');
    const idle=capture(c=>glassWingFrame(c,x,v,false)).marks;
    const earned=capture(c=>glassWingFrame(c,x,v,true)).marks;
    expect(earned.length).toBeGreaterThan(idle.length);
    expect(idle.some(m=>m.col==='#6f6265')).toBe(false);
    expect(earned.filter(m=>m.col==='#6f6265').length).toBeGreaterThan(8);
    expect(earned.every(m=>m.x>=x-23&&m.x+m.w<=x+24&&m.y+m.h<=v)).toBe(true);
    expect(earned.filter(m=>m.y+m.h===v)).toEqual(idle.filter(m=>m.y+m.h===v));
  });
});
