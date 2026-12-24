import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {ashtWheelArchitecture} from '../src/gfx/expedition-asht-wheel';
import {wheelBridgeFrame,wheelHubFrame,wheelPoleFrame,wheelCargoFrame,wheelWorkerFrame,type AshtWheelPhase} from '../src/gfx/asht-wheel-trial';
import {forgetNpcSprite,NPC_W,NPC_H,NPC_CX,NPC_FY} from '../src/gfx/npcsprites';
import {shearsArchitecture} from '../src/gfx/expedition-shears';
import {makeAshtWheel} from '../src/world/expedition-asht-wheel';
import {makeShears} from '../src/world/expedition-shears';
import {makeBrokenSpur} from '../src/world/expedition-broken-spur';
import {makeSatchel} from '../src/world/expedition-satchel';
import {ASHT_WHEEL_LAYOUT as L} from '../src/world/asht-wheel-route';
import {ashtWheelLinked} from '../src/story/expedition-asht-wheel-route';
import type {RoomDef} from '../src/world/room';
import type {SceneGlow} from '../src/gfx/scenery';

type Painter=ReturnType<typeof ashtWheelArchitecture>;
type Mark={x:number;y:number;w:number;h:number;ink:string};
const glow:SceneGlow={x:1,y:2,r:20,a:.2,color:'#fff',flicker:0};
const base:NonNullable<Painter>=(c,g)=>{c.fillRect(8,10,3,4);g.push(glow);};
function draw(p:Painter){
  const marks:Mark[]=[],lights:SceneGlow[]=[];
  const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push({x,y,w,h,ink:c.fillStyle});}};
  p?.(c as unknown as CanvasRenderingContext2D,lights);return {marks,lights};
}
function edit(r:RoomDef,x:number,y:number,t:string){r.rows[y]=r.rows[y]!.slice(0,x)+t+r.rows[y]!.slice(x+1);}
function setup(){
  const wheel=makeAshtWheel(true,true),shears=makeShears(true,true,true),spur=makeBrokenSpur(true,true);
  expect(ashtWheelLinked(wheel,shears,'shears')).toBe(true);expect(ashtWheelLinked(wheel,spur,'spur')).toBe(true);
  return {wheel,shears,spur,shot:()=>draw(ashtWheelArchitecture(wheel,wheel,{shears,spur},base))};
}
const p=(x:number)=>Math.round(x*TILE),rig=L.bridge,railY=p(5.5),floorY=p(rig.start[2]),deckWidth=p(rig.start[1]-rig.start[0]+1);
const hubX=p(rig.anchor[0]+.5),hubY=p(rig.anchor[1]+.5),controlX=p(L.control[0]+.5),controlY=p(L.control[1]+1);
test('Actual rotating work bridge is joined to roof, dry banks and pit floor; no static duplicate of its native moving deck',()=>{
  const {wheel,shot}=setup(),marks=shot().marks,[,,cf]=L.catch;
  const roof=(m:Mark)=>m.x===hubX-9&&m.y===3*TILE&&m.w===19&&m.h===7;
  const post=(m:Mark)=>m.x===hubX-4&&m.y===3*TILE+10&&m.w===9&&m.h===cf*TILE-(3*TILE+10);
  expect(marks.some(roof)).toBe(true);expect(marks.some(post)).toBe(true);expect(shot().lights).toEqual([]);
  expect(wheel.rows[cf]?.[rig.anchor[0]]).toBe('#');expect(wheel.rows[2]?.[rig.anchor[0]]).toBe('#');
  for(const [l,h,f] of [rig.start,rig.end])expect(wheel.rows[f]?.slice(l,h+1)).toBe('.'.repeat(h-l+1));
  expect(marks.some(m=>m.y===floorY&&m.w===deckWidth&&m.h===7)).toBe(false);
  edit(wheel,rig.anchor[0],cf,'.');expect(shot().marks.some(roof)).toBe(false);
  edit(wheel,rig.anchor[0],cf,'#');edit(wheel,rig.anchor[0],2,'.');expect(shot().marks.some(post)).toBe(false);
});
test('Real native bridge translates horizontally with mounted suspension, rotating hub and physical pressure lever cues',()=>{
  const deck=(x:number,phase:AshtWheelPhase,a:number)=>draw(c=>wheelBridgeFrame(c,x,floorY,deckWidth,phase,a,railY)).marks;
  const a=p(rig.start[0]),b=p(rig.end[0]);
  expect(deck(a,'cycling',0)).toEqual(deck(b,'cycling',0).map(m=>({...m,x:m.x+a-b})));
  for(const phase of ['cycling','locked','riding','ready','carrying','settled'] as const){
    const marks=deck(a,phase,Math.PI/2);
    expect(marks.some(m=>m.x===a&&m.y===floorY&&m.w===deckWidth&&m.h===7)).toBe(true);
    expect(marks.every(m=>m.x>=a&&m.x+m.w<=a+deckWidth&&m.y>=railY-3&&m.y+m.h<=floorY+12)).toBe(true);
  }
  expect(deck(a,'cycling',0)).not.toEqual(deck(a,'locked',0));
  const hub=(phase:AshtWheelPhase,angle:number)=>draw(c=>wheelHubFrame(c,hubX,hubY,angle,phase)).marks;
  expect(hub('cycling',0)).not.toEqual(hub('cycling',Math.PI/2));
  expect(hub('cycling',0)).not.toEqual(hub('locked',0));
  const pole=(phase:AshtWheelPhase,q:number)=>draw(c=>wheelPoleFrame(c,controlX,controlY,phase,q)).marks;
  expect(pole('cycling',0)).not.toEqual(pole('locked',0));
  expect(pole('cycling',0)).not.toEqual(pole('cycling',1));
});
test('Cargo is the same local wooden pole: deck rests touch actual floor, held orientation and returned pose are distinct',()=>{
  const u=p((rig.start[0]+rig.start[1]+1)/2),v=floorY-10;
  const cargo=(pose:'deck'|'held'|'rack',d:1|-1=1)=>draw(c=>wheelCargoFrame(c,u,v,pose,d)).marks;
  expect(cargo('deck')).not.toEqual(cargo('held'));expect(cargo('held')).not.toEqual(cargo('rack'));
  expect(cargo('held',1)).not.toEqual(cargo('held',-1));
  for(const q of [-11,11])expect(cargo('deck').some(m=>m.x===u+q-3&&m.y+m.h===floorY&&m.w===7&&m.h===8)).toBe(true);
  expect(cargo('deck').every(m=>m.x>=u-18&&m.x+m.w<=u+21&&m.y>=v-4&&m.y+m.h<=floorY)).toBe(true);
});
test('Actual local shearer uses native pixel resident sprite, correct feet anchor and nonrectangular silhouette',()=>{
  class PixelCanvas {
    pixels=new Uint8ClampedArray();
    constructor(readonly width:number,readonly height:number){}
    getContext(){return {createImageData:(w:number,h:number)=>({data:new Uint8ClampedArray(w*h*4)}),
      putImageData:(img:{data:Uint8ClampedArray})=>{this.pixels=new Uint8ClampedArray(img.data);}};}
  }
  vi.stubGlobal('OffscreenCanvas',PixelCanvas);
  try{
    const rendered:{sprite:PixelCanvas;x:number;y:number}[]=[],translations:number[][]=[],scales:number[][]=[];
    const c={save(){},restore(){},translate(x:number,y:number){translations.push([x,y]);},scale(x:number,y:number){scales.push([x,y]);},
      drawImage(s:PixelCanvas,x:number,y:number){rendered.push({sprite:s,x,y});}};
    const u=p(L.returnPole[0]+.5),v=p(L.returnPole[1]+1);
    wheelWorkerFrame(c as unknown as CanvasRenderingContext2D,u,v,0,false,-1);
    wheelWorkerFrame(c as unknown as CanvasRenderingContext2D,u,v,28,true,-1);
    expect(translations).toEqual([[u,v],[u,v]]);expect(scales).toEqual([[-1,1],[-1,1]]);
    expect(rendered.length).toBe(2);
    for(const {sprite,x,y} of rendered){
      expect([sprite.width,sprite.height,x,y]).toEqual([NPC_W,NPC_H,-NPC_CX,-NPC_FY]);
      const alpha=Array.from({length:sprite.width*sprite.height},(_,i)=>sprite.pixels[i*4+3]??0);
      expect(alpha.filter(a=>a>0).length).toBeGreaterThan(200);expect(alpha.filter(a=>a===0).length).toBeGreaterThan(300);
      const widths=Array.from({length:sprite.height},(_,y)=>alpha.slice(y*sprite.width,(y+1)*sprite.width).filter(a=>a>0).length);
      expect(new Set(widths.filter(a=>a>0)).size).toBeGreaterThan(6);
    }
    expect(rendered[0]?.sprite.pixels).not.toEqual(rendered[1]?.sprite.pixels);
  }finally{forgetNpcSprite('asht_wheel_shearer');vi.unstubAllGlobals();}
});
test('Shears lower rack and Spur roof supports remain scoped additions to exact old painters; no secret preview state',()=>{
  const {wheel,shears,spur}=setup(),oldShears=makeShears(true,true,false),oldSpur=makeBrokenSpur(true,false),satchel=makeSatchel(true,true);
  const prior= shearsArchitecture(shears,satchel,shears,base),old=shearsArchitecture(oldShears,satchel,oldShears,base);
  expect(draw(prior)).toEqual(draw(old));
  const a=draw(prior),b=draw(ashtWheelArchitecture(shears,wheel,{shears,spur},prior));
  expect(b.marks.slice(0,a.marks.length)).toEqual(a.marks);expect(b.lights).toEqual(a.lights);
  const extra=b.marks.slice(a.marks.length),[l,,h,f]=L.shearsRack;
  expect(extra.length).toBeGreaterThan(60);
  expect(extra.some(m=>m.x>=p(l)&&m.x+m.w<=p(h+1)&&m.y>=38*TILE&&m.y+m.h<=p(f+1))).toBe(true);
  expect(extra.every(m=>m.x>=p(l)&&m.x+m.w<=112*TILE+4&&m.y>=11*TILE-3&&m.y+m.h<=51*TILE)).toBe(true);
  const s=draw(ashtWheelArchitecture(spur,wheel,{shears,spur},base)),s0=draw(base);
  expect(s.marks.slice(0,s0.marks.length)).toEqual(s0.marks);expect(s.lights).toEqual(s0.lights);
  expect(s.marks.slice(s0.marks.length).every(m=>m.x>=72*TILE-2&&m.x+m.w<=78*TILE+3&&m.y>=0&&m.y+m.h<=12*TILE)).toBe(true);
  expect(ashtWheelArchitecture(oldShears,wheel,{shears:oldShears,spur},base)).toBe(base);
  expect(ashtWheelArchitecture(oldSpur,wheel,{shears,spur:oldSpur},base)).toBe(base);
  expect(ashtWheelArchitecture(wheel,wheel,{shears:oldShears,spur:oldSpur},base)).toBe(base);
  expect(ashtWheelArchitecture(makeAshtWheel(true,false),wheel,{shears},base)).not.toBe(base);
  expect(ashtWheelArchitecture(makeAshtWheel(false,true),wheel,{spur},base)).not.toBe(base);
});
test('Hard Shears rest and open Spur treads gain supports only from their real lower sill or mounted upper timber',()=>{
  const {wheel,shears,spur}=setup();
  const s=()=>draw(ashtWheelArchitecture(shears,wheel,{shears,spur})).marks;
  const knee=(m:Mark)=>m.x===p(105.5)-5&&m.y===42*TILE&&m.w===11&&m.h===5;
  expect(s().some(knee)).toBe(true);
  edit(shears,99,44,'.');expect(s().some(knee)).toBe(false);edit(shears,99,44,'#');
  edit(shears,105,41,'.');expect(s().some(knee)).toBe(false);
  const z=()=>draw(ashtWheelArchitecture(spur,wheel,{shears,spur})).marks,[l,h]=L.spurShaft.span;
  const hanger=(m:Mark)=>m.x===p(l+.5)-2&&m.y===3*TILE+4&&m.w===5&&m.h===6*TILE;
  expect(z().some(hanger)).toBe(true);
  edit(spur,h+1,3,'.');expect(z().some(hanger)).toBe(false);edit(spur,h+1,3,'#');
  edit(spur,l,6,'.');expect(z().some(hanger)).toBe(false);
});
