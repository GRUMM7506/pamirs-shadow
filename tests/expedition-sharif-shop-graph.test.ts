import { expect,it } from 'vitest';
import { makeSharifArch } from '../src/world/expedition-sharif-arch';
import { makeSharifShop } from '../src/world/expedition-sharif-shop';
import { SHARIF_ARCH_ROOM } from '../src/world/sharif-arch-route';
import { SHARIF_SHOP_OPEN,SHARIF_SHOP_ROOM } from '../src/world/sharif-shop-route';
import type { RoomDef } from '../src/world/room';
import { validateWorld } from '../src/world/validator';

const receipt=`flag:${SHARIF_SHOP_OPEN} (${SHARIF_SHOP_ROOM})`;
function pair(double:boolean):[RoomDef,RoomDef]{
  const a=makeSharifArch(false,true),s=makeSharifShop(true);
  if(double)a.ents=[...(a.ents??[]),{type:'shrine',ability:'double',x:8,y:10}];
  return [a,s];
}

it('requires actual reachable eastern access after Double before opening the short return',()=>{
  const denied=validateWorld(pair(false),{start:SHARIF_ARCH_ROOM});
  expect(denied.reachableRooms).toBe(1);
  expect(denied.order).not.toContain(receipt);
  const points:{double:boolean;open:boolean;shop:boolean}[]=[];
  const allowed=validateWorld(pair(true),{start:SHARIF_ARCH_ROOM,onReach:(keys,stand)=>
    points.push({double:keys.has('ab:double'),open:keys.has('flag:'+SHARIF_SHOP_OPEN),shop:stand.has(SHARIF_SHOP_ROOM)})});
  expect(allowed.errors).toEqual([]);
  expect(allowed.reachableRooms).toBe(2);
  expect(allowed.order).toContain(receipt);
  expect(points.find(q=>q.shop)).toEqual({shop:true,double:true,open:false});
  expect(points.at(-1)).toEqual({shop:true,double:true,open:true});
});

it('does not manufacture an eastern unlock from merely starting inside the workshop',()=>{
  const isolated=validateWorld(pair(false),{start:SHARIF_SHOP_ROOM});
  expect(isolated.reachableRooms).toBe(1);
  expect(isolated.order).not.toContain(receipt);
});
