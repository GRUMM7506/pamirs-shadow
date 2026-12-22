import { expect,it } from 'vitest';
import { TILE } from '../src/config';
import { expeditionSharifArchArchitecture } from '../src/gfx/expedition-sharif-arch';
import type { SceneGlow } from '../src/gfx/scenery';
import { makeSharifArch } from '../src/world/expedition-sharif-arch';
import type { RoomDef } from '../src/world/room';

function capture(room:RoomDef){
  const rects:number[][]=[];
  const lights:SceneGlow[]=[];
  const ctx={save(){},restore(){},fillRect(...box:number[]){rects.push(box);}};
  expeditionSharifArchArchitecture(room)?.(ctx as unknown as CanvasRenderingContext2D,lights);
  return {rects,lights};
}

it('draws grounded bridge ends and a real resting bay, never the vacant future wings',()=>{
  const r=makeSharifArch(true),{rects,lights}=capture(r);
  expect(lights).toHaveLength(1);
  expect(lights[0]).toMatchObject({x:31.5*TILE+23,y:15*TILE-27});
  expect(rects.length).toBeGreaterThan(70);
  expect(rects.every(([x,y,w,h])=>x!>=10*TILE&&x!+w!<38*TILE&&y!+h!<=15*TILE)).toBe(true);
  expect(capture({...r,footprint:['111','101']}).rects).toEqual([]);
  expect(capture({...r,ents:r.ents?.filter(e=>e.type!=='save')}).lights).toEqual([]);
});

it('removes the iron bearing when the adjacent socket is not masonry',()=>{
  const r=makeSharifArch(true),rows=r.rows.slice();
  rows[12]=rows[12]!.slice(0,10)+'.'+rows[12]!.slice(11);
  const touchesLeft=(r:RoomDef)=>capture(r).rects.some(([x,y,w])=>x===11*TILE-3&&y===11*TILE+16&&w===7);
  expect(touchesLeft(r)).toBe(true);
  expect(touchesLeft({...r,rows})).toBe(false);
});
