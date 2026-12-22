import {expect,it} from 'vitest';
import {TILE} from '../src/config';
import {fannOilerArchitecture} from '../src/gfx/expedition-oiler';
import type {SceneGlow} from '../src/gfx/scenery';
import {makeOiler} from '../src/world/expedition-oiler';
import type {RoomDef} from '../src/world/room';

function draw(room:RoomDef){
  const boxes:number[][]=[],lights:SceneGlow[]=[];
  const c={fillStyle:'',fillRect(...box:number[]){boxes.push(box);},save(){},restore(){}};
  fannOilerArchitecture(room)?.(c as unknown as CanvasRenderingContext2D,lights);
  return {boxes,lights};
}
const mutate=(r:RoomDef,x:number,y:number,tile:string):RoomDef=>{
  const rows=r.rows.slice();rows[y]=rows[y]!.slice(0,x)+tile+rows[y]!.slice(x+1);
  return {...r,rows};
};

it('grounds the return pipe in real stone and the nosing at the bay floor',()=>{
  const o=makeOiler(true),{boxes,lights}=draw(o);
  expect(boxes).toContainEqual([32*TILE+4,8*TILE,10,8*TILE]);
  expect(boxes).toContainEqual([18*TILE,16*TILE-4,19,4]);
  expect(lights).toEqual([]);
  expect(draw({...o,x:o.x+1}).boxes).toEqual([]);
});

it('leaves no false pipe or sill if the supporting geometry is removed',()=>{
  const o=mutate(mutate(makeOiler(true),32,7,'.'),18,16,'.');
  expect(draw(o).boxes).toEqual([]);
});
