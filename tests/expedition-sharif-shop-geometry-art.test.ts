import { expect,it } from 'vitest';
import { TILE } from '../src/config';
import { expeditionSharifShopArchitecture } from '../src/gfx/expedition-sharif-shop';
import type { SceneGlow } from '../src/gfx/scenery';
import { makeSharifShop } from '../src/world/expedition-sharif-shop';
import type { RoomDef } from '../src/world/room';

function draw(room:RoomDef){
  const records:{box:number[];color:string}[]=[];
  const lights:SceneGlow[]=[];
  const ctx={fillStyle:'',save(){},restore(){},
    fillRect(this:{fillStyle:string},...box:number[]){records.push({box,color:this.fillStyle});}};
  expeditionSharifShopArchitecture(room)?.(ctx as unknown as CanvasRenderingContext2D,lights);
  return {records,lights};
}

it('grounds the workshop and keeps the two active jambs distinct without a duplicate artisan',()=>{
  const shop=makeSharifShop(true),{records,lights}=draw(shop);
  expect(lights).toEqual([{x:51*TILE+6,y:14*TILE-35,r:61,a:.42,color:'#f3b578',flicker:.013}]);
  expect(records).toContainEqual({box:[4*TILE+6,11*TILE-27,14,10],color:'#725161'});
  expect(records.some(({box,color})=>box[0]!>84*TILE&&color==='#889ca3')).toBe(true);
  expect(records.every(({box:[x,y,w,h]})=>x!>=0&&x!+w!<90*TILE&&y!+h!<=14*TILE)).toBe(true);
  expect(draw({...shop,footprint:['1']}).records).toEqual([]);
});

it('does not draw the bench or lamp when the actual stone footing is missing',()=>{
  const shop=makeSharifShop(true),rows=shop.rows.slice();
  rows[14]=rows[14]!.slice(0,43)+'.'+rows[14]!.slice(44);
  const {records,lights}=draw({...shop,rows});
  expect(records.every(({box:[x]})=>x!<8*TILE||x!>82*TILE)).toBe(true);
  expect(lights).toEqual([]);
});
