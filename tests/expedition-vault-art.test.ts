import { expect,test } from 'vitest';
import { TILE } from '../src/config';
import { vaultArchitecture } from '../src/gfx/expedition-vault';
import type { SceneGlow } from '../src/gfx/scenery';
import { makeLine } from '../src/world/expedition-line';
import { makeVault } from '../src/world/expedition-vault';
import type { RoomDef } from '../src/world/room';
import { VAULT_LAYOUT as V } from '../src/world/vault-route';

type Mark={x:number;y:number;w:number;h:number;ink:string};
type Hook=NonNullable<ReturnType<typeof vaultArchitecture>>;
const ember:SceneGlow={x:1,y:2,r:3,a:.2,color:'#fff',flicker:0};
const prior:Hook=(_c,lights)=>{lights.push(ember);};
const live=()=>({vault:makeVault(true),line:makeLine(true,true,true,true)});
function draw(h:ReturnType<typeof vaultArchitecture>){
  const marks:Mark[]=[],lights:SceneGlow[]=[];
  const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){
    marks.push({x,y,w,h,ink:c.fillStyle});
  }};
  h?.(c as unknown as CanvasRenderingContext2D,lights);
  return {marks,lights};
}
const mutate=(r:RoomDef,x:number,y:number,v:string)=>{
  r.rows[y]=r.rows[y]!.slice(0,x)+v+r.rows[y]!.slice(x+1);
};
const covers=(m:Mark,x:number,y:number)=>m.x<=x&&m.x+m.w>x&&m.y<=y&&m.y+m.h>y;
const cellCenter=([x,y]:readonly [number,number])=>[(x+.5)*TILE,(y+.5)*TILE] as const;

test('The contact vault has an opaque plaster decoy, an unlit aligned target and a post seated on the real catch',()=>{
  const {vault,line}=live();
  const shot=()=>draw(vaultArchitecture(vault,vault,line,prior));
  const open=shot(),target=cellCenter(V.target),falseNiche=cellCenter(V.falseNiche);
  expect(open.lights).toEqual([]);
  expect(open.marks.filter(m=>covers(m,...target)).at(-1)?.ink).toBe('#3d3034');
  const [falseX,falseY]=V.falseNiche;
  expect(vault.rows[falseY]!.slice(falseX,falseX+3)).toBe('###');
  expect(open.marks.some(m=>covers(m,...falseNiche))).toBe(false);
  const blindEdge=(marks:Mark[])=>marks.some(m=>m.ink==='#8b7571'&&covers(m,falseNiche[0],(falseY+1)*TILE+1));
  expect(blindEdge(open.marks)).toBe(true);
  mutate(vault,falseX,falseY,'.');
  expect(blindEdge(shot().marks)).toBe(false);
  const [l,r]=V.challenge.shaft;
  expect(open.marks.some(m=>m.x>l*TILE&&m.x<(l+2)*TILE&&m.y>=12*TILE&&m.y<20*TILE&&m.ink==='#8b7571')).toBe(true);
  expect(open.marks.some(m=>m.x>(r-1)*TILE&&m.x<r*TILE&&m.y>=12*TILE&&m.y<20*TILE&&m.ink==='#8b7571')).toBe(true);
  const strut=(marks:Mark[])=>marks.some(m=>m.x>=101*TILE&&m.x+m.w<=102*TILE&&m.y+m.h===22*TILE&&m.h>100);
  expect(strut(open.marks)).toBe(true);
  mutate(vault,101,22,'.');
  expect(strut(shot().marks)).toBe(false);
});

test('Only the genuine Line seam dresses its dry landing; the western quench stops above the future Rest wall',()=>{
  const {vault,line}=live();
  const native=draw(vaultArchitecture(vault,vault,line));
  const apr=draw(vaultArchitecture(line,vault,line,prior));
  expect(apr.lights).toEqual([ember]);
  expect(apr.marks.length).toBeGreaterThan(20);
  expect(apr.marks.every(m=>m.x>=TILE&&m.x+m.w<=28*TILE&&m.y+m.h<=32*TILE)).toBe(true);
  expect(native.marks.some(m=>m.x>=17*TILE&&m.x<19*TILE&&m.y+m.h===31*TILE)).toBe(true);
  expect(native.marks.every(m=>m.y+m.h<=31*TILE)).toBe(true);
  expect(vaultArchitecture(line,makeVault(),line,prior)).toBe(prior);
  expect(vaultArchitecture({...line,footprint:['111111','111110']},vault,line,prior)).toBe(prior);
});
