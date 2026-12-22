import { expect,it } from 'vitest';
import { TILE } from '../src/config';
import { waterGaugeSillArchitecture } from '../src/gfx/expedition-sill';
import type { SceneGlow } from '../src/gfx/scenery';
import { makeSill } from '../src/world/expedition-sill';
import type { RoomDef } from '../src/world/room';
import { SILL_LAYOUT as S } from '../src/world/sill-route';

function draw(room:RoomDef){
  const boxes:number[][]=[], lights:SceneGlow[]=[];
  const ctx={fillStyle:'',save(){},restore(){},fillRect(...box:number[]){boxes.push(box);}};
  waterGaugeSillArchitecture(room)?.(ctx as unknown as CanvasRenderingContext2D,lights);
  return {boxes,lights};
}

it('bolts threshold trim to its true stone footing without drawing any light or cache clue',()=>{
  const room=makeSill(true,true), { boxes,lights }=draw(room);
  const bottom=(S.start[1]+1)*TILE;
  expect(boxes).toContainEqual([S.start[0]*TILE+2,bottom-24,6,24]);
  expect(boxes.every(([x,y,w,h])=>x!>=0&&x!+w!<8*TILE&&y!>=0&&y!+h!<S.floor*TILE)).toBe(true);
  expect(boxes).toContainEqual([TILE+5,35*TILE+2,12,28]);
  expect(lights).toEqual([]);
  expect(draw({...room,footprint:['1']})).toEqual({boxes:[],lights:[]});
});

it('does not paint a false support in the landing after its stone is gone',()=>{
  const room=makeSill(true,true), rows=room.rows.slice();
  const [x,y]=S.start, f=y+1;
  rows[f]=rows[f]!.slice(0,x)+'.'+rows[f]!.slice(x+1);
  expect(draw({...room,rows}).boxes.every(([px])=>px!<3*TILE)).toBe(true);
  rows[35]='.'+rows[35]!.slice(1);
  expect(draw({...room,rows}).boxes).toEqual([]);
});
