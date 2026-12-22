import { expect,it } from 'vitest';
import { TILE } from '../src/config';
import { expeditionResonanceLiftArchitecture,paintExpeditionResonanceCabin } from '../src/gfx/expedition-resonance-lift';
import type { SceneGlow } from '../src/gfx/scenery';
import type { RoomDef } from '../src/world/room';
import { makeResonanceLift } from '../src/world/expedition-resonance-lift';

function board(){
  const marks:{box:number[];color:string}[]=[];
  const ctx={
    fillStyle:'',save(){},restore(){},
    fillRect(this:{fillStyle:string},...box:number[]){marks.push({box,color:this.fillStyle});},
  } as unknown as CanvasRenderingContext2D;
  return {ctx,marks};
}

const fixture=():RoomDef=>({
  id:'k_resonance_01',zone:'caves',x:-31,y:14,w:3,h:4,footprint:['110','011','010','011'],
  rows:Array.from({length:68},(_,y)=>Array.from({length:90},(_,x)=>
    ((x===41&&y>=22&&y<=61)||(x===51&&y>=29&&y<=61)||
    ((y===28||y===62)&&x>=52&&x<=56))?'#':'.').join('')),
});

it('lights only dock banks rooted in real stone and never treats the old footprint as authored',()=>{
  const r=fixture(),{ctx,marks}=board(),paint=expeditionResonanceLiftArchitecture(r)!;
  expect(expeditionResonanceLiftArchitecture({...r,footprint:['11','10','10']})).toBeUndefined();
  const lights:SceneGlow[]=[];
  paint(ctx,lights);
  expect(lights.map(l=>[l.x,l.y])).toEqual([[52*TILE+8,28*TILE-19],[52*TILE+8,62*TILE-19]]);
  expect(marks.length).toBeGreaterThan(150);
  const authoredLights:SceneGlow[]=[];
  expeditionResonanceLiftArchitecture(makeResonanceLift(true))!(board().ctx,authoredLights);
  expect(authoredLights).toEqual(lights);
  const rows=r.rows.slice();
  rows[28]=rows[28]!.slice(0,52)+'.'+rows[28]!.slice(53);
  const cutLights:SceneGlow[]=[];
  expeditionResonanceLiftArchitecture({...r,rows})!(ctx,cutLights);
  expect(cutLights.map(l=>l.y)).toEqual([62*TILE-19]);
});

it('keeps the artwork on the native 9-tile moving floor and changes only the dock accent',()=>{
  const {ctx,marks}=board(),x=40,y=90,w=9*TILE;
  paintExpeditionResonanceCabin(ctx,x,y,w,false);
  const transit=marks.splice(0);
  paintExpeditionResonanceCabin(ctx,x,y,w,true);
  expect(transit.map(a=>a.box)).toEqual(marks.map(a=>a.box));
  expect(transit.every(({box:[l,t,b,h]})=>l!>=x&&l!+b!<=x+w&&t!>=y-4&&t!+h!<=y+8)).toBe(true);
  expect(transit.filter((a,i)=>a.color!==marks[i]!.color).length).toBeGreaterThan(0);
  expect(transit.some(a=>a.box.join(',')===[x,y,w,1].join(','))).toBe(true);
});
