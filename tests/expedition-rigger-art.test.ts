import {expect,it} from 'vitest';
import {TILE} from '../src/config';
import {lakeRiggerArchitecture} from '../src/gfx/expedition-rigger';
import type {SceneGlow} from '../src/gfx/scenery';
import {makeRigger} from '../src/world/expedition-rigger';
import type {RoomDef} from '../src/world/room';

function draw(room:RoomDef){
  const boxes:number[][]=[],lights:SceneGlow[]=[];
  const c={fillStyle:'',fillRect(...box:number[]){boxes.push(box);},save(){},restore(){}};
  lakeRiggerArchitecture(room)?.(c as unknown as CanvasRenderingContext2D,lights);
  return {boxes,lights};
}
const tile=(r:RoomDef,x:number,y:number,c:string):RoomDef=>{
  const rows=r.rows.slice();
  rows[y]=rows[y]!.slice(0,x)+c+rows[y]!.slice(x+1);
  return {...r,rows};
};

it('mounts the supply rack and foot band on the actual bay floor without a duplicate reward light',()=>{
  const r=makeRigger(true),{boxes,lights}=draw(r);
  expect(boxes).toContainEqual([17*TILE-7,14*TILE+3,7,3*TILE-3]);
  expect(boxes).toContainEqual([24*TILE+2,19*TILE-40,28,5]);
  expect(boxes).toContainEqual([17*TILE+1,19*TILE-3,22,3]);
  expect(lights).toEqual([]);
  expect(draw({...r,y:r.y+1})).toEqual({boxes:[],lights:[]});
});

it('does not retain misleading supports after their stone is removed',()=>{
  const r=tile(tile(makeRigger(true),24,19,'.'),17,19,'.');
  expect(draw(r).boxes).toContainEqual([17*TILE-7,14*TILE+3,7,3*TILE-3]);
  expect(draw(tile(r,16,17,'.')).boxes).toEqual([]);
});
