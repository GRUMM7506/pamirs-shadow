import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {birdArchitecture,birdPreviewArchitecture} from '../src/gfx/expedition-bird';
import type {SceneGlow} from '../src/gfx/scenery';
import {makeBird} from '../src/world/expedition-bird';
import {makeUpperPierRoom} from '../src/world/expedition-upper-pier';
import {BIRD_LAYOUT as B} from '../src/world/bird-route';
import type {RoomDef} from '../src/world/room';
type Paint=ReturnType<typeof birdArchitecture>;
type Mark={x:number;y:number;w:number;h:number;ink:string};
const lamp:SceneGlow={x:1,y:2,r:20,a:.2,color:'#fff',flicker:0};
const base:NonNullable<Paint>=(_c,g)=>{g.push(lamp);};
function draw(p:Paint){
  const marks:Mark[]=[],lights:SceneGlow[]=[];
  const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push({x,y,w,h,ink:c.fillStyle});}};
  p?.(c as unknown as CanvasRenderingContext2D,lights);
  return {marks,lights};
}
function edit(r:RoomDef,x:number,y:number,t:string){r.rows[y]=r.rows[y]!.slice(0,x)+t+r.rows[y]!.slice(x+1);}
test('Rooted juniper, coherent lake bank and ordinary skiff are baked only with real dry geometry',()=>{
  const c=makeUpperPierRoom(true,true,true,true,true),r=makeBird(true);
  const shot=()=>draw(birdArchitecture(r,c,r,base));
  const a=shot(),u=(B.perch[0]+.5)*TILE,b=(B.lookout[0]+.5)*TILE;
  const branch=(m:Mark)=>m.x===u-5&&m.y===11*TILE-20&&m.w===16&&m.ink==='#88907a';
  const skiff=(m:Mark)=>m.x===b-11&&m.y===11*TILE-12&&m.w===23&&m.ink==='#b6c4b9';
  const stake=(m:Mark)=>m.x===b+19&&m.y===11*TILE-16&&m.h===9&&m.ink==='#363f3d';
  expect(a.lights).toEqual([]);expect(a.marks.some(branch)).toBe(true);
  expect(a.marks.some(skiff)).toBe(true);expect(a.marks.some(stake)).toBe(true);
  edit(r,52,11,'.');expect(shot().marks.some(branch)).toBe(false);
  edit(r,52,11,'#');edit(r,72,11,'.');expect(shot().marks.some(skiff)).toBe(false);
  edit(r,72,11,'#');edit(r,81,8,'.');expect(shot().marks.some(stake)).toBe(false);
});
test('Only true linked Crown receives local ladder art, preserving its previous painting',()=>{
  const c=makeUpperPierRoom(true,true,true,true,true),r=makeBird(true);
  const shot=()=>draw(birdArchitecture(c,c,r,base));
  const a=shot();
  expect(a.lights).toEqual([lamp]);expect(a.marks.length).toBeGreaterThan(0);
  expect(a.marks.every(m=>m.x>=162*TILE&&m.x+m.w<=168*TILE&&m.y>=16*TILE&&m.y+m.h<=31*TILE)).toBe(true);
  const f=B.crownTreads.find(y=>c.rows[y]?.[166]==='='&&c.rows[y]?.[167]==='#')!;
  expect(f).toBeDefined();
  const knee=(m:Mark)=>m.y===f*TILE+4&&m.x>166*TILE&&m.x<167*TILE&&m.ink==='#a6a58a';
  expect(a.marks.some(knee)).toBe(true);
  edit(c,167,f,'.');expect(shot().marks.some(knee)).toBe(false);
  expect(birdArchitecture(makeUpperPierRoom(true,true,true,true),c,r,base)).toBe(base);
  expect(birdArchitecture(makeBird(),c,r,base)).toBe(base);
  edit(r,43,67,'#');expect(birdArchitecture(c,c,r,base)).toBe(base);
});

test('Exact Crown–Bird adjacent views reuse the same supported static treads, never unrelated or malformed source art',()=>{
  const c=makeUpperPierRoom(true,true,true,true,true),r=makeBird(true);
  const actual=draw(birdArchitecture(r,c,r,base)),preview=draw(birdPreviewArchitecture(r,c,base));
  expect(preview).toEqual(actual);
  const rope=(m:Mark)=>m.x>=43*TILE&&m.x<47*TILE&&m.y>=56*TILE&&m.y<62*TILE&&m.h>2*TILE&&m.ink==='#a6a58a';
  expect(preview.marks.filter(rope).length).toBeGreaterThan(0);
  expect(draw(birdPreviewArchitecture(c,r,base))).toEqual(draw(birdArchitecture(c,c,r,base)));
  const posts=(m:Mark)=>m.y===28*TILE+4&&m.h===3*TILE-4&&m.ink==='#243b40';
  expect(draw(birdPreviewArchitecture(c,r,base)).marks.filter(posts)).toHaveLength(2);
  expect(birdPreviewArchitecture(r,undefined,base)).toBe(base);
  expect(birdPreviewArchitecture(c,{...r,id:'l_other'},base)).toBe(base);
  expect(birdPreviewArchitecture(r,{...c,id:'l_other'},base)).toBe(base);
  expect(birdPreviewArchitecture(r,makeUpperPierRoom(true,true,true,true),base)).toBe(base);
  edit(c,163,17,'#');
  expect(birdPreviewArchitecture(r,c,base)).toBe(base);
  expect(birdPreviewArchitecture(c,r,base)).toBe(base);
});

test('Long metal knees emerge below true lower-shaft boards only against actual stone',()=>{
  const c=makeUpperPierRoom(true,true,true,true,true),r=makeBird(true);
  const shot=()=>draw(birdArchitecture(r,c,r,base));
  const bolts=(m:Mark)=>m.ink==='#a6a58a'&&[47,50,53].some(f=>m.y===f*TILE+24)&&m.w===3&&m.h===2;
  expect(shot().marks.filter(bolts)).toHaveLength(6);
  edit(r,42,51,'.');expect(shot().marks.filter(bolts)).toHaveLength(5);
  edit(r,42,51,'#');edit(r,46,54,'~');expect(shot().marks.filter(bolts)).toHaveLength(5);
  expect(draw(birdPreviewArchitecture(r,c,base))).toEqual(shot());
});
