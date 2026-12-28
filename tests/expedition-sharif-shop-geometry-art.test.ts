import { expect,it } from 'vitest';
import { createHash } from 'node:crypto';
import { TILE } from '../src/config';
import { expeditionSharifShopArchitecture } from '../src/gfx/expedition-sharif-shop';
import type { SceneGlow } from '../src/gfx/scenery';
import { makeSharifShop } from '../src/world/expedition-sharif-shop';
import {checkRoomShape,mapAnchor,ownsCell,parseRoom,type RoomDef} from '../src/world/room';
import {isAuthoredSharifShop,SHARIF_SHOP_LEGACY_MASK,SHARIF_SHOP_MASK} from '../src/world/sharif-shop-route';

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

it('drops exactly three false foundation cells while preserving both authored stages and every workshop pixel',()=>{
  // SHA256 of official a207e5e4, unpaired then paired builder.
  const rowHashes=['827dd9c6136e1aa741ebd36a654805a6b4da3900fb6203a8fda6109cd011720b','0f648804ecbb8555b8524db2909d6a720a6adc03772c0df5551543251961b235'];
  const entHashes=['812df160e46e109fd0becd232d6295d4b8ba479ea6fd93e73a74e59ab58c79db','233406fc962b377a39bc186e5dba810abcdf381a8b30af3aa9a5f2d0a42e61b5'];
  const sha=(s:string)=>createHash('sha256').update(s).digest('hex');
  for(const paired of [false,true]){
    const next=makeSharifShop(paired),old={...next,footprint:[...SHARIF_SHOP_LEGACY_MASK]};
    expect(next.footprint).toEqual(SHARIF_SHOP_MASK);
    expect(sha(next.rows.join('\n'))).toBe(rowHashes[Number(paired)]);
    expect(sha(JSON.stringify(next.ents))).toBe(entHashes[Number(paired)]);
    expect(checkRoomShape(next)).toEqual([]);
    expect(parseRoom(next).map.data).toEqual(parseRoom(old).map.data);
    expect(next.rows.slice(14)).toEqual(Array(20).fill('#'.repeat(90)));
    expect([isAuthoredSharifShop(old),isAuthoredSharifShop(next)]).toEqual([true,true]);
    expect(isAuthoredSharifShop({...next,footprint:['111','001']})).toBe(false);
    expect(isAuthoredSharifShop({...next,x:next.x+1})).toBe(false);
    expect(mapAnchor(next)).toEqual([1.5,.5]);expect(mapAnchor(next)).toEqual(mapAnchor(old));
    const removed=[];for(let j=0;j<next.h;j++)for(let i=0;i<next.w;i++)
      if(ownsCell(old,i,j)&&!ownsCell(next,i,j))removed.push([i,j]);
    expect(removed).toEqual([[0,1],[1,1],[2,1]]);
    expect(next.ents!.every(e=>ownsCell(next,Math.floor(e.x/30),Math.floor(e.y/17)))).toBe(true);
    expect(draw(next)).toEqual(draw(old));
    expect(draw(next).lights).toHaveLength(1);
    expect(draw({...next,footprint:['111','001']})).toEqual({records:[],lights:[]});
  }
});
