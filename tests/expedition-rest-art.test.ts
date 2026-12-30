import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {restArchitecture} from '../src/gfx/expedition-rest';
import type {SceneGlow} from '../src/gfx/scenery';
import {makeRest} from '../src/world/expedition-rest';
import {makeVault} from '../src/world/expedition-vault';
import {REST_LAYOUT as R} from '../src/world/rest-route';
import type {RoomDef} from '../src/world/room';
import {VAULT_WORKSHOP_OPEN} from '../src/world/vault-route';

type Mark={x:number;y:number;w:number;h:number;ink:string};
type Architecture=NonNullable<ReturnType<typeof restArchitecture>>;
const lamp:SceneGlow={x:1,y:2,r:13,a:.1,color:'#fff',flicker:0};
const old:Architecture=(_c,g)=>{g.push(lamp);};
function draw(f:ReturnType<typeof restArchitecture>){
  const marks:Mark[]=[],lights:SceneGlow[]=[];
  const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){
    marks.push({x,y,w,h,ink:c.fillStyle});
  }};
  f?.(c as unknown as CanvasRenderingContext2D,lights);
  return {marks,lights};
}
const mutate=(r:RoomDef,x:number,y:number,v:string)=>{
  r.rows[y]=r.rows[y]!.slice(0,x)+v+r.rows[y]!.slice(x+1);
};
const fixtures=()=>({vault:makeVault(true,true),rest:makeRest(true)});
const contains=(m:Mark,x:number,y:number)=>m.x<=x&&m.x+m.w>x&&m.y<=y&&m.y+m.h>y;

test('Rest has an empty bowl, shaded jar and really grounded sit surface with no baked glow or progress',()=>{
  const {rest,vault}=fixtures();
  const shot=()=>draw(restArchitecture(rest,rest,vault,old));
  const s=shot(),f=R.floor*TILE,seat=(R.bench[0]+.5)*TILE-6,tx=R.shelf[0];
  expect(s.lights).toEqual([]);
  expect(s.marks.some(m=>m.ink==='#b48b6d'&&contains(m,seat,f-12))).toBe(true);
  expect(s.marks.some(m=>m.x>=tx*TILE-12&&m.x<tx*TILE+6&&m.ink==='#a58b80'&&m.y===f-23)).toBe(true);
  expect(s.marks.some(m=>m.x>=tx*TILE&&m.ink==='#8d6357')).toBe(true);
  expect(s.marks.every(m=>m.y+m.h<=f)).toBe(true);
  expect(s.marks.some(m=>m.x>=16*TILE&&m.x+m.w<=17*TILE&&m.y+m.h===f&&m.h>32)).toBe(true);
  mutate(rest,R.bench[0],R.floor,'.');
  expect(shot().marks.some(m=>m.ink==='#b48b6d'&&contains(m,seat,f-12))).toBe(false);
});

test('Vault keeps the old painter and marks only physically anchored new dry supports, not the old grip or false alcove',()=>{
  const {rest,vault}=fixtures();
  const shot=()=>draw(restArchitecture(vault,rest,vault,old));
  const a=shot(),noPrior=draw(restArchitecture(vault,rest,vault));
  expect(a.lights).toEqual([lamp]);
  expect(noPrior.lights).toEqual([]);
  expect(a.marks).toEqual(noPrior.marks);
  const spans=[R.service.entry,R.service.west,R.service.turn];
  for(const {span:[x,z],floor} of spans){
    expect(a.marks.some(m=>m.x>=x*TILE-4&&m.x<=(z+1)*TILE&&m.y<=floor*TILE)).toBe(true);
  }
  expect(a.marks.every(m=>m.y+m.h<=32*TILE)).toBe(true);
  expect(a.marks.some(m=>m.x>=97*TILE&&m.x<104*TILE&&m.y<22*TILE)).toBe(false);
  expect(a.marks.some(m=>m.x>=111*TILE&&m.x<114*TILE&&m.y<11*TILE)).toBe(false);
  const [gx,gy,gw]=R.workshopGrille;
  const seat=(m:Mark)=>m.y===gy*TILE+3&&(m.x===gx*TILE-3||m.x===(gx+gw)*TILE);
  expect(a.marks.filter(seat)).toHaveLength(2);
  vault.ents=vault.ents?.filter(e=>!(e.type==='gate'&&e.flag===VAULT_WORKSHOP_OPEN&&e.y===gy));
  expect(shot().marks.filter(seat)).toEqual([]);
  expect(restArchitecture(vault,makeRest(),vault,old)).toBe(old);
  expect(restArchitecture({...vault,footprint:['1111','1111','1111']},rest,vault,old)).toBe(old);
});
